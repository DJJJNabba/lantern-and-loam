/** Drawing helpers for the title diorama (pure; palette names only). */
import { bayer4, fbm, hash3, pal, type PixelCanvas } from '@/art/kit';

export const P = (name: string): number => pal(name);

/** Banded vertical gradient through `stops` (top -> bottom) with short ordered-dither transitions. */
export function bandGradient(c: PixelCanvas, x0: number, y0: number, w: number, h: number, stops: readonly string[], soft = 0.45, wobble = 0): void {
  const idx = stops.map(P);
  const n = idx.length - 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const wy = wobble ? (fbm(x + x0, y0, { seed: 3, scale: 32, octaves: 2 }) - 0.5) * wobble : 0;
      const t = Math.max(0, Math.min(n, ((y + wy) / Math.max(1, h - 1)) * n));
      const i = Math.min(n - 1, Math.floor(t));
      const f = t - i;
      const lo = 0.5 - soft / 2;
      const k = Math.max(0, Math.min(1, (f - lo) / Math.max(0.001, soft)));
      c.set(x0 + x, y0 + y, bayer4(x + x0, y + y0) < k ? idx[i + 1] : idx[i]);
    }
  }
}

/** Pick between a and b with ordered dither by t (0 -> a, 1 -> b). */
export const dith = (x: number, y: number, a: number, b: number, t: number): number => (bayer4(x, y) < t ? b : a);

/** Fill each column from `top(x)` down to `bottom` (exclusive) with `paint(x, y, depth)`; depth = px below the top. */
export function fillBelow(c: PixelCanvas, top: (x: number) => number, bottom: number, paint: (x: number, y: number, depth: number) => number | null): void {
  for (let x = 0; x < c.w; x++) {
    const t = Math.round(top(x));
    for (let y = Math.max(0, t); y < bottom && y < c.h; y++) {
      const p = paint(x, y, y - t);
      if (p !== null) c.set(x, y, p);
    }
  }
}

/** Soft alpha falloff helper (0..255). */
export const a8 = (v: number): number => Math.max(0, Math.min(255, Math.round(v * 255)));

/** Deterministic 0..1 hash. */
export const h01 = (x: number, y: number, s: number): number => hash3(x, y, s);

/** A little cedar/broadleaf tree silhouette (distant): lit left edge, dark right. */
export function farTree(c: PixelCanvas, cx: number, by: number, hgt: number, ramp: 'cedar' | 'moss' | 'leaf', seed: number): void {
  const r = ramp;
  for (let y = 0; y < hgt; y++) {
    const t = y / Math.max(1, hgt - 1); // 0 top .. 1 bottom
    const half = ramp === 'cedar' ? Math.max(0.5, t * (hgt * 0.32)) : Math.max(0.8, Math.sin(Math.min(1, t * 1.15) * Math.PI) * hgt * 0.42);
    const yy = by - hgt + y;
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
      const side = (x - cx) / Math.max(1, half);
      const n = h01(x, yy, seed);
      let step = side < -0.35 ? 2 : side > 0.4 ? 0 : 1;
      if (t > 0.8 && step > 0) step--;
      if (n < 0.12 && step < 2) step++;
      c.set(x, yy, `${r}.${step}`);
    }
  }
  if (ramp === 'cedar') c.set(Math.round(cx), by - hgt - 1, `${r}.1`);
}
