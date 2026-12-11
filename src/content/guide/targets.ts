/**
 * Where quest objectives without a map or villager "live", for the where-next marker and the Map tab.
 * Objectives with `reach` (map/spot), `talk` / `deliver` (villager) are resolved from the quest data directly.
 * Owner: onboarding. First match wins (more specific entries first).
 */
import type { GuideTargetDef } from './_types';

export default [
  { kind: 'target', id: 'target.letter', event: 'mail:read', match: { mail: 'grandmother_letter' }, map: 'farm', object: 'furn.mailbox' },
  { kind: 'target', id: 'target.mail', event: 'mail:read', map: 'farm', object: 'furn.mailbox' },
  { kind: 'target', id: 'target.loam_found', flag: 'lantern.loam.found', map: 'farm', spot: 'lantern_loam' },
  { kind: 'target', id: 'target.loam_offer', event: 'rite:offered', match: { rite: 'loam' }, map: 'farm', spot: 'lantern_loam' },
  { kind: 'target', id: 'target.clear', event: 'node:broken', map: 'farm' },
  { kind: 'target', id: 'target.plant', event: 'crop:planted', map: 'farm' },
  { kind: 'target', id: 'target.harvest', event: 'crop:harvested', map: 'farm' },
  { kind: 'target', id: 'target.ship', objective: 'ship', map: 'farm', object: 'yard.shipping_crate' },
  { kind: 'target', id: 'target.met', event: 'npc:met', map: 'kettlewick' },
  { kind: 'target', id: 'target.depths', event: 'floor:reached', map: 'hollow_stair' },
  { kind: 'target', id: 'target.catch', objective: 'catch', map: 'mirror_tarn' },
] satisfies GuideTargetDef[];
