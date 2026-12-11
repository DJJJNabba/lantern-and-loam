/**
 * The Game context and the plug-in points (providers, systems). OWNED BY THE ORCHESTRATOR.
 *
 * Everything is discovered by file convention - nobody edits a central list:
 *   src/engine/<name>/provider.ts   default-exports defineProvider({...})  -> engine services (renderer, world, ui ...)
 *   src/net/provider.ts             (same)                                  -> multiplayer transport
 *   src/systems/<name>/index.ts     default-exports defineSystem({...})    -> gameplay systems
 *   src/content/<registry>/**.ts    default-exports data definitions       -> content registries
 *   src/art/**\/*.art.ts             default-exports SpriteSource[]         -> sprites baked into the atlas
 * A module that fails to load is reported and skipped; it must never take the whole game down.
 */
import type { ISpriteStore } from './art';
import type { Content } from './content';
import type { IEventBus } from './events';
import type { INet, IStateHub } from './net';
import type { IPlayer, IPlayers, IWallet } from './player';
import type { IRenderer } from './render';
import type { IAudio, IClock, IConditions, IDebug, IFlags, IFx, IInput, IRng, ISave, ISettings } from './services';
import type { IUi } from './ui';
import type { ICamera, IWorld } from './world';

export interface Game {
  // --- kernel (always present)
  readonly events: IEventBus;
  readonly content: Content;
  readonly state: IStateHub;
  readonly net: INet;
  readonly clock: IClock;
  readonly rng: IRng;
  readonly input: IInput;
  readonly save: ISave;
  readonly flags: IFlags;
  readonly conditions: IConditions;
  readonly settings: ISettings;
  readonly debug: IDebug;
  readonly systems: ISystems;
  // --- engine services (installed by providers)
  readonly renderer: IRenderer;
  readonly sprites: ISpriteStore;
  readonly audio: IAudio;
  readonly world: IWorld;
  readonly camera: ICamera;
  readonly ui: IUi;
  readonly fx: IFx;
  // --- players
  readonly players: IPlayers;
  /** The LOCAL player. Never use inside action handlers / authority logic - use ctx.player. */
  readonly player: IPlayer;
  readonly wallet: IWallet;
  /** Seconds of real time since boot, and current frame delta. */
  readonly now: number;
  readonly dt: number;
}

/** Engine services install themselves by assigning onto the game object (cast to Mutable<Game>). */
export type Mutable<T> = { -readonly [K in keyof T]: T[K] };

export interface Provider {
  id: string;
  /** Lower runs first. Conventional slots: render 10, sprites 20, audio 30, world 40, worldview 50, ui 60, fx 70, atmosphere 80, players 90. */
  order: number;
  /** Create the service and assign it onto `game`. */
  create(game: Mutable<Game>): void | Promise<void>;
  /** (authority) Fixed 60 Hz simulation step, before systems.simulate. */
  simulate?(dt: number, game: Game): void;
  /** Optional per-frame hooks, called by the kernel loop in provider order. */
  update?(dt: number, game: Game): void;
  /** Called between renderer.begin and renderer.end (world-space) each frame. */
  draw?(game: Game): void;
  /** Called after world drawing for screen-space UI. */
  drawUi?(game: Game): void;
}
export const defineProvider = (p: Provider): Provider => p;

/**
 * Public API of each system, discoverable through `game.systems.get(id)`. Systems add themselves by declaration merging:
 *
 *   declare module '@/core/game' { interface SystemApis { farming: FarmingApi } }
 */
export interface SystemApis {}

export interface ISystems {
  get<K extends keyof SystemApis>(id: K): SystemApis[K];
  has(id: string): boolean;
  ids(): string[];
}

export interface GameSystem<Api = unknown> {
  id: string;
  /** Systems that must init first. */
  deps?: string[];
  /**
   * Called once at boot (every client, every mode). Declare stores, actions, signals, object behaviours, entity kinds,
   * UI screens, HUD elements and event handlers here. Return the system's public API (or nothing).
   * Do NOT touch store values or the world here - state is not ready yet.
   */
  init(game: Game): Api | void;
  /** (authority) Populate initial state for a brand-new save. */
  newGame?(game: Game): void;
  /** State is ready (new game created, save loaded, or snapshot received from host). */
  start?(game: Game): void;
  /** (authority) Fixed 60 Hz simulation step. All gameplay mutation that is not an action or event handler goes here. */
  simulate?(dt: number, game: Game): void;
  /** (every client) Per-frame local update: input, animation, UI state. No authoritative mutation. */
  update?(dt: number, game: Game): void;
  /** (every client) Submit world-space draw commands between renderer.begin/end. */
  draw?(game: Game): void;
}
export const defineSystem = <Api>(s: GameSystem<Api>): GameSystem<Api> => s;
