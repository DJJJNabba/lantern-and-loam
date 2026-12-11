/**
 * A minimal, fully functional IPlayer backed by the per-player store 'kernel.player' (session-only).
 * Used (1) by createTestGame() as game.player/game.players, and (2) at runtime to resolve `ctx.player` for actions
 * while no players provider is installed. The real player service (src/engine/players) replaces it entirely.
 */
import type { Game } from '@/core/game';
import type { IPlayer, IPlayers } from '@/core/player';
import type { BuffSpec } from '@/core/schema/common';
import type { CharacterLook } from '@/core/schema/npc';
import type { Dir, ItemStack, PlayerId, Quality, TilePos } from '@/core/types';
import type { Entity } from '@/core/world';
import { Inventory, storeSlots } from './inventory';
import type { StateHub } from './state/hub';
import type { PlayerStore, Store } from './state/types';

export interface FallbackPlayerState {
  name: string;
  mapId: string;
  facing: Dir;
  hotbar: number;
  slots: (ItemStack | null)[];
  energy: number; maxEnergy: number; health: number; maxHealth: number;
  buffs: (BuffSpec & { source: string; left: number })[];
  stats: Record<string, number>;
  target: TilePos;
}

export const FALLBACK_PLAYER_STORE = 'kernel.player';

/** Declares (or fetches) the store. `persist` only matters for the first call (tests declare it persistent). */
export function fallbackPlayerStore(hub: StateHub, persist = false): PlayerStore<FallbackPlayerState> {
  return hub.perPlayer<FallbackPlayerState>(FALLBACK_PLAYER_STORE, () => ({
    name: 'Farmer', mapId: 'farm', facing: 'down', hotbar: 0, slots: new Array(36).fill(null),
    energy: 270, maxEnergy: 270, health: 100, maxHealth: 100, buffs: [], stats: {}, target: { tx: 0, ty: 0 },
  }), { persist, public: true });
}

export class FallbackPlayer implements IPlayer {
  readonly inventory: Inventory;
  readonly entity: Entity;
  /** Toasts sent to this player (tests can assert on them). */
  readonly notifications: { text: string; kind?: string }[] = [];
  /** Items that did not fit in give() (no world to drop them in). */
  readonly dropped: ItemStack[] = [];
  private readonly locks = new Set<string>();
  readonly look: CharacterLook = {};

  constructor(private readonly game: () => Game, readonly id: PlayerId, private readonly isLocalFn: () => boolean, private readonly store: Store<FallbackPlayerState>) {
    this.inventory = new Inventory(storeSlots(store as unknown as Store<object>, ['slots']), 36, game().content?.items, 12);
    this.entity = { id: -1, kind: 'player', mapId: store.value.mapId, x: 0, y: 0, vx: 0, vy: 0, facing: 'down', w: 10, h: 6, solid: false,
      sprite: 'char.player', anim: 'idle', animTime: 0, data: {}, local: {}, persistent: false };
  }

  private get s(): Readonly<FallbackPlayerState> { return this.store.value; }
  /** @internal the backing store instance */
  get backing(): Store<FallbackPlayerState> { return this.store; }
  get isLocal(): boolean { return this.isLocalFn(); }
  get name(): string { return this.s.name; }
  get mapId(): string { return this.s.mapId; }
  get facing(): Dir { return this.s.facing; }
  get hotbar(): number { return this.s.hotbar; }
  get held(): ItemStack | null { return this.inventory.get(this.s.hotbar); }
  get energy(): number { return this.s.energy; }
  get maxEnergy(): number { return this.s.maxEnergy + this.stat('maxEnergy'); }
  get health(): number { return this.s.health; }
  get maxHealth(): number { return this.s.maxHealth; }
  get target(): TilePos { return this.s.target; }
  get locked(): boolean { return this.locks.size > 0; }
  get buffs(): readonly (BuffSpec & { source: string; left: number })[] { return this.s.buffs; }

