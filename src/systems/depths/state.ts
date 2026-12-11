/**
 * Stores of the `depths` system and its per-game local scratch (timers, caches, cosmetics: never gameplay state).
 */
import type { Game } from '@/core/game';
import type { Store, PlayerStore } from '@/core/net';
import type { PlayerId } from '@/core/types';

/** What a floor of the CURRENT descent remembers, so an unloaded floor rebuilds exactly as it was left. */
export interface FloorRec {
  /** "tx,ty" of build objects that are gone (broken rocks, jars, crates). */
  gone: string[];
  /** "tx,ty" of chests already opened. */
  opened: string[];
  /** "tx,ty" -> absolute game minute a relit vault lantern burns until. */
  lit: Record<string, number>;
  /** Revealed stairs down (map tiles), or null while hidden. */
  stairs: [number, number] | null;
  /** Rocks on the floor when it was first built, and how many have been broken since. */
  rocks0: number;
  broken: number;
  /** Monster spawn points handed out / killed (for the last-monster stair rule and respawn after unload). */
  spawned: number;
  killed: number;
  /** Boss floors: 'done' after victory. */
  boss: '' | 'done';
}

export interface DepthsState {
  /** Lit lantern waypoints (floors), shared by everyone. */
  waypoints: number[];
  /** Deepest floor anyone has reached. */
  deepest: number;
  /** The current descent: floors are built from `seed`; `active` while anyone is below. */
  descent: { id: number; seed: number; active: boolean };
  floors: Record<string, FloorRec>;
  /** Floors whose sealed gate (Dolm's Gates 31, Deep Door 51) has been passed once (for the one-time line). */
  passed: number[];
  /** Players lying downed on a floor, waiting for a partner (co-op revive). */
  downed: string[];
}

/** Per player (private): the run in progress. */
export interface RunState {
  /** Descent id this run belongs to. */
  descent: number;
  /** Items picked up during this descent: id -> qty (defeat loses some of these). */
  found: Record<string, number>;
  /** Waypoint floors this player has rested at this descent. */
  rested: number[];
  /** Deepest floor this player has reached (any descent). */
  deepest: number;
}

export const newFloorRec = (): FloorRec => ({ gone: [], opened: [], lit: {}, stairs: null, rocks0: 0, broken: 0, spawned: 0, killed: 0, boss: '' });

export interface DepthsStores {
  shared: Store<DepthsState>;
  run: PlayerStore<RunState>;
}

export function declareStores(game: Game): DepthsStores {
  const shared = game.state.shared<DepthsState>('depths', () => ({
    waypoints: [], deepest: 0, descent: { id: 1, seed: 0x5eed, active: false }, floors: {}, passed: [], downed: [],
  }), { version: 1 });
  const run = game.state.perPlayer<RunState>('depths.run', () => ({ descent: 0, found: {}, rested: [], deepest: 0 }), { version: 1 });
  return { shared, run };
}

/** Local (never replicated) per-game scratch. */
export interface Local {
  /** Authority clock in seconds (sum of simulate dt). */
  t: number;
  /** Map id -> seconds without players. */
  empty: Map<string, number>;
  /** Hazard runtime: object key -> timers. */
  hz: Map<string, { phase: string; until: number; hitSeq: number }>;
  /** Players currently burning: id -> until (authority seconds). */
  burn: Map<PlayerId, { until: number; acc: number }>;
  /** Seconds each player has spent in a dream pool. */
  dream: Map<PlayerId, number>;
  /** Defeats in progress: player -> authority time the wake-up happens. */
  defeats: Map<PlayerId, { at: number; reason: string }>;
  /** Downed players waiting for a partner: id -> give-up time. */
  downed: Map<PlayerId, number>;
  /** Local client: drowsy/slow statuses on the local player (until, game.now seconds). */
  drowsyUntil: number;
  /** Local client: cosmetic bits. */
  lastFloor: number;
  atmoSet: boolean;
  musicT: number;
  card: { title: string; sub: string; t: number } | null;
  revive: { target: PlayerId; t: number } | null;
  fade: { t: number; dur: number; text: string } | null;
  syncT: number;
  /** Local client: floors (descent seed : map id) whose "The way down!" toast already showed; next stair sparkle. */
  stairsToasted?: Set<string>;
  stairsFx?: number;
  /** Last monster death point per map (from combat's noteDeath), authority time. */
  deaths: Map<string, { x: number; y: number; t: number }>;
  /** Stores + signal-backed hooks wired in init (so simulate/update reach them without module state). */
  st?: DepthsStores;
  unsubDown?: () => void;
  hooks?: { hz: import('./hazards').HazardHooks; def: import('./defeat').DefeatHooks };
}

const LOCALS = new WeakMap<Game, Local>();
export function local(game: Game): Local {
  let l = LOCALS.get(game);
  if (!l) {
    l = {
      t: 0, empty: new Map(), hz: new Map(), burn: new Map(), dream: new Map(), defeats: new Map(), downed: new Map(),
      drowsyUntil: 0, lastFloor: 0, atmoSet: false, musicT: 0, card: null, revive: null, fade: null, syncT: 0, deaths: new Map(),
    };
    LOCALS.set(game, l);
  }
  return l;
}

export const keyOf = (tx: number, ty: number): string => `${tx},${ty}`;
