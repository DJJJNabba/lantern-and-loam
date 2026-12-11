/**
 * `farm` — Ninth Step Farm (96×84). Owner: map-farm. Overview + plots + unlock notes: ./README_farm.md
 *
 * North is uphill. Three great terraces stepped by mossy dry-stone retaining walls:
 *   UPPER step   y 3..~16   misty (zone `mist`), old tea rows, step-house ruin, ruined glasshouse   zone terrace.3 (locked)
 *   MIDDLE step  y ~21..~36 wet: the Ninth Spring basin, the rill, silted paddy beds              zone terrace.2 (locked)
 *   LOWER field  y ~41..80  sunny, wide: farmhouse, yard, pond, Loam shrine nook, open plots      (open from day one)
 * West edge: the river runs south through every step; on its far bank the public lane climbs from the
 * cedarhush exit (W) to the Switchback (N). The gate bridge is the only crossing, so the locked steps cannot be
 * walked around. East: the farm track runs out to Reed's Commons (E).
 */
import type { MapDef } from '@/core/schema/world';
import { buildFarm } from './_lib/farm/farm-build';

export default {
  id: 'farm',
  name: 'Ninth Step Farm',
  kind: 'outdoor',
  region: 'farm',
  width: 96,
  height: 84,
  ambience: ['stream', 'birds'],
  build: buildFarm,
} satisfies MapDef;
