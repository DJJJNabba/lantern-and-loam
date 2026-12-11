/**
 * The atmosphere director (every client): gathers clock / map / weather inputs, keeps the smooth weather blend,
 * fires lightning, applies overrides and produces the per-frame AtmosphereState. Purely cosmetic and local.
 */
import type { Game } from '@/core/game';
import type { AtmosphereState } from '@/core/render';
import type { MapDef } from '@/core/schema/world';
import type { IMap } from '@/core/world';
import { TILE, type RGB, type Season, type Weather } from '@/core/types';
import { Composer, darknessOf, type ComposeInput } from './compose';
import { clamp, hash01 } from './math';
import { stepWeights, weightsOf, type WeatherWeights } from './weather';

/** Seconds a weather change takes to blend in. */
export const WEATHER_BLEND_SECONDS = 20;
/** Share of mornings that have dawn ground mist. */
export const MISTY_MORNING_CHANCE = 0.7;

/** What the director reads each frame. The provider fills it from the game; dev pages can fill it by hand. */
export interface DirectorInput {
  hour: number;
  season: Season;
  dayPos: number;
  dayIndex: number;
  weather: Weather;
  sky: boolean;
  kind: MapDef['kind'];
  mapAmbient?: RGB;
  /** 0..1 mist from zones around the viewer. */
  zoneMist: number;
  /** World seed (dawn mist pattern). */
  seed: number;
  reduceMotion: boolean;
}

export interface LightningEvent { delay: number; volume: number }

export class Director {
  readonly composer = new Composer();
  readonly weights: WeatherWeights = weightsOf('clear');
  private target: Weather = 'clear';
  private started = false;
  private snapFrames = 0;
  private zoneMist = 0;
  private time = 0;
  // lightning
  private nextStrike = 8;
  private pulses: { t: number; amp: number }[] = [];
  private pendingThunder: LightningEvent[] = [];
  /** Partial override merged over the composed state (cutscenes / dev). */
  overrideState: Partial<AtmosphereState> | null = null;
  state: AtmosphereState = this.composer.out;
  private readonly merged = {} as AtmosphereState;
  blendSeconds = WEATHER_BLEND_SECONDS;
  /** Called when thunder should be heard (volume 0..1). */
  onThunder: ((volume: number) => void) | null = null;
  /** Deterministic randomness is not needed here (cosmetic); injectable for tests. */
  random: () => number = Math.random;

  /** Skip the weather blend for the next update(s): the next frame shows the target weather fully. */
  snap(frames = 2): void { this.snapFrames = Math.max(this.snapFrames, frames); }

  get darkness(): number { return this.overrideDarkness ?? this.composer.darkness; }
  private overrideDarkness: number | null = null;
  get groundMist(): number { return this.composer.groundMist; }
  /** Current target weather (what the blend is heading to). */
  get weather(): Weather { return this.target; }

  /** 0..1 dawn ground-mist strength of a given day (cosmetic, identical on every client). */
  static dawnMist(dayIndex: number, seed: number): number {
    const r = hash01(dayIndex, seed | 0, 911);
    if (r > MISTY_MORNING_CHANCE) return 0.12;
    return 0.5 + 0.5 * hash01(dayIndex, seed | 0, 313);
  }

  update(dt: number, i: DirectorInput): AtmosphereState {
    this.time += dt;
    if (!this.started) { this.started = true; this.target = i.weather; Object.assign(this.weights, weightsOf(i.weather)); }
    if (i.weather !== this.target) this.target = i.weather;
    if (this.snapFrames > 0) { this.snapFrames--; Object.assign(this.weights, weightsOf(this.target)); this.zoneMist = i.zoneMist; }
    else stepWeights(this.weights, this.target, dt, this.blendSeconds);
    this.zoneMist += (i.zoneMist - this.zoneMist) * clamp(dt * 0.6);

    const flash = this.lightning(dt, i);
    const input: ComposeInput = {
      hour: i.hour, season: i.season, dayPos: i.dayPos, weights: this.weights, dawnMist: Director.dawnMist(i.dayIndex, i.seed),
      zoneMist: this.zoneMist, sky: i.sky, kind: i.kind, mapAmbient: i.mapAmbient, time: this.time, flash,
    };
    let s = this.composer.compose(input);
    this.overrideDarkness = null;
    if (this.overrideState) {
      // Merge into a separate object so the composer's own arrays are never replaced by the override's.
      s = Object.assign(this.merged, s, this.overrideState);
      if (this.overrideState.ambient) this.overrideDarkness = s.indoor ? Math.max(0.75, darknessOf(s.ambient)) : darknessOf(s.ambient);
    }
    this.state = s;
    return s;
  }

