/**
 * IStateHub implementation: shared + per-player JSON stores with recorded patches.
 *
 * Public seam for the multiplayer agent (see src/kernel/README.md):
 *   hub.onPatch(fn)            every AUTHORITATIVE change as a StatePatch (store id, player id, path, value/delete)
 *   hub.applyRemote(patch)     apply a patch received from the host (no authority check, no onPatch echo)
 *   hub.snapshot(forPlayer?)   JSON snapshot (all shared stores + that player's stores + everyone's public stores)
 *   hub.hydrate(snapshot)      replace every store from a snapshot (save load / guest join)
 *   hub.addPlayer(id) / hub.removePlayer(id, forget?)   per-player store instances for joining/leaving players
 */
import type { IStateHub } from '@/core/net';
import type { IPlayer } from '@/core/player';
import type { Json, PlayerId, Unsub } from '@/core/types';
import { applyOps, produce } from './draft';
import { clone, deepEqual, deepFreeze, setIn } from './json';
import type { PlayerStore, StatePatch, StateSnapshot, StateSnapshotEntry, Store, StoreOpts, StorePath } from './types';

export interface HubOptions {
  isAuthority?: () => boolean;
  localId?: () => PlayerId;
  /** Deep-freeze store values (dev builds). Default true. */
  freeze?: boolean;
  onError?: (where: string, err: unknown) => void;
  /** Non-fatal store misuse (e.g. a Map stored in a draft). Default console.warn. */
  onWarn?: (message: string) => void;
  /** Check every update's patches against its result (cheap, structural). Default true. */
  verify?: boolean;
}

/** Player ids are non-empty strings; 'undefined'/'null' are always a caller's bug (String(undefined)). */
export const validPlayerId = (id: unknown): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64 && id !== 'undefined' && id !== 'null';

interface StoreDef<T extends object> { id: string; initial: () => T; opts: StoreOpts<T> & { public?: boolean }; perPlayer: boolean }

type ChangeFn<T> = (value: Readonly<T>, paths: StorePath[]) => void;

class StoreImpl<T extends object> implements Store<T> {
  private v: T;
  private readonly listeners = new Set<ChangeFn<T>>();
  constructor(private readonly hub: StateHub, readonly def: StoreDef<T>, readonly player: PlayerId | undefined, value: T) {
    this.v = hub.prepare(value);
  }
  get id(): string { return this.def.id; }
  get value(): Readonly<T> { return this.v; }

  update(mutator: (draft: T) => void): void {
    this.hub.assertAuthority(this);
    const before = this.v;
    const { value, ops } = produce(before, mutator, { warn: this.hub.warnFn });
    if (ops.length === 0) return;
    // Safety net: the patches must rebuild exactly the new value on every replica. If they ever do not (a recorder
    // bug), report it and replace the whole document so guests and saves stay identical to the authority.
    if (this.hub.verify && !deepEqual(applyOps(before, ops), value)) {
      this.hub.error(`store:${this.id}.update`, new Error('[state] recorded patches diverge from the update result; sent a full replacement'));
      ops.length = 0;
      ops.push({ path: [], value: clone(value) });
    }
    this.v = this.hub.prepare(value, false);
    for (const op of ops) this.hub.emitPatch({ store: this.id, player: this.player, path: op.path, value: op.value as Json, delete: op.delete || undefined });
    this.notify(ops.map((o) => o.path));
  }

  patch(path: StorePath, value: unknown): void {
    this.hub.assertAuthority(this);
    const del = value === undefined;
    const v = del ? undefined : clone(value);
    this.v = this.hub.prepare(setIn(this.v, path, v, del) as T, false);
    this.hub.emitPatch({ store: this.id, player: this.player, path, value: v as Json, delete: del || undefined });
    this.notify([path]);
  }

