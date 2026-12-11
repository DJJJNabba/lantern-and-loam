/**
 * Authority actions of the menu system. Every handler uses `ctx.player`; inventories resolve through the players
 * system (reach-checked) so a guest can only touch chests near their own avatar.
 *
 *   menu.move      {from, to, source?, target?, qty?}  move/merge/swap (favourite locks follow the item)
 *   menu.transfer  {from, slot, to, qty?}               push a stack (or qty) into another inventory (merge, then empty slots)
 *   menu.split     {slot, source?}                      half the stack into the first empty slot
 *   menu.sort      {source?}                            backpack: sorts unlocked slots 12+; containers: full sort
 *   menu.lock      {slot}                               toggle a favourite lock on a backpack slot
 *   menu.quickStack {chest}                             backpack (slots 12+, unlocked) -> stacks the chest already holds
 *   menu.moveAll   {from, to}                           everything unlocked (backpack: slots 12+) into the other inventory
 *   menu.equip     {slot, gear?}  menu.unequip {gear, to?}
 *   menu.eat       {slot}
 *   menu.chest     {uid, open}                          viewer bookkeeping (lid open while anyone looks inside)
 */
import { ActionError, type ActionCtx } from '@/core/net';
import type { Game } from '@/core/game';
import type { IInventory, IPlayer } from '@/core/player';
import type { ItemDef } from '@/core/schema/item';
import type { ItemStack } from '@/core/types';
import { canMerge, stackLimit } from '@/kernel/inventory';
import { foodOf } from './describe';
import {
  BAG, CATEGORY_ORDER, HOTBAR, gearAccess, gearKeysFor, isGearKey, resolveInv, viewerKey,
  type GearKey, type InvRef, type MenuStores,
} from './state';

export interface MoveArgs { from: number; to: number; source?: InvRef; target?: InvRef; qty?: number }
export interface TransferArgs { from: InvRef; slot: number; to: InvRef; qty?: number }

export interface MenuActions {
  move(a: MoveArgs): Promise<void>;
  transfer(a: TransferArgs): Promise<{ moved: number }>;
  split(a: { slot: number; source?: InvRef }): Promise<{ to: number }>;
  sort(a: { source?: InvRef }): Promise<void>;
  lock(a: { slot: number }): Promise<{ locked: boolean }>;
  quickStack(a: { chest: InvRef }): Promise<{ moved: number }>;
  moveAll(a: { from: InvRef; to: InvRef }): Promise<{ moved: number }>;
  equip(a: { slot: number; gear?: GearKey }): Promise<{ gear: GearKey }>;
  unequip(a: { gear: GearKey; to?: number }): Promise<{ to: number }>;
  eat(a: { slot: number }): Promise<{ energy: number; health: number }>;
  chest(a: { uid: number; open: boolean }): Promise<void>;
}

const int = (v: unknown, d = -1): number => (typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : d);
const isSelf = (r: InvRef | undefined): boolean => r === undefined || r === 'self';

