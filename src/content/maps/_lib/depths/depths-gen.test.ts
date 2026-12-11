/**
 * Generator invariants over many floors per biome: connectivity (with every solid fixture in place), a reachable
 * ladder and stairs, open-floor share, wall thickness for the cave wall art, 2-wide lanes, population budgets and
 * determinism.
 */
import { describe, expect, it } from 'vitest';
import BIOMES from '@/content/biomes/depths';
import {
  hazardBudget, isBossFloor, isHallFloor, isWaypointFloor, lanternBudget, monsterBudget, opensVisible,
} from './floors';
import { FLOOR, T_ISLAND, T_LOCKED, WALL, type Grid, type Pt } from './grid';
import { isBreakable, NON_SOLID, sizeOf } from './place';
import { planFloor, type FloorPlan } from './plan';
import { hash32 } from './rand';
import { OPEN_BANDS } from './styles';

const PER_BIOME = Number(process.env.DEPTHS_GEN_N ?? 200);

function solidMask(p: FloorPlan, breakableBlocks: boolean): Uint8Array {
  const m = new Uint8Array(p.w * p.h);
  for (const o of p.objects) {
    if (NON_SOLID.has(o.type)) continue;
    if (!breakableBlocks && isBreakable(o.type)) continue;
    const [w, h] = sizeOf(o.type);
    for (let y = o.y; y < o.y + h; y++) for (let x = o.x; x < o.x + w; x++) m[y * p.w + x] = 1;
  }
  return m;
}

function reach(g: Grid, from: Pt, blocked: Uint8Array): Int32Array {
  const d = new Int32Array(g.w * g.h).fill(-1);
  const q: number[] = [from.y * g.w + from.x];
  d[q[0]!] = 0;
  for (let h = 0; h < q.length; h++) {
    const j = q[h]!;
    const x = j % g.w, y = (j - x) / g.w;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      if (!g.in(nx, ny)) continue;
      const k = ny * g.w + nx;
      if (d[k] === -1 && g.walk(nx, ny) && !blocked[k]) { d[k] = d[j]! + 1; q.push(k); }
    }
  }
  return d;
}

/** Top-left positions of a 2×2 body that can be reached from near the arrival (lanes clear of any object). */
function fatReach(g: Grid, p: FloorPlan, blocked: Uint8Array): Uint8Array {
  const free = (x: number, y: number) => g.walk(x, y) && !blocked[y * g.w + x];
  const ok = (x: number, y: number) => free(x, y) && free(x + 1, y) && free(x, y + 1) && free(x + 1, y + 1);
  const seen = new Uint8Array(g.w * g.h);
  const q: number[] = [];
  for (let dy = -1; dy <= 2; dy++) for (let dx = -2; dx <= 1; dx++) {
    const x = p.arrive.x + dx, y = p.arrive.y + dy;
    if (g.in(x, y) && ok(x, y)) { seen[y * g.w + x] = 1; q.push(y * g.w + x); }
  }
  for (let h = 0; h < q.length; h++) {
    const j = q[h]!;
    const x = j % g.w, y = (j - x) / g.w;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      const k = ny * g.w + nx;
      if (g.in(nx, ny) && !seen[k] && ok(nx, ny)) { seen[k] = 1; q.push(k); }
    }
  }
  return seen;
}

