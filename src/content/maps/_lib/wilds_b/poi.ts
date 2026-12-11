/**
 * Points of interest for the wild maps (copied from _lib/wilds_a for map-wilds-b; owner of this copy: map-wilds-b): exits + arrival spots, doors, great lanterns, signs and
 * carved markers, mist veils.
 *
 * Sign convention: sign-behaviour objects carry `state.text` (painted words / translated carving) and, where a
 * collectable LoreDef exists, `state.lore` (a real `content.lore` id).
 * Mist veil convention: a `node.bramble` with `state.veil = true` (+ `state.path` = its spirit path zone id) blocks a
 * spirit path's mouth. Systems should make veils passable (and uncuttable) while the weather is mist.
 */
import type { Dir, Json } from '@/core/types';
import type { MapBuilder } from '@/core/world';

export type Edge = 'N' | 'S' | 'E' | 'W';

/**
 * A walk exit on a map edge: `width` tiles starting at `at` along the edge, warping to `{ map: to, spot: from.<self> }`,
 * plus the arrival spot `from.<to>` two tiles inside, facing into the map.
 */
export function exit(m: MapBuilder, self: string, to: string, edge: Edge, at: number, width = 3): void {
  const mid = at + Math.floor(width / 2);
  const W = m.width, H = m.height;
  const area = edge === 'N' ? { x: at, y: 0, w: width, h: 1 }
    : edge === 'S' ? { x: at, y: H - 1, w: width, h: 1 }
      : edge === 'W' ? { x: 0, y: at, w: 1, h: width }
        : { x: W - 1, y: at, w: 1, h: width };
  m.warp({ area, to: { map: to, spot: `from.${self}` }, kind: 'walk' });
  if (edge === 'N') m.spot(`from.${to}`, mid, 2, 'down');
  else if (edge === 'S') m.spot(`from.${to}`, mid, H - 3, 'up');
  else if (edge === 'W') m.spot(`from.${to}`, 2, mid, 'right');
  else m.spot(`from.${to}`, W - 3, mid, 'left');
}

/**
 * A building object with a door warp on the tile in front of its door (ARCHITECTURE §10): spot `door.<name>` on that
 * tile, warp → `{ map: int.<name>, spot: 'entry' }`. `door` = [dx, dy] of the door tile inside the footprint.
 * Returns the tile in front of the door.
 */
export function building(m: MapBuilder, id: string, x: number, y: number, door: [number, number], name: string): [number, number] {
  if (!m.object(id, x, y)) throw new Error(`[wilds_b] ${id} does not fit at ${x},${y}`);
  const fx = x + door[0], fy = y + door[1] + 1;
  m.warp({ area: { x: fx, y: fy, w: 1, h: 1 }, to: { map: `int.${name}`, spot: 'entry', facing: 'up' }, kind: 'door' });
  m.spot(`door.${name}`, fx, fy, 'down');
  return [fx, fy];
}

/** Any object that must exist (throws on a bad placement so map bugs surface in tests). */
export function must(m: MapBuilder, type: string, x: number, y: number, state?: Record<string, Json>): void {
  if (!m.object(type, x, y, state)) throw new Error(`[wilds_b] ${type} does not fit at ${x},${y} (terrain ${m.get(x, y)})`);
}

/** A sign-behaviour object (signpost, marker stone, carved wall...) with its text and optional LoreDef id. */
export function sign(m: MapBuilder, type: string, x: number, y: number, text: string, lore?: string, extra: Record<string, Json> = {}): void {
  must(m, type, x, y, { text, ...(lore ? { lore } : {}), ...extra });
}

/**
 * A great lantern with its offering stone in front (2 tiles below the lantern's row) and the lantern spot on the
 * tile in front of the stone. `w` = lantern footprint width.
 */
export function greatLantern(m: MapBuilder, kind: string, x: number, y: number, w: number, inscription: string): void {
  must(m, `struct.lantern_${kind}`, x, y);
  const sx = x + Math.floor((w - 2) / 2);
  sign(m, 'struct.offering_stone', sx, y + 2, inscription, undefined, { lantern: kind });
  m.spot(`lantern_${kind}`, sx, y + 3, 'up');
}

/** A spot whose tile (and `r` tiles round it) is reserved in `keep`, so later tree passes leave it standable. */
export function keptSpot(m: MapBuilder, keep: { rect(x: number, y: number, w: number, h: number): unknown }, name: string, x: number, y: number, facing?: Dir, r = 1): void {
  m.spot(name, x, y, facing);
  keep.rect(x - r, y - r, r * 2 + 1, r * 2 + 1);
}

/** A mist veil blocking one spirit-path tile. */
export function veil(m: MapBuilder, x: number, y: number, path: string): void {
  must(m, 'node.bramble', x, y, { veil: true, path });
}
