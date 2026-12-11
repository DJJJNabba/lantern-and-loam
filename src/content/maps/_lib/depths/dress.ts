/**
 * Dressing: dead vault lanterns in carved niches, chests, set-piece fittings (treasure, shrine inscriptions, garden,
 * stream fishing spots), lantern-hall braziers, gate halls, boss-arena fixtures (jar ring, vents, votive lights, the
 * Wardens' Bed), map lights and decor. Mutates the plan/placer; pure otherwise.
 */
import type { LightSpec } from '@/core/schema';
import { biomeOf, gen, lanternBudget } from './floors';
import { FLOOR, Grid, T_HALL, T_LOCKED, T_RESERVED, T_ROOM, T_ROUTE, WALL, WATER, type Pt } from './grid';
import type { Placer } from './place';
import type { FloorPlan } from './plan';
import { hash32, type Rand } from './rand';
import { bankCells, type SetPiece } from './setpieces';
import type { BossOut, GateHallOut, HallOut } from './special';
import type { Room } from './styles';

const WARM: LightSpec = { radius: 56, color: [1.0, 0.72, 0.4], intensity: 0.85, flicker: 0.3 };
const CANDLE: LightSpec = { radius: 36, color: [1.0, 0.78, 0.45], intensity: 0.7, flicker: 0.45 };
const TEAL: LightSpec = { radius: 44, color: [0.4, 0.95, 0.8], intensity: 0.45 };
const VOTIVE: LightSpec = { radius: 30, color: [0.75, 0.68, 1.0], intensity: 0.55, flicker: 0.15 };
const COOL: LightSpec = { radius: 48, color: [0.7, 0.8, 1.0], intensity: 0.5 };
const FLAME: LightSpec = { radius: 110, color: [1.0, 0.82, 0.5], intensity: 1.0, flicker: 0.2 };

/** Shrine inscriptions per biome: a LoreDef id (read through the `sign` behaviour) or a plain text. */
const SHRINE: Record<string, { lore?: string; text?: string }[]> = {
  root_cellars: [{ text: 'Harvest tallies scratched into the clay: nine strokes and a sheaf, nine strokes and a sheaf, row under row, until the wall runs out.' }],
  drip_galleries: [{ lore: 'inscription_counting_pools' }],
  lantern_vaults: [{ lore: 'inscription_vault_lantern' }, { lore: 'song_kindling_song' }],
  mistglass_seams: [{ lore: 'inscription_mistglass_workshop' }],
  ember_roots: [{ lore: 'inscription_bell_mould' }],
  sleeping_deep: [{ text: 'Nine shallow dots carved in a ring. One is worn smooth, as if a thumb rested there for a very long time.' }],
};

export const GATE_TEXT = {
  gates: "Dolm's Gates. Two slabs of grey stone, a badger's paw-print pressed into each as deep as a fist. While the Stone lantern burns, they stand open.",
  door: "The Deep Door: one round slab of white stone, no handle and no hinge. Carved at the height of a child's eyes: «For the one who woke me.»",
  past_gates: "The Gates stand open behind you. Under the paw-prints, in Hollen marks: «Down is a promise. Keep it.»",
  past_door: 'The Deep Door rolls shut behind you with a sound like a long breath out. The air is warmer here, and very quiet.',
};

export interface DressCtx {
  g: Grid; r: Rand; p: Placer; plan: FloorPlan; rooms: Room[];
  boss: BossOut | null; hall: HallOut | null; gate: GateHallOut | null; sp: SetPiece | null;
  dist: Int32Array; maxD: number;
}

function light(plan: FloorPlan, q: Pt, l: LightSpec): void { plan.lights.push({ x: q.x, y: q.y, light: { ...l } }); }

