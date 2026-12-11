/**
 * Catch tables (pure): which fish can bite here and now (docs/design/wilds.md §2), bait weighting (§2.4), junk, trap
 * rolls and treasure. No game access — callers pass a CatchContext so tests can sweep every combination.
 */
import type { FishDef } from '@/core/schema/life';
import type { ItemDef } from '@/core/schema/item';
import type { Season, Weather } from '@/core/types';
import { JUNK_TABLE, TRAP_TABLE, type CatchRow } from '@/content/fish/_tables';

export interface Roller { next(): number }

/** The bait on the hook (ItemDef.effect of the bait item). */
export interface BaitEffect { id: string; value: number }

export interface CatchContext {
  /** Water kind (TerrainDef.water). */
  water: string;
  /** Map instance id ('depths:14' compares as 'depths'). */
  mapId: string;
  /** MapDef.region, matched against FishDef.maps too. */
  region?: string;
  season: Season;
  /** Clock minutes 360..1560. */
  minutes: number;
  weather: Weather;
  /** Effective fishing level (skill + buffs). */
  level: number;
  bait?: BaitEffect | null;
  /** Item tags by fish id (for `night` / `fish.large`). */
  tags?: (id: string) => readonly string[];
  /** Legendary ids that can no longer be caught (once per save). */
  caughtLegends?: ReadonlySet<string>;
  /** Weight multiplier for legendaries (perk Legend Seeker ×2). */
  legendMult?: number;
  /** Extra junk chance multiplier (luck, level 7 bonus). Default 1. */
  junkMult?: number;
  /** Never junk (koi pond, contests). */
  noJunk?: boolean;
  /** Gentle on-ramp (a new angler's first catches): only easy fish bite (≤ EASY_FISH), else the easiest here. */
  gentle?: boolean;
}

/** Difficulty at or under which a fish counts as "easy" (the on-ramp and the QA novice band). */
export const EASY_FISH = 25;
/** A new angler's first this-many landed fish are always easy ones. */
export const GENTLE_CATCHES = 3;

export interface Candidate { fish: FishDef; weight: number }

export const NIGHT_FROM = 1200;

const mapKey = (id: string) => id.split(':')[0];

function inWindow(minutes: number, windows: [number, number][] | undefined, earlyNight: boolean): boolean {
  if (!windows || !windows.length) return true;
  return windows.some(([a, b]) => {
    const from = earlyNight && a >= NIGHT_FROM ? a - 60 : a;
    return minutes >= from && minutes < b;
  });
}

/** Can this fish bite at all in this context (ignoring bait weighting)? */
export function canBite(f: FishDef, c: CatchContext): boolean {
  if (!f.waters.includes(c.water)) return false;
  if (f.maps && f.maps.length) {
    const key = mapKey(c.mapId);
    if (!f.maps.includes(key) && !(c.region && f.maps.includes(c.region))) return false;
  }
  if (f.seasons !== 'all' && !f.seasons.includes(c.season)) return false;
  const glow = c.bait?.id === 'bait.glow';
  if (!inWindow(c.minutes, f.time, glow)) return false;
  if (f.weather && f.weather.length && !f.weather.includes(c.weather)) {
    const mistBait = c.bait?.id === 'bait.mist' && f.weather.includes('mist') && (c.weather === 'cloudy' || c.weather === 'rain');
    if (!mistBait) return false;
  }
  if (c.level < (f.minSkill ?? 0)) return false;
  if (f.legendary && c.caughtLegends?.has(f.id)) return false;
  return true;
}

/** Weighted candidates for a bite here and now. */
export function candidates(all: readonly FishDef[], c: CatchContext): Candidate[] {
  const out: Candidate[] = [];
  const bait = c.bait;
  for (const f of all) {
    if (!canBite(f, c)) continue;
    let w = f.weight;
    const tags = c.tags?.(f.id) ?? [];
    if (bait) {
      const v = bait.value;
      switch (bait.id) {
        case 'bait.bran': if (f.pattern === 'steady' || f.pattern === 'bulldog') w *= v; break;
        case 'bait.surface': if (f.pattern === 'darter' || f.pattern === 'leaper') w *= v; break;
        case 'bait.glow': if (tags.includes('night') || f.waters.includes('cave')) w *= v; break;
        case 'bait.deep': if (f.waters.includes('tarn_deep') || tags.includes('fish.large') || f.legendary) w *= v; break;
        case 'bait.mist':
          if (f.weather?.includes('mist') && c.weather !== 'mist') w *= v;
          break;
        default: break;
      }
    }
    if (f.legendary) w *= c.legendMult ?? 1;
    if (w > 0) out.push({ fish: f, weight: w });
  }
  if (c.gentle && out.length) {
    const easy = out.filter((x) => !x.fish.legendary && x.fish.difficulty <= EASY_FISH);
    if (easy.length) return easy;
    const min = Math.min(...out.map((x) => x.fish.difficulty));
    return out.filter((x) => x.fish.difficulty === min);
  }
  return out;
}

/** Bite-wait multiplier of a bait (wilds.md §2.4). */
export function baitWaitMult(bait: BaitEffect | null | undefined): number {
  if (!bait) return 1;
  switch (bait.id) {
    case 'bait.basic': return bait.value > 0 ? bait.value : 0.5;
    case 'bait.bran': case 'bait.surface': case 'bait.glow': return 0.6;
    default: return 1;
  }
}