  stat(key: string): number { let n = 0; for (const b of this.s.buffs) if (b.stat === key) n += b.amount; return n; }

  give(id: string, qty = 1, opts: { quality?: Quality; meta?: ItemStack['meta']; silent?: boolean; source?: string } = {}): number {
    const stack: ItemStack = { id, qty };
    if (opts.quality) stack.quality = opts.quality;
    if (opts.meta) stack.meta = opts.meta;
    const left = this.inventory.add(stack);
    if (left > 0) this.dropped.push({ ...stack, qty: left });
    this.game().events.emit('item:gain', { player: this.id, stack, source: opts.source });
    return left;
  }
  take(sel: string, qty = 1): boolean {
    if (this.inventory.count(sel) < qty) return false;
    this.inventory.remove(sel, qty);
    return true;
  }
  consumeHeld(qty = 1): void {
    const h = this.held;
    if (!h) return;
    this.inventory.set(this.s.hotbar, h.qty - qty > 0 ? { ...h, qty: h.qty - qty } : null);
  }
  useEnergy(amount: number): void { this.store.patch(['energy'], Math.max(0, this.s.energy - amount)); }
  restore(energy: number, health = 0): void {
    this.store.update((d) => { d.energy = Math.min(this.maxEnergy, d.energy + energy); d.health = Math.min(d.maxHealth, d.health + health); });
  }
  damage(amount: number): void { this.store.patch(['health'], Math.max(0, this.s.health - amount)); }
  addBuff(buff: BuffSpec, source: string): void {
    this.store.update((d) => {
      const i = d.buffs.findIndex((b) => b.source === source && b.stat === buff.stat);
      const b = { ...buff, source, left: buff.minutes };
      if (i >= 0) d.buffs[i] = b; else d.buffs.push(b);
    });
  }
  count(statId: string, add = 0): number {
    const v = (this.s.stats[statId] ?? 0) + add;
    if (add) this.store.patch(['stats', statId], v);
    return v;
  }
  notify(text: string, opts: { icon?: string; kind?: 'info' | 'good' | 'bad' | 'item' } = {}): void {
    this.notifications.push({ text, kind: opts.kind });
    if (this.isLocal) { try { (this.game() as Partial<Game>).ui?.toast(text, opts); } catch { /* no ui */ } }
  }
  lock(reason: string): void { this.locks.add(reason); }
  unlock(reason: string): void { this.locks.delete(reason); }

  // ---- test conveniences (authority)
  setHotbar(slot: number): void { this.store.patch(['hotbar'], slot); }
  setMap(mapId: string): void { this.store.patch(['mapId'], mapId); this.entity.mapId = mapId; }
}

/** IPlayers over FallbackPlayer instances (one per hub player id). */
export class FallbackPlayers implements IPlayers {
  private readonly cache = new Map<PlayerId, FallbackPlayer>();
  constructor(private readonly game: () => Game, private readonly hub: StateHub, private readonly localId: () => PlayerId) {}
  private store(): PlayerStore<FallbackPlayerState> { return fallbackPlayerStore(this.hub); }
  get local(): FallbackPlayer { return this.get(this.localId())!; }
  /** The player with this id, or undefined if the hub does not know it (a removed player is never re-created). */
  get(id: PlayerId): FallbackPlayer | undefined {
    if (!this.hub.hasPlayer(id) && id !== this.localId()) { this.cache.delete(id); return undefined; }
    const store = this.store().of(id);
    let p = this.cache.get(id);
    if (!p || p.backing !== store) { p = new FallbackPlayer(this.game, id, () => id === this.localId(), store); this.cache.set(id, p); }
    return p;
  }
  all(): FallbackPlayer[] {
    const ids = new Set([this.localId(), ...this.hub.players()]);
    return [...ids].map((id) => this.get(id)!);
  }
  onMap(mapId: string): FallbackPlayer[] { return this.all().filter((p) => p.mapId === mapId); }
}