  private lightning(dt: number, i: DirectorInput): number {
    const storm = this.weights.storm;
    const canSee = i.kind !== 'cave';
    if (storm > 0.4 && canSee) {
      this.nextStrike -= dt;
      if (this.nextStrike <= 0) {
        this.nextStrike = 5 + this.random() * 14;
        const near = this.random();
        this.pulses.push({ t: 0, amp: 0.55 + 0.45 * near });
        if (this.random() < 0.7) this.pulses.push({ t: -0.11 - this.random() * 0.1, amp: 0.3 + 0.5 * near });
        this.pendingThunder.push({ delay: 0.25 + (1 - near) * 2.2, volume: (0.45 + 0.55 * near) * (i.sky ? 1 : 0.5) });
      }
    } else if (this.nextStrike < 3) this.nextStrike = 3 + this.random() * 6;

    let flash = 0;
    for (let k = this.pulses.length - 1; k >= 0; k--) {
      const p = this.pulses[k];
      p.t += dt;
      if (p.t > 1.2) { this.pulses.splice(k, 1); continue; }
      if (p.t >= 0) flash += p.amp * Math.exp(-p.t / 0.09);
    }
    for (let k = this.pendingThunder.length - 1; k >= 0; k--) {
      const e = this.pendingThunder[k];
      e.delay -= dt;
      if (e.delay <= 0) { this.pendingThunder.splice(k, 1); this.onThunder?.(e.volume); }
    }
    return clamp(flash) * (i.reduceMotion ? 0.3 : 1);
  }

  /** Force a lightning strike now (debug / cutscenes). */
  strike(near = 1): void {
    this.pulses.push({ t: 0, amp: 0.6 + 0.4 * near }, { t: -0.14, amp: 0.5 * near });
    this.pendingThunder.push({ delay: 0.25 + (1 - near) * 2, volume: 0.5 + 0.5 * near });
  }
}

/** Highest `mist` zone prop (0..1) at or near a world point (zones fade in over 2 tiles outside their area). */
export function zoneMistAt(map: IMap | undefined, x: number, y: number): number {
  if (!map) return 0;
  let best = 0;
  const zones = map.zones ?? [];
  for (const z of zones) {
    const v = Number(z.props?.mist ?? 0);
    if (!(v > 0)) continue;
    const ax = z.area.x * TILE, ay = z.area.y * TILE, aw = z.area.w * TILE, ah = z.area.h * TILE;
    const dx = Math.max(ax - x, 0, x - (ax + aw)), dy = Math.max(ay - y, 0, y - (ay + ah));
    const d = Math.hypot(dx, dy);
    const f = clamp(1 - d / (2 * TILE));
    best = Math.max(best, clamp(v) * f);
  }
  return best;
}

/** Read the director's inputs from a live game (guards every optional service). */
export function readInput(game: Game, prev?: DirectorInput): DirectorInput {
  const c = game.clock;
  const i: DirectorInput = prev ?? { hour: 12, season: 'spring', dayPos: 0, dayIndex: 0, weather: 'clear', sky: true, kind: 'outdoor', zoneMist: 0, seed: 0, reduceMotion: false };
  i.hour = c.hour; i.season = c.season; i.dayPos = c.seasonProgress * 28; i.dayIndex = c.dayIndex; i.weather = c.weather;
  let map: IMap | undefined;
  try { map = (game as Partial<Game>).world?.current; } catch { map = undefined; }
  const def = map?.def;
  i.kind = def?.kind ?? 'outdoor';
  i.sky = def ? (def.sky ?? def.kind === 'outdoor') : true;
  i.mapAmbient = def?.ambient;
  let cx = 0, cy = 0;
  try { const cam = (game as Partial<Game>).camera; if (cam) { cx = cam.x; cy = cam.y; } } catch { /* no camera */ }
  i.zoneMist = zoneMistAt(map, cx, cy);
  try { i.seed = (game as Partial<Game>).world?.seed ?? 0; } catch { i.seed = 0; }
  try { i.reduceMotion = !!(game.settings.get('reduceMotion', false) || game.settings.get('ui.reduceMotion', false)); } catch { i.reduceMotion = false; }
  return i;
}
