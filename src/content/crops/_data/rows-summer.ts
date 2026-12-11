/** Highsun (summer) field, trellis and paddy crops, plus the summer mushroom log. See docs/design/economy.md §2. */
import type { CropRow } from './row';

export const SUMMER_ROWS: CropRow[] = [
  {
    id: 'millet', name: 'Foxtail Millet', kind: 'field', seasons: ['summer', 'autumn'], stages: [2, 2, 2, 2], harvest: 'sickle',
    yield: { min: 1, max: 3, extraChance: 0.2 }, seedBuy: 20, sell: 24, tags: ['grain'],
    desc: "A drooping, bristled seedhead that brushes your wrist like a cat's tail.",
    seedName: 'Foxtail Millet Seeds', seedDesc: 'Glossy yellow seeds no bigger than grains of sand.',
  },
  {
    id: 'chili', name: 'Ember Pepper', kind: 'field', seasons: ['summer'], stages: [2, 2, 3, 2], regrow: 3,
    yield: { min: 1, max: 2 }, seedBuy: 50, sell: 20, tags: ['vegetable', 'spicy'],
    desc: 'A thin red pepper so hot that just slicing it makes your fingertips tingle.',
    seedName: 'Ember Pepper Seeds', seedDesc: 'Flat cream seeds that sting a cut you had forgotten about.',
  },
  {
    id: 'bottle_gourd', name: 'Bottle Gourd', kind: 'trellis', seasons: ['summer'], stages: [3, 3, 3, 2], regrow: 4,
    seedBuy: 80, sell: 62, tags: ['vegetable', 'gourd'],
    desc: 'A pale green gourd, pinched at the waist, that knocks hollowly when flicked.',
    seedName: 'Bottle Gourd Seeds', seedDesc: 'Big flat seeds with a ridged rim, like tiny tortoise shells.',
  },
  {
    id: 'cucumber', name: 'Knotted Cucumber', kind: 'trellis', seasons: ['summer'], stages: [2, 2, 2, 1], regrow: 3,
    seedBuy: 40, sell: 24, tags: ['vegetable'],
    desc: 'A bumpy, dark cucumber that stays cold right through, even at noon.',
    seedName: 'Knotted Cucumber Seeds', seedDesc: 'Slim white seeds slick enough to slip out of a pinch.',
  },
  {
    id: 'eggplant', name: 'Dusk Eggplant', kind: 'field', seasons: ['summer'], stages: [2, 3, 3, 2], regrow: 4,
    seedBuy: 50, sell: 44, tags: ['vegetable'],
    desc: 'A long eggplant the purple of the sky just after the lanterns are lit, its skin squeaking under a thumb.',
    seedName: 'Dusk Eggplant Seeds', seedDesc: 'Tiny tan seeds stuck together in clumps, as if reluctant to leave.',
  },
  {
    id: 'corn', name: 'Tassel Corn', kind: 'field', seasons: ['summer', 'autumn'], stages: [3, 3, 3, 3], regrow: 5,
    seedBuy: 120, sell: 45, tags: ['vegetable', 'grain', 'sweet'],
    desc: 'An ear with kernels in mixed cream and violet, sweet enough to eat raw in the field.',
    seedName: 'Tassel Corn Seeds', seedDesc: 'Dented kernels in four colours that clack together in your palm.',
  },
  {
    id: 'sesame', name: 'Sesame', kind: 'field', seasons: ['summer'], stages: [2, 3, 3, 2], harvest: 'sickle',
    yield: { min: 2, max: 3 }, seedBuy: 30, sell: 30, tags: ['grain', 'oilseed'],
    desc: 'Dry pods that split along their seams and spill ivory seeds smelling of the toasting pan.',
    seedName: 'Sesame Seed Stock', seedDesc: "A twist of seed held back from last year's best plants, light as ash.",
  },
  {
    id: 'soybean', name: 'Soybean', kind: 'field', seasons: ['summer', 'autumn'], stages: [2, 2, 3, 3],
    yield: { min: 3, max: 4 }, seedBuy: 30, sell: 18, tags: ['bean'], eat: false,
    desc: 'A handful of fuzzy pods holding plump beans that pop out with a satisfying squeeze.',
    seedName: 'Soybean Seeds', seedDesc: 'Pale yellow beans, hard and smooth as river pebbles.',
  },
  {
    id: 'lotus', name: 'Lotus', produce: 'lotus_root', produceName: 'Lotus Root', kind: 'paddy', seasons: ['summer'],
    stages: [3, 3, 4, 3], seedBuy: 160, sell: 340, tags: ['vegetable', 'root'], // final wave: the summer paddy showcase
    desc: 'A long, linked root that shows a ring of lace-like holes when sliced.',
    seedName: 'Lotus Seeds', seedDesc: 'Hard, nut-brown seeds that must be nicked with a knife before they will sprout.',
    lore: 'Lotus flowers stand above the paddy for a single day, then lean down to look at the water.',
  },
  {
    id: 'water_chestnut', name: 'Water Chestnut', kind: 'paddy', seasons: ['summer', 'autumn'], stages: [3, 4, 4, 3],
    yield: { min: 3, max: 5 }, seedBuy: 60, sell: 40, tags: ['vegetable', 'root'],
    desc: 'A dark corm whose white flesh stays crunchy even after a long simmer.',
    seedName: 'Water Chestnut Corms', seedDesc: 'Small sprouting corms with a pointed shoot like a tiny horn.',
  },
  {
    id: 'cloudmelon', name: 'Cloudmelon', kind: 'field', seasons: ['summer'], stages: [3, 3, 4, 3], mist: -0.3,
    seedBuy: 150, sell: 340, tags: ['fruit', 'sweet'],
    desc: 'A melon with a netted grey-white rind and pale green flesh that smells of cut grass and honey.',
    seedName: 'Cloudmelon Seeds', seedDesc: 'Oval cream seeds that still smell faintly sweet.',
    lore: 'Cloudmelons want the sunny lower step; in a misty summer they split and sulk.',
  },
  {
    id: 'jasmine', name: 'Night Jasmine', kind: 'field', seasons: ['summer'], stages: [2, 2, 2, 2], regrow: 4,
    seedBuy: 80, sell: 48, category: 'flower', tags: ['flower'], cropTags: ['needs_light'],
    desc: 'A spray of white star-flowers that open only after dark, filling the whole path with scent.',
    seedName: 'Night Jasmine Cuttings', seedDesc: 'Rooted twigs bundled in damp cloth, a single furled bud at each tip.',
    lore: 'Night jasmine grows only where a lantern keeps it company through the dark hours.',
  },
  {
    id: 'sticky_rice', name: 'Pearl Rice', kind: 'paddy', seasons: ['summer', 'autumn'], stages: [3, 4, 4, 3], harvest: 'sickle',
    yield: { min: 2, max: 4 }, seedBuy: 40, sell: 40, tags: ['grain', 'rice'], eat: false, // final wave: 32 → 40 (summer paddy bonus)
    desc: 'Short, chalk-white grains that turn glossy and clinging when steamed.',
    seedName: 'Pearl Rice Seedlings', seedDesc: 'Pale shoots with a pearly sheen at the base of every stem.',
  },
  {
    id: 'ginger', name: 'Ginger', kind: 'field', seasons: ['summer', 'autumn'], stages: [4, 4, 4, 4],
    yield: { min: 2, max: 3 }, seedBuy: 80, sell: 60, tags: ['vegetable', 'root', 'spicy', 'herb'], eat: 15,
    desc: 'A pale, knuckled hand of root with a pink blush and a scent that cuts straight through a cold.',
    seedName: 'Ginger Sets', seedDesc: 'Fat nubs of root with green eyes swelling at the joints.',
  },
  {
    id: 'perilla', name: 'Perilla', kind: 'field', seasons: ['summer', 'autumn'], stages: [2, 2, 2], regrow: 3,
    yield: { min: 1, max: 2 }, seedBuy: 40, sell: 16, tags: ['herb', 'greens', 'oilseed'], eat: 10,
    desc: 'Broad toothed leaves, green above and purple beneath, with a minty, anise-sharp smell.',
    seedName: 'Perilla Seeds', seedDesc: 'Round, netted seeds that smell of mint when cracked between teeth.',
  },
  {
    id: 'wood_ear', name: 'Lantern Ear', kind: 'log', seasons: ['summer', 'autumn'], stages: [3, 3, 3], regrow: 4,
    yield: { min: 1, max: 2 }, mist: 0.4, seedBuy: 100, sell: 30, tags: ['mushroom'],
    desc: 'A thin, ear-shaped mushroom that glows amber when held up to a lamp.',
    seedName: 'Lantern Ear Spawn', seedDesc: 'Sawdust pellets threaded with a faint amber web.',
  },
];
