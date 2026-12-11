/**
 * Farm equipment objects: bamboo flumes, flume gate, drip head, paddy sluice, scare-chimes, mushroom log.
 * Behaviour ids ('flume', 'scare_chime', 'crop_log') are implemented by the farming system. Owner: farmdata.
 *
 * Flume behaviour props: kind 'segment' | 'gate' | 'drip' | 'sluice'. Water flows from a source (spring, pond,
 * river, well) through 4-connected objects with `connects: 'flume'`; a closed gate stops it. Each morning every
 * tilled tile orthogonally adjacent to a flowing segment is watered; a drip head waters its 3×3 (reach 1); a sluice
 * floods the paddy area it touches. Scare-chime props.radius: crows ignore seeds within that many tiles.
 */
import type { ObjectDef } from '@/core/schema';
import { EQUIPMENT } from '../items/farm_supplies';

export default EQUIPMENT.map((e): ObjectDef => ({
  item: e.item,
  remove: 'hand',
  ...e.object,
})) satisfies ObjectDef[];
