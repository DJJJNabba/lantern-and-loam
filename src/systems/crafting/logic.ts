/**
 * Pure machine + item logic (no world, no stores): process selection, timing, oxidation stages, flavoured names and
 * prices, quality carry-over. Everything here is unit-tested and shared by the behaviour, the UI and the tests.
 */
import type { Ingredient } from '@/core/schema/common';
import type { MachineDef, ProcessDef } from '@/core/schema/farm';
import type { ItemDef } from '@/core/schema/item';
import type { Json, Quality } from '@/core/types';
import { QUALITY_PRICE_MULT } from '@/core/types';

export interface ItemFinder { find(id: string | null | undefined): ItemDef | undefined }

/** Absolute game minutes: dayIndex * 1440 + minutes since midnight (a day "ends" at 26:00 = 1560). */
export const absMinutes = (dayIndex: number, minutes: number): number => dayIndex * 1440 + minutes;

/** Does an item satisfy an ingredient (id, or tag)? */
export function ingredientMatches(items: ItemFinder, ing: Ingredient, itemId: string): boolean {
  if (ing.id) return ing.id === itemId;
  if (ing.tag) return !!items.find(itemId)?.tags?.includes(ing.tag);
  return false;
}

/** A stack being offered to a machine: total qty available of exactly this id+quality(+meta). */
export interface Offer { id: string; quality?: Quality; meta?: Record<string, Json>; qty: number }

export type SelectResult =
  | { ok: true; index: number; process: ProcessDef }
  | { ok: false; reason: 'nomatch' | 'qty' | 'extra' | 'when' | 'fuel'; need?: Ingredient; process?: ProcessDef };

/**
 * Process selection contract (machines/_data/row.ts):
 *  1. processes in ARRAY ORDER; first with matching input (id or tag) + enough qty, all extras available, `when` true.
 *  3. `pick: 'elapsed'`: all processes share one input; the LONGEST is started.
 * `has(ing)` reports whether the player's bag holds an ingredient (extras, fuel). `when(cond)` evaluates conditions.
 * On failure, the most specific reason of the first input-matching process is reported (for a helpful message).
 */
export function selectProcess(
  def: MachineDef, offer: Offer, items: ItemFinder,
  opts: { has?: (ing: Ingredient) => boolean; when?: (p: ProcessDef) => boolean; pick?: string } = {},
): SelectResult {
  const has = opts.has ?? (() => true);
  const when = opts.when ?? (() => true);
  let fail: SelectResult | null = null;
  const order = def.processes.map((p, i) => ({ p, i }));
  if (opts.pick === 'elapsed') order.sort((a, b) => b.p.minutes - a.p.minutes); // longest first
  for (const { p, i } of order) {
    if (!ingredientMatches(items, p.input, offer.id)) continue;
    if (offer.qty < p.input.qty) { fail ??= { ok: false, reason: 'qty', need: p.input, process: p }; continue; }
    const missing = (p.extra ?? []).find((e) => !has(e));
    if (missing) { fail ??= { ok: false, reason: 'extra', need: missing, process: p }; continue; }
    if (p.when && !when(p)) { fail ??= { ok: false, reason: 'when', process: p }; continue; }
    if (def.fuel && !has(def.fuel)) { fail ??= { ok: false, reason: 'fuel', need: def.fuel, process: p }; continue; }
    return { ok: true, index: i, process: p };
  }
  return fail ?? { ok: false, reason: 'nomatch' };
}

/** Could this item go into the machine at all (ignoring qty/extras)? */
export const acceptsItem = (def: MachineDef, items: ItemFinder, itemId: string): boolean =>
  def.processes.some((p) => ingredientMatches(items, p.input, itemId));

export interface OutputStack { id: string; qty: number; quality?: Quality; meta?: Record<string, Json> }

/** The output of a process for an input stack: qty, `keepQuality`, `flavor` → meta.of = input id. */
export function outputFor(p: ProcessDef, input: { id: string; quality?: Quality }): OutputStack {
  const out: OutputStack = { id: p.output.id, qty: Math.max(1, p.output.qty ?? 1) };
  if (p.output.keepQuality && input.quality) out.quality = input.quality;
  if (p.output.flavor) out.meta = { of: input.id };
  return out;
}

/** "Pickled Cabbage": ItemDef.flavored name with {0} = source item name. Falls back to the item's name. */
export function itemName(items: ItemFinder, stack: { id: string; meta?: Record<string, Json> }): string {
  const def = items.find(stack.id);
  if (!def) return stack.id;
  const of = typeof stack.meta?.of === 'string' ? stack.meta.of : null;
  if (def.flavored && of) {
    const src = items.find(of);
    return def.flavored.name.replace('{0}', src?.name ?? of);
  }
  return def.name;
}

