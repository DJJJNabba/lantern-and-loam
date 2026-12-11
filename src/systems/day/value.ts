/**
 * Pure valuation + categorisation (docs/design/economy.md §1, §7, §10).
 *   unit price = floor( base × QUALITY_PRICE_MULT[q] × Π modifiers )
 *   base       = ItemDef.flavored && meta.of ? round(source.price × mult + add) : ItemDef.price
 */
import { QUALITY_PRICE_MULT, type ItemStack, type PlayerId } from '@/core/types';
import type { ItemDef } from '@/core/schema/item';
import type { ShipCategory, ValueModifier } from './types';

export type ItemLookup = (id: string) => ItemDef | undefined;

/** Base (plain quality) price of a stack's item, honouring flavoured artisan goods. */
export function basePrice(stack: ItemStack, def: ItemDef, find: ItemLookup): number {
  const of = stack.meta?.of;
  if (def.flavored && typeof of === 'string') {
    const src = find(of);
    if (src) return Math.max(0, Math.round(src.price * def.flavored.mult + def.flavored.add));
  }
  return Math.max(0, def.price || 0);
}

/** True if an item can be shipped at all. */
export function shippable(def: ItemDef | undefined): boolean {
  if (!def || !(def.price > 0)) return false;
  if (def.tool || def.weapon) return false;
  return def.category !== 'key' && def.category !== 'tool' && def.category !== 'weapon';
}

/** Sale value of ONE item of the stack. */
export function unitValue(stack: ItemStack, find: ItemLookup, mods: readonly ValueModifier[] = [], by: PlayerId | null = null): number {
  const def = find(stack.id);
  if (!shippable(def)) return 0;
  const q = Math.max(0, Math.min(3, Math.floor(stack.quality ?? 0)));
  let mult = def!.quality === false ? 1 : QUALITY_PRICE_MULT[q];
  for (const m of mods) {
    try { const k = m(stack, def!, by); if (Number.isFinite(k) && k > 0) mult *= k; } catch { /* a bad modifier never breaks a sale */ }
  }
  // epsilon keeps 210 x 1.25 x 1.2 style products from flooring a chime away through float error
  return Math.floor(basePrice(stack, def!, find) * mult + 1e-6);
}

/** Sale value of the whole stack. */
export function stackValue(stack: ItemStack, find: ItemLookup, mods: readonly ValueModifier[] = [], by: PlayerId | null = null): number {
  return unitValue(stack, find, mods, by) * Math.max(0, Math.floor(stack.qty));
}

/** Ledger category for an item definition. */
export function categoryOfDef(def: ItemDef | undefined): ShipCategory {
  if (!def) return 'other';
  const tags = def.tags ?? [];
  switch (def.category) {
    case 'crop': case 'seed': case 'sapling': case 'animal_product': case 'feed': case 'fertilizer': return 'farming';
    case 'flower': return tags.includes('forage') ? 'foraging' : 'farming';
    case 'forage': return 'foraging';
    case 'fish': case 'bait': return 'fishing';
    case 'artisan': case 'tea': case 'cooked': return 'artisan';
    case 'ore': case 'bar': case 'mineral': case 'gem': case 'artifact': return 'minerals';
    case 'resource': return tags.includes('stone') || tags.includes('ore') || tags.includes('mineral') ? 'minerals' : 'foraging';
    default: return 'other';
  }
}

/**
 * Perk convention for the skills system: a perk id `sell:<selector>:<percent>` (selector = item category or `tag:x`)
 * raises the sale value of matching items shipped by a player who has it, e.g. `sell:artisan:25`, `sell:tag:fruit:10`.
 */
export function parseSellPerk(perk: string): { match: (def: ItemDef) => boolean; mult: number } | null {
  const m = /^sell:(tag:[a-z0-9_.]+|[a-z_]+):(\d{1,3})$/.exec(perk);
  if (!m) return null;
  const sel = m[1];
  const mult = 1 + Number(m[2]) / 100;
  if (sel.startsWith('tag:')) { const tag = sel.slice(4); return { match: (d) => !!d.tags?.includes(tag), mult }; }
  return { match: (d) => d.category === sel, mult };
}

/** "Pickled Radish" for flavoured goods, else the plain name. */
export function displayName(stack: ItemStack, find: ItemLookup): string {
  const def = find(stack.id);
  if (!def) return stack.id;
  const of = stack.meta?.of;
  if (def.flavored && typeof of === 'string') {
    const src = find(of);
    if (src) return def.flavored.name.replace('{0}', src.name);
  }
  return def.name;
}

/** "1,240" */
export const fmt = (n: number): string => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
