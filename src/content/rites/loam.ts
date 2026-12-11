/**
 * Lantern 1 — Loam (Brumble, the Loam Toad). The TUTORIAL lantern (final-wave orchestrator decision): every set is
 * spring-obtainable — gift and shop crops, a quality crop, farm-hedge forage and one simple artisan good from a starter
 * machine — so a casual player relights it inside the first spring (about Spring 24–28) and wakes the glasshouse.
 * Loam is the ONE lantern exempt from story.md's "forces three seasons" rule; every other lantern keeps it.
 * Set ids are kept from the four-season design (saves reference them); names and contents changed. Owner: storydata
 * (numbers and contents: balance, docs/design/balance.md "final wave").
 */
import type { RiteDef } from '@/core/schema';

export default [
  {
    id: 'loam',
    name: 'Lantern of Loam',
    warden: 'Brumble, the Loam Toad',
    location: { map: 'farm', spot: 'lantern_loam' },
    description: 'A squat stone lantern barely waist-high, its foot a coiled toad, its hat a tilted lily pad with a frog-mouth notch. '
      + 'Carved on the offering stone: Sleep in the ninth furrow. Wake when we call.',
    offerings: [
      {
        id: 'first_furrow', name: 'The First Furrow',
        items: [{ id: 'radish', qty: 5 }, { id: 'mustard_greens', qty: 3 }, { id: 'scallion', qty: 2 }, { id: 'hollow_leek', qty: 1 }],
        reward: { type: 'item', id: 'cabbage_seeds', qty: 5 },
      },
      {
        id: 'rows_in_the_high_sun', name: 'Rows After Rain',
        items: [{ id: 'snow_pea', qty: 3 }, { id: 'broad_bean', qty: 3 }, { id: 'cabbage', qty: 1 }, { id: 'buckwheat', qty: 5 }],
        need: 3,
        reward: { type: 'money', amount: 250 },
      },
      {
        id: 'what_the_frost_spares', name: 'What the Hedges Give',
        items: [{ id: 'terrace_violet', qty: 2 }, { id: 'hollow_leek', qty: 2 }, { id: 'bank_parsley', qty: 2 }, { id: 'fiddlehead', qty: 1 }],
        need: 3,
        reward: { type: 'item', id: 'loam_fertilizer', qty: 10 },
      },
      {
        id: 'the_toads_bed', name: "The Toad's Larder",
        items: [{ tag: 'pickle', qty: 1 }, { tag: 'dried', qty: 1 }, { id: 'poppy', qty: 2 }, { id: 'cabbage', qty: 1 }],
        need: 3,
        reward: { type: 'money', amount: 300 },
      },
      {
        id: 'kept_fine', name: 'Kept Fine',
        items: [{ id: 'cabbage', qty: 1, quality: 1 }, { id: 'snow_pea', qty: 2, quality: 1 }, { tag: 'vegetable', qty: 3, quality: 1 }],
        reward: { type: 'item', id: 'rich_loam', qty: 5 },
      },
    ],
    rewards: [{ type: 'money', amount: 1000 }, { type: 'item', id: 'goldthread_crocus_seeds', qty: 5 }],
    boon: 'Vines of light race to the old glasshouse: its iron ribs straighten and the panes fill in like ice forming. '
      + 'Anything will grow under that glass, in any season.',
    flag: 'rite.loam',
  },
] satisfies RiteDef[];
