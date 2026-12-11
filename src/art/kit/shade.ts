/**
 * Ramp shading. Light comes from the UPPER-LEFT and towards the viewer (KEY_LIGHT). Shapes get a surface normal
 * (ellipsoid, cylinder or distance-field "pillow-free" relief), a light value 0..1, and that value is quantised onto
 * a ramp. Transitions are hard by default; `dither` adds a narrow ordered-dither band between steps (use only on
 * big soft forms: canopies, water depth, mist).
 */
import { Mask, PixelCanvas, ink, type Ink } from './canvas';
import { bayer4 } from './noise';
import { ramp as paletteRamp, shade as paletteShade } from '../palette';

export type Vec3 = [number, number, number];
const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
/** x right, y DOWN (screen), z towards the viewer. Upper-left key light. */
export const KEY_LIGHT: Vec3 = norm([-0.55, -0.7, 0.75]);

export interface ShadeOpts {
  /** Ramp name ('leaf') or explicit inks dark -> light. */
  ramp: string | readonly Ink[];
  /** Use only steps [from, to] of the ramp (inclusive). Default whole ramp. */
  from?: number;
  to?: number;
  light?: Vec3;
  /** Brightness floor 0..1 (light that reaches faces turned away). Default 0.22. */
  ambient?: number;
  /** Added to the light value (-1..1). Positive = brighter overall. */
  bias?: number;
  /** Contrast multiplier around 0.5. Default 1. */
  contrast?: number;
  /** Width (0..1 of a step) of the dithered transition band. Default 0 (hard steps). */
  dither?: number;
  /** Reflected light: shadow-side edge pixels go up this many steps. Default 0. */
  rim?: number;
  /** Ambient occlusion: darken pixels within this many px of the mask's bottom edge by one step. Default 0. */
  ao?: number;
}

/** Resolve a ramp option into palette indices. */
export function rampInks(r: ShadeOpts['ramp'], from?: number, to?: number): number[] {
  const list = typeof r === 'string' ? paletteRamp(r) : r.map(ink);
  return list.slice(from ?? 0, (to ?? list.length - 1) + 1);
}

/** Lambert-ish light value for a normal: ambient + (1-ambient)*max(0, n.L). */
export function lightValue(n: Vec3, o: Pick<ShadeOpts, 'light' | 'ambient' | 'bias' | 'contrast'> = {}): number {
  const L = o.light ?? KEY_LIGHT, amb = o.ambient ?? 0.22;
  let v = amb + (1 - amb) * Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
  v = (v - 0.5) * (o.contrast ?? 1) + 0.5 + (o.bias ?? 0);
  return Math.max(0, Math.min(1, v));
}

/** Quantise a 0..1 value to a step index 0..n-1, with an optional dithered band between steps. */
export function quantize(v: number, n: number, x: number, y: number, dither = 0): number {
  const s = Math.max(0, Math.min(n - 1, v * (n - 1) + 0.0001));
  const base = Math.floor(s), frac = s - base;
  if (base >= n - 1) return n - 1;
  if (dither <= 0) return frac >= 0.5 ? base + 1 : base;
  const lo = 0.5 - dither / 2, hi = 0.5 + dither / 2;
  if (frac < lo) return base;
  if (frac >= hi) return base + 1;
  return (frac - lo) / dither > bayer4(x, y) ? base + 1 : base;
}

/** Shade every pixel of `mask` using a value function. The core primitive; the helpers below build on it. */
export function shadeFn(c: PixelCanvas, mask: Mask, value: (x: number, y: number) => number, o: ShadeOpts): PixelCanvas {
  const inks = rampInks(o.ramp, o.from, o.to), n = inks.length;
  mask.each((x, y) => {
    let s = quantize(value(x, y), n, x, y, o.dither ?? 0);
    if (o.ao && !mask.has(x, y + o.ao)) s = Math.max(0, s - 1);
    c.set(x, y, inks[s]);
  });
  if (o.rim) rimLight(c, mask, o.rim, o.light);
  return c;
}

/** Ellipsoid normals from the mask's bounding box (round, soft forms: bushes, rocks, fruit, canopy clumps). */
export function shadeBlob(c: PixelCanvas, mask: Mask, o: ShadeOpts & { /** 0..1 flattening of the top (0 = sphere). */ flat?: number }): PixelCanvas {
  const b = mask.bounds();
  if (!b) return c;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, rx = b.w / 2, ry = b.h / 2;
  const dist = mask.distance();
  const flat = o.flat ?? 0;
  return shadeFn(c, mask, (x, y) => {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
    const r2 = Math.min(0.98, u * u + v * v);
    // pull the normal flatter in the interior of thick regions, rounder near the mask edge
    const d = dist[y * mask.w + x];
    const edge = Math.min(1, d / 3);
    const z = Math.sqrt(1 - r2) * (1 + flat * 2) * (0.6 + 0.4 * edge);
    return lightValue(norm([u, v, z]), o);
  }, o);
}

/** Sphere of radius r at (cx,cy): fills and shades. */
export function shadeSphere(c: PixelCanvas, cx: number, cy: number, r: number, o: ShadeOpts): PixelCanvas {
  return shadeBlob(c, Mask.ellipse(c.w, c.h, cx, cy, r, r), o);
}

