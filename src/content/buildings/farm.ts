/**
 * Farm buildings built by Ilka at Brandt Carpentry (GDD §10). Costs in chimes + materials; capacity = animals
 * housed (coop/barn/pond/hive/silkhouse), machine slots (tea shed), or chest slots (storage shed).
 * Payback math: docs/design/economy.md §6 and §8. Owner: farmdata.
 *
 * Flags used in `when` (set by the lantern/rites system when a lantern is relit): 'lantern.leaf' (tea shed),
 * 'lantern.herd' (silkhouse), 'lantern.loam' (glasshouse restoration). Rename here if that system picks other ids.
 */
import type { BuildingDef } from '@/core/schema';

export default [
  // ── Animal housing ──
  {
    id: 'coop', name: 'Coop', kind: 'coop', size: [6, 3], days: 3, capacity: 6, interior: 'int.coop',
    description: 'A snug plank coop on stone feet, with a ramp and a little round door that squeaks.',
    cost: { money: 4000, items: [{ id: 'wood', qty: 300 }, { id: 'stone', qty: 100 }] },
  },
  {
    id: 'coop_large', name: 'Big Coop', kind: 'coop', size: [6, 3], days: 3, capacity: 12, interior: 'int.coop_large', upgradesFrom: 'coop',
    description: 'The coop raised a storey, with nesting shelves and a warm loft that smells of straw.',
    cost: { money: 10000, items: [{ id: 'wood', qty: 400 }, { id: 'stone', qty: 150 }, { id: 'clay', qty: 40 }] },
  },
  {
    id: 'barn', name: 'Barn', kind: 'barn', size: [7, 4], days: 3, capacity: 6, interior: 'int.barn',
    description: 'A broad cedar barn with a mossy shingle roof and a hay door that bangs in the wind.',
    cost: { money: 6000, items: [{ id: 'wood', qty: 350 }, { id: 'stone', qty: 150 }] },
  },
  {
    id: 'barn_large', name: 'Big Barn', kind: 'barn', size: [7, 4], days: 3, capacity: 12, interior: 'int.barn_large', upgradesFrom: 'barn',
    description: 'The barn lengthened by four stalls, with a hay loft whose dust glows in the evening light.',
    cost: { money: 12000, items: [{ id: 'wood', qty: 450 }, { id: 'stone', qty: 200 }, { id: 'hardwood', qty: 20 }] },
  },
  {
    id: 'silkhouse', name: 'Silkhouse', kind: 'silkhouse', size: [5, 3], days: 3, capacity: 8, interior: 'int.silkhouse',
    description: 'A long, shaded house of paper screens where trays of silk moths rustle like soft rain.',
    cost: { money: 8000, items: [{ id: 'wood', qty: 200 }, { id: 'bamboo', qty: 150 }, { id: 'clay', qty: 60 }] },
    when: { flag: 'lantern.herd' },
  },
  {
    id: 'hive_stand', name: 'Hive Stand', kind: 'hive', size: [3, 2], days: 1, capacity: 4,
    description: 'A roofed bench of four hive boxes that hums like a kettle about to boil.',
    cost: { money: 1500, items: [{ id: 'wood', qty: 80 }, { id: 'resin', qty: 10 }] },
  },
  {
    id: 'koi_pond', name: 'Koi Pond', kind: 'pond', size: [5, 4], days: 2, capacity: 8,
    description: 'A stone-rimmed pond fed by a bamboo spout, so clear you can count the pebbles on the bottom.',
    cost: { money: 5000, items: [{ id: 'stone', qty: 200 }, { id: 'clay', qty: 60 }] },
  },
  // ── Tea, storage and water ──
  {
    id: 'tea_shed', name: 'Tea Shed', kind: 'shed', size: [6, 4], days: 3, capacity: 12, interior: 'int.tea_shed',
    description: 'A breezy shed with slatted walls and drying shelves that smell of green leaf the whole year.',
    cost: { money: 5000, items: [{ id: 'wood', qty: 300 }, { id: 'bamboo', qty: 100 }, { id: 'clay', qty: 50 }] },
    when: { flag: 'lantern.leaf' },
  },
  {
    id: 'storage_shed', name: 'Storage Shed', kind: 'shed', size: [5, 3], days: 2, capacity: 16, interior: 'int.shed',
    description: 'A plain, dry shed with a latch that clicks and a floor that never gets muddy.',
    cost: { money: 3000, items: [{ id: 'wood', qty: 250 }] },
  },
  {
    id: 'well', name: 'Well', kind: 'utility', size: [3, 3], days: 2,
    description: 'A stone well with a cedar bucket whose rope creaks; it counts as a water source for flumes.',
    cost: { money: 1000, items: [{ id: 'stone', qty: 75 }] },
  },
  // ── Farmhouse: the starting house and its three upgrades ──
  {
    id: 'farmhouse', name: 'Farmhouse', kind: 'house', size: [7, 5], days: 0, interior: 'int.farmhouse',
    description: "Your grandmother's one-room house, all creaking boards and a hearth that still smells of cedar smoke.",
    cost: { money: 0, items: [] },
  },
  {
    id: 'farmhouse_kitchen', name: 'Farmhouse with Kitchen', kind: 'house', size: [7, 5], days: 3, interior: 'int.farmhouse_2', upgradesFrom: 'farmhouse',
    description: 'A new kitchen wing with a clay stove and a window over the terraces that steams up at dinner.',
    cost: { money: 10000, items: [{ id: 'wood', qty: 450 }] },
  },
  {
    id: 'farmhouse_cellar', name: 'Farmhouse with Cellar', kind: 'house', size: [7, 5], days: 3, interior: 'int.farmhouse_3', upgradesFrom: 'farmhouse_kitchen',
    description: 'A stone cellar dug under the house, cool and dark, that smells of earth and slowly aging tea.',
    cost: { money: 50000, items: [{ id: 'hardwood', qty: 150 }, { id: 'stone', qty: 300 }] },
  },
  {
    id: 'farmhouse_loft', name: 'Farmhouse with Second Room', kind: 'house', size: [8, 5], days: 3, interior: 'int.farmhouse_4', upgradesFrom: 'farmhouse_cellar',
    description: 'A second room under the eaves where rain drums on the roof and a paper lantern hangs by the bed.',
    cost: { money: 100000, items: [{ id: 'hardwood', qty: 300 }, { id: 'iron_bar', qty: 10 }] },
  },
  // ── Glasshouse (restored by the Loam lantern's boon; free once the flag is set) ──
  {
    id: 'glasshouse', name: 'Glasshouse', kind: 'greenhouse', size: [7, 6], days: 0, interior: 'int.glasshouse',
    description: 'The old glasshouse made whole again, its panes beaded with warm condensation even in snow.',
    cost: { money: 0, items: [] },
    when: { flag: 'lantern.loam' },
  },
] satisfies BuildingDef[];