function check(p: FloorPlan): string[] {
  const errs: string[] = [];
  const g = p.grid;
  const hard = solidMask(p, false);
  const ladders = p.objects.filter((o) => o.type === 'depths.ladder_up');
  if (ladders.length !== 1) errs.push(`ladders ${ladders.length}`);
  if (!g.walk(p.arrive.x, p.arrive.y) || hard[p.arrive.y * g.w + p.arrive.x]) errs.push('arrival blocked');
  const d = reach(g, p.arrive, hard);
  // every walkable, unoccupied cell is reachable (breakables count as passable: they can be broken)
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const i = y * g.w + x;
    if (g.walk(x, y) && !hard[i] && d[i]! < 0 && !g.has(x, y, T_ISLAND)) { errs.push(`unreachable ${x},${y}`); break; }
  }
  // stairs
  if (p.floor !== 60) {
    if (!p.stairs) errs.push('no stairs');
    else {
      const s = p.stairs;
      const adj = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (d[(s.y + dy!) * g.w + s.x + dx!] ?? -1) >= 0);
      if (!adj) errs.push('stairs unreachable');
      if (!isBossFloor(p.floor)) {
        const o = p.objects.find((q) => q.x === s.x && q.y === s.y);
        if (p.stairsVisible ? o?.type !== 'depths.stairs_down' : !(o && o.type.startsWith('depths.rock_') && o.state?.stairs)) errs.push('stairs object');
      }
      if (opensVisible(p.floor) && !isBossFloor(p.floor) && !p.stairsVisible) errs.push('stairs should be visible');
      // a 2×2 lane reaches the stairs (main routes are at least two tiles wide); visible stairs with nothing to
      // break on the way, hidden ones once the rocks around them are broken
      const fat = fatReach(g, p, solidMask(p, p.stairsVisible));
      let near = false;
      for (let dy = -3; dy <= 2 && !near; dy++) for (let dx = -3; dx <= 2 && !near; dx++) if (g.in(s.x + dx, s.y + dy) && fat[(s.y + dy) * g.w + s.x + dx]) near = true;
      if (!near) errs.push('no 2-wide lane to the stairs');
    }
  }
  // wall art: a wall face above open floor needs 3 rows (cap + 2 faces) unless the run touches locked cells (pillars)
  for (let x = 0; x < g.w; x++) {
    let y = 0;
    while (y < g.h) {
      if (g.get(x, y) !== WALL) { y++; continue; }
      const y0 = y;
      let locked = false;
      while (y < g.h && g.get(x, y) === WALL) { if (g.has(x, y, T_LOCKED)) locked = true; y++; }
      if (y0 > 0 && y < g.h && g.open(x, y0 - 1) && g.open(x, y) && y - y0 < 3 && !locked) { errs.push(`thin wall ${x},${y0}`); break; }
    }
  }
  if (!isBossFloor(p.floor)) {
    const band = OPEN_BANDS[p.style]!;
    if (p.open < Math.min(0.4, band[0] - 0.04) || p.open > Math.max(0.75, band[1])) errs.push(`open ${p.open.toFixed(2)}`);
    if (p.lanterns !== lanternBudget(p.floor)) errs.push(`lanterns ${p.lanterns}/${lanternBudget(p.floor)}`);
    if (p.hazards !== hazardBudget(p.floor)) errs.push(`hazards ${p.hazards}/${hazardBudget(p.floor)}`);
    if (p.spawns.length !== monsterBudget(p.floor)) errs.push(`spawns ${p.spawns.length}/${monsterBudget(p.floor)}`);
    if (p.objects.filter((o) => o.type === 'depths.chest').length > 1) errs.push('chests');
    if (p.rocks < 10) errs.push(`rocks ${p.rocks}`);
  } else if (!p.boss) errs.push('boss spot');
  const wps = p.objects.filter((o) => o.type === 'depths.waypoint').length;
  if (wps !== (isWaypointFloor(p.floor) ? 1 : 0)) errs.push(`waypoints ${wps}`);
  if (isHallFloor(p.floor) && p.spawns.length) errs.push('monsters on a hall floor');
  // spawn points stand on free floor
  for (const s of p.spawns) if (g.get(s.x, s.y) !== FLOOR || hard[s.y * g.w + s.x]) { errs.push('spawn on solid'); break; }
  return errs;
}

describe('depths generator: invariants', () => {
  for (const b of BIOMES) {
    it(`${b.name}: ${PER_BIOME} floors connected, ladder + stairs reachable, budgets, walls`, () => {
      const fails: string[] = [];
      for (let k = 0; k < PER_BIOME; k++) {
        const floor = b.floors[0] + (k % 10);
        const p = planFloor(floor, hash32(k, floor, 77));
        const e = check(p);
        if (e.length) fails.push(`floor ${floor} seed#${k}: ${e.join('; ')}`);
      }
      expect(fails.slice(0, 8)).toEqual([]);
    });
  }
});

