/**
 * Fishing stores (ARCHITECTURE §3 rule 1). Declared once in init via `declareStores(game)`.
 *   fishing.line     per-player, PUBLIC, session-only: the line each angler has in the water (everyone draws it)
 *   fishing.records  per-player, public, saved: almanac feed (counts, record sizes, first-catch day)
 *   fishing.world    shared, saved: legendary catches (once per save) and the running contest
 */
import type { Game } from '@/core/game';
import type { PlayerStore, Store } from '@/core/net';
import type { Dir, PlayerId } from '@/core/types';
import type { FightMods } from './tension';

export type LinePhase = 'idle' | 'wait' | 'bite' | 'fight' | 'landed' | 'reel';
export type LineOutcome = 'caught' | 'junk' | 'snap' | 'slip' | 'missed' | 'cancel' | 'early';

export interface LineResult {
  outcome: LineOutcome;
  item?: string;
  size?: number;
  quality?: number;
  isNew?: boolean;
  record?: boolean;
  legendary?: boolean;
  perfect?: boolean;
  treasure?: { id: string; qty: number }[];
}

export interface FightSpec { pattern: string; difficulty: number; seed: number; mods: FightMods }

export interface LineState {
  phase: LinePhase;
  /** Cast counter: every request carries it so stale requests are refused. */
  seq: number;
  map: string;
  /** Bobber (world px) and where the angler stood (feet) when casting. */
  bx: number;
  by: number;
  ox: number;
  oy: number;
  dir: Dir;
  rod: string;
  water: string;
  /** Shadow tell: 0 none, 1 small … 4 legendary. */
  shadow: number;
  /** Nibble counter (each increment = one fake dip). */
  nib: number;
  /** Rolled catch (authority's choice; the client never picks it). */
  catchId: string;
  kind: 'fish' | 'junk' | 'none';
  fight: FightSpec | null;
  result: LineResult | null;
  /** Authority-only timers (game.now seconds on the authority). */
  t: { cast: number; biteAt: number; nibbles: number[]; windowEnd: number; fightAt: number; endAt: number };
}

export const idleLine = (): LineState => ({
  phase: 'idle', seq: 0, map: '', bx: 0, by: 0, ox: 0, oy: 0, dir: 'down', rod: '', water: '', shadow: 0, nib: 0,
  catchId: '', kind: 'none', fight: null, result: null,
  t: { cast: 0, biteAt: 0, nibbles: [], windowEnd: 0, fightAt: 0, endAt: 0 },
});

export interface Records {
  caught: Record<string, number>;
  best: Record<string, number>;
  first: Record<string, number>;
  perfect: number;
  junk: number;
  traps: number;
}

export interface ContestState {
  id: string;
  /** Clock minutes when it ends (absolute dayIndex*1440 + minutes). */
  endsAt: number;
  scoring: 'count' | 'size' | 'value';
  maps: string[] | null;
  players: PlayerId[] | null;
  scores: Record<PlayerId, { count: number; best: number; points: number; bestFish: string }>;
  active: boolean;
}

export interface WorldFishing {
  legends: Record<string, { by: PlayerId; day: number }>;
  contest: ContestState | null;
}

export interface Stores {
  line: PlayerStore<LineState>;
  records: PlayerStore<Records>;
  world: Store<WorldFishing>;
}

export function declareStores(game: Game): Stores {
  return {
    line: game.state.perPlayer<LineState>('fishing.line', idleLine, { public: true, persist: false }),
    records: game.state.perPlayer<Records>('fishing.records', () => ({ caught: {}, best: {}, first: {}, perfect: 0, junk: 0, traps: 0 }), { public: true }),
    world: game.state.shared<WorldFishing>('fishing.world', () => ({ legends: {}, contest: null })),
  };
}

export const ACTIVE: readonly LinePhase[] = ['wait', 'bite', 'fight', 'landed', 'reel'];
export const isActive = (s: Readonly<LineState> | undefined): boolean => !!s && s.phase !== 'idle';
