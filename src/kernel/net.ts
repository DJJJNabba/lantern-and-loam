/**
 * INet implementation. Out of the box this is SOLO play: actions run locally (async) with ctx.player = local player,
 * signals are delivered locally. Host/guest modes are added by a pluggable `NetTransport` (src/net) WITHOUT changing
 * any system code - see "Transport seam" in src/kernel/README.md.
 */
import { ActionError, type ActionCtx, type INet, type NetMode } from '@/core/net';
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { PlayerId, Unsub } from '@/core/types';
import { clone } from './state/json';

export interface SignalTarget { map?: string; player?: PlayerId; except?: PlayerId }
export interface NetStatus { mode: NetMode; connected: boolean; room?: string; error?: string }
export interface PeerInfo { id: PlayerId; name: string; ping: number }

/**
 * What the multiplayer agent implements and installs with `net.setTransport(t)`.
 * The transport drives mode changes through the NetControl it receives (setMode/setPeers/status/deliverSignal/
 * invokeAsPlayer) and the state hub seam (onPatch/applyRemote/snapshot/hydrate).
 */
export interface NetTransport {
  readonly id: string;
  /** Called once by setTransport. */
  attach?(net: NetControl): void;
  /** Start hosting the current session. Resolve when the room is open. */
  host(opts: { room?: string; name?: string }): Promise<{ room: string; url: string }>;
  /** Join a room as a guest. Resolve when the host snapshot has been applied and the session started. */
  join(room: string, opts: { name?: string; url?: string }): Promise<void>;
  leave(): void;
  /** Guest: forward an action invocation to the host. Reject with ActionError for refusals. */
  request(id: string, args: unknown): Promise<unknown>;
  /** Authority: send a signal to remote clients (the local delivery is already done by the kernel). */
  broadcast(id: string, payload: unknown, to?: SignalTarget): void;
}

/** The control surface a transport uses. */
export interface NetControl {
  readonly mode: NetMode;
  readonly localId: PlayerId;
  setMode(mode: NetMode, localId?: PlayerId): void;
  setPeers(peers: PeerInfo[]): void;
  emitStatus(s: NetStatus): void;
  /** Host: run an action requested by a remote player. Resolves with the JSON result; rejects like the handler. */
  invokeAsPlayer(id: string, args: unknown, player: PlayerId): Promise<unknown>;
  /** Guest: a signal arrived from the host. */
  deliverSignal(id: string, payload: unknown): void;
  hasAction(id: string): boolean;
  actionIds(): string[];
  signalIds(): string[];
}

type Handler = (ctx: ActionCtx, args: unknown) => unknown;

export class Net implements INet, NetControl {
  private _mode: NetMode = 'solo';
  private _localId: PlayerId;
  private _peers: PeerInfo[] = [];
  private transport: NetTransport | null = null;
  private readonly actions = new Map<string, Handler>();
  private readonly signals = new Map<string, Set<(p: unknown) => void>>();
  private readonly statusFns = new Set<(s: NetStatus) => void>();
  private readonly modeFns = new Set<(mode: NetMode, localId: PlayerId) => void>();

  constructor(
    private readonly getGame: () => Game,
    /** Resolve a player by id for ctx.player (installed by the kernel). */
    private readonly resolvePlayer: (id: PlayerId) => IPlayer | undefined,
    /** Map the local player is on (for signal targeting); null if unknown. */
    private readonly localMap: () => string | null = () => null,
    private readonly onError: (where: string, err: unknown) => void = (w, e) => console.error(`[net] ${w}`, e),
    localId: PlayerId = 'host',
  ) { this._localId = localId; }

  get mode(): NetMode { return this._mode; }
  get isAuthority(): boolean { return this._mode !== 'guest'; }
  get localId(): PlayerId { return this._localId; }
  get peers(): readonly PeerInfo[] { return this._peers; }

  // ------------------------------------------------------------------ actions
  action<A, R>(id: string, handler: (ctx: ActionCtx, args: A) => R | Promise<R>): (args: A) => Promise<R> {
    if (this.actions.has(id)) console.warn(`[net] action "${id}" defined twice - replacing`);
    this.actions.set(id, handler as Handler);
    return (args: A) => this.call<R>(id, args);
  }

