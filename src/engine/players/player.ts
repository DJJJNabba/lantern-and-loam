/**
 * IPlayer over the 'player' (private) and 'avatar' (public) per-player stores. One instance per player id, local or
 * remote. Mutators are authority-only (the stores throw on guests). Lock state and the aim target are local-only.
 */
import type { IPlayer } from '@/core/player';
import type { Store } from '@/core/net';
import type { BuffSpec } from '@/core/schema/common';
import type { CharacterLook } from '@/core/schema/npc';
import type { Dir, ItemStack, PlayerId, Quality, TilePos } from '@/core/types';
import { DIR_VEC, QUALITY_PRICE_MULT, TILE } from '@/core/types';
import type { Entity } from '@/core/world';
import { Inventory, storeSlots } from '@/kernel/inventory';
import { BACKPACK_SIZE, EXHAUSTED_ENERGY, HOTBAR_SIZE, TIRED_ENERGY, type ActiveBuff, type AvatarState, type PlayerState } from './stores';
import type { PlayersService } from './service';

export class Player implements IPlayer {
  readonly inventory: Inventory;
  private readonly locks = new Map<string, number>();
  /** Aim target (local player: set by the controller; remote: last requested tile). */
  aim: TilePos | null = null;

  constructor(
    private readonly svc: PlayersService,
    readonly id: PlayerId,
    /** Backing stores (compared by the service to detect re-created stores). */
    readonly store: Store<PlayerState>,
    readonly avatarStore: Store<AvatarState>,
  ) {
    this.inventory = new Inventory(storeSlots(store as unknown as Store<object>, ['slots']), BACKPACK_SIZE, svc.game.content?.items, HOTBAR_SIZE);
  }

  private get s(): Readonly<PlayerState> { return this.store.value; }
  private get a(): Readonly<AvatarState> { return this.avatarStore.value; }

  get isLocal(): boolean { return this.id === this.svc.localId(); }
  get name(): string { return this.a.name; }
  get look(): CharacterLook { return this.a.look; }
  get entity(): Entity { return this.svc.entityOf(this.id); }
  get mapId(): string { const e = this.svc.worldEntityOf(this.id); return e ? e.mapId : this.a.map || this.s.pos?.map || ''; }
  get facing(): Dir { return this.entity.facing; }
  get hotbar(): number { return this.s.hotbar; }
  get held(): ItemStack | null { return this.inventory.get(this.s.hotbar); }
  /**
   * QA-COOP-04: the private `player` store of ANOTHER player never reaches a guest, so there the vitals and sleep state
   * come from the public avatar store (synced by the authority).
   */
  private get remoteView(): boolean { return !this.isLocal && !this.svc.isAuthority(); }
  get energy(): number { const v = this.remoteView ? this.a.vit : undefined; return v ? v[0] : this.s.energy; }
  get maxEnergy(): number { const v = this.remoteView ? this.a.vit : undefined; return v ? Math.max(1, v[1]) : Math.max(1, this.s.maxEnergy + this.stat('maxEnergy')); }
  get health(): number { const v = this.remoteView ? this.a.vit : undefined; return v ? v[2] : this.s.health; }
  get maxHealth(): number { const v = this.remoteView ? this.a.vit : undefined; return v ? Math.max(1, v[3]) : Math.max(1, this.s.maxHealth + this.stat('maxHealth')); }
  get asleep(): boolean { return this.remoteView ? !!this.a.asleep : this.s.asleep; }
  get collapsed(): boolean { return this.remoteView ? !!this.a.collapsed : this.s.collapsed; }
  get stats(): Readonly<Record<string, number>> { return this.s.stats; }
  get target(): TilePos {
    if (this.aim) return this.aim;
    const e = this.entity;
    const v = DIR_VEC[e.facing];
    return { tx: Math.floor(e.x / TILE) + v.x, ty: Math.floor((e.y - 1) / TILE) + v.y };
  }
  get locked(): boolean { return this.locks.size > 0 || !!this.a.pose?.lock; }
  /** Body sheet drawn for this player (`char.player.<id>` once their look is baked, else the default farmer). */
  get sprite(): string { return this.svc.looks.spriteOf(this.id); }
  /** Portrait sprite id for UI (`portrait.player.<id>`, else `portrait.player`), or null before any exists. */
  get portrait(): string | null { return this.svc.looks.portraitOf(this.id); }
  /** Current pose override (players.setPose), or null. */
  get pose(): AvatarState['pose'] { return this.a.pose ?? null; }
  /** 0 fine, 1 tired (slower, droopy idle), 2 exhausted (much slower, sweating). */
  get tiredness(): 0 | 1 | 2 {
    if (this.remoteView) return this.a.tired ?? 0;
    return this.s.energy <= EXHAUSTED_ENERGY ? 2 : this.s.energy <= TIRED_ENERGY ? 1 : 0;
  }
  get buffs(): readonly ActiveBuff[] { return this.s.buffs; }

