/**
 * The Hollow Stair: template map `depths`, instanced per floor as `depths:<n>` (n = 1..60). Every floor is generated
 * by the pure planner in ./_lib/depths (README there) from `m.rng`, the floor and the per-descent seed the `depths`
 * system passes as `params.descent`, so a floor differs between visits but is identical for everyone inside it.
 * Owner: depths.
 */
import type { MapDef } from '@/core/schema';
import { buildFloor, MAP_H, MAP_W } from './_lib/depths';

export default {
  id: 'depths', name: 'The Hollow Stair', kind: 'cave', region: 'depths', width: MAP_W, height: MAP_H,
  template: true, sky: false, ambient: [0.3, 0.28, 0.3], ambience: ['cave'],
  build(m, ctx) { buildFloor(m, ctx); },
} satisfies MapDef;
