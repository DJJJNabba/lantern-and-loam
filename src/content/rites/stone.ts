/**
 * Lantern 6 — Stone (Dolm, the Delving Badger). Ores, bars, gems, relics — and a badger's supper. Owner: storydata.
 * Pacing: floors 1–30 only (the Gates at 31 stay shut until this burns); the supper needs summer, autumn and winter.
 * Earliest relight early Stillsnow Y1 — winter is the delving season, floors 31–60 open for it.
 */
import type { RiteDef } from '@/core/schema';

export default [
  {
    id: 'stone',
    name: 'Lantern of Stone',
    warden: 'Dolm, the Delving Badger',
    location: { map: 'hollow_stair', spot: 'lantern_stone' },
    description: 'Cut straight into the cliff beside the Stair mouth: a deep niche under a jutting brow of stone, a squared heart, and a foot '
      + 'of three stacked stones that were not carved but chosen. Carved on the offering stone: Take one, leave one.',
    offerings: [
      {
        id: 'dolms_change', name: "Dolm's Change",
        items: [{ id: 'stone', qty: 99 }, { id: 'copper_ore', qty: 15 }, { id: 'coal', qty: 5 }],
        reward: { type: 'money', amount: 300 },
      },
      {
        id: 'the_mountains_bones', name: "The Mountain's Bones",
        items: [{ id: 'copper_bar', qty: 5 }, { id: 'iron_bar', qty: 3 }, { id: 'silver_bar', qty: 1 }],
        reward: { type: 'money', amount: 800 },
      },
      {
        id: 'cellar_gallery_vault', name: 'Cellar, Gallery, Vault',
        items: [{ id: 'loam_agate', qty: 1 }, { id: 'drip_calcite', qty: 1 }, { id: 'cave_pearl', qty: 1 }, { id: 'bellstone', qty: 1 }, { id: 'lamp_amber', qty: 1 }],
        need: 3,
        reward: { type: 'item', id: 'stone_egg', qty: 5 },
      },
      {
        id: 'what_the_old_hands_left', name: 'What the Old Hands Left',
        items: [{ tag: 'warden.dolm', qty: 1 }, { id: 'crock_seal', qty: 1 }, { id: 'gutter_whisker', qty: 1 }, { tag: 'relic', qty: 2 }],
        need: 3,
        reward: { type: 'money', amount: 700 },
      },
      {
        id: 'what_a_badger_digs_for', name: 'What a Badger Digs For',
        items: [{ id: 'hillbramble_berry', qty: 5 }, { id: 'wild_chestnut', qty: 5 }, { id: 'snowroot', qty: 3 }, { id: 'loam_worms', qty: 10 }],
        reward: { type: 'item', id: 'delvers_loaf', qty: 5 },
      },
    ],
    rewards: [{ type: 'money', amount: 2000 }, { type: 'item', id: 'mist_egg', qty: 3 }],
    boon: 'The ground thumps three times from far below. Deep in the Stair, Dolm\'s Gates grind open: floors 31 to 60 are unsealed, '
      + 'and the walls on every step stop slumping quite so fast.',
    flag: 'rite.stone',
  },
] satisfies RiteDef[];
