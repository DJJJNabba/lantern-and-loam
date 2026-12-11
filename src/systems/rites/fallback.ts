/**
 * Provisional Lantern of Loam (integration pass, wave 4). The story agent writes the real nine RiteDefs in
 * src/content/rites/*.ts; until a RiteDef with id `loam` exists, this one is defined at init so the farm's lantern,
 * the `first_rite` quest and the Lanterns page work in a real game. As soon as content defines `loam` (content loads
 * before systems init) this file is ignored. Theme (GDD §4): crops by season and quality crops.
 */
import type { RiteDef } from '@/core/schema/story';

export const FALLBACK_LOAM: RiteDef = {
  id: 'loam',
  name: 'Lantern of Loam',
  warden: 'Brumble, the Loam Toad',
  location: { map: 'farm', spot: 'lantern_loam' },
  description: 'A squat stone lantern on a coiled-toad foot, tucked into the wall below the middle step. Its lily-pad cap is cold, and moss has filled the eye of the light-box.',
  offerings: [
    {
      id: 'first_furrow', name: 'The First Furrow',
      items: [{ id: 'radish', qty: 5 }, { id: 'mustard_greens', qty: 3 }, { tag: 'herb', qty: 1 }],
      reward: { type: 'item', id: 'radish_seeds', qty: 15 },
    },
    {
      id: 'high_sun', name: 'High Sun Rows',
      items: [{ id: 'millet', qty: 5 }, { id: 'buckwheat', qty: 5 }],
      reward: { type: 'money', amount: 200 },
    },
    {
      id: 'kept_fine', name: 'Kept Fine',
      items: [{ id: 'radish', qty: 1, quality: 1 }, { id: 'cabbage', qty: 1, quality: 1 }, { id: 'scallion', qty: 1, quality: 1 }],
      need: 2,
      reward: { type: 'money', amount: 300 },
    },
  ],
  rewards: [{ type: 'money', amount: 500 }],
  boon: 'The old glasshouse on the upper step stands again: anything grows there, in any season.',
  flag: 'rite.loam',
};
