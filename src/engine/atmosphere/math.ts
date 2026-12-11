/** Small numeric helpers shared by the atmosphere modules (pure, allocation-free where it matters). */
import type { RGB } from '@/core/types';

export type Rgb = [number, number, number];

export const clamp = (v: number, lo = 0, hi = 1): number => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
/** Smooth 0..1 ease (cubic Hermite) of an already-normalised t. */
export const ease = (t: number): number => { const c = clamp(t); return c * c * (3 - 2 * c); };

export const rgb = (r: number, g: number, b: number): Rgb => [r, g, b];
export function mixRgb(a: RGB, b: RGB, t: number, out: Rgb = [0, 0, 0]): Rgb {
  out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t;
  return out;
}
export function mulRgb(a: RGB, b: RGB, out: Rgb = [0, 0, 0]): Rgb {
  out[0] = a[0] * b[0]; out[1] = a[1] * b[1]; out[2] = a[2] * b[2];
  return out;
}
/** Rec. 709 luminance. */
export const luma = (c: RGB): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Integer hash -> 0..1 (deterministic, cosmetic). */
export function hash01(a: number, b = 0, c = 0): number {
  let h = (a * 374761393 + b * 668265263 + c * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Smooth 1D value noise in 0..1 (for gusts and slow drifts). */
export function noise1(x: number, seed = 0): number {
  const i = Math.floor(x), f = x - i;
  const a = hash01(i, seed), b = hash01(i + 1, seed);
  const s = f * f * (3 - 2 * f);
  return a + (b - a) * s;
}
