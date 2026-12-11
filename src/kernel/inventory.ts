/**
 * Inventory: IInventory over a tiny accessor so the same logic serves player backpacks (per-player stores), chests
 * (object state via map.patchObject) and anything else holding `(ItemStack | null)[]`.
 *
 *   const inv = new Inventory(storeSlots(store, ['slots']), 36);
 *   const chest = new Inventory({ read: () => obj.state.items as Slots, write: (s) => map.patchObject(obj, { items: s }) }, 24);
 *
 * Mutators write through the accessor, so they throw on guests exactly like the underlying store/world does.
 */
import type { Store, StorePath } from '@/core/net';
import type { IInventory } from '@/core/player';
import type { ItemDef } from '@/core/schema/item';
import type { ItemStack, Json, Unsub } from '@/core/types';
import { clone, deepEqual, getAt } from './state/json';

export type Slots = (ItemStack | null)[];

export interface InventoryAccessor {
  read(): readonly (ItemStack | null)[] | undefined | null;
  write(slots: Slots): void;
  /** Change notifications of the backing data (when given, Inventory.onChange relies on it - works on guests too). */
  subscribe?(fn: () => void): Unsub;
}

/** Item definitions lookup (content.items). */
export interface ItemLookup { find(id: string | null | undefined): ItemDef | undefined }

const ONE_STACK = new Set(['tool', 'weapon', 'gear']);
const CATEGORY_ORDER = ['tool', 'weapon', 'gear', 'charm', 'seed', 'sapling', 'crop', 'forage', 'flower', 'fish', 'animal_product',
  'tea', 'artisan', 'cooked', 'ore', 'bar', 'mineral', 'gem', 'artifact', 'resource', 'craftable', 'furniture', 'bait', 'fertilizer',
  'feed', 'book', 'key', 'misc'];

export function stackLimit(items: ItemLookup | undefined, id: string): number {
  const def = items?.find(id);
  if (!def) return 999;
  if (def.stack !== undefined) return Math.max(1, def.stack);
  return ONE_STACK.has(def.category) ? 1 : 999;
}

/** 'tag:x' | 'category:x' | item id. */
export function matches(items: ItemLookup | undefined, stack: ItemStack, sel: string): boolean {
  if (sel.startsWith('tag:')) return !!items?.find(stack.id)?.tags?.includes(sel.slice(4));
  if (sel.startsWith('category:')) return items?.find(stack.id)?.category === sel.slice(9);
  return stack.id === sel;
}

/** Same id, same quality (missing = 0) and equal meta. */
export function canMerge(a: ItemStack, b: ItemStack): boolean {
  return a.id === b.id && (a.quality ?? 0) === (b.quality ?? 0) && deepEqual(a.meta ?? null, b.meta ?? null);
}

export class Inventory implements IInventory {
  private readonly fns = new Set<() => void>();
  private cacheSrc: unknown = undefined;
  private cache: Slots = [];

  constructor(
    private readonly acc: InventoryAccessor,
    readonly size: number,
    private readonly items?: ItemLookup,
    /** sort() leaves slots before this index alone (e.g. 12 to keep the hotbar). Default 0. */
    private readonly sortFrom = 0,
  ) {
    acc.subscribe?.(() => this.fire());
  }

  get slots(): readonly (ItemStack | null)[] {
    const src = this.acc.read();
    if (src !== this.cacheSrc || this.cache.length !== this.size) {
      this.cacheSrc = src;
      const out: Slots = new Array(this.size).fill(null);
      for (let i = 0; i < this.size && src && i < src.length; i++) out[i] = src[i] && src[i]!.qty > 0 ? src[i] : null;
      this.cache = out;
    }
    return this.cache;
  }

  get(slot: number): ItemStack | null { return this.slots[slot] ?? null; }

  count(sel: string): number {
    let n = 0;
    for (const s of this.slots) if (s && matches(this.items, s, sel)) n += s.qty;
    return n;
  }
  has(sel: string, qty = 1): boolean { return this.count(sel) >= qty; }

  room(stack: ItemStack): number {
    const lim = stackLimit(this.items, stack.id);
    let n = 0;
    for (const s of this.slots) n += s ? (canMerge(s, stack) ? Math.max(0, lim - s.qty) : 0) : lim;
    return n;
  }

  add(stack: ItemStack): number {
    let left = Math.floor(stack.qty);
    if (left <= 0) return 0;
    const lim = stackLimit(this.items, stack.id);
    const next = this.copy();
    for (let i = 0; i < next.length && left > 0; i++) {
      const s = next[i];
      if (s && canMerge(s, stack) && s.qty < lim) { const k = Math.min(left, lim - s.qty); next[i] = { ...s, qty: s.qty + k }; left -= k; }
    }
    for (let i = 0; i < next.length && left > 0; i++) {
      if (next[i]) continue;
      const k = Math.min(left, lim);
      next[i] = normalize({ ...clone(stack), qty: k });
      left -= k;
    }
    if (left !== stack.qty) this.commit(next);
    return left;
  }

