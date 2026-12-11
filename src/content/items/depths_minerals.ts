/**
 * Hollow Stair minerals: the five metals (ore + bar), mistglass, embershard, 16 gems/minerals graded by depth,
 * and the four "stone eggs" (geodes) with their open tables.
 * Owner: depthsdata. Design doc: docs/design/depths.md §2.
 *
 * Canonical ids other agents rely on: copper_ore, iron_ore, silver_ore, gold_ore, moonsteel_ore,
 * copper_bar, iron_bar, silver_bar, gold_bar, moonsteel_bar, mistglass, embershard.
 */
import type { ItemDef } from '@/core/schema';

/** Smelting rule for the furnace system / recipe agent: 5 ore + 1 coal -> 1 bar, minutes of game time. */
export const SMELTING: { ore: string; bar: string; ore_qty: number; coal: number; minutes: number }[] = [
  { ore: 'copper_ore', bar: 'copper_bar', ore_qty: 5, coal: 1, minutes: 30 },
  { ore: 'iron_ore', bar: 'iron_bar', ore_qty: 5, coal: 1, minutes: 120 },
  { ore: 'silver_ore', bar: 'silver_bar', ore_qty: 5, coal: 1, minutes: 240 },
  { ore: 'gold_ore', bar: 'gold_bar', ore_qty: 5, coal: 1, minutes: 300 },
  { ore: 'moonsteel_ore', bar: 'moonsteel_bar', ore_qty: 5, coal: 2, minutes: 480 },
];

/** One weighted entry of a stone-egg open table. */
export interface GeodeRoll { item: string; weight: number; qty?: number | [number, number] }

/**
 * Open tables for stone eggs (cracked by Garrick at the Delvers' Lodge for 25 chimes, or by Hale at the forge).
 * Roll one entry by weight. Relic entries only pay out until that relic has been donated once (then reroll).
 */
export const GEODE_TABLES: Record<string, GeodeRoll[]> = {
  stone_egg: [
    { item: 'stone', weight: 18, qty: [2, 5] },
    { item: 'clay', weight: 10, qty: [1, 3] },
    { item: 'copper_ore', weight: 16, qty: [3, 6] },
    { item: 'iron_ore', weight: 10, qty: [2, 4] },
    { item: 'coal', weight: 8, qty: [1, 2] },
    { item: 'cellar_quartz', weight: 10 },
    { item: 'ochre_nodule', weight: 10 },
    { item: 'loam_agate', weight: 6 },
    { item: 'drip_calcite', weight: 6 },
    { item: 'glowmoss_jasper', weight: 4 },
    { item: 'cave_pearl', weight: 2 },
    { item: 'relic_mica_pane', weight: 1 },
  ],
  mist_egg: [
    { item: 'stone', weight: 10, qty: [3, 6] },
    { item: 'silver_ore', weight: 14, qty: [3, 6] },
    { item: 'mistglass', weight: 14, qty: [1, 3] },
    { item: 'iron_ore', weight: 8, qty: [4, 8] },
    { item: 'bellstone', weight: 9 },
    { item: 'vault_jade', weight: 6 },
    { item: 'lamp_amber', weight: 6 },
    { item: 'fogspar', weight: 7 },
    { item: 'veil_opal', weight: 3 },
    { item: 'relic_votive_heron', weight: 1 },
  ],
  ember_egg: [
    { item: 'coal', weight: 14, qty: [2, 4] },
    { item: 'gold_ore', weight: 14, qty: [3, 6] },
    { item: 'embershard', weight: 12, qty: [1, 3] },
    { item: 'silver_ore', weight: 8, qty: [4, 8] },
    { item: 'smokeglass', weight: 10 },
    { item: 'cinder_garnet', weight: 6 },
    { item: 'fogspar', weight: 4 },
    { item: 'veil_opal', weight: 3 },
    { item: 'relic_votive_bear', weight: 1 },
  ],
  heart_egg: [
    { item: 'moonsteel_ore', weight: 12, qty: [2, 5] },
    { item: 'gold_ore', weight: 10, qty: [4, 8] },
    { item: 'embershard', weight: 6, qty: [2, 3] },
    { item: 'mistglass', weight: 6, qty: [2, 3] },
    { item: 'moonmilk_stone', weight: 10 },
    { item: 'dreamstone', weight: 6 },
    { item: 'cinder_garnet', weight: 4 },
    { item: 'veil_opal', weight: 4 },
    { item: 'warden_eye', weight: 1 },
    { item: 'relic_votive_owl', weight: 1 },
  ],
};

