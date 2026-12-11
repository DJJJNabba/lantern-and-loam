/**
 * The eight farm animals (GDD §7). Sold by Bram at High Pasture. Owner: farmdata.
 * Products/feed: src/content/items/farm_animal.ts. Payback periods: docs/design/economy.md §6.
 *
 * Deluxe rule (for the ranching system): once affection is high, each product roll becomes the deluxe product with
 * chance = affection fraction × 0.5 (so at most 50%). Grazing animals eat nothing on fair days outside.
 */
import type { AnimalDef } from '@/core/schema';

export default [
  {
    id: 'hen', name: 'Hen', home: 'coop', price: 620, matureDays: 3, product: 'hen_egg', deluxeProduct: 'double_yolk_egg',
    productDays: 1, collect: 'hand', feed: 'grain_mash', grazes: true, sound: 'animal.hen',
    description: 'A round russet hen who mutters to herself while she scratches.',
  },
  {
    id: 'duck', name: 'Paddy Duck', home: 'coop', price: 620, matureDays: 4, product: 'duck_egg', deluxeProduct: 'duck_down',
    productDays: 2, collect: 'hand', feed: 'grain_mash', grazes: true, sound: 'animal.duck',
    description: 'A brown-and-white duck who patrols the paddies for snails, tail wagging at every catch.',
  },
  {
    id: 'angora_rabbit', name: 'Angora Rabbit', home: 'coop', price: 1300, matureDays: 6, product: 'angora_wool',
    deluxeProduct: 'cloud_angora', productDays: 3, collect: 'shears', feed: 'grain_mash', grazes: true, sound: 'animal.rabbit',
    description: 'A rabbit so fluffy that its eyes and nose are the only proof it has a face.',
  },
  {
    id: 'goat', name: 'Mountain Goat', home: 'barn', price: 1050, matureDays: 5, product: 'goat_milk',
    deluxeProduct: 'rich_goat_milk', productDays: 2, collect: 'pail', feed: 'hay', grazes: true, sound: 'animal.goat',
    description: 'A sure-footed white goat with amber eyes who will climb anything, including you.',
  },
  {
    id: 'shaggy_cow', name: 'Shaggy Cow', home: 'barn', price: 1300, matureDays: 5, product: 'milk',
    deluxeProduct: 'cream_top_milk', productDays: 1, collect: 'pail', feed: 'hay', grazes: true, sound: 'animal.cow',
    description: 'A short, gentle cow with a russet fringe over her eyes and a coat that steams on cold mornings.',
  },
  {
    id: 'bee_colony', name: 'Bee Colony', home: 'hive', price: 380, matureDays: 7, product: 'wild_honey',
    deluxeProduct: 'comb_honey', productDays: 4, collect: 'hand', feed: 'bee_syrup', sound: 'animal.bees',
    description: 'A humming colony of small dark mountain bees that smell of warm wax.',
  },
  {
    id: 'silk_moth', name: 'Silk Moth Tray', home: 'silkhouse', price: 520, matureDays: 7, product: 'silk_cocoon',
    deluxeProduct: 'moonsilk_cocoon', productDays: 3, collect: 'hand', feed: 'mulberry_leaves', sound: 'animal.moth',
    description: 'A shallow tray of cream-white moths and their caterpillars, rustling like rain on paper.',
  },
  {
    id: 'koi', name: 'Koi', home: 'pond', price: 480, matureDays: 7, product: 'koi_scale', deluxeProduct: 'koi_pearl',
    productDays: 2, collect: 'hand', feed: 'koi_pellets', sound: 'animal.koi',
    description: 'A slow orange-and-white koi that rises to your shadow and mouths at the surface.',
  },
] satisfies AnimalDef[];
