/**
 * Simple crafted charms and one festival hat. Owner: craftdata. Stat keys follow the buff catalogue
 * (docs/design/crafting.md §7). Depths gear recipes (bat-felt hood, eft boots …) craft the depths agent's items.
 */
import type { ItemDef } from '@/core/schema';

const charm = (id: string, name: string, price: number, stats: Record<string, number>, description: string): ItemDef => ({
  id, name, category: 'charm', price, description, gear: { slot: 'charm', stats },
  tags: ['gear', 'gear.charm', 'obtain.craft'],
});

export default [
  charm('charm_seed_knot', 'Seed-Knot Cord', 150, { farming: 1 },
    'A cord knotted around nine dried seeds that rattle softly whenever you bend to the soil.'),
  charm('charm_cedar_token', 'Cedar Token', 150, { foraging: 1 },
    'A thumb-sized disc of cedar that still smells sharply of the forest when warmed in your hand.'),
  charm('charm_float_bead', 'Carved Float Bead', 150, { fishing: 1 },
    'A tiny painted float on a string that bobs against your chest as if it feels a bite.'),
  charm('charm_tea_bud', 'Tea-Bud Pendant', 200, { teacraft: 1 },
    'A single silver bud sealed in clear resin, faintly green when held up to the window.'),
  charm('charm_hearth_pebble', 'Hearth Pebble', 180, { warmth: 1 },
    'A smooth dark pebble with an ember seam inside that stays warm long after the fire is out.'),
  {
    id: 'ribboned_straw_hat', name: 'Ribboned Straw Hat', category: 'gear', price: 40,
    gear: { slot: 'hat', defense: 0 }, tags: ['gear', 'gear.hat', 'obtain.craft', 'festival', 'festival.paddy_splash'],
    description: 'A wide planting hat with green and red ribbons that flap like flags in the paddy wind.',
  },
] satisfies ItemDef[];