export function registerActions(game: Game, stores: MenuStores): MenuActions {
  const find = (id: string): ItemDef | undefined => game.content?.items?.find(id);
  const inv = (ctx: ActionCtx, ref: InvRef | undefined): IInventory => {
    const r = resolveInv(game, ref, ctx.player);
    if (!r) throw new ActionError('That is out of reach.', 'reach');
    return r;
  };
  const slotOk = (i: IInventory, s: number): number => {
    if (s < 0 || s >= i.size) throw new ActionError('Bad slot.', 'bad_args');
    return s;
  };
  const lockStore = (p: IPlayer) => stores.menu.of(p.id);
  const lockedSet = (p: IPlayer): Set<number> => new Set(lockStore(p).value.locked ?? []);
  const writeLocks = (p: IPlayer, set: Set<number>): void => {
    const next = [...set].filter((n) => n >= 0 && n < BAG).sort((a, b) => a - b);
    const cur = lockStore(p).value.locked ?? [];
    if (next.length !== cur.length || next.some((n, i) => n !== cur[i])) lockStore(p).patch(['locked'], next);
  };
  const sfxAt = (p: IPlayer, id: string): void => {
    try { const e = p.entity; game.audio?.sfx(id, { x: e.x, y: e.y, mapId: e.mapId, vary: 0.06 }); } catch { /* audio optional */ }
  };

  const move = game.net.action<MoveArgs, void>('menu.move', (ctx, a) => {
    const src = inv(ctx, a?.source), dst = inv(ctx, a?.target);
    const from = slotOk(src, int(a?.from)), to = slotOk(dst, int(a?.to));
    const st = src.get(from);
    if (!st) return;
    const qty = a.qty === undefined ? undefined : Math.max(1, int(a.qty, 1));
    const whole = qty === undefined || qty >= st.qty;
    const selfSrc = isSelf(a.source), selfDst = isSelf(a.target);
    const locks = lockedSet(ctx.player);
    if (selfSrc && !selfDst && locks.has(from)) throw new ActionError('That slot is locked.', 'locked');
    src.move(from, to, dst === src ? undefined : dst, qty);
    if (selfSrc && selfDst && whole && from !== to) {
      const lf = locks.has(from), lt = locks.has(to);
      if (lf !== lt) { if (lf) { locks.delete(from); locks.add(to); } else { locks.delete(to); locks.add(from); } writeLocks(ctx.player, locks); }
    } else if (selfSrc && !src.get(from) && locks.delete(from)) writeLocks(ctx.player, locks);
  });

  const transfer = game.net.action<TransferArgs, { moved: number }>('menu.transfer', (ctx, a) => {
    const src = inv(ctx, a?.from), dst = inv(ctx, a?.to);
    if (src === dst) throw new ActionError('Same inventory.', 'bad_args');
    const slot = slotOk(src, int(a?.slot));
    const st = src.get(slot);
    if (!st) return { moved: 0 };
    const locks = lockedSet(ctx.player);
    if (isSelf(a.from) && locks.has(slot)) throw new ActionError('That slot is locked.', 'locked');
    const n = Math.max(1, Math.min(st.qty, a.qty === undefined ? st.qty : int(a.qty, st.qty)));
    const left = dst.add({ ...st, qty: n });
    const moved = n - left;
    if (moved <= 0) throw new ActionError('There is no room.', 'full');
    src.set(slot, st.qty - moved > 0 ? { ...st, qty: st.qty - moved } : null);
    return { moved };
  });

  const split = game.net.action<{ slot: number; source?: InvRef }, { to: number }>('menu.split', (ctx, a) => {
    const src = inv(ctx, a?.source);
    const slot = slotOk(src, int(a?.slot));
    const st = src.get(slot);
    if (!st || st.qty < 2) throw new ActionError('Nothing to split.', 'bad_args');
    const start = isSelf(a.source) ? HOTBAR : 0;
    let to = -1;
    for (let i = start; i < src.size && to < 0; i++) if (!src.get(i)) to = i;
    for (let i = 0; i < start && to < 0; i++) if (!src.get(i)) to = i;
    if (to < 0) throw new ActionError('There is no empty slot.', 'full');
    src.move(slot, to, undefined, Math.floor(st.qty / 2));
    return { to };
  });

  const sort = game.net.action<{ source?: InvRef }, void>('menu.sort', (ctx, a) => {
    const src = inv(ctx, a?.source);
    if (!isSelf(a?.source)) { src.sort(); return; }
    const locks = lockedSet(ctx.player);
    const idx: number[] = [];
    for (let i = HOTBAR; i < src.size; i++) if (!locks.has(i)) idx.push(i);
    const stacks = idx.map((i) => src.get(i)).filter((s): s is ItemStack => !!s);
    const sorted = sortStacks(stacks, find);
    idx.forEach((slot, k) => {
      const next = sorted[k] ?? null;
      const cur = src.get(slot);
      if (!sameStack(cur, next)) src.set(slot, next);
    });
  });

  const lock = game.net.action<{ slot: number }, { locked: boolean }>('menu.lock', (ctx, a) => {
    const slot = int(a?.slot);
    if (slot < 0 || slot >= BAG) throw new ActionError('Bad slot.', 'bad_args');
    const locks = lockedSet(ctx.player);
    const on = !locks.has(slot);
    if (on) locks.add(slot); else locks.delete(slot);
    writeLocks(ctx.player, locks);
    return { locked: on };
  });

  const quickStack = game.net.action<{ chest: InvRef }, { moved: number }>('menu.quickStack', (ctx, a) => {
    if (isSelf(a?.chest)) throw new ActionError('Pick a container.', 'bad_args');
    const bag = ctx.player.inventory, chest = inv(ctx, a.chest);
    const locks = lockedSet(ctx.player);
    let moved = 0;
    for (let i = HOTBAR; i < bag.size; i++) {
      const st = bag.get(i);
      if (!st || locks.has(i)) continue;
      if (!chest.slots.some((c) => c && canMerge(c, st))) continue;
      const left = chest.add(st);
      if (left === st.qty) continue;
      moved += st.qty - left;
      bag.set(i, left > 0 ? { ...st, qty: left } : null);
    }
    return { moved };
  });

  const moveAll = game.net.action<{ from: InvRef; to: InvRef }, { moved: number }>('menu.moveAll', (ctx, a) => {
    const src = inv(ctx, a?.from), dst = inv(ctx, a?.to);
    if (src === dst) throw new ActionError('Same inventory.', 'bad_args');
    const self = isSelf(a.from);
    const locks = self ? lockedSet(ctx.player) : new Set<number>();
    let moved = 0;
    for (let i = self ? HOTBAR : 0; i < src.size; i++) {
      const st = src.get(i);
      if (!st || locks.has(i)) continue;
      const left = dst.add(st);
      if (left === st.qty) continue;
      moved += st.qty - left;
      src.set(i, left > 0 ? { ...st, qty: left } : null);
    }
    if (!moved && src.slots.some((s, i) => s && !locks.has(i) && (!self || i >= HOTBAR))) throw new ActionError('There is no room.', 'full');
    return { moved };
  });

  const equip = game.net.action<{ slot: number; gear?: GearKey }, { gear: GearKey }>('menu.equip', (ctx, a) => {
    const p = ctx.player, bag = p.inventory;
    const slot = slotOk(bag, int(a?.slot));
    const st = bag.get(slot);
    if (!st) throw new ActionError('Nothing there.', 'bad_args');
    const def = find(st.id);
    const keys = gearKeysFor(def);
    if (!keys.length) throw new ActionError("You can't wear that.", 'not_gear');
    const g = gearAccess(game, stores, p.id);
    const worn = g.read();
    let key: GearKey;
    if (a.gear !== undefined) {
      if (!isGearKey(a.gear) || !keys.includes(a.gear)) throw new ActionError("That doesn't go there.", 'bad_slot');
      key = a.gear;
    } else key = keys.find((k) => !worn[k]) ?? keys[0];
    const cur = worn[key] ?? null;
    const one: ItemStack = { ...st, qty: 1 };
    if (st.qty > 1) {
      if (cur && bag.room(cur) < 1) throw new ActionError('Your bag is full.', 'full');
      bag.set(slot, { ...st, qty: st.qty - 1 });
      if (cur) bag.add(cur);
    } else bag.set(slot, cur);
    g.write(key, one);
    sfxAt(p, 'ui.equip');
    return { gear: key };
  });

  const unequip = game.net.action<{ gear: GearKey; to?: number }, { to: number }>('menu.unequip', (ctx, a) => {
    if (!isGearKey(a?.gear)) throw new ActionError('Bad slot.', 'bad_args');
    const p = ctx.player, bag = p.inventory;
    const g = gearAccess(game, stores, p.id);
    const cur = g.read()[a.gear];
    if (!cur) return { to: -1 };
    let to = a.to === undefined ? -1 : int(a.to);
    if (to >= 0) {
      slotOk(bag, to);
      const there = bag.get(to);
      if (there) {
        // dropping onto gear of the same kind swaps them
        if (!gearKeysFor(find(there.id)).includes(a.gear) || there.qty !== 1) throw new ActionError('That slot is taken.', 'full');
        bag.set(to, cur);
        g.write(a.gear, there);
        return { to };
      }
      bag.set(to, cur);
    } else {
      for (let i = HOTBAR; i < bag.size && to < 0; i++) if (!bag.get(i)) to = i;
      for (let i = 0; i < HOTBAR && to < 0; i++) if (!bag.get(i)) to = i;
      if (to < 0) throw new ActionError('Your bag is full.', 'full');
      bag.set(to, cur);
    }
    g.write(a.gear, null);
    sfxAt(p, 'item.drop');
    return { to };
  });

  const eat = game.net.action<{ slot: number }, { energy: number; health: number }>('menu.eat', (ctx, a) => {
    const p = ctx.player, bag = p.inventory;
    const slot = slotOk(bag, int(a?.slot));
    const st = bag.get(slot);
    const def = st ? find(st.id) : undefined;
    const food = def ? foodOf(def, st?.quality) : null;
    if (!st || !def || !food) throw new ActionError("You can't eat that.", 'not_edible');
    if (p.energy >= p.maxEnergy && p.health >= p.maxHealth && !def.edible?.buffs?.length) {
      p.notify("You're not hungry right now.");
      throw new ActionError("You're not hungry right now.", 'full');
    }
    bag.set(slot, st.qty > 1 ? { ...st, qty: st.qty - 1 } : null);
    p.restore(food.energy, food.health);
    for (const b of def.edible?.buffs ?? []) p.addBuff(b, `food:${def.id}`);
    p.count('items_eaten', 1);
    game.events.emit('item:eaten', { player: p.id, item: def.id });
    sfxAt(p, def.edible?.drink ? 'water.bubbles' : 'item.pickup');
    return food;
  });

  const chest = game.net.action<{ uid: number; open: boolean }, void>('menu.chest', (ctx, a) => {
    const uid = int(a?.uid);
    const pid = ctx.player.id;
    const key = viewerKey(ctx.player.mapId, uid);
    if (a?.open) {
      // only one container at a time per player
      stores.viewers.update((d) => {
        for (const k of Object.keys(d.open)) {
          if (k === key || !d.open[k].includes(pid)) continue;
          const rest = d.open[k].filter((v) => v !== pid);
          if (rest.length) d.open[k] = rest; else delete d.open[k];
        }
        const cur = d.open[key] ?? [];
        if (!cur.includes(pid)) d.open[key] = [...cur, pid];
      });
    } else {
      stores.viewers.update((d) => {
        for (const k of Object.keys(d.open)) {
          if (!d.open[k].includes(pid)) continue;
          const rest = d.open[k].filter((v) => v !== pid);
          if (rest.length) d.open[k] = rest; else delete d.open[k];
        }
      });
    }
  });

  return { move, transfer, split, sort, lock, quickStack, moveAll, equip, unequip, eat, chest };
}

