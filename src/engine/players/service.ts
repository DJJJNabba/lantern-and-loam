/**
 * The player service (`game.players`): IPlayers over per-player stores, avatar entities, drops, inventories registry,
 * sleep / collapse / morning, notifications and travel signals. Authority logic lives here; local control lives in
 * controller.ts; action handlers in actions.ts.
 */
import type { Game } from '@/core/game';
import type { PlayerStore } from '@/core/net';
import type { IInventory, IPlayers } from '@/core/player';
import type { Dir, ItemStack, Json, PlayerId } from '@/core/types';
import { TILE } from '@/core/types';
import type { Entity, IMap } from '@/core/world';
import { Inventory, type ItemLookup, type Slots } from '@/kernel/inventory';
import { playerSheet } from './anim';
import { LookSync } from './looks';
import { Player } from './player';
import { PromptRegistry } from './prompts';
import {
  EXHAUSTED_ENERGY, initialAvatar, initialPlayer, STARTER_KIT, START_MONEY, TIRED_ENERGY, type AvatarState, type Place, type PlayerState, type PoseState,
} from './stores';

/** What `players.setPose` accepts: a pose name or a pose object (seq is assigned for you). */
export type PoseInput = string | Omit<PoseState, 'seq'>;

/** Reference to an inventory in `player.moveItem`: the player's own backpack, an object uid on the player's map, or a typed ref. */
export type InvRef = 'self' | number | { kind: string; [k: string]: Json };
export type InventoryResolver = (ref: InvRef, player: Player, game: Game) => IInventory | null;

export interface NotifyPayload { player: PlayerId; text: string; icon?: string; kind?: 'info' | 'good' | 'bad' | 'item' }
export interface TravelPayload { player: PlayerId; place: Place; transition: 'fade' | 'none' | 'door' }
export interface DropOpts { from?: PlayerId | null; vx?: number; vy?: number; scatter?: boolean }

/** Px from the acting player's body to the target tile (closest point) accepted by use/interact. */
export const REACH_PX = 26;
/** Tiles within which inventories of objects (chests) can be used. */
export const INVENTORY_REACH_TILES = 3;

/** `players.onCollapse` handler: return true when you handled the pass-out (the farm collapse is skipped). */
export type CollapseHook = (player: Player, reason: string) => boolean | void;

/** Local hooks the controller installs (bed prompt, collapse fade). */
export interface LocalHooks {
  onBed?(uid: number, mapId: string): void;
  onCollapse?(reason: string): void;
}

interface HubLike { players?(): PlayerId[]; localId?(): PlayerId }

export class PlayersService implements IPlayers {
  readonly playerStore: PlayerStore<PlayerState>;
  readonly avatarStore: PlayerStore<AvatarState>;
  /** Last notifications per player (tests / debugging); bounded. */
  readonly notifications: NotifyPayload[] = [];
  /** True once a session started (state ready). */
  ready = false;
  hooks: LocalHooks = {};
  /** Avatar look baking (every client). */
  readonly looks: LookSync;
  /** Interaction prompt sources + the local player's current prompt (see prompts.ts). */
  readonly prompts: PromptRegistry;

  private readonly cache = new Map<PlayerId, Player>();
  private readonly entIds = new Map<PlayerId, number>();
  private readonly placeholders = new Map<PlayerId, Entity>();
  private readonly resolvers = new Map<string, InventoryResolver>();
  private readonly sendNotify: (p: NotifyPayload, to?: { player?: PlayerId }) => void;
  private readonly sendTravelSig: (p: TravelPayload, to?: { player?: PlayerId }) => void;
  private readonly sendBed: (p: { player: PlayerId; uid: number; map: string }, to?: { player?: PlayerId }) => void;
  private readonly sendCollapse: (p: { player: PlayerId; reason: string }, to?: { player?: PlayerId }) => void;
  private lastMinutes = -1;
  private syncAcc = 0;
  private readonly lastMap = new Map<PlayerId, string>();
  /** (authority) Pose auto-clear deadlines in simulated seconds. */
  private readonly poseEnd = new Map<PlayerId, { seq: number; at: number }>();
  private simTime = 0;
  private readonly collapseHooks: CollapseHook[] = [];
  private readonly sendPose: (a: { pose: PoseInput | null }) => Promise<void>;