  stat(key: string): number {
    let n = 0;
    for (const b of this.s.buffs) if (b.stat === key) n += b.amount;
    for (const g of Object.values(this.s.gear ?? {})) {
      if (!g) continue;
      const gear = this.svc.game.content?.items?.find(g.id)?.gear;
      if (!gear) continue;
      if (key === 'defense' && gear.defense) n += gear.defense;
      n += gear.stats?.[key] ?? 0;
    }
    // Skill levels/perks (Combat +maxHealth, Warden's Guard defense) when the skills system exists.
    try {
      const sys = this.svc.game.systems;
      if (sys?.has('skills')) {
        const b = (sys.get('skills') as { statBonus?(p: unknown, k: string): number }).statBonus?.(this, key);
        if (typeof b === 'number' && Number.isFinite(b)) n += b;
      }
    } catch { /* skills not ready */ }
    return n;
  }

  // ------------------------------------------------------------------ authority mutators
  give(id: string, qty = 1, opts: { quality?: Quality; meta?: ItemStack['meta']; silent?: boolean; source?: string } = {}): number {
    qty = Math.floor(qty);
    if (qty <= 0) return 0;
    const stack: ItemStack = { id, qty };
    if (opts.quality) stack.quality = opts.quality;
    if (opts.meta) stack.meta = opts.meta;
    const left = this.inventory.add(stack);
    if (left > 0) {
      const e = this.entity;
      this.svc.spawnDrop(this.mapId, e.x, e.y - 2, { ...stack, qty: left }, { from: null, scatter: true });
    }
    this.svc.game.events.emit('item:gain', { player: this.id, stack, ...(opts.source ? { source: opts.source } : {}) });
    return left;
  }

  take(sel: string, qty = 1): boolean {
    qty = Math.floor(qty);
    if (qty <= 0) return true;
    if (this.inventory.count(sel) < qty) return false;
    return this.inventory.remove(sel, qty) === qty;
  }

  consumeHeld(qty = 1): void {
    const h = this.held;
    if (!h || qty <= 0) return;
    this.inventory.set(this.s.hotbar, h.qty - qty > 0 ? { ...h, qty: h.qty - qty } : null);
  }

  useEnergy(amount: number): void {
    if (!amount) return;
    const next = Math.max(0, Math.min(this.maxEnergy, this.s.energy - amount));
    if (next === this.s.energy) return;
    this.store.patch(['energy'], round1(next));
    if (next <= 0 && amount > 0) this.svc.collapse(this, 'exhausted');
  }

  restore(energy: number, health = 0): void {
    const e = Math.min(this.maxEnergy, Math.max(0, this.s.energy + energy));
    const h = Math.min(this.maxHealth, Math.max(0, this.s.health + health));
    if (e === this.s.energy && h === this.s.health) return;
    this.store.update((d) => { d.energy = round1(e); d.health = round1(h); });
  }

  damage(amount: number, source?: string): void {
    if (amount <= 0 || this.s.asleep) return;
    const dmg = Math.max(1, Math.round(amount - this.stat('defense')));
    const next = Math.max(0, this.s.health - dmg);
    this.store.patch(['health'], next);
    if (next <= 0) this.svc.collapse(this, source ? `hurt:${source}` : 'hurt');
    else if (!this.a.pose || this.a.pose.anim === 'hurt') this.svc.setPose(this, { anim: 'hurt', ms: 420 });
  }

  addBuff(buff: BuffSpec, source: string): void {
    this.store.update((d) => {
      const i = d.buffs.findIndex((b) => b.source === source && b.stat === buff.stat);
      const b: ActiveBuff = { stat: buff.stat, amount: buff.amount, minutes: buff.minutes, source, left: buff.minutes };
      if (i >= 0) d.buffs[i] = b; else d.buffs.push(b);
    });
  }

  count(statId: string, add = 0): number {
    const v = (this.s.stats[statId] ?? 0) + add;
    if (add) this.store.patch(['stats', statId], v);
    return v;
  }

  notify(text: string, opts: { icon?: string; kind?: 'info' | 'good' | 'bad' | 'item' } = {}): void {
    this.svc.notify(this.id, text, opts);
  }

  lock(reason: string): void { this.locks.set(reason, (this.locks.get(reason) ?? 0) + 1); }
  unlock(reason: string): void {
    const n = (this.locks.get(reason) ?? 0) - 1;
    if (n > 0) this.locks.set(reason, n); else this.locks.delete(reason);
  }
  /** Drop every lock with this reason regardless of count. */
  clearLock(reason: string): void { this.locks.delete(reason); }
  lockReasons(): string[] { return [...this.locks.keys()]; }

  // ------------------------------------------------------------------ helpers (authority)
  /** Select a hotbar slot (authority). Keeps the public avatar's held item in sync. */
  setHotbar(slot: number): void {
    const s = Math.max(0, Math.min(HOTBAR_SIZE - 1, Math.floor(slot)));
    if (s !== this.s.hotbar) this.store.patch(['hotbar'], s);
    this.syncHeld();
  }
  syncHeld(): void {
    const id = this.inventory.get(this.s.hotbar)?.id ?? null;
    if (this.a.held !== id) this.avatarStore.patch(['held'], id);
  }
}

/** Energy/health restored by eating `qty` of an edible stack. */
export function foodValue(edible: { energy: number; health?: number }, quality: number | undefined): { energy: number; health: number } {
  const m = QUALITY_PRICE_MULT[Math.max(0, Math.min(3, quality ?? 0))];
  return { energy: Math.round(edible.energy * m), health: Math.round((edible.health ?? 0) * m) };
}

const round1 = (v: number): number => Math.round(v * 10) / 10;
