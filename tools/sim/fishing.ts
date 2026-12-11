/**
 * Balance simulator — fishing. Plays the REAL tension-line minigame (systems/fishing/tension.ts) with the real
 * scripted angler (bot.ts) at human-like reaction times, with the real skill/rod modifiers (quality.ts), and turns
 * win rates into chimes per fishing hour by water, season and skill. Owner: balance.
 */
import type { FishDef } from '@/core/schema';
import type { Season } from '@/core/types';
import { playFight, type Bot } from '@/systems/fishing/bot';
import { SIM_HZ, type FightMods, type FightView } from '@/systems/fishing/tension';
import { fightMods, catchXp } from '@/systems/fishing/quality';
import { junkChance } from '@/systems/fishing/tables';
import { QUALITY_PRICE_MULT } from '@/core/types';
import { price, weatherProb, type Data } from './data';

/**
 * Human models. The shipped `anglerBot` has a FIXED reaction delay and perfect perception, which makes the minigame a
 * cliff (0.30 s wins everything, 0.45 s loses every darter). A person's reaction wanders, so this bot redraws its
 * delay every half second from N(mean, sd) and has short attention lapses (holds its last input). Same policy as
 * `anglerBot` (bot.ts) otherwise — it only reads what the player sees.
 */
export const ANGLERS = {
  attentive: { mean: 0.27, sd: 0.07, lapse: 0.04, margin: 0.06, feather: true },
  casual: { mean: 0.34, sd: 0.09, lapse: 0.08, margin: 0.1, feather: false },
} as const;
export type AnglerKind = keyof typeof ANGLERS;

function mulberry(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function humanBot(kind: AnglerKind, seed: number): Bot {
  const o = ANGLERS[kind];
  const rnd = mulberry(seed * 2654435761);
  const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += rnd(); return (s - 3) / Math.sqrt(0.5); };
  const seen: FightView[] = [];
  let delay = Math.round(o.mean * SIM_HZ); let nextDraw = 0; let lapseLeft = 0;
  let tapped = false; let prevPhase = ''; let lastHold = false; let frame = 0;
  return {
    decide(now: FightView): boolean {
      frame++;
      seen.push({ ...now }); if (seen.length > 240) seen.shift();
      if (frame >= nextDraw) { delay = Math.max(6, Math.round((o.mean + gauss() * o.sd) * SIM_HZ)); nextDraw = frame + SIM_HZ / 2; }
      if (lapseLeft > 0) { lapseLeft--; return lastHold; }
      if (rnd() < o.lapse / SIM_HZ) { lapseLeft = Math.round(0.3 * SIM_HZ); return lastHold; }
      const v = seen.length > delay ? seen[seen.length - 1 - delay]! : seen[0]!;
      const band = v.hi - v.lo;
      let hold: boolean;
      if (v.phase !== prevPhase && v.phase === 'leap') tapped = false;
      prevPhase = v.phase;
      if (v.phase === 'leap') { if (tapped || lastHold) hold = false; else { hold = true; tapped = true; } }
      else if (v.phase === 'surge' || (v.phase === 'tell' && v.phaseT > 0.25)) hold = v.tension < v.lo + band * (o.feather ? 0.5 : 0.3);
      else hold = v.tension < v.hi - band * o.margin * 3 - (v.holding ? 0 : band * 0.15);
      lastHold = hold;
      return hold;
    },
  };
}

/** Rod tier a player of fishing level L typically holds (copper at ~3, iron ~6, silver ~9). */
export const rodTierAt = (level: number): number => (level >= 9 ? 3 : level >= 6 ? 2 : level >= 3 ? 1 : 0);