const ore = (id: string, name: string, price: number, description: string, depth: number): ItemDef =>
  ({ id, name, description, category: 'ore', price, tags: ['ore', 'metal', 'smeltable', `depth.${depth}`] });
const bar = (id: string, name: string, price: number, description: string): ItemDef =>
  ({ id, name, description, category: 'bar', price, tags: ['bar', 'metal'] });
const gem = (id: string, name: string, price: number, depth: number, description: string, lore: string,
  category: 'gem' | 'mineral' = 'gem', extra: string[] = []): ItemDef =>
  ({ id, name, description, category, price, lore, tags: [category, 'archive.minerals', `depth.${depth}`, ...extra] });

const DEFS: ItemDef[] = [
  // ── Ores ───────────────────────────────────────────────────────────────────
  ore('copper_ore', 'Copper Ore', 5, 'A lump of greenish ore that leaves a sour, penny-bright smell on your fingers.', 1),
  ore('iron_ore', 'Iron Ore', 10, 'Rust-red ore heavy enough to make the backpack strap creak.', 2),
  ore('silver_ore', 'Silver Ore', 18, 'Pale ore threaded with bright lines that catch lamplight like frost.', 3),
  ore('gold_ore', 'Gold Ore', 30, 'Ore flecked with warm yellow that stays faintly warm in the palm.', 5),
  ore('moonsteel_ore', 'Moonsteel Ore', 60, 'Blue-white ore that hums at the edge of hearing when held to your ear.', 6),

  // ── Bars ───────────────────────────────────────────────────────────────────
  bar('copper_bar', 'Copper Bar', 60, 'A rosy bar that rings a soft, low note when tapped with a fingernail.'),
  bar('iron_bar', 'Iron Bar', 120, 'A dull grey bar with a hammered skin that smells of the forge for days.'),
  bar('silver_bar', 'Silver Bar', 220, 'A cool, bright bar that fogs with your breath and clears in a heartbeat.'),
  bar('gold_bar', 'Gold Bar', 360, 'A small bar so heavy for its size that it tugs your wrist down.'),
  bar('moonsteel_bar', 'Moonsteel Bar', 700, 'A bar the colour of moonlight on snow that never quite warms in the hand.'),

  // ── Special stone ──────────────────────────────────────────────────────────
  {
    id: 'mistglass', name: 'Mistglass', category: 'mineral', price: 45,
    description: 'A shard of cloudy crystal with a wisp of fog slowly turning inside it.',
    tags: ['mineral', 'mistglass', 'lantern_glass', 'spirit', 'depth.4'],
    lore: 'Lamplighters of old glazed the nine great lanterns with it, so the flame would wear a little weather.',
  },
  {
    id: 'embershard', name: 'Embershard', category: 'mineral', price: 55,
    description: 'A splinter of red stone that glows brighter when you blow on it, like a coal.',
    tags: ['mineral', 'embershard', 'fuel', 'warm', 'depth.5'],
    lore: 'Delvers kept one in a pocket through winter; it never burns cloth, only cold.',
  },

  // ── Gems and minerals by depth (16) ────────────────────────────────────────
  // Root Cellars (1-10)
  gem('cellar_quartz', 'Cellar Quartz', 15, 1, 'A milky quartz point with a crust of cellar soil still caught in its base.',
    'Storage jars were packed around quartz to keep the roots inside from sprouting.', 'mineral'),
  gem('ochre_nodule', 'Ochre Nodule', 12, 1, 'A soft yellow lump that leaves a warm streak of colour on anything it rubs.',
    'Every mason\'s mark in the Stair was first drawn in ochre, then cut.', 'mineral', ['dye']),
  gem('loam_agate', 'Loam Agate', 30, 1, 'A brown agate banded like terrace walls seen from the valley floor.',
    'Children of the terrace-builders were given one at their first planting.'),
  // Drip Galleries (11-20)
  gem('drip_calcite', 'Drip Calcite', 25, 2, 'A honey-coloured rhomb that doubles every line you look at through it.',
    'Read through calcite, the old tally cords appear to have twice the knots.', 'mineral'),
  gem('glowmoss_jasper', 'Glowmoss Jasper', 35, 2, 'Green jasper with moss-shaped veins that glow faintly when the lamp goes out.',
    'Glow-moss roots into this stone and nothing else; no one knows which came first.', 'mineral'),
  gem('cave_pearl', 'Cave Pearl', 60, 2, 'A perfectly round stone pearl polished by centuries of dripping, cold as well water.',
    'One pearl grows for every thousand years a single drip falls in the same place.'),
  // Lantern Vaults (21-30)
  gem('bellstone', 'Bellstone', 70, 3, 'A grey stone that rings a clear, small note when flicked.',
    'Vault doors were hung with bellstone so the dark would announce anyone coming.', 'mineral'),
  gem('lamp_amber', 'Lamp Amber', 90, 3, 'Old amber with a tiny moth caught mid-flight, smelling of pine when warmed.',
    'Said to be lantern resin that dripped and never stopped remembering the light.'),
  gem('vault_jade', 'Vault Jade', 110, 3, 'Deep green jade, smooth as a worn step and cool even in a warm pocket.',
    'The builders paid the Wardens\' first tithe in jade, laid on the offering stones.'),
  // Mistglass Seams (31-40)
  gem('fogspar', 'Fogspar', 150, 4, 'A clear blade of crystal that clouds over whenever someone nearby sighs.',
    'Mist-readers say fogspar keeps every breath that has ever fogged it.'),
  gem('veil_opal', 'Veil Opal', 190, 4, 'An opal whose colours drift slowly, like weather crossing a far valley.',
    'Hush, the Snow Owl, is said to have eyes of veil opal under the moon.', 'gem', ['rare']),
  // Ember Roots (41-50)
  gem('smokeglass', 'Smokeglass', 140, 5, 'Natural black glass with a faint smell of woodsmoke that never fades.',
    'Knapped into blades by the first delvers, before anyone smelted iron here.', 'mineral'),
  gem('cinder_garnet', 'Cinder Garnet', 220, 5, 'A dark red garnet that throws tiny sparks of light when turned near a fire.',
    'Oben the Honey Bear is said to keep one under his tongue through the winter sleep.'),
  // Sleeping Deep (51-60)
  gem('moonmilk_stone', 'Moonmilk Stone', 260, 6, 'A soft white stone that leaves a cool, chalky shimmer on the fingertips.',
    'The Deep sweats moonmilk where the mountain dreams closest to the surface.', 'mineral'),
  gem('dreamstone', 'Dreamstone', 380, 6, 'A violet stone that shows a different pattern each time you look away and back.',
    'Sleeping on dreamstone shows you the terraces as they were, all nine lanterns lit.', 'gem', ['rare', 'spirit']),
  gem('warden_eye', 'Warden\'s Eye', 700, 6, 'A gold-ringed amber sphere that seems, now and then, to blink.',
    'Dolm the Delving Badger leaves one behind for each delver who reaches the heart and turns back kindly.',
    'gem', ['rare', 'spirit', 'offering.moon']),

  // ── Stone eggs (geodes) ────────────────────────────────────────────────────
  {
    id: 'stone_egg', name: 'Stone Egg', category: 'misc', price: 25,
    description: 'A round, rough stone that rattles faintly when you shake it by your ear.',
    tags: ['geode', 'depth.1'], effect: { id: 'geode', value: 1 },
    lore: 'Garrick cracks them on the Lodge step with one tap of a horn hammer. "Never two," he says.',
  },
  {
    id: 'mist_egg', name: 'Mist Egg', category: 'misc', price: 60,
    description: 'A grey stone egg that sweats beads of cold dew even in a dry pocket.',
    tags: ['geode', 'depth.4'], effect: { id: 'geode', value: 2 },
  },
  {
    id: 'ember_egg', name: 'Ember Egg', category: 'misc', price: 90,
    description: 'A black stone egg that is warm on one side and cold on the other.',
    tags: ['geode', 'depth.5'], effect: { id: 'geode', value: 3 },
  },
  {
    id: 'heart_egg', name: 'Heart Egg', category: 'misc', price: 150,
    description: 'A smooth pale stone egg with a slow beat you feel more than hear.',
    tags: ['geode', 'depth.6', 'rare'], effect: { id: 'geode', value: 4 },
  },
];

export default DEFS;
