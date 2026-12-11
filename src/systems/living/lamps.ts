/**
 * The lamplighter's round (lore.md §6.6, cast.md Lune).
 *
 * Mechanism - only documented, replicated world state, so every client sees the same lamps:
 *  - world-basics' `light` behaviour lets `state.on` (boolean) win over the shared dusk schedule. On evenings Lune walks
 *    her round, the authority HOLDS every street lamp on her round maps dark (`state.on = false`) just before dusk.
 *  - As she walks (her live entity, else her replicated agent tile), a lamp within reach of her pole is lit at once
 *    (`state.on = true`); lamps further off catch in a ripple that follows her: `bestAt + bestDist * RIPPLE` game
 *    minutes after her closest approach (cast.md: "the rest come on in a ripple after her").
 *  - Lamps she never comes near light at the end of her round (+ a hashed stagger). Once every lamp of the round is
 *    lit and the schedule would have them on anyway, the overrides are released (`state.on` deleted), so nothing
 *    lingers in saves. Nights she is away (festival override, storms, offstage) are never held: schedule as before.
 *  - A player may light a held lamp for her (interact): lamp lit, +15 friendship with Lune once per evening.
 * World-basics' own diffing then plays the ignite flare, embers and sfx on every client near the lamp.
 */
import type { Game } from '@/core/game';
import type { ScheduleStop } from '@/core/schema';
import type { ObjectDef } from '@/core/schema/world';
import { TILE, type Season, type Weather } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';
import type { Store } from '@/core/net';
import { DUSK, STAGGER, autoLit, isToggle, lightSeed } from '@/systems/world-basics/schedule';
import { BY_LUNE, BY_PLAYER, HELD, LAMPLIGHTER, THANKS_POINTS, type LampCode, type LivingShared } from './types';
import { anchorOf, fx, hash01, strHash } from './util';

/** Lamps within this many tiles of her pole light at once. */
export const REACH = 2.5;
/** Game minutes per tile of distance for the ripple after her closest approach... */
export const RIPPLE = 1.1;
/** ...for lamps at most this many tiles from where she walked. */
export const RIPPLE_MAX = 16;
/** Lamps she never comes near light this long after she leaves the map's last round stop (+ up to LATE_SPREAD). */
export const LATE = 10;
export const LATE_SPREAD = 25;
/** Hold lamps this many minutes before the earlier of round start / effective dusk. */
export const HOLD_LEAD = 5;
/** Holding starts only within this many minutes after the hold time (never mid-round after a jump). */
export const LATE_JOIN = 10;
/** Off-map lamps on these maps join the round only near this spot (the Switchback head post). */
export const ROUND_MAPS: Readonly<Record<string, { near?: string; radius?: number }>> = {
  kettlewick: {},
  terrace_road: { near: 'switchback.lantern', radius: 4 },
};

export interface RoundWindow {
  start: number;
  end: number;
  maps: string[];
  /** Per map: when she leaves its last round stop (stragglers light after this). */
  late: Record<string, number>;
}

/** Tonight's round from a plan: first `light_lanterns` stop -> when she leaves the last one. null = no round. */
export function roundWindow(stops: readonly ScheduleStop[] | null | undefined): RoundWindow | null {
  if (!stops?.length) return null;
  let first = -1, last = -1;
  for (let i = 0; i < stops.length; i++) {
    if (stops[i].doing !== 'light_lanterns') continue;
    if (first < 0) first = i;
    last = i;
  }
  if (first < 0) return null;
  const maps = [...new Set(stops.slice(first, last + 1).map((s) => s.map))].filter((m) => m in ROUND_MAPS);
  if (!maps.length) return null;
  const leave = (i: number): number => (i + 1 < stops.length ? stops[i + 1].time : stops[i].time + 60);
  const late: Record<string, number> = {};
  for (let i = first; i <= last; i++) if (stops[i].doing === 'light_lanterns' && maps.includes(stops[i].map)) late[stops[i].map] = leave(i);
  return { start: stops[first].time, end: leave(last), maps, late };
}

/** The dusk the light schedule uses (world-basics `autoLit`): rain/mist/snow an hour early; storms = all day (null). */
export function effectiveDusk(season: Season, weather: Weather): number | null {
  if (weather === 'storm') return null;
  let d = DUSK[season] ?? DUSK.spring;
  if (weather === 'rain' || weather === 'mist' || weather === 'snow') d -= 60;
  return d;
}

/** When to start holding lamps dark tonight (null = do not hold: storm). */
export function holdTime(w: RoundWindow, season: Season, weather: Weather): number | null {
  const d = effectiveDusk(season, weather);
  if (d === null) return null;
  return Math.min(w.start, d) - HOLD_LEAD;
}

