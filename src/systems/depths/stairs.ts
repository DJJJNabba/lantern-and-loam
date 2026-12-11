/**
 * The way down (authority): the stair roll on every broken rock (depths.md §8.1), the rising chance as the floor's
 * monsters fall, boss victories (stairs + Warden-sealed chest + the floor's waypoint), sealing the arena while a
 * boss fight runs, and the Wardens' Bed gate on floor 60.
 */
import type { Game } from '@/core/game';
import type { PlayerId } from '@/core/types';
import { TILE } from '@/core/types';
import type { IMap } from '@/core/world';
import { STAIR_RULES } from '@/content/biomes/_loot';
import { BOSS_SCRIPTS } from '@/content/monsters/depths_bosses';
import { biomeOf, BOSSES, floorOf, gen, isBossFloor, isWaypointFloor } from '@/content/maps/_lib/depths';
import { keyOf, local, type DepthsStores } from './state';
import { patchRec, rec } from './travel';
import { freeTileNear, hasEffect, log, skillMod } from './util';

/** Chance the next broken rock reveals the stairs (pure; depths.md §8.1). */
export function stairRockChance(base: number, broken: number, rocks0: number, isStairRock: boolean, perks: { reveal?: number; half?: boolean } = {}): number {
  if (isStairRock) return 1;
  const left = rocks0 > 0 ? (rocks0 - broken) / rocks0 : 0;
  if (rocks0 > 0 && left < STAIR_RULES.guaranteeBelowShare) return 1;
  // Stairfinder (delving.10b): certain once half the floor's rocks are broken.
  if (perks.half && rocks0 > 0 && left <= 0.5) return 1;
  // `stairs.reveal` < 1 (Delving 4: 0.9): every rock counts as 1/reveal rocks.
  const k = perks.reveal && perks.reveal > 0 ? 1 / perks.reveal : 1;
  return Math.min(1, base + STAIR_RULES.perRockBroken * broken * k);
}

/** Chance a monster kill drops the stairs: rises as the floor empties, 50 % on the last one (pure). */
export function monsterStairChance(killed: number, spawned: number, remaining: number): number {
  if (remaining <= 0) return STAIR_RULES.lastMonsterDrop;
  if (spawned <= 0) return 0;
  const f = Math.min(1, killed / spawned);
  return STAIR_RULES.lastMonsterDrop * f * f * 0.6;
}

function hasStairs(m: IMap): boolean { return m.objectsOf('depths.stairs_down').length > 0; }

/** (authority) Put the stairs down on a floor (idempotent). Near (tx, ty) if given, else the floor's `stairs` spot. */
export function revealStairs(game: Game, st: DepthsStores, mapId: string, tx?: number, ty?: number, how = 'rock'): boolean {
  const floor = floorOf(mapId);
  if (!floor || floor >= 60) return false;
  const m = game.world.loaded().find((x) => x.id === mapId);
  if (!m || hasStairs(m)) return false;
  const spot = m.spot('stairs');
  const want = tx !== undefined && ty !== undefined ? { tx, ty } : spot ? { tx: spot.tx, ty: spot.ty } : null;
  if (!want) return false;
  const at = freeTileNear(m, want.tx, want.ty, 4);
  if (!at) return false;
  m.placeObject('depths.stairs_down', at.tx, at.ty);
  patchRec(st, floor, (r) => { r.stairs = [at.tx, at.ty]; });
  try {
    game.fx?.emit('dust', at.tx * TILE + 8, at.ty * TILE + 10, { count: 14, mapId });
    game.fx?.emit('sparkle', at.tx * TILE + 8, at.ty * TILE + 6, { count: 8, mapId });
    game.audio?.sfx('depths.stairs', { x: at.tx * TILE + 8, y: at.ty * TILE + 8, mapId });
  } catch { /* cosmetic */ }
  game.events.emit('depths:stairs', { mapId, tx: at.tx, ty: at.ty, how });
  return true;
}

