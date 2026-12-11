/**
 * planFloor(floor, seed): the whole Hollow Stair generator as a pure function. Returns terrain, objects, spots,
 * zones, lights and decor in LOCAL region coordinates plus the offset of the region inside the template map.
 * apply.ts writes a plan into a MapBuilder. Same (floor, seed) => identical plan.
 */
import type { Dir, Json } from '@/core/types';
import type { LightSpec } from '@/core/schema';
import {
  biomeOf, BOSSES, gen, genStr, hazardBudget, isBossFloor, isHallFloor, MAP_H, MAP_W, monsterBudget,
  opensVisible,
} from './floors';
import {
  BRIDGE, carveBlob, components, connectAll, distances, fatConnect, fatJoin, FLOOR, Grid, T_ACCENT, T_HALL, T_ISLAND, T_LOCKED,
  T_RESERVED, T_ROOM, T_ROUTE, thicken, tidyWater, WALL, WATER, type Pt,
} from './grid';
import { Placer, type PlacedObj } from './place';
import { classOf, placeHazards, placeNodes, placeSpawns } from './populate';
import { Rand, valueNoise } from './rand';
import { carveSetPiece, SET_PIECES, type SetPiece, type SetPieceKind } from './setpieces';
import { buildBoss, findLadderCell, stampGateHall, stampLanternHall, type BossOut, type Rect } from './special';
import { hallPillars, OPEN_BANDS, STYLES, type Room } from './styles';
import { dressFloor } from './dress';

export interface PlanSpot { name: string; x: number; y: number; facing?: Dir }
export interface PlanZone { id: string; x: number; y: number; w: number; h: number; props?: Record<string, Json> }
export interface PlanLight { x: number; y: number; light: LightSpec }
export interface PlanDecor { sprite: string; x: number; y: number; dx?: number; dy?: number; layer?: 'detail' | 'ground'; frame?: number }

export interface FloorPlan {
  floor: number;
  seed: number;
  biome: string;
  style: string;
  /** Region size and its offset inside the MAP_W × MAP_H template map. */
  w: number; h: number; ox: number; oy: number;
  grid: Grid;
  /** Terrain id per region cell (row-major). Outside the region: `wall`. */
  terrain: string[];
  wall: string;
  objects: PlacedObj[];
  spots: PlanSpot[];
  zones: PlanZone[];
  lights: PlanLight[];
  decor: PlanDecor[];
  ladder: Pt;
  arrive: Pt;
  /** Where the stairs down are (visible object, hidden rock, or the boss-floor spot); null on floor 60. */
  stairs: Pt | null;
  stairsVisible: boolean;
  spawns: { x: number; y: number; monster: string }[];
  boss: { x: number; y: number; monster: string } | null;
  setPiece: SetPieceKind | null;
  rocks: number;
  hazards: number;
  lanterns: number;
  open: number;
}

export const WARDENS = ['brumble', 'pekoe', 'sill', 'russet', 'oben', 'dolm', 'tuft', 'vesper', 'hush'];