  reset(value: T): void {
    this.hub.assertAuthority(this);
    this.v = this.hub.prepare(value);
    this.hub.emitPatch({ store: this.id, player: this.player, path: [], value: this.v as unknown as Json });
    this.notify([[]]);
  }

  onChange(fn: ChangeFn<T>): Unsub { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  /** @internal */
  get listenerCount(): number { return this.listeners.size; }

  /** @internal apply without authority checks (remote patches, hydrate). */
  applyRaw(path: StorePath, value: unknown, del: boolean): void {
    this.v = this.hub.prepare((path.length === 0 ? clone(value) : setIn(this.v, path, clone(value), del)) as T, false);
    this.notify([path]);
  }
  /** @internal */
  replace(value: T): void { this.v = this.hub.prepare(value); this.notify([[]]); }

  notify(paths: StorePath[]): void {
    for (const fn of [...this.listeners]) {
      try { fn(this.v, paths); } catch (e) { this.hub.error(`store:${this.id}.onChange`, e); }
    }
    this.hub.notifyPlayerStore(this, paths);
  }
}

class PlayerStoreImpl<T extends object> implements PlayerStore<T> {
  readonly listeners = new Set<(player: PlayerId, value: Readonly<T>, paths: StorePath[]) => void>();
  constructor(private readonly hub: StateHub, readonly def: StoreDef<T>) {}
  get id(): string { return this.def.id; }
  of(player: PlayerId | IPlayer): Store<T> { return this.hub.playerStore<T>(this.def.id, typeof player === 'string' ? player : player.id); }
  get local(): Store<T> { return this.of(this.hub.localId()); }
  onChange(fn: (player: PlayerId, value: Readonly<T>, paths: StorePath[]) => void): Unsub { this.listeners.add(fn); return () => this.listeners.delete(fn); }
}

export class StateHub implements IStateHub {
  readonly isAuthority: () => boolean;
  readonly localId: () => PlayerId;
  private readonly freeze: boolean;
  /** @internal */ readonly verify: boolean;
  /** @internal */ readonly warnFn: (message: string) => void;
  private readonly onError: (where: string, err: unknown) => void;
  private readonly defs = new Map<string, StoreDef<object>>();
  private readonly sharedStores = new Map<string, StoreImpl<object>>();
  private readonly playerDefs = new Map<string, PlayerStoreImpl<object>>();
  /** player id -> store id -> store */
  private readonly playerStores = new Map<PlayerId, Map<string, StoreImpl<object>>>();
  /** Values for stores nobody declared (yet): kept so saves survive a missing/failed system. */
  private readonly orphanShared = new Map<string, StateSnapshotEntry>();
  private readonly orphanPlayer = new Map<PlayerId, Map<string, StateSnapshotEntry>>();
  private readonly patchFns = new Set<(p: StatePatch) => void>();
  private readonly playerFns = new Set<(player: PlayerId, joined: boolean) => void>();

  constructor(o: HubOptions = {}) {
    this.isAuthority = o.isAuthority ?? (() => true);
    this.localId = o.localId ?? (() => 'host');
    this.freeze = o.freeze ?? true;
    this.verify = o.verify ?? true;
    this.warnFn = o.onWarn ?? ((m) => console.warn(m));
    this.onError = o.onError ?? ((w, e) => console.error(`[state] ${w}`, e));
  }

  // ------------------------------------------------------------------ IStateHub
  shared<T extends object>(id: string, initial: () => T, opts: StoreOpts<T> = {}): Store<T> {
    const existing = this.sharedStores.get(id);
    if (existing) return existing as unknown as Store<T>;
    if (this.playerDefs.has(id)) throw new Error(`[state] store id "${id}" is already a per-player store`);
    const def: StoreDef<T> = { id, initial, opts, perPlayer: false };
    this.defs.set(id, def as unknown as StoreDef<object>);
    const orphan = this.orphanShared.get(id);
    this.orphanShared.delete(id);
    const s = new StoreImpl<T>(this, def, undefined, orphan ? this.migrate(def, orphan) : initial());
    this.sharedStores.set(id, s as unknown as StoreImpl<object>);
    return s;
  }