/** Carve a lantern niche into the wall above a floor cell; returns the niche cell (lantern goes there). */
function niches(g: Grid, r: Rand, p: Placer, n: number, dist: Int32Array): Pt[] {
  const out: Pt[] = [];
  const cand: Pt[] = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if (g.get(x, y) !== FLOOR || !p.free(x, y) || g.has(x, y, T_RESERVED) || dist[y * g.w + x]! < 0) continue;
    let ok = true;
    for (let k = 1; k <= 4 && ok; k++) if (g.get(x, y - k) !== WALL || g.has(x, y - k, T_LOCKED)) ok = false;
    if (!ok || g.get(x - 1, y - 1) !== WALL || g.get(x + 1, y - 1) !== WALL) continue;
    cand.push({ x, y });
  }
  // halls first, then anything, spread apart
  r.shuffle(cand);
  cand.sort((a, b) => (g.has(b.x, b.y, T_HALL) ? 1 : 0) - (g.has(a.x, a.y, T_HALL) ? 1 : 0));
  for (const c of cand) {
    if (out.length >= n) break;
    if (out.some((q) => Math.abs(q.x - c.x) + Math.abs(q.y - c.y) < 9)) continue;
    g.set(c.x, c.y - 1, FLOOR, true);
    g.mark(c.x, c.y - 1, T_LOCKED);
    if (p.put('depths.vault_lantern', c.x, c.y - 1, undefined, { reserved: true, route: true, anyFlow: true })) {
      g.mark(c.x, c.y, T_RESERVED);
      out.push({ x: c.x, y: c.y - 1 });
    } else g.set(c.x, c.y - 1, WALL, true);
  }
  // no room for a niche: stand the lantern against a north wall instead
  if (out.length < n) {
    const wallSide: Pt[] = [];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      if (g.get(x, y) === FLOOR && g.get(x, y - 1) === WALL && g.walk(x, y + 1) && dist[y * g.w + x]! >= 0) wallSide.push({ x, y });
    }
    for (const c of r.shuffle(wallSide)) {
      if (out.length >= n) break;
      if (out.some((q) => Math.abs(q.x - c.x) + Math.abs(q.y - c.y) < 6)) continue;
      if (p.put('depths.vault_lantern', c.x, c.y, undefined, { route: true })) { g.mark(c.x, c.y + 1, T_RESERVED); out.push(c); }
    }
  }
  return out;
}

function shrine(ctx: DressCtx, rm: Room): void {
  const { p, plan, r } = ctx;
  const lines = SHRINE[plan.biome] ?? [];
  let pick = lines.length ? r.pick(lines) : { text: 'A carved stone. The marks are worn past reading.' };
  if (plan.floor === 38) pick = { lore: 'delvers_log_floor_38' };
  const type = plan.biome === 'lantern_vaults' ? 'struct.ruin_wall' : 'struct.marker_nine';
  const at = putFirst(ctx, type, { ...pick }, roomCells(rm, true));
  if (at) {
    plan.spots.push({ name: 'shrine', x: at.x, y: at.y + 1, facing: 'up' });
    light(plan, { x: Math.min(rm.x + rm.w - 1, at.x + (type === 'struct.ruin_wall' ? 2 : 1)), y: at.y + 1 }, CANDLE);
    light(plan, { x: Math.max(rm.x, at.x - 1), y: at.y + 1 }, CANDLE);
  }
}

/** Cells of a room, its back (north) row first. */
function roomCells(rm: Room, backFirst: boolean): Pt[] {
  const out: Pt[] = [];
  for (let y = rm.y; y < rm.y + rm.h; y++) for (let x = rm.x; x < rm.x + rm.w; x++) out.push({ x, y });
  if (!backFirst) return out;
  return out.sort((a, b) => a.y - b.y || Math.abs(a.x - rm.cx) - Math.abs(b.x - rm.cx));
}

/** Put an unbreakable fixture on the first candidate that does not cut a passage. */
function putFirst(ctx: DressCtx, type: string, state: Record<string, string>, cells: Pt[]): Pt | null {
  for (const route of [false, true]) for (const c of cells) {
    if (!ctx.g.walk(c.x, c.y + 1)) continue;
    if (ctx.p.put(type, c.x, c.y, state, { reserved: true, route })) return c;
  }
  return null;
}

