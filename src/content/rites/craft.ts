/**
 * Lantern 8 — Craft (Vesper, the Lantern Moth). Artisan goods and crafted lanterns. Owner: storydata.
 * Pacing: a palette of spring petals, summer peppers and autumn leaves; paper lanterns (Lune's friendship); the
 * crock shelf (Farming 2–3). Earliest relight Lanternfall Y1 — the Night Market then runs through the winter.
 */
import type { RiteDef } from '@/core/schema';

export default [
  {
    id: 'craft',
    name: 'Lantern of Craft',
    warden: 'Vesper, the Lantern Moth',
    location: { map: 'whisperstalk', spot: 'lantern_craft' },
    description: 'The only great lantern that hangs: a tall paper-and-bamboo lantern under a stone arch in the heart of the grove, its paper '
      + 'unrenewed since 1188 and hanging in tatters. Carved on the arch keystone: Leave one stroke for her.',
    offerings: [
      {
        id: 'vespers_palette', name: "Vesper's Palette",
        items: [{ id: 'mistblossom_petal', qty: 5 }, { id: 'chili', qty: 5 }, { id: 'ember_leaf', qty: 5 }, { id: 'ochre_nodule', qty: 1 }],
        reward: { type: 'item', id: 'bark_paper', qty: 20 },
      },
      {
        id: 'a_crooked_lantern', name: 'A Crooked Lantern',
        items: [
          { id: 'lantern_paper_amber', qty: 1 }, { id: 'lantern_paper_red', qty: 1 }, { id: 'lantern_paper_pink', qty: 1 },
          { id: 'lantern_paper_green', qty: 1 }, { id: 'lantern_stone_small', qty: 1 },
        ],
        need: 3,
        reward: { type: 'item', id: 'lamp_oil', qty: 5 },
      },
      {
        id: 'the_crock_shelf', name: 'The Crock Shelf',
        items: [{ id: 'pickles', qty: 3 }, { id: 'preserves', qty: 2 }, { tag: 'dried', qty: 1 }],
        reward: { type: 'money', amount: 600 },
      },
      {
        id: 'made_by_hand', name: 'Made by Hand',
        items: [{ id: 'bark_paper', qty: 5 }, { id: 'incense', qty: 1 }, { id: 'lamp_oil', qty: 2 }],
        reward: { type: 'money', amount: 400 },
      },
      {
        id: 'the_long_wait', name: 'The Long Wait',
        items: [{ id: 'fruit_wine', qty: 1 }, { id: 'goat_cheese', qty: 1 }, { id: 'dark_brick_tea', qty: 1 }, { id: 'clear_rice_wine', qty: 1 }],
        need: 2,
        reward: { type: 'money', amount: 800 },
      },
    ],
    rewards: [{ type: 'money', amount: 2500 }, { type: 'item', id: 'lantern_gourd_seeds', qty: 2 }],
    boon: 'The torn paper mends itself fibre by fibre and paints itself with a pattern that looks like your own crooked work. A thousand '
      + 'tiny moths glow in the bamboo. Every Friday night, the Night Market fills Kettlewick square.',
    flag: 'rite.craft',
  },
] satisfies RiteDef[];
