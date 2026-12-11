/**
 * Grid helpers for the wild maps (copied from _lib/wilds_a for map-wilds-b; owner of this copy: map-wilds-b): tile masks, seeded value noise, smoothed trails.
 * Everything random is seeded from `m.rng`, so builds stay deterministic (ARCHITECTURE §3 rule 8).
 */
import type { MapBuilder } from '@/core/world';

export type Pt = [number, number];
export interface Area { x: number; y: number; w: number; h: number }

/** A w×h boolean tile mask. */
export class Mask {
  readonly a: Uint8Array;
  constructor(readonly w: number, readonly h: number) { this.a = new Uint8Array(w * h); }
  in(x: number, y: number): boolean { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  has(x: number, y: number): boolean { return this.in(x, y) && this.a[y * this.w + x] !== 0; }
  set(x: number, y: number, v = true): void { if (this.in(x, y)) this.a[y * this.w + x] = v ? 1 : 0; }
  rect(x: number, y: number, w: number, h: number, v = true): this {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, v);
    return this;
  }
  /** Same tile rule as MapBuilder.ellipse (tile centres inside). */
  ellipse(cx: number, cy: number, rx: number, ry: number, v = true): this {
    const erx = Math.max(0.5, rx), ery = Math.max(0.5, ry);
    for (let y = Math.floor(cy - ery) - 1; y <= Math.ceil(cy + ery) + 1; y++) {
      for (let x = Math.floor(cx - erx) - 1; x <= Math.ceil(cx + erx) + 1; x++) {
        const dx = (x - cx) / erx, dy = (y - cy) / ery;
        if (dx * dx + dy * dy <= 1) this.set(x, y, v);
      }
    }
    return this;
  }
  /** Fill a polygon (tile coords, even-odd on tile centres). */
  poly(pts: Pt[], v = true): this {
    let y0 = Infinity, y1 = -Infinity, x0 = Infinity, x1 = -Infinity;
    for (const [x, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i]!, [xj, yj] = pts[j]!;
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) this.set(x, y, v);
    }
    return this;
  }
  union(o: Mask): this { for (let i = 0; i < this.a.length; i++) if (o.a[i]) this.a[i] = 1; return this; }
  subtract(o: Mask): this { for (let i = 0; i < this.a.length; i++) if (o.a[i]) this.a[i] = 0; return this; }
  clone(): Mask { const m = new Mask(this.w, this.h); m.a.set(this.a); return m; }
  /** Chebyshev dilation by r tiles. */
  grow(r: number): Mask {
    const out = new Mask(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (!this.a[y * this.w + x]) continue;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) out.set(x + dx, y + dy);
    }
    return out;
  }
  forEach(fn: (x: number, y: number) => void): void {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.a[y * this.w + x]) fn(x, y);
  }
  count(): number { let n = 0; for (const v of this.a) n += v; return n; }
  /** Bounding rect of the set tiles (+ `pad`), clipped to the grid. */
  bbox(pad = 0): Area {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    this.forEach((x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
    if (x0 === Infinity) return { x: 0, y: 0, w: 0, h: 0 };
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(this.w - 1, x1 + pad); y1 = Math.min(this.h - 1, y1 + pad);
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  /** Paint every set tile with a terrain. */
  paint(m: MapBuilder, terrain: string): void { this.forEach((x, y) => m.set(x, y, terrain)); }
}

// ------------------------------------------------------------------------------------------------ layout rng

/**
 * The same builder with a FIXED-seed rng (seeded by `key`, not by the world seed). Use it for the layout — shores,
 * streams, trails, clearings — so named spots and landmarks sit in the same place in every world; keep `m.rng`
 * (world-seeded) for what may vary: trees, nodes, decor. Still fully deterministic on every client.
 */
export function layoutBuilder(m: MapBuilder, key: string): MapBuilder {
  let s = 2166136261;
  for (let i = 0; i < key.length; i++) s = Math.imul(s ^ key.charCodeAt(i), 16777619);
  const next = (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rng: MapBuilder['rng'] = {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    pick: <T>(a: readonly T[]): T => a[Math.floor(next() * a.length)]!,
    chance: (p) => next() < p,
  };
  const o = Object.create(m) as MapBuilder;
  Object.defineProperty(o, 'rng', { value: rng });
  return o;
}

// ------------------------------------------------------------------------------------------------ noise

function hash2(x: number, y: number, seed: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const smooth = (t: number): number => t * t * (3 - 2 * t);

/** Seeded 2-octave value noise in [0,1). `scale` = feature size in tiles. */
export function noiseField(m: MapBuilder, scale: number): (x: number, y: number) => number {
  const seed = m.rng.int(1, 0x7ffffff0);
  const one = (x: number, y: number, s: number): number => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi);
    const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  };
  return (x, y) => (one(x / scale, y / scale, seed) * 0.68 + one((x / scale) * 2.1, (y / scale) * 2.1, seed + 77) * 0.32);
}

// ------------------------------------------------------------------------------------------------ curves

/** Catmull-Rom resample of a polyline (keeps the end points), ~`step` tiles apart. */
export function smoothLine(pts: Pt[], step = 0.25): Pt[] {
  if (pts.length < 3) return pts.slice();
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let s = 0; s < n; s++) {
      const t = s / n, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number): number =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]!);
  return out;
}