function addPools(g: Grid, r: Rand, rooms: Room[], share: number, style: string): void {
  if (share <= 0) return;
  const target = Math.round(g.count(FLOOR) * share);
  let made = 0;
  const cand = rooms.filter((rm) => rm.w >= 6 && rm.h >= 4 && !['treasure', 'shrine', 'lantern_hall', 'gate_hall', 'arena', 'antechamber'].includes(rm.kind));
  if (style === 'gallery') cand.sort((a, b) => (b.kind === 'gallery_end' ? 1 : 0) - (a.kind === 'gallery_end' ? 1 : 0));
  const before = components(g).sizes.length;
  for (let k = 0; k < 40 && made < target && cand.length; k++) {
    const rm = style === 'gallery' && k < cand.length ? cand[k]! : r.pick(cand);
    const rx = r.range(1.8, Math.max(2, rm.w / 2)), ry = r.range(1.4, Math.max(1.6, rm.h / 2));
    const px = rm.cx + r.int(-1, 1), py = rm.cy + r.int(0, 1);
    const saved = new Uint8Array(g.c);
    // water only on floor that keeps a dry rim (no wall within one cell), never on locked cells
    const cells: Pt[] = [];
    for (let y = Math.floor(py - ry); y <= Math.ceil(py + ry); y++) for (let x = Math.floor(px - rx); x <= Math.ceil(px + rx); x++) {
      const dx = (x - px) / rx, dy = (y - py) / ry;
      if (dx * dx + dy * dy > 1 || g.get(x, y) !== FLOOR || g.has(x, y, T_LOCKED)) continue;
      let dry = true;
      for (let yy = y - 1; yy <= y + 1 && dry; yy++) for (let xx = x - 1; xx <= x + 1; xx++) if (g.get(xx, yy) === WALL) { dry = false; break; }
      if (!dry) continue;
      cells.push({ x, y });
    }
    if (cells.length < 4) continue;
    for (const q of cells) g.set(q.x, q.y, WATER);
    tidyWater(g);
    if (components(g).sizes.length > before) { g.c.set(saved); continue; }
    made += cells.length;
  }
}

function adjustOpen(g: Grid, r: Rand, band: [number, number]): void {
  for (let k = 0; k < 120 && g.openShare() < band[0]; k++) {
    // grow from the frontier: a wall cell next to walkable floor
    const pool: Pt[] = [];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      if (g.get(x, y) === WALL && g.inner(x, y) && !g.has(x, y, T_LOCKED) && (g.walk(x + 1, y) || g.walk(x - 1, y) || g.walk(x, y + 1) || g.walk(x, y - 1))) pool.push({ x, y });
    }
    if (!pool.length) break;
    const q = r.pick(pool);
    carveBlob(g, r, q.x, q.y, r.range(2.5, 4.5), r.range(1.8, 3), 0.25);
  }
  for (let k = 0; k < 60 && g.openShare() > band[1]; k++) {
    const pool: Pt[] = [];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.walk(x, y) && g.wallsAround8(x, y) === 0 && !g.has(x, y, T_LOCKED)) pool.push({ x, y });
    if (!pool.length) break;
    const q = r.pick(pool);
    const saved = new Uint8Array(g.c);
    const before = components(g).sizes.length;
    carveBlob(g, r, q.x, q.y, r.range(1.4, 2.6), r.range(1.4, 2.2), 0.3, WALL);
    if (components(g).sizes.length > before) g.c.set(saved);
  }
}

/** Connect + thicken until stable, then make sure 2-wide bodies fit through every junction. */
function settle(g: Grid, r: Rand, width: number, mode: 'L' | 'line' | 'wander'): void {
  for (let k = 0; k < 10; k++) {
    connectAll(g, r, width, mode);
    thicken(g);
    tidyWater(g);
    const joined = fatJoin(g) + fatConnect(g, r);
    const opened = thicken(g);
    const { sizes } = components(g, (x, y) => g.walk(x, y) && !g.has(x, y, T_ISLAND));
    if (sizes.length <= 2 && !joined && !opened) break;
  }
}

/**
 * Mark clear walking lanes from the arrival to every target: a breadth-first search over 2×2 blocks (so the lane
 * fits a body two tiles wide, corners included), traced back and stamped with T_ROUTE. Targets no 2×2 body can
 * reach fall back to a 1-wide path widened by one cell.
 */
