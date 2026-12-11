/**
 * Floors, descents and travel (authority): instancing `depths:<n>` with the descent seed, entering from the mine
 * mouth or a lantern waypoint, stairs down / ladder up, re-applying a floor's record after it was unloaded, the
 * unload grace period and the end of a descent once nobody is below.
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { IMap } from '@/core/world';
import {
  biomeOf, BOSSES, floorMapId, floorOf, isBossFloor, isDepthsMap, LAST_FLOOR, sealedFrom, sealFlag,
} from '@/content/maps/_lib/depths';
import { keyOf, local, newFloorRec, type DepthsStores, type FloorRec } from './state';
import { freeTileNear, log, movePlayer, type Place } from './util';

/** Seconds an empty floor stays loaded before it is dropped (it rebuilds from the same seed + its record). */
export const UNLOAD_GRACE = 90;
/** Seconds with nobody below before the descent ends (covers players mid-transition). */
export const DESCENT_GRACE = 3;

export const SEALED_LINE = 'The Stair sleeps below. Wake the Stone lantern.';

export function rec(st: DepthsStores, floor: number): FloorRec {
  return st.shared.value.floors[String(floor)] ?? newFloorRec();
}

/** (authority) Make sure the floor record exists, then patch it. */
export function patchRec(st: DepthsStores, floor: number, fn: (r: FloorRec) => void): void {
  st.shared.update((d) => {
    const k = String(floor);
    if (!d.floors[k]) d.floors[k] = newFloorRec();
    fn(d.floors[k]!);
  });
}

/** (authority) Instance a floor of the current descent (no-op when loaded). */
export function ensureFloor(game: Game, st: DepthsStores, floor: number): IMap {
  const id = floorMapId(floor);
  const loaded = game.world.loaded().find((m) => m.id === id);
  if (loaded) return loaded;
  return game.world.map(id, { descent: st.shared.value.descent.seed, floor });
}

/** (authority) Start the descent if nobody is below yet. */
export function startDescent(game: Game, st: DepthsStores): void {
  if (st.shared.value.descent.active) return;
  st.shared.patch(['descent', 'active'], true);
  game.events.emit('depths:descent', { id: st.shared.value.descent.id, active: true });
}

/** (authority) Everybody left: drop every floor of this descent and roll the next descent's seed. */
export function endDescent(game: Game, st: DepthsStores): void {
  for (const m of game.world.loaded()) if (isDepthsMap(m.id)) { try { game.world.unload(m.id); } catch (e) { log(game, 'unload', m.id, e); } }
  const prev = st.shared.value.descent;
  const seed = Math.floor(game.rng.stream(`depths.descent:${prev.id + 1}`).next() * 0x7fffffff) || 1;
  st.shared.update((d) => { d.descent = { id: prev.id + 1, seed, active: false }; d.floors = {}; });
  local(game).empty.clear();
  game.events.emit('depths:descent', { id: prev.id + 1, active: false });
}

/** Why a player may not go to `floor` right now (or null). */
export function refusal(game: Game, floor: number): string | null {
  if (floor < 1 || floor > LAST_FLOOR) return 'There is nothing further down.';
  if (floor >= sealedFrom && !game.flags.has(sealFlag)) return SEALED_LINE;
  return null;
}

/** (authority) Send a player to a floor of the current descent. `how`: start (picker / mine mouth), down, up. */
export function enterFloor(game: Game, st: DepthsStores, p: IPlayer, floor: number, how: 'start' | 'down' | 'up'): boolean {
  const no = refusal(game, floor);
  if (no) { p.notify(no, { kind: 'bad' }); return false; }
  startDescent(game, st);
  const m = ensureFloor(game, st, floor);
  let place: Place = { map: m.id, spot: how === 'start' && m.spot('waypoint') ? 'waypoint' : 'arrive' };
  if (how === 'up') {
    const s = rec(st, floor).stairs;
    const at = s ? freeTileNear(m, s[0], s[1] + 1, 2, 'depths.ladder_up') : null;
    if (at) place = { map: m.id, tx: at.tx, ty: at.ty, facing: 'down' };
  }
  movePlayer(game, p, place);
  return true;
}