/** Release time: every lamp is scheduled on by then, and the round (+ stragglers) is over. */
export function releaseTime(w: RoundWindow, season: Season, weather: Weather): number {
  const d = effectiveDusk(season, weather) ?? 0;
  const late = Math.max(w.end, ...Object.values(w.late));
  return Math.max(d + STAGGER, late + LATE + LATE_SPREAD) + 5;
}

/** Per-lamp tracking of her closest approach (authority scratch; not gameplay state). */
export interface Approach { best: number; bestAt: number }

/**
 * Should a held lamp catch now? `d` = her distance in tiles (Infinity when she is not on its map), `seed` 0..1.
 * Pure, unit-tested: the light travels with her.
 */
export function shouldIgnite(a: Approach | undefined, d: number, now: number, late: number, seed: number): boolean {
  if (d <= REACH) return true;
  if (a && a.best <= RIPPLE_MAX && now >= a.bestAt + Math.max(0, a.best - REACH) * RIPPLE) return true;
  return now >= late + LATE + seed * LATE_SPREAD;
}

/** Update the closest-approach record (keeps the time of the first time she got that close). */
export function track(a: Approach | undefined, d: number, now: number): Approach {
  if (!a) return { best: d, bestAt: now };
  if (d < a.best - 0.5) { a.best = d; a.bestAt = now; }
  return a;
}

/** Is this a public, automatic street lamp the lamplighter tends? */
export function isRoundLamp(def: ObjectDef, state: Readonly<Record<string, unknown>>): boolean {
  if (def.behavior !== 'light') return false;
  if (def.props?.lit === true || def.light?.on === 'always') return false;
  if (typeof def.props?.station === 'string') return false;
  if (isToggle(def)) return false;
  return typeof state.on !== 'boolean';
}

export const lampKey = (o: WorldObject): string => `${o.mapId}:${o.uid}`;
export const lampSeed = (o: WorldObject): number => hash01(o.tx, o.ty, strHash(o.mapId) ^ 0x5bd1);

/** Authority driver. Owns no state but the closest-approach scratch (rebuilt freely after a reload). */
export class LampRound {
  private approach = new Map<string, Approach>();
  private timer = 0;
  private window: RoundWindow | null = null;
  private windowDay = -1;
  private windowKey = '';

  constructor(private game: Game, private store: Store<LivingShared>) {}

  private npc() { return this.game.systems.has('npc') ? this.game.systems.get('npc') : null; }

  /** Tonight's window (cached per day + plan). */
  current(): RoundWindow | null {
    const npc = this.npc();
    const plan = npc?.planOf(LAMPLIGHTER) ?? null;
    const key = plan ? `${plan.plan}:${plan.stops.length}:${plan.stops[0]?.time}` : '';
    const day = this.game.clock.dayIndex;
    if (day !== this.windowDay || key !== this.windowKey) {
      this.windowDay = day; this.windowKey = key;
      this.window = roundWindow(plan?.stops);
      this.approach.clear();
    }
    return this.window;
  }

  /** Lamps of the round on a map (filtered by the near-spot rule). */
  lampsOn(map: IMap, held?: Readonly<Record<string, LampCode>>): WorldObject[] {
    const rule = ROUND_MAPS[map.id];
    if (!rule) return [];
    const near = rule.near ? map.spot(rule.near) : undefined;
    if (rule.near && !near) return [];
    const out: WorldObject[] = [];
    for (const o of map.objectsOf('light')) {
      const def = this.game.world.objectDef(o.type);
      if (held && held[lampKey(o)] !== undefined) { out.push(o); continue; }
      if (!isRoundLamp(def, o.state)) continue;
      if (near && Math.hypot(o.tx - near.tx, o.ty - near.ty) > (rule.radius ?? 4)) continue;
      out.push(o);
    }
    return out;
  }

  /** Where the lamplighter is: px feet on a map, or null. */
  where(): { map: string; x: number; y: number } | null {
    const npc = this.npc();
    if (!npc) return null;
    const e = npc.entity(LAMPLIGHTER);
    if (e) return { map: e.mapId, x: e.x, y: e.y - 8 };
    const w = npc.whereIs(LAMPLIGHTER);
    if (!w || w.tx === undefined || w.ty === undefined) return null;
    return { map: w.map, x: w.tx * TILE + TILE / 2, y: w.ty * TILE + TILE / 2 };
  }