function markRoutes(g: Grid, dist: Int32Array, targets: Pt[], arrive?: Pt): void {
  const W = g.w;
  const valid = (x: number, y: number) => g.walk(x, y) && g.walk(x + 1, y) && g.walk(x, y + 1) && g.walk(x + 1, y + 1);
  const bd = new Int32Array(W * g.h).fill(-1);
  if (arrive) {
    const q: number[] = [];
    for (const [ox, oy] of [[0, 0], [-1, 0], [0, -1], [-1, -1], [0, 1], [-1, 1]] as const) {
      const x = arrive.x + ox, y = arrive.y + oy;
      if (g.in(x, y) && valid(x, y) && bd[y * W + x] < 0) { bd[y * W + x] = 0; q.push(y * W + x); }
    }
    for (let h = 0; h < q.length; h++) {
      const j = q[h]!;
      const x = j % W, y = (j - x) / W;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
        if (!g.in(nx, ny)) continue;
        const k = ny * W + nx;
        if (bd[k]! < 0 && valid(nx, ny)) { bd[k] = bd[j]! + 1; q.push(k); }
      }
    }
  }
  const stampBlock = (i: number) => { const x = i % W, y = (i - x) / W; g.mark(x, y, T_ROUTE); g.mark(x + 1, y, T_ROUTE); g.mark(x, y + 1, T_ROUTE); g.mark(x + 1, y + 1, T_ROUTE); };
  const fallback: Pt[] = [];
  for (const t of targets) {
    let best = -1, bestD = Infinity;
    for (let dy = -3; dy <= 2; dy++) for (let dx = -3; dx <= 2; dx++) {
      const x = t.x + dx, y = t.y + dy;
      if (!g.in(x, y) || bd[y * W + x]! < 0) continue;
      const d = Math.abs(dx) + Math.abs(dy);
      if (d < bestD) { bestD = d; best = y * W + x; }
    }
    if (best < 0) { fallback.push(t); continue; }
    let cur = best;
    for (let guard = 0; guard < 4000; guard++) {
      stampBlock(cur);
      if (bd[cur] === 0) break;
      const x = cur % W, y = (cur - x) / W;
      let next = -1;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
        if (!g.in(nx, ny)) continue;
        const k = ny * W + nx;
        if (bd[k]! >= 0 && bd[k]! < bd[cur]! && (next < 0 || (g.has(nx, ny, T_ROUTE) && !g.has(next % W, Math.floor(next / W), T_ROUTE)))) next = k;
      }
      if (next < 0) break;
      cur = next;
    }
  }
  markCellRoutes(g, dist, fallback);
}

function markCellRoutes(g: Grid, dist: Int32Array, targets: Pt[]): void {
  if (!targets.length) return;
  const before = new Uint8Array(g.tag);
  for (const t of targets) {
    // nearest reachable cell to the target
    let best = -1, bd = Infinity;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const x = t.x + dx, y = t.y + dy;
      if (!g.in(x, y) || dist[y * g.w + x]! < 0) continue;
      const d = Math.abs(dx) + Math.abs(dy);
      if (d < bd) { bd = d; best = y * g.w + x; }
    }
    if (best < 0) continue;
    let cur = best;
    for (let guard = 0; guard < 4000 && dist[cur]! > 0; guard++) {
      const x = cur % g.w, y = (cur - x) / g.w;
      g.mark(x, y, T_ROUTE);
      let next = -1;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
        if (!g.in(nx, ny)) continue;
        const k = ny * g.w + nx;
        if (dist[k]! >= 0 && dist[k]! < dist[cur]! && (next < 0 || (g.has(nx, ny, T_ROUTE) && !g.has(next % g.w, Math.floor(next / g.w), T_ROUTE)))) next = k;
      }
      if (next < 0) break;
      cur = next;
    }
  }
  // widen the new 1-wide paths by one cell all round
  const lane: number[] = [];
  for (let i = 0; i < g.tag.length; i++) if (g.tag[i]! & T_ROUTE && !(before[i]! & T_ROUTE)) lane.push(i);
  for (const i of lane) {
    const x = i % g.w, y = (i - x) / g.w;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (g.walk(x + dx, y + dy)) g.mark(x + dx, y + dy, T_ROUTE);
  }
}

/** Secondary floor patches (only where the art reads well: packed earth in the cellars). */
const ACCENT: Record<string, { terrain: string; threshold: number; scale: number }> = {
  root_cellars: { terrain: 'dirt', threshold: 0.6, scale: 5 },
};

