/**
 * map-wilds-a: the four wild maps build without errors, declare every REQUIRED spot (cast.md Appendix B + lore POIs
 * + arrival spots), and every spot is reachable from every arrival spot (far-shore spots: via the ferry only).
 * Spirit paths: the Spirit Glade warp is NOT reachable while veils block, and IS reachable when veils are passable.
 *   npx vitest run src/content/maps/_lib/wilds_a
 */
import { describe, expect, it } from 'vitest';
import type { MapDef, ObjectDef, TerrainDef } from '@/core/schema/world';
import type { IMap } from '@/core/world';
import { makeWorldTestGame } from '@/engine/world/testing';
import depthsTerrains from '@/content/terrains/depths';
import cedarhush from '../../cedarhush';
import mirrorTarn from '../../mirror_tarn';
import whisperstalk from '../../whisperstalk';
import spiritGlade from '../../spirit_glade';

const objectMods = import.meta.glob('/src/content/objects/*.ts', { eager: true }) as Record<string, { default: ObjectDef[] }>;
const objects = Object.values(objectMods).flatMap((m) => m.default ?? []);

export const REQUIRED: Record<string, string[]> = {
  cedarhush: [
    'mushroom_logs', 'old_cedar', 'old_cedar.2', 'owl_tree', 'owl_tree.2', 'owl_tree.3', 'ranger_cabin.porch', 'ranger_cabin.porch.2',
    'ranger_cabin.steps', 'spirit_path.end', 'spirit_path.start', 'spirit_path.start.2', 'stream.bend', 'stream.bend.2', 'woodlot',
    'woodlot.edge', 'ranger_sign', 'lantern_grove', 'spiritpath_head', 'fernbowl', 'chop_stump', 'door.ranger_cabin',
    'from.farm', 'from.hollow_stair', 'from.whisperstalk', 'from.spirit_glade', 'default',
  ],
  mirror_tarn: [
    'boat.shed', 'ferry.dock', 'ferry.dock.end', 'ferry_hut.bench', 'ferry_hut.porch', 'ferry_hut.porch.2', 'ice.hole', 'shore.reeds',
    'shore.reeds.2', 'shore.reeds.3', 'waterfall.ledge', 'waterfall.pool', 'ferry_sign', 'lantern_stream', 'isle_cairn', 'float_shed',
    'far_shore_ruin', 'door.ferry_hut', 'ferry.near', 'ferry.far', 'from.kettlewick', 'from.paddies', 'default',
  ],
  whisperstalk: [
    'bamboo.clearing', 'grove.path', 'hush_hole', 'shoot.patch', 'whisperstalk_sign', 'lantern_craft', 'painted_stalks', 'shoot_beds',
    'from.cedarhush', 'default',
  ],
  spirit_glade: ['sable.hollow', 'sable_seat', 'meeting_stones', 'glade_pool', 'everbloom', 'from.cedarhush', 'default'],
};
/** Spots only reachable by the ferry (Far Shore, Heron Isle). */
const FAR = new Set(['ferry.far', 'isle_cairn', 'far_shore_ruin', 'far_shore.boathouse']);

function setup(seed: number) {
  const maps = [cedarhush, mirrorTarn, whisperstalk, spiritGlade] as MapDef[];
  const t = makeWorldTestGame({ seed, sample: false, maps, objects, terrains: depthsTerrains as TerrainDef[] });
  t.world.setSeed(seed);
  const logs: string[] = [];
  (t.game as unknown as { debug: { log: (...a: unknown[]) => void } }).debug.log = (...a: unknown[]) => { logs.push(a.map(String).join(' ')); };
  return { ...t, logs };
}

/** 4-connected flood fill over free tiles; `pass(x,y)` may open extra tiles (veils in mist). */
function flood(map: IMap, sx: number, sy: number, pass: (x: number, y: number) => boolean = () => false): Set<number> {
  const seen = new Set<number>(); const q: number[] = [];
  const push = (x: number, y: number): void => {
    if (!map.inBounds(x, y)) return;
    const k = y * map.width + x;
    if (seen.has(k) || !(map.isFree(x, y) || pass(x, y))) return;
    seen.add(k); q.push(k);
  };
  push(sx, sy);
  for (let i = 0; i < q.length; i++) {
    const x = q[i]! % map.width, y = (q[i]! / map.width) | 0;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }
  return seen;
}

