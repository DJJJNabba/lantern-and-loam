/**
 * Pure terrain autotiling shared by the in-game world view and tools/map-preview.ts. No DOM, no renderer.
 *
 * Dual grid: display cell (i, j) is centred on the world-grid corner between tiles (i-1, j-1) (i, j-1) (i-1, j) (i, j)
 * and covers px [i*16-8, i*16+8). Its corner mask bits are TL=1 TR=2 BL=4 BR=8 (src/art/README.md). Each terrain present
 * in the cell is drawn bottom-to-top by priority; a lower terrain's mask also includes the corners of every higher
 * terrain, so organic edges never open holes. Water terrains go to the water layer (full tile) under the land.
 */

/** Minimal terrain description the resolver needs (a subset of TerrainDef). */
export interface TerrainLike {
  kind: 'ground' | 'water' | 'wall' | 'floor' | 'void';
  priority: number;
  autotile: 'dual' | 'wall' | 'single' | 'water';
}

/** Grid source: width/height and a terrain index per tile (indices into `defs`). */
export interface TerrainGrid {
  readonly w: number;
  readonly h: number;
  at(tx: number, ty: number): number;
  def(t: number): TerrainLike;
}

export const TileMode = { None: 0, Dual: 1, Water: 2, Single: 3, Wall: 4 } as const;
export type TileMode = (typeof TileMode)[keyof typeof TileMode];

/** How a terrain participates in the terrain passes. */
export function modeOf(d: TerrainLike): TileMode {
  if (d.kind === 'void') return TileMode.None;
  if (d.kind === 'water' || d.autotile === 'water') return TileMode.Water;
  if (d.autotile === 'wall' || d.kind === 'wall') return TileMode.Wall;
  if (d.autotile === 'single') return TileMode.Single;
  return TileMode.Dual;
}

/** Deterministic 32-bit position hash (same on every client and in the tools). */
export function hash2(x: number, y: number, seed = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Variant 0..n-1 for a position (n <= 1 -> 0). */
export const variantAt = (x: number, y: number, n: number, seed = 0): number => (n > 1 ? hash2(x, y, seed) % n : 0);

/**
 * "Under" terrain per tile for the dual pass: dual/water tiles are themselves; wall and single tiles (walls, stairs,
 * bridges, floors) take the lowest-priority dual/water terrain among their 4 neighbours so the ground (or water) runs
 * on underneath them (when that is water: the highest-priority = shallowest neighbouring water); void and enclosed
 * tiles get -1 (nothing drawn).
 */
export function buildUnder(g: TerrainGrid, out?: Int32Array<ArrayBuffer>): Int32Array<ArrayBuffer> {
  const { w, h } = g;
  const u = out && out.length === w * h ? out : new Int32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const t = g.at(x, y);
      const m = modeOf(g.def(t));
      if (m === TileMode.Dual || m === TileMode.Water) { u[y * w + x] = t; continue; }
      if (m === TileMode.None) { u[y * w + x] = -1; continue; }
      let best = -1, bp = Infinity, water = -1, wp = -Infinity;
      for (let k = 0; k < 4; k++) {
        const nx = x + (k === 0 ? -1 : k === 1 ? 1 : 0), ny = y + (k === 2 ? -1 : k === 3 ? 1 : 0);
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const n = g.at(nx, ny), nm = modeOf(g.def(n));
        if (nm !== TileMode.Dual && nm !== TileMode.Water) continue;
        const p = g.def(n).priority;
        if (nm === TileMode.Water && (p > wp || (p === wp && n < water))) { wp = p; water = n; }
        if (p < bp || (p === bp && n < best)) { bp = p; best = n; }
      }
      // over water (bridges, stepping stones) the shallowest neighbouring water runs underneath, never a deep hole
      u[y * w + x] = water >= 0 && best >= 0 && modeOf(g.def(best)) === TileMode.Water ? water : best;
    }
  return u;
}

/** Ordering key of a terrain: priority, then index (stable tie-break). */
const above = (a: number, b: number, pa: number, pb: number): boolean => pa > pb || (pa === pb && a > b);

/**
 * Layers of one display cell. `c` = corner terrains [TL, TR, BL, BR] (-1 = nothing). Writes land layers bottom-to-top
 * into `outT`/`outM` (terrain, mask) and returns the count; `water.t` receives the water terrain to draw under the land
 * (highest-priority water corner) or -1. Lower layers fully hidden by a higher full (mask 15) layer are skipped.
 */
