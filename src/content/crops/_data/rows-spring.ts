/** Mistbloom (spring) field crops, paddy crops and mushroom logs. See docs/design/economy.md §2. */
import type { CropRow } from './row';

export const SPRING_ROWS: CropRow[] = [
  {
    id: 'radish', name: 'Hillside Radish', kind: 'field', seasons: ['spring'], stages: [1, 1, 1, 1],
    seedBuy: 20, sell: 40, tags: ['vegetable', 'root'],
    desc: 'A stubby pink radish that squeaks against your thumb when you rub the soil off.',
    seedName: 'Hillside Radish Seeds', seedDesc: 'Tiny russet seeds that rattle in their paper twist like dry rain.',
  },
  {
    id: 'mustard_greens', name: 'Pepperleaf Mustard', kind: 'field', seasons: ['spring'], stages: [1, 1, 2, 1], regrow: 3,
    seedBuy: 40, sell: 22, tags: ['vegetable', 'greens', 'spicy'],
    desc: 'Frilled green leaves with a peppery bite that climbs up the back of your nose.',
    seedName: 'Pepperleaf Mustard Seeds', seedDesc: 'Round black seeds so small they cling to damp fingertips.',
  },
  {
    id: 'buckwheat', name: 'Buckwheat', kind: 'field', seasons: ['spring', 'summer'], stages: [1, 2, 2, 1], harvest: 'sickle',
    yield: { min: 1, max: 2, extraChance: 0.2 }, seedBuy: 10, sell: 18, tags: ['grain'],
    desc: 'A sheaf of three-cornered brown grains that smells faintly of toasted honey.',
    seedName: 'Buckwheat Seed', seedDesc: 'Angular dark seeds that pour through your fingers like fine gravel.',
    lore: 'Bees worked the old buckwheat terraces so hard that the honey came out nearly black.',
  },
  {
    id: 'scallion', name: 'Cloudtip Scallion', kind: 'field', seasons: ['spring'], stages: [2, 2, 2, 1], regrow: 3,
    seedBuy: 50, sell: 28, tags: ['vegetable', 'allium', 'savory'],
    desc: 'A slender scallion whose white tip breaks with a cool, sharp snap.',
    seedName: 'Cloudtip Scallion Seeds', seedDesc: 'Hard black seeds that smell green the moment they are crushed.',
  },
  {
    id: 'snow_pea', name: 'Snow Pea', kind: 'trellis', seasons: ['spring'], stages: [2, 2, 3, 2], regrow: 3,
    yield: { min: 1, max: 1, extraChance: 0.3 }, seedBuy: 60, sell: 30, tags: ['vegetable', 'bean', 'sweet'],
    desc: 'A flat, see-through pod that shows the shadow of every little pea against the light.',
    seedName: 'Snow Pea Seeds', seedDesc: 'Wrinkled pale peas, cool as pebbles lifted from a stream.',
  },
  {
    id: 'cabbage', name: 'Mistheart Cabbage', kind: 'field', seasons: ['spring'], stages: [3, 3, 3, 3], mist: 0.3,
    seedBuy: 70, sell: 210, tags: ['vegetable', 'greens'],
    desc: 'A heavy blue-green head whose tight inner leaves bead with morning mist.',
    seedName: 'Mistheart Cabbage Seeds', seedDesc: 'Rust-brown seeds packed in damp moss so they wake up thirsty.',
    lore: 'Growers on the upper steps swear the heads are sweeter in a year of many mists.',
  },
  {
    id: 'broad_bean', name: 'Broad Bean', kind: 'field', seasons: ['spring'], stages: [2, 3, 3, 2], regrow: 4,
    yield: { min: 2, max: 2 }, seedBuy: 60, sell: 26, tags: ['vegetable', 'bean'],
    desc: "A fat pod lined inside with white fuzz as soft as a lamb's ear.",
    seedName: 'Broad Bean Seeds', seedDesc: 'Flat brown beans, each with a dark scar where it once clung to the pod.',
  },
  {
    id: 'poppy', name: 'Lantern Poppy', kind: 'field', seasons: ['spring'], stages: [2, 2, 2, 1],
    seedBuy: 30, sell: 60, category: 'flower', tags: ['flower'],
    desc: 'A papery orange poppy that glows like a lit shade when the sun is behind it.',
    seedName: 'Lantern Poppy Seeds', seedDesc: 'Dust-fine grey seeds that hiss inside their dried pod.',
  },
  {
    id: 'rice', name: 'Terrace Rice', kind: 'paddy', seasons: ['spring', 'summer'], stages: [3, 3, 3, 3], harvest: 'sickle',
    yield: { min: 2, max: 4 }, seedBuy: 30, sell: 25, tags: ['grain', 'rice'], eat: false,
    desc: 'Golden heads of unhulled rice that whisper when the sheaf is shaken.',
    seedName: 'Rice Seedlings', seedDesc: 'A bundle of bright green shoots with wet mud still clinging to their roots.',
    lore: 'The middle step was cut for rice first; the walls lean slightly inward to hold the water.',
  },
  {
    id: 'streamroot', name: 'Streamroot', kind: 'paddy', seasons: ['autumn', 'winter', 'spring'], stages: [6, 6, 6, 6], mist: 0.5,
    seedBuy: 200, sell: 540, tags: ['vegetable', 'root', 'spicy'], eat: 30,
    desc: 'A knobbly green rhizome that, grated, brings tears to your eyes with a clean, icy heat.',
    seedName: 'Streamroot Crown', seedDesc: 'A trimmed crown of heart-shaped leaves that must be planted where cold water runs.',
    lore: 'Streamroot sulks in still water; give it a flume that never stops moving.',
  },
  {
    id: 'cedar_cap', name: 'Cedar Cap', kind: 'log', seasons: ['spring', 'summer', 'autumn'], stages: [4, 3, 3], regrow: 5,
    yield: { min: 1, max: 2 }, mist: 0.6, seedBuy: 120, sell: 40, tags: ['mushroom', 'savory'],
    desc: 'A brown-capped mushroom with cracked cream edges and a deep smell of rain on bark.',
    seedName: 'Cedar Cap Spawn', seedDesc: 'Wooden plugs furred with white threads that smell of cellar and earth.',
  },
];