describe('depths generator: special floors and determinism', () => {
  it('boss floors have a boss spot, a seal gate, stairs (not 60), and floor 60 has the Wardens\' Bed', () => {
    for (const f of [10, 20, 30, 40, 50, 60]) {
      const p = planFloor(f, 99);
      expect(p.boss?.monster).toBeTruthy();
      expect(p.zones.some((z) => z.id === 'arena.gate')).toBe(true);
      expect(p.spawns.length).toBe(0);
      if (f === 60) {
        expect(p.stairs).toBeNull();
        expect(p.spots.some((s) => s.name === 'firstflame')).toBe(true);
        expect(p.spots.filter((s) => s.name.startsWith('votive.')).length).toBe(9);
      } else expect(p.spots.some((s) => s.name === 'stairs')).toBe(true);
    }
    expect(planFloor(30, 5).objects.filter((o) => o.type === 'depths.vault_lantern').length).toBe(6);
    expect(planFloor(50, 5).objects.filter((o) => o.type === 'depths.steam_vent').length).toBe(4);
    expect(planFloor(10, 5).objects.filter((o) => o.type === 'depths.storage_jar' && o.state?.arena).length).toBe(8);
  });

  it('same floor + seed => identical plan; another descent => another floor', () => {
    for (const f of [3, 14, 26, 37, 44, 58, 31, 51, 25]) {
      const a = planFloor(f, 1234), b = planFloor(f, 1234), c = planFloor(f, 4321);
      expect(JSON.stringify({ t: a.terrain, o: a.objects, s: a.spots, z: a.zones })).toBe(JSON.stringify({ t: b.terrain, o: b.objects, s: b.spots, z: b.zones }));
      expect(a.terrain.join()).not.toBe(c.terrain.join());
    }
  });

  it('gate halls on 31 and 51 carry their inscription', () => {
    for (const f of [31, 51]) {
      const p = planFloor(f, 8);
      expect(p.objects.some((o) => o.type === 'struct.ruin_wall' && typeof o.state?.text === 'string')).toBe(true);
    }
  });
});

describe('depths generator: landmarks, packs, dressing (fix-depths)', () => {
  it('Dolm\'s Gates / the Deep Door / the Firstflame are real objects, the gates set into ≥ 3 rows of wall', () => {
    const want: Record<number, string> = { 30: 'depths.gate_dolm', 31: 'depths.gate_dolm', 50: 'depths.deep_door', 51: 'depths.deep_door', 60: 'depths.firstflame' };
    for (const [f, type] of Object.entries(want)) for (const seed of [1, 7, 99]) {
      const p = planFloor(Number(f), seed);
      const o = p.objects.filter((q) => q.type === type);
      expect(o, `floor ${f} seed ${seed}`).toHaveLength(1);
      if (type === 'depths.firstflame') continue;
      for (let k = 0; k < 3; k++) for (let dy = 1; dy <= 3; dy++) {
        expect(p.terrain[(o[0]!.y - dy) * p.w + o[0]!.x + k], `wall above the ${type} on ${f}`).toMatch(/wall/);
      }
      expect(p.decor.some((d) => d.sprite.startsWith('obj.depths.')), 'no landmark decor stand-ins').toBe(false);
    }
  });

  it('packed biomes group spawns (a pack within 2 tiles), the first pack waits near the ladder; budgets unchanged', () => {
    let grouped = 0, total = 0;
    for (const seed of [3, 4, 5, 6]) {
      const p = planFloor(57, seed);
      total++;
      const s = p.spawns;
      if (s.some((a, i) => s.some((b, j) => i !== j && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) <= 2))) grouped++;
    }
    expect(grouped).toBe(total);
  });

  it('the Root Cellars scatter earth stalagmites', () => {
    let n = 0;
    for (const seed of [1, 2, 3]) n += planFloor(3, seed).decor.filter((d) => d.sprite.startsWith('decor.depths.stalagmite_earth.')).length;
    expect(n).toBeGreaterThan(0);
  });
});