/** (authority) Climb out of the Depths: the mine mouth, else the Lodge, else the farm. */
export function toSurface(game: Game, p: IPlayer): void {
  const w = game.world;
  if (w.hasMap('hollow_stair')) {
    const m = w.map('hollow_stair');
    const spot = ['from.depths', 'mine.mouth.edge', 'mine.mouth', 'stair_arch', 'door.depths', 'default'].find((s) => !!m.spot(s));
    movePlayer(game, p, { map: 'hollow_stair', spot });
    return;
  }
  if (w.hasMap('int.lodge')) { movePlayer(game, p, { map: 'int.lodge', spot: 'entry' }); return; }
  movePlayer(game, p, { map: w.hasMap('farm') ? 'farm' : (w.loaded().find((m) => !isDepthsMap(m.id))?.id ?? 'farm'), spot: 'start' });
}

/** Where the Lodge bed is (defeat wake-up), with fallbacks. */
export function lodgeBed(game: Game): Place {
  const w = game.world;
  if (w.hasMap('int.lodge')) {
    const m = w.map('int.lodge');
    const spot = ['lodge_bed', 'bunk', 'guest.bed', 'hearth.chair.2', 'entry'].find((s) => !!m.spot(s));
    return { map: 'int.lodge', spot };
  }
  if (w.hasMap('hollow_stair')) {
    const m = w.map('hollow_stair');
    return { map: 'hollow_stair', spot: ['lodge_bed', 'door.lodge', 'lodge.door', 'mine.mouth', 'default'].find((s) => !!m.spot(s)) };
  }
  return { map: w.hasMap('farm') ? 'farm' : 'farm', spot: 'start' };
}

/** Rocks a floor was built with (plain rocks only: the stair rule counts these). */
export function countRocks(m: IMap): number { return m.objectsOf('node').filter((o) => o.type.startsWith('depths.rock_')).length; }

/** Monster spawn points of a floor, from the `spawn.<i>.<monster>` and `boss` spots the generator wrote. */
export function spawnPoints(game: Game, st: DepthsStores, mapId: string): { tx: number; ty: number; monster: string; boss?: boolean }[] {
  const floor = floorOf(mapId);
  if (!floor || !game.world.loaded().some((m) => m.id === mapId)) return [];
  const m = game.world.map(mapId);
  const out: { tx: number; ty: number; monster: string; boss?: boolean }[] = [];
  for (const s of m.spots) {
    const mm = /^spawn\.(\d+)\.(.+)$/.exec(s.name);
    if (mm) out.push({ tx: s.tx, ty: s.ty, monster: mm[2]! });
  }
  const r = rec(st, floor);
  const alive = out.slice(0, Math.max(0, out.length - r.killed));
  const boss = m.spot('boss');
  if (boss && BOSSES[floor] && r.boss !== 'done') alive.push({ tx: boss.tx, ty: boss.ty, monster: BOSSES[floor]!, boss: true });
  return alive;
}

/** Glow-moss gardens (`forage.glow` zones from the generator): 2-3 glowing pickups the first time a floor is built
 *  in a descent (the forage behaviour handles picking, xp and `forage:picked`). Items must exist (icons). */
const GLOW_POOL = ['glimmerfern', 'dewcap', 'mistmote'];
export function spawnGlowForage(game: Game, m: IMap, floor: number): number {
  const pool = GLOW_POOL.filter((id) => game.content.items.has(id));
  if (!pool.length || !game.content.objects.has('forage.glow')) return 0;
  const rng = game.rng.stream(`depths.glow:${m.id}:${floor}:${game.clock.dayIndex}`);
  let n = 0;
  for (const z of m.zones.filter((zz) => zz.id.startsWith('forage.glow'))) {
    const want = rng.int(2, 3);
    const tiles: [number, number][] = [];
    for (let y = z.area.y; y < z.area.y + z.area.h; y++) for (let x = z.area.x; x < z.area.x + z.area.w; x++) if (!m.objectAt(x, y) && m.isFree(x, y)) tiles.push([x, y]);
    rng.shuffle(tiles);
    for (const [tx, ty] of tiles.slice(0, want)) {
      try { if (m.placeObject('forage.glow', tx, ty, { item: rng.pick(pool), quality: 0, rule: 'depths.glow', day: game.clock.dayIndex })) n++; } catch { /* blocked */ }
    }
  }
  return n;
}