// trees, nodes and decor follow the world seed; the layout must hold for any of them
for (const seed of [1, 1234, 98765, 0x2545f491, 7, 31337, 424242]) describe(`wild maps A (world seed ${seed})`, () => {
  const { world, logs } = setup(seed);
  for (const id of Object.keys(REQUIRED)) {
    describe(id, () => {
      const map = world.map(id);
      it('builds cleanly', () => { expect(logs.filter((l) => l.includes(id))).toEqual([]); expect(map.objectsIn({ x: 0, y: 0, w: map.width, h: map.height }).length).toBeGreaterThan(20); });
      it('declares every required spot on a free tile', () => {
        const names = new Set(map.spots.map((s) => s.name));
        expect(REQUIRED[id]!.filter((s) => !names.has(s))).toEqual([]);
        const blocked = map.spots.filter((s) => !map.isFree(s.tx, s.ty)).map((s) => `${s.name}@${s.tx},${s.ty}:${map.terrainAt(s.tx, s.ty)}`);
        expect(blocked).toEqual([]);
      });
      it('every spot is reachable from every arrival spot', () => {
        const arrivals = map.spots.filter((s) => s.name.startsWith('from.') || s.name === 'ferry.near');
        expect(arrivals.length).toBeGreaterThan(0);
        for (const a of arrivals) {
          const r = flood(map, a.tx, a.ty);
          const miss = map.spots.filter((s) => !FAR.has(s.name) && !r.has(s.ty * map.width + s.tx)).map((s) => s.name);
          expect({ from: a.name, miss }).toEqual({ from: a.name, miss: [] });
        }
      });
      it('every walk warp is reachable', () => {
        const a = map.spots.find((s) => s.name === 'default')!;
        const r = flood(map, a.tx, a.ty, veilPass(map));
        const bad = map.warps.filter((w) => {
          for (let y = w.area.y; y < w.area.y + w.area.h; y++) for (let x = w.area.x; x < w.area.x + w.area.w; x++) {
            if (r.has(y * map.width + x)) return false;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (r.has((y + dy) * map.width + x + dx)) return false;
          }
          return !(w.to.spot === 'ferry.near' || w.to.spot === 'ferry.far');
        }).map((w) => `${w.to.map}:${w.to.spot}`);
        expect(bad).toEqual([]);
      });
    });
  }

  it('cedarhush: the glade way needs the mist (veils block it otherwise)', () => {
    const map = world.map('cedarhush');
    const glade = map.warps.find((w) => w.to.map === 'spirit_glade')!;
    const start = map.spots.find((s) => s.name === 'default')!;
    const k = glade.area.y * map.width + glade.area.x + 1;
    expect(flood(map, start.tx, start.ty).has(k)).toBe(false);
    expect(flood(map, start.tx, start.ty, veilPass(map)).has(k)).toBe(true);
    expect(map.objectsOf('node.bramble').filter((o) => o.state.veil === true).length).toBeGreaterThanOrEqual(2);
  });

  it('mirror_tarn: the far shore is cut off except by the ferry', () => {
    const map = world.map('mirror_tarn');
    const near = map.spots.find((s) => s.name === 'ferry.near')!, far = map.spots.find((s) => s.name === 'ferry.far')!;
    expect(flood(map, near.tx, near.ty).has(far.ty * map.width + far.tx)).toBe(false);
    const ferry = map.warps.filter((w) => w.to.spot === 'ferry.far' || w.to.spot === 'ferry.near');
    expect(ferry.length).toBe(2);
    expect(ferry.every((w) => w.requires === 'rite.stream')).toBe(true);
    const r = flood(map, far.tx, far.ty);
    for (const s of ['isle_cairn', 'far_shore_ruin']) { const p = map.spots.find((x) => x.name === s)!; expect(r.has(p.ty * map.width + p.tx)).toBe(true); }
  });

  it('reports sealed pockets (diagnostic)', () => {
    for (const id of Object.keys(REQUIRED)) {
      const map = world.map(id);
      const a = map.spots.find((s) => s.name === 'default')!;
      const main = flood(map, a.tx, a.ty, veilPass(map));
      const far = map.spots.find((s) => s.name === 'ferry.far');
      if (far) for (const k of flood(map, far.tx, far.ty)) main.add(k);
      let pockets = 0, big = 0; const seen = new Set<number>(main);
      for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
        const k = y * map.width + x;
        if (seen.has(k) || !map.isFree(x, y)) continue;
        const p = flood(map, x, y); for (const q of p) seen.add(q);
        pockets++; if (p.size >= 6) big++;
      }
      console.log(`[wilds_a] ${id}: reachable ${main.size} tiles, ${pockets} isolated pockets (${big} of 6+ tiles)`);
      expect(big).toBeLessThan(12);
    }
  });
});

function veilPass(map: IMap): (x: number, y: number) => boolean {
  return (x, y) => map.objectAt(x, y)?.state.veil === true;
}