function chestIn(ctx: DressCtx, rm: Room | null): boolean {
  const { g, p, plan, dist, maxD } = ctx;
  const ok = (x: number, y: number) => p.fits('depths.chest', x, y) && g.touchesWall4(x, y) && dist[y * g.w + x]! >= 0;
  const cells: Pt[] = [];
  if (rm) for (let y = rm.y; y < rm.y + rm.h; y++) for (let x = rm.x; x < rm.x + rm.w; x++) if (ok(x, y)) cells.push({ x, y });
  if (!cells.length) for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (ok(x, y) && dist[y * g.w + x]! >= maxD * 0.5) cells.push({ x, y });
  for (const c of ctx.r.shuffle(cells)) {
    if (!p.put('depths.chest', c.x, c.y)) continue;
    plan.spots.push({ name: 'chest', x: c.x, y: c.y + (g.walk(c.x, c.y + 1) ? 1 : 0) });
    return true;
  }
  return false;
}

export function dressFloor(ctx: DressCtx): void {
  const { g, r, p, plan, rooms, boss, hall, gate, sp, dist } = ctx;
  const biome = biomeOf(plan.floor);

  // ---- lantern hall
  if (hall) {
    for (const b of hall.braziers) light(plan, b, WARM);
    plan.zones.push({ id: 'lantern_hall', x: hall.room.x, y: hall.room.y, w: hall.room.w, h: hall.room.h, props: { calm: true } });
    for (let x = hall.room.x + 1; x < hall.room.x + hall.room.w - 1; x += 3) plan.decor.push({ sprite: 'decor.pebbles.a', x, y: hall.room.y + hall.room.h - 1 });
  }
  // ---- gate hall past Dolm's Gates / the Deep Door
  if (gate) {
    const text = plan.floor === 51 ? GATE_TEXT.past_door : GATE_TEXT.past_gates;
    putFirst(ctx, 'struct.ruin_wall', { text }, [gate.marker, ...roomCells(gate.room, true)]);
    for (const l of gate.lights) light(plan, l, COOL);
  }

  // ---- vault lanterns
  if (boss?.niches.length) {
    for (const n of boss.niches) {
      g.set(n.x, n.y, FLOOR, true); g.mark(n.x, n.y, T_LOCKED);
      p.put('depths.vault_lantern', n.x, n.y, undefined, { reserved: true, route: true, anyFlow: true });
    }
  } else if (!boss) niches(g, r, p, lanternBudget(plan.floor), dist);

  // ---- boss dressing
  if (boss) {
    plan.zones.push({ id: 'arena', ...boss.arena, props: { boss: plan.boss?.monster ?? '' } });
    plan.zones.push({ id: 'arena.gate', ...boss.gate, props: { seal: true } });
    for (const j of boss.jars) p.put('depths.storage_jar', j.x, j.y, { arena: true }, { reserved: true, route: true });
    boss.vents.forEach((v, i) => p.put('depths.steam_vent', v.x, v.y, { beat: i % 4 }, { reserved: true, route: true }));
    boss.votives.forEach((v, i) => { plan.spots.push({ name: `votive.${i}`, x: v.x, y: v.y }); light(plan, v, VOTIVE); });
    for (const l of boss.lights) light(plan, l, COOL);
    if (boss.exitHall) {
      const t = boss.exitHall.kind === 'gates' ? GATE_TEXT.gates : GATE_TEXT.door;
      putFirst(ctx, 'struct.ruin_wall', { text: t }, [boss.exitHall.marker, ...roomCells(boss.exitHall.room, true)]);
      plan.spots.push({ name: boss.exitHall.kind, x: boss.exitHall.room.cx, y: boss.exitHall.room.cy });
    }
    const ff = boss.firstflame;
    if (ff) {
      plan.zones.push({ id: 'firstflame.gate', ...ff.gate, props: { seal: true, flag: 'depths.dream_calmed' } });
      plan.zones.push({ id: 'firstflame', x: ff.room.x, y: ff.room.y, w: ff.room.w, h: ff.room.h });
      putFirst(ctx, 'struct.marker_nine', { lore: 'inscription_keeping_words' }, [{ x: ff.plinth.x, y: ff.plinth.y + 2 }, { x: ff.plinth.x + 2, y: ff.plinth.y + 1 }]);
      plan.spots.push({ name: 'firstflame', x: ff.plinth.x, y: ff.plinth.y + 1, facing: 'up' });
      light(plan, ff.plinth, FLAME);
      ff.hollows.forEach((h, i) => plan.spots.push({ name: `hollow.${WARDENS9[i]}`, x: h.x, y: h.y }));
    }
    // a few jars and pebbles in the antechamber for flavour
    const ante = rooms.find((rm) => rm.kind === 'antechamber');
    if (ante) for (let k = 0; k < 3; k++) {
      const x = ante.x + r.int(1, ante.w - 2), y = ante.y + r.int(1, Math.max(1, ante.h - 1));
      if (!g.has(x, y, T_ROUTE)) p.put(biome.id === 'root_cellars' || biome.id === 'lantern_vaults' ? 'depths.storage_jar' : 'depths.supply_crate', x, y);
    }
  }

  // ---- set piece
  if (sp) {
    const rm = sp.room;
    if (sp.kind === 'treasure' && rm) {
      const at = putFirst(ctx, 'depths.chest', {}, roomCells(rm, true));
      if (at) plan.spots.push({ name: 'chest', x: at.x, y: at.y + 1 });
      for (const q of [{ x: rm.x, y: rm.y }, { x: rm.x + rm.w - 1, y: rm.y }, { x: rm.x, y: rm.y + rm.h - 1 }]) {
        p.put(biome.id === 'lantern_vaults' || biome.id === 'root_cellars' ? 'depths.storage_jar' : 'depths.supply_crate', q.x, q.y, undefined, { route: true });
      }
      light(plan, { x: rm.cx, y: rm.cy }, CANDLE);
    } else if (sp.kind === 'shrine' && rm) shrine(ctx, rm);
    else if (sp.kind === 'garden' && rm) {
      plan.zones.push({ id: 'forage.glow', x: rm.x, y: rm.y, w: rm.w, h: rm.h, props: { glow: true } });
      plan.decor.push({ sprite: 'decor.mushroom_ring', x: rm.cx, y: rm.cy });
      let n = 0;
      for (let y = rm.y - 1; y <= rm.y + rm.h && n < 10; y++) for (let x = rm.x - 1; x <= rm.x + rm.w && n < 10; x++) {
        if (g.touchesWall4(x, y) && r.chance(0.55) && p.put('depths.glowmoss_clump', x, y)) n++;
      }
      light(plan, { x: rm.cx, y: rm.cy }, TEAL);
    } else if (sp.kind === 'bridge' && rm) {
      for (const q of sp.points) p.put(`depths.rock_${ROCK[biome.id] ?? 'cellar'}`, q.x, q.y);
    }
  }

  // ---- ordinary chest
  if (!boss && !(sp?.kind === 'treasure') && r.chance(gen(biome, 'chestChance', 0.15))) {
    const far = rooms.filter((rm) => (dist[rm.cy * g.w + rm.cx] ?? -1) >= ctx.maxD * 0.45 && rm.kind !== 'shrine');
    chestIn(ctx, far.length ? r.pick(far) : null);
  }

  // ---- cave fishing spots on every pool
  const banks = bankCells(g).filter((q) => g.get(q.x, q.y) === WATER && !g.has(q.x, q.y, T_LOCKED));
  let fish = 0;
  for (const b of r.shuffle(banks)) {
    if (fish >= 6) break;
    if (p.objects.some((o) => o.type === 'depths.cave_pool' && Math.abs(o.x - b.x) + Math.abs(o.y - b.y) < 6)) continue;
    if (p.put('depths.cave_pool', b.x, b.y, undefined, { reserved: true, route: true })) fish++;
  }

  // ---- landmarks: the real objects (behaviour `depths_landmark`), so they open / change by their flags.
  // Gates and the Deep Door stand in a 3-wide niche cut into the north wall (the wall stays ≥ 3 rows thick above it),
  // over the stairs down on 30 / 50 and behind you on 31 / 51; the Firstflame stands on its plinth on 60.
  const landmark = (type: string, x: number, y: number): void => {
    const cells = [0, 1, 2].map((k) => ({ x: x + k, y }));
    if (!cells.every((q) => g.get(q.x, q.y) === WALL && g.get(q.x, q.y - 1) === WALL && g.get(q.x, q.y - 2) === WALL && g.get(q.x, q.y - 3) === WALL)) return;
    if (!cells.every((q) => g.walk(q.x, q.y + 1))) return;
    for (const q of cells) { g.set(q.x, q.y, FLOOR, true); g.mark(q.x, q.y, T_LOCKED); }
    if (!p.put(type, x, y, undefined, { reserved: true, route: true, anyFlow: true })) for (const q of cells) g.set(q.x, q.y, WALL, true);
  };
  if (gate) landmark(plan.floor === 51 ? 'depths.deep_door' : 'depths.gate_dolm', gate.marker.x - 3, gate.marker.y - 1);
  if (boss?.exitHall && boss.stairs) landmark(boss.exitHall.kind === 'door' ? 'depths.deep_door' : 'depths.gate_dolm', boss.stairs.x - 1, boss.exitHall.room.y - 1);
  if (boss?.firstflame) {
    const q = boss.firstflame.plinth;
    if (!p.put('depths.firstflame', q.x, q.y, undefined, { reserved: true, route: true, anyFlow: true })) plan.decor.push({ sprite: 'obj.depths.firstflame', x: q.x, y: q.y });
  }

  // ---- decor: the biome's own clutter by where it belongs, pebbles, puddles near water
  const set = DECOR[plan.biome] ?? [];
  const pebbles = ['decor.pebbles.a', 'decor.pebbles.b', 'decor.pebbles.c'];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if (g.get(x, y) !== FLOOR || !p.free(x, y) || g.has(x, y, T_RESERVED)) continue;
    const nearWater = g.get(x + 1, y) === WATER || g.get(x - 1, y) === WATER || g.get(x, y + 1) === WATER || g.get(x, y - 1) === WATER;
    const underWall = g.get(x, y - 1) === WALL;
    const wallSide = g.touchesWall4(x, y);
    if (nearWater && r.chance(0.14)) { plan.decor.push({ sprite: plan.biome === 'drip_galleries' ? 'decor.depths.puddle' : 'decor.puddle', x, y, layer: 'detail' }); continue; }
    let done = false;
    for (const d of set) {
      const ok = d.at === 'wall' ? underWall : d.at === 'side' ? wallSide : d.at === 'room' ? g.has(x, y, T_ROOM) && !wallSide : d.at === 'water' ? nearWater : true;
      if (ok && r.chance(d.p)) {
        plan.decor.push({ sprite: r.pick(d.ids), x, y, ...(d.detail ? { layer: 'detail' as const } : {}), ...(d.dy ? { dy: d.dy } : { dx: r.int(-2, 2) }) });
        done = true;
        break;
      }
    }
    if (!done && wallSide && r.chance(0.04)) plan.decor.push({ sprite: r.pick(pebbles), x, y, dx: r.int(-3, 3), dy: r.int(-2, 2) });
  }
  // Root Cellars: earth stalagmites along the walls (hashed, not drawn from `r`, so every other roll stays as it was)
  if (plan.biome === 'root_cellars') for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if (g.get(x, y) !== FLOOR || !p.free(x, y) || g.has(x, y, T_RESERVED) || !g.touchesWall4(x, y)) continue;
    const h = hash32(x, y, plan.floor, 0x57a1);
    if (h % 1000 >= 40 || plan.decor.some((d) => d.x === x && d.y === y)) continue;
    plan.decor.push({ sprite: h & 1024 ? 'decor.depths.stalagmite_earth.m' : 'decor.depths.stalagmite_earth.s', x, y, dx: ((h >> 12) % 5) - 2 });
  }
}

