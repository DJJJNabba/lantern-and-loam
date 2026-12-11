/**
 * Animal-yard props and building-site structures. Owner: art-animals (art: src/art/animals/props.art.ts and
 * construction.art.ts; frames/anims documented in src/art/animals/README.md).
 *
 * Behaviour ids are suggestions for the ranching / building systems; an unregistered behaviour just leaves the prop
 * inert. View conventions: `nest_box` → { anim: 'empty' | 'hen_egg' | 'duck_egg' | 'double_yolk_egg' | 'mixed' };
 * `hay_rack` → 'empty' | 'full'; `egg_basket` → 'empty' | 'full' | 'mixed'; `rabbit_hutch` → 'closed' | 'open';
 * `incubator` → 'off' | 'on'; `plot_stake` → 'plot' | 'sold'. Placing item id = object id with dots → underscores
 * (src/content/items/yard_animals.ts). `struct.*` are map/system-placed scenery (no item).
 */
import type { ObjectDef } from '@/core/schema';

type Extra = Partial<ObjectDef>;
const prop = (id: string, name: string, extra: Extra = {}): ObjectDef => ({
  id, name, item: id.replace(/\./g, '_'), layer: 'object', solid: true, remove: 'hand', shadow: 'blob', tags: ['yard', 'animal'], ...extra,
});
const struct = (id: string, name: string, extra: Extra = {}): ObjectDef => ({
  id, name, layer: 'object', solid: true, remove: 'none', shadow: 'cast', tags: ['construction'], ...extra,
});

export default [
  prop('yard.nest_box', 'Nest Box', { behavior: 'nest_box', prompt: 'Collect', props: { accepts: ['hen_egg', 'duck_egg', 'double_yolk_egg'] } }),
  prop('yard.hay_rack', 'Hay Rack', { size: [2, 1], behavior: 'feed_trough', props: { accepts: 'hay', capacity: 8 }, prompt: 'Fill' }),
  prop('yard.salt_lick', 'Salt Lick', { props: { affection: 1 }, tags: ['yard', 'animal', 'decor'] }),
  prop('yard.brush_peg', 'Brush Peg', { props: { tool: 'animal_brush' }, prompt: 'Take brush', tags: ['yard', 'animal', 'decor'] }),
  prop('yard.milk_churn_stand', 'Milk Churn Stand', { size: [2, 1], tags: ['yard', 'animal', 'decor'] }),
  prop('yard.egg_basket', 'Egg Basket', { solid: false, tags: ['yard', 'animal', 'decor'] }),
  prop('yard.duck_house', 'Duck House', { size: [2, 1], shadow: 'cast', props: { home: 'duck', capacity: 2 }, tags: ['yard', 'animal', 'home'] }),
  prop('yard.rabbit_hutch', 'Rabbit Hutch', { size: [2, 1], shadow: 'cast', prompt: 'Open', props: { home: 'angora_rabbit', capacity: 2 }, tags: ['yard', 'animal', 'home'] }),
  prop('yard.cat_cushion', 'Cat Cushion', { layer: 'floor', solid: false, shadow: 'none', props: { pet: 'cat' }, tags: ['yard', 'pet', 'decor'] }),
  prop('yard.owl_perch', 'Owl Perch', { shadow: 'cast', props: { perch: [0, -28] }, tags: ['yard', 'pet', 'decor'] }),
  prop('yard.incubator', 'Incubator', {
    behavior: 'incubator', prompt: 'Use', props: { accepts: ['hen_egg', 'duck_egg'], days: 4 },
    light: { radius: 28, color: [1, 0.62, 0.3], intensity: 0.7, flicker: 0.1, dy: -9, on: 'always' },
  }),
  prop('yard.silkworm_tray', 'Silkworm Tray', { sprite: 'animal.silk_moth.tray', props: { anim: 'idle' }, tags: ['yard', 'animal', 'decor'] }),

  struct('struct.scaffold_s', 'Scaffolding', { size: [2, 1], props: { anim: 'idle' } }),
  struct('struct.scaffold_m', 'Scaffolding', { size: [3, 2], props: { anim: 'idle' } }),
  struct('struct.scaffold_l', 'Scaffolding', { size: [4, 3], props: { anim: 'idle' } }),
  struct('struct.rubble_clearing', 'Rubble Being Cleared', { size: [2, 1], shadow: 'blob', prompt: 'Look' }),
  struct('struct.plot_stake', 'Plot Stake', { behavior: 'sign', prompt: 'Read', props: { text: 'Plot marked for building.' } }),
  struct('struct.stone_toad', 'Stone Toad', {
    behavior: 'sign', prompt: 'Look', shadow: 'blob', tags: ['landmark', 'lore'],
    props: { text: 'A squat stone toad, mossy and smiling, its heavy lids half shut. It looks like it is guarding something.' },
  }),
] satisfies ObjectDef[];
