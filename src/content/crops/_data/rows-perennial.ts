/**
 * Perennial bushes: the six tea cultivars (GDD §6) and three berry bushes.
 *
 * Bush rules (for the farming system): a `bush` crop survives every season change. It keeps growing through its
 * stages in any season, but only ripens/regrows during its listed `seasons` (its flushes); outside them it rests at
 * the picked frame. Bushes never need watering once planted (`water: 'none'`), but rain/flumes do no harm.
 *
 * Each tea cultivar yields exactly one leaf GRADE item. The grade decides how many leaves fill one withering batch
 * (see machines/_data/tea.ts and economy.md §5), which is what makes grades differ in value.
 */
import type { CropRow } from './row';

const TEA_STAGES = [7, 7, 7, 7];

export const TEA_ROWS: CropRow[] = [
  {
    id: 'tea_kettlewick', name: 'Kettlewick Common', produce: 'tea_leaf', produceName: 'Common Tea Leaf',
    kind: 'bush', seasons: ['spring', 'summer', 'autumn'], stages: TEA_STAGES, regrow: 3, yield: { min: 1, max: 2 },
    mist: 0.4, seedBuy: 300, sell: 30, category: 'tea', tags: ['tea_leaf', 'tea.leaf'], eat: false,
    desc: 'A glossy, saw-edged leaf that smells of cut grass and rain when bruised between the fingers.',
    seedName: 'Kettlewick Common Cutting', seedDesc: 'A hardy green cutting rooted in a clay plug, sold by every tea house on the mountain.',
    lore: 'Every terrace above the village was once hedged with Kettlewick Common.',
  },
  {
    id: 'tea_cloud_needle', name: 'Cloud Needle', produce: 'tea_leaf_first_flush', produceName: 'First Flush Leaf',
    kind: 'bush', seasons: ['spring'], stages: TEA_STAGES, regrow: 4, yield: { min: 1, max: 1, extraChance: 0.5 },
    mist: 0.9, seedBuy: 800, sell: 90, category: 'tea', tags: ['tea_leaf', 'tea.first_flush', 'mist'], eat: false,
    desc: 'A tender two-leaves-and-a-bud, so young it is still furred and smells like spring snowmelt.',
    seedName: 'Cloud Needle Cutting', seedDesc: 'A thin, silver-green cutting whose leaves curl tight against the cold.',
    lore: 'Cloud Needle flushes only once a year, and only for those who pick it before the mist lifts.',
  },
  {
    id: 'tea_red_terrace', name: 'Red Terrace', produce: 'tea_leaf_bold', produceName: 'Bold Leaf',
    kind: 'bush', seasons: ['summer', 'autumn'], stages: TEA_STAGES, regrow: 3, yield: { min: 2, max: 3 },
    mist: 0.2, seedBuy: 500, sell: 30, category: 'tea', tags: ['tea_leaf', 'tea.bold'], eat: false,
    desc: 'A thick, sun-dark leaf with a reddish stem that snaps cleanly and smells of malt.',
    seedName: 'Red Terrace Cutting', seedDesc: 'A sturdy cutting with copper-tinted new growth at the tip.',
  },
  {
    id: 'tea_broadleaf', name: "Grandmother's Broadleaf", produce: 'tea_leaf_broad', produceName: 'Broad Leaf',
    kind: 'bush', seasons: ['spring', 'summer', 'autumn'], stages: TEA_STAGES, regrow: 3, yield: { min: 1, max: 2 },
    mist: 0.3, seedBuy: 400, sell: 24, category: 'tea', tags: ['tea_leaf', 'tea.broad'], eat: false,
    desc: 'A leaf as wide as your palm, leathery and dark, with a woody smell like an old tea chest.',
    seedName: "Grandmother's Broadleaf Cutting", seedDesc: 'A knobbly cutting taken from a bush older than anyone in Kettlewick.',
    lore: 'Your grandmother pressed her broadleaf into cakes and forgot them in the cellar on purpose.',
  },
  {
    id: 'tea_silvertip', name: 'Silvertip', produce: 'tea_bud', produceName: 'Silver Bud',
    kind: 'bush', seasons: ['spring', 'autumn'], stages: TEA_STAGES, regrow: 4, yield: { min: 1, max: 2 },
    mist: 0.6, seedBuy: 700, sell: 60, category: 'tea', tags: ['tea_leaf', 'tea.bud', 'mist'], eat: false,
    desc: 'An unopened bud covered in silver down that catches the light like frost on a sleeve.',
    seedName: 'Silvertip Cutting', seedDesc: 'A delicate cutting whose every tip ends in a pale, furred bud.',
  },
  {
    id: 'tea_shade_jade', name: 'Shade Jade', produce: 'tea_leaf_shade', produceName: 'Shade Leaf',
    kind: 'bush', seasons: ['spring', 'summer'], stages: TEA_STAGES, regrow: 4, yield: { min: 1, max: 2 },
    mist: 0.7, seedBuy: 900, sell: 40, category: 'tea', tags: ['tea_leaf', 'tea.shade', 'mist'], eat: false,
    desc: 'A thin, vivid-green leaf grown under cloth, soft as silk and smelling of seaweed and sweet peas.',
    seedName: 'Shade Jade Cutting', seedDesc: 'A pale cutting that wilts in hard sun and perks up under any cloud.',
    lore: 'Shade Jade is grown in its own shadow; its leaves are always a little hungry for light.',
  },
];

