/**
 * Item names, prices and the rich-text item description used by every tooltip / detail panel (MenuApi.describeItem).
 * Pure: takes lookups instead of the game so it is unit-testable.
 */
import type { IPlayer } from '@/core/player';
import type { ItemDef } from '@/core/schema/item';
import { QUALITY_NAMES, QUALITY_PRICE_MULT, type ItemStack } from '@/core/types';

export type ItemInfoFn = (stack: ItemStack, def: ItemDef, player: IPlayer) => string | null;

export interface DescribeCtx {
  find(id: string): ItemDef | undefined;
  player: IPlayer | null;
  infos: readonly ItemInfoFn[];
  /** Sale value of ONE item of this stack (quality applied). Default: price × quality multiplier. */
  priceOf?(stack: ItemStack): number;
  /** Report a throwing info provider (never breaks the tooltip). */
  onError?(e: unknown): void;
}

export const CATEGORY_LABEL: Readonly<Record<string, string>> = {
  seed: 'Seed', crop: 'Crop', forage: 'Forage', flower: 'Flower', fish: 'Fish', animal_product: 'Animal Product',
  artisan: 'Artisan Good', tea: 'Tea', cooked: 'Dish', ore: 'Ore', bar: 'Metal Bar', mineral: 'Mineral', gem: 'Gem',
  artifact: 'Relic', resource: 'Resource', craftable: 'Craftable', furniture: 'Furniture', tool: 'Tool', weapon: 'Weapon',
  gear: 'Gear', charm: 'Charm', bait: 'Bait', fertilizer: 'Fertiliser', feed: 'Feed', sapling: 'Sapling', book: 'Book',
  key: 'Keepsake', misc: 'Odds & Ends',
};

export const TOOL_TIERS = ['Worn', 'Copper', 'Iron', 'Silver', 'Moonsteel'] as const;

const STAT_LABEL: Readonly<Record<string, string>> = {
  speed: 'Speed', luck: 'Luck', farming: 'Farming', fishing: 'Fishing', foraging: 'Foraging', mining: 'Delving',
  delving: 'Delving', combat: 'Combat', teacraft: 'Teacraft', maxEnergy: 'Max Energy', maxHealth: 'Max Health',
  defense: 'Defence', attack: 'Attack', magnet: 'Magnetism', warmth: 'Warmth', crit: 'Crit', energy_cost: 'Stamina',
};

