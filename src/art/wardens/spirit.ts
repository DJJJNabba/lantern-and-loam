/**
 * Shared painter for the Wardens' bodies of light (lore.md §4.1): forms built from soft shapes, filled from a glowing
 * core outwards on an emissive ramp (default `spirit`), edges thinning into mist with per-pixel alpha, slow motes
 * drifting inside, eyes as the brightest points. Not an art module itself (no `.art.ts`): imported by them.
 */
import { Mask, PixelCanvas, hash3, ink, type Ink } from '@/art/kit';

export type Pt = readonly [number, number];

/** Tapered capsule from a (radius ra) to b (radius rb). */
export function capsule(m: Mask, ax: number, ay: number, bx: number, by: number, ra: number, rb = ra): Mask {
  const minx = Math.floor(Math.min(ax - ra, bx - rb)), maxx = Math.ceil(Math.max(ax + ra, bx + rb));
  const miny = Math.floor(Math.min(ay - ra, by - rb)), maxy = Math.ceil(Math.max(ay + ra, by + rb));
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
  for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
    const px = x + 0.5, py = y + 0.5;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
    const cx = ax + dx * t, cy = ay + dy * t, r = ra + (rb - ra) * t;
    if ((px - cx) ** 2 + (py - cy) ** 2 <= r * r) m.set(x, y);
  }
  return m;
}

/** Quadratic bezier stroke with a tapering radius. */
export function curve(m: Mask, p0: Pt, p1: Pt, p2: Pt, r0: number, r1: number, steps = 24): Mask {
  let prev = p0;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    const p: Pt = [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
    capsule(m, prev[0], prev[1], p[0], p[1], r0 + (r1 - r0) * ((i - 1) / steps), r0 + (r1 - r0) * t);
    prev = p;
  }
  return m;
}

export const ell = (m: Mask, cx: number, cy: number, rx: number, ry: number): Mask => m.addEllipse(cx, cy, rx, ry);
export const poly = (m: Mask, pts: Pt[]): Mask => m.addPolygon(pts);

export interface GlowOpts {
  /** Ramp inks dark -> light (default the spirit ramp). */
  ramp?: Ink[];
  /** Pixels from the edge to the brightest core. Default 7. */
  depth?: number;
  /** Weight of the upper-left key light vs the inner glow (0..1). Default 0.35. */
  light?: number;
  /** Brightness bias (-1..1). */
  bias?: number;
  /** Core alpha (0..255). Default 236. */
  alpha?: number;
  /** Alpha of the outermost pixel ring. Default 96. */
  edgeAlpha?: number;
  seed?: number;
  /** Emissive core: inks of the top `coreSteps` (default 1) at least `coreAt`×depth (default 0.9) from the edge. */
  coreAt?: number;
  coreSteps?: number;
  /** Random jitter of the light value (0..1). Default 0.06. */
  noise?: number;
  /** Only paint where this mask is set too (accent regions). */
  within?: Mask;
}

export const SPIRIT: Ink[] = ['spirit.0', 'spirit.1', 'spirit.2', 'spirit.3'];

/**
 * Non-emissive twins of the emissive inks. Bodies are painted mostly with these (drawn unlit, so they still read as
 * light at night) and keep the true emissive ink only in the deep core, eyes and motes: a whole body of emissive
 * pixels blooms into a white blob.
 */
const COOL: Record<string, string> = {
  'spirit.0': 'water.1', 'spirit.1': 'water.2', 'spirit.2': 'water.4', 'spirit.3': 'water.5',
  'amber.0': 'autumn.2', 'amber.1': 'autumn.3', 'amber.2': 'autumn.4', 'amber.3': 'autumn.5', 'amber.4': 'straw.4',
  'ember.0': 'vermilion.1', 'ember.1': 'vermilion.2', 'ember.2': 'autumn.3', 'ember.3': 'autumn.4',
};
export const cool = (i: Ink): number => ink(typeof i === 'string' && COOL[i] ? COOL[i] : i);

