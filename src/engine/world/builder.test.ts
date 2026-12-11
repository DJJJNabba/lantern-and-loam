import { describe, expect, it } from 'vitest';
import type { MapDef } from '@/core/schema/world';
import { makeWorldTestGame } from './testing';

const OBJECTS = [
  { id: 'rock', size: [1, 1] as [number, number] },
  { id: 'big', size: [2, 2] as [number, number] },
];

function connected4(get: (x: number, y: number) => boolean, from: [number, number], to: [number, number]): boolean {
  const seen = new Set<string>([from.join()]);
  const q = [from];
  while (q.length) {
    const [x, y] = q.shift()!;
    if (x === to[0] && y === to[1]) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${x + dx},${y + dy}`;
      if (!seen.has(k) && get(x + dx, y + dy)) { seen.add(k); q.push([x + dx, y + dy]); }
    }
  }
  return false;
}

describe('MapBuilder', () => {
  it('builds identical maps from the same seed and different ones from another seed', () => {
    const a = makeWorldTestGame({ seed: 7, objects: OBJECTS }).world;
    const b = makeWorldTestGame({ seed: 7, objects: OBJECTS }).world;
    const c = makeWorldTestGame({ seed: 8, objects: OBJECTS }).world;
    const sa = a.snapshotMap('dev.sample'), sb = b.snapshotMap('dev.sample'), sc = c.snapshotMap('dev.sample');
    expect(sb).toEqual(sa);
    expect(b.map('dev.sample').decor).toEqual(a.map('dev.sample').decor);
    expect(sa.seed).not.toBe(sc.seed);
    expect(JSON.stringify(sc.objects) + JSON.stringify(sc.terrain)).not.toBe(JSON.stringify(sa.objects) + JSON.stringify(sa.terrain));
  });

  it('paints ascii blocks, skipping spaces and unknown characters', () => {
    const def: MapDef = {
      id: 't.ascii', name: 'x', kind: 'outdoor', width: 6, height: 3,
      build(m) { m.fill('grass'); m.ascii(['ab ?', ' b'], { a: 'dirt', b: 'sand' }, 1, 1); },
    };
    const { world } = makeWorldTestGame({ maps: [def] });
    const m = world.map('t.ascii');
    expect(m.terrainAt(1, 1)).toBe('dirt');
    expect(m.terrainAt(2, 1)).toBe('sand');
    expect(m.terrainAt(3, 1)).toBe('grass');
    expect(m.terrainAt(4, 1)).toBe('grass');
    expect(m.terrainAt(2, 2)).toBe('sand');
    expect(m.terrainAt(1, 2)).toBe('grass');
  });

  it('strokes 4-connected paths, also diagonally and with wobble, through their endpoints', () => {
    for (const wobble of [0, 1.5]) {
      const def: MapDef = {
        id: 't.path', name: 'x', kind: 'outdoor', width: 40, height: 30,
        build(m) { m.fill('grass'); m.path('dirt', [[2, 2], [20, 17], [37, 4]], 1, wobble); },
      };
      const m = makeWorldTestGame({ maps: [def] }).world.map('t.path');
      expect(m.terrainAt(2, 2)).toBe('dirt');
      expect(m.terrainAt(37, 4)).toBe('dirt');
      expect(connected4((x, y) => m.terrainAt(x, y) === 'dirt', [2, 2], [37, 4])).toBe(true);
    }
  });

  it('path width controls the stroke thickness', () => {
    const def: MapDef = {
      id: 't.wide', name: 'x', kind: 'outdoor', width: 20, height: 10,
      build(m) { m.fill('grass'); m.path('dirt', [[2, 5], [17, 5]], 3); },
    };
    const m = makeWorldTestGame({ maps: [def] }).world.map('t.wide');
    const col = [3, 4, 5, 6, 7].map((y) => m.terrainAt(10, y));
    expect(col).toEqual(['grass', 'dirt', 'dirt', 'dirt', 'grass']);
  });

  it('patches respect `on`, the area and roughly the threshold', () => {
    const def: MapDef = {
      id: 't.patch', name: 'x', kind: 'outdoor', width: 60, height: 60,
      build(m) {
        m.fill('grass'); m.rect('sand', 0, 0, 60, 10);
        m.patches('dirt', { x: 0, y: 0, w: 60, h: 50 }, { scale: 5, threshold: 0.5, on: ['grass'] });
      },
    };
    const m = makeWorldTestGame({ maps: [def] }).world.map('t.patch');
    let dirt = 0;
    for (let y = 0; y < 60; y++) for (let x = 0; x < 60; x++) {
      const t = m.terrainAt(x, y);
      if (y < 10) expect(t).toBe('sand');
      if (y >= 50) expect(t).toBe('grass');
      if (t === 'dirt') dirt++;
    }
    expect(dirt / (60 * 40)).toBeGreaterThan(0.2);
    expect(dirt / (60 * 40)).toBeLessThan(0.8);
  });

  it('ellipse, rect, poly and replace paint the expected tiles', () => {
    const def: MapDef = {
      id: 't.shapes', name: 'x', kind: 'outdoor', width: 30, height: 30,
      build(m) {
        m.fill('grass');
        m.ellipse('water_pond', 10, 10, 3, 2);
        m.rect('dirt', 20, 20, 3, 2);
        m.poly('sand', [[1, 20], [8, 20], [8, 27], [1, 27]]);
        m.replace('dirt', 'gravel', { x: 20, y: 20, w: 1, h: 1 });
      },
    };
    const m = makeWorldTestGame({ maps: [def] }).world.map('t.shapes');
    expect(m.terrainAt(10, 10)).toBe('water_pond');
    expect(m.terrainAt(13, 10)).toBe('water_pond');
    expect(m.terrainAt(14, 10)).toBe('grass');
    expect(m.terrainAt(10, 13)).toBe('grass');
    expect(m.terrainAt(20, 20)).toBe('gravel');
    expect(m.terrainAt(22, 21)).toBe('dirt');
    expect(m.terrainAt(23, 21)).toBe('grass');
    expect(m.terrainAt(4, 23)).toBe('sand');
    expect(m.terrainAt(1, 20)).toBe('sand');
    expect(m.terrainAt(9, 23)).toBe('grass');
  });

  it('scatter honours on, avoid and spacing; builder objects never overlap', () => {
    const def: MapDef = {
      id: 't.scatter', name: 'x', kind: 'outdoor', width: 40, height: 40,
      build(m) {
        m.fill('grass'); m.rect('sand', 0, 0, 40, 5);
        m.scatter(['rock', ['big', 2]], { x: 0, y: 0, w: 40, h: 40 }, { density: 0.3, on: ['grass'], avoid: [{ x: 10, y: 10, w: 10, h: 10 }], spacing: 2 });
      },
    };
    const m = makeWorldTestGame({ maps: [def], objects: OBJECTS }).world.map('t.scatter');
    const objs = [...m.objs.values()];
    expect(objs.length).toBeGreaterThan(10);
    for (const o of objs) {
      const [w, h] = m.size(o.type);
      expect(o.ty).toBeGreaterThanOrEqual(5);
      expect(o.tx < 20 && o.tx + w > 10 && o.ty < 20 && o.ty + h > 10).toBe(false);
      // spacing: nothing else within 2 tiles of the footprint
      const near = m.objectsIn({ x: o.tx - 2, y: o.ty - 2, w: w + 4, h: h + 4 }).filter((x) => x !== o);
      expect(near).toEqual([]);
    }
  });

  it('builds template instances with key and params', () => {
    const def: MapDef = {
      id: 'depthsx', name: 'x', kind: 'cave', width: 10, height: 10, template: true,
      build(m, ctx) { m.fill('cave_floor'); m.spot('key', Number(ctx.key), Number(ctx.params.y ?? 0)); },
    };
    const { world } = makeWorldTestGame({ maps: [def] });
    const a = world.map('depthsx:3', { y: 4 });
    expect(a.key).toBe('3');
    expect(a.spot('key')).toEqual({ name: 'key', tx: 3, ty: 4 });
    expect(world.map('depthsx:5').seed).not.toBe(a.seed);
  });

  it('the sample map has walkable stairs through a solid terrace wall, a pond, warps and spots', () => {
    const m = makeWorldTestGame().world.map('dev.sample');
    expect(m.isSolid(5, 16)).toBe(true);
    expect(m.isFree(18, 16)).toBe(true);
    expect(m.isWater(29, 23)).toBe(true);
    expect(m.isSolid(29, 23)).toBe(true);
    expect(m.warps.length).toBe(2);
    expect(m.spot('default')).toBeDefined();
    expect(m.isFree(m.spot('default')!.tx, m.spot('default')!.ty)).toBe(true);
    expect(m.decor!.length).toBeGreaterThan(10);
    expect(m.lights.length).toBe(1);
    expect(m.zonesAt(5, 21).map((z) => z.id)).toEqual(['field_lower']);
  });
});
