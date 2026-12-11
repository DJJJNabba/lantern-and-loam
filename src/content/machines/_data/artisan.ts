/**
 * Artisan, processing and utility machines. Order inside `processes` matters (row.ts rule 1).
 * External ids used: wood, resin, coal (wilddata); copper_ore…moonsteel_ore and *_bar (depthsdata).
 */
import { ALL_CROP_ROWS, produceId, seedId } from '../../crops/_data';
import { proc, type MachineRow } from './row';

const H = 60;
const DAY = 1440;

/** Seed maker: produce → 2 seeds (1 for rare crops). Tea cultivars and berry bushes are propagated by cuttings, not seed. */
const seedMakerProcesses = ALL_CROP_ROWS
  .filter((r) => r.kind !== 'bush')
  .map((r) => proc(produceId(r), 1, seedId(r), DAY, { out: r.tags.includes('rare') ? 1 : 2, keep: false }));

export const ARTISAN_MACHINES: MachineRow[] = [
  {
    id: 'machine.pickling_crock', item: 'pickling_crock', name: 'Pickling Crock', price: 40, tags: ['artisan_machine'],
    desc: 'A squat brown crock with a water-sealed lid that burps quietly every few hours.',
    processes: [
      proc('cabbage', 1, 'ember_kraut', 5 * DAY, { extra: [{ id: 'chili', qty: 2 }] }),
      proc('duck_egg', 1, 'salted_duck_egg', 3 * DAY),
      proc('#vegetable', 1, 'pickles', 4 * DAY, { flavor: true }), // final wave 2 → 4 days (balance.md §8)
    ],
  },
  {
    id: 'machine.preserves_pot', item: 'preserves_pot', name: 'Preserves Pot', price: 50, tags: ['artisan_machine'],
    desc: 'A heavy copper pot on its own little stove, forever smelling of hot sugar.',
    processes: [
      proc('red_bean', 4, 'sweet_bean_paste', DAY),
      proc('#fruit', 1, 'preserves', 3 * DAY, { flavor: true }),
    ],
  },
  {
    id: 'machine.fermenting_cask', item: 'fermenting_cask', name: 'Fermenting Cask', price: 120, tags: ['artisan_machine'],
    desc: 'A cedar cask bound in split bamboo that gurgles faintly when you lean an ear against it.',
    processes: [
      proc('polished_rice', 2, 'clear_rice_wine', 5 * DAY),
      proc('rice', 2, 'rice_wine', 5 * DAY),
      proc('sticky_rice', 2, 'sweet_rice_wine', 4 * DAY),
      proc('black_rice', 2, 'ink_rice_wine', 6 * DAY),
      proc('#honey', 1, 'hill_mead', 5 * DAY),
      proc('#fruit', 1, 'fruit_wine', 7 * DAY, { flavor: true }),
    ],
  },
  {
    id: 'machine.vinegar_jar', item: 'vinegar_jar', name: 'Vinegar Jar', price: 60, tags: ['artisan_machine'],
    desc: 'A tall glazed jar with a cloth over its mouth and a sharp smell that makes you blink.',
    processes: [
      proc('rice_wine', 1, 'rice_vinegar', 5 * DAY),
      proc('#fruit', 1, 'fruit_vinegar', 5 * DAY, { flavor: true }),
    ],
  },
  {
    id: 'machine.miso_vat', item: 'miso_vat', name: 'Miso Vat', price: 130, size: [1, 1], tags: ['artisan_machine'],
    desc: 'A wide wooden vat weighted with river stones, smelling deeply of salt and earth.',
    processes: [
      proc('soybean', 4, 'miso', 7 * DAY, { extra: [{ id: 'rice', qty: 1 }] }),
      proc('roasted_soybean', 3, 'soy_sauce', 10 * DAY),
    ],
  },
  {
    id: 'machine.cheese_press', item: 'cheese_press', name: 'Cheese Press', price: 90, tags: ['artisan_machine', 'dairy'],
    desc: 'A screw press of dark oak whose wooden thread squeaks with every turn.',
    processes: [
      proc('cream_top_milk', 1, 'cheese', 3 * DAY, { out: 2 }),
      proc('milk', 1, 'cheese', 3 * DAY),
      proc('rich_goat_milk', 1, 'goat_cheese', 3 * DAY, { out: 2 }),
      proc('goat_milk', 1, 'goat_cheese', 3 * DAY),
    ],
  },
  {
    id: 'machine.churn', item: 'churn', name: 'Butter Churn', price: 45, tags: ['artisan_machine', 'dairy'],
    desc: 'A tall wooden churn whose dasher thumps with a sound like a slow heartbeat.',
    processes: [
      proc('cream_top_milk', 1, 'butter', 3 * H, { out: 2 }),
      proc('milk', 1, 'butter', 3 * H),
    ],
  },
  {
    id: 'machine.oil_press', item: 'oil_press', name: 'Oil Press', price: 110, size: [1, 1], tags: ['artisan_machine'],
    desc: 'A wedge press of iron-banded timber that leaves your hands smelling of toasted seed.',
    processes: [
      proc('sesame', 3, 'sesame_oil', DAY),
      proc('perilla', 4, 'perilla_oil', DAY),
    ],
  },
  {
    id: 'machine.loom', item: 'loom', name: 'Loom', price: 160, size: [2, 1], tags: ['artisan_machine', 'cloth'],
    desc: 'A frame loom of pale ash whose shuttle clacks back and forth like a woodpecker.',
    processes: [
      proc('moonsilk_cocoon', 2, 'moonsilk_bolt', DAY),
      proc('silk_cocoon', 3, 'silk_bolt', DAY),
      proc('cloud_angora', 1, 'cloud_yarn', 12 * H),
      proc('angora_wool', 1, 'angora_yarn', 12 * H),
    ],
  },
  {
    id: 'machine.drying_rack', item: 'drying_rack', name: 'Drying Rack', price: 35, tags: ['artisan_machine'],
    desc: 'Strings and slatted shelves under a little roof, swinging gently in the breeze.',
    processes: [
      proc('persimmon', 3, 'amber_persimmon', 3 * DAY),
      proc('#mushroom', 2, 'dried_mushroom', DAY, { flavor: true }),
      proc('#fruit', 3, 'dried_fruit', 2 * DAY, { flavor: true }),
      proc('#herb', 3, 'dried_herb', DAY, { flavor: true }),
    ],
  },
  {
    id: 'machine.mill', item: 'mill', name: 'Grain Mill', price: 140, size: [2, 2], tags: ['artisan_machine'],
    desc: 'A hand-turned mill of two great stones that dusts everything nearby a soft grey.',
    processes: [
      proc('buckwheat', 2, 'buckwheat_flour', 1 * H),
      proc('rice', 2, 'rice_flour', 1 * H),
      proc('millet', 2, 'grain_mash', 1 * H, { out: 5, keep: false }),
    ],
  },
  {
    id: 'machine.rice_polisher', item: 'rice_polisher', name: 'Rice Polisher', price: 70, tags: ['artisan_machine'],
    desc: 'A foot-treadle drum that rolls rice in a hiss of husk and pale bran dust.',
    processes: [proc('rice', 1, 'polished_rice', 2 * H)],
  },
  {
    id: 'machine.bee_hive', item: 'bee_hive', name: 'Bee Hive', price: 80, tags: ['artisan_machine', 'producer'],
    desc: 'A stacked box hive of cedar and straw that hums louder on warm afternoons.',
    prompt: 'Collect',
    processes: [],
    /**
     * Input-less producer. Every `minutes` (in listed seasons) one item is ready. Item: the honey of the nearest
     * fully-grown crop tagged 'flower' within `radius` tiles (output `item` with meta.of = that flower id);
     * otherwise a `special` match (crop or tree id within radius → fixed item); otherwise `fallback`.
     */
    props: {
      producer: {
        item: 'honey', minutes: 4 * DAY, radius: 5, flavorFromTag: 'flower', fallback: 'wild_honey',
        seasons: ['spring', 'summer', 'autumn'],
        special: { buckwheat: 'buckwheat_honey', sweet_chestnut: 'chestnut_honey' },
      },
    },
  },
  {
    id: 'machine.incense_roller', item: 'incense_roller', name: 'Incense Roller', price: 60, tags: ['artisan_machine', 'spirit'],
    desc: 'A slanted cedar board and a pot of resin paste that leaves your fingers sticky and fragrant.',
    processes: [
      proc('#flower', 2, 'incense', 12 * H, { flavor: true, extra: [{ id: 'resin', qty: 1 }] }),
      proc('#herb', 2, 'incense', 12 * H, { flavor: true, extra: [{ id: 'resin', qty: 1 }] }),
    ],
  },
  {
    id: 'machine.seed_maker', item: 'seed_maker', name: 'Seed Sorter', price: 150, tags: ['artisan_machine'],
    desc: 'A rattling wooden box of sieves and tiny drawers that sorts good seed from chaff.',
    processes: seedMakerProcesses,
  },
  {
    id: 'machine.furnace', item: 'furnace', name: 'Furnace', price: 100, tags: ['smelter'],
    desc: 'A squat clay-and-stone furnace whose belly glows orange and ticks as it cools.',
    fuel: { id: 'coal', qty: 1 },
    light: { radius: 40, color: [1, 0.5, 0.2], intensity: 0.8, flicker: 0.5, on: 'always' },
    // Mirrors SMELTING in src/content/items/depths_minerals.ts (moonsteel needs a second coal as an extra).
    processes: [
      proc('copper_ore', 5, 'copper_bar', 30, { keep: false }),
      proc('iron_ore', 5, 'iron_bar', 2 * H, { keep: false }),
      proc('silver_ore', 5, 'silver_bar', 4 * H, { keep: false }),
      proc('gold_ore', 5, 'gold_bar', 5 * H, { keep: false }),
      proc('moonsteel_ore', 5, 'moonsteel_bar', 8 * H, { keep: false, extra: [{ id: 'coal', qty: 1 }] }),
    ],
  },
  {
    id: 'machine.charcoal_kiln', item: 'charcoal_kiln', name: 'Charcoal Kiln', price: 70, tags: ['smelter'],
    desc: 'A turf-covered clay dome that leaks thin blue smoke and smells of a doused campfire.',
    light: { radius: 20, color: [1, 0.45, 0.2], intensity: 0.4, flicker: 0.6, on: 'dark' },
    processes: [proc('wood', 10, 'coal', 12 * H, { keep: false })],
  },
];
