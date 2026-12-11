/** Pure price maths for shops (no game access). Unit-tested in shops.test.ts. */
import type { ItemDef } from '@/core/schema/item';
import type { ShopDef, ShopEntry } from '@/core/schema/craft';
import { QUALITY_PRICE_MULT, type ItemStack } from '@/core/types';

/**
 * Does an item match a `buys.match` selector?
 *   'tag:<t>'       item carries tag t
 *   'category:<c>'  item category is c
 *   '<word>'        a bare category (schema convention) or an exact item id
 */
export function matchesSelector(def: ItemDef, sel: string): boolean {
  if (sel.startsWith('tag:')) return !!def.tags?.includes(sel.slice(4));
  if (sel.startsWith('category:')) return def.category === sel.slice(9);
  if (sel.startsWith('id:')) return def.id === sel.slice(3);
  return def.category === sel || def.id === sel;
}

/** Shop purchase price of one unit: entry override, else ItemDef.buyPrice, else price × 2 (× an override multiplier). */
export function buyPrice(entry: ShopEntry, def: ItemDef | undefined, mult = 1): number {
  const base = entry.price ?? def?.buyPrice ?? (def ? def.price * 2 : 0);
  return Math.max(0, Math.round(base * mult));
}

/** Plain-quality base value of a stack, resolving flavoured artisan goods (`meta.of` × mult + add). */
export function baseValue(stack: ItemStack, def: ItemDef, find: (id: string) => ItemDef | undefined): number {
  if (def.flavored) {
    const of = typeof stack.meta?.of === 'string' ? find(stack.meta.of) : undefined;
    if (of) return Math.floor(of.price * def.flavored.mult + def.flavored.add);
  }
  return def.price;
}

/** The multiplier this shop pays for an item, or null if the shop does not buy it. */
export function sellMult(shop: ShopDef, def: ItemDef): number | null {
  if (!shop.buys || def.price <= 0) return null;
  if (def.category === 'tool' || def.category === 'key') return null;
  return shop.buys.match.some((m) => matchesSelector(def, m)) ? shop.buys.mult : null;
}

/** What the shop pays for ONE unit of the stack (quality applied), or null if it does not buy it. */
export function sellPrice(stack: ItemStack, def: ItemDef, shop: ShopDef, find: (id: string) => ItemDef | undefined): number | null {
  const m = sellMult(shop, def);
  if (m === null) return null;
  const q = QUALITY_PRICE_MULT[stack.quality ?? 0] ?? 1;
  return Math.max(1, Math.floor(baseValue(stack, def, find) * q * m));
}

/** Highest quantity affordable at `unit` each with `money`, capped by `cap`. */
export function affordable(money: number, unit: number, cap: number): number {
  if (unit <= 0) return cap;
  return Math.max(0, Math.min(cap, Math.floor(money / unit)));
}

/** "12,480" */
export function fmtMoney(n: number): string {
  const s = String(Math.floor(Math.abs(n)));
  return (n < 0 ? '-' : '') + s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
