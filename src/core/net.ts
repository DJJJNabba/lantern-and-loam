/**
 * State + networking contract. OWNED BY THE ORCHESTRATOR.
 *
 * The game is host-authoritative. `solo` and `host` are the AUTHORITY; a `guest` renders replicated state and sends
 * requests. The same code runs in all three modes - gameplay systems never talk to sockets, they use three tools:
 *
 *  1. STORES  - all persistent/shared state lives in `game.state` stores (JSON). Mutate only on the authority.
 *               Stores are automatically saved AND replicated. Never keep gameplay state in module-level variables.
 *  2. ACTIONS - anything a player DOES that changes state is an action: defined once with `net.action(id, handler)`,
 *               invoked from input/UI code on any client, executed on the authority with `ctx.player` = the caller.
 *  3. SIGNALS - transient cosmetic broadcasts from the authority to clients (emotes, "day summary" popups).
 *               World-positioned fx/sfx requested through `game.fx` / `game.audio` on the authority are mirrored
 *               automatically to clients on that map, so most systems never need signals.
 */
import type { PlayerId, Unsub } from './types';
import type { Game } from './game';
import type { IPlayer } from './player';

export type NetMode = 'solo' | 'host' | 'guest';

/** Path into a store's JSON tree. */
export type StorePath = (string | number)[];

/** A replicated, persisted JSON document. */
export interface Store<T extends object> {
  readonly id: string;
  /** Current value. Treat as deeply readonly (frozen in dev builds). */
  readonly value: Readonly<T>;
  /**
   * (authority) Mutate through a recording draft: plain assignments, deletes and array methods on `draft` are captured
   * as patches, applied, replicated and notified.
   *   store.update(d => { d.counts[itemId] = (d.counts[itemId] ?? 0) + 1; });
   */
  update(mutator: (draft: T) => void): void;
  /** (authority) Set one value at a path (undefined deletes). Cheapest option for hot paths. */
  patch(path: StorePath, value: unknown): void;
  /** (authority) Replace the whole document. */
  reset(value: T): void;
  /** Called after every change on every client. `paths` lists the changed paths. */
  onChange(fn: (value: Readonly<T>, paths: StorePath[]) => void): Unsub;
}

/** One store per player, keyed by player id (inventory, energy, friendships, per-player quest state ...). */
export interface PlayerStore<T extends object> {
  readonly id: string;
  /** Store of a specific player (authority: any player; guest: only itself unless the store is public). */
  of(player: PlayerId | IPlayer): Store<T>;
  /** The local player's store. */
  readonly local: Store<T>;
  /** Fired when any visible player's store changes. */
  onChange(fn: (player: PlayerId, value: Readonly<T>, paths: StorePath[]) => void): Unsub;
}

export interface StoreOpts<T> {
  /** Bump when the shape changes; `migrate` upgrades old saves. */
  version?: number;
  migrate?(old: unknown, fromVersion: number): T;
  /** false = not written to save files (session-only replicated state). Default true. */
  persist?: boolean;
}

export interface IStateHub {
  /** Declare (or fetch) a shared store. Call during system init. `initial` builds the new-game value. */
  shared<T extends object>(id: string, initial: () => T, opts?: StoreOpts<T>): Store<T>;
  /**
   * Declare (or fetch) a per-player store. `public: true` replicates every player's copy to everyone (appearance,
   * held item); default replicates only to the owning player.
   */
  perPlayer<T extends object>(id: string, initial: () => T, opts?: StoreOpts<T> & { public?: boolean }): PlayerStore<T>;
}

export interface ActionCtx {
  game: Game;
  /** The player who invoked the action. */
  player: IPlayer;
}

/** Thrown (rejecting the caller's promise) to refuse an action with a player-facing reason. */
export class ActionError extends Error {
  constructor(message: string, public readonly code = 'refused') { super(message); }
}

export interface INet {
  readonly mode: NetMode;
  /** true in solo and host. */
  readonly isAuthority: boolean;
  readonly localId: PlayerId;
  /** Connected remote peers (empty in solo). */
  readonly peers: readonly { id: PlayerId; name: string; ping: number }[];

  /**
   * Define an authoritative action and get a function that invokes it from any client.
   * Args and result must be JSON. In solo/host it runs immediately (still async); on guests it round-trips to the host.
   *   const buy = game.net.action('shop.buy', (ctx, a: { shop: string; item: string; qty: number }) => { ...; return { ok: true }; });
   *   await buy({ shop: 'general', item: 'turnip_seeds', qty: 5 });
   */
  action<A, R>(id: string, handler: (ctx: ActionCtx, args: A) => R | Promise<R>): (args: A) => Promise<R>;
  /** Invoke an action by id (when the definer's function is not in scope). */
  call<R = unknown>(id: string, args: unknown): Promise<R>;

  /**
   * Define a transient authority -> clients message. Returns the sender (authority only). Delivered locally too.
   * `to`: everyone (default), players on a map, or one player.
   */
  signal<P>(id: string, onReceive: (payload: P) => void): (payload: P, to?: { map?: string; player?: PlayerId; except?: PlayerId }) => void;

  // --- session control (used by the title/multiplayer menus)
  host(opts?: { room?: string; name?: string }): Promise<{ room: string; url: string }>;
  join(room: string, opts?: { name?: string; url?: string }): Promise<void>;
  leave(): void;
  onStatus(fn: (s: { mode: NetMode; connected: boolean; room?: string; error?: string }) => void): Unsub;
}
