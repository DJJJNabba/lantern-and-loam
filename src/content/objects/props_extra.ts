/**
 * Extra props requested by the map makers (owner: art-direction). Sprites: src/art/props_extra/props.art.ts.
 * All are map scenery (no item, remove 'none'); wall pieces carry tag 'wall' and go on the LOWER row of a wall face.
 * Village well: use `struct.well` (stands on land). Stone toad: `struct.stone_toad` (yard_animals).
 */
import type { ObjectDef } from '@/core/schema';

const defs: ObjectDef[] = [
  // interiors
  { id: 'prop.telescope', name: 'Telescope', size: [1, 1], shadow: 'cast', prompt: 'Look', tags: ['decor', 'study'] },
  { id: 'prop.wall_nets', name: 'Hanging Nets', size: [2, 1], solid: false, shadow: 'none', tags: ['wall', 'decor', 'fishing'] },
  { id: 'prop.wall_floats', name: 'Carved Floats', size: [1, 1], solid: false, shadow: 'none', tags: ['wall', 'decor', 'fishing'] },
  { id: 'prop.wall_map', name: 'Map of the Hollow Stair', size: [2, 1], solid: false, shadow: 'none', behavior: 'sign', prompt: 'Read',
    props: { text: 'A hand-drawn map of the Hollow Stair: a switchback path, nine steps marked in ink, a red seal at the top.' }, tags: ['wall', 'decor', 'map'] },
  { id: 'prop.rite_calendar', name: 'Rite Calendar', size: [1, 1], solid: false, shadow: 'none', behavior: 'sign', prompt: 'Read',
    props: { text: 'Nine lantern boxes in a grid. Someone has inked the first three in amber.' }, tags: ['wall', 'decor', 'rites'] },
  { id: 'prop.weapon_rack', name: 'Weapon Rack', size: [2, 1], shadow: 'blob', tags: ['decor', 'combat'] },
  { id: 'prop.fish_tank', name: 'Fish Tank', size: [2, 1], shadow: 'blob', props: { anim: 'idle' }, tags: ['decor', 'fishing'] },
  { id: 'prop.trophy_shelf', name: 'Trophy Shelf', size: [2, 1], shadow: 'blob', tags: ['decor'] },
  { id: 'prop.cellar_stair', name: 'Cellar Stair', size: [2, 1], layer: 'floor', solid: false, shadow: 'none', tags: ['stairs', 'decor'] },
  // outdoors
  { id: 'prop.laundry_line', name: 'Laundry Line', size: [3, 1], shadow: 'cast', sway: 1.2, tags: ['decor', 'village'] },
  { id: 'prop.tea_rack', name: 'Tea Drying Rack', size: [2, 1], shadow: 'cast', tags: ['decor', 'tea'] },
  { id: 'prop.firewood', name: 'Firewood', size: [1, 1], shadow: 'blob', variants: 3, tags: ['decor', 'village'] },
  { id: 'prop.prayer_flags', name: 'Prayer Flags', size: [3, 1], solid: false, shadow: 'cast', sway: 1.4, tags: ['decor', 'shrine'] },
  { id: 'prop.cairn', name: 'Cairn', size: [1, 1], shadow: 'cast', variants: 2, tags: ['decor', 'trail'] },
  { id: 'prop.ore_cart', name: 'Ore Cart', size: [1, 1], shadow: 'blob', tags: ['decor', 'depths'] },
  { id: 'prop.rail', name: 'Rail', size: [1, 1], layer: 'floor', solid: false, shadow: 'none', connects: 'rail', tags: ['decor', 'depths'] },
];

export default defs;
