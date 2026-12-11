/**
 * Lantern 2 — Leaf (Pekoe, the Tea Macaque). Tea leaves and finished teas. Owner: storydata.
 * Pacing: spring blossom set, summer leaf, autumn chrysanthemum; the full chain (green, oolong, black) once Posy's
 * tea lesson is done. Earliest relight mid/late Lanternfall Y1 — in time for the tea shed before winter.
 */
import type { RiteDef } from '@/core/schema';

export default [
  {
    id: 'leaf',
    name: 'Lantern of Leaf',
    warden: 'Pekoe, the Tea Macaque',
    location: { map: 'terrace_road', spot: 'lantern_leaf' },
    description: 'Tall and slender among the Mother Bushes, its hat a single curled stone leaf, its stem wrapped in carved vines. '
      + 'Three sitting monkeys on the foot hold out empty cups. Carved on the offering stone: The first leaf is not yours.',
    offerings: [
      {
        id: 'the_first_leaf', name: 'The First Leaf Is Not Yours',
        items: [{ id: 'mistblossom_petal', qty: 3 }, { id: 'terrace_violet', qty: 2 }, { id: 'mist_sorrel', qty: 1 }, { tag: 'tea_leaf', qty: 3 }],
        need: 3,
        reward: { type: 'money', amount: 200 },
      },
      {
        id: 'two_leaves_and_a_bud', name: 'Two Leaves and a Bud',
        items: [{ tag: 'tea_leaf', qty: 10 }, { id: 'jasmine', qty: 1 }, { id: 'green_tea', qty: 1 }],
        reward: { type: 'money', amount: 500 },
      },
      {
        id: 'three_cups', name: 'Three Cups, Poured',
        items: [{ id: 'green_tea', qty: 1 }, { id: 'oolong_tea', qty: 1 }, { id: 'black_tea', qty: 1 }],
        reward: { type: 'money', amount: 600 },
      },
      {
        id: 'what_the_macaque_steals', name: 'What the Macaque Steals',
        items: [{ id: 'chrysanthemum', qty: 1 }, { id: 'climbing_grape', qty: 3 }, { id: 'goldfan_nut', qty: 2 }, { id: 'sweet_bean_buns', qty: 1 }],
        need: 3,
        reward: { type: 'item', id: 'candied_chestnuts', qty: 2 },
      },
      {
        id: 'its_honest', name: "It's Honest",
        items: [{ tag: 'tea', qty: 2, quality: 1 }, { tag: 'tea_leaf', qty: 3, quality: 2 }],
        reward: { type: 'item', id: 'mist_tonic', qty: 5 },
      },
    ],
    rewards: [{ type: 'money', amount: 1500 }, { type: 'item', id: 'tea_cloud_needle_seeds', qty: 2 }],
    boon: 'Every bush on the Switchback turns its pale undersides up in one silver wave. The mist on your upper step softens, '
      + 'Ilka can raise a tea shed, and the Kettle & Crane will part with its rarest cuttings.',
    flag: 'rite.leaf',
  },
] satisfies RiteDef[];