/**
 * Tiles of a smoothed trail through `pts` (tile coords), `width` tiles wide (square brush, 4-connected), with an
 * optional sideways `wobble` (tiles) from seeded noise. Returns the mask; paint it yourself (or use `trail`).
 */
export function trailMask(m: MapBuilder, pts: Pt[], width = 1, wobble = 0): Mask {
  const out = new Mask(m.width, m.height);
  const seed = m.rng.int(1, 1 << 30);
  const line = smoothLine(pts);
  let lx = NaN, ly = NaN, dist = 0;
  const stamp = (cx: number, cy: number, w: number): void => {
    const s = Math.max(1, Math.round(w));
    const x0 = Math.floor(cx - s / 2 + 0.5), y0 = Math.floor(cy - s / 2 + 0.5);
    out.rect(x0, y0, s, s);
  };
  for (let i = 0; i < line.length; i++) {
    const [px, py] = line[i]!;
    if (i > 0) dist += Math.hypot(px - line[i - 1]![0], py - line[i - 1]![1]);
    const prev = line[Math.max(0, i - 1)]!, next = line[Math.min(line.length - 1, i + 1)]!;
    const dx = next[0] - prev[0], dy = next[1] - prev[1], len = Math.hypot(dx, dy) || 1;
    const taper = Math.min(1, i / 4, (line.length - 1 - i) / 4);
    const off = wobble ? (hash1(dist * 0.15, seed) * 2 - 1) * wobble * taper : 0;
    const w = wobble ? width + (hash1(dist * 0.25 + 50, seed) * 2 - 1) * Math.min(0.8, wobble * 0.4) : width;
    const cx = Math.floor(px + (-dy / len) * off + 0.5), cy = Math.floor(py + (dx / len) * off + 0.5);
    if (Number.isNaN(lx)) { stamp(cx, cy, w); lx = cx; ly = cy; continue; }
    while (lx !== cx || ly !== cy) {
      if (lx !== cx) lx += Math.sign(cx - lx); else ly += Math.sign(cy - ly);
      stamp(lx, ly, w);
    }
  }
  return out;
}

/** 1-D smooth noise in [0,1). */
function hash1(t: number, seed: number): number {
  const i = Math.floor(t), f = smooth(t - i);
  const a = hash2(i, 0, seed), b = hash2(i + 1, 0, seed);
  return a + (b - a) * f;
}

/** Paint a trail and return its tiles. */
export function trail(m: MapBuilder, terrain: string, pts: Pt[], width = 1, wobble = 0): Mask {
  const k = trailMask(m, pts, width, wobble);
  k.paint(m, terrain);
  return k;
}

/** Tiles of a closed organic blob: polar radius with seeded harmonics and optional bumps (angle in radians). */
export function blobPoly(
  m: MapBuilder, cx: number, cy: number, rx: number, ry: number,
  opts: { rough?: number; harmonics?: number; bumps?: { a: number; w: number; k: number }[]; n?: number } = {},
): Pt[] {
  const rough = opts.rough ?? 0.12, H = opts.harmonics ?? 4, n = opts.n ?? 96;
  const ph: number[] = [], amp: number[] = [];
  for (let h = 0; h < H; h++) { ph.push(m.rng.next() * Math.PI * 2); amp.push(rough * (m.rng.next() * 0.6 + 0.4) / (h + 1)); }
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    let r = 1;
    for (let h = 0; h < H; h++) r += amp[h]! * Math.sin(a * (h + 2) + ph[h]!);
    for (const b of opts.bumps ?? []) {
      let d = Math.abs(a - b.a) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d;
      r += b.k * Math.exp(-(d * d) / (2 * b.w * b.w));
    }
    pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
  }
  return pts;
}

/** 4-connected BFS distance (in tiles) from every tile to the nearest tile where `src` is true. */
export function distanceFrom(w: number, h: number, src: (x: number, y: number) => boolean): Int32Array {
  const d = new Int32Array(w * h).fill(-1);
  const q: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (src(x, y)) { d[y * w + x] = 0; q.push(y * w + x); }
  for (let i = 0; i < q.length; i++) {
    const k = q[i]!, x = k % w, y = (k / w) | 0;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const nk = ny * w + nx;
      if (d[nk] !== -1) continue;
      d[nk] = d[k]! + 1; q.push(nk);
    }
  }
  return d;
}
