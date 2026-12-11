/**
 * Map-building helpers for the farm-side maps (farm, terrace_road, farm interiors). Owner: map-farm.
 * Everything here is deterministic: randomness only through `m.rng` (passed in), never Math.random.
 *
 *   contour()      a wavy wall line (one y per column), flattened where stairs/nooks need it
 *   wallBand()     paint a retaining wall band along a contour (≥ 2 rows: walls must read as height)
 *   stairs()       cut a 2-wide flight of stone steps through a band
 *   slump()        a collapsed wall section: the band sinks to its cap row, rubble spills below
 *   tree()/grove() trees as objects when a `tree.<id>` ObjectDef exists, otherwise cosmetic decor
 *   strew()        weighted decor scatter restricted to terrains
 */
import type { MapBuilder, MapBuildCtx } from '@/core/world';
import type { Json, Rect } from '@/core/types';

export type Rng = MapBuilder['rng'];

/** True when an ObjectDef with this id is registered (content may still be loading in tools). */
export function hasObject(ctx: MapBuildCtx, id: string): boolean {
  return !!ctx.game?.content?.objects?.has(id);
}

/** Place an object only if its def exists (keeps maps loadable while other agents are mid-way). */
export function obj(m: MapBuilder, ctx: MapBuildCtx, id: string, tx: number, ty: number, state?: Record<string, Json>): boolean {
  if (!hasObject(ctx, id)) return false;
  return m.object(id, tx, ty, state);
}

// ------------------------------------------------------------------------------------------- contours and walls

/**
 * A wall line from x0..x1 (inclusive): y wanders within base±amp in steps of one row, holding each level for
 * `minRun..maxRun` columns so the band reads as courses of stone rather than a jagged saw. Index = x.
 */
export function contour(rng: Rng, x0: number, x1: number, base: number, amp: number, minRun = 4, maxRun = 10): number[] {
  const ys: number[] = [];
  let y = base;
  let x = x0;
  while (x <= x1) {
    const run = rng.int(minRun, maxRun);
    for (let i = 0; i < run && x <= x1; i++, x++) ys[x] = y;
    const r = rng.next();
    if (y >= base + amp) y -= 1;
    else if (y <= base - amp) y += 1;
    else if (r < 0.38) y -= 1;
    else if (r < 0.76) y += 1;
  }
  return ys;
}

/** Force a contour to `y` over [x0, x1] (stairs, nooks, wall ends). */
export function flatten(ys: number[], x0: number, x1: number, y: number): void {
  for (let x = x0; x <= x1; x++) if (ys[x] !== undefined) ys[x] = y;
}

/** Highest (smallest) and lowest (largest) top row of a contour over [x0, x1]. */
export function span(ys: number[], x0: number, x1: number): { min: number; max: number } {
  let min = Infinity, max = -Infinity;
  for (let x = x0; x <= x1; x++) { const y = ys[x]; if (y === undefined) continue; min = Math.min(min, y); max = Math.max(max, y); }
  return { min, max };
}

/** Paint `terrain` rows ys[x] .. ys[x]+h-1 for every column in [x0, x1]. */
export function wallBand(m: MapBuilder, terrain: string, ys: number[], x0: number, x1: number, h: number): void {
  for (let x = x0; x <= x1; x++) { const y = ys[x]; if (y !== undefined) m.rect(terrain, x, y, 1, h); }
}

/** A 2-wide (default) flight of stone steps through a band; the contour must already be flat there. */
export function stairs(m: MapBuilder, x: number, ys: number[], h: number, w = 2): void {
  for (let i = 0; i < w; i++) m.rect('stairs_stone', x + i, ys[x + i]!, 1, h);
}

/**
 * Collapsed wall section over [x0, x0+w): the band keeps only its cap row (still impassable, now a slumped lip) and the
 * rest becomes rough ground; the two edge columns keep two rows so the break looks ragged. Returns the first free row
 * below the slumped lip so callers can pile rubble nodes there.
 */
export function slump(m: MapBuilder, ys: number[], x0: number, w: number, h: number, ground: string): number {
  for (let x = x0; x < x0 + w; x++) {
    const y = ys[x]!;
    const keep = x === x0 || x === x0 + w - 1 ? 2 : 1;
    m.rect(ground, x, y + keep, 1, h - keep);
  }
  return ys[x0 + 1]! + 1;
}

