/**
 * Catch maths (pure): size in cm, quality tier, xp (docs/design/crafting.md §9), and the fight modifiers from skill,
 * rod tier, tackle, buffs and perks (docs/design/wilds.md §2.4, crafting.md §7/§9 perks).
 */
import type { FishDef } from '@/core/schema/life';
import type { Quality } from '@/core/types';
import { NEUTRAL_MODS, TUNING, type FightMods } from './tension';
import type { Roller } from './tables';

/** Tackle effects on the rod (effect id → value). */
export type TackleSet = Partial<Record<string, number>>;

export interface ModInputs {
  level: number;
  /** Rod tier 0..4. */
  tier: number;
  pattern: string;
  tackle: TackleSet;
  /** `calm` buff points. */
  calm?: number;
  /** Perk Line Singer (fishing.10a). */
  lineSinger?: boolean;
  /** Mist / night (cosmetic faintness). */
  mist?: boolean;
  night?: boolean;
}

export function fightMods(m: ModInputs): FightMods {
  const mods: FightMods = { ...NEUTRAL_MODS };
  const S = TUNING.skill;
  const lv = Math.max(0, Math.min(14, m.level));
  // skill scaling (balance.md §7.2.1): band width, tension rise speed and the surge telegraph lead all grow with level
  mods.band = 1 + lv * S.bandPerLv + m.tier * S.bandPerTier + (m.lineSinger ? 0.2 : 0);
  mods.rise = Math.max(S.riseMin, (1 - lv * S.risePerLv) * (1 - 0.05 * Math.max(0, m.calm ?? 0)));
  mods.reel = 1 + m.tier * S.reelPerTier + lv * S.reelPerLv;
  mods.slack = 1 + (lv >= 4 ? 0.1 : 0) + (m.tackle['tackle.float'] ?? 0);
  mods.snap = 1 + (m.tackle['tackle.leader'] ?? 0) + (m.lineSinger ? 0.2 : 0);
  mods.tell = (m.tackle['tackle.quill'] ?? 0) + lv * S.tellPerLv + (lv >= 9 ? 0.06 : 0);
  if (m.pattern === 'diver' || m.pattern === 'bulldog') mods.surge = 1 - (m.tackle['tackle.sinker'] ?? 0);
  if (m.pattern === 'darter' || m.pattern === 'leaper') mods.rest = 1 + (m.tackle['tackle.spinner'] ?? 0);
  let faint = m.pattern === 'phantom' ? 0.6 : 0;
  if (m.mist) faint += 0.2;
  if (m.night) faint += 0.15;
  faint -= (m.tackle['tackle.quill'] ?? 0) * 1.5;
  mods.faint = Math.max(0, Math.min(0.85, faint));
  return mods;
}

/** Size fraction 0..1: skill skews toward the top of the range; a perfect fight adds a little. */
export function sizeFraction(rng: Roller, level: number, perfect: boolean): number {
  const u = rng.next();
  const frac = Math.pow(u, 1 / (1 + 0.12 * Math.max(0, level)));
  return Math.min(1, frac + (perfect ? 0.08 : 0));
}

/** Length in cm, one decimal. */
export function sizeCm(fish: Pick<FishDef, 'size'>, frac: number): number {
  const [lo, hi] = fish.size;
  return Math.round((lo + (hi - lo) * Math.max(0, Math.min(1, frac))) * 10) / 10;
}

export function formatCm(cm: number): string {
  return cm >= 20 ? `${Math.round(cm)} cm` : `${cm.toFixed(1)} cm`;
}

/**
 * Quality tier from size, skill, a perfect fight and the rod. Radiant needs a perfect fight.
 * `bump` = chance of one extra tier (Red Cord Knot value + Legend Seeker 0.1).
 */
export function catchQuality(rng: Roller, o: { frac: number; level: number; perfect: boolean; tier: number; bump?: number }): Quality {
  const score = 0.3 * o.frac + 0.045 * Math.max(0, o.level) + (o.perfect ? 0.3 : 0) + 0.2 * rng.next() + 0.02 * o.tier;
  let q = score >= 0.92 && o.perfect ? 3 : score >= 0.62 ? 2 : score >= 0.38 ? 1 : 0;
  if (o.bump && rng.next() < o.bump) q = Math.min(o.perfect ? 3 : 2, q + 1);
  return q as Quality;
}

/**
 * Fishing xp for a landed fish (balance.md §7.2.2): the fish's own `FishDef.xp` (data-tunable), ×2 for fine+, ×5
 * legendary. Fish without `xp` fall back to crafting.md §9's 3 + ⌊difficulty / 3⌋.
 */
export function catchXp(fish: Pick<FishDef, 'difficulty' | 'legendary'> & { xp?: number }, quality: number): number {
  let xp = fish.xp && fish.xp > 0 ? fish.xp : 3 + Math.floor(fish.difficulty / 3);
  if (quality >= 1) xp *= 2;
  if (fish.legendary) xp *= 5;
  return xp;
}

export const TRAP_XP = 3;
export const JUNK_XP = 1;

/** Quality of a trap catch (simple: skill nudges it). */
export function trapQuality(rng: Roller, level: number): Quality {
  const s = rng.next() + level * 0.04;
  return (s > 1.05 ? 2 : s > 0.75 ? 1 : 0) as Quality;
}

/** Seconds of the hook window after the bite. */
export function hookWindow(difficulty: number, bell: number): number {
  return Math.max(0.55, 0.95 - difficulty * 0.0025) + Math.max(0, bell);
}

/** Cast distance in tiles for a charge level 0..n (rod tier adds reach). */
export function castTiles(charge: number, tier: number): number {
  return 2 + Math.max(0, charge) * 1.25 + tier * 0.25;
}
