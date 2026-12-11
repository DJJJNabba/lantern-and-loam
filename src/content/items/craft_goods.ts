/**
 * Crafted remedies and festival crafts. Owner: craftdata.
 * Remedies are edible (applied/drunk) and restore health; festival crafts are gift/decoration items tagged
 * `festival` + `festival.<id>` for the festival and gift systems. Recipes: recipes/crafting_supplies.ts.
 */
import type { ItemDef } from '@/core/schema';

const fest = (id: string, name: string, price: number, festival: string, description: string): ItemDef => ({
  id, name, category: 'misc', price, description, tags: ['festival', `festival.${festival}`, 'gift', 'craft_gift'],
});

export default [
  // ── remedies (Vey Apothecary; craft at the workbench) ──────────────────────────────────────────────────────────
  {
    id: 'wardwort_salve', name: 'Wardwort Salve', category: 'misc', price: 70, tags: ['remedy', 'medicinal'],
    edible: { energy: 0, health: 60 },
    description: 'A green salve in a clam shell that stings for a heartbeat and then goes pleasantly cool.',
  },
  {
    id: 'ember_salve', name: 'Ember Salve', category: 'misc', price: 140, tags: ['remedy', 'medicinal', 'warm'],
    edible: { energy: 0, health: 140, buffs: [{ stat: 'defense', amount: 1, minutes: 240 }] },
    description: 'A thick red balm cut with wyrm scale that smells of hot iron and draws the burn out of any wound.',
  },
  {
    id: 'dreamless_draught', name: 'Dreamless Draught', category: 'misc', price: 110, tags: ['remedy', 'medicinal', 'drink'],
    edible: { energy: 60, health: 20, drink: true, buffs: [{ stat: 'regen', amount: 2, minutes: 480 }] },
    description: 'A small inky vial that tastes of berries and soot and settles over you like a heavy quilt.',
  },

  // ── festival crafts (one per festival; Lanternfall's is the existing floating lantern) ──────────────────────────
  fest('flag_ribbon', 'Flag Ribbon', 20, 'first_flush',
    'A strip of green cloth tied in the tea-picker\'s knot that snaps cheerfully on a lantern post.'),
  fest('petal_garland', 'Petal Garland', 60, 'mistblossom_viewing',
    'Mistblossom petals strung on thread, so light they drift sideways when anyone laughs nearby.'),
  fest('vigil_lantern_hood', 'Vigil Lantern Hood', 25, 'firefly_vigil',
    'An indigo paper hood that turns a lantern\'s glare into a soft blue smudge for the firefly walk.'),
  fest('rice_sheaf_bundle', 'Rice Sheaf Bundle', 90, 'harvest_table',
    'Rice stalks bound with red cord for a lantern post, whispering and rattling with dry grain.'),
  fest('bath_salts', 'Steamrest Bath Salts', 70, 'steam_snow_fair',
    'Spring salt ground with herbs in a linen pouch that smells like a hot bath on a snowy night.'),
  fest('nine_dot_cutout', 'Nine-Dot Paper Cut', 15, 'long_night_kindling',
    'A paper square cut with nine holes in a ring that throws nine little suns on the wall by candlelight.'),
] satisfies ItemDef[];
