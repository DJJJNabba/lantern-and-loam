/**
 * Shop and workplace fittings (owner: art-interiors). Sprites: src/art/interiors/shops.art.ts + work.art.ts.
 * Cooking pots / braziers / forge are lit by behaviour 'light' (anim `lit`, steam drawn in the sprite).
 */
import type { ObjectDef } from '@/core/schema';
import { FIRE, furnObject, type FurnSpec } from './furn_lib';

export const SHOP: FurnSpec[] = [
  // goods shelves
  { id: 'furn.shelf_seeds', name: 'Seed Shelf', size: [2, 1], desc: 'Shelves of seed packets, each with a little painted picture.', price: 160, tags: ['shelf', 'shop'] },
  { id: 'furn.shelf_jars', name: 'Jar Shelf', size: [2, 1], desc: 'Shelves of clay and glass jars: pickles, honey, oil.', price: 160, tags: ['shelf', 'shop'] },
  { id: 'furn.shelf_teaware', name: 'Teaware Shelf', size: [2, 1], desc: 'Teapots and stacked cups on display.', price: 180, tags: ['shelf', 'shop'] },
  { id: 'furn.shelf_cloth', name: 'Cloth Shelf', size: [2, 1], desc: 'Folded bolts of dyed cloth in every colour.', price: 180, tags: ['shelf', 'shop'] },
  { id: 'furn.shelf_remedies', name: 'Remedy Shelf', size: [2, 1], desc: 'Bottles, herb jars and string-tied paper packets.', price: 180, tags: ['shelf', 'shop'] },
  { id: 'furn.tool_rack', name: 'Tool Rack', size: [2, 1], desc: 'A board of pegs hung with a hoe, a rake, a sickle and a saw.', price: 140, tags: ['shop'] },
  { id: 'furn.fish_ice', name: 'Fish on Ice', size: [2, 1], item: false, desc: 'A trough of crushed ice and the morning\'s catch.', price: 0, tags: ['shop'] },
  // containers
  { id: 'furn.barrel', name: 'Barrel', desc: 'An iron-hooped barrel with a lid.', price: 40, tags: ['container'] },
  { id: 'furn.crate', name: 'Crate', desc: 'A plain slatted crate.', price: 20, tags: ['container'] },
  { id: 'furn.crate_produce', name: 'Produce Crate', desc: 'A crate topped with ripe persimmons.', price: 30, tags: ['container'] },
  { id: 'furn.crate_stack', name: 'Stacked Crates', desc: 'Two crates, one on the other.', price: 40, tags: ['container'] },
  { id: 'furn.sack', name: 'Grain Sack', desc: 'A tied sack of grain.', price: 20, tags: ['container'] },
  { id: 'furn.sack_rice', name: 'Rice Sack', desc: 'An open sack of white rice.', price: 20, tags: ['container'] },
  { id: 'furn.sacks', name: 'Pile of Sacks', size: [2, 1], desc: 'Three sacks slumped together.', price: 50, tags: ['container'] },
  { id: 'furn.crock', name: 'Storage Crock', desc: 'A big lidded clay crock with a paper label.', price: 60, tags: ['container'] },
  { id: 'furn.tea_chest', name: 'Tea Chest', desc: 'A wooden tea chest with a stamped paper label.', price: 70, tags: ['container', 'tea'] },
  // counters & display
  { id: 'furn.scales', name: 'Balance Scales', desc: 'Brass scales for weighing leaf and grain.', price: 120, tags: ['shop'] },
  { id: 'furn.display_table', name: 'Display Table', size: [2, 1], desc: 'A table with an indigo runner and baskets of produce.', price: 150, tags: ['shop', 'table'] },
  { id: 'furn.hanging_herbs', name: 'Drying Herbs', size: [2, 1], layer: 'overhead', desc: 'Bundles of herbs hung upside down from a pole.', price: 60 },
  { id: 'furn.tasting_counter', name: 'Tasting Counter', connects: 'tasting_counter', behavior: 'shop_counter', desc: 'A dark lacquered counter with a paper runner and tasting cups.', price: 160, tags: ['counter', 'tea'] },
  { id: 'furn.display_case', name: 'Display Case', size: [2, 1], behavior: 'display_case', prompt: 'Look', desc: 'A glass-topped case lined with plum cloth.', price: 300, tags: ['archive'] },
  { id: 'furn.display_case_filled', name: 'Relic Case', size: [2, 1], item: false, desc: 'A glass case of old relics: a bowl, a seal, a bird and a coin.', price: 0, tags: ['archive'] },
  { id: 'furn.apothecary_drawers', name: 'Apothecary Drawers', size: [2, 1], desc: 'Thirty little labelled drawers of roots, bark and seeds.', price: 450, tags: ['storage'] },
  { id: 'furn.mortar_table', name: 'Mortar Table', desc: 'A stone mortar and pestle on a small table.', price: 90 },
  // smithy & carpentry
  { id: 'furn.forge', name: 'Forge', size: [2, 2], behavior: 'light', item: false, light: FIRE(96, -16, 'always'), desc: 'A brick forge with a glowing coal bed.', price: 0, tags: ['light', 'smithy'] },
  { id: 'furn.anvil', name: 'Anvil', desc: 'An iron anvil on an oak stump.', price: 200, tags: ['smithy'] },
  { id: 'furn.bellows', name: 'Bellows', desc: 'A leather bellows on a wooden frame.', price: 90, tags: ['smithy'] },
  { id: 'furn.quench_trough', name: 'Quench Trough', size: [2, 1], desc: 'A stone trough of dark water with tongs across it.', price: 120, tags: ['smithy'] },
  { id: 'furn.carpenter_bench', name: 'Carpenter\'s Bench', size: [2, 1], desc: 'A trestle bench with a clamped plank, a plane and curly shavings.', price: 160 },
  { id: 'furn.lumber_stack', name: 'Lumber Stack', size: [2, 1], desc: 'Planks stacked on sleepers and strapped.', price: 80 },
  // kitchen & inn
  { id: 'furn.kettle_brazier', name: 'Kettle Brazier', behavior: 'light', prompt: 'Light', light: FIRE(48, -6, 'dark'), desc: 'An iron brazier with a kettle always on the boil.', price: 150, tags: ['light', 'kitchen'] },
  { id: 'furn.noodle_pot', name: 'Noodle Pot', behavior: 'light', prompt: 'Light', light: FIRE(40, -4, 'dark'), desc: 'A big pot of broth on a stone stove.', price: 150, tags: ['kitchen'] },
  { id: 'furn.bun_steamer', name: 'Bun Steamer', behavior: 'light', prompt: 'Light', light: FIRE(32, -2, 'dark'), desc: 'Woven steamer baskets stacked over a pot.', price: 120, tags: ['kitchen'] },
  { id: 'furn.inn_table', name: 'Inn Table', size: [2, 1], desc: 'A sturdy table set with two bowls and a flask.', price: 140, tags: ['table'] },
  { id: 'furn.bath_bucket', name: 'Bath Bucket', desc: 'A bamboo-hooped bucket with a ladle.', price: 40 },
  // school & archive
  { id: 'furn.reading_desk', name: 'Reading Desk', size: [2, 1], behavior: 'sign', prompt: 'Read', props: { text: 'The open page describes the nine lanterns of the terrace-builders.' }, desc: 'A sloped desk with an open book.', price: 220, tags: ['readable', 'table'] },
  { id: 'furn.school_desk', name: 'School Desk', desc: 'A small desk with a slate and chalk.', price: 60, tags: ['table'] },
  { id: 'furn.blackboard', name: 'Blackboard', size: [2, 1], tags: ['wall'], desc: 'A chalkboard with a sum and a star map.', price: 150 },
  { id: 'furn.globe', name: 'Sky Globe', desc: 'A starred globe of the night sky in a brass ring.', price: 260 },
];

export default SHOP.map(furnObject) satisfies ObjectDef[];
