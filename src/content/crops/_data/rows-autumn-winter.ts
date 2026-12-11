/** Lanternfall (autumn) and Stillsnow (winter) crops. Winter field crops are frost-hardy. See docs/design/economy.md §2. */
import type { CropRow } from './row';

export const AUTUMN_ROWS: CropRow[] = [
  {
    id: 'sweet_potato', name: 'Sweet Potato', kind: 'field', seasons: ['autumn'], stages: [3, 3, 3, 2],
    yield: { min: 2, max: 4 }, seedBuy: 40, sell: 32, tags: ['vegetable', 'root', 'sweet'],
    desc: 'A dusty red tuber that turns orange and syrupy at the edges when roasted in embers.',
    seedName: 'Sweet Potato Slips', seedDesc: 'Rooted vine cuttings with heart-shaped leaves already unfurling.',
  },
  {
    id: 'squash', name: 'Hearth Squash', kind: 'field', seasons: ['autumn'], stages: [3, 3, 4, 3],
    seedBuy: 120, sell: 300, tags: ['vegetable', 'sweet'],
    desc: 'A squat, ribbed squash with dark green skin, as heavy in your arms as a sleeping cat.',
    seedName: 'Hearth Squash Seeds', seedDesc: 'Plump white seeds with a thin green rim, still slippery from the pulp.',
    lore: 'Kettlewick families keep one hearth squash on the windowsill until the Long Night, for luck.',
  },
  {
    id: 'daikon', name: 'Snow Daikon', kind: 'field', seasons: ['autumn', 'winter'], stages: [2, 3, 3, 2],
    seedBuy: 40, sell: 80, tags: ['vegetable', 'root'],
    desc: 'A long white radish standing half out of the soil, cold and clean as a candle.',
    seedName: 'Snow Daikon Seeds', seedDesc: 'Rough brown seeds that smell like pepper when bruised.',
  },
  {
    id: 'chrysanthemum', name: 'Chrysanthemum', kind: 'field', seasons: ['autumn'], stages: [2, 3, 3, 2],
    seedBuy: 50, sell: 95, category: 'flower', tags: ['flower', 'herb'],
    desc: 'A tight golden bloom with a bitter, clean smell that clings to your fingers all afternoon.',
    seedName: 'Chrysanthemum Seeds', seedDesc: 'Thin, ribbed seeds like slivers of dried grass.',
  },
  {
    id: 'red_bean', name: 'Ruby Bean', kind: 'field', seasons: ['autumn'], stages: [3, 3, 3, 3], regrow: 4,
    yield: { min: 2, max: 3 }, seedBuy: 60, sell: 18, tags: ['bean', 'sweet'], eat: false,
    desc: 'Small glossy beans the colour of a dark garnet, each with a thin white stripe.',
    seedName: 'Ruby Bean Seeds', seedDesc: 'Oddly heavy little beans that click like beads on a string.',
  },
  {
    id: 'black_rice', name: 'Ink Rice', kind: 'paddy', seasons: ['autumn'], stages: [3, 4, 3, 3], harvest: 'sickle',
    yield: { min: 2, max: 3 }, seedBuy: 60, sell: 45, tags: ['grain', 'rice'], eat: false,
    desc: 'Long grains so dark they stain the rinse water violet.',
    seedName: 'Ink Rice Seedlings', seedDesc: 'Shoots with purple-flushed stems, as if ink had crept up them.',
  },
  {
    id: 'leek', name: 'Frost Leek', kind: 'field', seasons: ['autumn', 'winter'], stages: [3, 3, 3, 3],
    seedBuy: 50, sell: 120, tags: ['vegetable', 'allium', 'savory'],
    desc: 'A thick blue-green leek that tastes a little sweeter after every frost.',
    seedName: 'Frost Leek Seeds', seedDesc: 'Black, wedge-shaped seeds with a faint smell of onion.',
  },
  {
    id: 'taro', name: 'Taro', kind: 'paddy', seasons: ['summer', 'autumn'], stages: [4, 5, 5, 4],
    yield: { min: 2, max: 3 }, seedBuy: 70, sell: 55, tags: ['vegetable', 'root'],
    desc: 'A hairy brown corm with lilac-flecked flesh that turns creamy when simmered.',
    seedName: 'Taro Corms', seedDesc: 'Hairy little corms with a pink bud pushing up at the crown.',
  },
  {
    id: 'carrot', name: 'Russet Carrot', kind: 'field', seasons: ['autumn'], stages: [2, 2, 2, 2],
    seedBuy: 25, sell: 55, tags: ['vegetable', 'root', 'sweet'],
    desc: 'A short red-orange carrot whose feathery top smells sharply green.',
    seedName: 'Russet Carrot Seeds', seedDesc: 'Fuzzy, bristled seeds that cling to wool and cloth.',
  },
];

export const WINTER_ROWS: CropRow[] = [
  {
    id: 'kale', name: 'Frostleaf Kale', kind: 'field', seasons: ['winter'], stages: [2, 2, 3], regrow: 4,
    seedBuy: 60, sell: 30, tags: ['vegetable', 'greens'],
    desc: 'Crinkled leaves rimmed with frost that crackle when you fold them.',
    seedName: 'Frostleaf Kale Seeds', seedDesc: 'Small blue-grey seeds that feel cold even from a warm pocket.',
  },
  {
    id: 'turnip', name: 'Stillsnow Turnip', kind: 'field', seasons: ['winter'], stages: [1, 2, 2],
    seedBuy: 20, sell: 38, tags: ['vegetable', 'root'],
    desc: 'A round white turnip with a purple shoulder, chilly and crisp as the morning.',
    seedName: 'Stillsnow Turnip Seeds', seedDesc: 'Reddish seeds that bounce when spilled on a hard floor.',
  },
  {
    id: 'enoki', name: 'Frost Enoki', kind: 'log', seasons: ['winter'], stages: [3, 3, 2], regrow: 4,
    yield: { min: 1, max: 2 }, mist: 0.3, seedBuy: 110, sell: 35, tags: ['mushroom'],
    desc: 'A cluster of long pale stems with pinhead caps that squeak against each other.',
    seedName: 'Frost Enoki Spawn', seedDesc: 'A cold jar of spawn that fogs up the moment you bring it indoors.',
  },
];