  constructor(readonly game: Game) {
    this.playerStore = game.state.perPlayer<PlayerState>('player', initialPlayer, { version: 1 });
    this.avatarStore = game.state.perPlayer<AvatarState>('avatar', initialAvatar, { version: 1, public: true });

    this.sendNotify = game.net.signal<NotifyPayload>('player.notify', (p) => this.receiveNotify(p));
    this.sendTravelSig = game.net.signal<TravelPayload>('player.travel', (p) => {
      if (p.player !== this.localId()) return;
      const w = this.game.world;
      if (!w) return;
      void w.travel(p.place.map, { spot: p.place.spot, tx: p.place.tx, ty: p.place.ty, facing: p.place.facing }, { transition: p.transition })
        .catch((e) => this.log('travel failed', e));
    });
    this.sendBed = game.net.signal<{ player: PlayerId; uid: number; map: string }>('player.bed', (p) => {
      if (p.player === this.localId()) this.hooks.onBed?.(p.uid, p.map);
    });
    this.sendCollapse = game.net.signal<{ player: PlayerId; reason: string }>('player.collapse', (p) => {
      if (p.player === this.localId()) this.hooks.onCollapse?.(p.reason);
    });

    // Public avatar changes -> 'player:map' (every client).
    this.avatarStore.onChange((pid, v) => {
      const prev = this.lastMap.get(pid) ?? null;
      if (v.map && v.map !== prev) {
        this.lastMap.set(pid, v.map);
        this.game.events.emit('player:map', { player: pid, mapId: v.map, from: prev });
      }
    });
    // Keep the public held item in sync with the backpack (authority).
    this.playerStore.onChange((pid, _v, paths) => {
      if (!this.isAuthority() || !paths.some((p) => p.length === 0 || p[0] === 'slots' || p[0] === 'hotbar')) return;
      try { this.get(pid)?.syncHeld(); } catch (e) { this.log('syncHeld failed', e); }
    });

    game.events.onAuthority('time:tick', (e) => this.tickBuffs(e.minutes));
    game.events.onAuthority('day:collapse', () => this.onLateCollapse(), 10);
    game.events.onAuthority('day:start', () => this.onMorning(), 50);
    game.events.on('state:player', (e) => {
      if (!e.joined) this.forget(e.player);
      if (!this.isAuthority() || !this.ready) return;
      try { if (e.joined) this.ensureEntity(e.player); else this.removeEntity(e.player); } catch (err) { this.log('state:player', err); }
    });
    // A joining guest's chosen name (from the hello) until their profile arrives.
    game.events.onAuthority('player:join', (e) => {
      try {
        if (!e.name || !this.known(e.player)) return;
        const av = this.avatarStore.of(e.player);
        if (!av.value.name || av.value.name === initialAvatar().name) av.patch(['name'], e.name.slice(0, 24));
      } catch (err) { this.log('join name', err); }
    });
    // A new session (after quit-to-title) starts from scratch: nothing of the old one may leak in.
    game.events.on('session:end', () => this.endSession());

    this.looks = new LookSync(this);
    this.prompts = new PromptRegistry(this);
    // Guests (and the authority, uniformly) set their OWN pose through an action; systems on the authority call setPose.
    this.sendPose = game.net.action<{ pose: PoseInput | null }, void>('player.pose', (ctx, a) => {
      const p = this.get(ctx.player.id);
      if (p) this.applyPose(p, a?.pose ?? null);
    });
  }

  /** Drop every local cache of a player that left (their stores are kept by the hub for the save / a rejoin). */
  private forget(pid: PlayerId): void {
    if (pid === this.localId()) return;
    this.cache.delete(pid); this.entIds.delete(pid); this.placeholders.delete(pid); this.lastMap.delete(pid); this.poseEnd.delete(pid);
  }

  private endSession(): void {
    this.ready = false;
    this.cache.clear(); this.entIds.clear(); this.placeholders.clear(); this.lastMap.clear(); this.poseEnd.clear();
    this.lastMinutes = -1; this.syncAcc = 0;
    this.notifications.length = 0;
  }

  /** True if the state hub knows this player (asking `get` for an unknown id would create stores for it). */
  known(pid: PlayerId): boolean {
    const h = this.game.state as unknown as { hasPlayer?(id: PlayerId): boolean };
    try { return h.hasPlayer ? h.hasPlayer(pid) : true; } catch { return true; }
  }

  // ------------------------------------------------------------------ poses
  /**
   * Set (or clear with null) a player's body pose: sit facing, sleep, cheer, an emote, a custom anim with an optional
   * movement lock. Replicated through the public `avatar` store, so every client draws it. Call on the authority
   * for any player; on a guest only for the local player (sent as the `player.pose` action).
   *   players.setPose(p, { anim: 'sit', dir: 'down', lock: true });  players.setPose(p, null);
   *   players.setPose(p, { anim: 'cheer', ms: 1200 });               players.setPose(p, 'hold');
   */
  setPose(player: Player | PlayerId, pose: PoseInput | null): void {
    const pid = typeof player === 'string' ? player : player.id;
    if (this.isAuthority()) { const p = this.get(pid); if (p) this.applyPose(p, pose); return; }
    if (pid !== this.localId()) { this.log('setPose: guests can only pose themselves'); return; }
    void this.sendPose({ pose }).catch((e) => this.log('pose refused', e));
  }

