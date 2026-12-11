/**
 * Population: breakable nodes by biome/floor weights (`NodeDef.spawn`), ore veins clustered in wall-side pockets,
 * rare gem clusters in corners, jars lining store-rooms, crates, glow-moss; hazards by their placement rules;
 * monster spawn points with the monster picked from `MonsterDef.spawn`. Pure.
 */
import type { NodeDef, MonsterDef } from '@/core/schema';
import NODES from '@/content/nodes/depths';
import UPPER from '@/content/monsters/depths_upper';
import LOWER from '@/content/monsters/depths_lower';
import { FLOOR, Grid, T_HALL, T_ROOM, T_ROUTE, WATER, type Pt } from './grid';
import { Placer } from './place';
import type { Rand } from './rand';
import type { Room } from './styles';

export type NodeClass = 'rock' | 'vein' | 'gem' | 'seam' | 'moss' | 'jar' | 'crate';

export function classOf(id: string): NodeClass {
  if (id.startsWith('depths.rock_')) return 'rock';
  if (id.startsWith('depths.gem_')) return 'gem';
  if (id === 'depths.seam_mistglass' || id === 'depths.seam_ember') return 'seam';
  if (id.startsWith('depths.vein_') || id === 'depths.seam_coal') return 'vein';
  if (id === 'depths.glowmoss_clump') return 'moss';
  if (id === 'depths.storage_jar') return 'jar';
  return 'crate';
}

function matches(e: { biome?: string[]; floors?: [number, number] }, floor: number, biome: string): boolean {
  if (e.biome && !e.biome.includes(biome)) return false;
  if (e.floors && (floor < e.floors[0] || floor > e.floors[1])) return false;
  return true;
}

/** Spawn weight of every Depths node on a floor (0-weight nodes omitted). */
export function nodeWeights(floor: number, biome: string, nodes: readonly NodeDef[] = NODES): Map<string, number> {
  const out = new Map<string, number>();
  for (const n of nodes) {
    let w = 0;
    for (const e of n.spawn ?? []) if (matches(e, floor, biome)) w += e.weight;
    if (w > 0) out.set(n.id, w);
  }
  return out;
}

const REGULARS: MonsterDef[] = [...UPPER, ...LOWER].filter((m) => !m.boss && m.ai !== 'boss');

/** Weighted monster pick for a floor (undefined if nothing lives here). */
export function pickMonster(r: Rand, floor: number, biome: string): string | undefined {
  const pool: [string, number][] = [];
  for (const m of REGULARS) {
    let w = 0;
    for (const e of m.spawn ?? []) if (matches(e, floor, biome)) w += e.weight;
    if (w > 0) pool.push([m.id, w]);
  }
  return r.weighted(pool, (p) => p[1])?.[0];
}

export interface PopulateCtx {
  floor: number;
  biome: string;
  density: number;
  rooms: Room[];
  veins: Pt[];
  dist: Int32Array;
  arrive: Pt;
}

