/**
 * Pure craft planning: which concrete stacks (bag first, then nearby chests) a recipe would consume, how many of each
 * ingredient the player has, how many times it can be made, and the resulting dish quality. The UI and the
 * authoritative `crafting.craft` action use the same function, so what the screen shows is what gets taken.
 */
import type { Ingredient } from '@/core/schema/common';
import type { RecipeDef } from '@/core/schema/craft';
import type { ItemStack, Quality } from '@/core/types';
import { averageQuality, ingredientMatches, type ItemFinder } from './logic';

/** A place items can come from. `key` is 'bag' or 'chest:<uid>'. */
export interface Source { key: string; label: string; slots: readonly (ItemStack | null)[] }

export interface Take { src: number; slot: number; id: string; qty: number; quality?: Quality }

export interface IngredientPlan {
  ing: Ingredient;
  /** Total needed for `times` crafts. */
  need: number;
  /** Total matching items available (after earlier ingredients claimed theirs). */
  have: number;
  /** Tag ingredients: the distinct item ids that would satisfy it, with counts (for the picker). */
  options: { id: string; qty: number }[];
  /** The concrete stacks that would be consumed (may be partial when `have < need`). */
  takes: Take[];
}

export interface CraftPlan { ok: boolean; times: number; parts: IngredientPlan[]; quality: Quality }

/** `picks[i]` = preferred item id for ingredient i (tag ingredients). */
export function planCraft(
  recipe: Pick<RecipeDef, 'inputs'>, times: number, sources: readonly Source[], items: ItemFinder, picks: Record<number, string> = {},
): CraftPlan {
  const used = new Map<string, number>(); // `${src}:${slot}` -> qty already claimed
  const parts: IngredientPlan[] = recipe.inputs.map((ing) => ({ ing, need: ing.qty * Math.max(0, times), have: 0, options: [], takes: [] }));
  // Specific ids first so tag catch-alls never steal an item a specific ingredient needs.
  const order = recipe.inputs.map((_, i) => i).sort((a, b) => Number(!!recipe.inputs[a].tag) - Number(!!recipe.inputs[b].tag));
  for (const i of order) {
    const part = parts[i];
    const pick = picks[i];
    const cands: { src: number; slot: number; st: ItemStack; free: number }[] = [];
    sources.forEach((s, si) => s.slots.forEach((st, slot) => {
      if (!st || st.qty <= 0 || !ingredientMatches(items, part.ing, st.id)) return;
      const free = st.qty - (used.get(`${si}:${slot}`) ?? 0);
      if (free > 0) cands.push({ src: si, slot, st, free });
    }));
    const opts = new Map<string, number>();
    for (const c of cands) opts.set(c.st.id, (opts.get(c.st.id) ?? 0) + c.free);
    part.options = [...opts].map(([id, qty]) => ({ id, qty })).sort((a, b) => (items.find(a.id)?.price ?? 0) - (items.find(b.id)?.price ?? 0) || a.id.localeCompare(b.id));
    part.have = cands.reduce((n, c) => n + c.free, 0);
    // Preference: the picked id, then the cheapest item, then the lowest quality, then bag before chests.
    const price = (id: string) => items.find(id)?.price ?? 0;
    cands.sort((a, b) =>
      Number(b.st.id === pick) - Number(a.st.id === pick)
      || (part.ing.tag ? price(a.st.id) - price(b.st.id) || a.st.id.localeCompare(b.st.id) : 0)
      || (a.st.quality ?? 0) - (b.st.quality ?? 0)
      || a.src - b.src || a.slot - b.slot);
    let left = part.need;
    for (const c of cands) {
      if (left <= 0) break;
      const q = Math.min(left, c.free);
      part.takes.push({ src: c.src, slot: c.slot, id: c.st.id, qty: q, ...(c.st.quality ? { quality: c.st.quality } : {}) });
      used.set(`${c.src}:${c.slot}`, (used.get(`${c.src}:${c.slot}`) ?? 0) + q);
      left -= q;
    }
  }
  const ok = times > 0 && parts.every((p) => p.takes.reduce((n, t) => n + t.qty, 0) >= p.need);
  const quality = averageQuality(parts.flatMap((p) => p.takes.filter((t) => items.find(t.id)?.quality).map((t) => ({ quality: t.quality, qty: t.qty }))));
  return { ok, times, parts, quality };
}

/** Largest `times` (≤ cap) the sources can afford. */
export function maxCraftable(recipe: Pick<RecipeDef, 'inputs'>, sources: readonly Source[], items: ItemFinder, picks: Record<number, string> = {}, cap = 99): number {
  if (!recipe.inputs.length) return cap;
  let lo = 0, hi = cap;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (planCraft(recipe, mid, sources, items, picks).ok) lo = mid; else hi = mid - 1;
  }
  return lo;
}

/** Summarise where a part's items come from: [{label, qty}] in source order. */
export function takeSources(part: IngredientPlan, sources: readonly Source[]): { label: string; qty: number }[] {
  const by = new Map<number, number>();
  for (const t of part.takes) by.set(t.src, (by.get(t.src) ?? 0) + t.qty);
  return [...by].sort((a, b) => a[0] - b[0]).map(([si, qty]) => ({ label: sources[si]?.label ?? '?', qty }));
}