  /** The pose a player currently shows (null = normal animation). */
  poseOf(player: Player | PlayerId): PoseState | null {
    const pid = typeof player === 'string' ? player : player.id;
    if (!this.known(pid)) return null;
    try { return this.avatarStore.of(pid).value.pose ?? null; } catch { return null; }
  }

  private applyPose(p: Player, pose: PoseInput | null): void {
    const prev = p.avatarStore.value.pose;
    if (pose === null || pose === undefined) {
      this.poseEnd.delete(p.id);
      if (prev) p.avatarStore.patch(['pose'], null);
      return;
    }
    const src = typeof pose === 'string' ? { anim: pose } : pose;
    if (!src || typeof src.anim !== 'string' || !src.anim) return;
    const next: PoseState = { ...clean(src), anim: src.anim.slice(0, 40), seq: ((prev?.seq ?? p.avatarStore.value.act?.seq ?? 0) + 1) % 1e6 };
    p.avatarStore.patch(['pose'], next as unknown as Json);
    if (typeof next.ms === 'number' && next.ms > 0) this.poseEnd.set(p.id, { seq: next.seq, at: this.simTime + next.ms / 1000 });
    else this.poseEnd.delete(p.id);
  }

  /** Whether a player has a named gear / held-item effect ('glow', 'magnet', 'sure_foot' ...). Combat owns combat effects. */
  hasEffect(player: Player | PlayerId, id: string): boolean { return this.effectValue(player, id) !== null; }

  /** The strongest value of a named effect on a player's gear or held item: `item.effect.value`, else 0; null = none. */
  effectValue(player: Player | PlayerId, id: string): number | null {
    const pid = typeof player === 'string' ? player : player.id;
    if (!this.known(pid)) return null;
    const items = this.game.content?.items;
    if (!items) return null;
    let best: number | null = null;
    const consider = (itemId: string | undefined | null, worn: boolean): void => {
      if (!itemId) return;
      const def = items.find(itemId);
      if (!def) return;
      const hit = (worn && def.gear?.effect === id) || def.effect?.id === id;
      if (!hit) return;
      const v = def.effect?.id === id ? def.effect.value ?? 0 : 0;
      best = Math.max(best ?? 0, v);
    };
    try {
      const st = this.playerStore.of(pid).value;
      for (const g of Object.values(st.gear ?? {})) consider(g?.id, true);
    } catch { /* no store */ }
    try {
      const held = this.avatarStore.of(pid).value.held;
      consider(held, false);
      // the hand lantern lights 5 tiles (docs/design/depths.md §7) even without an effect entry
      if (id === 'glow' && held === 'hand_lantern') best = Math.max(best ?? 0, 80);
    } catch { /* no avatar */ }
    return best;
  }

  // ------------------------------------------------------------------ basics
  log(...a: unknown[]): void { try { this.game.debug?.log('players', ...a); } catch { /* no debug */ } }
  isAuthority(): boolean { return this.game.net?.isAuthority ?? true; }
  localId(): PlayerId { return this.game.net?.localId ?? 'host'; }
  private hub(): HubLike { return this.game.state as unknown as HubLike; }

  /** Connected player ids (local first). */
  playerIds(): PlayerId[] {
    const ids = new Set<PlayerId>([this.localId()]);
    try { for (const id of this.hub().players?.() ?? []) ids.add(id); } catch { /* fake hub */ }
    return [...ids];
  }

  // ------------------------------------------------------------------ IPlayers
  get local(): Player { return this.get(this.localId())!; }
  get(id: PlayerId): Player | undefined {
    // Never invent players: an id the state hub does not know (a guest's bad args, a typo, 'undefined') would create
    // phantom per-player stores that block the summary gate and end up in saves.
    if (typeof id !== 'string' || !id || (id !== this.localId() && !this.known(id))) return undefined;
    const store = this.playerStore.of(id);
    const avatar = this.avatarStore.of(id);
    let p = this.cache.get(id);
    if (!p || p.store !== store || p.avatarStore !== avatar) {
      p = new Player(this, id, store, avatar);
      this.cache.set(id, p);
    }
    return p;
  }
  all(): Player[] { return this.playerIds().map((id) => this.get(id)!); }
  onMap(mapId: string): Player[] { return this.all().filter((p) => p.mapId === mapId); }

