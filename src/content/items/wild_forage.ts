/**
 * Wild forage items. Spawn rules: src/content/forage/*.ts. Nuts live in wild_trees.ts. Owner: wilddata.
 * Every forage item: quality true, tag 'forage', a food-group tag, season.* and region.* tags.
 */
import type { ItemDef } from '@/core/schema';

type F = Omit<ItemDef, 'category' | 'quality'> & { category?: ItemDef['category'] };
const forage = (d: F): ItemDef => ({ category: 'forage', quality: true, ...d, tags: ['forage', ...(d.tags ?? [])] });

export default [
  // ── Spring ──
  forage({
    id: 'bamboo_shoot', name: 'Bamboo Shoot', price: 35, edible: { energy: 12 },
    tags: ['vegetable', 'season.spring', 'region.grove'],
    description: 'A fat, furry-sheathed shoot that smells of wet earth and sweet corn when peeled.',
  }),
  forage({
    id: 'fiddlehead', name: 'Fiddlehead', price: 25, edible: { energy: 10 },
    tags: ['vegetable', 'season.spring', 'region.forest', 'region.lake'],
    description: 'A tight green curl of young fern, still wearing flakes of brown papery skin.',
  }),
  forage({
    id: 'hollow_leek', name: 'Hollow Leek', price: 20, edible: { energy: 10 },
    tags: ['vegetable', 'allium', 'spicy', 'season.spring', 'region.forest', 'region.village', 'region.farm'],
    description: 'A slender wild leek with a hollow stem that squeaks and smells of garlic when bent.',
  }),
  forage({
    id: 'terrace_violet', name: 'Terrace Violet', category: 'flower', price: 30,
    tags: ['flower', 'season.spring', 'region.farm', 'region.village', 'region.pasture'],
    description: 'A tiny violet that grows from the cracks of old terrace walls and smells of powdered sugar.',
  }),
  forage({
    id: 'mist_sorrel', name: 'Mist Sorrel', price: 40, edible: { energy: 8 },
    tags: ['herb', 'sour', 'weather.mist', 'spirit', 'season.spring', 'season.summer', 'region.pasture', 'region.ruins'],
    description: 'Its arrow-shaped leaves taste sharp as a lemon rind and are always beaded with mist.',
  }),
  forage({
    id: 'bank_parsley', name: 'Bank Parsley', price: 18, edible: { energy: 6 },
    tags: ['herb', 'season.spring', 'season.summer', 'region.paddies', 'region.village'],
    description: 'A frilly paddy-bank herb with a clean, peppery smell that clings to your fingers.',
  }),
  forage({
    id: 'kettle_orchid', name: 'Kettle Orchid', category: 'flower', price: 70,
    tags: ['flower', 'warm', 'season.spring', 'season.summer', 'region.springs'],
    description: 'A waxy white orchid that only grows in the steam of the springs and is warm to the touch.',
  }),
  forage({
    id: 'wardwort', name: 'Wardwort', price: 45, edible: { energy: 4, health: 10 },
    tags: ['herb', 'medicinal', 'season.spring', 'season.summer', 'season.autumn', 'region.ruins', 'region.forest'],
    description: 'A grey-leaved herb the shrine keepers hang in doorways; crushed, it smells like old incense.',
  }),
  forage({
    id: 'dewcap', name: 'Dewcap', price: 60, edible: { energy: 12 },
    tags: ['mushroom', 'weather.mist', 'spirit', 'rare', 'season.spring', 'season.summer', 'season.autumn',
      'region.forest', 'region.grove', 'region.ruins'],
    description: 'A pale blue-grey mushroom whose cap holds a single bead of dew, even at noon.',
  }),
  forage({
    id: 'mistmote_lichen', name: 'Mistmote Lichen', price: 75,
    tags: ['lichen', 'weather.mist', 'spirit', 'rare', 'season.spring', 'season.summer', 'season.autumn', 'season.winter',
      'region.ruins', 'region.pass', 'region.forest'],
    description: 'A silver-green lichen that sheds tiny glittering motes when the mist touches it.',
  }),

  // ── Summer ──
  forage({
    id: 'hillbramble_berry', name: 'Hillbramble Berry', price: 22, edible: { energy: 12 },
    tags: ['fruit', 'berry', 'sweet', 'season.summer', 'region.pasture', 'region.farm', 'region.village'],
    description: 'A dark purple berry so ripe it stains your fingers before you can eat it.',
  }),
  forage({
    id: 'brookmint', name: 'Brookmint', price: 24, edible: { energy: 6 },
    tags: ['herb', 'season.summer', 'region.village', 'region.forest', 'region.lake'],
    description: 'A streamside mint whose square stems leave a cold, bright smell on your hands.',
  }),
  forage({
    id: 'skybell_lily', name: 'Skybell Lily', category: 'flower', price: 45,
    tags: ['flower', 'season.summer', 'region.pasture'],
    description: 'A nodding blue lily that rings faintly, like a far-off bell, when the wind shakes it.',
  }),
  forage({
    id: 'glimmerfern', name: 'Glimmerfern', price: 55,
    tags: ['herb', 'night', 'spirit', 'season.summer', 'region.forest', 'region.grove'],
    description: 'A fern whose fronds glow a soft sea-green after dark and fade to plain green at dawn.',
  }),
  forage({
    id: 'apricot_cap', name: 'Apricot Cap', price: 40, edible: { energy: 14 },
    tags: ['mushroom', 'weather.rain', 'season.summer', 'season.autumn', 'region.forest'],
    description: 'A frilled orange mushroom that smells, surprisingly, of ripe apricots.',
  }),
  forage({
    id: 'goatsthyme', name: 'Goatsthyme', price: 20, edible: { energy: 4 },
    tags: ['herb', 'season.spring', 'season.summer', 'season.autumn', 'region.pasture'],
    description: 'A low, woolly herb the goats graze around, releasing a warm resinous smell underfoot.',
  }),
  forage({
    id: 'cloudstar', name: 'Cloudstar', category: 'flower', price: 90,
    tags: ['flower', 'rare', 'season.summer', 'season.autumn', 'region.pass'],
    description: 'A white star-shaped flower with felted petals that feel like a lamb\'s ear.',
  }),

  // ── Autumn ──
  forage({
    id: 'russet_bolete', name: 'Russet Bolete', price: 45, edible: { energy: 16 },
    tags: ['mushroom', 'season.autumn', 'region.forest', 'region.grove'],
    description: 'A stout brown mushroom with a spongy underside that bruises blue where you press it.',
  }),
  forage({
    id: 'climbing_grape', name: 'Climbing Grape', price: 28, edible: { energy: 12 },
    tags: ['fruit', 'sweet', 'season.autumn', 'region.forest', 'region.lake', 'region.village'],
    description: 'A small, dusty-blue wild grape, more seed than flesh, with a sharp sweetness that makes you squint.',
  }),
  forage({
    id: 'thornhip', name: 'Thornhip', price: 26, edible: { energy: 6 },
    tags: ['fruit', 'sour', 'season.autumn', 'season.winter', 'region.pasture', 'region.pass'],
    description: 'A glossy scarlet hip that wrinkles after the first frost and tastes faintly of plum.',
  }),
  forage({
    id: 'ember_leaf', name: 'Ember Leaf', category: 'misc', price: 12,
    tags: ['leaf', 'decor', 'season.autumn', 'region.forest', 'region.village', 'region.farm'],
    description: 'A maple leaf so red it looks lit from inside when you hold it to the sun.',
  }),
  forage({
    id: 'ditch_caltrop', name: 'Ditch Caltrop', price: 32, edible: { energy: 10 },
    tags: ['vegetable', 'nut', 'season.autumn', 'region.paddies'],
    description: 'A horned black water-nut with a white, crunchy heart that tastes like raw chestnut.',
  }),

  // ── Winter ──
  forage({
    id: 'snowroot', name: 'Snowroot', price: 40, edible: { energy: 18 },
    tags: ['vegetable', 'root', 'season.winter', 'region.farm', 'region.forest', 'region.pasture'],
    description: 'A knobbly white root, dug from frozen soil, that grows sweeter the colder it gets.',
  }),
  forage({
    id: 'frostcress', name: 'Frostcress', price: 30, edible: { energy: 8 },
    tags: ['vegetable', 'herb', 'season.winter', 'region.springs', 'region.lake'],
    description: 'Peppery cress that grows where warm water meets ice, crisp with tiny frost needles.',
  }),
  forage({
    id: 'rimecap', name: 'Rimecap', price: 55, edible: { energy: 14 },
    tags: ['mushroom', 'season.winter', 'region.forest', 'region.grove'],
    description: 'A velvet-stemmed winter mushroom whose orange cap wears a crust of frost like sugar.',
  }),
  forage({
    id: 'hushberry', name: 'Hushberry', price: 35, edible: { energy: 10 },
    tags: ['fruit', 'berry', 'season.winter', 'region.forest', 'region.pass'],
    description: 'A waxy white berry that crunches like snow and tastes of cold pear.',
  }),

  // ── Hot springs (all year) ──
  forage({
    id: 'spring_cress', name: 'Spring Cress', price: 28, edible: { energy: 8 },
    tags: ['vegetable', 'herb', 'warm', 'season.spring', 'season.summer', 'season.autumn', 'season.winter', 'region.springs'],
    description: 'Bright watercress grown lush in the warm runoff, its stems still warm when picked.',
  }),
  forage({
    id: 'spring_salt', name: 'Spring Salt', price: 50,
    tags: ['mineral_salt', 'seasoning', 'season.spring', 'season.summer', 'season.autumn', 'season.winter', 'region.springs'],
    description: 'A pale crust of mineral salt scraped from the spring rocks, tasting faintly of iron.',
  }),

  // ── Spirit Glade (mist only) ──
  forage({
    id: 'veilbloom', name: 'Veilbloom', category: 'flower', price: 200,
    tags: ['flower', 'spirit', 'rare', 'weather.mist', 'season.spring', 'season.summer', 'season.autumn', 'season.winter',
      'region.spirit_glade'],
    description: 'A silver flower whose petals give off a cold, steady light like a lantern behind paper.',
  }),
];