  perPlayer<T extends object>(id: string, initial: () => T, opts: StoreOpts<T> & { public?: boolean } = {}): PlayerStore<T> {
    const existing = this.playerDefs.get(id);
    if (existing) return existing as unknown as PlayerStore<T>;
    if (this.sharedStores.has(id)) throw new Error(`[state] store id "${id}" is already a shared store`);
    const def: StoreDef<T> = { id, initial, opts, perPlayer: true };
    this.defs.set(id, def as unknown as StoreDef<object>);
    const ps = new PlayerStoreImpl<T>(this, def);
    this.playerDefs.set(id, ps as unknown as PlayerStoreImpl<object>);
    for (const pid of this.playerStores.keys()) this.playerStore(id, pid);
    return ps;
  }

  // ------------------------------------------------------------------ players
  /** Known player ids (with per-player stores). */
  players(): PlayerId[] { return [...this.playerStores.keys()]; }
  hasPlayer(id: PlayerId): boolean { return this.playerStores.has(id); }

  /** Create per-player store instances for a player (from saved/offline data when present, else `initial()`). */
  addPlayer(pid: PlayerId): void {
    if (this.playerStores.has(pid)) return;
    if (!validPlayerId(pid)) throw new Error(`[state] invalid player id ${JSON.stringify(pid)} (refusing to create per-player stores)`);
    this.playerStores.set(pid, new Map());
    for (const id of this.playerDefs.keys()) this.playerStore(id, pid);
    for (const fn of [...this.playerFns]) { try { fn(pid, true); } catch (e) { this.error('onPlayer', e); } }
  }

  /**
   * A player left. By default their data is KEPT (moved to offline data: it is still saved and restored when they
   * rejoin). `forget = true` drops it entirely (guests dropping replicas of other players).
   */
  removePlayer(pid: PlayerId, forget = false): void {
    const stores = this.playerStores.get(pid);
    if (!stores) return;
    this.playerStores.delete(pid);
    if (!forget) {
      const off = new Map<string, StateSnapshotEntry>();
      for (const [id, s] of stores) off.set(id, { v: s.def.opts.version ?? 1, value: s.value as unknown as Json });
      for (const [id, e] of this.orphanPlayer.get(pid) ?? []) if (!off.has(id)) off.set(id, e);
      this.orphanPlayer.set(pid, off);
    } else this.orphanPlayer.delete(pid);
    for (const fn of [...this.playerFns]) { try { fn(pid, false); } catch (e) { this.error('onPlayer', e); } }
  }

  onPlayer(fn: (player: PlayerId, joined: boolean) => void): Unsub { this.playerFns.add(fn); return () => this.playerFns.delete(fn); }

  /** Store of one player (created lazily). */
  playerStore<T extends object>(id: string, pid: PlayerId): Store<T> {
    const def = this.playerDefs.get(id);
    if (!def) throw new Error(`[state] unknown per-player store "${id}"`);
    let stores = this.playerStores.get(pid);
    if (!stores) { this.addPlayer(pid); stores = this.playerStores.get(pid)!; }
    let s = stores.get(id);
    if (!s) {
      const orphans = this.orphanPlayer.get(pid);
      const orphan = orphans?.get(id);
      orphans?.delete(id);
      if (orphans && orphans.size === 0) this.orphanPlayer.delete(pid);
      s = new StoreImpl<object>(this, def.def, pid, orphan ? this.migrate(def.def, orphan) : def.def.initial());
      stores.set(id, s);
    }
    return s as unknown as Store<T>;
  }

  // ------------------------------------------------------------------ multiplayer / save seam
  onPatch(fn: (p: StatePatch) => void): Unsub { this.patchFns.add(fn); return () => this.patchFns.delete(fn); }