/** Biome clutter (decor.depths.* from art-depths; missing sprites are simply skipped by the view). */
const DECOR: Record<string, { ids: string[]; at: 'wall' | 'side' | 'room' | 'water' | 'any'; p: number; detail?: boolean; dy?: number }[]> = {
  root_cellars: [
    { ids: ['decor.depths.tally_cords'], at: 'wall', p: 0.03, dy: -12 },
    { ids: ['decor.depths.root_tangle', 'decor.depths.stalactite_shadow.a'], at: 'side', p: 0.06, detail: true },
    { ids: ['decor.depths.jar_broken.a', 'decor.depths.jar_broken.b', 'decor.depths.old_tools'], at: 'side', p: 0.025 },
    { ids: ['decor.depths.mushrooms_bone.a', 'decor.depths.mushrooms_bone.b'], at: 'side', p: 0.02 },
  ],
  drip_galleries: [
    { ids: ['decor.depths.stalagmite.s', 'decor.depths.stalagmite.m'], at: 'side', p: 0.07 },
    { ids: ['decor.depths.stalactite_shadow.a', 'decor.depths.stalactite_shadow.b'], at: 'room', p: 0.03, detail: true },
    { ids: ['decor.depths.glowmoss_patch.a', 'decor.depths.glowmoss_patch.b'], at: 'side', p: 0.05, detail: true },
    { ids: ['decor.depths.mushrooms_bone.a'], at: 'side', p: 0.015 },
  ],
  lantern_vaults: [
    { ids: ['decor.depths.tally_cords', 'decor.depths.inscription_slab.a'], at: 'wall', p: 0.025, dy: -12 },
    { ids: ['decor.depths.fallen_lantern', 'decor.depths.jar_broken.a', 'decor.depths.rubble.a'], at: 'side', p: 0.035 },
    { ids: ['decor.depths.rubble.a'], at: 'room', p: 0.008 },
  ],
  mistglass_seams: [
    { ids: ['decor.depths.crystal_shards.a'], at: 'side', p: 0.06 },
    { ids: ['decor.depths.old_tools', 'decor.depths.rubble.a'], at: 'side', p: 0.015 },
    { ids: ['decor.depths.stalagmite.s'], at: 'room', p: 0.01 },
  ],
  ember_roots: [
    { ids: ['decor.depths.ember_roots'], at: 'side', p: 0.07, detail: true },
    { ids: ['decor.depths.rubble.b'], at: 'side', p: 0.04 },
  ],
  sleeping_deep: [
    { ids: ['decor.depths.glowmoss_patch.a', 'decor.depths.glowmoss_patch.b'], at: 'room', p: 0.02, detail: true },
    { ids: ['decor.depths.crystal_shards.b', 'decor.depths.mushrooms_bone.b'], at: 'side', p: 0.04 },
    { ids: ['decor.depths.inscription_slab.b'], at: 'wall', p: 0.012, dy: -12 },
  ],
};

const ROCK: Record<string, string> = {
  root_cellars: 'cellar', drip_galleries: 'drip', lantern_vaults: 'vault', mistglass_seams: 'seam', ember_roots: 'ember', sleeping_deep: 'deep',
};
const WARDENS9 = ['brumble', 'pekoe', 'sill', 'russet', 'oben', 'dolm', 'tuft', 'vesper', 'hush'];
