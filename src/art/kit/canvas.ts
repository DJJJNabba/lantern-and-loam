/**
 * PixelCanvas: an indexed-colour drawing surface (palette index per pixel + optional alpha), and Mask: a boolean
 * pixel set used by shading, texturing and passes. Pure TypeScript, no DOM.
 *
 * Geometry convention: pixel (x, y) covers [x, x+1) x [y, y+1). Shape functions take continuous coordinates, so a
 * 16-px-wide ellipse centred in a 16-px canvas is `ellipse(8, 8, 8, 8, ink)`; a pixel is inside a shape when its
 * centre is. That gives symmetric, clean pixel-art curves.
 */
import type { IndexedImage } from '@/core/art';
import { pal } from '../palette';

/** A palette index or a palette colour name ('grass.3'). */
export type Ink = number | string;
/** An ink, or a per-pixel function returning one. */
export type Paint = Ink | ((x: number, y: number) => Ink);

export function ink(c: Ink): number {
  return typeof c === 'number' ? c : pal(c);
}
const paintFn = (p: Paint): ((x: number, y: number) => number) => {
  if (typeof p === 'function') return (x, y) => ink(p(x, y));
  const i = ink(p);
  return () => i;
};

// ---------------------------------------------------------------------------------------------- rasterisers

type Plot = (x: number, y: number) => void;

export function rasterEllipse(cx: number, cy: number, rx: number, ry: number, plot: Plot): void {
  if (rx <= 0 || ry <= 0) return;
  const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) {
    const dy = (y + 0.5 - cy) / ry;
    if (dy * dy > 1) continue;
    const half = rx * Math.sqrt(1 - dy * dy);
    const xa = Math.ceil(cx - half - 0.5), xb = Math.floor(cx + half - 0.5);
    for (let x = xa; x <= xb; x++) plot(x, y);
  }
}