  /** Apply a replicated patch (guest side). Unknown stores are kept as orphans. */
  applyRemote(p: StatePatch): void {
    const store = p.player !== undefined
      ? (this.playerDefs.has(p.store) ? (this.playerStore(p.store, p.player) as unknown as StoreImpl<object>) : undefined)
      : this.sharedStores.get(p.store);
    if (store) { store.applyRaw(p.path, p.value, !!p.delete); return; }
    const bag = p.player !== undefined ? this.orphanBag(p.player) : this.orphanShared;
    const cur = bag.get(p.store) ?? { v: 1, value: {} };
    bag.set(p.store, { v: cur.v, value: (p.path.length === 0 ? clone(p.value) : setIn(cur.value, p.path, clone(p.value), !!p.delete)) as Json });
  }

  /**
   * Snapshot of state as JSON. `forPlayer`: what that guest may see (all shared stores, its own per-player stores and
   * everyone's `public` per-player stores). `persistOnly`: only stores with persist !== false (save files).
   */
  snapshot(forPlayer?: PlayerId, opts: { persistOnly?: boolean } = {}): StateSnapshot {
    const keep = (def: StoreDef<object> | undefined) => !opts.persistOnly || def?.opts.persist !== false;
    const snap: StateSnapshot = { format: 1, shared: {}, players: {} };
    for (const [id, s] of this.sharedStores) if (keep(s.def)) snap.shared[id] = { v: s.def.opts.version ?? 1, value: clone(s.value) as Json };
    if (forPlayer === undefined) for (const [id, e] of this.orphanShared) snap.shared[id] = clone(e);
    const pids = new Set([...this.playerStores.keys(), ...(forPlayer === undefined ? this.orphanPlayer.keys() : [])]);
    for (const pid of pids) {
      const out: Record<string, StateSnapshotEntry> = {};
      for (const [id, s] of this.playerStores.get(pid) ?? []) {
        if (!keep(s.def)) continue;
        if (forPlayer !== undefined && pid !== forPlayer && !s.def.opts.public) continue;
        out[id] = { v: s.def.opts.version ?? 1, value: clone(s.value) as Json };
      }
      if (forPlayer === undefined) for (const [id, e] of this.orphanPlayer.get(pid) ?? []) if (!(id in out)) out[id] = clone(e);
      if (Object.keys(out).length) snap.players[pid] = out;
    }
    return snap;
  }

  /** Replace all state from a snapshot. Declared stores missing from it get `initial()`. */
  hydrate(snap: StateSnapshot): void {
    this.orphanShared.clear();
    this.orphanPlayer.clear();
    for (const [id, e] of Object.entries(snap.shared ?? {})) if (!this.sharedStores.has(id)) this.orphanShared.set(id, clone(e));
    for (const [id, s] of this.sharedStores) {
      const e = snap.shared?.[id];
      s.replace(e ? this.migrate(s.def, e) : s.def.initial());
    }
    const incoming = snap.players ?? {};
    for (const pid of [...this.playerStores.keys()]) {
      if (pid in incoming) continue;
      if (pid === this.localId()) for (const s of this.playerStores.get(pid)!.values()) s.replace(s.def.initial());
      else this.removePlayer(pid, true);
    }
    for (const [pid, stores] of Object.entries(incoming)) {
      const fresh = !this.playerStores.has(pid);
      if (fresh) {
        // Pre-seed as orphans so addPlayer() adopts them.
        this.orphanPlayer.set(pid, new Map(Object.entries(stores).map(([k, v]) => [k, clone(v)])));
        this.addPlayer(pid);
        continue;
      }
      const bag = this.playerStores.get(pid)!;
      for (const [id, e] of Object.entries(stores)) {
        const s = bag.get(id);
        if (s) s.replace(this.migrate(s.def, e));
        else this.orphanBag(pid).set(id, clone(e));
      }
      for (const [id, s] of bag) if (!(id in stores)) s.replace(s.def.initial());
    }
    if (!this.playerStores.has(this.localId())) this.addPlayer(this.localId());
  }