/** (authority) A floor instance was (re)built: create or re-apply its record, then announce it. */
export function onFloorLoaded(game: Game, st: DepthsStores, m: IMap): void {
  const floor = floorOf(m.id);
  if (!floor) return;
  const have = st.shared.value.floors[String(floor)];
  if (!have) {
    const spawns = m.spots.filter((s) => s.name.startsWith('spawn.')).length;
    const vis = m.objectsOf('depths.stairs_down')[0];
    patchRec(st, floor, (r) => { r.rocks0 = countRocks(m); r.spawned = spawns; if (vis) r.stairs = [vis.tx, vis.ty]; });
    spawnGlowForage(game, m, floor);
  } else {
    for (const k of have.gone) {
      const [tx, ty] = k.split(',').map(Number) as [number, number];
      const o = m.objectAt(tx, ty);
      if (o && game.world.objectDef(o.type).behavior === 'node') m.removeObject(o);
    }
    for (const k of have.opened) {
      const [tx, ty] = k.split(',').map(Number) as [number, number];
      const o = m.objectAt(tx, ty);
      if (o) m.patchObject(o, { opened: true });
    }
    for (const [k, until] of Object.entries(have.lit)) {
      const [tx, ty] = k.split(',').map(Number) as [number, number];
      const o = m.objectAt(tx, ty);
      if (o?.type === 'depths.vault_lantern') m.patchObject(o, { litUntil: until });
    }
    if (have.stairs && !m.objectAt(have.stairs[0], have.stairs[1])) m.placeObject('depths.stairs_down', have.stairs[0], have.stairs[1]);
    if (isBossFloor(floor) && have.boss === 'done') {
      const c = m.spot('chest');
      if (c && !have.opened.includes('boss') && !m.objectsOf('depths.boss_chest').length && !m.objectAt(c.tx, c.ty)) m.placeObject('depths.boss_chest', c.tx, c.ty);
    }
  }
  // The Firstflame plinth (floor 60): an invisible interactable stand-in over the generator's decor sprite.
  const ff = floor === 60 ? m.spot('firstflame') : undefined;
  if (ff && game.content.objects.has('depths.firstflame') && !m.objectsOf('depths.firstflame').length) {
    const at = m.objectAt(ff.tx, ff.ty - 1) ? null : { tx: ff.tx, ty: ff.ty - 1 };
    try { if (at) m.placeObject('depths.firstflame', at.tx, at.ty, { decor: true }); } catch { /* blocked */ }
  }
  game.events.emit('depths:floor', { mapId: m.id, floor, biome: biomeOf(floor).id, spawns: spawnPoints(game, st, m.id), boss: BOSSES[floor] ?? null });
}

/** (authority, fixed step) Unload empty floors after the grace period; end the descent when nobody is below. */
export function tickFloors(game: Game, st: DepthsStores, dt: number): void {
  const L = local(game);
  let anyone = false;
  for (const p of game.players.all()) if (isDepthsMap(p.mapId)) anyone = true;
  for (const m of game.world.loaded()) {
    if (!isDepthsMap(m.id)) continue;
    const here = m.entities.some((e) => e.kind === 'player') || game.players.onMap(m.id).length > 0;
    if (here) { L.empty.set(m.id, 0); anyone = true; continue; }
    const t = (L.empty.get(m.id) ?? 0) + dt;
    L.empty.set(m.id, t);
    if (t > UNLOAD_GRACE) { L.empty.delete(m.id); try { game.world.unload(m.id); } catch (e) { log(game, 'unload', e); } }
  }
  const d = st.shared.value.descent;
  if (!d.active) return;
  const k = '__descent';
  if (anyone) { L.empty.set(k, 0); return; }
  const t = (L.empty.get(k) ?? 0) + dt;
  L.empty.set(k, t);
  if (t > DESCENT_GRACE) { L.empty.delete(k); endDescent(game, st); }
}
