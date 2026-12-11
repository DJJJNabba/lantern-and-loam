/**
 * Ground helpers for village maps: the river (a wobbly polyline with straight reaches where bridges cross), bridges
 * fitted to whatever water lies under them, terrace walls with stair gaps, soft river banks and laid streets.
 * Owner: map-village. Deterministic (only `m.rng`).
 */
import type { MapBuilder } from '@/core/world';
import type { Pt, Rect } from './kit';

const WATER = new Set(['water', 'deep_water']);
const isWater = (m: MapBuilder, x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < m.width && y < m.height && WATER.has(m.get(x, y));

/**
 * Paint a river through `reaches`: each reach is a polyline; consecutive reaches join end to start. Reaches marked
 * `straight` are painted without wobble so a bridge can cross them cleanly.
 */
export function river(m: MapBuilder, reaches: { pts: Pt[]; width: number; wobble?: number }[]): void {
  for (const r of reaches) m.path('water', r.pts, r.width, r.wobble ?? 0);
}

/** Fill single-tile gaps of land inside the river (wobble artefacts) and drop 1-tile land islands. */
export function tidyRiver(m: MapBuilder, area: Rect): void {
  for (let y = area.y + 1; y < area.y + area.h - 1; y++) for (let x = area.x + 1; x < area.x + area.w - 1; x++) {
    if (isWater(m, x, y)) continue;
    const n = +isWater(m, x + 1, y) + +isWater(m, x - 1, y) + +isWater(m, x, y + 1) + +isWater(m, x, y - 1);
    if (n >= 3) m.set(x, y, 'water');
  }
}

/**
 * A north–south crossing (`bridge_wood_ns`) `w` columns wide starting at column `x`, fitted to the water found at
 * row `yMid`: it spans every water row plus one bank row at each end. Returns the bridge rect.
 */
export function bridgeNS(m: MapBuilder, x: number, w: number, yMid: number): Rect {
  let y0 = yMid, y1 = yMid;
  for (let c = x; c < x + w; c++) {
    let a = yMid, b = yMid;
    while (a > 0 && isWater(m, c, a - 1)) a--;
    while (b < m.height - 1 && isWater(m, c, b + 1)) b++;
    y0 = Math.min(y0, a); y1 = Math.max(y1, b);
  }
  y0 -= 1; y1 += 1;
  m.rect('bridge_wood_ns', x, y0, w, y1 - y0 + 1);
  return { x, y: y0, w, h: y1 - y0 + 1 };
}

/** An east–west crossing (`bridge_wood`) `h` rows tall starting at row `y`, fitted to the water at column `xMid`. */
export function bridgeEW(m: MapBuilder, y: number, h: number, xMid: number): Rect {
  let x0 = xMid, x1 = xMid;
  for (let r = y; r < y + h; r++) {
    let a = xMid, b = xMid;
    while (a > 0 && isWater(m, a - 1, r)) a--;
    while (b < m.width - 1 && isWater(m, b + 1, r)) b++;
    x0 = Math.min(x0, a); x1 = Math.max(x1, b);
  }
  x0 -= 1; x1 += 1;
  m.rect('bridge_wood', x0, y, x1 - x0 + 1, h);
  return { x: x0, y, w: x1 - x0 + 1, h };
}

/**
 * Soften the land next to water inside `area`: grass beside the river becomes lush, with gravel/sand beaches here
 * and there (never on laid paths).
 */
export function banks(m: MapBuilder, area: Rect, opts: { beach?: number } = {}): void {
  const beach = opts.beach ?? 0.18;
  for (let y = area.y; y < area.y + area.h; y++) for (let x = area.x; x < area.x + area.w; x++) {
    const t = m.get(x, y);
    if (t !== 'grass' && t !== 'grass_lush') continue;
    let near = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (isWater(m, x + dx, y + dy)) near = Math.max(near, 3 - Math.max(Math.abs(dx), Math.abs(dy)));
    if (!near) continue;
    if (near === 2 && m.rng.chance(beach)) m.set(x, y, m.rng.chance(0.6) ? 'gravel' : 'sand');
    else if (m.rng.chance(0.55 + near * 0.12)) m.set(x, y, 'grass_lush');
  }
}

/**
 * A dry-stone terrace wall `h` rows tall along row `y` from column `x0` to `x1` (inclusive), with stair gaps
 * `[x, width]`. Optional `skip` columns are left as they are (rivers, building gaps).
 */
export function wall(m: MapBuilder, x0: number, x1: number, y: number, stairs: [number, number][] = [], h = 2, skip?: (x: number) => boolean): void {
  for (let x = x0; x <= x1; x++) {
    if (skip?.(x)) continue;
    const st = stairs.some(([sx, sw]) => x >= sx && x < sx + sw);
    for (let r = 0; r < h; r++) {
      if (isWater(m, x, y + r)) continue;
      m.set(x, y + r, st ? 'stairs_stone' : 'terrace_wall');
    }
  }
}

/** A laid way along a polyline: `terrain` `width` tiles wide; `edge` (optional) one tile either side, only on grass. */
export function street(m: MapBuilder, terrain: string, pts: Pt[], width: number, wobble = 0): void {
  m.path(terrain, pts, width, wobble);
}

/** Paint `terrain` on the tiles of `area` whose current terrain is in `on`. */
export function paintOn(m: MapBuilder, terrain: string, area: Rect, on: string[]): void {
  const s = new Set(on);
  for (let y = area.y; y < area.y + area.h; y++) for (let x = area.x; x < area.x + area.w; x++) {
    if (x < 0 || y < 0 || x >= m.width || y >= m.height) continue;
    if (s.has(m.get(x, y))) m.set(x, y, terrain);
  }
}

/** A rough organic blob (ellipse with a ragged rim) of `terrain`, painted only on `on` terrains. */
export function blob(m: MapBuilder, terrain: string, cx: number, cy: number, rx: number, ry: number, on: string[] = ['grass', 'grass_lush']): void {
  const s = new Set(on);
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
    if (x < 0 || y < 0 || x >= m.width || y >= m.height || !s.has(m.get(x, y))) continue;
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    if (d < 0.75 || (d < 1.15 && m.rng.chance(0.5))) m.set(x, y, terrain);
  }
}