  remove(sel: string, qty: number): number {
    let left = Math.floor(qty);
    if (left <= 0) return 0;
    const next = this.copy();
    const idx = next.map((s, i) => [s, i] as const).filter(([s]) => s && matches(this.items, s, sel))
      .sort((a, b) => (a[0]!.quality ?? 0) - (b[0]!.quality ?? 0) || b[1] - a[1]);
    for (const [s, i] of idx) {
      if (left <= 0) break;
      const k = Math.min(left, s!.qty);
      next[i] = s!.qty - k > 0 ? { ...s!, qty: s!.qty - k } : null;
      left -= k;
    }
    const removed = Math.floor(qty) - left;
    if (removed > 0) this.commit(next);
    return removed;
  }

  set(slot: number, stack: ItemStack | null): void {
    if (slot < 0 || slot >= this.size) throw new RangeError(`[inventory] slot ${slot} out of range 0..${this.size - 1}`);
    const next = this.copy();
    next[slot] = stack && stack.qty > 0 ? normalize(clone(stack)) : null;
    this.commit(next);
  }

  move(from: number, to: number, target: IInventory = this, qty?: number): void {
    const src = this.get(from);
    if (!src) return;
    const n = Math.min(src.qty, qty ?? src.qty);
    if (n <= 0 || (target === this && from === to)) return;
    const dst = target.get(to);
    const lim = stackLimit(this.items, src.id);
    if (!dst) {
      this.place(target, from, to, src.qty - n > 0 ? { ...src, qty: src.qty - n } : null, { ...src, qty: n });
    } else if (canMerge(dst, src)) {
      const k = Math.min(n, lim - dst.qty);
      if (k <= 0) { if (n === src.qty) this.place(target, from, to, dst, src); return; } // full: swap
      this.place(target, from, to, src.qty - k > 0 ? { ...src, qty: src.qty - k } : null, { ...dst, qty: dst.qty + k });
    } else if (n === src.qty) {
      this.place(target, from, to, dst, src); // swap
    }
  }

  sort(): void {
    const next = this.copy();
    const head = next.slice(0, this.sortFrom);
    const merged: ItemStack[] = [];
    for (const s of next.slice(this.sortFrom)) {
      if (!s) continue;
      let left = s.qty;
      const lim = stackLimit(this.items, s.id);
      for (const m of merged) if (left > 0 && canMerge(m, s) && m.qty < lim) { const k = Math.min(left, lim - m.qty); m.qty += k; left -= k; }
      if (left > 0) merged.push({ ...s, qty: left });
    }
    const key = (s: ItemStack) => {
      const def = this.items?.find(s.id);
      const ci = CATEGORY_ORDER.indexOf(def?.category ?? 'misc');
      return [ci < 0 ? 99 : ci, def?.name ?? s.id] as const;
    };
    merged.sort((a, b) => {
      const [ca, na] = key(a); const [cb, nb] = key(b);
      return ca - cb || na.localeCompare(nb) || a.id.localeCompare(b.id) || (b.quality ?? 0) - (a.quality ?? 0) || b.qty - a.qty;
    });
    const out: Slots = [...head, ...merged];
    while (out.length < this.size) out.push(null);
    if (!deepEqual(out, next)) this.commit(out);
  }

  onChange(fn: () => void): Unsub { this.fns.add(fn); return () => this.fns.delete(fn); }

  // ------------------------------------------------------------------ internals
  private copy(): Slots { return this.slots.slice(); }

  private commit(next: Slots): void {
    this.acc.write(next);
    if (!this.acc.subscribe) this.fire();
  }

  private place(target: IInventory, from: number, to: number, fromValue: ItemStack | null, toValue: ItemStack | null): void {
    if (target === this) {
      const next = this.copy();
      next[from] = fromValue; next[to] = toValue;
      this.commit(next);
    } else {
      target.set(to, toValue);
      this.set(from, fromValue);
    }
  }

  private fire(): void {
    for (const fn of [...this.fns]) { try { fn(); } catch (e) { console.error('[inventory] onChange listener failed', e); } }
  }
}

function normalize(s: ItemStack): ItemStack {
  const out: ItemStack = { id: s.id, qty: s.qty };
  if (s.quality) out.quality = s.quality;
  if (s.meta && Object.keys(s.meta).length) out.meta = s.meta;
  return out;
}

/**
 * Accessor for slots stored in a Store at `path` (e.g. a per-player backpack store). Writes only the changed slots
 * (cheap replication) and subscribes to store changes.
 */
export function storeSlots(store: Store<object>, path: StorePath): InventoryAccessor {
  return {
    read: () => getAt(store.value, path) as Slots | undefined,
    write: (slots) => {
      const cur = (getAt(store.value, path) as Slots | undefined) ?? [];
      if (!Array.isArray(cur) || cur.length !== slots.length) { store.patch(path, slots as unknown as Json); return; }
      store.update((d) => {
        const arr = getAt(d, path) as Slots;
        for (let i = 0; i < slots.length; i++) if (!deepEqual(cur[i], slots[i])) arr[i] = slots[i] ? clone(slots[i]) : null;
      });
    },
    subscribe: (fn) => store.onChange((_v, paths) => {
      if (paths.some((p) => p.length <= path.length ? p.every((k, i) => k === path[i]) : path.every((k, i) => k === p[i]))) fn();
    }),
  };
}
