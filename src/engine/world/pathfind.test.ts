import { describe, expect, it } from 'vitest';
import type { MapDef } from '@/core/schema/world';
import type { TilePos } from '@/core/types';
import { makeWorldTestGame } from './testing';

const GRID: MapDef = {
  id: 't.grid', name: 'grid', kind: 'outdoor', width: 12, height: 8,
  build(m) {
    m.ascii([
      '............',
      '.....#......',
      '.....#......',
      '.....#..#...',
      '.....#..#...',
      '........#...',
      '###.....#...',
      '..#.........',
    ], { '.': 'grass', '#': 'cliff' });
  },
};
// A <-> B (door), B -> C (walk, locked), A -> C (needs flag 'x' too, longer chain via D)
const mk = (id: string, warps: { to: string; requires?: string }[]): MapDef => ({
  id, name: id, kind: 'outdoor', width: 4, height: 4,
  build(m) { m.fill('grass'); warps.forEach((w, i) => m.warp({ area: { x: i, y: 0, w: 1, h: 1 }, to: { map: w.to, tx: 1, ty: 1 }, kind: 'walk', ...(w.requires ? { requires: w.requires } : {}) })); },
});
const GRAPH = [
  mk('r.a', [{ to: 'r.b' }, { to: 'r.d' }]),
  mk('r.b', [{ to: 'r.a' }, { to: 'r.c', requires: 'bridge' }]),
  mk('r.d', [{ to: 'r.e' }]),
  mk('r.e', [{ to: 'r.c' }]),
  mk('r.c', []),
];

const valid = (m: { isFree(x: number, y: number): boolean }, start: TilePos, path: TilePos[]): void => {
  let p = start;
  for (const q of path) {
    const dx = q.tx - p.tx, dy = q.ty - p.ty;
    expect(Math.max(Math.abs(dx), Math.abs(dy))).toBe(1);
    expect(m.isFree(q.tx, q.ty)).toBe(true);
    if (dx && dy) { expect(m.isFree(p.tx + dx, p.ty)).toBe(true); expect(m.isFree(p.tx, p.ty + dy)).toBe(true); }
    p = q;
  }
};

describe('pathfinding', () => {
  it('finds a valid shortest-ish path around walls without cutting corners', () => {
    const { world } = makeWorldTestGame({ maps: [GRID] });
    const m = world.map('t.grid');
    const path = world.findPath('t.grid', { tx: 2, ty: 2 }, { tx: 10, ty: 4 })!;
    expect(path).not.toBeNull();
    expect(path[path.length - 1]).toEqual({ tx: 10, ty: 4 });
    valid(m, { tx: 2, ty: 2 }, path);
    expect(path.length).toBeLessThanOrEqual(12);
    expect(world.findPath('t.grid', { tx: 3, ty: 3 }, { tx: 3, ty: 3 })).toEqual([]);
  });

  it('returns null for blocked or unreachable goals, and honours allowAdjacent and maxSteps', () => {
    const { world } = makeWorldTestGame({ maps: [GRID] });
    expect(world.findPath('t.grid', { tx: 1, ty: 1 }, { tx: 5, ty: 2 })).toBeNull();
    const adj = world.findPath('t.grid', { tx: 1, ty: 1 }, { tx: 5, ty: 2 }, { allowAdjacent: true })!;
    const end = adj[adj.length - 1]!;
    expect(Math.abs(end.tx - 5) + Math.abs(end.ty - 2)).toBe(1);
    expect(world.findPath('t.grid', { tx: 1, ty: 1 }, { tx: 0, ty: 7 })).toBeNull(); // walled pocket
    expect(world.findPath('t.grid', { tx: 0, ty: 0 }, { tx: 11, ty: 7 }, { maxSteps: 5 })).toBeNull();
  });

  it('invalidates the cached walkability when objects or terrain change', () => {
    const { world } = makeWorldTestGame({ maps: [GRID], objects: [{ id: 'crate' }] });
    const m = world.map('t.grid');
    const before = world.findPath('t.grid', { tx: 9, ty: 0 }, { tx: 9, ty: 7 })!;
    expect(before.length).toBe(7);
    for (let x = 6; x < 12; x++) m.placeObject('crate', x, 3);
    const after = world.findPath('t.grid', { tx: 9, ty: 0 }, { tx: 9, ty: 7 })!;
    expect(after.length).toBeGreaterThan(7);
    valid(m, { tx: 9, ty: 0 }, after);
    m.setTerrain(7, 2, 'cliff'); m.setTerrain(7, 1, 'cliff'); m.setTerrain(7, 0, 'cliff');
    m.setTerrain(6, 2, 'cliff'); m.setTerrain(6, 1, 'cliff'); m.setTerrain(6, 0, 'cliff');
    expect(world.findPath('t.grid', { tx: 9, ty: 0 }, { tx: 9, ty: 7 })).toBeNull();
  });

  it('avoidEntities routes around solid entities', () => {
    const { world } = makeWorldTestGame({ maps: [GRID] });
    world.map('t.grid');
    world.spawn({ kind: 'npc', mapId: 't.grid', x: 6 * 16 + 8, y: 5 * 16 + 12 });
    const p = world.findPath('t.grid', { tx: 4, ty: 5 }, { tx: 7, ty: 5 }, { avoidEntities: true })!;
    expect(p.some((t) => t.tx === 6 && t.ty === 5)).toBe(false);
  });

  it('findRoute walks the warp graph, honouring requires flags', () => {
    const { world, flags } = makeWorldTestGame({ maps: GRAPH });
    const r = world.findRoute('r.a', 'r.c')!;
    expect(r.map((h) => h.map)).toEqual(['r.a', 'r.d', 'r.e']);
    expect(world.loaded().map((m) => m.id)).toEqual([]); // probing does not instantiate maps
    flags.add('bridge');
    expect(world.findRoute('r.a', 'r.c')!.map((h) => `${h.map}->${h.warp.to.map}`)).toEqual(['r.a->r.b', 'r.b->r.c']);
    expect(world.findRoute('r.c', 'r.a')).toBeNull();
    expect(world.findRoute('r.a', 'r.a')).toEqual([]);
  });

  it('routes between the sample maps', () => {
    const { world } = makeWorldTestGame();
    expect(world.findRoute('dev.sample', 'dev.sample_room')!.length).toBe(1);
    expect(world.findRoute('dev.sample_room', 'dev.sample')![0]!.warp.kind).toBe('door');
  });
});
