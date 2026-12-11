/**
 * Fruit-tree saplings and their fruit. The TreeDefs (src/content/trees/fruit.ts) are built from FRUIT_TREES below.
 * Owner: farmdata. Balance: docs/design/economy.md §4.
 */
import type { ItemDef } from '@/core/schema';
import type { Season } from '@/core/types';

export interface FruitTreeRow {
  /** Tree id; sapling item = `<id>_sapling`; fruit item = `fruit.id`. */
  id: string;
  name: string;
  season: Season;
  saplingBuy: number;
  saplingDesc: string;
  fruit: { id: string; name: string; price: number; desc: string; tags: string[]; energy: number };
  /** Extra shake drop (mulberry leaves for silk moths). */
  shake?: { item: string; chance: number };
}

export const FRUIT_TREES: FruitTreeRow[] = [
  {
    id: 'plum', name: 'Mist Plum', season: 'spring', saplingBuy: 900,
    saplingDesc: 'A whip-thin sapling whose bark smells of almonds where the label string has rubbed it.',
    fruit: { id: 'plum', name: 'Mist Plum', price: 70, tags: ['fruit', 'sour'], energy: 30,
      desc: 'A small green-gold plum with a dusty bloom and a sourness that makes your jaw ache happily.' },
  },
  {
    id: 'mulberry', name: 'White Mulberry', season: 'summer', saplingBuy: 600,
    saplingDesc: 'A leafy sapling with big, glossy, lobed leaves that silk moths would happily eat whole.',
    fruit: { id: 'mulberry', name: 'Mulberry', price: 40, tags: ['fruit', 'berry', 'sweet'], energy: 18,
      desc: 'A long, soft berry that leaves purple fingerprints on everything you touch afterwards.' },
    shake: { item: 'mulberry_leaves', chance: 0.6 },
  },
  {
    id: 'hill_pear', name: 'Hill Pear', season: 'summer', saplingBuy: 1000,
    saplingDesc: 'A straight-backed sapling with a single wrapped graft knot near its base.',
    fruit: { id: 'hill_pear', name: 'Hill Pear', price: 75, tags: ['fruit', 'sweet'], energy: 32,
      desc: 'A round, speckled pear that bursts with cold juice and crunches like an apple.' },
  },
  {
    id: 'persimmon', name: 'Persimmon', season: 'autumn', saplingBuy: 1100,
    saplingDesc: 'A slow-looking sapling with leathery leaves that turn the colour of a lantern flame in the cold.',
    fruit: { id: 'persimmon', name: 'Persimmon', price: 80, tags: ['fruit', 'sweet'], energy: 34,
      desc: 'A glossy orange fruit with a four-petalled cap, honey-sweet once it softens to jelly.' },
  },
  {
    id: 'sweet_chestnut', name: 'Sweet Chestnut', season: 'autumn', saplingBuy: 800,
    saplingDesc: 'A sturdy sapling with long, saw-toothed leaves and a whiff of sweet bark.',
    fruit: { id: 'sweet_chestnut', name: 'Sweet Chestnut', price: 60, tags: ['nut', 'sweet'], energy: 20,
      desc: 'A fat orchard chestnut, twice the size of a wild one, that splits and steams when roasted.' },
  },
  {
    id: 'sunfruit', name: 'Sunfruit', season: 'winter', saplingBuy: 1400,
    saplingDesc: 'A thorny little citrus sapling whose leaves smell bright and sharp when crushed.',
    fruit: { id: 'sunfruit', name: 'Sunfruit', price: 90, tags: ['fruit', 'sour', 'citrus'], energy: 20,
      desc: 'A knobbly yellow citrus too sour to eat, with a perfume that fills a cold kitchen.' },
  },
];

const items: ItemDef[] = FRUIT_TREES.flatMap((t): ItemDef[] => [
  {
    id: `${t.id}_sapling`, name: `${t.name} Sapling`, description: t.saplingDesc, category: 'sapling',
    price: Math.floor(t.saplingBuy / 2), buyPrice: t.saplingBuy, tags: ['sapling', 'fruit_tree', `season.${t.season}`],
  },
  {
    id: t.fruit.id, name: t.fruit.name, description: t.fruit.desc, category: 'crop', price: t.fruit.price, quality: true,
    tags: ['crop', 'orchard', ...t.fruit.tags, `season.${t.season}`],
    edible: { energy: t.fruit.energy, health: Math.round(t.fruit.energy * 0.4) },
  },
]);

export default items;
