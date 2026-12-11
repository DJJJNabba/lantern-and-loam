/**
 * Farming-system objects (owner: farming). `crop` is the one generic planted-crop object: its state names the CropDef
 * (`{ crop, days, ... }`, see src/systems/farming/growth.ts `CropState`) and the behaviour draws `crop.<id>` frames.
 * Never solid except trellis crops once grown (behaviour `solid()`); placeable on any non-void tile (paddies too).
 * `farm.spring` is the terrace spring: a water source that starts flume networks (props.waterSource).
 */
import type { ObjectDef } from '@/core/schema';

export default [
  {
    id: 'crop', name: 'Crop', layer: 'object', solid: false, behavior: 'crop', remove: 'none', shadow: 'none',
    tags: ['anywhere', 'crop'],
  },
  {
    id: 'farm.spring', name: 'Terrace Spring', sprite: 'obj.struct.bamboo_spout', layer: 'object', solid: true,
    behavior: 'farm_spring', remove: 'none', shadow: 'cast', props: { waterSource: true }, tags: ['water_source', 'springs'],
  },
] satisfies ObjectDef[];