  /** New game: every store back to `initial()`, all players dropped except the local one. */
  resetAll(): void {
    this.orphanShared.clear();
    this.orphanPlayer.clear();
    for (const s of this.sharedStores.values()) s.replace(s.def.initial());
    for (const pid of [...this.playerStores.keys()]) if (pid !== this.localId()) this.removePlayer(pid, true);
    const local = this.playerStores.get(this.localId());
    if (local) for (const s of local.values()) s.replace(s.def.initial());
    else this.addPlayer(this.localId());
  }

  /**
   * May every client see this store? Shared stores: true. Per-player stores: their `public` option. Unknown /
   * not-yet-declared ids: false (route like a private per-player store until declared).
   */
  isPublic(storeId: string): boolean {
    if (this.sharedStores.has(storeId)) return true;
    const ps = this.playerDefs.get(storeId);
    return !!ps?.def.opts.public;
  }
  /** Is this id a declared per-player store? */
  isPerPlayer(storeId: string): boolean { return this.playerDefs.has(storeId); }

  /** Listener counts (leak checks): patch + player hooks, and every store's onChange listeners. */
  listenerCount(): number {
    let n = this.patchFns.size + this.playerFns.size;
    for (const s of this.sharedStores.values()) n += s.listenerCount;
    for (const ps of this.playerDefs.values()) n += ps.listeners.size;
    for (const m of this.playerStores.values()) for (const s of m.values()) n += s.listenerCount;
    return n;
  }

  /** Ids of declared stores (diagnostics). */
  storeIds(): { shared: string[]; perPlayer: string[] } { return { shared: [...this.sharedStores.keys()], perPlayer: [...this.playerDefs.keys()] }; }
  /** Shared store by id, if declared. */
  get(id: string): Store<object> | undefined { return this.sharedStores.get(id); }

  // ------------------------------------------------------------------ internals used by stores
  /** @internal */
  prepare<T>(value: T, cloneIt = true): T {
    const v = cloneIt ? clone(value) : value;
    return this.freeze ? deepFreeze(v) : v;
  }
  /** @internal */
  assertAuthority(s: { id: string }): void {
    if (!this.isAuthority()) throw new Error(`[state] store "${s.id}" can only be changed on the authority (use an action)`);
  }
  /** @internal */
  emitPatch(p: StatePatch): void {
    if (p.player === undefined) delete p.player;
    if (!p.delete) delete p.delete;
    for (const fn of [...this.patchFns]) { try { fn(p); } catch (e) { this.error('onPatch', e); } }
  }
  /** @internal */
  notifyPlayerStore(s: { id: string; player: PlayerId | undefined; value: unknown }, paths: StorePath[]): void {
    if (s.player === undefined) return;
    const ps = this.playerDefs.get(s.id);
    if (!ps) return;
    for (const fn of [...ps.listeners]) { try { fn(s.player, s.value as object, paths); } catch (e) { this.error(`store:${s.id}.onChange`, e); } }
  }
  /** @internal */
  error(where: string, err: unknown): void { this.onError(where, err); }

  private orphanBag(pid: PlayerId): Map<string, StateSnapshotEntry> {
    let b = this.orphanPlayer.get(pid);
    if (!b) { b = new Map(); this.orphanPlayer.set(pid, b); }
    return b;
  }

  private migrate<T extends object>(def: StoreDef<T>, e: StateSnapshotEntry): T {
    const want = def.opts.version ?? 1;
    if ((e.v ?? 1) === want) return e.value as unknown as T;
    if (def.opts.migrate) {
      try { return def.opts.migrate(clone(e.value), e.v ?? 1); }
      catch (err) { this.error(`store:${def.id}.migrate`, err); return def.initial(); }
    }
    return e.value as unknown as T;
  }
}
