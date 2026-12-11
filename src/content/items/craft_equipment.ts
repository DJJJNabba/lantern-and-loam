/**
 * Crafted equipment and materials that no other data file defines. Owner: craftdata.
 * - tapper / brass_tapper place the wild agent's objects `tapper.wood` / `tapper.brass` (behaviour 'tapper').
 * - fish_trap places `craft.fish_trap` (src/content/objects/craft_placeables.ts, behaviour 'fish_trap').
 * - bark_paper is the paper for lanterns, cut-outs and festival crafts.
 * - lamp_oil / tallow_candle: hand-lantern fuel, effect 'lantern_fuel' (value = minutes of light). See crafting.md §10.
 * - root_bait / fin_bait reuse the fishing system's existing bait effect ids (wilds.md §2.4).
 * Recipes: src/content/recipes/crafting_*.ts. Doc: docs/design/crafting.md §4.
 */
import type { ItemDef } from '@/core/schema';

export default [
  {
    id: 'tapper', name: 'Tapper', category: 'craftable', price: 40, places: 'tapper.wood',
    tags: ['craftable', 'farm_equipment', 'tapper'],
    description: 'A wooden spout and a lidded cedar cup that knocks hollowly against the bark when the wind blows.',
  },
  {
    id: 'brass_tapper', name: 'Brass Tapper', category: 'craftable', price: 150, places: 'tapper.brass',
    tags: ['craftable', 'farm_equipment', 'tapper'],
    description: 'A bright brass tap with a fine-threaded spout that draws sap twice as fast and drips with a tiny bell-note.',
  },
  {
    id: 'fish_trap', name: 'Bamboo Fish Trap', category: 'craftable', price: 30, places: 'craft.fish_trap',
    tags: ['craftable', 'farm_equipment', 'fish_trap'],
    description: 'A woven bamboo cone with a funnel mouth, smelling of wet reeds even when it is bone dry.',
  },
  {
    id: 'bark_paper', name: 'Bark Paper', category: 'resource', price: 4, buyPrice: 10,
    tags: ['paper', 'craft_material'],
    description: 'A rough sheet of pressed fibre and sap that glows warm and amber when a light is held behind it.',
  },
  {
    id: 'lamp_oil', name: 'Lamp Oil', category: 'misc', price: 50, buyPrice: 120,
    tags: ['fuel', 'lantern_fuel'], effect: { id: 'lantern_fuel', value: 240 },
    description: 'A stoppered flask of pressed-seed oil that burns clean with a faint smell of toasted sesame.',
  },
  {
    id: 'tallow_candle', name: 'Tallow Candle', category: 'misc', price: 12, buyPrice: 30,
    tags: ['fuel', 'lantern_fuel', 'light'], effect: { id: 'lantern_fuel', value: 180 },
    description: 'A stubby yellow candle rendered from cave tallow that gutters and smells faintly of mutton.',
  },
  {
    id: 'root_bait', name: 'Rootnose Bait', category: 'bait', price: 2,
    tags: ['bait'], effect: { id: 'bait.basic', value: 0.35 },
    description: 'Chopped rootnose whiskers that twitch on the hook long after they have any right to.',
  },
  {
    id: 'fin_bait', name: 'Seam-Fin Lure', category: 'bait', price: 10,
    tags: ['bait', 'glow'], effect: { id: 'bait.glow', value: 3 },
    description: 'A strip of seam-eel fin that shimmers through dark water like a falling coin.',
  },
] satisfies ItemDef[];
