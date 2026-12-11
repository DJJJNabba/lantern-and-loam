/** Shared store `festivals`: the active festival day (replicated + saved) and small history. Pure helpers. */
import type { FestivalDef } from '@/core/schema';
import type { Json, PlayerId } from '@/core/types';

export type Phase = 'setup' | 'open' | 'ceremony';

export interface RunMeta {
  /** The activity's run JSON (its `R`). */
  r: Json;
  /** Authority-local `game.now` when the round starts (after the countdown). */
  t0: number;
  done: boolean;
  score: number | null;
  /** Scored tries used (this one included). */
  n: number;
  practice?: boolean;
}

export type StringStyle = 'bunting' | 'lanterns' | 'leaves' | 'blossom' | 'hooded';
/** A hanging string between two points (world px), sagging in the middle. */
export interface FestString { map: string; x0: number; y0: number; x1: number; y1: number; style: StringStyle; sag: number; h: number }

export interface ActiveFestival {
  id: string;
  /** clock.dayIndex it belongs to. */
  day: number;
  year: number;
  phase: Phase;
  /** Tracked world objects to remove at the end. */
  decor: { map: string; uid: number }[];
  /** Festival-only spots added to maps (removed at the end). */
  spots: { map: string; name: string; tx: number; ty: number; facing?: string }[];
  /** Cosmetic strings (bunting, lantern strings, garlands) drawn overhead on the venue; never world objects. */
  strings: FestString[];
  /** Villagers with an override today. */
  crowd: string[];
  rivals: Record<string, { npc: string; score: number }[]>;
  runs: Record<string, Record<PlayerId, RunMeta>>;
  /** Best scored result per activity per player. */
  board: Record<string, Record<PlayerId, { score: number; name: string }>>;
  /** Timeline beats already fired. */
  beats: string[];
  /** Module scratch. */
  data: Record<string, Json>;
  /** npc ids each player has heard the festival line from. */
  heard: Record<PlayerId, string[]>;
  /** Activities whose ceremony prizes were handed out. */
  awarded: string[];
}

export interface FestState {
  active: ActiveFestival | null;
  /** Notices already sent ("<festival>:<year>"). */
  notices: string[];
  /** Winners per festival per year: activity -> name. */
  history: Record<string, { year: number; wins: Record<string, string> }[]>;
}

export const initialState = (): FestState => ({ active: null, notices: [], history: {} });

export function freshActive(def: FestivalDef, day: number, year: number): ActiveFestival {
  return { id: def.id, day, year, phase: 'setup', decor: [], strings: [], spots: [], crowd: [], rivals: {}, runs: {}, board: {}, beats: [], data: {}, heard: {}, awarded: [] };
}

/** Festival scheduled on a date, if any. */
export function festivalOn(defs: readonly FestivalDef[], season: string, day: number): FestivalDef | undefined {
  return defs.find((d) => d.season === season && d.day === day);
}

const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
/** The date `n` days after (season, day) on a 28-day season calendar. */
export function addDays(season: string, day: number, n: number): { season: string; day: number } {
  let s = SEASONS.indexOf(season as (typeof SEASONS)[number]);
  if (s < 0) s = 0;
  let d = day - 1 + n;
  s = (s + Math.floor(d / 28)) % 4;
  if (s < 0) s += 4;
  d = ((d % 28) + 28) % 28;
  return { season: SEASONS[s]!, day: d + 1 };
}

/** Phase the clock implies for a festival: before setup / setup (one hour early) / open / ceremony / over. */
export function phaseAt(def: FestivalDef, minutes: number): 'before' | Phase | 'over' {
  const [a, b] = def.hours;
  if (minutes >= b) return 'over';
  if (minutes >= b - CEREMONY_LEAD) return 'ceremony';
  if (minutes >= a) return 'open';
  if (minutes >= a - SETUP_LEAD) return 'setup';
  return 'before';
}

/** Minutes before opening that the village sets up (decor placed, villagers walk over). */
export const SETUP_LEAD = 60;
/** Minutes before the end that the closing ceremony starts. */
export const CEREMONY_LEAD = 30;
/** Daytime festivals end by jumping the clock to this hour. */
export const EVENING = 18 * 60;

/** Sort board rows: higher is better unless lowerWins. Ties keep players first. */
export function rankRows<T extends { score: number; player: boolean }>(rows: T[], lowerWins: boolean): (T & { place: number })[] {
  const sorted = [...rows].sort((a, b) => (lowerWins ? a.score - b.score : b.score - a.score) || (Number(b.player) - Number(a.player)));
  let place = 0, last: number | null = null;
  return sorted.map((r, i) => {
    if (last === null || r.score !== last) { place = i + 1; last = r.score; }
    return { ...r, place };
  });
}