  // ------------------------------------------------------------------ entities
  /** The player's avatar entity in the world, if spawned. */
  worldEntityOf(pid: PlayerId): Entity | undefined {
    const w = this.game.world;
    if (!w) return undefined;
    const cached = this.entIds.get(pid);
    if (cached !== undefined) {
      const e = w.entity(cached);
      if (e && e.kind === 'player' && e.data.owner === pid) return e;
      this.entIds.delete(pid);
    }
    for (const m of safeLoaded(w)) {
      for (const e of m.entities) {
        if (e.kind === 'player' && e.data.owner === pid) { this.entIds.set(pid, e.id); return e; }
      }
    }
    return undefined;
  }

  /** World entity, or a detached placeholder (before spawn / without a world). */
  entityOf(pid: PlayerId): Entity {
    const e = this.worldEntityOf(pid);
    if (e) return e;
    let ph = this.placeholders.get(pid);
    if (!ph) {
      ph = { id: -1, kind: 'player', mapId: '', x: 0, y: 0, vx: 0, vy: 0, facing: 'down', w: 10, h: 6, solid: false,
        sprite: 'char.player', anim: 'idle', animTime: 0, data: { owner: pid }, local: {}, persistent: false };
      this.placeholders.set(pid, ph);
    }
    try {
      const pos = this.playerStore.of(pid).value.pos;
      const map = this.avatarStore.of(pid).value.map || pos?.map || '';
      if (ph.mapId !== map) ph.mapId = map;
      if (pos && ph.x === 0 && ph.y === 0) { ph.x = pos.x; ph.y = pos.y; ph.facing = pos.facing; }
    } catch { /* stores not ready */ }
    return ph;
  }

  /** (authority) Spawn the avatar entity of a player if it does not exist yet. */
  ensureEntity(pid: PlayerId): Entity | undefined {
    const w = this.game.world;
    if (!w || !this.isAuthority()) return undefined;
    const have = this.worldEntityOf(pid);
    if (have) return have;
    const st = this.playerStore.of(pid).value;
    let at: { map: string; x: number; y: number; facing: Dir } | null = null;
    if (st.pos && w.hasMap(st.pos.map)) at = st.pos;
    else if (st.home) at = this.resolvePlace(st.home);
    if (!at) at = this.resolvePlace(this.spawnPoint());
    if (pid !== this.localId()) at = { ...at, ...this.freeSpotNear(at.map, at.x, at.y, pid) };
    if (pid !== this.localId()) { try { const p = this.get(pid); if (p) this.giveKit(p); } catch (err) { this.log('kit failed', err); } }
    const e = w.spawn({
      kind: 'player', mapId: at.map, x: at.x, y: at.y, facing: at.facing, sprite: playerSheet(this.game.sprites),
      anim: 'idle', w: 10, h: 6, solid: false, data: { owner: pid }, persistent: false,
    });
    this.entIds.set(pid, e.id);
    const av = this.avatarStore.of(pid);
    if (av.value.map !== at.map) av.patch(['map'], at.map);
    const peerName = this.game.net?.peers?.find((x) => x.id === pid)?.name;
    if (peerName && av.value.name !== peerName) av.patch(['name'], peerName);
    return e;
  }

  /** Feet point near (x, y) on a walkable tile not already taken by another avatar (co-op spawns never stack). */
  freeSpotNear(mapId: string, x: number, y: number, self?: PlayerId): { x: number; y: number } {
    const w = this.game.world;
    let m: IMap;
    try { m = w.map(mapId); } catch { return { x, y }; }
    const tx0 = Math.floor(x / TILE), ty0 = Math.floor((y - 1) / TILE);
    const taken = (tx: number, ty: number): boolean => m.entities.some((e) => e.kind === 'player' && e.data.owner !== self
      && Math.floor(e.x / TILE) === tx && Math.floor((e.y - 1) / TILE) === ty);
    if (!taken(tx0, ty0)) return { x, y };
    const ring = [[1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [1, -1], [-1, -1]];
    for (const [dx, dy] of ring) {
      const tx = tx0 + dx, ty = ty0 + dy;
      if (!m.inBounds(tx, ty) || !m.isFree(tx, ty) || taken(tx, ty)) continue;
      if (m.warps.some((wp) => tx >= wp.area.x && tx < wp.area.x + wp.area.w && ty >= wp.area.y && ty < wp.area.y + wp.area.h)) continue;
      return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE - 2 };
    }
    return { x, y };
  }

  removeEntity(pid: PlayerId): void {
    const e = this.worldEntityOf(pid);
    if (e && this.isAuthority()) this.game.world.despawn(e);
    this.entIds.delete(pid);
  }

