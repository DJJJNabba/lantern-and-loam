/**
 * Placement and sort keys (pure; shared by the world view and tools/map-preview.ts).
 *
 * - Objects: anchor at the footprint's bottom-centre, sortY = the footprint's bottom edge. Sprites whose anchor is
 *   the top-left corner (tile-style art, `anchor: 'tl'`) are placed at the footprint's top-left instead.
 * - Entities: anchor and sortY = the feet (entity.x, entity.y).
 * - Decor: anchor = its stored point (tile bottom-centre + dx/dy), sortY = anchor y.
 * Within the 'sorted' layer the renderer draws larger sortY later (in front); ties keep submission order.
 */
import type { Layer } from '@/core/render';
import { TILE } from '@/core/types';

export interface Placement { x: number; y: number; sortY: number }

/** Where an object sprite goes. `ax/ay` = the frame's anchor (0,0 for tile-style art). */
export function objectPlacement(tx: number, ty: number, size: readonly [number, number] | undefined, ax = 1, ay = 1, out?: Placement): Placement {
  const w = size?.[0] ?? 1, h = size?.[1] ?? 1;
  const o = out ?? { x: 0, y: 0, sortY: 0 };
  const bottom = (ty + h) * TILE;
  if (ax === 0 && ay === 0) { o.x = tx * TILE; o.y = ty * TILE; }
  else { o.x = (tx + w / 2) * TILE; o.y = bottom; }
  o.sortY = bottom;
  return o;
}

/** Renderer layer for an ObjectDef layer. */
export function objectLayer(layer: 'floor' | 'object' | 'overhead' | undefined): Layer {
  return layer === 'floor' ? 'detail' : layer === 'overhead' ? 'overhead' : 'sorted';
}

/** Sort a list of draw items the way the renderer does (stable by sortY): used by the software map preview. */
export function stableSortBy<T>(items: T[], key: (t: T) => number): T[] {
  const idx = items.map((t, i) => [key(t), i, t] as const);
  idx.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return idx.map((e) => e[2]);
}

/**
 * Is a point (the local player's feet) "behind" a tall sprite? True when it lies inside the sprite's box, above its
 * base (with a small band so standing right at the trunk still counts as in front).
 */
export function isBehind(px: number, py: number, x: number, y: number, ax: number, ay: number, w: number, h: number): boolean {
  const left = x - ax, top = y - ay;
  return px > left + 2 && px < left + w - 2 && py > top + 4 && py < y - 2;
}

/**
 * Does a sprite really hide a character standing at (px, py)? Stricter than `isBehind`: the feet must be well inside
 * the sprite (most of a 32-px body covered), so a player brushing the eaves does not get a silhouette.
 */
export function hides(px: number, py: number, x: number, y: number, ax: number, ay: number, w: number, h: number): boolean {
  const left = x - ax, top = y - ay;
  return px > left + 5 && px < left + w - 5 && py > top + 18 && py < y - 3;
}

/** Default frame of a sprite drawn without an explicit frame: `meta.mature` for growth sheets (trees), else 0. */
export function defaultFrame(meta: { mature?: unknown } | undefined): number {
  const m = Number(meta?.mature);
  return Number.isInteger(m) && m > 0 ? m : 0;
}
