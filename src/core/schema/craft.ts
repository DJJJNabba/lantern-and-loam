/** Recipes, shops and skills. Owner: orchestrator; owning system agents may extend additively. */
import type { Condition, Ingredient } from './common';

export interface RecipeDef {
  id: string;
  /** craft = workbench/handcraft, cook = kitchen, brew = tea table. */
  kind: 'craft' | 'cook' | 'brew';
  output: { id: string; qty?: number };
  inputs: Ingredient[];
  /** Object behaviour/station required nearby, e.g. 'workbench','kitchen','tea_table'. Omit = anywhere. */
  station?: string;
  /** How it is learned. `default` = known from the start. */
  unlock?: { default?: boolean; skill?: { id: string; level: number }; hearts?: { npc: string; min: number }; shop?: string; quest?: string; flag?: string };
  /** Menu grouping: 'machines','irrigation','lighting','fences','paths','storage','decor','bait','soups','sweets','teas', ... */
  group?: string;
}

export interface ShopDef {
  id: string;
  name: string;
  /** NPC id who must be at the counter spot (omit = always staffed). */
  keeper?: string;
  /** Opening hours in minutes [open, close] and closed weekdays (0 = Mon). */
  hours?: [number, number];
  closed?: number[];
  stock: ShopEntry[];
  /** Item categories / 'tag:x' selectors the shop buys from the player, with a price multiplier. */
  buys?: { match: string[]; mult: number };
  /** Greeting lines. */
  greet?: string[];
}

export interface ShopEntry {
  item: string;
  /** Override price. Default ItemDef.buyPrice ?? price * 2. */
  price?: number;
  /** Units per day (omit = unlimited). */
  stock?: number;
  when?: Condition;
}

export interface SkillDef {
  /** 'farming' | 'foraging' | 'fishing' | 'mining' | 'combat' | 'teacraft'. */
  id: string;
  name: string;
  description: string;
  /** Total xp needed for level i+1 (10 levels). */
  xp: number[];
  /** Perks per level: free-form effect ids handled by the owning systems, plus display text. */
  levels: { level: number; text: string; perk?: string; recipes?: string[] }[];
}
