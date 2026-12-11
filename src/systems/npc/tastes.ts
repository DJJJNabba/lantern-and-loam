/**
 * Gift taste resolution. `NpcDef.gifts` selectors: item ids, 'tag:<tag>', 'category:<cat>'.
 * Precedence: exact ids beat tags, tags beat categories; within a kind: love > hate > like > dislike.
 *
 * PROVISIONAL: until the cast data fills `NpcDef.gifts`, tastes come from PROVISIONAL (a rough reading of each
 * villager's *Gifts* notes in docs/design/cast.md mapped onto today's item tags) layered over UNIVERSAL rules.
 * Once a villager's file has `gifts`, only that data (plus the universal rules for unlisted items) is used.
 */
import type { ItemDef } from '@/core/schema';
import type { Taste } from './types';

export type GiftTable = { love?: string[]; like?: string[]; dislike?: string[]; hate?: string[] };

const ORDER: Exclude<Taste, 'neutral'>[] = ['love', 'hate', 'like', 'dislike'];

/** Items that cannot be given at all. */
export function isGiftable(def: ItemDef | null | undefined): boolean {
  if (!def) return false;
  if (def.tool || def.weapon) return false;
  if (def.category === 'tool' || def.category === 'weapon' || def.category === 'key') return false;
  return true;
}

function kindOf(sel: string): 0 | 1 | 2 {
  return sel.startsWith('tag:') ? 1 : sel.startsWith('category:') ? 2 : 0;
}

export function matches(sel: string, item: ItemDef): boolean {
  if (sel.startsWith('tag:')) return (item.tags ?? []).includes(sel.slice(4));
  if (sel.startsWith('category:')) return item.category === sel.slice(9);
  return item.id === sel;
}

/** Taste from one table, or null when nothing matches. */
export function tasteFrom(table: GiftTable | undefined, item: ItemDef): Taste | null {
  if (!table) return null;
  for (const k of [0, 1, 2] as const) {
    for (const t of ORDER) for (const sel of table[t] ?? []) if (kindOf(sel) === k && matches(sel, item)) return t;
  }
  return null;
}

/** Rules for every villager (lowest precedence). */
export const UNIVERSAL: GiftTable = {
  love: ['tag:legendary', 'category:gem'],
  like: ['category:cooked', 'category:tea', 'category:artisan', 'category:flower', 'tag:fruit', 'tag:sweet', 'tag:honey', 'tag:rare'],
  dislike: ['category:resource', 'category:ore', 'category:bait', 'category:fertilizer', 'category:feed', 'category:seed', 'category:sapling', 'category:craftable', 'category:furniture', 'tag:monster_part'],
  hate: ['tag:junk', 'tag:trash'],
};