export function rasterPolygon(pts: ReadonlyArray<readonly [number, number]>, plot: Plot): void {
  if (pts.length < 3) return;
  let minY = Infinity, maxY = -Infinity;
  for (const p of pts) {
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const sy = y + 0.5;
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) xs.push(a[0] + ((sy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.ceil(xs[k] - 0.5), xb = Math.floor(xs[k + 1] - 0.5);
      for (let x = xa; x <= xb; x++) plot(x, y);
    }
  }
}

/** Bresenham line between pixel coordinates (integers). */
export function rasterLine(x0: number, y0: number, x1: number, y1: number, plot: Plot): void {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    plot(x0, y0);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

// ---------------------------------------------------------------------------------------------- Mask

export class Mask {
  readonly data: Uint8Array;
  constructor(readonly w: number, readonly h: number, data?: Uint8Array) {
    this.data = data ?? new Uint8Array(w * h);
  }
  static ellipse(w: number, h: number, cx: number, cy: number, rx: number, ry: number): Mask {
    return new Mask(w, h).addEllipse(cx, cy, rx, ry);
  }
  static rect(w: number, h: number, x: number, y: number, rw: number, rh: number): Mask {
    return new Mask(w, h).addRect(x, y, rw, rh);
  }
  static fromFn(w: number, h: number, fn: (x: number, y: number) => boolean): Mask {
    const m = new Mask(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (fn(x, y)) m.data[y * w + x] = 1;
    return m;
  }
  has(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.data[y * this.w + x] === 1;
  }
  set(x: number, y: number, v = true): this {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.data[y * this.w + x] = v ? 1 : 0;
    return this;
  }
  addEllipse(cx: number, cy: number, rx: number, ry: number): this {
    rasterEllipse(cx, cy, rx, ry, (x, y) => this.set(x, y));
    return this;
  }
  addRect(x: number, y: number, w: number, h: number): this {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j);
    return this;
  }
  addPolygon(pts: ReadonlyArray<readonly [number, number]>): this {
    rasterPolygon(pts, (x, y) => this.set(x, y));
    return this;
  }
  clone(): Mask {
    return new Mask(this.w, this.h, new Uint8Array(this.data));
  }
  union(o: Mask): Mask {
    const m = this.clone();
    for (let i = 0; i < m.data.length; i++) m.data[i] |= o.data[i];
    return m;
  }
  intersect(o: Mask): Mask {
    const m = this.clone();
    for (let i = 0; i < m.data.length; i++) m.data[i] &= o.data[i];
    return m;
  }
  subtract(o: Mask): Mask {
    const m = this.clone();
    for (let i = 0; i < m.data.length; i++) if (o.data[i]) m.data[i] = 0;
    return m;
  }
  invert(): Mask {
    const m = this.clone();
    for (let i = 0; i < m.data.length; i++) m.data[i] ^= 1;
    return m;
  }
  /** Grow by n px (4-neighbour, or 8 with diag). */
  grow(n = 1, diag = false): Mask {
    let m: Mask = this.clone();
    for (let k = 0; k < n; k++) {
      const src = m.clone();
      for (let y = 0; y < this.h; y++)
        for (let x = 0; x < this.w; x++) {
          if (src.has(x, y)) continue;
          if (src.has(x - 1, y) || src.has(x + 1, y) || src.has(x, y - 1) || src.has(x, y + 1) ||
            (diag && (src.has(x - 1, y - 1) || src.has(x + 1, y - 1) || src.has(x - 1, y + 1) || src.has(x + 1, y + 1)))) m.set(x, y);
        }
    }
    return m;
  }
  shrink(n = 1, diag = false): Mask {
    return this.invert().grow(n, diag).invert();
  }
  /** Pixels of this mask that touch a non-member (4-neighbour). */
  edge(): Mask {
    return this.subtract(this.shrink(1));
  }
  /** Mirror horizontally (around the canvas centre). */
  flipX(): Mask {
    const m = new Mask(this.w, this.h);
    this.each((x, y) => m.set(this.w - 1 - x, y));
    return m;
  }
  shift(dx: number, dy: number): Mask {
    const m = new Mask(this.w, this.h);
    this.each((x, y) => m.set(x + dx, y + dy));
    return m;
  }
  each(fn: (x: number, y: number) => void): void {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.data[y * this.w + x]) fn(x, y);
  }
  count(): number {
    let n = 0;
    for (const v of this.data) n += v;
    return n;
  }
  bounds(): { x: number; y: number; w: number; h: number } | null {
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    this.each((x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  /** Chamfer distance (px) from each member pixel to the nearest non-member; 0 outside. Edge pixels = 1. */
  distance(): Float32Array {
    const { w, h } = this, INF = 1e6, d = new Float32Array(w * h);
    for (let i = 0; i < d.length; i++) d[i] = this.data[i] ? INF : 0;
    const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
    const D = 1, E = 1.4142;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!d[i]) continue;
        d[i] = Math.min(d[i], at(x - 1, y) + D, at(x, y - 1) + D, at(x - 1, y - 1) + E, at(x + 1, y - 1) + E);
      }
    for (let y = h - 1; y >= 0; y--)
      for (let x = w - 1; x >= 0; x--) {
        const i = y * w + x;
        if (!d[i]) continue;
        d[i] = Math.min(d[i], at(x + 1, y) + D, at(x, y + 1) + D, at(x + 1, y + 1) + E, at(x - 1, y + 1) + E);
      }
    return d;
  }
}

// ---------------------------------------------------------------------------------------------- PixelCanvas

export interface BlitOpts {
  flipX?: boolean;
  flipY?: boolean;
  /** Source rect (default whole source). */
  sx?: number;
  sy?: number;
  sw?: number;
  sh?: number;
  /** Only write where this mask (in DESTINATION coords) is set. */
  mask?: Mask;
  /** Only write onto pixels that are already opaque (draw "inside"). */
  onlyOpaque?: boolean;
  /** Remap indices while blitting. */
  remap?: (i: number) => number;
}

export class PixelCanvas {
  readonly idx: Uint8Array;
  /** Optional per-pixel alpha (created on first setAlpha). */
  alpha?: Uint8Array;
  /** When set, all writes are clipped to this mask. */
  clip?: Mask;

  constructor(readonly w: number, readonly h: number) {
    this.idx = new Uint8Array(w * h);
  }
  static from(img: IndexedImage): PixelCanvas {
    const c = new PixelCanvas(img.w, img.h);
    c.idx.set(img.idx);
    if (img.alpha) c.alpha = new Uint8Array(img.alpha);
    return c;
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  /** Index at (x,y); 0 when outside. */
  get(x: number, y: number): number {
    return this.inside(x, y) ? this.idx[y * this.w + x] : 0;
  }
  opaque(x: number, y: number): boolean {
    return this.get(x, y) !== 0;
  }
  set(x: number, y: number, c: Ink): this {
    x = Math.floor(x); y = Math.floor(y);
    if (!this.inside(x, y) || (this.clip && !this.clip.has(x, y))) return this;
    this.idx[y * this.w + x] = ink(c);
    return this;
  }
  /** Alias of set. */
  px(x: number, y: number, c: Ink): this {
    return this.set(x, y, c);
  }
  setAlpha(x: number, y: number, a: number): this {
    if (!this.inside(x, y)) return this;
    if (!this.alpha) this.alpha = new Uint8Array(this.w * this.h).fill(255);
    this.alpha[y * this.w + x] = a;
    return this;
  }
  clear(c: Ink = 0): this {
    this.idx.fill(ink(c));
    return this;
  }

  // shapes -----------------------------------------------------------------------------------
  rect(x: number, y: number, w: number, h: number, p: Paint): this {
    const f = paintFn(p);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, f(i, j));
    return this;
  }
  strokeRect(x: number, y: number, w: number, h: number, p: Paint): this {
    const f = paintFn(p);
    for (let i = x; i < x + w; i++) { this.set(i, y, f(i, y)); this.set(i, y + h - 1, f(i, y + h - 1)); }
    for (let j = y; j < y + h; j++) { this.set(x, j, f(x, j)); this.set(x + w - 1, j, f(x + w - 1, j)); }
    return this;
  }
  hline(x0: number, x1: number, y: number, p: Paint): this {
    const f = paintFn(p);
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.set(x, y, f(x, y));
    return this;
  }
  vline(x: number, y0: number, y1: number, p: Paint): this {
    const f = paintFn(p);
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) this.set(x, y, f(x, y));
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, p: Paint): this {
    const f = paintFn(p);
    rasterLine(x0, y0, x1, y1, (x, y) => this.set(x, y, f(x, y)));
    return this;
  }
  /** Filled ellipse (continuous centre/radii). */
  ellipse(cx: number, cy: number, rx: number, ry: number, p: Paint): this {
    const f = paintFn(p);
    rasterEllipse(cx, cy, rx, ry, (x, y) => this.set(x, y, f(x, y)));
    return this;
  }
  circle(cx: number, cy: number, r: number, p: Paint): this {
    return this.ellipse(cx, cy, r, r, p);
  }
  polygon(pts: ReadonlyArray<readonly [number, number]>, p: Paint): this {
    const f = paintFn(p);
    rasterPolygon(pts, (x, y) => this.set(x, y, f(x, y)));
    return this;
  }
  /** Flood fill the 4-connected region of the colour at (x,y). */
  floodFill(x: number, y: number, p: Paint): this {
    if (!this.inside(x, y)) return this;
    const f = paintFn(p), target = this.get(x, y), seen = new Uint8Array(this.w * this.h), stack = [x, y];
    while (stack.length) {
      const py = stack.pop()!, px = stack.pop()!;
      if (!this.inside(px, py) || seen[py * this.w + px] || this.get(px, py) !== target) continue;
      seen[py * this.w + px] = 1;
      this.set(px, py, f(px, py));
      stack.push(px + 1, py, px - 1, py, px, py + 1, px, py - 1);
    }
    return this;
  }
  /** Paint every pixel of a mask. */
  paintMask(m: Mask, p: Paint): this {
    const f = paintFn(p);
    m.each((x, y) => this.set(x, y, f(x, y)));
    return this;
  }

  // composition ------------------------------------------------------------------------------
  blit(src: PixelCanvas | IndexedImage, dx: number, dy: number, o: BlitOpts = {}): this {
    const sw = o.sw ?? src.w, sh = o.sh ?? src.h, sx0 = o.sx ?? 0, sy0 = o.sy ?? 0;
    for (let j = 0; j < sh; j++)
      for (let i = 0; i < sw; i++) {
        const sx = sx0 + (o.flipX ? sw - 1 - i : i), sy = sy0 + (o.flipY ? sh - 1 - j : j);
        if (sx < 0 || sy < 0 || sx >= src.w || sy >= src.h) continue;
        let v = src.idx[sy * src.w + sx];
        if (!v) continue;
        const x = dx + i, y = dy + j;
        if (o.mask && !o.mask.has(x, y)) continue;
        if (o.onlyOpaque && !this.opaque(x, y)) continue;
        if (o.remap) v = o.remap(v);
        this.set(x, y, v);
        if (src.alpha && this.inside(x, y)) {
          const a = src.alpha[sy * src.w + sx];
          if (a !== 255 || this.alpha) this.setAlpha(x, y, a);
        }
      }
    return this;
  }
  /** Copy of a rectangle. */
  sub(x: number, y: number, w: number, h: number): PixelCanvas {
    const c = new PixelCanvas(w, h);
    c.blit(this, -x, -y);
    return c;
  }
  clone(): PixelCanvas {
    const c = new PixelCanvas(this.w, this.h);
    c.idx.set(this.idx);
    if (this.alpha) c.alpha = new Uint8Array(this.alpha);
    return c;
  }
  flipped(x = true, y = false): PixelCanvas {
    const c = new PixelCanvas(this.w, this.h);
    c.blit(this, 0, 0, { flipX: x, flipY: y });
    return c;
  }
  /** Mirror the left half onto the right half (symmetric props). `axis` = mirror line x (default w/2). */
  mirrorX(axis = this.w / 2): this {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const mx = Math.floor(2 * axis - 1 - x);
        if (x < axis && this.inside(mx, y)) this.idx[y * this.w + mx] = this.idx[y * this.w + x];
      }
    return this;
  }
  /** Opaque pixels as a mask (or pixels matching a predicate). */
  mask(pred?: (i: number, x: number, y: number) => boolean): Mask {
    const m = new Mask(this.w, this.h);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const i = this.idx[y * this.w + x];
        if (pred ? pred(i, x, y) : i !== 0) m.data[y * this.w + x] = 1;
      }
    return m;
  }
  /** Rewrite every opaque pixel. */
  map(fn: (i: number, x: number, y: number) => number): this {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const k = y * this.w + x, i = this.idx[k];
        if (i) this.idx[k] = fn(i, x, y);
      }
    return this;
  }
  replace(from: Ink, to: Ink): this {
    const a = ink(from), b = ink(to);
    for (let k = 0; k < this.idx.length; k++) if (this.idx[k] === a) this.idx[k] = b;
    return this;
  }
  /** Run `fn` with writes clipped to mask `m`. */
  within(m: Mask, fn: () => void): this {
    const prev = this.clip;
    this.clip = prev ? prev.intersect(m) : m;
    try { fn(); } finally { this.clip = prev; }
    return this;
  }
  bounds(): { x: number; y: number; w: number; h: number } | null {
    return this.mask().bounds();
  }
  toImage(): IndexedImage {
    const img: IndexedImage = { w: this.w, h: this.h, idx: new Uint8Array(this.idx) };
    if (this.alpha) img.alpha = new Uint8Array(this.alpha);
    return img;
  }
}
