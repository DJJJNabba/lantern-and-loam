/**
 * Placing items for the animal-yard props in src/content/objects/yard_animals.ts (item id = object id, dots →
 * underscores). Owner: art-animals. Icons default to `item.<id>` (missing ids show a placeholder).
 */
import type { ItemDef } from '@/core/schema';

const place = (objectId: string, name: string, price: number, description: string, tags: string[] = []): ItemDef => ({
  id: objectId.replace(/\./g, '_'), name, description, category: 'craftable', price, places: objectId,
  tags: ['yard', 'placeable', 'animal', ...tags],
});

export default [
  place('yard.nest_box', 'Nest Box', 12, 'An open-fronted cedar box lined with straw, sized for one broody hen.'),
  place('yard.hay_rack', 'Hay Rack', 14, 'A slatted manger on legs that keeps hay off the mud and out of the way of hooves.'),
  place('yard.salt_lick', 'Salt Lick', 10, 'A pink mineral block on a post, already licked smooth on one side.'),
  place('yard.brush_peg', 'Brush Peg', 6, 'A post with a peg and a stiff bristle brush for coats that collect burrs.'),
  place('yard.milk_churn_stand', 'Milk Churn Stand', 18, 'A low plank stand with two tall churns that ring when you knock them.', ['decor']),
  place('yard.egg_basket', 'Egg Basket', 5, 'A shallow woven basket with a bent-cane handle and a cloth of soft straw.', ['decor']),
  place('yard.duck_house', 'Duck House', 30, 'A thatched A-frame with a round door and a little plank ramp down to the puddle.', ['home']),
  place('yard.rabbit_hutch', 'Rabbit Hutch', 32, 'A raised hutch with a mesh run and a dark, cosy sleeping box under a slate lid.', ['home']),
  place('yard.cat_cushion', 'Cat Cushion', 8, 'A round red cushion with a cat-shaped dent that never quite springs back.', ['pet', 'decor']),
  place('yard.owl_perch', 'Owl Perch', 9, 'A tall post with a crossbar, a tuft of moss and one grey feather caught on a splinter.', ['pet', 'decor']),
  place('yard.incubator', 'Incubator', 40, 'A cedar box with a mica window and a little lamp that keeps eggs warm through the night.', ['machine']),
  place('yard.silkworm_tray', 'Silkworm Tray', 12, 'A woven bamboo tray of mulberry leaves, rustling softly with feeding silkworms.', ['decor']),
] satisfies ItemDef[];