/** (authority) A node broke somewhere: remember it; on a Depths rock, roll for the stairs. */
export function onNodeBroken(game: Game, st: DepthsStores, e: { player: PlayerId; node: string; mapId: string; tx: number; ty: number }): void {
  const floor = floorOf(e.mapId);
  if (!floor) return;
  const isRock = e.node.startsWith('depths.rock_');
  patchRec(st, floor, (r) => { r.gone.push(keyOf(e.tx, e.ty)); if (isRock) r.broken += 1; });
  if (!isRock || isBossFloor(floor)) return;
  const m = game.world.loaded().find((x) => x.id === e.mapId);
  if (!m || hasStairs(m)) return;
  const r = rec(st, floor);
  const spot = m.spot('stairs');
  const isStairRock = !!spot && spot.tx === e.tx && spot.ty === e.ty;
  const p = game.players.get(e.player);
  // stair_sense: every 5 rocks a soft chime and a pointer toward the hidden stairs
  if (p && spot && r.broken % 5 === 0 && hasEffect(game, p, 'stair_sense')) {
    const dx = spot.tx - e.tx, dy = spot.ty - e.ty;
    const dir = `${dy < -2 ? 'north' : dy > 2 ? 'south' : ''}${dx < -2 ? 'west' : dx > 2 ? 'east' : ''}` || 'very close';
    p.notify(`Your stair compass chimes: the way down lies ${dir === 'very close' ? 'very close' : `to the ${dir}`}.`, { icon: 'ui.icon.star', kind: 'info' });
  }
  const chance = stairRockChance(gen(biomeOf(floor), 'stairRockChance', 0.02), r.broken, r.rocks0, isStairRock,
    { reveal: skillMod(game, p, 'stairs.reveal', 1), half: skillMod(game, p, 'stairs.guarantee_half', 0) > 0 });
  if (game.rng.chance(chance)) revealStairs(game, st, e.mapId, e.tx, e.ty, 'rock');
}

/** (authority) A monster fell (`monster:slain`). Bosses end their fight; regulars may drop the stairs. */
export function onMonsterSlain(game: Game, st: DepthsStores, e: { player: PlayerId; monster: string; mapId: string }): void {
  const floor = floorOf(e.mapId);
  if (!floor) return;
  if (BOSSES[floor] === e.monster) { bossVictory(game, st, e.mapId); return; }
  patchRec(st, floor, (r) => { r.killed += 1; });
  const m = game.world.loaded().find((x) => x.id === e.mapId);
  if (!m || hasStairs(m) || isBossFloor(floor)) return;
  const r = rec(st, floor);
  const remaining = m.entities.filter((x) => x.kind === 'monster' && (x.data.hp === undefined || Number(x.data.hp) > 0)).length;
  const death = local(game).deaths.get(e.mapId);
  const p = game.players.get(e.player);
  const at = death && local(game).t - death.t < 1 ? death : p ? { x: p.entity.x, y: p.entity.y } : null;
  if (!at) return;
  if (remaining <= 0 && game.systems.has('combat')) return; // combat:floorCleared rolls the last one where it fell
  if (game.rng.chance(monsterStairChance(r.killed, r.spawned, remaining))) {
    revealStairs(game, st, e.mapId, Math.floor(at.x / TILE), Math.floor((at.y - 1) / TILE), 'monster');
  }
}

/** (authority) A boss was beaten (or calmed): open the arena, stairs, the Warden-sealed chest, light the waypoint. */
export function bossVictory(game: Game, st: DepthsStores, mapId: string): void {
  const floor = floorOf(mapId);
  if (!floor || !isBossFloor(floor)) return;
  if (rec(st, floor).boss === 'done') return;
  patchRec(st, floor, (r) => { r.boss = 'done'; });
  const id = BOSSES[floor]!;
  const script = BOSS_SCRIPTS[id];
  if (script?.flag && !game.flags.has(script.flag)) game.flags.set(script.flag, true);
  if (floor === 60 && !game.flags.has('depths.dream_calmed')) game.flags.set('depths.dream_calmed', true);
  const m = game.world.loaded().find((x) => x.id === mapId);
  if (!m) return;
  setSeal(game, m, 'arena.gate', false);
  if (floor === 60) setSeal(game, m, 'firstflame.gate', false);
  revealStairs(game, st, mapId, undefined, undefined, 'boss');
  const c = m.spot('chest');
  // combat places the Warden-sealed chest where the boss fell; without it (peaceful / dev) we put it at the spot
  if (c && !game.systems.has('combat') && !m.objectsOf('depths.boss_chest').length) {
    const at = freeTileNear(m, c.tx, c.ty, 3, 'depths.boss_chest');
    if (at) m.placeObject('depths.boss_chest', at.tx, at.ty);
  }
  if (isWaypointFloor(floor)) lightWaypoint(game, st, floor);
}