/** Fill a mask with the glowing body look. */
export function glow(c: PixelCanvas, body: Mask, o: GlowOpts = {}): void {
  const hot = (o.ramp ?? SPIRIT).map(ink);
  const ramp = (o.ramp ?? SPIRIT).map(cool);
  const d = body.distance();
  const b = body.bounds();
  if (!b) return;
  const depth = o.depth ?? 7, lw = o.light ?? 0.35, seed = o.seed ?? 1;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const coreA = o.alpha ?? 240, edge = o.edgeAlpha ?? 96;
  body.each((x, y) => {
    if (o.within && !o.within.has(x, y)) return;
    const dist = d[y * body.w + x];
    const inner = Math.min(1, dist / depth);
    const lx = (x + 0.5 - cx) / (b.w / 2), ly = (y + 0.5 - cy) / (b.h / 2);
    const key = Math.max(0, Math.min(1, 0.55 - 0.32 * lx - 0.42 * ly));
    const n = (hash3(x, y, seed) - 0.5) * (o.noise ?? 0.06);
    const v = Math.max(0, Math.min(0.999, (0.14 + inner * 0.66) * (1 - lw) + key * lw * 0.95 + (o.bias ?? 0) + n));
    const k = Math.floor(v * ramp.length);
    // emissive only in the deep core's brightest steps (a glow pocket), cool twins elsewhere
    const pocket = dist >= depth * (o.coreAt ?? 0.9) && k >= ramp.length - (o.coreSteps ?? 1) && (x * 3 + y * 5 + seed) % 7 < 2;
    c.set(x, y, pocket ? hot[k] : ramp[k]);
    const a = dist <= 1 ? edge : dist <= 2 ? edge + (coreA - edge) * 0.45 : dist <= 3 ? edge + (coreA - edge) * 0.8 : coreA;
    c.setAlpha(x, y, Math.round(a));
  });
}

/** Paint a set of pixels with one ink at full alpha (details: eyes, lines, claws). */
export function dab(c: PixelCanvas, m: Mask, i: Ink, alpha = 255): void {
  m.each((x, y) => { c.set(x, y, i); c.setAlpha(x, y, alpha); });
}

/** Single pixel with alpha. */
export function px(c: PixelCanvas, x: number, y: number, i: Ink, alpha = 255): void {
  if (!c.inside(x, y)) return;
  c.set(x, y, i); c.setAlpha(x, y, alpha);
}

/** Wisps of mist trailing below/around a body (frame-varying), drawn only on empty pixels. */
export function mist(c: PixelCanvas, body: Mask, frame: number, opts: { seed?: number; reach?: number; density?: number; ink?: Ink } = {}): void {
  const reach = opts.reach ?? 3, seed = opts.seed ?? 7, dens = opts.density ?? 0.35;
  const halo = body.clone().grow(reach, true).subtract(body);
  const d = body.distance();
  void d;
  halo.each((x, y) => {
    if (c.opaque(x, y)) return;
    // stronger below the body (edges soften into mist), sparser above
    const below = body.has(x, y - 1) || body.has(x, y - 2) || body.has(x, y - 3);
    const p = (below ? 1 : 0.4) * dens;
    const h = hash3(x, y + frame * 3, seed);
    if (h > p) return;
    c.set(x, y, opts.ink ?? 'spirit.1');
    c.setAlpha(x, y, Math.round(40 + 70 * (h / p) * (below ? 1 : 0.6)));
  });
}

/** Slow motes drifting upward inside a body (`n` motes, cycling with the frame). */
export function motes(c: PixelCanvas, body: Mask, frame: number, frames: number, n: number, seed = 3): void {
  const b = body.bounds();
  if (!b) return;
  for (let i = 0; i < n; i++) {
    const bx = b.x + Math.floor(hash3(i, 1, seed) * b.w);
    const phase = hash3(i, 2, seed);
    const yy = b.y + Math.floor(((phase + frame / frames * 0.35) % 1) * b.h);
    const x = bx + (frame % 2 === 0 ? 0 : hash3(i, 3, seed) > 0.5 ? 1 : 0);
    if (!body.has(x, yy)) continue;
    px(c, x, yy, hash3(i, 4, seed) > 0.6 ? 'white' : 'spirit.3', 255);
  }
}

/** A glowing eye: bright core with a soft halo. */
export function eye(c: PixelCanvas, x: number, y: number, w = 2, h = 2, core: Ink = 'white', halo: Ink = 'spirit.3'): void {
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
    const inside = i >= 0 && j >= 0 && i < w && j < h;
    if (inside) px(c, x + i, y + j, core, 255);
    else if (c.opaque(x + i, y + j)) { const corner = (i < 0 || i >= w) && (j < 0 || j >= h); if (!corner) px(c, x + i, y + j, halo, 255); }
  }
}

/** Darker line along a mask edge inside the body (folds, lids, mouths). */
export function line(c: PixelCanvas, pts: Pt[], i: Ink, alpha = 255): void {
  for (let k = 1; k < pts.length; k++) {
    const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= steps; s++) px(c, Math.round(x0 + ((x1 - x0) * s) / steps), Math.round(y0 + ((y1 - y0) * s) / steps), i, alpha);
  }
}

/** Breathing offset: 0,1,1,0 over four frames (px), for shape tweaks between idle frames. */
export const breath = (frame: number): number => [0, 1, 1, 0][frame % 4];

export const fresh = (w: number, h: number): Mask => new Mask(w, h);
