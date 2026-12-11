/**
 * One row of the farm crop table = the CropDef + its seed ItemDef + its produce ItemDef.
 * Single source of truth: `src/content/crops/*.ts` build CropDefs from these rows and
 * `src/content/items/farm_crops.ts` builds the items. Owner: farmdata. Balance model: docs/design/economy.md.
 *
 * This directory starts with '_' so the content loader ignores it.
 */
import type { CropDef, ItemDef } from '@/core/schema';
import type { Season } from '@/core/types';

export interface CropRow {
  /** Crop id (also the produce item id unless `produce` is set). Seed id is always `<id>_seeds`. */
  id: string;
  /** Display name of the plant / produce. */
  name: string;
  /** Produce item id when it differs from the crop id (lotus -> lotus_root). */
  produce?: string;
  /** Produce item name when it differs from `name`. */
  produceName?: string;
  /** Produce description: one sentence, one specific sensory detail. */
  desc: string;
  seedName: string;
  seedDesc: string;
  seasons: Season[];
  stages: number[];
  regrow?: number;
  yield?: { min: number; max: number; extraChance?: number };
  kind: CropDef['kind'];
  /** Default: field/trellis 'daily', paddy 'flooded', bush/log 'none'. */
  water?: CropDef['water'];
  mist?: number;
  /** Default 'hand'. */
  harvest?: CropDef['harvest'];
  /** Shop price of one seed. Seed sell price = floor(seedBuy / 2). */
  seedBuy: number;
  /** Base sell price of one produce item (plain quality). */
  sell: number;
  /** Produce item category. Default 'crop'. */
  category?: 'crop' | 'flower' | 'tea';
  /** Produce tags (season tags and 'crop' are added automatically). */
  tags: string[];
  /** Energy when eaten; false = not edible. Default: derived from price for vegetables/fruit/mushrooms. */
  eat?: number | false;
  /** Optional buffs when eaten. */
  buffs?: NonNullable<ItemDef['edible']>['buffs'];
  /** Almanac lore line. */
  lore?: string;
  /** Override farming xp per harvest. */
  xp?: number;
  /** Extra crop tags (e.g. 'glasshouse_only', 'needs_light'). */
  cropTags?: string[];
  /** Reuse another crop's sprite sheet (same stage count) / another seed's icon. Default `crop.<id>` / `item.<seed>`. */
  sprite?: string;
  seedSprite?: string;
  /** The produce item is defined by another row (a second way to grow it): only the seed item is generated. */
  sharesProduce?: boolean;
}

const DEFAULT_WATER: Record<CropDef['kind'], CropDef['water']> = {
  field: 'daily', trellis: 'daily', paddy: 'flooded', bush: 'none', log: 'none',
};

const EDIBLE_TAGS = ['vegetable', 'fruit', 'mushroom', 'berry'];

export const seedId = (row: CropRow): string => `${row.id}_seeds`;
export const produceId = (row: CropRow): string => row.produce ?? row.id;
export const seasonTags = (seasons: readonly Season[]): string[] => seasons.map((s) => `season.${s}`);

/** Farming xp per harvest: grows with value, smaller for regrowing crops. */
export function xpFor(row: CropRow): number {
  if (row.xp != null) return row.xp;
  const base = Math.sqrt(row.sell) * 1.1;
  return Math.max(2, Math.round(row.regrow ? base * 0.6 : base));
}

export function cropDef(row: CropRow): CropDef {
  const def: CropDef = {
    id: row.id,
    name: row.name,
    seed: seedId(row),
    produce: produceId(row),
    seasons: [...row.seasons],
    stages: [...row.stages],
    kind: row.kind,
    water: row.water ?? DEFAULT_WATER[row.kind],
    harvest: row.harvest ?? 'hand',
    xp: xpFor(row),
    tags: [row.kind, ...(row.cropTags ?? []), ...row.tags.filter((t) => t === 'rare' || t === 'spirit')],
  };
  if (row.sprite) def.sprite = row.sprite;
  if (row.regrow) def.regrowDays = row.regrow;
  if (row.yield) def.yield = { ...row.yield };
  if (row.mist) def.mist = row.mist;
  return def;
}

export function cropItems(row: CropRow): ItemDef[] {
  const st = seasonTags(row.seasons);
  const kindTag = row.kind === 'paddy' ? ['paddy'] : row.kind === 'log' ? ['log'] : row.kind === 'bush' ? ['bush'] : [];
  const seed: ItemDef = {
    id: seedId(row),
    name: row.seedName,
    description: row.seedDesc,
    category: 'seed',
    // Never worth more than 40% of one produce, so the seed sorter cannot mint money.
    price: Math.max(1, Math.min(Math.floor(row.seedBuy / 2), Math.floor(row.sell * 0.4))),
    buyPrice: row.seedBuy,
    tags: ['seed', ...kindTag, ...st, ...row.tags.filter((t) => t === 'rare' || t === 'spirit' || t === 'tea_leaf' || t === 'glasshouse_only')],
    plants: row.id,
    ...(row.seedSprite ? { sprite: row.seedSprite } : {}),
  };
  if (row.sharesProduce) return [seed];
  const eatTag = row.tags.some((t) => EDIBLE_TAGS.includes(t));
  const energy = row.eat === false ? 0 : row.eat ?? (eatTag ? Math.min(120, Math.round(8 + row.sell * 0.45)) : 0);
  const produce: ItemDef = {
    id: produceId(row),
    name: row.produceName ?? row.name,
    description: row.desc,
    category: row.category ?? 'crop',
    price: row.sell,
    quality: true,
    tags: ['crop', ...row.tags, ...kindTag, ...st, ...(row.mist && row.mist >= 0.5 ? ['mist'] : [])],
  };
  if (energy > 0) produce.edible = { energy, health: Math.round(energy * 0.4), ...(row.buffs ? { buffs: row.buffs } : {}) };
  if (row.lore) produce.lore = row.lore;
  return [seed, produce];
}

/** Total days from planting to the first harvest. */
export const daysToFirst = (row: { stages: number[] }): number => row.stages.reduce((a, b) => a + b, 0);
