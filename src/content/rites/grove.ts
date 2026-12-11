/**
 * Lantern 4 — Grove (Russet, the Cedar Fox). Forage, mushrooms, wood. Owner: storydata.
 * Pacing: spring forage by week 2, summer and autumn walks, a mist set and a wood set. Earliest relight autumn Y1.
 */
import type { RiteDef } from '@/core/schema';

export default [
  {
    id: 'grove',
    name: 'Lantern of Grove',
    warden: 'Russet, the Cedar Fox',
    location: { map: 'cedarhush', spot: 'lantern_grove' },
    description: 'Half-swallowed by the roots of the Listening Cedar, the stem leaning, the hat ridged like a pinecone. Moss covers the '
      + 'carved fox on the foot except its eyes, which someone keeps clean. Carved on the offering stone: Leave two for the fox. Walk the misty way.',
    offerings: [
      {
        id: 'fiddleheads_and_fog', name: 'Fiddleheads and Fog',
        items: [{ id: 'fiddlehead', qty: 3 }, { id: 'bamboo_shoot', qty: 2 }, { id: 'hollow_leek', qty: 3 }, { id: 'wardwort', qty: 1 }],
        reward: { type: 'item', id: 'mushroom_log', qty: 1 },
      },
      {
        id: 'take_one_of_three', name: 'Take One of Three',
        items: [{ id: 'brookmint', qty: 3 }, { id: 'hillbramble_berry', qty: 5 }, { id: 'glimmerfern', qty: 1 }, { id: 'apricot_cap', qty: 1 }],
        need: 3,
        reward: { type: 'money', amount: 350 },
      },
      {
        id: 'the_long_way_round', name: 'The Long Way Round',
        items: [{ id: 'russet_bolete', qty: 2 }, { id: 'wild_chestnut', qty: 5 }, { id: 'pine_nut', qty: 3 }, { id: 'climbing_grape', qty: 3 }],
        reward: { type: 'item', id: 'tapper', qty: 2 },
      },
      {
        id: 'what_the_mist_keeps', name: 'What the Mist Keeps',
        items: [{ id: 'dewcap', qty: 1 }, { id: 'mistmote_lichen', qty: 1 }, { id: 'mist_sorrel', qty: 1 }],
        need: 2,
        reward: { type: 'money', amount: 400 },
      },
      {
        id: 'heartwood', name: 'Heartwood',
        items: [{ id: 'wood', qty: 50 }, { id: 'hardwood', qty: 10 }, { id: 'resin', qty: 3 }, { id: 'moss', qty: 10 }],
        reward: { type: 'item', id: 'cedar_balm', qty: 2 },
      },
    ],
    rewards: [{ type: 'money', amount: 1500 }, { type: 'item', id: 'wardenroot_seeds', qty: 1 }, { type: 'item', id: 'mistblossom_seed', qty: 2 }],
    boon: 'Lines of light are drawn through the mist under the cedars as if with a lit stick. On mist days the spirit paths open again, '
      + 'and one of them ends in the Spirit Glade.',
    flag: 'rite.grove',
  },
] satisfies RiteDef[];
