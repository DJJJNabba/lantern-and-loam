/**
 * SAMPLE rite data for the `dev.rite` map, the scenarios and the tests. The leading '_' keeps the content loader from
 * registering it; the rites system defines it at runtime in debug builds only (ids start with `dev_`, never shown on
 * the Lanterns page and never counted towards Cloudgate). The real nine RiteDefs are written by the content agent in
 * src/content/rites/*.ts with ids loam, leaf, stream, grove, hearth, stone, herd, craft, moon. Owner: rites.
 */
import type { RiteDef } from '@/core/schema/story';

export const SAMPLE_RITES: RiteDef[] = [
  {
    id: 'dev_furrow',
    name: 'Lantern of the Test Furrow',
    warden: 'Brumble, the Loam Toad',
    location: { map: 'dev.rite', spot: 'lantern' },
    description: 'A squat lantern on a coiled-toad foot. Its lily-pad hat is cold to the touch.',
    offerings: [
      {
        id: 'furrow', name: 'The Spring Furrow',
        items: [{ id: 'radish', qty: 5 }, { id: 'tea_leaf', qty: 3 }, { tag: 'herb', qty: 1 }],
        reward: { type: 'money', amount: 100 },
      },
      {
        id: 'two_of_three', name: "Forager's Two",
        items: [{ id: 'dewcap', qty: 1 }, { id: 'russet_bolete', qty: 1 }, { id: 'mist_sorrel', qty: 1 }],
        need: 2,
        reward: { type: 'item', id: 'radish_seeds', qty: 10 },
      },
      {
        id: 'kept_fine', name: 'Kept Fine',
        items: [{ id: 'radish', qty: 1, quality: 1 }, { id: 'carrot', qty: 1, quality: 2 }],
        reward: { type: 'money', amount: 150 },
      },
      {
        id: 'warm_things', name: 'Warm Things',
        items: [{ id: 'honey', qty: 1 }, { id: 'wood', qty: 10 }],
      },
    ],
    rewards: [{ type: 'money', amount: 500 }, { type: 'item', id: 'tea_leaf', qty: 5, quality: 1 }],
    boon: 'The soil of the dev field wakes: crops here grow a little sweeter.',
    flag: 'rite.dev_furrow',
  },
];

export default SAMPLE_RITES;
