/**
 * The tea-craft machines (GDD §6). Leaf GRADE decides batch size at the withering rack — that is how a single
 * First Flush leaf and three Common leaves both become one Withered Leaf of similar value (economy.md §5).
 */
import { proc, type MachineRow } from './row';

const H = 60;
const DAY = 1440;

export const TEA_MACHINES: MachineRow[] = [
  {
    id: 'machine.withering_rack', item: 'withering_rack', name: 'Withering Rack', price: 60, tags: ['tea_machine'],
    desc: 'Tiers of woven bamboo trays that creak softly as the leaves on them sigh and slump.',
    processes: [
      proc('tea_bud', 2, 'white_tea', DAY), // the long "sun wither": bud-only white tea needs nothing else
      proc('tea_leaf_first_flush', 1, 'withered_leaf', 6 * H),
      proc('tea_leaf', 3, 'withered_leaf', 6 * H),
      proc('tea_leaf_bold', 3, 'withered_leaf', 6 * H),
      proc('tea_leaf_broad', 4, 'withered_broad_leaf', 8 * H),
    ],
  },
  {
    id: 'machine.rolling_table', item: 'rolling_table', name: 'Rolling Table', price: 80, tags: ['tea_machine'],
    desc: 'A low table of oiled cypress, its top worn into shallow hollows by generations of rolling palms.',
    processes: [
      proc('withered_leaf', 1, 'rolled_leaf', 2 * H),
      proc('withered_broad_leaf', 1, 'leaf_cake', 3 * H),
    ],
  },
  {
    id: 'machine.oxidation_basket', item: 'oxidation_basket', name: 'Oxidation Basket', price: 50, tags: ['tea_machine'],
    desc: 'A deep, lidded basket lined with damp cloth that smells of orchids one hour and malt the next.',
    // pick: 'elapsed' — see row.ts rule 3. Collect after 3 h for oolong-stage leaf; leave it overnight for black.
    props: { pick: 'elapsed' },
    processes: [
      proc('rolled_leaf', 1, 'oxidised_leaf_light', 3 * H),
      proc('rolled_leaf', 1, 'oxidised_leaf_full', 15 * H),
    ],
  },
  {
    id: 'machine.firing_pan', item: 'firing_pan', name: 'Firing Pan', price: 90, tags: ['tea_machine', 'roaster'],
    desc: 'A wide iron pan on a clay stove that ticks as it heats and smells of toasted leaves.',
    fuel: { id: 'wood', qty: 1 },
    light: { radius: 28, color: [1, 0.55, 0.25], intensity: 0.6, flicker: 0.4, on: 'dark' },
    processes: [
      proc('rolled_leaf', 1, 'green_tea', 2 * H),
      proc('oxidised_leaf_light', 1, 'oolong_tea', 2 * H),
      proc('oxidised_leaf_full', 1, 'black_tea', 2 * H),
      proc('tea_leaf_shade', 2, 'shade_flakes', 1 * H),
      proc('rice', 2, 'roasted_rice', 1 * H),
      proc('soybean', 2, 'roasted_soybean', 1 * H),
    ],
  },
  {
    id: 'machine.stone_mill', item: 'stone_mill', name: 'Stone Tea Mill', price: 110, tags: ['tea_machine'],
    desc: 'Two grooved granite wheels that grumble round so slowly you can count every turn.',
    processes: [proc('shade_flakes', 1, 'powdered_tea', 4 * H)],
  },
  {
    id: 'machine.tea_cellar_shelf', item: 'tea_cellar_shelf', name: 'Tea Cellar Shelf', price: 120, size: [2, 1], tags: ['tea_machine', 'cellar'],
    desc: 'A dark slatted shelf that smells of old wood, damp earth and a hundred forgotten tea cakes.',
    processes: [
      proc('leaf_cake', 1, 'dark_brick_tea', 10 * DAY),
      // Blends: insert the flower/fruit/herb; the finished tea is taken from your bag.
      proc('jasmine', 2, 'jasmine_green_tea', DAY, { extra: [{ id: 'green_tea', qty: 1 }] }),
      proc('plum', 1, 'plum_oolong', DAY, { extra: [{ id: 'oolong_tea', qty: 1 }] }),
      proc('ginger', 1, 'ginger_black_tea', DAY, { extra: [{ id: 'black_tea', qty: 1 }] }),
      proc('chrysanthemum', 1, 'chrysanthemum_white_tea', DAY, { extra: [{ id: 'white_tea', qty: 1 }] }),
      proc('roasted_rice', 1, 'toasted_rice_tea', DAY, { extra: [{ id: 'green_tea', qty: 1 }] }),
      proc('sunfruit', 1, 'sunfruit_black_tea', DAY, { extra: [{ id: 'black_tea', qty: 1 }] }),
    ],
  },
];