  /** Where a new player starts: debug params, else farm 'start', else dev maps. */
  spawnPoint(): Place {
    const w = this.game.world;
    const p = this.game.debug?.params ?? {};
    if (w && p.map && w.hasMap(p.map)) {
      return { map: p.map, ...(p.spot ? { spot: p.spot } : {}), ...(p.tx !== undefined ? { tx: Number(p.tx) || 0, ty: Number(p.ty ?? 0) || 0 } : {}) };
    }
    if (w?.hasMap('farm')) return { map: 'farm', spot: 'start' };
    for (const id of ['dev.view', 'dev.sample']) if (w?.hasMap(id)) return { map: id };
    let cur = '';
    try { cur = w?.current?.id ?? ''; } catch { cur = ''; }
    return { map: cur };
  }

  /** Resolve a place to feet coordinates (instantiates the map). Unknown spot -> 'default' -> first spot -> centre. */
  resolvePlace(place: Place): { map: string; x: number; y: number; facing: Dir } {
    const w = this.game.world;
    const m = w.map(place.map);
    let tx = place.tx, ty = place.ty, facing = place.facing;
    if (tx === undefined || ty === undefined) {
      const s = (place.spot ? m.spot(place.spot) : undefined) ?? (place.spot ? m.spot('default') : undefined) ?? m.spots[0] ?? m.spot('default');
      tx = s?.tx ?? Math.floor(m.width / 2);
      ty = s?.ty ?? Math.floor(m.height / 2);
      facing ??= s?.facing;
    }
    return { map: m.id, x: tx * TILE + TILE / 2, y: ty * TILE + TILE - 2, facing: facing ?? 'down' };
  }

  // ------------------------------------------------------------------ drops
  /** (authority) Spawn an item on the ground with a little hop. Returns the entity (or null without a world). */
  spawnDrop(mapId: string, x: number, y: number, stack: ItemStack, opts: DropOpts = {}): Entity | null {
    const w = this.game.world;
    if (!w || !this.isAuthority() || !stack || stack.qty <= 0 || !mapId) return null;
    let vx = opts.vx ?? 0, vy = opts.vy ?? 0;
    if (opts.scatter) {
      const a = this.game.rng.range(0, Math.PI * 2);
      const s = this.game.rng.range(10, 28);
      vx += Math.cos(a) * s; vy += Math.sin(a) * s * 0.6;
    }
    const def = this.game.content?.items?.find(stack.id);
    const data: Record<string, Json> = { item: stack.id, qty: stack.qty, vx, vy };
    if (stack.quality) data.quality = stack.quality;
    if (stack.meta) data.meta = stack.meta as Json;
    if (opts.from) data.from = opts.from;
    try {
      // Persistent (Y-01): items lying on the ground are saved with their map and come back on Continue.
      return w.spawn({ kind: 'drop', mapId, x, y, sprite: def?.sprite ?? `item.${stack.id}`, anim: 'idle', w: 6, h: 4, solid: false, data, persistent: true });
    } catch (e) { this.log('spawnDrop failed', e); return null; }
  }

  // ------------------------------------------------------------------ inventories
  /** Register how an inventory ref is resolved: `kind` = object behaviour id / object type (number refs) or ref.kind. */
  registerInventory(kind: string, resolver: InventoryResolver): void { this.resolvers.set(kind, resolver); }

  /** Resolve an inventory ref for a player (null if unknown / out of reach). */
  resolveInventory(ref: InvRef | undefined | null, player: Player): IInventory | null {
    if (ref === undefined || ref === null || ref === 'self') return player.inventory;
    try {
      if (typeof ref === 'number') {
        const w = this.game.world;
        if (!w) return null;
        const m = w.map(player.mapId);
        const obj = m.object(ref);
        if (!obj) return null;
        const e = player.entity;
        const ptx = Math.floor(e.x / TILE), pty = Math.floor((e.y - 1) / TILE);
        const def = w.objectDef(obj.type);
        const [sw, sh] = def.size ?? [1, 1];
        const dx = Math.max(obj.tx - ptx, 0, ptx - (obj.tx + sw - 1));
        const dy = Math.max(obj.ty - pty, 0, pty - (obj.ty + sh - 1));
        if (Math.max(dx, dy) > INVENTORY_REACH_TILES) return null;
        const r = (def.behavior && this.resolvers.get(def.behavior)) || this.resolvers.get(obj.type);
        if (r) return r(ref, player, this.game);
        return objectInventory(m, obj.uid, def.props?.slots, this.game.content?.items);
      }
      if (typeof ref === 'object' && typeof ref.kind === 'string') return this.resolvers.get(ref.kind)?.(ref, player, this.game) ?? null;
    } catch (e) { this.log('resolveInventory failed', e); }
    return null;
  }

