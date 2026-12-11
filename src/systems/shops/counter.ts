/**
 * Shop counters on maps. Map makers mark a counter in either way:
 *   1. object state on a counter tile:  m.object('furn.shop_counter', tx, ty, { shop: 'forge', spot: 'counter' })
 *      (any tile of a connected counter run may carry it; `spot` = the keeper's spot name, default 'counter')
 *   2. a zone in front of the counter:   m.zone('shop.forge', { x, y, w, h }, { spot: 'counter' })
 *      (or any zone with props { shop: 'forge' })
 * Interacting at the counter (facing a marked counter tile, or standing/aiming inside the zone) opens the shop.
 */
import type { IMap, WorldObject } from '@/core/world';
import type { CounterRef } from './hours';

export interface CounterHit { shop: string; at: CounterRef }

export const COUNTER_TYPES = new Set(['furn.shop_counter', 'furn.tasting_counter']);
const MAX_RUN = 16;

function fromObject(map: IMap, obj: WorldObject | undefined): CounterHit | null {
  if (!obj) return null;
  const shop = obj.state.shop;
  if (typeof shop === 'string' && shop) return { shop, at: { map: map.id, spot: typeof obj.state.spot === 'string' ? obj.state.spot : 'counter' } };
  return null;
}

/** Shop marked on the counter run containing (tx, ty), if any. */
export function counterAt(map: IMap, tx: number, ty: number): CounterHit | null {
  const start = map.objectAt(tx, ty);
  if (!start) return null;
  const direct = fromObject(map, start);
  if (direct) return direct;
  if (!COUNTER_TYPES.has(start.type)) return null;
  // walk the connected counter run (horizontal and vertical) looking for a tagged tile
  const seen = new Set<string>([`${tx},${ty}`]);
  const queue: [number, number][] = [[tx, ty]];
  while (queue.length && seen.size < MAX_RUN) {
    const [x, y] = queue.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const o = map.objectAt(nx, ny);
      if (!o || !COUNTER_TYPES.has(o.type)) continue;
      const hit = fromObject(map, o);
      if (hit) return hit;
      queue.push([nx, ny]);
    }
  }
  return null;
}

/** Shop zone covering a tile (`shop.<id>` or props.shop). */
export function zoneAt(map: IMap, tx: number, ty: number): CounterHit | null {
  for (const z of map.zonesAt(tx, ty)) {
    const shop = typeof z.props?.shop === 'string' ? z.props.shop : z.id.startsWith('shop.') ? z.id.slice(5) : '';
    if (shop) return { shop, at: { map: map.id, spot: typeof z.props?.spot === 'string' ? z.props.spot : 'counter' } };
  }
  return null;
}

/** What an interact on target (tx, ty) by a player standing on (px, py) tiles reaches. */
export function findCounter(map: IMap, tx: number, ty: number, ptx?: number, pty?: number): CounterHit | null {
  try {
    return counterAt(map, tx, ty) ?? zoneAt(map, tx, ty) ?? (ptx !== undefined && pty !== undefined ? zoneAt(map, ptx, pty) : null);
  } catch { return null; }
}

/** A counter tile's shop: its run, or a shop zone on the customer tiles around it (interiors mark zones, not objects). */
export function counterOrFront(map: IMap, tx: number, ty: number): CounterHit | null {
  try {
    return counterAt(map, tx, ty) ?? zoneAt(map, tx, ty + 1) ?? zoneAt(map, tx, ty - 1) ?? zoneAt(map, tx + 1, ty) ?? zoneAt(map, tx - 1, ty);
  } catch { return null; }
}
