/**
 * When lights and building windows are lit. PURE and deterministic: a function of the replicated clock (minutes,
 * season, weather), the map kind and the object's tile - so host and guests derive exactly the same answer without
 * any replicated "lit" state. Every light gets its own offset inside a stagger window, so a village lights up
 * lamp by lamp over ~50 game minutes at dusk (and goes out the same way after dawn).
 */
import type { Season, Weather } from '@/core/types';
import type { MapDef, ObjectDef } from '@/core/schema/world';
import { hash01 } from './util';

export interface LightEnv {
  /** Clock minutes since midnight (360 .. 1560). */
  minutes: number;
  season: Season;
  weather: Weather;
  /** Interior / cave / no-sky map: lamps burn all day. */
  indoor: boolean;
}

/** First lamp of the evening, per season (minutes since midnight). Winter dusk comes early, summer late. */
export const DUSK: Record<Season, number> = { spring: 18 * 60 + 50, summer: 19 * 60 + 10, autumn: 18 * 60 + 40, winter: 18 * 60 };
/** Lamps come on over this many minutes after DUSK (each at its own hashed offset). */
export const STAGGER = 50;
/** Morning: lamps go out between DAWN and DAWN + DAWN_STAGGER. */
export const DAWN = 6 * 60;
export const DAWN_STAGGER = 40;

export function isIndoor(def: MapDef | undefined): boolean {
  if (!def) return false;
  return def.sky === false || def.kind !== 'outdoor';
}

/** Small stable integer from a map id (so two maps' lamps do not light in the same pattern). */
export function mapSalt(mapId: string): number {
  let h = 7;
  for (let i = 0; i < mapId.length; i++) h = (h * 31 + mapId.charCodeAt(i)) | 0;
  return h;
}

/** 0..1 personal offset of a light at a tile. */
export function lightSeed(mapId: string, tx: number, ty: number): number { return hash01(tx, ty, mapSalt(mapId)); }

/** Scheduled "on" state of an automatic lamp with personal offset `seed` (0..1). */
export function autoLit(env: LightEnv, seed: number): boolean {
  if (env.indoor) return true;
  const m = env.minutes;
  let dusk = DUSK[env.season] ?? DUSK.spring;
  if (env.weather === 'storm') return true;                                 // storms: dark all day
  if (env.weather === 'rain' || env.weather === 'mist' || env.weather === 'snow') dusk -= 60;
  if (m >= dusk + seed * STAGGER) return true;
  if (m < DAWN + seed * DAWN_STAGGER) return true;                           // before the morning stagger ends
  return false;
}

/**
 * Whether a `light`-behaviour object is lit:
 *  - `state.on` (boolean) is a player's choice (toggle) and wins;
 *  - `props.lit === true` or `light.on === 'always'` (hearths, forges, campfires) burn all the time;
 *  - otherwise the dusk/dawn schedule.
 */
export function lightIsOn(state: Readonly<Record<string, unknown>>, def: ObjectDef, env: LightEnv, seed: number): boolean {
  if (typeof state.on === 'boolean') return state.on;
  if (def.props?.lit === true || def.light?.on === 'always') return true;
  return autoLit(env, seed);
}

/** Can the player switch this light on/off by hand? (`props.toggle`, furniture lamps by default). */
export function isToggle(def: ObjectDef): boolean {
  const t = def.props?.toggle;
  if (typeof t === 'boolean') return t;
  return !!def.tags?.includes('furniture');
}
