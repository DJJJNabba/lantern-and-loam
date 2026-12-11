/**
 * Shared helpers for recipe/food data (owner: craftdata). Not loaded by the content loader (directory starts with '_').
 *
 * Kitchen and tea-table rows describe the ItemDef AND its RecipeDef in one place:
 *   items/food_*.ts  maps rows -> ItemDef      recipes/cooking.ts, recipes/brewing.ts  map rows -> RecipeDef
 * Ingredient shorthand: ['rice', 2] = item id, ['tag:mushroom', 2] = any item carrying that tag.
 */
import type { BuffSpec, Ingredient, ItemDef, RecipeDef } from '@/core/schema';

export type Unlock = NonNullable<RecipeDef['unlock']>;

/**
 * Unlock shorthands. CONTRACT: when an unlock has several fields, ANY one of them teaches the recipe
 * (e.g. a quest reward with a friendship fallback). `shop` = a recipe card sold by that shop
 * (price in shops/_recipe_cards.ts).
 */
export const U = {
  d: { default: true } as Unlock,
  sk: (id: string, level: number): Unlock => ({ skill: { id, level } }),
  h: (npc: string, min: number): Unlock => ({ hearts: { npc, min } }),
  shop: (shop: string): Unlock => ({ shop }),
  flag: (flag: string): Unlock => ({ flag }),
  quest: (quest: string, fallback?: Unlock): Unlock => ({ quest, ...(fallback ?? {}) }),
};

/** [item id | 'tag:<tag>', qty] */
export type In = [string, number];
export const ing = (list: In[]): Ingredient[] =>
  list.map(([s, qty]) => (s.startsWith('tag:') ? { tag: s.slice(4), qty } : { id: s, qty }));

/** [stat, amount, minutes] — stats are listed in docs/design/crafting.md §7 (BUFF CATALOGUE). */
export type Buff = [string, number, number];
export const buffs = (list: Buff[] | undefined): BuffSpec[] | undefined =>
  list?.length ? list.map(([stat, amount, minutes]) => ({ stat, amount, minutes })) : undefined;

/** One kitchen or tea-table product: the item and the recipe that makes it. */
export interface FoodRow {
  id: string;
  name: string;
  /** One sentence, one specific sensory detail (GDD §16). */
  desc: string;
  /** Sell price per unit. */
  price: number;
  energy: number;
  /** Default round(energy * 0.45). */
  health?: number;
  buffs?: Buff[];
  tags: string[];
  in: In[];
  /** Units made per cook. Default 1. */
  qty?: number;
  /** 'kitchen' (default for cook), 'campfire' (also cookable in a kitchen), 'tea_table' (default for brew). */
  station?: 'kitchen' | 'campfire' | 'tea_table';
  unlock: Unlock;
  group: string;
  drink?: boolean;
  lore?: string;
  /** Extra recipes that make the same item: [recipe id suffix, inputs, qty?, station?]. */
  alt?: { suffix: string; in: In[]; qty?: number; station?: FoodRow['station']; unlock?: Unlock }[];
}

export function foodItem(r: FoodRow, kind: 'cook' | 'brew'): ItemDef {
  const drink = r.drink ?? kind === 'brew';
  return {
    id: r.id,
    name: r.name,
    description: r.desc,
    category: 'cooked',
    price: r.price,
    tags: [...r.tags, kind === 'brew' ? 'brew' : 'cooked'],
    edible: {
      energy: r.energy,
      health: r.health ?? Math.round(r.energy * 0.45),
      ...(buffs(r.buffs) ? { buffs: buffs(r.buffs) } : {}),
      ...(drink ? { drink: true } : {}),
    },
    ...(r.lore ? { lore: r.lore } : {}),
  };
}

export function foodRecipes(r: FoodRow, kind: 'cook' | 'brew'): RecipeDef[] {
  const station = r.station ?? (kind === 'brew' ? 'tea_table' : 'kitchen');
  const main: RecipeDef = {
    id: r.id, kind, output: { id: r.id, ...(r.qty && r.qty > 1 ? { qty: r.qty } : {}) },
    inputs: ing(r.in), station, unlock: r.unlock, group: r.group,
  };
  const alts = (r.alt ?? []).map((a): RecipeDef => ({
    id: `${r.id}_${a.suffix}`, kind, output: { id: r.id, ...(a.qty && a.qty > 1 ? { qty: a.qty } : {}) },
    inputs: ing(a.in), station: a.station ?? station, unlock: a.unlock ?? r.unlock, group: r.group,
  }));
  return [main, ...alts];
}

/**
 * Pass as `craft(...)`'s station for a hand recipe (no station: craftable anywhere, listed in the menu's Craft tab).
 * A sentinel, not `undefined`: an explicit `undefined` argument would take the 'workbench' default (the wave-3 bug
 * that hid every hand recipe).
 */
export const HAND = 'hand' as const;

/** Compact recipe constructor for workbench / hand crafts. Omitted station = workbench; `HAND` = hand-craftable. */
export function craft(
  id: string, output: string, qty: number, inputs: In[], unlock: Unlock, group: string,
  station: 'workbench' | 'kitchen' | 'tea_table' | 'campfire' | typeof HAND | undefined = 'workbench',
): RecipeDef {
  const st = station === HAND || station === undefined ? undefined : station;
  return {
    id, kind: 'craft', output: { id: output, ...(qty > 1 ? { qty } : {}) }, inputs: ing(inputs), unlock, group,
    ...(st ? { station: st } : {}),
  };
}