/** Junk chance on a bite: 8 % base, −1 % per level, min 2 % (× junkMult). */
export function junkChance(level: number, junkMult = 1): number {
  return Math.max(0.02, 0.08 - 0.01 * Math.max(0, level)) * junkMult;
}

const matches = (r: CatchRow, water: string) => r.waters.includes(water) || r.waters.includes('any');

export function junkRows(water: string): CatchRow[] { return JUNK_TABLE.filter((r) => matches(r, water)); }
export function trapRows(water: string): CatchRow[] { return TRAP_TABLE.filter((r) => matches(r, water)); }

export function pickWeighted<T>(rows: readonly T[], weight: (t: T) => number, rng: Roller): T | undefined {
  let total = 0;
  for (const r of rows) total += Math.max(0, weight(r));
  if (total <= 0) return undefined;
  let x = rng.next() * total;
  for (const r of rows) { x -= Math.max(0, weight(r)); if (x < 0) return r; }
  return rows[rows.length - 1];
}

export type RolledCatch =
  | { kind: 'fish'; id: string; fish: FishDef }
  | { kind: 'junk'; id: string }
  | { kind: 'none'; id: '' };

/** Roll one rod bite: junk first, then the fish table; falls back to junk when no fish can bite here. */
export function rollCatch(all: readonly FishDef[], c: CatchContext, rng: Roller): RolledCatch {
  const junk = junkRows(c.water);
  if (!c.noJunk && junk.length && rng.next() < junkChance(c.level, c.junkMult)) {
    const r = pickWeighted(junk, (j) => j.weight, rng);
    if (r) return { kind: 'junk', id: r.id };
  }
  const list = candidates(all, c);
  const hit = pickWeighted(list, (x) => x.weight, rng);
  if (hit) return { kind: 'fish', id: hit.fish.id, fish: hit.fish };
  if (!c.noJunk && junk.length) {
    const r = pickWeighted(junk, (j) => j.weight, rng);
    if (r) return { kind: 'junk', id: r.id };
  }
  return { kind: 'none', id: '' };
}

/**
 * One trap morning (wilds.md §2.3): baited (or Trapper perk) = always a trap catch; unbaited = 50 % catch / 50 % junk.
 */
export function rollTrap(water: string, baited: boolean, rng: Roller, opts: { trapper?: boolean } = {}): { id: string; kind: 'trap' | 'junk' } | null {
  const catches = trapRows(water);
  const junk = junkRows(water);
  const sure = baited || !!opts.trapper;
  if (catches.length && (sure || rng.next() < 0.5)) {
    const r = pickWeighted(catches, (x) => x.weight, rng);
    if (r) return { id: r.id, kind: 'trap' };
  }
  if (opts.trapper || !junk.length) return null;
  const r = pickWeighted(junk, (x) => x.weight, rng);
  return r ? { id: r.id, kind: 'junk' } : null;
}

/** Treasure snagged with a fish: `[itemId, min, max, weight]`. Rows whose item is unknown are skipped. */
export const TREASURE: readonly [string, number, number, number][] = [
  ['loam_worms', 4, 8, 10], ['bran_ball', 2, 4, 8], ['hopper_bait', 2, 4, 6], ['copper_ore', 3, 6, 8],
  ['iron_ore', 1, 3, 5], ['coal', 1, 3, 6], ['cork_float', 1, 1, 3], ['split_sinker', 1, 1, 2],
  ['cave_pearl', 1, 1, 1], ['brass_spinner', 1, 1, 1], ['red_cord_knot', 1, 1, 0.4],
];

export function treasureChance(level: number, perfect: boolean, luck = 0): number {
  return 0.025 + 0.004 * Math.max(0, level) + (perfect ? 0.05 : 0) + Math.max(0, luck) * 0.004;
}

export function rollTreasure(has: (id: string) => boolean, rng: Roller): { id: string; qty: number }[] {
  const rows = TREASURE.filter(([id]) => has(id));
  const n = rng.next() < 0.3 ? 2 : 1;
  const out: { id: string; qty: number }[] = [];
  for (let i = 0; i < n; i++) {
    const r = pickWeighted(rows, (x) => x[3], rng);
    if (!r) break;
    const qty = r[1] + Math.floor(rng.next() * (r[2] - r[1] + 1));
    const prev = out.find((o) => o.id === r[0]);
    if (prev) prev.qty += qty; else out.push({ id: r[0], qty });
  }
  return out;
}

/** Shadow tell size for a catch: 1 small, 2 medium, 3 large/rare (rarer and bigger fish cast darker shadows). */
export function shadowSize(fish: FishDef | undefined, item?: ItemDef): number {
  if (!fish) return 1;
  if (fish.legendary) return 4;
  const rare = item?.tags?.includes('rare') || fish.weight <= 4 || fish.difficulty >= 60;
  if (rare || fish.size[0] >= 40) return 3;
  if (fish.size[1] > 20) return 2;
  return 1;
}

/** Bite delay in seconds (before bait/level). */
export function biteWait(rng: Roller, level: number, bait: BaitEffect | null | undefined): number {
  const base = 3.5 + rng.next() * 8;
  return Math.max(1.4, base * baitWaitMult(bait) * (1 - 0.025 * Math.min(10, Math.max(0, level))));
}