  call<R = unknown>(id: string, args: unknown): Promise<R> {
    if (this._mode === 'guest') {
      if (!this.transport) return Promise.reject(new Error('[net] guest mode without a transport'));
      return this.transport.request(id, toJson(args)) as Promise<R>;
    }
    return this.invokeAsPlayer(id, args, this._localId) as Promise<R>;
  }

  async invokeAsPlayer(id: string, args: unknown, playerId: PlayerId): Promise<unknown> {
    const h = this.actions.get(id);
    if (!h) throw new Error(`[net] unknown action "${id}"`);
    const player = this.resolvePlayer(playerId);
    if (!player) throw new ActionError(`Unknown player "${playerId}"`, 'no_player');
    const a = toJson(args);
    await Promise.resolve(); // always asynchronous, like a network round-trip
    try {
      const r = await h({ game: this.getGame(), player }, a);
      return toJson(r);
    } catch (err) {
      if (!(err instanceof ActionError)) this.onError(`action:${id}`, err);
      throw err;
    }
  }

  hasAction(id: string): boolean { return this.actions.has(id); }
  actionIds(): string[] { return [...this.actions.keys()]; }

  // ------------------------------------------------------------------ signals
  signal<P>(id: string, onReceive: (payload: P) => void): (payload: P, to?: SignalTarget) => void {
    let set = this.signals.get(id);
    if (!set) { set = new Set(); this.signals.set(id, set); }
    set.add(onReceive as (p: unknown) => void);
    return (payload: P, to?: SignalTarget) => {
      if (!this.isAuthority) throw new Error(`[net] signal "${id}" can only be sent by the authority`);
      const p = toJson(payload);
      if (this.targetsLocal(to)) this.deliverSignal(id, p);
      if (this._mode === 'host' && this.transport) {
        try { this.transport.broadcast(id, p, to); } catch (e) { this.onError(`signal:${id}`, e); }
      }
    };
  }

  deliverSignal(id: string, payload: unknown): void {
    for (const fn of [...(this.signals.get(id) ?? [])]) {
      try { fn(payload); } catch (e) { this.onError(`signal:${id}`, e); }
    }
  }
  signalIds(): string[] { return [...this.signals.keys()]; }

  private targetsLocal(to?: SignalTarget): boolean {
    if (!to) return true;
    if (to.except !== undefined && to.except === this._localId) return false;
    if (to.player !== undefined && to.player !== this._localId) return false;
    if (to.map !== undefined) { const m = this.localMap(); if (m !== null && m !== to.map) return false; }
    return true;
  }

  // ------------------------------------------------------------------ session / transport
  setTransport(t: NetTransport | null): void {
    this.transport = t;
    t?.attach?.(this);
  }
  getTransport(): NetTransport | null { return this.transport; }

  setMode(mode: NetMode, localId?: PlayerId): void {
    this._mode = mode;
    if (localId !== undefined) this._localId = localId;
    if (mode === 'solo') this._peers = [];
    for (const fn of [...this.modeFns]) { try { fn(mode, this._localId); } catch (e) { this.onError('onModeChange', e); } }
  }
  onModeChange(fn: (mode: NetMode, localId: PlayerId) => void): Unsub { this.modeFns.add(fn); return () => this.modeFns.delete(fn); }
  setPeers(peers: PeerInfo[]): void { this._peers = peers.slice(); }
  emitStatus(s: NetStatus): void { for (const fn of [...this.statusFns]) { try { fn(s); } catch (e) { this.onError('onStatus', e); } } }
  onStatus(fn: (s: NetStatus) => void): Unsub { this.statusFns.add(fn); return () => this.statusFns.delete(fn); }

  host(opts: { room?: string; name?: string } = {}): Promise<{ room: string; url: string }> {
    if (!this.transport) return Promise.reject(new Error('Multiplayer is not available in this build (no transport installed)'));
    return this.transport.host(opts);
  }
  join(room: string, opts: { name?: string; url?: string } = {}): Promise<void> {
    if (!this.transport) return Promise.reject(new Error('Multiplayer is not available in this build (no transport installed)'));
    return this.transport.join(room, opts);
  }
  leave(): void {
    try { this.transport?.leave(); } catch (e) { this.onError('leave', e); }
    if (this._mode !== 'solo') { this.setMode('solo', 'host'); this.emitStatus({ mode: 'solo', connected: false }); }
  }
}

function toJson<T>(v: T): T {
  if (v === undefined || v === null || typeof v !== 'object') return v;
  return clone(v);
}