export function dualLayers(
  c: ArrayLike<number>, def: (t: number) => TerrainLike, outT: Int32Array | number[], outM: Uint8Array | number[], water: { t: number; m?: number },
): number {
  water.t = -1;
  water.m = 0;
  let wp = -Infinity;
  // distinct land terrains, insertion-sorted ascending by (priority, index)
  let n = 0;
  for (let k = 0; k < 4; k++) {
    const t = c[k];
    if (t < 0) continue;
    const d = def(t);
    if (modeOf(d) === TileMode.Water) {
      water.m |= 1 << k;
      if (d.priority > wp || (d.priority === wp && t > water.t)) { wp = d.priority; water.t = t; }
      continue;
    }
    let dup = false;
    for (let i = 0; i < n; i++) if (outT[i] === t) { dup = true; break; }
    if (dup) continue;
    let i = n++;
    const p = d.priority;
    while (i > 0 && above(outT[i - 1], t, def(outT[i - 1]).priority, p)) { outT[i] = outT[i - 1]; i--; }
    outT[i] = t;
  }
  // masks: corners whose land terrain is at or above this layer
  let start = 0;
  for (let i = 0; i < n; i++) {
    const t = outT[i], p = def(t).priority;
    let m = 0;
    for (let k = 0; k < 4; k++) {
      const ct = c[k];
      if (ct < 0) continue;
      const cd = def(ct);
      if (modeOf(cd) === TileMode.Water) continue;
      if (ct === t || above(ct, t, cd.priority, p)) m |= 1 << k;
    }
    outM[i] = m;
    if (m === 15) start = i;
  }
  if (start > 0) {
    for (let i = start; i < n; i++) { outT[i - start] = outT[i]; outM[i - start] = outM[i]; }
    n -= start;
  }
  return n;
}

/** Corner terrains of display cell (i, j) from an `under` grid; out-of-map corners clamp to the edge tile. */
export function cellCorners(under: Int32Array, w: number, h: number, i: number, j: number, out: Int32Array | number[]): void {
  const x0 = Math.min(w - 1, Math.max(0, i - 1)), x1 = Math.min(w - 1, Math.max(0, i));
  const y0 = Math.min(h - 1, Math.max(0, j - 1)), y1 = Math.min(h - 1, Math.max(0, j));
  out[0] = under[y0 * w + x0]; out[1] = under[y0 * w + x1]; out[2] = under[y1 * w + x0]; out[3] = under[y1 * w + x1];
}

// ------------------------------------------------------------------------------------------------ walls

/** Wall set geometry from `meta.wall` (art kit `wallSet`): frame = row * cols.length + col. */
export interface WallMeta { rows: number; mids: number; cols: string[] }

/**
 * Wall piece for tile (x, y) of a wall terrain `t`: column from the horizontal run (left end, mid tx%mids, right end,
 * single) and row from the depth inside the vertical band (top row = cap, bottom row = foot; deeper bands repeat the
 * middle rows). Returns the frame index into the wall set.
 */
export function wallFrame(g: TerrainGrid, x: number, y: number, meta: WallMeta): number {
  const t = g.at(x, y);
  // off-map counts as "more wall": runs that reach the map edge continue past it (no end caps at the border)
  const same = (xx: number, yy: number): boolean => xx < 0 || yy < 0 || xx >= g.w || yy >= g.h || g.at(xx, yy) === t;
  const l = same(x - 1, y), r = same(x + 1, y);
  const mids = Math.max(1, meta.mids | 0), ncol = meta.cols?.length || mids + 3;
  const col = !l && !r ? mids + 2 : !l ? 0 : !r ? mids + 1 : 1 + (((x % mids) + mids) % mids);
  let up = 0, down = 0;
  const inside = (yy: number): boolean => yy >= 0 && yy < g.h && g.at(x, yy) === t;
  while (inside(y - up - 1) && up < 64) up++;
  while (inside(y + down + 1) && down < 64) down++;
  return wallRow(up, up + down + 1, Math.max(1, meta.rows | 0)) * ncol + col;
}

/** Row of a wall tile at depth `d` (0 = top) in a band `h` tiles tall, for a set with `rows` rows. */
export function wallRow(d: number, h: number, rows: number): number {
  if (rows <= 1 || d === 0) return 0;
  if (d === h - 1) return rows - 1;
  if (rows === 2) return 1;
  return 1 + ((d - 1) % (rows - 2));
}