function terrainOf(g: Grid, plan: { biome: string }, floorT: string, wallT: string, waterT: string): string[] {
  const out = new Array<string>(g.w * g.h);
  const acc = ACCENT[plan.biome];
  const noise = acc ? valueNoise(g.w * 31 + g.h, acc.scale) : null;
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const i = y * g.w + x;
    const c = g.c[i];
    if (c === WALL) out[i] = g.tag[i]! & T_HALL && plan.biome !== 'lantern_vaults' ? 'vault_wall' : wallT;
    else if (c === WATER) out[i] = waterT;
    else if (c === BRIDGE) {
      const wEW = g.get(x - 1, y) === WATER || g.get(x + 1, y) === WATER;
      const wNS = g.get(x, y - 1) === WATER || g.get(x, y + 1) === WATER;
      out[i] = wEW && !wNS ? 'bridge_wood_ns' : 'bridge_wood';
    } else if (g.tag[i]! & T_HALL) out[i] = 'vault_floor';
    else if (acc && noise && noise(x, y) > acc.threshold && !(g.tag[i]! & T_ROOM && plan.biome === 'lantern_vaults' && g.wallsAround8(x, y) === 0)) {
      out[i] = acc.terrain; g.mark(x, y, T_ACCENT);
    } else out[i] = floorT;
  }
  return out;
}