/** Distance-field relief (any shape, e.g. leaves, cloth folds, rocks with flat faces). `depth` = px to full height. */
export function shadeRelief(c: PixelCanvas, mask: Mask, o: ShadeOpts & { depth?: number }): PixelCanvas {
  const dist = mask.distance(), w = mask.w, depth = o.depth ?? 3;
  const H = (x: number, y: number): number => {
    if (!mask.has(x, y)) return 0;
    const t = Math.min(1, dist[y * w + x] / depth);
    return Math.sqrt(1 - (1 - t) * (1 - t)) * depth;
  };
  return shadeFn(c, mask, (x, y) => {
    const dx = (H(x + 1, y) - H(x - 1, y)) / 2, dy = (H(x, y + 1) - H(x, y - 1)) / 2;
    return lightValue(norm([-dx, -dy, 1.1]), o);
  }, o);
}

/** Vertical cylinder in the rect (trunks, posts, jars). Light varies across x only. */
export function shadeCylinder(c: PixelCanvas, x: number, y: number, w: number, h: number, o: ShadeOpts & { mask?: Mask }): PixelCanvas {
  const m = o.mask ?? Mask.rect(c.w, c.h, x, y, w, h);
  const cx = x + w / 2, r = w / 2;
  return shadeFn(c, m, (px) => {
    const u = Math.max(-0.97, Math.min(0.97, (px + 0.5 - cx) / r));
    return lightValue([u, -0.15, Math.sqrt(1 - u * u)], o);
  }, o);
}

/** Flat plane facing `n` (e.g. roof slopes, wall faces): one value, quantised (dither gives texture-free gradients). */
export function shadeFlat(c: PixelCanvas, mask: Mask, n: Vec3, o: ShadeOpts): PixelCanvas {
  const v = lightValue(norm(n), o);
  return shadeFn(c, mask, () => v, o);
}

/** Reflected/rim light: edge pixels facing away from the light go `steps` lighter along their ramp. */
export function rimLight(c: PixelCanvas, mask: Mask, steps = 1, light: Vec3 = KEY_LIGHT): PixelCanvas {
  const edge = mask.edge();
  edge.each((x, y) => {
    // outward direction = towards missing neighbours
    let ox = 0, oy = 0;
    if (!mask.has(x - 1, y)) ox -= 1;
    if (!mask.has(x + 1, y)) ox += 1;
    if (!mask.has(x, y - 1)) oy -= 1;
    if (!mask.has(x, y + 1)) oy += 1;
    if (ox * light[0] + oy * light[1] > 0.3) c.set(x, y, paletteShade(c.get(x, y), steps));
  });
  return c;
}

/** Darken pixels near the bottom of each column of `mask` by `steps` (contact shadow where things meet the ground). */
export function ambientOcclusion(c: PixelCanvas, mask: Mask, rows = 1, steps = 1): PixelCanvas {
  mask.each((x, y) => {
    if (!mask.has(x, y + rows)) c.set(x, y, paletteShade(c.get(x, y), -steps));
  });
  return c;
}

/** Ordered-dither blend from ink `a` (t=0) to ink `b` (t=1) over a mask. Keep t bands narrow. */
export function ditherBlend(c: PixelCanvas, mask: Mask, a: Ink, b: Ink, t: (x: number, y: number) => number): PixelCanvas {
  const ia = ink(a), ib = ink(b);
  mask.each((x, y) => c.set(x, y, t(x, y) > bayer4(x, y) ? ib : ia));
  return c;
}

/** Shift every pixel of the mask `steps` along its own ramp (local light/shadow over existing colours). */
export function shift(c: PixelCanvas, mask: Mask, steps: number): PixelCanvas {
  mask.each((x, y) => {
    const v = c.get(x, y);
    if (v) c.set(x, y, paletteShade(v, steps));
  });
  return c;
}

export interface BoxOpts {
  ramp: string | readonly Ink[];
  /** Steps for [top light, top, front light, front, front dark]. Default [4, 3, 3, 2, 1] (ramps with >= 5 steps). */
  steps?: readonly [number, number, number, number, number];
  /** Darken the last row of the front face (contact with the ground / shelf). Default true. */
  foot?: boolean;
}

/**
 * A ¾-view block: a lit TOP face (`top` px tall) over a FRONT (south) face (`front` px tall), lit from the left.
 * The workhorse for props and buildings: plinths, steps, crates, lantern boxes, chimneys. Returns the box mask.
 */
export function box3q(c: PixelCanvas, x: number, y: number, w: number, top: number, front: number, o: BoxOpts): Mask {
  const inks = rampInks(o.ramp);
  const [tl, tm, fl, fm, fd] = (o.steps ?? [4, 3, 3, 2, 1]).map((s) => inks[Math.max(0, Math.min(inks.length - 1, s))]);
  const m = Mask.rect(c.w, c.h, x, y, w, top + front);
  for (let j = 0; j < top; j++)
    for (let i = 0; i < w; i++) c.set(x + i, y + j, i < w * 0.55 ? tl : tm);
  for (let j = 0; j < front; j++)
    for (let i = 0; i < w; i++) {
      let col = i === 0 ? fl : i >= w - Math.max(1, Math.round(w * 0.2)) ? fd : fm;
      if (o.foot !== false && j === front - 1) col = fd;
      c.set(x + i, y + top + j, col);
    }
  return m;
}
