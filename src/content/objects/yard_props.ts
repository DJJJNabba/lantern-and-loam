/**
 * Farm-yard props. Owner: art-farmobjects (art in src/art/farmobjects/, conventions in its README).
 *
 * Behaviour ids used here (implemented by gameplay systems; missing ones just make the prop inert):
 *   shipping      yard.shipping_crate — sprite anims `idle`, `open`, `close`, `opened`.
 *   sign          yard.sign — props.text is the default message.
 *   scare_chime   yard.scarecrow_post — same as the farm scare-chimes (props.radius).
 *   feed_trough   anims `empty` / `full`.     water_trough   anims `full` / `empty`.
 *   compost       yard.compost_bin — machine-like: anims `idle`, `working`, `done` (same frame layout as machines).
 *   seat          bench, picnic mat.
 *   light         yard.campfire — props.station 'campfire' (cooking station); anims `unlit` / `lit` + `light`.
 * Placing item id = object id with dots → underscores: items/yard.ts.
 */
import type { ObjectDef } from '@/core/schema';

const item = (id: string): string => id.replace(/\./g, '_');
type Extra = Partial<ObjectDef>;
const prop = (id: string, name: string, extra: Extra = {}): ObjectDef => ({
  id, name, item: item(id), layer: 'object', solid: true, remove: 'hand', shadow: 'blob', tags: ['yard'], ...extra,
});

export default [
  prop('yard.shipping_crate', 'Shipping Crate', { size: [2, 1], behavior: 'shipping', prompt: 'Ship', tags: ['yard', 'shipping'] }),
  prop('yard.well', 'Old Stone Well', { size: [2, 2], remove: 'pickaxe', hp: 6, tags: ['yard', 'decor'] }),
  prop('yard.sign', 'Wooden Sign', { behavior: 'sign', prompt: 'Read', props: { text: '' }, tags: ['yard', 'sign'] }),
  prop('yard.scarecrow_post', 'Straw Watcher', { behavior: 'scare_chime', props: { radius: 4 }, sway: 1, tags: ['yard', 'scare'] }),
  prop('yard.hay_bale', 'Hay Bale', { tags: ['yard', 'decor'] }),
  prop('yard.feed_trough', 'Feed Trough', { size: [2, 1], behavior: 'feed_trough', props: { accepts: 'hay', capacity: 8 }, prompt: 'Fill', tags: ['yard', 'animal'] }),
  prop('yard.water_trough', 'Water Trough', { size: [2, 1], behavior: 'water_trough', prompt: 'Fill', tags: ['yard', 'animal'] }),
  prop('yard.compost_bin', 'Compost Bin', {
    behavior: 'compost', prompt: 'Use',
    // Suggested rule for the system that implements 'compost': 5 plant scraps (tag) → 2 Loam Fertilizer in 3 days.
    props: { inputTag: 'crop', inputQty: 5, output: 'loam_fertilizer', outputQty: 2, minutes: 4320 },
    tags: ['yard', 'compost'],
  }),
  prop('yard.tool_rack', 'Tool Rack', { tags: ['yard', 'decor'] }),
  prop('yard.wood_pile', 'Wood Pile', { tags: ['yard', 'decor'] }),
  prop('yard.cart', 'Hand Cart', { size: [2, 1], tags: ['yard', 'decor'] }),
  prop('yard.barrel', 'Rain Barrel', { tags: ['yard', 'decor'] }),
  prop('yard.crate_stack', 'Crate Stack', { tags: ['yard', 'decor'] }),
  prop('yard.flower_box', 'Flower Box', { seasonal: true, sway: 0.5, tags: ['yard', 'decor'] }),
  prop('yard.bird_bath', 'Bird Bath', { remove: 'pickaxe', hp: 2, tags: ['yard', 'decor'] }),
  prop('yard.kennel', 'Kennel', { tags: ['yard', 'pet'] }),
  prop('yard.trellis_arch', 'Trellis Arch', { size: [2, 1], solid: false, seasonal: true, sway: 0.5, tags: ['yard', 'decor'] }),
  prop('yard.bench', 'Cedar Bench', { size: [2, 1], behavior: 'seat', prompt: 'Sit', tags: ['yard', 'seat'] }),
  prop('yard.picnic_mat', 'Picnic Mat', { size: [2, 2], layer: 'floor', solid: false, shadow: 'none', behavior: 'seat', prompt: 'Sit', tags: ['yard', 'seat'] }),
  prop('yard.campfire', 'Campfire', {
    solid: true, shadow: 'none', behavior: 'light', prompt: 'Cook',
    props: { station: 'campfire', lit: true },
    light: { radius: 56, color: [1, 0.6, 0.28], intensity: 0.9, flicker: 0.5, dy: -6, on: 'always' },
    tags: ['yard', 'station', 'light'],
  }),
  prop('yard.stone_basin', 'Stone Basin', { remove: 'pickaxe', hp: 2, tags: ['yard', 'decor'] }),
  prop('yard.wind_chime', 'Wind Chime', { sway: 1, tags: ['yard', 'decor'] }),
  prop('yard.bee_skep_decor', 'Straw Skep', { tags: ['yard', 'decor'] }),
] satisfies ObjectDef[];
