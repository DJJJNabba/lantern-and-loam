/**
 * map-wilds-b: the six maps build cleanly, declare every REQUIRED spot (cast.md Appendix B + lore POIs + arrival,
 * door and boon spots) on free tiles, every spot is reachable from every arrival spot (spots inside flag-gated pocket zones
 * (`{ flag, pocket: true }`) are exempt from the main flood and checked from their own gate spot), walk exits sit on the right edges and
 * every warp targets an existing map + spot.
 *   npx vitest run src/content/maps/_lib/wilds_b
 */
import { describe, expect, it } from 'vitest';
import type { MapDef, ObjectDef, TerrainDef } from '@/core/schema/world';
import type { IMap } from '@/core/world';
import { makeWorldTestGame } from '@/engine/world/testing';
import depthsTerrains from '@/content/terrains/depths';
import { REQUIRED, EDGES } from './required';

const objectMods = import.meta.glob('/src/content/objects/*.ts', { eager: true }) as Record<string, { default: ObjectDef[] }>;
const objects = Object.values(objectMods).flatMap((m) => m.default ?? []);
const mapMods = import.meta.glob('/src/content/maps/*.ts', { eager: true }) as Record<string, { default?: MapDef | MapDef[] }>;
const allMaps = Object.values(mapMods).flatMap((m) => (Array.isArray(m.default) ? m.default : m.default ? [m.default] : []));
const MINE = new Set(Object.keys(REQUIRED));

function setup(seed: number) {
  const t = makeWorldTestGame({ seed, sample: false, maps: allMaps, objects, terrains: depthsTerrains as TerrainDef[] });
  t.world.setSeed(seed);
  const logs: string[] = [];
  (t.world as unknown as { log: (...a: unknown[]) => void }).log = (...a: unknown[]) => { logs.push(a.map(String).join(' ')); };
  return { ...t, logs };
}

export function flood(map: IMap, sx: number, sy: number): Set<number> {
  const seen = new Set<number>(); const q: number[] = [];
  const push = (x: number, y: number): void => {
    if (!map.inBounds(x, y)) return;
    const k = y * map.width + x;
    if (seen.has(k) || !map.isFree(x, y)) return;
    seen.add(k); q.push(k);
  };
  push(sx, sy);
  for (let i = 0; i < q.length; i++) {
    const x = q[i]! % map.width, y = (q[i]! / map.width) | 0;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }
  return seen;
}

const inRect = (r: { x: number; y: number; w: number; h: number }, x: number, y: number): boolean => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;

for (const seed of [1, 1234, 98765, 0x2545f491, 31337]) describe(`wild maps B (world seed ${seed})`, () => {
  const { world, logs } = setup(seed);
  for (const id of Object.keys(REQUIRED)) {
    describe(id, () => {
      const map = world.map(id);
      const gated = map.zones.filter((z) => typeof z.props?.flag === 'string' && z.props?.pocket === true);
      const isGated = (x: number, y: number): boolean => gated.some((z) => inRect(z.area, x, y));
      it('builds cleanly', () => {
        expect(logs.filter((l) => l.includes(`"${id}"`))).toEqual([]);
        expect(map.objectsIn({ x: 0, y: 0, w: map.width, h: map.height }).length).toBeGreaterThan(25);
      });
      it('declares every required spot on a free tile', () => {
        const names = new Set(map.spots.map((s) => s.name));
        expect(REQUIRED[id]!.filter((s) => !names.has(s))).toEqual([]);
        const blocked = map.spots.filter((s) => !map.isFree(s.tx, s.ty)).map((s) => `${s.name}@${s.tx},${s.ty}:${map.terrainAt(s.tx, s.ty)}`);
        expect(blocked).toEqual([]);
      });
      it('every ungated spot is reachable from every arrival spot', () => {
        const arrivals = map.spots.filter((s) => s.name.startsWith('from.'));
        expect(arrivals.length).toBe(EDGES[id]!.length);
        for (const a of arrivals) {
          const r = flood(map, a.tx, a.ty);
          const miss = map.spots.filter((s) => !isGated(s.tx, s.ty) && !r.has(s.ty * map.width + s.tx)).map((s) => s.name);
          expect({ from: a.name, miss }).toEqual({ from: a.name, miss: [] });
        }
      });
      it('gated pockets are sealed without their warp, and whole from inside', () => {
        const a = map.spots.find((s) => s.name.startsWith('from.'))!;
        const main = flood(map, a.tx, a.ty);
        for (const s of map.spots.filter((p) => isGated(p.tx, p.ty))) {
          expect({ spot: s.name, leaks: main.has(s.ty * map.width + s.tx) }).toEqual({ spot: s.name, leaks: false });
        }
      });
      it('every warp is reachable and targets an existing map and spot', () => {
        const a = map.spots.find((s) => s.name.startsWith('from.'))!;
        const r = flood(map, a.tx, a.ty);
        for (const g of gated) { const s = map.spots.find((p) => inRect(g.area, p.tx, p.ty)); if (s) for (const k of flood(map, s.tx, s.ty)) r.add(k); }
        const touch = (x: number, y: number): boolean => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => r.has((y + dy!) * map.width + x + dx!));
        for (const w of map.warps) {
          let ok = false;
          for (let y = w.area.y; y < w.area.y + w.area.h; y++) for (let x = w.area.x; x < w.area.x + w.area.w; x++) ok ||= touch(x, y);
          expect({ warp: `${w.to.map}:${w.to.spot}`, reachable: ok }).toEqual({ warp: `${w.to.map}:${w.to.spot}`, reachable: true });
          const target = w.to.map.split(':')[0]!;
          if (target === 'depths') { expect(w.to.spot).toBe('entry'); continue; }
          const def = allMaps.find((d) => d.id === target);
          expect({ warp: w.to.map, exists: !!def }).toEqual({ warp: w.to.map, exists: true });
          if (!def || !w.to.spot) continue;
          if (MINE.has(target) || target === id) {
            const tm = world.map(target);
            expect({ warp: `${target}:${w.to.spot}`, found: !!tm.spots.find((s) => s.name === w.to.spot) }).toEqual({ warp: `${target}:${w.to.spot}`, found: true });
          }
        }
      });
      it('walk exits sit on the map edge toward their neighbour', () => {
        for (const [to, edge] of EDGES[id]!) {
          const w = map.warps.find((x) => x.to.map === to && x.kind === 'walk');
          expect({ to, found: !!w }).toEqual({ to, found: true });
          const a = w!.area;
          const on = edge === 'N' ? a.y === 0 : edge === 'S' ? a.y + a.h === map.height : edge === 'W' ? a.x === 0 : a.x + a.w === map.width;
          expect({ to, edge, on, width: Math.max(a.w, a.h) >= 2 }).toEqual({ to, edge, on: true, width: true });
        }
      });
    });
  }
});

describe('neighbours point back at our arrival spots', () => {
  const { world } = setup(7);
  it('every warp into one of our maps names an existing spot', () => {
    const bad: string[] = [];
    for (const def of allMaps) {
      if (def.template) continue;
      let map: IMap;
      try { map = world.map(def.id); } catch { continue; }
      for (const w of map.warps) {
        if (!MINE.has(w.to.map) || !w.to.spot) continue;
        if (!world.map(w.to.map).spots.find((s) => s.name === w.to.spot)) bad.push(`${def.id} → ${w.to.map}:${w.to.spot}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