function sameStack(a: ItemStack | null, b: ItemStack | null): boolean {
  if (!a || !b) return a === b;
  return a.qty === b.qty && canMerge(a, b);
}

/** Merge then sort stacks by category, name, quality (desc). */
export function sortStacks(stacks: readonly ItemStack[], find: (id: string) => ItemDef | undefined): ItemStack[] {
  const merged: ItemStack[] = [];
  for (const s of stacks) {
    let left = s.qty;
    const lim = stackLimit({ find: (id) => (id ? find(id) : undefined) }, s.id);
    for (const m of merged) if (left > 0 && canMerge(m, s) && m.qty < lim) { const k = Math.min(left, lim - m.qty); m.qty += k; left -= k; }
    if (left > 0) merged.push({ ...s, qty: left });
  }
  const key = (s: ItemStack): [number, string] => {
    const def = find(s.id);
    const ci = CATEGORY_ORDER.indexOf(def?.category ?? 'misc');
    return [ci < 0 ? 99 : ci, def?.name ?? s.id];
  };
  return merged.sort((a, b) => {
    const [ca, na] = key(a), [cb, nb] = key(b);
    return ca - cb || na.localeCompare(nb) || a.id.localeCompare(b.id) || (b.quality ?? 0) - (a.quality ?? 0) || b.qty - a.qty;
  });
}