  // ------------------------------------------------------------------ notifications + signals
  notify(pid: PlayerId, text: string, opts: { icon?: string; kind?: 'info' | 'good' | 'bad' | 'item' } = {}): void {
    const p: NotifyPayload = { player: pid, text, ...(opts.icon ? { icon: opts.icon } : {}), ...(opts.kind ? { kind: opts.kind } : {}) };
    this.notifications.push(p);
    if (this.notifications.length > 50) this.notifications.shift();
    if (this.isAuthority()) { this.sendNotify(p, { player: pid }); return; }
    if (pid === this.localId()) this.receiveNotify(p);
  }
  private receiveNotify(p: NotifyPayload): void {
    if (p.player !== this.localId()) return;
    try { (this.game as Partial<Game>).ui?.toast(p.text, { icon: p.icon, kind: p.kind }); } catch { /* no ui */ }
  }

  /** (authority) Move a player (their own client performs the travel). */
  sendTravel(pid: PlayerId, place: Place, transition: 'fade' | 'none' | 'door' = 'fade'): void {
    this.sendTravelSig({ player: pid, place, transition }, { player: pid });
  }
  /** (authority) Ask a player's client to confirm sleeping in a bed. */
  askBed(pid: PlayerId, uid: number, map: string): void { this.sendBed({ player: pid, uid, map }, { player: pid }); }

  // ------------------------------------------------------------------ sleep / collapse / morning (authority)
  /** Mark a player asleep (in bed). Ends the day when every connected player sleeps. */
  sleep(p: Player, home?: Place | null, bed?: { x: number; y: number } | null): void {
    p.store.update((d) => { d.asleep = true; if (home) d.home = home; });
    p.avatarStore.patch(['asleep'], true);
    this.applyPose(p, { anim: 'sleep', lock: true, hideHeld: true, ...(bed ? { x: Math.round(bed.x), y: Math.round(bed.y) } : {}) });
    this.checkAllAsleep();
  }
  wake(p: Player): void {
    if (!p.asleep || p.collapsed) return;
    p.store.patch(['asleep'], false);
    p.avatarStore.patch(['asleep'], false);
    if (p.avatarStore.value.pose?.anim === 'sleep') this.applyPose(p, null);
  }

  /**
   * (authority) Intercept a pass-out before the default farm collapse runs: `fn(player, reason)` returns true when
   * it handled the collapse itself (e.g. Depths defeat → wake at the lodge). Newest hook asks first. Reasons:
   * 'late' (02:00), 'exhausted', 'hurt…'. `late` collapses can be intercepted too — check the reason.
   *   game.players.onCollapse((p, reason) => reason !== 'late' && isDepthsMap(p.mapId) ? (beginDefeat(p), true) : false)
   */
  onCollapse(fn: CollapseHook): () => void {
    this.collapseHooks.unshift(fn);
    return () => { const i = this.collapseHooks.indexOf(fn); if (i >= 0) this.collapseHooks.splice(i, 1); };
  }

  /** Pass out: 02:00, zero energy or zero health. Small chime penalty; wakes at home next morning. */
  collapse(p: Player, reason: string): void {
    if (!this.isAuthority() || p.asleep) return;
    for (const fn of [...this.collapseHooks]) {
      try { if (fn(p, reason) === true) return; } catch (e) { this.log('collapse hook failed', e); }
    }
    const wallet = (this.game as Partial<Game>).wallet;
    let lost = 0;
    if (wallet) {
      lost = Math.min(250, Math.floor(wallet.money * 0.1));
      if (lost > 0 && !wallet.spend(lost, 'collapse')) lost = 0;
    }
    p.store.update((d) => { d.asleep = true; d.collapsed = true; });
    p.avatarStore.patch(['asleep'], true);
    this.syncVitals(p);
    this.applyPose(p, { anim: 'sleep', lock: true, hideHeld: true });
    p.count('collapses', 1);
    const why = reason === 'late' ? 'You stayed up far too late and collapsed.'
      : reason.startsWith('hurt') ? 'Everything goes dark...'
        : 'You are utterly exhausted and pass out.';
    this.notify(p.id, lost > 0 ? `${why} Someone carried you home (-${lost} chimes).` : why, { kind: 'bad' });
    this.sendCollapse({ player: p.id, reason }, { player: p.id });
    this.checkAllAsleep();
  }

