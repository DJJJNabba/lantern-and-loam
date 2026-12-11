/**
 * Glasshouse-only crops (seasons: [] + crop tag 'glasshouse_only': they grow in the glasshouse in any season and
 * nowhere else) and the three rare late-game seeds. See docs/design/economy.md §2.4.
 */
import type { CropRow } from './row';

export const GLASSHOUSE_ROWS: CropRow[] = [
  {
    id: 'goldthread_crocus', name: 'Goldthread Crocus', produce: 'saffron', produceName: 'Goldthread Saffron',
    kind: 'field', seasons: [], stages: [3, 3, 3], regrow: 6, seedBuy: 300, sell: 120,
    tags: ['herb', 'spice', 'glasshouse_only'], cropTags: ['glasshouse_only'], eat: false,
    desc: 'A pinch of red-gold threads that stain paper orange and smell of hay and honey.',
    seedName: 'Goldthread Crocus Corms', seedDesc: 'Papery-skinned corms the size of a thumbnail, wrapped in dry husk.',
  },
  {
    id: 'orchid', name: 'Paper Orchid', kind: 'field', seasons: [], stages: [5, 5, 5, 5], regrow: 7, seedBuy: 400, sell: 160,
    category: 'flower', tags: ['flower', 'glasshouse_only'], cropTags: ['glasshouse_only'],
    desc: 'A white orchid with petals so thin you can read a letter through them.',
    seedName: 'Paper Orchid Plantlet', seedDesc: 'A tiny orchid clinging to a scrap of bark, its roots silver-grey and thirsty.',
  },
];

export const RARE_ROWS: CropRow[] = [
  {
    id: 'wardenroot', name: 'Wardenroot', kind: 'field', seasons: ['spring', 'summer', 'autumn'], stages: [8, 8, 8, 8, 8],
    mist: 0.6, seedBuy: 1000, sell: 2800, tags: ['root', 'herb', 'rare', 'spirit'], eat: 120,
    buffs: [{ stat: 'maxEnergy', amount: 40, minutes: 1440 }],
    desc: 'A forked ivory root ringed with fine growth lines, warm in the hand even fresh from cold soil.',
    seedName: 'Wardenroot Seed', seedDesc: 'A single red seed wrapped in a leaf and tied with grass, as if someone meant it as a gift.',
    lore: 'The terrace-builders left a wardenroot at each lantern on the longest night of the year.',
  },
  {
    id: 'lantern_gourd', name: 'Lantern Gourd', kind: 'trellis', seasons: ['summer'], stages: [5, 5, 5, 5],
    seedBuy: 600, sell: 1600, tags: ['gourd', 'rare', 'spirit'], eat: false,
    desc: 'A round gourd whose thin skin glows soft gold from within once the sun goes down.',
    seedName: 'Lantern Gourd Seeds', seedDesc: 'Three faintly warm seeds sold in a little lacquered box.',
    lore: 'Hollowed and dried, a lantern gourd keeps a little of its glow for a whole winter.',
  },
  {
    id: 'moonpetal', name: 'Moonpetal', kind: 'field', seasons: ['winter'], stages: [4, 4, 4, 4], mist: 0.8,
    seedBuy: 500, sell: 1400, category: 'flower', tags: ['flower', 'rare', 'spirit'],
    desc: 'A silver-blue flower that closes at sunrise and smells of new snow.',
    seedName: 'Moonpetal Seeds', seedDesc: 'Flat, pale seeds that shine like fish scales under moonlight.',
    lore: 'Hush, the Snow Owl, is said to roost only where moonpetals have bloomed.',
  },
];
