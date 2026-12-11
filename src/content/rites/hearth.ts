/**
 * Lantern 5 — Hearth (Oben, the Honey Bear). Cooked dishes (and a larder). Owner: storydata.
 * Pacing: campfire bowls from spring; the larder needs spring, summer and autumn produce; a winter kitchen set
 * (kitchen ~autumn Y1). Earliest relight Stillsnow Y1 — the springs come back hot for the Steam & Snow Fair.
 */
import type { RiteDef } from '@/core/schema';

export default [
  {
    id: 'hearth',
    name: 'Lantern of Hearth',
    warden: 'Oben, the Honey Bear',
    location: { map: 'steamrest', spot: 'lantern_hearth' },
    description: 'Wide and round on the Kettle Stone above the highest pool, its body carved like a banded beehive skep, a little bear '
      + 'curled asleep on its domed hat. Carved on the offering stone: A spare bowl. A warm door.',
    offerings: [
      {
        id: 'a_spare_bowl', name: 'A Spare Bowl',
        items: [{ id: 'ninth_furrow_porridge', qty: 1 }, { id: 'steamed_rice', qty: 2 }, { id: 'stick_grilled_fish', qty: 1 }, { id: 'mushroom_skewers', qty: 1 }],
        need: 3,
        reward: { type: 'money', amount: 300 },
      },
      {
        id: 'obens_larder', name: "Oben's Larder",
        items: [{ id: 'bamboo_shoot', qty: 2 }, { id: 'cucumber', qty: 3 }, { id: 'sweet_potato', qty: 3 }, { tag: 'honey', qty: 1 }],
        reward: { type: 'item', id: 'spring_salt', qty: 5 },
      },
      {
        id: 'ember_and_root', name: 'Ember and Root',
        items: [{ id: 'ember_roast_sweet_potato', qty: 2 }, { id: 'hot_toasted_nuts', qty: 2 }, { id: 'herons_share', qty: 1 }],
        reward: { type: 'money', amount: 500 },
      },
      {
        id: 'something_hot_in_stillsnow', name: 'Something Hot in Stillsnow',
        items: [{ id: 'snowroot_broth', qty: 1 }, { id: 'rimecap_stew', qty: 1 }, { id: 'hung_smelt', qty: 2 }, { id: 'ninefold_hotpot', qty: 1 }],
        need: 2,
        reward: { type: 'item', id: 'butter_tea', qty: 2 },
      },
      {
        id: 'oben_never_eats_alone', name: 'Oben Never Eats Alone',
        items: [{ tag: 'dish', qty: 5 }, { tag: 'tea_drink', qty: 2 }],
        reward: { type: 'item', id: 'comb_honey', qty: 2 },
      },
    ],
    rewards: [{ type: 'money', amount: 1500 }, { type: 'item', id: 'bee_hive', qty: 1 }],
    boon: 'The cold pools smoke, then steam, then bubble; snow slides off the black rocks in soft wet slabs. Steamrest is warm again, '
      + 'Berto can unboard the bathhouse, and the bees come back to the upper steps.',
    flag: 'rite.hearth',
  },
] satisfies RiteDef[];