  /** (authority) End the day if every connected player is asleep. */
  checkAllAsleep(): boolean {
    if (!this.isAuthority()) return false;
    const all = this.all();
    if (!all.length || !all.every((p) => p.asleep)) return false;
    const clock = this.game.clock as { endingDay?: boolean } & Game['clock'];
    if (clock.endingDay) {
      // QA-COOP-02: the previous night's pipeline is still finishing (autosave + fade-in after the morning started).
      // Look again when it is done: players who went straight back to bed end the new day then.
      if (!this.recheckSleep) {
        this.recheckSleep = true;
        void clock.endDay().catch(() => undefined).then(() => { this.recheckSleep = false; this.checkAllAsleep(); });
      }
      return true;
    }
    void clock.endDay().catch((e) => this.log('endDay failed', e));
    return true;
  }
  private recheckSleep = false;

  private onLateCollapse(): void {
    for (const p of this.all()) {
      if (p.asleep) continue;
      if (this.lateInDepths(p)) continue;
      this.collapse(p, 'late');
    }
  }

  /**
   * QD-08: 02:00 on a Depths floor goes through the Depths defeat (Lodge, toll) instead of the farm collapse. The
   * player counts as passed out for the night (half energy next morning) and wakes wherever the defeat put them.
   * Collapse hooks that accept 'late' still win (they ran first in `collapse` before this existed): ask them first.
   */
  private lateInDepths(p: Player): boolean {
    if (!this.isAuthority() || !p.mapId.startsWith('depths:')) return false;
    for (const fn of [...this.collapseHooks]) {
      try { if (fn(p, 'late') === true) return true; } catch (e) { this.log('collapse hook failed', e); }
    }
    const sys = this.game.systems;
    let api: { defeat?: (pl: Player, reason?: string) => void } | null = null;
    try {
      const reg = sys as unknown as { has(id: string): boolean; get(id: string): unknown } | undefined;
      api = reg?.has('depths') ? (reg.get('depths') as { defeat?: (pl: Player, reason?: string) => void }) : null;
    } catch { api = null; }
    if (!api || typeof api.defeat !== 'function') return false;
    try { api.defeat(p, 'late'); } catch (e) { this.log('depths defeat failed', e); return false; }
    p.store.update((d) => { d.asleep = true; d.collapsed = true; d.wakeInPlace = true; });
    p.avatarStore.patch(['asleep'], true);
    p.count('collapses', 1);
    this.syncVitals(p);
    this.checkAllAsleep();
    return true;
  }

  private onMorning(): void {
    this.lastMinutes = this.game.clock?.minutes ?? 360;
    for (const p of this.all()) {
      const st = p.store.value;
      const max = p.maxEnergy, maxH = p.maxHealth;
      const energy = st.collapsed ? Math.ceil(max / 2) : max;
      const health = st.collapsed ? Math.max(st.health, Math.ceil(maxH / 2)) : maxH;
      const home = st.home ?? this.spawnPoint();
      const stay = st.wakeInPlace === true;
      let pos: PlayerState['pos'] = null;
      try { pos = this.game.world && !stay ? this.resolvePlace(home) : null; } catch { pos = null; }
      p.store.update((d) => {
        d.energy = energy; d.health = health; d.asleep = false; d.collapsed = false;
        if (pos) d.pos = pos;
        if (d.wakeInPlace !== undefined) delete d.wakeInPlace;
      });
      p.avatarStore.patch(['asleep'], false);
      this.syncVitals(p);
      if (p.avatarStore.value.pose) this.applyPose(p, null);
      if (this.game.world && home.map && !stay) this.sendTravel(p.id, home, 'none');
    }
  }

  private tickBuffs(minutes: number): void {
    const delta = this.lastMinutes >= 0 && minutes > this.lastMinutes ? minutes - this.lastMinutes : 10;
    this.lastMinutes = minutes;
    for (const p of this.all()) {
      const buffs = p.store.value.buffs;
      if (!buffs.length) continue;
      const next = buffs.map((b) => ({ ...b, left: b.left - delta })).filter((b) => b.left > 0);
      p.store.patch(['buffs'], next);
    }
  }

  // ------------------------------------------------------------------ lifecycle (called by the player-basics system)
  /** (authority) Brand-new save: starter kit, chimes, name. */
  newGame(): void {
    const p = this.local;
    const session = (this.game.state as unknown as { get?(id: string): { value: { name?: string } } | undefined }).get?.('session');
    const name = session?.value?.name;
    if (name && name !== p.name) p.avatarStore.patch(['name'], name);
    this.giveKit(p);
    const wallet = (this.game as Partial<Game>).wallet as (Game['wallet'] & { set?(n: number, r?: string): void }) | undefined;
    if (wallet && wallet.money !== START_MONEY && wallet.earned === 0) {
      if (wallet.set) wallet.set(START_MONEY, 'start'); else wallet.add(START_MONEY - wallet.money, 'start');
    }
  }