export function planFloor(floor: number, seed: number): FloorPlan {
  const biome = biomeOf(floor);
  const style = genStr(biome, 'style', 'warren');
  const w = Math.min(MAP_W, gen(biome, 'width', 40)), h = Math.min(MAP_H, gen(biome, 'height', 30));
  const g = new Grid(w, h);
  const r = new Rand(seed);
  const corridorW = Math.max(2, gen(biome, 'corridor', 2));
  const plan: FloorPlan = {
    floor, seed, biome: biome.id, style, w, h, ox: Math.floor((MAP_W - w) / 2), oy: Math.floor((MAP_H - h) / 2), grid: g,
    terrain: [], wall: biome.wall, objects: [], spots: [], zones: [], lights: [], decor: [],
    ladder: { x: 0, y: 0 }, arrive: { x: 0, y: 0 }, stairs: null, stairsVisible: false, spawns: [], boss: null,
    setPiece: null, rocks: 0, hazards: 0, lanterns: 0, open: 0,
  };

  let rooms: Room[] = [];
  let corridors: Pt[] = [];
  let chokes: Pt[] = [];
  let veins: Pt[] = [];
  let boss: BossOut | null = null;
  let hall: ReturnType<typeof stampLanternHall> | null = null;
  let gate: ReturnType<typeof stampGateHall> | null = null;
  let sp: SetPiece | null = null;

  if (isBossFloor(floor)) {
    boss = buildBoss(g, r, floor);
    rooms = boss.rooms;
    settle(g, r, 2, 'L');
  } else {
    if (isHallFloor(floor)) hall = stampLanternHall(g, r);
    else if (floor === 31 || floor === 51) gate = stampGateHall(g, r);
    const out = STYLES[style]!(g, r, { corridor: corridorW, rooms: gen(biome, 'rooms', 0.5) });
    rooms = out.rooms; corridors = out.corridors; chokes = out.chokes; veins = out.veins;
    if (hall) rooms.unshift(hall.room);
    if (gate) rooms.unshift(gate.room);
    // set piece: one every few floors
    const pool = SET_PIECES[biome.id] ?? [];
    if (pool.length && (floor % 3 === 1 || r.chance(0.35)) && !hall) {
      const kind = r.weighted(pool, (e) => e[1])![0];
      sp = carveSetPiece(g, r, kind, rooms);
      if (sp?.room) rooms.push(sp.room);
      plan.setPiece = sp?.kind ?? null;
    }
    addPools(g, r, rooms, gen(biome, 'water', 0), style);
    adjustOpen(g, r, OPEN_BANDS[style] ?? [0.4, 0.75]);
    settle(g, r, 2, style === 'halls' || style === 'warren' ? 'L' : 'wander');
    if (style === 'halls') hallPillars(g, r, rooms);
    settle(g, r, 2, 'L');
  }

  // ---- arrival
  if (boss) plan.ladder = boss.ladder;
  else if (hall) plan.ladder = hall.ladder;
  else if (gate) plan.ladder = gate.ladder;
  else {
    const corner = r.pick([{ x: 0, y: 0 }, { x: w, y: 0 }, { x: 0, y: h }, { x: w, y: h }]);
    const start = rooms.filter((rm) => rm.kind !== 'treasure' && rm.kind !== 'shrine').sort((a, b) => Math.hypot(a.cx - corner.x, a.cy - corner.y) - Math.hypot(b.cx - corner.x, b.cy - corner.y))[0];
    const near = start ? { x: start.cx, y: start.y } : { x: Math.floor(w / 2), y: 4 };
    plan.ladder = findLadderCell(g, near) ?? findLadderCell(g, { x: w / 2, y: h / 2 }) ?? near;
  }
  plan.arrive = { x: plan.ladder.x, y: plan.ladder.y + 1 };
  const p = new Placer(g);
  // the calm halls stay clear: nothing but their fixtures
  for (const rm of [hall?.room, gate?.room]) if (rm) for (let y = rm.y; y < rm.y + rm.h; y++) for (let x = rm.x; x < rm.x + rm.w; x++) g.mark(x, y, T_RESERVED);
  p.reserve(plan.arrive.x, plan.arrive.y, 1);
  g.mark(plan.ladder.x, plan.ladder.y, T_RESERVED);
  p.put('depths.ladder_up', plan.ladder.x, plan.ladder.y, undefined, { reserved: true, route: true, anyFlow: true });
  plan.spots.push({ name: 'arrive', x: plan.arrive.x, y: plan.arrive.y, facing: 'down' }, { name: 'default', x: plan.arrive.x, y: plan.arrive.y, facing: 'down' }, { name: 'entry', x: plan.arrive.x, y: plan.arrive.y, facing: 'down' });
  plan.spots.push({ name: 'ladder', x: plan.ladder.x, y: plan.ladder.y });

  const dist = distances(g, plan.arrive);
  let maxD = 0;
  for (const d of dist) if (d > maxD) maxD = d;
  const targets: Pt[] = rooms.map((rm) => ({ x: rm.cx, y: rm.cy }));
  markRoutes(g, dist, targets, plan.arrive);

  // ---- waypoint
  const wp = boss?.waypoint ?? hall?.waypoint ?? null;
  if (wp) {
    g.mark(wp.x, wp.y + 1, T_RESERVED);
    p.put('depths.waypoint', wp.x, wp.y, undefined, { reserved: true, route: true, anyFlow: true });
    plan.spots.push({ name: 'waypoint', x: wp.x, y: wp.y + 1, facing: 'up' });
  }

  // ---- stairs
  if (boss) {
    plan.boss = { x: boss.boss.x, y: boss.boss.y, monster: BOSSES[floor]! };
    plan.spots.push({ name: 'boss', x: boss.boss.x, y: boss.boss.y });
    plan.spots.push({ name: 'chest', x: boss.chest.x, y: boss.chest.y });
    p.reserve(boss.boss.x, boss.boss.y, 2);
    p.reserve(boss.chest.x, boss.chest.y, 1);
    if (boss.stairs) {
      plan.stairs = boss.stairs;
      plan.spots.push({ name: 'stairs', x: boss.stairs.x, y: boss.stairs.y });
      p.reserve(boss.stairs.x, boss.stairs.y, 1);
    }
  } else {
    const farRooms = rooms.filter((rm) => {
      const d = dist[rm.cy * w + rm.cx] ?? -1;
      return d >= maxD * 0.6 && rm.kind !== 'treasure' && rm.kind !== 'shrine';
    });
    const visible = opensVisible(floor) || (farRooms.length > 0 && r.chance(0.18));
    if (visible) {
      const rm = farRooms.length ? r.pick(farRooms) : null;
      const cand: Pt[] = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!p.fits('depths.stairs_down', x, y) || g.wallsAround8(x, y) > 0) continue;
        const d = dist[y * w + x]!;
        if (d < maxD * 0.55) continue;
        if (rm && (x < rm.x || x >= rm.x + rm.w || y < rm.y || y >= rm.y + rm.h)) continue;
        cand.push({ x, y });
      }
      if (!cand.length) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p.fits('depths.stairs_down', x, y) && dist[y * w + x]! >= maxD * 0.5) cand.push({ x, y });
      const at = cand.length ? r.pick(cand) : null;
      if (at && p.put('depths.stairs_down', at.x, at.y)) {
        plan.stairs = at; plan.stairsVisible = true;
        p.reserve(at.x, at.y, 1);
        markRoutes(g, dist, [at], plan.arrive);
        plan.spots.push({ name: 'stairs', x: at.x, y: at.y });
      }
    }
  }

  // ---- fixtures, set pieces, boss dressing, lights and decor
  dressFloor({ g, r, p, plan, rooms, boss, hall, gate, sp, dist, maxD });

  // ---- nodes (not in boss arenas)
  if (!boss) {
    const counts = placeNodes(g, p, r, { floor, biome: biome.id, density: gen(biome, 'rocks', 0.2), rooms, veins, dist, arrive: plan.arrive });
    plan.rocks = Object.values(counts).reduce((a, b) => a + b, 0);
    if (!plan.stairs) {
      // hide the stairs under a plain rock far from the ladder
      const rocks = p.objects.filter((o) => classOf(o.type) === 'rock');
      const far = rocks.filter((o) => (dist[o.y * w + o.x] ?? 0) >= maxD * 0.55);
      const pick = (far.length ? far : rocks);
      if (pick.length) {
        const o = r.pick(pick);
        o.state = { ...(o.state ?? {}), stairs: true };
        plan.stairs = { x: o.x, y: o.y };
        plan.spots.push({ name: 'stairs', x: o.x, y: o.y });
      } else {
        // no rocks at all (never expected): stairs in view at the farthest free cell
        let best: Pt | null = null, bd = -1;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p.fits('depths.stairs_down', x, y) && dist[y * w + x]! > bd) { bd = dist[y * w + x]!; best = { x, y }; }
        if (best && p.put('depths.stairs_down', best.x, best.y)) { plan.stairs = best; plan.stairsVisible = true; plan.spots.push({ name: 'stairs', x: best.x, y: best.y }); }
      }
    }
    // hazards and monsters
    const hz = placeHazards(g, p, r, genStr(biome, 'hazards').split(',').map((s) => s.trim()).filter(Boolean), hazardBudget(floor), { rooms, corridors, chokes, arrive: plan.arrive });
    plan.hazards = hz.length;
    hz.forEach((hzd, i) => {
      if (hzd.type === 'depths.mist_bank') plan.zones.push({ id: `mist.${i}`, x: hzd.x - 1, y: hzd.y - 1, w: 5, h: 5, props: { mist: 0.55 } });
    });
    plan.spawns = placeSpawns(g, p, r, floor, biome.id, monsterBudget(floor), dist, gen(biome, 'packSize', 1));
    plan.spawns.forEach((s, i) => plan.spots.push({ name: `spawn.${i}.${s.monster}`, x: s.x, y: s.y }));
  }

  plan.objects = p.objects;
  plan.lanterns = p.objects.filter((o) => o.type === 'depths.vault_lantern').length;
  plan.open = g.openShare();
  plan.terrain = terrainOf(g, plan, biome.floor, biome.wall, genStr(biome, 'waterTerrain', 'cave_water'));
  return plan;
}

export type { Rect };