/** Prototype hook: rewrite the fight modifiers (used to test rule proposals for the fishing system). */
export let modsHook = (m: FightMods, _level: number, _tier: number): FightMods => m;
export function setModsHook(h: typeof modsHook): void { modsHook = h; winCache.clear(); }
export function clearWinCache(): void { winCache.clear(); }
const winCache = new Map<string, number>();
/** Win rate (0..1) of a fight against `fish` at fishing `level`, averaged over `seeds` fights. */
export function winRate(fish: Pick<FishDef, 'pattern' | 'difficulty'>, level: number, who: AnglerKind = 'attentive', seeds = 16, tier = rodTierAt(level)): number {
  const key = `${fish.pattern}:${fish.difficulty}:${level}:${who}:${seeds}:${tier}`;
  const hit = winCache.get(key); if (hit !== undefined) return hit;
  let won = 0;
  for (let s = 0; s < seeds; s++) {
    const mods = modsHook(fightMods({ level, tier, pattern: fish.pattern, tackle: {} }), level, tier);
    const run = playFight({ pattern: fish.pattern, difficulty: fish.difficulty, seed: 1000 + s * 7919, mods }, humanBot(who, s + 1));
    if (run.outcome === 'caught') won++;
  }
  const r = won / seeds;
  winCache.set(key, r);
  return r;
}

/** Real seconds per cast cycle: cast + bite wait (~7.5 s at L0) + hook + fight (~20 s) + card. */
export const CAST_CYCLE_S = (level: number): number => 6 + 7.5 * (1 - 0.025 * Math.min(10, level)) + 22;
/** Game minutes per real second (10 game min = 7.5 s). */
export const GAME_MIN_PER_S = 10 / 7.5;

export interface FishingHour {
  water: string; season: Season; level: number;
  /** Fish landed per game hour. */
  perHour: number;
  /** Chimes per game hour (plain + quality expectation, no perks). */
  chimesPerHour: number;
  xpPerHour: number;
  /** Expected price of a landed fish. */
  avgFish: number;
}

const inWindow = (f: FishDef, mins: number): boolean => !f.time || f.time.some(([a, b]) => (b > a ? mins >= a && mins < b : mins >= a || mins < b));

/**
 * Expected fishing hour at a water kind in a season at a level (daytime 06:00–20:00 unless `night`), weather
 * averaged with the season table; bites rolled by weight; lost fights cost the cast.
 */
export function fishingHour(D: Data, water: string, season: Season, level: number, opts: { night?: boolean; map?: string; who?: AnglerKind } = {}): FishingHour {
  const mins = opts.night ? 22 * 60 : 11 * 60;
  const cands = D.fish.filter((f) => f.waters.includes(water) && (f.seasons === 'all' || f.seasons.includes(season))
    && (f.minSkill ?? 0) <= level && inWindow(f, mins) && !f.legendary && (!f.maps || !opts.map || f.maps.some((m) => opts.map!.startsWith(m))));
  let wsum = 0; let val = 0; let win = 0; let xp = 0;
  for (const f of cands) {
    const w = f.weight * weatherProb(D, season, f.weather);
    const r = winRate(f, level, opts.who ?? 'attentive');
    const q = level >= 6 ? 1.25 : level >= 3 ? 1.12 : 1.04; // quality expectation from quality.ts (size/skill)
    wsum += w; win += w * r; val += w * r * price(D, f.id) * q; xp += w * r * catchXp(f, level >= 4 ? 1 : 0);
  }
  if (!wsum) return { water, season, level, perHour: 0, chimesPerHour: 0, xpPerHour: 0, avgFish: 0 };
  const castsPerHour = 60 / (CAST_CYCLE_S(level) * GAME_MIN_PER_S);
  const fishShare = 1 - junkChance(level);
  const perHour = castsPerHour * fishShare * (win / wsum);
  return {
    water, season, level, perHour,
    chimesPerHour: castsPerHour * fishShare * (val / wsum),
    xpPerHour: castsPerHour * fishShare * (xp / wsum) + castsPerHour * (1 - fishShare),
    avgFish: win ? val / win : 0,
  };
}

/** Best (water) fishing hour for a season/level from the waters a player can reach. */
export function bestFishingHour(D: Data, season: Season, level: number, waters = ['river', 'lake', 'pond'], who: AnglerKind = 'attentive'): FishingHour {
  let best: FishingHour | null = null;
  for (const w of waters) for (const night of [false, true]) {
    const h = fishingHour(D, w, season, level, { night, who });
    if (!best || h.chimesPerHour > best.chimesPerHour) best = h;
  }
  return best!;
}

export { QUALITY_PRICE_MULT };