  /** (authority) ~4 times a second. */
  simulate(dt: number): void {
    const g = this.game;
    if (!g.world || !g.net.isAuthority) return;
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 0.25;
    const day = g.clock.dayIndex;
    const now = g.clock.minutes;
    const r = this.store.value.round;
    if (r.day !== day && Object.keys(r.lamps).length) { this.releaseAll(); return; }
    const w = this.current();
    const held = r.day === day ? r.lamps : {};
    if (!w) { if (Object.keys(held).length) this.releaseAll(); return; }
    const hold = holdTime(w, g.clock.season, g.clock.weather);
    if (hold === null) { if (Object.keys(held).length) this.releaseAll(); return; }
    if (now < hold) return;
    if (now >= releaseTime(w, g.clock.season, g.clock.weather)) { if (Object.keys(held).length) this.releaseAll(); return; }
    if (r.day !== day) {
      // only at the start of the evening: a session that begins mid-round (debug jump, late join) keeps the schedule
      if (now <= hold + LATE_JOIN) this.holdAll(w);
      else this.store.update((d) => { d.round = { day, lamps: {} }; });
      return;
    }
    // walk the held lamps
    const at = this.where();
    for (const mapId of w.maps) {
      if (!g.world.hasMap(mapId)) continue;
      const map = g.world.map(mapId);
      for (const [key, code] of Object.entries(held)) {
        if (code !== HELD || !key.startsWith(mapId + ':')) continue;
        const o = map.object(Number(key.slice(mapId.length + 1)));
        if (!o) { this.store.patch(['round', 'lamps', key], undefined); continue; }
        const def = g.world.objectDef(o.type);
        const a = anchorOf(o, def);
        const d = at && at.map === mapId ? Math.hypot(a.x - at.x, a.y - 8 - at.y) / TILE : Infinity;
        const ap = Number.isFinite(d) ? track(this.approach.get(key), d, now) : this.approach.get(key);
        if (ap) this.approach.set(key, ap);
        if (shouldIgnite(ap, d, now, w.late[mapId] ?? w.end, lampSeed(o))) this.light(map, o, BY_LUNE);
      }
    }
  }

  /** (authority) Hold every round lamp that the schedule has not lit yet. */
  holdAll(w: RoundWindow): void {
    const g = this.game;
    const lamps: Record<string, LampCode> = {};
    for (const mapId of w.maps) {
      if (!g.content.maps.has(mapId)) continue;
      const map = g.world.map(mapId);
      const env = { minutes: g.clock.minutes, season: g.clock.season, weather: g.clock.weather, indoor: false };
      for (const o of this.lampsOn(map)) {
        if (autoLit(env, lightSeed(o.mapId, o.tx, o.ty))) continue;   // already burning: never snuff a lit lamp
        lamps[lampKey(o)] = HELD;
        map.patchObject(o, { on: false });
      }
    }
    this.approach.clear();
    this.store.update((d) => { d.round = { day: g.clock.dayIndex, lamps }; });
    g.debug.log('living', `lamplighter: holding ${Object.keys(lamps).length} lamps`);
  }

  /** (authority) Light one held lamp. */
  light(map: IMap, o: WorldObject, by: LampCode): void {
    map.patchObject(o, { on: true });
    this.store.patch(['round', 'lamps', lampKey(o)], by);
  }

  /** (authority) Give every overridden lamp back to the schedule. */
  releaseAll(): void {
    const g = this.game;
    const lamps = this.store.value.round.lamps;
    for (const key of Object.keys(lamps)) {
      const i = key.lastIndexOf(':');
      const mapId = key.slice(0, i);
      if (!g.content.maps.has(mapId)) continue;
      const map = g.world.map(mapId);
      const o = map.object(Number(key.slice(i + 1)));
      if (o && typeof o.state.on === 'boolean') map.patchObject(o, { on: undefined });
    }
    this.approach.clear();
    this.store.update((d) => { d.round = { day: d.round.day, lamps: {} }; });
  }

  /** Is this object a lamp held dark for the round right now (all clients)? */
  isHeld(o: WorldObject | null | undefined): boolean {
    if (!o) return false;
    const r = this.store.value.round;
    return r.day === this.game.clock.dayIndex && r.lamps[lampKey(o)] === HELD;
  }

  /** (authority) A player lit a held lamp: light it, and Lune's thank-you once per evening. */
  playerLights(o: WorldObject, map: IMap, playerId: string, thank: (player: string) => void): void {
    const g = this.game;
    this.light(map, o, BY_PLAYER);
    const def = g.world.objectDef(o.type);
    const a = anchorOf(o, def);
    fx(g, 'ember', a.x + (def.light?.dx ?? 0), a.y + (def.light?.dy ?? -14) * 0.6, { count: 6, mapId: map.id });
    const day = g.clock.dayIndex;
    if (this.store.value.thanked[playerId] === day) return;
    this.store.patch(['thanked', playerId], day);
    const npc = this.npc();
    try { npc?.addFriendship(playerId, LAMPLIGHTER, THANKS_POINTS, 'lamp'); } catch (e) { g.debug.log('living', 'thanks failed', e); }
    thank(playerId);
  }
}
