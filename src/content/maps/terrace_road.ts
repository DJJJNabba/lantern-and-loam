/**
 * `terrace_road` — The Switchback (40×70). Owner: map-farm. Notes: ./README_farm.md
 *
 * The road climbs from the farm (S, bottom-left, across the Ladder Rapids bridge) to Kettlewick (N, top) in a zig-zag
 * of six shelves cut into the Long Step, each held up by a dry-stone wall with stone steps at alternating ends. Wild
 * tea grows on the uphill side of every leg. Landmarks, bottom to top: the ninth waystone, the overlook bench, the worst
 * collapsed wall, Posy's cottage and garden, the Mother Bushes with the Leaf Lantern, the Tired Shrine, Fen's stop,
 * the wall Ilka is mending, and the broken ropeway station at the top bend under the mist.
 */
import type { MapDef } from '@/core/schema/world';
import { buildTerraceRoad } from './_lib/farm/road-build';

export default {
  id: 'terrace_road',
  name: 'The Switchback',
  kind: 'outdoor',
  region: 'farm',
  width: 40,
  height: 70,
  ambience: ['birds', 'crickets'],
  build: buildTerraceRoad,
} satisfies MapDef;
