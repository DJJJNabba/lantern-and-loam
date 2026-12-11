/**
 * Pure crop growth + quality model (no game, no world): the rules of docs/design/economy.md in testable functions.
 * The farming system feeds these with the environment of one tile and writes the result back with `patchObject`.
 */
import type { CropDef } from '@/core/schema/farm';
import { SEASONS, type Quality, type Season } from '@/core/types';

/** Persistent state of a planted crop (object state of `crop` / `crop_log` objects). JSON only. */
export interface CropState {
  /** CropDef id. */
  crop: string;
  /** Growth progress in days (towards `ripeAt`). */
  days: number;
  /** Days it needed water / days it got it (care, feeds the quality roll). */
  need?: number;
  wd?: number;
  /** Picked and regrowing: days left until ripe again. */
  regrow?: number;
  picked?: boolean;
  dead?: boolean;
  /** Times harvested. */
  n?: number;
  /** Quality seed rolled at planting (deterministic per-harvest quality stream). */
  qs?: number;
  /** Lantern frost reprieve: nights left before an out-of-season crop withers. */
  grace?: number;
  /** dayIndex it was planted, and by whom. */
  planted?: number;
  by?: string;
}

/** Everything the night step needs to know about one tile. */
export interface GrowEnv {
  /** Season of the day that just ended. */
  season: Season;
  /** Inside a glasshouse (any season, no death). */
  glasshouse: boolean;
  /** The soil was watered today (or rain), the paddy is flooded, lit by lanterns at night. */
  watered: boolean;
  flooded: boolean;
  lit: boolean;
  /** Counts as a mist day for mist-affinity rolls (mist weather, Mist Tonic, misty zone roll). */
  misty: boolean;
  /** Fraction of total growth removed by a speed tonic (0 = none). */
  speed: number;
  /** Uniform random 0..1 (authority rng stream). */
  rand: () => number;
}

export const sumStages = (def: Pick<CropDef, 'stages'>): number => def.stages.reduce((a, b) => a + b, 0);

/** Days to ripe from planting with a speed tonic of `speed` (fraction removed, rounded down, min 1 day). */
export function ripeAt(def: Pick<CropDef, 'stages'>, speed = 0): number {
  const total = sumStages(def);
  if (!(speed > 0)) return total;
  const cut = Math.max(1, Math.floor(total * speed));
  return Math.max(1, total - cut);
}

/** Growth progress (days) that shows growth frame `k` (0 = just planted .. stages.length = ripe). */
export function daysForStage(def: Pick<CropDef, 'stages'>, k: number): number {
  let d = 0;
  for (let i = 0; i < Math.min(k, def.stages.length); i++) d += def.stages[i]!;
  return d;
}

/** Number of completed stages for a progress (scaled when a speed tonic shortened the crop). */
export function stageIndex(def: Pick<CropDef, 'stages'>, days: number, speed = 0): number {
  const n = def.stages.length;
  const end = ripeAt(def, speed);
  if (days >= end) return n;
  const scale = end / sumStages(def);
  let cum = 0, k = 0;
  for (let i = 0; i < n - 1; i++) {
    cum += def.stages[i]! * scale;
    if (days + 1e-6 >= cum) k = i + 1; else break;
  }
  return Math.min(k, n - 1);
}

export const isBush = (def: Pick<CropDef, 'kind'>): boolean => def.kind === 'bush';
export const inSeason = (def: Pick<CropDef, 'seasons'>, season: Season): boolean => def.seasons.includes(season);
export const nextSeason = (s: Season): Season => SEASONS[(SEASONS.indexOf(s) + 1) % 4]!;
export const hasTag = (def: Pick<CropDef, 'tags'>, tag: string): boolean => !!def.tags?.includes(tag);

/** Ripe and harvestable right now (bushes only in their flush seasons, unless in a glasshouse). */
export function isRipe(def: CropDef, s: CropState, season: Season, glasshouse = false, speed = 0): boolean {
  if (s.dead || s.picked) return false;
  if (s.days < ripeAt(def, speed)) return false;
  if (isBush(def) && !glasshouse && !inSeason(def, season)) return false;
  return true;
}

/** Whether today's water need was met. */
export function waterMet(def: CropDef, env: Pick<GrowEnv, 'watered' | 'flooded'>): boolean {
  if (def.water === 'daily') return env.watered;
  if (def.water === 'flooded') return env.flooded;
  return true;
}

/**
 * One night of growth. Returns the patch to apply (empty object = unchanged). Rules (economy.md §1, §2, §5):
 * - annuals grow one day when in season (or in a glasshouse / lantern grace), water need met, and lit if `needs_light`;
 * - `mist` > 0: on a mist day +1 extra day with probability mist × 0.5; `mist` < 0: |mist| chance of no growth;
 * - regrowing (picked) crops count `regrow` down and ripen again at 0;
 * - bushes mature in any season but only ripen/regrow in their listed seasons; they never need water.
 */
