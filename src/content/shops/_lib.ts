/**
 * Shop helpers (owner: craftdata). Not loaded by the content loader (file starts with '_').
 * Conventions used by every ShopDef in this directory (the shop system should follow them):
 * - `hours` are minutes since midnight; `closed` weekdays use 0 = Mon … 6 = Sun.
 * - A ShopEntry's `when` is evaluated once per day at restock (06:00) on the authority, so `chance` gives a daily
 *   rotation; per-player fields (hearts, skill) are evaluated for the player browsing.
 * - `stock` = units per day, shared by all co-op players. Omitted = unlimited.
 * - `price` omitted = ItemDef.buyPrice ?? price × 2. Every explicit price is ≥ the item's sell price (no arbitrage).
 * - Recipe cards: every recipe whose `unlock.shop` names this shop is listed automatically at
 *   RECIPE_CARD_PRICE[recipeId] (./_recipe_cards.ts); buying one calls crafting.learn for the buyer.
 */
import type { Condition, ShopEntry } from '@/core/schema';

export const T = (h: number, m = 0): number => h * 60 + m;
export const DAY = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 } as const;

export const e = (item: string, opts: Omit<ShopEntry, 'item'> = {}): ShopEntry => ({ item, ...opts });
/** Same options for a list of items. */
export const each = (items: string[], opts: Omit<ShopEntry, 'item'> = {}): ShopEntry[] => items.map((i) => e(i, opts));

export const season = (...s: ('spring' | 'summer' | 'autumn' | 'winter')[]): Condition => ({ season: s.length === 1 ? s[0] : s });
export const flag = (f: string): Condition => ({ flag: f });
export const hearts = (npc: string, min: number): Condition => ({ hearts: { npc, min } });
export const skill = (id: string, min: number): Condition => ({ skill: { id, min } });
/** Deepest Depths floor reached by anyone (custom condition the delving system registers; args = floor). */
export const deepest = (floor: number): Condition => ({ custom: { id: 'depths.deepest_at_least', args: floor } });