/**
 * Posy's two welcome cuttings (mail `posy_welcome`): Kettlewick Common already rooted in her garden, so they flush in
 * under two weeks instead of four — the player's first own tea harvest and Posy's first-tea lesson land in spring
 * week two (final-wave decision D). After that first flush they behave exactly like Kettlewick Common. Not sold
 * anywhere; drawn with the Kettlewick sprites. Not one of the six cultivars (TEA_ROWS): it is a way to get the first.
 */
export const POSY_TEA_ROWS: CropRow[] = [
  {
    id: 'tea_kettlewick_rooted', name: 'Kettlewick Common', produce: 'tea_leaf', produceName: 'Common Tea Leaf', sharesProduce: true,
    kind: 'bush', seasons: ['spring', 'summer', 'autumn'], stages: [3, 3, 3, 3], regrow: 3, yield: { min: 1, max: 2 },
    mist: 0.4, seedBuy: 300, sell: 30, category: 'tea', tags: ['tea_leaf', 'tea.leaf'], eat: false,
    sprite: 'crop.tea_kettlewick', seedSprite: 'item.tea_kettlewick_seeds',
    desc: 'A glossy, saw-edged leaf that smells of cut grass and rain when bruised between the fingers.',
    seedName: "Posy's Rooted Cutting", seedDesc: "A Kettlewick cutting already rooted in a clay pot from Posy's own garden, two new leaves unfurling.",
  },
];

export const BERRY_ROWS: CropRow[] = [
  {
    id: 'thimbleberry', name: 'Thimbleberry', kind: 'bush', seasons: ['spring', 'summer'], stages: [5, 5, 4], regrow: 3,
    yield: { min: 2, max: 3 }, seedBuy: 150, sell: 16, tags: ['fruit', 'berry', 'sweet'],
    desc: 'A soft red berry shaped exactly like a sewing thimble, warm from the sun.',
    seedName: 'Thimbleberry Cane', seedDesc: 'A rooted cane with fuzzy maple-shaped leaves and no thorns at all.',
  },
  {
    id: 'lantern_gooseberry', name: 'Lantern Gooseberry', kind: 'bush', seasons: ['summer', 'autumn'], stages: [5, 5, 5],
    regrow: 3, yield: { min: 1, max: 3 }, seedBuy: 250, sell: 26, tags: ['fruit', 'berry', 'sweet'],
    desc: 'An orange berry inside a papery husk like a tiny paper lantern, tart enough to make you squint.',
    seedName: 'Lantern Gooseberry Start', seedDesc: 'A leggy seedling already hung with one empty, papery husk.',
  },
  {
    id: 'frost_currant', name: 'Frost Currant', kind: 'bush', seasons: ['autumn', 'winter'], stages: [5, 5, 5], regrow: 4,
    yield: { min: 2, max: 4 }, seedBuy: 200, sell: 22, tags: ['fruit', 'berry'],
    desc: 'A string of black currants with a bloom of white frost that melts at your touch.',
    seedName: 'Frost Currant Cutting', seedDesc: 'A bare, dark twig that smells of resin and cat-sharp leaves.',
  },
];