export function growNight(def: CropDef, s: CropState, env: GrowEnv): Partial<CropState> {
  const out: Partial<CropState> = {};
  if (s.dead) return out;
  const bush = isBush(def);
  const seasonal = env.glasshouse || inSeason(def, env.season) || (s.grace ?? 0) > 0;
  const met = waterMet(def, env);
  if (def.water === 'daily') {
    out.need = (s.need ?? 0) + 1;
    if (met) out.wd = (s.wd ?? 0) + 1;
  }
  const lightOk = !hasTag(def, 'needs_light') || env.lit || env.glasshouse;
  // Regrowing after a harvest: only in season (bushes rest out of season).
  if (s.picked) {
    if (!seasonal || !met || !lightOk) return out;
    const left = Math.max(0, (s.regrow ?? def.regrowDays ?? 1) - 1);
    if (left <= 0) { out.picked = false; out.regrow = undefined; }
    else out.regrow = left;
    return out;
  }
  const end = ripeAt(def, env.speed);
  if (s.days >= end) return out; // ripe and waiting
  if (!bush && !seasonal) return out;
  if (!met || !lightOk) return out;
  let step = 1;
  const mist = def.mist ?? 0;
  if (env.misty && mist > 0 && env.rand() < mist * 0.5) step += 1;
  if (env.misty && mist < 0 && env.rand() < -mist) step = 0;
  if (step > 0) out.days = Math.min(end, s.days + step);
  return out;
}

/**
 * Season change at the end of the season's last night. Annuals outdoors whose seasons do not include `next` wither,
 * unless lantern light protects them from the frost (7 nights of grace). Bushes and glasshouse crops never die.
 */
export function seasonChange(def: CropDef, s: CropState, next: Season, opts: { glasshouse: boolean; lit: boolean }): Partial<CropState> {
  if (s.dead || isBush(def) || opts.glasshouse) return {};
  if (inSeason(def, next)) return {};
  if (opts.lit) return { grace: 7 };
  return { dead: true };
}

/** Count down a lantern reprieve; returns the patch (dies when it runs out off-season). */
export function graceNight(def: CropDef, s: CropState, season: Season): Partial<CropState> {
  if (s.dead || !s.grace || inSeason(def, season)) return s.grace && inSeason(def, season) ? { grace: undefined } : {};
  const g = s.grace - 1;
  return g <= 0 ? { dead: true, grace: undefined } : { grace: g };
}

export interface QualityInput {
  /** Farming skill level 0..10. */
  level: number;
  /** Fertilizer quality steps (0..3). */
  fert: number;
  /** Mist steps (crop mist × 0.5 on a mist day; fractional part is a chance of one more step). */
  mist: number;
  /** Extra steps from pest protection (ducks on paddies), fractional allowed. */
  pest: number;
  /** Never missed a watering. */
  cared: boolean;
}

/**
 * Harvest quality roll (economy.md §10): base fine 3%·L, superb 1%·L (+3% fine for perfect care); each quality step
 * shifts the result one tier up, capped at radiant. Radiant comes only from steps.
 */
export function rollQuality(q: QualityInput, rand: () => number): Quality {
  const L = Math.max(0, Math.min(10, q.level));
  const superb = 0.01 * L;
  const fine = superb + 0.03 * L + (q.cared ? 0.03 : 0);
  const r = rand();
  let tier = r < superb ? 2 : r < fine ? 1 : 0;
  let steps = Math.max(0, q.fert);
  for (const f of [q.mist, q.pest]) {
    if (!(f > 0)) continue;
    steps += Math.floor(f);
    if (rand() < f - Math.floor(f)) steps += 1;
  }
  tier = Math.min(3, tier + steps);
  return tier as Quality;
}

/** Items per harvest: uniform min..max plus one more with `extraChance`. */
export function rollYield(def: CropDef, rand: () => number): number {
  const y = def.yield ?? { min: 1, max: 1 };
  const lo = Math.max(1, Math.floor(y.min)), hi = Math.max(lo, Math.floor(y.max));
  let n = lo + Math.floor(rand() * (hi - lo + 1));
  if (y.extraChance && rand() < y.extraChance) n += 1;
  return n;
}

/** Sprite frame layout of `crop.<id>` (mirrors meta.crop of src/art/crops). */
export function frameLayout(def: Pick<CropDef, 'stages' | 'regrowDays' | 'kind'>): { ripe: number; picked?: number; dormant?: number } {
  const n = def.stages.length;
  let f = n + 1;
  const picked = def.regrowDays ? f++ : undefined;
  const dormant = def.kind === 'bush' ? f++ : undefined;
  return { ripe: n, ...(picked !== undefined ? { picked } : {}), ...(dormant !== undefined ? { dormant } : {}) };
}

/** Which frame a crop shows (README of src/art/crops). */
export function cropFrame(def: CropDef, s: CropState, layout: { ripe: number; picked?: number; dormant?: number }, season: Season, glasshouse: boolean, speed = 0): number {
  const k = stageIndex(def, s.days, speed);
  if (isBush(def) && !glasshouse && !inSeason(def, season) && k >= layout.ripe && layout.dormant !== undefined) return layout.dormant;
  if (s.picked && layout.picked !== undefined) return layout.picked;
  if (s.picked) return Math.max(0, layout.ripe - 1);
  return Math.min(layout.ripe, k);
}

/** Days until ripe (0 = ripe now; null = not growing towards ripeness, e.g. dormant / dead). */
export function daysToRipe(def: CropDef, s: CropState, speed = 0): number | null {
  if (s.dead) return null;
  if (s.picked) return Math.max(1, s.regrow ?? def.regrowDays ?? 1);
  return Math.max(0, Math.ceil(ripeAt(def, speed) - s.days));
}