/** Provisional per-villager tastes (see header). */
export const PROVISIONAL: Record<string, GiftTable> = {
  wren: { love: ['tag:tea.first_flush', 'tag:tea.white', 'tag:tea.bud', 'candied_chestnuts'], like: ['tag:tea_leaf', 'rice_crackers', 'tag:paper', 'category:flower'], dislike: ['category:fish', 'tag:fried'], hate: ['tag:junk'] },
  tobin: { love: ['tag:spicy', 'tag:bun', 'category:bar'], like: ['category:ore', 'tag:grilled', 'tag:nut', 'tag:cheese'], dislike: ['category:flower', 'tag:paper', 'tag:tea.white'], hate: ['tag:pickle', 'tag:silk'] },
  sorrel: { love: ['tag:mushroom', 'tag:lichen'], like: ['category:forage', 'tag:herb', 'tag:tea.black', 'tag:resin'], dislike: ['tag:incense', 'tag:sweet'], hate: ['tag:mushroom_dish'] },
  ilka: { love: ['tag:hardwood', 'tag:cheese'], like: ['tag:stone', 'tag:clay', 'tag:soup', 'tag:tea.black', 'category:bar'], dislike: ['tag:decor', 'tag:tea.white'], hate: ['tag:moss'] },
  kesh: { love: ['tag:legendary', 'tag:eel'], like: ['category:fish', 'category:bait', 'tag:bamboo', 'tag:float'], dislike: ['tag:sweet'], hate: ['tag:junk'] },
  maribel: { love: ['tag:rare', 'tag:scroll', 'tag:noodle'], like: ['tag:vegetable', 'tag:egg', 'tag:mushroom', 'tag:spicy', 'tag:allium', 'tag:herb'], dislike: ['tag:rice', 'category:gem', 'category:ore'], hate: ['tag:junk'] },
  dorian: { love: ['category:artifact', 'tag:relic', 'tag:readable', 'tag:tea.black'], like: ['category:mineral', 'category:gem', 'tag:paper', 'rice_crackers'], dislike: ['tag:bug', 'tag:cheese', 'tag:critter'], hate: ['category:forage'] },
  lune: { love: ['tag:glow', 'tag:lantern', 'tag:lichen', 'tag:oil'], like: ['tag:paper', 'tag:silk', 'tag:night', 'tag:nut', 'tag:tea_drink'], dislike: ['tag:breakfast', 'rice_crackers'], hate: ['tag:junk'] },
  oriel: { love: ['tag:relic', 'tag:tea.dark', 'tag:readable'], like: ['category:tea', 'tag:wine', 'tag:preserve', 'tag:paper'], dislike: ['category:ore', 'tag:fritter'], hate: ['tag:junk'] },
  posy: { love: ['tag:tea.oolong', 'tag:tea_leaf', 'sweet_bean_buns'], like: ['category:tea', 'category:flower', 'tag:honey', 'tag:rice_cake', 'tag:wool'], dislike: ['tag:relic', 'category:mineral', 'tag:spicy'], hate: ['tag:junk'] },
  hale: { love: ['category:bar', 'tag:grilled', 'tag:tea.black'], like: ['category:ore', 'tag:fuel', 'tag:wine', 'tag:cheese', 'tag:nut'], dislike: ['category:flower', 'tag:sweet', 'tag:decor'], hate: ['tag:pickle'] },
  odessa: { love: ['tag:storage', 'tag:preserve', 'tag:tea.black'], like: ['category:crop', 'tag:egg', 'tag:honey', 'tag:paper'], dislike: ['tag:decor', 'category:ore'], hate: ['tag:junk'] },
  pim: { love: ['tag:bug', 'tag:critter', 'tag:relic', 'candied_chestnuts'], like: ['tag:sweet', 'tag:bun', 'tag:feather', 'category:mineral'], dislike: ['tag:vegetable', 'category:tea', 'tag:readable'], hate: ['tag:gourd'] },
  juno: { love: ['tag:bug', 'tag:critter'], like: ['tag:feather', 'tag:leaf', 'tag:mushroom', 'tag:honey', 'tag:berry'], dislike: ['category:gem', 'tag:spicy', 'tag:decor'], hate: ['tag:junk'] },
  fen: { love: ['tag:tea.first_flush', 'tag:lichen', 'tag:rice_cake', 'tag:scroll'], like: ['category:artisan', 'tag:spice', 'tag:dried', 'tag:fiber'], dislike: ['category:fish', 'category:flower'], hate: ['tag:junk'] },
  yew: { love: ['tag:incense', 'tag:bun'], like: ['tag:tea.green', 'tag:rice', 'tag:mushroom', 'tag:nut', 'tag:lantern'], dislike: ['tag:wine', 'tag:grilled'], hate: ['tag:relic'] },
  berto: { love: ['tag:mushroom', 'tag:wine', 'tag:scroll'], like: ['category:cooked', 'tag:egg', 'tag:dairy', 'tag:spice', 'category:flower'], dislike: ['category:ore', 'tag:stone', 'tag:rice'], hate: ['tag:junk'] },
  hollis: { love: ['tag:grilled', 'tag:nut', 'tag:tea.black', 'tag:feather'], like: ['tag:resin', 'tag:wood', 'tag:greens', 'tag:mushroom', 'tag:wool'], dislike: ['category:gem', 'tag:sweet', 'category:flower'], hate: ['category:sapling'] },
  maren: { love: ['tag:honey', 'tag:readable', 'tag:medicinal'], like: ['category:tea', 'tag:egg', 'tag:herb', 'tag:silk'], dislike: ['tag:wine', 'tag:spicy', 'tag:relic'], hate: ['category:fish'] },
  linnet: { love: ['tag:mistglass', 'tag:readable'], like: ['tag:paper', 'category:flower', 'tag:fruit', 'tag:honey', 'category:gem'], dislike: ['tag:cold', 'tag:rice'], hate: ['tag:monster_part'] },
  garrick: { love: ['tag:relic', 'tag:embershard', 'tag:wine', 'tag:spicy'], like: ['category:ore', 'category:gem', 'tag:cheese'], dislike: ['tag:vegetable', 'tag:infusion'], hate: ['tag:moss'] },
  sable: { love: ['tag:lichen', 'tag:mist', 'tag:tea.white'], like: ['category:forage', 'tag:rice_cake', 'tag:incense', 'tag:stone'], dislike: ['category:bar', 'tag:metal'], hate: ['tag:junk'] },
  bram: { love: ['tag:honey', 'tag:wool', 'tag:bread'], like: ['tag:cheese', 'tag:milk', 'tag:fruit', 'category:flower', 'tag:nut'], dislike: ['category:fish'], hate: ['tag:junk'] },
  nessa: { love: ['tag:scroll', 'tag:dried', 'tag:travel'], like: ['tag:snack', 'tag:tea_drink', 'tag:nut', 'tag:berry', 'tag:feather'], dislike: ['category:furniture', 'category:flower'], hate: ['tag:junk'] },
  anselm: { love: ['tag:rice', 'tag:wine', 'tag:trophy'], like: ['tag:grain', 'tag:egg', 'tag:pickle', 'tag:fritter'], dislike: ['category:gem'], hate: ['category:seed'] },
  thessaly: { love: ['tag:legendary', 'tag:pickle', 'tag:eel'], like: ['category:fish', 'category:bait', 'tag:wine'], dislike: ['category:flower', 'tag:pastry'], hate: ['tag:junk'] },
  ysolde: { love: ['tag:tea.dark', 'tag:tea.white'], like: ['category:tea', 'tag:silk', 'tag:rice_cake', 'category:flower'], dislike: ['tag:tea_blend', 'tag:vegetable'], hate: ['tag:junk'] },
  stellan: { love: ['category:mineral', 'tag:wine', 'tag:bun', 'tag:nut'], like: ['category:gem', 'tag:soup', 'tag:wool'], dislike: ['rice_crackers', 'tag:cold'], hate: ['tag:junk'] },
};

/** Final taste: the villager's own table (or the provisional one), then UNIVERSAL, else neutral. */
export function resolveTaste(npcId: string, gifts: GiftTable | undefined, item: ItemDef): Taste {
  const own = gifts ?? PROVISIONAL[npcId];
  return tasteFrom(own, item) ?? tasteFrom(UNIVERSAL, item) ?? 'neutral';
}
