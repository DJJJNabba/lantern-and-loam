/**
 * Declaration merging done by the kernel (events it emits and optional extras on core service interfaces).
 * Import nothing from here at runtime - it only carries types.
 */
import type { GameDate, PlayerId } from '@/core/types';
import type { IPlayer } from '@/core/player';
import type { Vec2 } from '@/core/types';

declare module '@/core/events' {
  interface GameEvents {
    /**
     * Awaited (emitAsync) during `clock.endDay()` after 'day:end' and before the date advances. A UI system shows the
     * day summary here and resolves when the player(s) confirm. Runs on the authority.
     */
    'day:summary': { date: GameDate; dayIndex: number };
    /** The clock reached 02:00 (authority). Emitted right before the automatic `endDay()`; the sleep system applies the collapse penalty. */
    'day:collapse': { minutes: number };
    /** A save slot was written (authority). */
    'save:written': { slot: string; auto: boolean };
    /** A player id was added to / removed from the state hub (per-player stores created / dropped). */
    'state:player': { player: PlayerId; joined: boolean };
    /** Writing a save failed (authority). `reason` = SaveError code ('quota', ...) or 'error'. The UI should toast `message`. */
    'save:failed': { slot: string; auto: boolean; reason: string; message: string };
    /** A session became playable (fires right after 'game:ready'). `slot` is null for throwaway / joined sessions. */
    'session:start': { mode: 'solo' | 'host' | 'guest'; isNew: boolean; slot: string | null; kind: 'new' | 'load' | 'join' | 'throwaway' };
    /**
     * The session is ending (kernelOf(game).session.quitToTitle()). Awaited (emitAsync) BEFORE state is torn down:
     * close your screens, despawn local actors, drop per-session listeners. Fires on every client.
     */
    'session:end': { reason: string };
    /** session.state changed ('title' | 'starting' | 'playing' | 'ending'). */
    'session:state': { state: 'title' | 'starting' | 'playing' | 'ending'; previous: 'title' | 'starting' | 'playing' | 'ending' };
  }
}

/** What `conditions.resolver(kind, fn)` resolvers receive and return. */
export interface ConditionResolvers {
  /** Friendship hearts (0..10) of `player` with `npc`. */
  hearts: (player: IPlayer, npc: string) => number;
  /** Skill level of `player`. */
  skill: (player: IPlayer, skill: string) => number;
  /** Quest state for `player`. */
  quest: (player: IPlayer, quest: string) => 'not_started' | 'active' | 'done';
  /** Item count override (default: `player.inventory.count(id)`). */
  hasItem: (player: IPlayer, id: string) => number;
}

declare module '@/core/services' {
  interface IConditions {
    /**
     * Register how a per-player condition field is resolved (the owning system calls this in init):
     *   game.conditions.resolver('hearts', (player, npc) => friendship.hearts(player.id, npc));
     * Until a resolver exists: hearts 0, skill 0, quest 'not_started', hasItem via player.inventory.
     */
    resolver<K extends keyof ConditionResolvers>(kind: K, fn: ConditionResolvers[K]): void;
  }
  interface IInput {
    /** (kernel) Every finger this frame, incl. ones that ended this frame. Objects are reused: copy what you keep. */
    readonly touches?: readonly TouchInfo[];
    /** (kernel) Claim a finger for a UI control: it no longer drives `pointer` or pinch. False for unknown ids. */
    claimTouch?(id: number): boolean;
  }
  interface SaveMeta {
    /** (kernel) The slot cannot be loaded (unreadable / missing data). `error` says why. Show it as damaged. */
    damaged?: boolean;
    error?: string;
  }
  interface IClock {
    /** Time-flow multiplier (debug `speed`); 0 freezes time. Default 1. Local to the authority. */
    speed: number;
  }
}

/** One finger (kernel `input.touches`). Same shape as `TouchPoint` in src/kernel/input/input.ts. */
export interface TouchInfo {
  readonly id: number;
  readonly ui: Vec2;
  readonly world: Vec2;
  readonly client: Vec2;
  readonly startUi: Vec2;
  readonly phase: 'start' | 'move' | 'hold' | 'end' | 'cancel';
  readonly claimed: boolean;
  readonly primary: boolean;
  readonly age: number;
}

export {};