/**
 * Interior wall piece (sets with `meta.wall.cap`, src/art/interiors/README.md). "Wall" = any wall-mode tile; "open" =
 * an in-map tile that is neither wall nor void. A wall tile whose south neighbour is open (and with wall above it) shows face row 1 (wainscot);
 * one more tile up (wall below, open two below) shows face row 0 (ceiling beam); every other wall tile is a cap seen
 * from above: `cap + mask`, mask bit set where the neighbour is NOT wall (N1 E2 S4 W8; off-map is not wall). Face
 * columns: left/right where the run of the same face row ends, single for a 1-wide run, else mid(tx % mids).
 */
export function interiorWallFrame(g: TerrainGrid, x: number, y: number, meta: WallMeta & { cap: number }): number {
  const isWall = (xx: number, yy: number): boolean => xx >= 0 && yy >= 0 && xx < g.w && yy < g.h && modeOf(g.def(g.at(xx, yy))) === TileMode.Wall;
  const open = (xx: number, yy: number): boolean => {
    if (xx < 0 || yy < 0 || xx >= g.w || yy >= g.h) return false;
    const m = modeOf(g.def(g.at(xx, yy)));
    return m !== TileMode.Wall && m !== TileMode.None;
  };
  const faceRow = (xx: number, yy: number): number => {
    if (!isWall(xx, yy)) return -1;
    // a wall tile right above the floor is the lower face, unless nothing is above it (the cap over a door opening)
    if (open(xx, yy + 1)) return isWall(xx, yy - 1) ? 1 : -1;
    if (isWall(xx, yy + 1) && open(xx, yy + 2)) return 0;
    return -1;
  };
  const r = faceRow(x, y);
  if (r >= 0 && meta.rows >= 2) {
    const mids = Math.max(1, meta.mids | 0), ncol = meta.cols?.length || mids + 3;
    const l = faceRow(x - 1, y) !== r, rt = faceRow(x + 1, y) !== r;
    const col = l && rt ? mids + 2 : l ? 0 : rt ? mids + 1 : 1 + (((x % mids) + mids) % mids);
    return r * ncol + col;
  }
  const m = (isWall(x, y - 1) ? 0 : 1) | (isWall(x + 1, y) ? 0 : 2) | (isWall(x, y + 1) ? 0 : 4) | (isWall(x - 1, y) ? 0 : 8);
  return meta.cap + m;
}

/** Edge-aware layout of crossings (`meta.grid`, src/art/terrain/README.md): frame = offset + row * cols + col. */
export interface GridMeta { offset: number; rows: number; mids: number; cols: string[] }

/**
 * Crossing piece (stairs, bridges) for tile (x, y): same row/column rules as walls over the run of the same terrain
 * (row: top / middle (repeats) / bottom of the vertical band; column: left end / mid(tx % mids) / right end / single).
 * Unlike walls, the map edge ends a run (a bridge that reaches the edge still gets its sill).
 */
export function gridFrame(g: TerrainGrid, x: number, y: number, meta: GridMeta): number {
  const t = g.at(x, y);
  const same = (xx: number, yy: number): boolean => xx >= 0 && yy >= 0 && xx < g.w && yy < g.h && g.at(xx, yy) === t;
  const mids = Math.max(1, meta.mids | 0), ncol = meta.cols?.length || mids + 3;
  const l = same(x - 1, y), r = same(x + 1, y);
  const col = !l && !r ? mids + 2 : !l ? 0 : !r ? mids + 1 : 1 + (((x % mids) + mids) % mids);
  let up = 0, down = 0;
  while (same(x, y - up - 1) && up < 64) up++;
  while (same(x, y + down + 1) && down < 64) down++;
  return (meta.offset | 0) + wallRow(up, up + down + 1, Math.max(1, meta.rows | 0)) * ncol + col;
}

/** 4-bit neighbour mask for `connects` objects (N=1, E=2, S=4, W=8). */
export function connectMask(same: (dx: number, dy: number) => boolean): number {
  return (same(0, -1) ? 1 : 0) | (same(1, 0) ? 2 : 0) | (same(0, 1) ? 4 : 0) | (same(-1, 0) ? 8 : 0);
}