/** Breakable nodes. Returns how many of each class were placed. */
export function placeNodes(g: Grid, p: Placer, r: Rand, c: PopulateCtx): Record<NodeClass, number> {
  const counts: Record<NodeClass, number> = { rock: 0, vein: 0, gem: 0, seam: 0, moss: 0, jar: 0, crate: 0 };
  const weights = nodeWeights(c.floor, c.biome);
  const byClass = new Map<NodeClass, [string, number][]>();
  let total = 0;
  for (const [id, w] of weights) {
    const k = classOf(id);
    if (!byClass.has(k)) byClass.set(k, []);
    byClass.get(k)!.push([id, w]);
    total += w;
  }
  const classW = (k: NodeClass) => (byClass.get(k) ?? []).reduce((s, e) => s + e[1], 0);
  const pick = (k: NodeClass): string | undefined => r.weighted(byClass.get(k) ?? [], (e) => e[1])?.[0];

  // free floor cells (not route), split into wall-side and open
  const near = (q: Pt) => Math.abs(q.x - c.arrive.x) + Math.abs(q.y - c.arrive.y) < 5;
  const cells: Pt[] = [];
  let floorCells = 0;
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if (g.get(x, y) !== FLOOR || near({ x, y })) continue;
    floorCells++;
    if (p.fits('depths.rock_cellar', x, y)) cells.push({ x, y });
  }
  // the budget follows all open floor; the lanes stay clear, so tight floors pack their rooms a little denser
  const budget = Math.min(Math.round(cells.length * 0.6), Math.round(floorCells * c.density * 0.7));
  const share = (k: NodeClass) => (total ? classW(k) / total : 0);
  const want: Record<NodeClass, number> = {
    rock: 0, vein: Math.round(budget * share('vein')), gem: 0, seam: Math.round(budget * share('seam')),
    moss: Math.round(budget * share('moss')), jar: Math.round(budget * share('jar')), crate: Math.max(0, Math.round(budget * share('crate'))),
  };
  // gems are rare: about half their weight share, at least sometimes one
  const gemExp = budget * share('gem') * 0.5;
  want.gem = Math.floor(gemExp) + (r.chance(gemExp - Math.floor(gemExp)) ? 1 : 0);
  want.rock = Math.max(0, budget - want.vein - want.gem - want.seam - want.moss - want.jar - want.crate);

  const wallSide = (q: Pt) => g.touchesWall4(q.x, q.y);
  const put = (k: NodeClass, id: string | undefined, q: Pt): boolean => {
    if (!id || !p.put(id, q.x, q.y)) return false;
    counts[k]++;
    return true;
  };

  // jars: rows along the north wall of store-rooms first, then small groups by walls
  const rows = c.rooms.filter((rm) => rm.kind === 'storeroom' || rm.kind === 'hall' || rm.kind === 'great_hall' || rm.kind === 'treasure');
  for (const rm of r.shuffle([...rows])) {
    if (counts.jar >= want.jar) break;
    for (let x = rm.x; x < rm.x + rm.w && counts.jar < want.jar; x++) {
      const y = rm.y;
      if (g.get(x, y - 1) !== FLOOR && g.get(x, y) === FLOOR && (x - rm.x) % 4 !== 3) put('jar', 'depths.storage_jar', { x, y });
    }
  }
  // veins and seams in wall-side pockets (clusters of 2–4)
  const pocket = (k: 'vein' | 'seam', along?: Pt[]): void => {
    const pool = (along?.length ? along.filter((q) => g.get(q.x, q.y) === FLOOR) : cells).filter(wallSide);
    let guard = 0;
    while (counts[k] < want[k] && guard++ < 200 && pool.length) {
      const id = pick(k);
      const start = r.pick(pool);
      const size = r.int(2, 4);
      const queue = [start];
      let placed = 0;
      for (let qi = 0; qi < queue.length && placed < size && counts[k] < want[k]; qi++) {
        const q = queue[qi]!;
        if (wallSide(q) && put(k, id, q)) placed++;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const n = { x: q.x + dx, y: q.y + dy };
          if (g.get(n.x, n.y) === FLOOR && wallSide(n) && !queue.some((z) => z.x === n.x && z.y === n.y)) queue.push(n);
        }
      }
    }
  };
  pocket('vein');
  pocket('seam', c.veins);
  if (counts.seam < want.seam) pocket('seam');
  // gems: deep corners
  const corners = cells.filter((q) => g.wallsAround8(q.x, q.y) >= 5);
  for (const q of r.shuffle([...corners])) { if (counts.gem >= want.gem) break; put('gem', pick('gem'), q); }
  // glow-moss in damp clumps along walls
  const mossCells = cells.filter(wallSide);
  for (let guard = 0; counts.moss < want.moss && guard < 300 && mossCells.length; guard++) {
    const q = r.pick(mossCells);
    put('moss', 'depths.glowmoss_clump', q);
    for (const [dx, dy] of r.shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]).slice(0, 2)) {
      if (counts.moss < want.moss && g.touchesWall4(q.x + dx, q.y + dy)) put('moss', 'depths.glowmoss_clump', { x: q.x + dx, y: q.y + dy });
    }
  }
  // crates in room corners, in pairs
  const roomCorners = cells.filter((q) => g.has(q.x, q.y, T_ROOM) && g.wallsAround8(q.x, q.y) >= 3);
  for (const q of r.shuffle([...roomCorners])) {
    if (counts.crate >= want.crate) break;
    if (put('crate', 'depths.supply_crate', q) && r.chance(0.5)) put('crate', 'depths.supply_crate', { x: q.x + 1, y: q.y });
  }
  // the rest: plain rocks in clumps of 2–7 (rock falls, rubble heaps) with clean floor between them
  const rockId = pick('rock');
  const seeds = r.shuffle(cells.filter((q) => p.free(q.x, q.y)));
  const minGap = 3;
  const clumps: Pt[] = [];
  for (const s of seeds) {
    if (counts.rock >= want.rock) break;
    if (!p.free(s.x, s.y) || clumps.some((c2) => Math.abs(c2.x - s.x) + Math.abs(c2.y - s.y) < minGap + 3)) continue;
    // halls stay mostly clear; walls and room corners attract rubble
    if (g.has(s.x, s.y, T_HALL) && r.chance(0.7)) continue;
    if (g.wallsAround8(s.x, s.y) === 0 && r.chance(0.45)) continue;
    clumps.push(s);
    const size = r.int(2, 5);
    const queue = [s];
    let n = 0;
    for (let qi = 0; qi < queue.length && n < size && counts.rock < want.rock; qi++) {
      const q = queue[qi]!;
      if (r.chance(qi === 0 ? 1 : 0.62) && put('rock', rockId, q)) n++;
      for (const [dx, dy] of r.shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][])) {
        const nq = { x: q.x + dx, y: q.y + dy };
        if (g.get(nq.x, nq.y) === FLOOR && p.fits(rockId ?? 'depths.rock_cellar', nq.x, nq.y) && !near(nq)) queue.push(nq);
      }
    }
  }
  return counts;
}

