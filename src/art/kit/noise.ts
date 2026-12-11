/**
 * Seeded randomness and noise for art generation. Deterministic: same seed -> same pixels, in Node and browser.
 * All noise functions accept an optional `period` (in px) so textures tile seamlessly (terrain tiles!).
 */

/** Integer hash -> 0..1. */
export function hash3(x: number, y: number, seed = 0): number {
  let h = (Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(seed | 0, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** String -> 32-bit seed. */
export function seedOf(s: string | number): number {
  if (typeof s === 'number') return s | 0;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h | 0;
}

export interface Rng {
  next(): number;
  int(min: number, max: number): number;
  range(min: number, max: number): number;
  chance(p: number): boolean;
  pick<T>(a: readonly T[]): T;
}

/** Small fast seeded PRNG (mulberry32). */
export function rng(seed: number | string): Rng {
  let s = seedOf(seed) >>> 0;
  const next = (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    range: (min, max) => min + next() * (max - min),
    chance: (p) => next() < p,
    pick: (a) => a[Math.floor(next() * a.length)],
  };
}

const mod = (a: number, n: number): number => ((a % n) + n) % n;
const smooth = (t: number): number => t * t * (3 - 2 * t);

export interface NoiseOpts {
  seed?: number;
  /** Feature size in px. Default 8. */
  scale?: number;
  /** Tiling period in px (must be a multiple of scale). Omit for non-tiling. */
  period?: number;
}

/** Smooth value noise in 0..1. */
export function valueNoise(x: number, y: number, o: NoiseOpts = {}): number {
  const P = o.period ? Math.max(1, Math.round(o.period / (o.scale ?? 8))) : 0;
  // with a period, snap the scale so the lattice divides the period exactly (seamless tiling)
  const sc = P ? o.period! / P : o.scale ?? 8, seed = o.seed ?? 0;
  const fx = x / sc, fy = y / sc;
  const ix = Math.floor(fx), iy = Math.floor(fy);
  const tx = smooth(fx - ix), ty = smooth(fy - iy);
  const h = (a: number, b: number): number => (P ? hash3(mod(a, P), mod(b, P), seed) : hash3(a, b, seed));
  const a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), d = h(ix + 1, iy + 1);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}

/** Fractal value noise (octaves halve the scale), 0..1. */
export function fbm(x: number, y: number, o: NoiseOpts & { octaves?: number } = {}): number {
  const oct = o.octaves ?? 3;
  let amp = 1, sum = 0, norm = 0, sc = o.scale ?? 16;
  for (let i = 0; i < oct; i++) {
    sum += amp * valueNoise(x, y, { seed: (o.seed ?? 0) + i * 101, scale: sc, period: o.period });
    norm += amp;
    amp *= 0.5;
    sc = Math.max(1, sc / 2);
  }
  return sum / norm;
}

export interface WorleyResult {
  /** Distance to nearest / second-nearest feature point, in px. */
  f1: number;
  f2: number;
  /** Stable id of the nearest cell (for per-cell colour choice). */
  id: number;
  /** Nearest feature point position (px). */
  cx: number;
  cy: number;
}

/** Worley (cellular) noise. `scale` = cell size px. Use for stones, cobbles, leaf clumps, scales. */
export function worley(x: number, y: number, o: NoiseOpts & { jitter?: number; aspect?: number } = {}): WorleyResult {
  const sc = o.scale ?? 8, seed = o.seed ?? 0, jit = o.jitter ?? 0.85, asp = o.aspect ?? 1;
  const sy = sc * asp;
  const fx = x / sc, fy = y / sy;
  const ix = Math.floor(fx), iy = Math.floor(fy);
  const Px = o.period ? Math.max(1, Math.round(o.period / sc)) : 0;
  const Py = o.period ? Math.max(1, Math.round(o.period / sy)) : 0;
  let f1 = 1e9, f2 = 1e9, id = 0, cx = 0, cy = 0;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const gx = ix + i, gy = iy + j;
      const hx = Px ? mod(gx, Px) : gx, hy = Py ? mod(gy, Py) : gy;
      const px = (gx + 0.5 + (hash3(hx, hy, seed) - 0.5) * jit) * sc;
      const py = (gy + 0.5 + (hash3(hx, hy, seed + 17) - 0.5) * jit) * sy;
      const d = Math.hypot(px - x, py - y);
      if (d < f1) {
        f2 = f1;
        f1 = d;
        id = (hx * 73856093) ^ (hy * 19349663) ^ seed;
        cx = px;
        cy = py;
      } else if (d < f2) f2 = d;
    }
  return { f1, f2, id: id >>> 0, cx, cy };
}

/** 4x4 Bayer threshold in [0,1). */
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function bayer4(x: number, y: number): number {
  return (BAYER4[(mod(y, 4) << 2) + mod(x, 4)] + 0.5) / 16;
}
/** 2x2 checker-ish Bayer. */
export function bayer2(x: number, y: number): number {
  return [0.125, 0.625, 0.875, 0.375][(mod(y, 2) << 1) + mod(x, 2)];
}
