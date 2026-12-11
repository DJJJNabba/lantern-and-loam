/**
 * Cutscene types (system `cutscenes`). The core contract (`CutsceneDef`, `CutsceneStep`, `CutscenesApi`) lives in
 * src/core/apis.ts; this file adds the trigger block, outcomes and the extended API by declaration merging.
 */
import type { CutsceneDef, CutsceneStep } from '@/core/apis';
import type { ActionCtx } from '@/core/net';
import type { Condition } from '@/core/schema/common';
import type { Json } from '@/core/types';

/**
 * Where a world position comes from. Strings: `'player'` (local player), `'<actorId>'`, `'spot:<name>'`.
 * Objects: `{ spot }`, `{ tx, ty }` (tile centre), `{ x, y }` (world px), `{ actor }`, `{ object: '<type|behaviour>' }`
 * (anchor = footprint bottom-centre), `{ player: true }`; `dx`/`dy` add px offsets.
 */
export type Target = string | {
  spot?: string; tx?: number; ty?: number; x?: number; y?: number; actor?: string; object?: string; player?: boolean;
  dx?: number; dy?: number;
};

/** Automatic trigger. All listed fields must hold for the LOCAL player. */
export interface CutsceneWhen {
  /** Map id(s) the local player must be on. */
  map?: string | string[];
  /** Zone id on that map the player must stand in (checked twice a second). */
  zone?: string;
  /** Minutes since midnight [from, to). */
  time?: [number, number];
  cond?: Condition;
  /** Play at most once per player (default true). Recorded when the scene commits. */
  once?: boolean;
  /** Seconds to wait after the trigger fired (e.g. after the map fade). Default 0.4. */
  delay?: number;
  /** Higher wins when several scenes qualify at once. Default 0. */
  priority?: number;
}

/** A cutscene definition with its optional trigger. Content files may live in `src/content/cutscenes/*.ts`. */
export interface SceneDef extends CutsceneDef {
  when?: CutsceneWhen;
  /** Default true. Unskippable scenes still commit at the end. */
  skippable?: boolean;
  /** Slide letterbox bars in at the start (default true). */
  letterbox?: boolean;
  /** Hide every real villager on the map while the scene plays (default: staging rule `autoHideOthers`). */
  hideOthers?: boolean;
  /**
   * Hold the game clock while the scene plays (`clock.pause`, which only pauses in SOLO play; co-op time runs on).
   * For scenes that must not eat the day, e.g. the opening arrival.
   */
  holdClock?: boolean;
}

/** A queued outcome; applied on the authority by the `cutscenes.commit` action with `ctx.player`. */
export type Outcome =
  | { type: 'give'; item: string; qty?: number; quality?: 0 | 1 | 2 | 3 }
  | { type: 'flag'; flag: string; value?: boolean }
  | { type: 'friendship'; npc: string; points: number }
  | { type: 'quest'; id: string }
  | { type: 'mail'; id: string; now?: boolean }
  | { type: 'money'; amount: number }
  | { type: 'call'; id: string; args?: Json };

export interface CommitArgs { scene: string; ops: Outcome[]; /** Mark the scene seen for the caller (final commit). */ seen?: boolean }

/** Handler for a custom committed outcome (`{ do: 'call', id, args }`). Runs on the authority. */
export type Committer = (ctx: ActionCtx, args: Json | undefined) => void;

/** Options of `play`. */
export interface PlayOpts {
  /** Initial variables. */
  vars?: Record<string, Json>;
  /** Do not record the scene as seen (preview / replays). */
  noSeen?: boolean;
}

/** Handler of one step verb. `run` is the live run (vars, skipping, wait, queue); `stage` the local theatre. */
export type StepHandler = (step: CutsceneStep, run: import('./runner').Run, stage: import('./stage').Stage | null) => void | Promise<void>;

declare module '@/core/apis' {
  interface CutscenesApi {
    /** Play with options (vars). Same as play(). */
    playWith(idOrDef: string | CutsceneDef, opts?: PlayOpts): Promise<void>;
    /** Add a step verb (other systems: `rite.theatre` …). */
    defineStep(verb: string, handler: StepHandler): void;
    /** Add a committed outcome handler for `{ do: 'call', id }` (authority). */
    registerCommitter(id: string, fn: Committer): void;
    /** Skip the running scene (outcomes still commit). */
    skip(): void;
    /** Has the LOCAL player seen (committed) this scene? */
    seen(id: string): boolean;
    /** Registered scene by id (incl. src/content/cutscenes). */
    get(id: string): SceneDef | undefined;
    /** Id of the scene playing locally, or null. */
    readonly current: string | null;
    /** Re-check triggers now (map enter / time tick do this automatically). */
    check(): void;
  }
}