/** Hazard objects by their rules; returns their positions. */
export function placeHazards(g: Grid, p: Placer, r: Rand, types: string[], budget: number, c: {
  rooms: Room[]; corridors: Pt[]; chokes: Pt[]; arrive: Pt;
}): { type: string; x: number; y: number }[] {
  const out: { type: string; x: number; y: number }[] = [];
  if (!types.length || budget <= 0) return out;
  const far = (q: Pt) => Math.abs(q.x - c.arrive.x) + Math.abs(q.y - c.arrive.y) >= 6;
  const tryAt = (type: string, pts: Pt[]): boolean => {
    for (const q of r.shuffle(pts.filter(far))) {
      if (p.put(type, q.x, q.y, { beat: out.length % 4 })) { out.push({ type, x: q.x, y: q.y }); return true; }
    }
    return false;
  };
  const allFloor: Pt[] = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.get(x, y) === FLOOR) allFloor.push({ x, y });
  const nearWater = allFloor.filter((q) => {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (g.get(q.x + dx, q.y + dy) === WATER) return true;
    return false;
  });
  const centres = c.rooms.flatMap((rm) => [{ x: rm.cx, y: rm.cy }, { x: rm.cx - 1, y: rm.cy - 1 }, { x: rm.cx + 1, y: rm.cy }]);
  for (let k = 0; k < budget; k++) {
    const type = types[k % types.length]!;
    let ok = false;
    switch (type) {
      case 'depths.loose_ceiling': ok = tryAt(type, c.corridors) || tryAt(type, allFloor); break;
      case 'depths.drip_slick': ok = tryAt(type, nearWater) || tryAt(type, allFloor); break;
      case 'depths.mist_bank': ok = tryAt(type, centres.map((q) => ({ x: q.x - 1, y: q.y - 1 }))) || tryAt(type, allFloor); break;
      case 'depths.steam_vent':
      case 'depths.ember_crack': ok = tryAt(type, c.chokes) || tryAt(type, c.corridors) || tryAt(type, allFloor); break;
      case 'depths.dream_pool': ok = tryAt(type, centres) || tryAt(type, allFloor); break;
      default: ok = tryAt(type, allFloor);
    }
    if (!ok) break;
  }
  return out;
}

/**
 * Monster spawn points spread over the floor, away from the ladder. `packSize` > 1 (biome `gen.packSize`) groups
 * them: each pack is a leader point plus followers 1–2 tiles away, often of the same kind (the budget is unchanged;
 * the floor simply has fewer, bigger encounters — fix-depths QD-09). In packed biomes the first pack waits just past the ladder.
 */
export function placeSpawns(g: Grid, p: Placer, r: Rand, floor: number, biome: string, budget: number, dist: Int32Array, packSize = 1): { x: number; y: number; monster: string }[] {
  const out: { x: number; y: number; monster: string }[] = [];
  if (budget <= 0) return out;
  const cand: Pt[] = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const d = dist[y * g.w + x]!;
    if (d >= 10 && g.get(x, y) === FLOOR && p.free(x, y)) cand.push({ x, y });
  }
  r.shuffle(cand);
  // packs (biome 2+): the first pack waits in the rooms just past the ladder (6–16 steps), so a floor rarely passes
  // without a meeting; the rest spread over the floor as before. The Root Cellars stay gentle: no greeting pack.
  if (packSize > 1) {
    const greet = (q: Pt) => { const d = dist[q.y * g.w + q.x]!; return d >= 6 && d <= 16; };
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      const d = dist[y * g.w + x]!;
      if (d >= 6 && d < 10 && g.get(x, y) === FLOOR && p.free(x, y)) cand.push({ x, y });
    }
    const first = r.shuffle(cand.filter(greet));
    cand.sort((a, b) => (greet(b) ? 1 : 0) - (greet(a) ? 1 : 0));
    if (first.length) { cand.splice(cand.indexOf(first[0]!), 1); cand.unshift(first[0]!); }
  }
  const taken = (q: Pt) => out.some((s) => s.x === q.x && s.y === q.y);
  const near = new Set(cand.map((q) => q.y * g.w + q.x));
  let packs = 0;
  for (let gap = 6 + (packSize > 1 ? 4 : 0); gap >= 2 && out.length < budget; gap -= 2) {
    for (const q of cand) {
      if (out.length >= budget) break;
      if (out.some((s) => Math.abs(s.x - q.x) + Math.abs(s.y - q.y) < gap)) continue;
      // only the first (greeting) pack may sit closer than 10 steps to the ladder
      if (packs > 0 && dist[q.y * g.w + q.x]! < 10) continue;
      packs++;
      const monster = pickMonster(r, floor, biome);
      if (!monster) return out;
      out.push({ x: q.x, y: q.y, monster });
      // followers: same kind more often than not
      let n = 1;
      for (const [dx, dy] of r.shuffle([[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]] as [number, number][])) {
        if (n >= packSize || out.length >= budget) break;
        const f = { x: q.x + dx, y: q.y + dy };
        if (!near.has(f.y * g.w + f.x) || taken(f)) continue;
        out.push({ ...f, monster: r.chance(0.6) ? monster : pickMonster(r, floor, biome) ?? monster });
        n++;
      }
    }
  }
  return out;
}
