/**
 * Lantern 7 — Herd (Tuft, the Cliff Serow). Animal products, the high meadow's flowers, winter fodder. Owner: storydata.
 * Pacing: eggs from a coop (spring/summer), milk or wool from a barn or rabbits, spring + summer flowers, autumn leaves.
 * Earliest relight Lanternfall Y1 for a strong ranching player; typical winter Y1 / spring Y2.
 */
import type { RiteDef } from '@/core/schema';

export default [
  {
    id: 'herd',
    name: 'Lantern of Herd',
    warden: 'Tuft, the Cliff Serow',
    location: { map: 'high_pasture', spot: 'lantern_herd' },
    description: 'Tall, thin and slightly tilted on top of Shepherd\'s Knuckle, its hat a pair of swept-back horns. A small bronze wind-bell '
      + 'hangs silent in its heart. Carved on the offering stone: Bells on the leaders. Rest the high meadow.',
    offerings: [
      {
        id: 'hen_and_duck', name: 'Hen and Duck',
        items: [{ id: 'hen_egg', qty: 6 }, { id: 'duck_egg', qty: 3 }],
        reward: { type: 'item', id: 'hay', qty: 20 },
      },
      {
        id: 'milk_and_wool', name: 'Milk and Wool',
        items: [{ tag: 'milk', qty: 3 }, { tag: 'wool', qty: 1 }, { id: 'goat_cheese', qty: 1 }],
        need: 2,
        reward: { type: 'money', amount: 600 },
      },
      {
        id: 'rest_the_high_meadow', name: 'Rest the High Meadow',
        items: [{ id: 'terrace_violet', qty: 3 }, { id: 'skybell_lily', qty: 2 }, { id: 'thornhip', qty: 3 }, { id: 'goatsthyme', qty: 3 }],
        reward: { type: 'money', amount: 400 },
      },
      {
        id: 'fodder_for_the_long_winter', name: 'Fodder for the Long Winter',
        items: [{ id: 'hay', qty: 10 }, { id: 'ember_leaf', qty: 5 }, { id: 'corn', qty: 3 }],
        reward: { type: 'money', amount: 300 },
      },
      {
        id: 'sure_footing', name: 'Sure Footing',
        items: [{ tag: 'deluxe', qty: 1 }, { tag: 'milk', qty: 2, quality: 1 }, { tag: 'egg', qty: 2, quality: 2 }],
        reward: { type: 'money', amount: 800 },
      },
    ],
    rewards: [{ type: 'money', amount: 2000 }, { type: 'item', id: 'mulberry_sapling', qty: 1 }],
    boon: 'The wind drops dead and every goat looks up. The cold cloud over the upper meadow tears open like wool pulled apart: the meadow '
      + 'is grazing again, silk moths will spin on the mountain, and Bram can find you finer breeds.',
    flag: 'rite.herd',
  },
] satisfies RiteDef[];