/** (authority) Add a floor to the shared lit waypoints. */
export function lightWaypoint(game: Game, st: DepthsStores, floor: number): boolean {
  if (st.shared.value.waypoints.includes(floor)) return false;
  st.shared.update((d) => { d.waypoints.push(floor); d.waypoints.sort((a, b) => a - b); });
  return true;
}

// ------------------------------------------------------------------------------------------------ seals

/** Terrain the gate cells had before they were sealed (per map; local cache, rebuilt from the build otherwise). */
const OPEN_T = new WeakMap<Game, Map<string, string[]>>();

/** (authority) Seal (wall) or open a gate zone. Never seals over an entity standing in it. */
export function setSeal(game: Game, m: IMap, zoneId: string, sealed: boolean): boolean {
  const z = m.zones.find((q) => q.id === zoneId);
  if (!z) return false;
  const wall = biomeOf(floorOf(m.id)).wall;
  let cache = OPEN_T.get(game);
  if (!cache) OPEN_T.set(game, (cache = new Map()));
  const key = `${m.id}#${zoneId}`;
  const cells: [number, number][] = [];
  for (let y = z.area.y; y < z.area.y + z.area.h; y++) for (let x = z.area.x; x < z.area.x + z.area.w; x++) cells.push([x, y]);
  const isSealed = m.terrainAt(cells[0]![0], cells[0]![1]) === wall;
  if (isSealed === sealed) return false;
  if (sealed) {
    const x0 = z.area.x * TILE, y0 = z.area.y * TILE, x1 = (z.area.x + z.area.w) * TILE, y1 = (z.area.y + z.area.h) * TILE;
    if (m.entities.some((e) => e.x > x0 - 6 && e.x < x1 + 6 && e.y > y0 - 2 && e.y < y1 + 8)) return false;
    cache.set(key, cells.map(([x, y]) => m.terrainAt(x, y)));
    for (const [x, y] of cells) m.setTerrain(x, y, wall);
    try { game.fx?.emit('dust', (x0 + x1) / 2, y1, { count: 18, mapId: m.id }); game.fx?.shake?.(2, 0.3); } catch { /* cosmetic */ }
  } else {
    const before = cache.get(key);
    const floorT = biomeOf(floorOf(m.id)).floor;
    cells.forEach(([x, y], i) => m.setTerrain(x, y, before?.[i] && before[i] !== wall ? before[i]! : floorT));
    cache.delete(key);
  }
  return true;
}

/** Is a boss entity alive on this map? (combat marks it `data.boss` / `data.monster`). */
export function bossAlive(m: IMap, bossId: string): boolean {
  return m.entities.some((e) => e.kind === 'monster' && (e.data.m === bossId || (e.data.boss !== undefined && e.data.boss !== false) || e.data.monster === bossId || e.data.def === bossId || e.data.id === bossId)
    && (e.data.hp === undefined || Number(e.data.hp) > 0));
}

/** (authority, ~4 Hz) Seal the arena while someone fights the boss inside it; reopen otherwise. */
export function tickSeals(game: Game, st: DepthsStores): void {
  for (const m of game.world.loaded()) {
    const floor = floorOf(m.id);
    if (!floor || !isBossFloor(floor)) continue;
    const r = rec(st, floor);
    const arena = m.zones.find((z) => z.id === 'arena');
    if (!arena) continue;
    if (floor === 60 && r.boss !== 'done' && !game.flags.has('depths.dream_calmed') && game.systems.has('combat')) setSeal(game, m, 'firstflame.gate', true);
    const inside = game.players.onMap(m.id).some((p) => {
      const tx = Math.floor(p.entity.x / TILE), ty = Math.floor((p.entity.y - 1) / TILE);
      return tx >= arena.area.x && tx < arena.area.x + arena.area.w && ty >= arena.area.y + 2 && ty < arena.area.y + arena.area.h;
    });
    const fight = r.boss !== 'done' && inside && bossAlive(m, BOSSES[floor]!);
    try { setSeal(game, m, 'arena.gate', fight); } catch (e) { log(game, 'seal', e); }
  }
}

/** (authority) Peaceful Stair (no combat system): boss floors open straight away. */
export function peacefulBossFloor(game: Game, st: DepthsStores, m: IMap): void {
  const floor = floorOf(m.id);
  if (!isBossFloor(floor) || game.systems.has('combat')) return;
  revealStairs(game, st, m.id, undefined, undefined, 'start');
  if (isWaypointFloor(floor)) lightWaypoint(game, st, floor);
}
