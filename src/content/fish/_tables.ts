/**
 * Non-rod catch tables for the fishing system: bamboo fish-trap catches and junk.
 * Imported (not registered; '_' prefix). Items are derived in src/content/items/wild_fishing.ts.
 * Owner: wilddata. See docs/design/wilds.md §Traps and junk.
 */
import type { ItemDef } from '@/core/schema';

export interface CatchRow {
  id: string;
  name: string;
  description: string;
  price: number;
  /** Water kinds the row can come from (same ids as FishDef.waters). */
  waters: string[];
  /** Relative weight inside its table for that water. */
  weight: number;
}

/**
 * Bamboo fish-trap catches. A baited trap sitting in water of kind W rolls once per morning over the rows whose
 * `waters` include W (weights relative). Unbaited traps have a 50 % chance of rolling junk instead.
 */
export const TRAP_TABLE: CatchRow[] = [
  { id: 'stream_snail', name: 'Stream Snail', waters: ['river'], weight: 10, price: 12,
    description: 'Its striped shell is cold from the current and fits neatly on a thumbnail.' },
  { id: 'stone_crayfish', name: 'Stone Crayfish', waters: ['river', 'lake'], weight: 8, price: 28,
    description: 'It clicks its blue-tipped claws at you with tiny, furious dignity.' },
  { id: 'bank_crab', name: 'Bank Crab', waters: ['river', 'paddy'], weight: 6, price: 30,
    description: 'A mud-brown crab with one claw much larger, which it holds up like a lantern.' },
  { id: 'glass_shrimp', name: 'Glass Shrimp', waters: ['lake', 'pond'], weight: 10, price: 14,
    description: 'So clear you can see the green meal of pondweed inside it.' },
  { id: 'tarn_mussel', name: 'Tarn Mussel', waters: ['lake', 'tarn_deep'], weight: 7, price: 22,
    description: 'Its blue-black shell is lined inside with a rainbow sheen like oil on a puddle.' },
  { id: 'paddy_snail', name: 'Paddy Snail', waters: ['paddy', 'pond'], weight: 10, price: 10,
    description: 'A round brown snail that smells of warm silt and rice stalks.' },
  { id: 'steam_shrimp', name: 'Steam Shrimp', waters: ['spring'], weight: 10, price: 26,
    description: 'Its shell has already blushed pink from the heat of the spring it lives in.' },
  { id: 'blind_crayfish', name: 'Blind Crayfish', waters: ['cave'], weight: 10, price: 48,
    description: 'Ghost-white and eyeless, it feels its way across your palm with long, trembling feelers.' },
];

/**
 * Junk: rolled by the rod on a failed/weak bite (suggest 8 % base, -1 % per fishing level, min 2 %) and by unbaited
 * traps. `waters: ['any']` matches every water kind.
 */
export const JUNK_TABLE: CatchRow[] = [
  { id: 'driftwood', name: 'Driftwood', waters: ['river', 'lake', 'tarn_deep'], weight: 10, price: 3,
    description: 'Silver-grey and smooth as bone, it still smells faintly of the lake.' },
  { id: 'waterlogged_sandal', name: 'Waterlogged Sandal', waters: ['any'], weight: 8, price: 0,
    description: 'A straw sandal so soaked it squelches when you squeeze the strap.' },
  { id: 'tangled_line', name: 'Tangled Line', waters: ['any'], weight: 8, price: 0,
    description: 'A bird\'s nest of old fishing line with a single rusted hook winking in the middle.' },
  { id: 'cracked_teacup', name: 'Cracked Teacup', waters: ['river', 'lake', 'pond'], weight: 5, price: 1,
    description: 'A glazed cup with a hairline crack and a little snail living inside.' },
  { id: 'soggy_lantern_paper', name: 'Soggy Lantern Paper', waters: ['river', 'lake'], weight: 6, price: 0,
    description: 'Red paper from a floating lantern, gone soft as wet petals.' },
  { id: 'clump_of_pondweed', name: 'Clump of Pondweed', waters: ['pond', 'paddy', 'lake', 'spring'], weight: 8, price: 1,
    description: 'A dripping green wad that smells strongly of frog.' },
];

export function catchItem(r: CatchRow, kind: 'trap' | 'junk'): ItemDef {
  const tags = kind === 'trap' ? ['trap_catch'] : ['junk'];
  for (const w of r.waters) if (w !== 'any') tags.push(`water.${w}`);
  const item: ItemDef = {
    id: r.id, name: r.name, description: r.description, category: kind === 'trap' ? 'fish' : 'misc', price: r.price,
    tags,
  };
  if (kind === 'trap') item.quality = true;
  return item;
}