/** Base (plain-quality) sell price; flavoured = source.price × mult + add. */
export function basePrice(items: ItemFinder, stack: { id: string; meta?: Record<string, Json> }): number {
  const def = items.find(stack.id);
  if (!def) return 0;
  const of = typeof stack.meta?.of === 'string' ? stack.meta.of : null;
  if (def.flavored && of) {
    const src = items.find(of);
    if (src) return Math.round(src.price * def.flavored.mult + def.flavored.add);
  }
  return def.price;
}

/** Sell price including quality. */
export const stackPrice = (items: ItemFinder, stack: { id: string; quality?: Quality; meta?: Record<string, Json> }): number =>
  Math.round(basePrice(items, stack) * QUALITY_PRICE_MULT[stack.quality ?? 0]);

// ------------------------------------------------------------------------------------------------ timing

/** Remaining minutes → "2h left" / "40m left" / "3 days left" / "1d 4h left". */
export function formatLeft(mins: number): string {
  const m = Math.max(0, Math.ceil(mins));
  if (m < 60) return `${Math.max(10, Math.ceil(m / 10) * 10)}m left`;
  if (m < 1440) {
    const h = Math.floor(m / 60), r = Math.ceil((m % 60) / 10) * 10;
    if (h < 3 && r >= 10 && r < 60) return `${h}h ${r}m left`;
    return `${Math.round(m / 60)}h left`;
  }
  const d = Math.floor(m / 1440), h = Math.round((m % 1440) / 60);
  if (d >= 3) { const n = Math.round(m / 1440); return `${n} days left`; }
  if (h === 0) return `${d} day${d === 1 ? '' : 's'} left`;
  if (h === 24) return `${d + 1} days left`;
  return `${d}d ${h}h left`;
}

/**
 * Oxidation basket (`pick: 'elapsed'`): the process whose `minutes` is the largest ≤ elapsed, or -1 if none
 * (collecting then returns the input). Processes considered: those matching the loaded input.
 */
export function elapsedPick(def: MachineDef, inputId: string, items: ItemFinder, elapsed: number): number {
  let best = -1, bestMin = -1;
  def.processes.forEach((p, i) => {
    if (!ingredientMatches(items, p.input, inputId)) return;
    if (p.minutes <= elapsed && p.minutes > bestMin) { best = i; bestMin = p.minutes; }
  });
  return best;
}

/** Next stage threshold after `elapsed` (minutes), or null if the longest stage is reached. */
export function nextStage(def: MachineDef, inputId: string, items: ItemFinder, elapsed: number): { index: number; at: number } | null {
  let next: { index: number; at: number } | null = null;
  def.processes.forEach((p, i) => {
    if (!ingredientMatches(items, p.input, inputId)) return;
    if (p.minutes > elapsed && (!next || p.minutes < next.at)) next = { index: i, at: p.minutes };
  });
  return next;
}

/** Weighted average quality → dish quality (rounded to nearest tier). */
export function averageQuality(parts: { quality?: Quality; qty: number }[]): Quality {
  let n = 0, sum = 0;
  for (const p of parts) { n += p.qty; sum += (p.quality ?? 0) * p.qty; }
  if (!n) return 0;
  return Math.max(0, Math.min(3, Math.round(sum / n))) as Quality;
}

/** Ingredient → "3 Tea Leaf" / "1 any Flower". */
export function ingredientLabel(items: ItemFinder, ing: Ingredient): string {
  if (ing.id) return `${ing.qty} ${items.find(ing.id)?.name ?? ing.id}`;
  return `${ing.qty} any ${(ing.tag ?? '?').replace(/[._]/g, ' ').replace(/^\w/, (c) => c.toUpperCase())}`;
}

/** Gerund shown while a machine works ("Withering… 2h left"). */
const VERBS: Record<string, string> = {
  withering_rack: 'Withering', rolling_table: 'Rolling', oxidation_basket: 'Oxidising', firing_pan: 'Firing',
  stone_mill: 'Milling', tea_cellar_shelf: 'Ageing', pickling_crock: 'Pickling', preserves_pot: 'Simmering',
  fermenting_cask: 'Fermenting', vinegar_jar: 'Souring', miso_vat: 'Fermenting', cheese_press: 'Pressing',
  churn: 'Churning', oil_press: 'Pressing', loom: 'Weaving', drying_rack: 'Drying', mill: 'Milling',
  rice_polisher: 'Polishing', bee_hive: 'Making honey', incense_roller: 'Rolling', seed_maker: 'Sorting',
  furnace: 'Smelting', charcoal_kiln: 'Burning', compost_bin: 'Composting',
};
export function machineVerb(objectId: string): string {
  const key = objectId.replace(/^(machine|yard)\./, '');
  return VERBS[key] ?? 'Working';
}