  /**
   * (authority) The starter kit, once per player: the host on a new game, a co-op guest on their first join. Players
   * from older saves (no `kit` flag) who already own anything are only marked.
   */
  giveKit(p: Player): void {
    const st = p.store.value;
    if (st.kit) return;
    const fresh = st.slots.every((s) => !s) && !Object.keys(st.stats ?? {}).length;
    if (fresh) {
      for (const k of STARTER_KIT) p.inventory.add({ id: k.id, qty: k.qty });
      p.store.patch(['hotbar'], 0);
    }
    p.store.patch(['kit'], true);
    p.syncHeld();
  }

  /** State is ready (every client). Authority spawns avatar entities. */
  start(): void {
    this.ready = true;
    this.lastMinutes = this.game.clock?.minutes ?? -1;
    if (!this.isAuthority()) return;
    for (const pid of this.playerIds()) {
      try { this.ensureEntity(pid); this.get(pid)?.syncHeld(); } catch (e) { this.log('start: ensureEntity failed', e); }
    }
  }

  /** (authority) Mirror the vitals other clients' UI needs into the public avatar store (QA-COOP-04). */
  syncVitals(p: Player): void {
    const st = p.store.value;
    const vit: [number, number, number, number] = [Math.round(st.energy), Math.round(p.maxEnergy), Math.round(st.health), Math.round(p.maxHealth)];
    const av = p.avatarStore.value;
    const old = av.vit;
    if (!old || old[0] !== vit[0] || old[1] !== vit[1] || old[2] !== vit[2] || old[3] !== vit[3]) p.avatarStore.patch(['vit'], vit);
    if (!!av.collapsed !== !!st.collapsed) p.avatarStore.patch(['collapsed'], !!st.collapsed);
  }

  /** (authority) Fixed step: keep avatar map + saved position in sync with entities. */
  simulate(dt: number): void {
    if (!this.ready) return;
    this.simTime += dt;
    if (this.poseEnd.size) {
      for (const [pid, pe] of [...this.poseEnd]) {
        if (this.simTime < pe.at) continue;
        this.poseEnd.delete(pid);
        const p = this.known(pid) ? this.get(pid) : undefined;
        if (p && p.avatarStore.value.pose?.seq === pe.seq) this.applyPose(p, null);
      }
    }
    this.syncAcc += dt;
    if (this.syncAcc < 0.5) return;
    this.syncAcc = 0;
    for (const p of this.all()) {
      const e = this.worldEntityOf(p.id);
      if (!e) { if (this.game.world) this.ensureEntity(p.id); continue; }
      if (p.avatarStore.value.map !== e.mapId) p.avatarStore.patch(['map'], e.mapId);
      const band = tiredBand(p.energy);
      if ((p.avatarStore.value.tired ?? 0) !== band) p.avatarStore.patch(['tired'], band);
      this.syncVitals(p);
      const pos = p.store.value.pos;
      const tx = Math.floor(e.x / TILE), ty = Math.floor(e.y / TILE);
      if (!pos || pos.map !== e.mapId || Math.floor(pos.x / TILE) !== tx || Math.floor(pos.y / TILE) !== ty || pos.facing !== e.facing) {
        p.store.patch(['pos'], { map: e.mapId, x: Math.round(e.x), y: Math.round(e.y), facing: e.facing });
      }
    }
  }
}

function safeLoaded(w: Game['world']): IMap[] { try { return w.loaded(); } catch { return []; } }

/** 0 fine, 1 tired, 2 exhausted. */
export function tiredBand(energy: number): 0 | 1 | 2 {
  return energy <= EXHAUSTED_ENERGY ? 2 : energy <= TIRED_ENERGY ? 1 : 0;
}

/** Copy a pose input without undefined members (stores reject undefined in JSON). */
function clean(o: Omit<PoseState, 'seq'>): Omit<PoseState, 'seq'> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined && k !== 'seq') out[k] = v;
  return out as Omit<PoseState, 'seq'>;
}

/** Default inventory over an object's `state.items` (size from props.slots or the array length). */
export function objectInventory(m: IMap, uid: number, slots: Json | undefined, items?: ItemLookup): IInventory | null {
  const obj = m.object(uid);
  if (!obj) return null;
  const cur = obj.state.items;
  const size = typeof slots === 'number' ? slots : Array.isArray(cur) ? cur.length : 0;
  if (size <= 0) return null;
  return new Inventory({
    read: () => (m.object(uid)?.state.items as Slots | undefined) ?? [],
    write: (s) => m.patchObject(uid, { items: s as unknown as Json }),
  }, size, items);
}