export function statLabel(stat: string): string {
  const k = STAT_LABEL[stat];
  if (k) return k;
  const s = stat.replace(/[_.]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "12,480" */
export function formatNumber(n: number): string {
  const v = Math.round(n);
  const s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return v < 0 ? `-${s}` : s;
}

/** Game minutes -> "1h 20m" / "45m" / "3h". */
export function formatMinutes(m: number): string {
  const t = Math.max(0, Math.round(m));
  const h = Math.floor(t / 60), mm = t % 60;
  if (h <= 0) return `${mm}m`;
  return mm ? `${h}h ${mm}m` : `${h}h`;
}

const signed = (n: number): string => (n >= 0 ? `+${n}` : `${n}`);
const fmtStat = (stat: string, n: number): string => (stat === 'crit' ? `${statLabel(stat)} ${signed(Math.round(n * 100))}%` : `${statLabel(stat)} ${signed(n)}`);

/** Display name of a stack (flavoured artisan goods use meta.of). */
export function itemName(stack: ItemStack, find: (id: string) => ItemDef | undefined): string {
  const def = find(stack.id);
  if (!def) return stack.id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const of = typeof stack.meta?.of === 'string' ? stack.meta.of : null;
  if (def.flavored && of) {
    const src = find(of);
    return def.flavored.name.replace('{0}', src?.name ?? of);
  }
  return def.name;
}

/** Default unit sale value: (flavoured) base price × quality multiplier. */
export function baseValue(stack: ItemStack, find: (id: string) => ItemDef | undefined): number {
  const def = find(stack.id);
  if (!def) return 0;
  let price = def.price;
  const of = typeof stack.meta?.of === 'string' ? stack.meta.of : null;
  if (def.flavored && of) price = Math.round((find(of)?.price ?? 0) * def.flavored.mult + def.flavored.add);
  const q = Math.max(0, Math.min(3, stack.quality ?? 0));
  return Math.floor(price * QUALITY_PRICE_MULT[q]);
}

/** Energy/health restored by eating one (quality scales it, like the players' eat handler). */
export function foodOf(def: ItemDef, quality: number | undefined): { energy: number; health: number } | null {
  const ed = def.edible;
  if (!ed) return null;
  const m = QUALITY_PRICE_MULT[Math.max(0, Math.min(3, quality ?? 0))];
  return { energy: Math.round(ed.energy * m), health: Math.round((ed.health ?? 0) * m) };
}

/**
 * Rich-text description (UI font markup). Line order: name (+quality pip), category • quality, description,
 * food, buffs, tool/weapon/gear stats, price, extra lines from `addItemInfo` providers.
 */
export function describeItem(stack: ItemStack, ctx: DescribeCtx): string {
  const def = ctx.find(stack.id);
  const name = itemName(stack, ctx.find);
  const q = Math.max(0, Math.min(3, stack.quality ?? 0));
  const lines: string[] = [];
  lines.push(`{b}${esc(name)}{/b}${q > 0 ? ` {i:ui.quality.${q}}` : ''}`);
  if (!def) {
    lines.push('{c:ink.1}Unknown item{/c}');
    return lines.join('\n');
  }
  const cat = CATEGORY_LABEL[def.category] ?? statLabel(def.category);
  lines.push(`{c:ink.1}${cat}${q > 0 ? ` • ${QUALITY_NAMES[q]}` : ''}{/c}`);
  if (def.description) lines.push(esc(def.description));
  const food = foodOf(def, stack.quality);
  if (food) {
    const parts = [`{i:ui.icon.energy} ${signed(food.energy)}`];
    if (food.health) parts.push(`{i:ui.icon.health} ${signed(food.health)}`);
    lines.push(`{c:moss.1}${parts.join('  ')}{/c}`);
    for (const b of def.edible?.buffs ?? []) lines.push(`{c:indigo.3}${fmtStat(b.stat, b.amount)} • ${formatMinutes(b.minutes)}{/c}`);
  }
  if (def.tool) {
    const t = def.tool;
    const tier = TOOL_TIERS[Math.max(0, Math.min(TOOL_TIERS.length - 1, t.tier))] ?? `Tier ${t.tier}`;
    const bits = [`${tier}`];
    if (t.energy) bits.push(`{i:ui.icon.energy} ${t.energy}`);
    if (t.charge) bits.push(`charge ${t.charge}`);
    lines.push(`{c:ink.1}${bits.join(' • ')}{/c}`);
  }
  if (def.weapon) {
    const w = def.weapon;
    lines.push(`{c:vermilion.1}{i:ui.icon.sword} ${w.damage[0]}–${w.damage[1]}{/c}{c:ink.1} • speed ${w.speed}${w.critChance ? ` • crit ${Math.round(w.critChance * 100)}%` : ''}{/c}`);
  }
  if (def.gear) {
    const g = def.gear;
    const bits: string[] = [];
    if (g.defense) bits.push(fmtStat('defense', g.defense));
    for (const [k, v] of Object.entries(g.stats ?? {})) bits.push(fmtStat(k, v));
    // the slot word only when the category line above did not already say it ("Charm / Charm", qa-ui)
    const slot = g.slot === 'hat' ? 'Hat' : g.slot === 'boots' ? 'Boots' : 'Charm';
    const parts = slot.toLowerCase() === cat.toLowerCase() ? bits : [slot, ...bits];
    if (parts.length) lines.push(`{c:indigo.3}${parts.join(' • ')}{/c}`);
    if (g.effect) lines.push(`{c:indigo.3}★ ${statLabel(g.effect)}{/c}`);
  }
  let unit = 0;
  try { unit = ctx.priceOf ? ctx.priceOf({ ...stack, qty: 1 }) : baseValue(stack, ctx.find); } catch (e) { ctx.onError?.(e); unit = baseValue(stack, ctx.find); }
  if (unit > 0) {
    const total = stack.qty > 1 ? `{c:ink.1}  (×${stack.qty} = ${formatNumber(unit * stack.qty)}){/c}` : '';
    lines.push(`{c:straw.0}{i:ui.icon.coin} ${formatNumber(unit)}{/c}${total}`);
  }
  if (ctx.player) {
    for (const fn of ctx.infos) {
      try {
        const extra = fn(stack, def, ctx.player);
        if (extra) lines.push(extra);
      } catch (e) { ctx.onError?.(e); }
    }
  }
  return lines.join('\n');
}

/** Escape stray `{` in data text so it never parses as markup. */
function esc(s: string): string { return s.replace(/\{/g, '{{'); }