// ------------------------------------------------------------------------------------------- flora

/**
 * A tree: object `tree.<id>` (behaviour 'tree', owned by the resources system) when that ObjectDef exists, else a
 * cosmetic decor sprite `tree.<id>` (mature frame). `decorOk = false` (inside fields, where a walk-through tree would
 * feel wrong) places an old stump node instead of decor.
 */
export function tree(m: MapBuilder, ctx: MapBuildCtx, id: string, tx: number, ty: number, decorOk = true, dx = 0): boolean {
  const oid = `tree.${id}`;
  if (hasObject(ctx, oid)) return m.object(oid, tx, ty);
  if (!m.isFree(tx, ty)) return false;
  if (!decorOk) return m.object('node.stump', tx, ty);
  m.decor(oid, tx, ty, { dx, sway: 1 });
  return true;
}

/** Trees along a row: one every `gap..gap+2` tiles, jittered down by up to `yJitter` rows, kinds by weight. */
export function treeLine(m: MapBuilder, ctx: MapBuildCtx, kinds: [string, number][], x0: number, x1: number, y: number, gap = 3, yJitter = 1): void {
  for (let x = x0; x <= x1; x += m.rng.int(gap, gap + 2)) {
    tree(m, ctx, weighted(m.rng, kinds), x, y + m.rng.int(0, yJitter), true, m.rng.int(-4, 4));
  }
}

/** Scatter `count` trees inside an area on the given terrains (decor fallback allowed: border woods only). */
export function grove(m: MapBuilder, ctx: MapBuildCtx, kinds: [string, number][], area: Rect, count: number, on?: string[], avoid: Rect[] = []): void {
  let placed = 0;
  for (let n = 0; n < count * 6 && placed < count; n++) {
    const x = area.x + m.rng.int(0, area.w - 1), y = area.y + m.rng.int(0, area.h - 1);
    if (on && !on.includes(m.get(x, y))) continue;
    if (avoid.some((r) => x >= r.x - 1 && y >= r.y && x < r.x + r.w + 1 && y < r.y + r.h + 3)) continue;
    if (tree(m, ctx, weighted(m.rng, kinds), x, y, true, m.rng.int(-4, 4))) placed++;
  }
}

export function weighted<T extends string>(rng: Rng, list: [T, number][]): T {
  let total = 0;
  for (const [, w] of list) total += w;
  let r = rng.next() * total;
  for (const [v, w] of list) { r -= w; if (r <= 0) return v; }
  return list[list.length - 1]![0];
}

/** Decor scatter with integer per-sprite weights (scatterDecor picks uniformly, so weights are expanded). */
export function strew(m: MapBuilder, sprites: [string, number][], area: Rect, density: number, on: string[], opts: { sway?: number; layer?: 'detail' } = {}): void {
  const list: string[] = [];
  for (const [s, w] of sprites) for (let i = 0; i < w; i++) list.push(s);
  m.scatterDecor(list, area, { density, on, ...(opts.sway ? { sway: opts.sway } : {}), ...(opts.layer ? { layer: opts.layer } : {}) });
}

/** A drift of decor around a centre (wildflower meadows, fern skirts): density falls off with distance. */
export function drift(m: MapBuilder, sprites: string[], cx: number, cy: number, rx: number, ry: number, density: number, on: string[], sway = 1): void {
  for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    if (d > 1 || !m.rng.chance(density * (1 - d * 0.7))) continue;
    if (!on.includes(m.get(x, y)) || !m.isFree(x, y)) continue;
    m.decor(m.rng.pick(sprites), x, y, { dx: m.rng.int(-5, 5), dy: m.rng.int(-4, 0), sway });
  }
}

/** Decor along the foot of a wall band (moss, ferns, pebbles where stone meets turf). */
export function wallFoot(m: MapBuilder, ys: number[], x0: number, x1: number, h: number, chance: number, sprites: string[], on: string[]): void {
  for (let x = x0; x <= x1; x++) {
    const y = ys[x];
    if (y === undefined || !m.rng.chance(chance)) continue;
    const fy = y + h;
    if (!on.includes(m.get(x, fy)) || !m.isFree(x, fy)) continue;
    m.decor(m.rng.pick(sprites), x, fy, { dy: -m.rng.int(6, 11), dx: m.rng.int(-4, 4), sway: 0.6 });
  }
}

/** Rect helpers. */
export const R = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });
