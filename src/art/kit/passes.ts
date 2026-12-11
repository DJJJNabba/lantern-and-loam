/**
 * Finishing passes: coloured outlines, glints, palette remaps, orphan-pixel cleanup.
 */
import { Mask, PixelCanvas, ink, type Ink } from './canvas';
import { darkest, nameOf, pal, ramp, rampOf, rgbOf, shade } from '../palette';
import { PAL_INK } from '@/core/art';

const N4: ReadonlyArray<readonly [number, number]> = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const N8: ReadonlyArray<readonly [number, number]> = [...N4, [-1, -1], [1, -1], [-1, 1], [1, 1]];
const lum = (i: number): number => {
  const [r, g, b] = rgbOf(i);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

export interface OutlineOpts {
  /** Fixed outline colour. Default: darkest step of the neighbouring pixel's ramp ("coloured outline"). */
  color?: Ink;
  /** Use 8-neighbourhood (thicker at diagonals). Default false. */
  diagonal?: boolean;
  /** Recolour the shape's own edge pixels instead of growing it by 1 px. Default false. */
  inside?: boolean;
  /** Selective outline: edges facing the light (top/left) use a step this much lighter than the darkest. Default 0. */
  lit?: number;
  /** If the auto colour is lighter than this luminance (0..1), use `ink` instead. Default 0.42. */
  maxLum?: number;
  /** Ink used for too-light ramps and white. Default 'ink.1'. */
  ink?: Ink;
  /** Restrict to pixels in this mask (e.g. outline only the bottom part). */
  mask?: Mask;
}

/** Coloured outline. Leave a 1 px transparent margin around the shape (unless `inside`). */
export function outline(c: PixelCanvas, o: OutlineOpts = {}): PixelCanvas {
  const src = c.clone(), nb = o.diagonal ? N8 : N4;
  const fixed = o.color !== undefined ? ink(o.color) : -1;
  const fallback = ink(o.ink ?? 'ink.1'), maxLum = o.maxLum ?? 0.42;
  const pick = (neighbour: number, litSide: boolean): number => {
    if (fixed >= 0) return fixed;
    let d = neighbour === 1 || neighbour === PAL_INK ? fallback : darkest(neighbour);
    if (lum(d) > maxLum) d = fallback;
    if (litSide && o.lit) {
      const r = rampOf(d);
      if (r && r.name !== 'ink') d = shade(d, o.lit);
    }
    return d;
  };
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      if (o.mask && !o.mask.has(x, y)) continue;
      const here = src.get(x, y);
      if (!o.inside) {
        if (here) continue;
        // darkest-looking opaque neighbour decides the colour; prefer below/right (shadow side)
        let best = 0, bestL = 2, litSide = false;
        for (const [dx, dy] of nb) {
          const v = src.get(x + dx, y + dy);
          if (!v) continue;
          const l = lum(darkest(v)) + (dx < 0 || dy < 0 ? 0.001 : 0);
          if (l < bestL) { bestL = l; best = v; litSide = dx > 0 || dy > 0; }
        }
        if (best) c.set(x, y, pick(best, litSide));
      } else {
        if (!here) continue;
        let edge = false, litSide = false;
        for (const [dx, dy] of nb)
          if (!src.get(x + dx, y + dy)) { edge = true; if (dx < 0 || dy < 0) litSide = true; }
        if (edge) c.set(x, y, pick(here, litSide));
      }
    }
  return c;
}

/** Interior line where two forms overlap: pixels of `mask` that touch `other` become the darkest step of their ramp. */
export function contactLine(c: PixelCanvas, mask: Mask, other: Mask, steps = -2): PixelCanvas {
  mask.each((x, y) => {
    for (const [dx, dy] of N4)
      if (other.has(x + dx, y + dy) && !mask.has(x + dx, y + dy)) { c.set(x, y, shade(c.get(x, y), steps)); return; }
  });
  return c;
}

/** Single bright glint: lightest step of the pixel's ramp (or `color`). Use 1-2 per sprite, on the lit side. */
export function glint(c: PixelCanvas, x: number, y: number, color?: Ink): PixelCanvas {
  const v = c.get(x, y);
  if (!v && color === undefined) return c;
  return c.set(x, y, color !== undefined ? ink(color) : shade(v, 9));
}

/** Put a glint at the upper-left "hot spot" of a shape (inset 1-2 px from its lit edge). */
export function autoGlint(c: PixelCanvas, mask?: Mask, color?: Ink): PixelCanvas {
  const m = mask ?? c.mask();
  const b = m.bounds();
  if (!b) return c;
  const tx = b.x + b.w * 0.3, ty = b.y + b.h * 0.28;
  let best: [number, number] | null = null, bd = 1e9;
  m.shrink(1).each((x, y) => {
    const d = (x - tx) ** 2 + (y - ty) ** 2;
    if (d < bd) { bd = d; best = [x, y]; }
  });
  if (best) glint(c, best[0], best[1], color);
  return c;
}

/**
 * Palette remap. Keys/values are ramp names ('leaf' -> 'autumn', resampled by step) or colour names ('ink.0' -> 'wood.0').
 * Or pass a function index -> index.
 */
export function remap(c: PixelCanvas, mapping: Record<string, string> | ((i: number) => number), mask?: Mask): PixelCanvas {
  const fn = typeof mapping === 'function' ? mapping : remapFn(mapping);
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      if (mask && !mask.has(x, y)) continue;
      const v = c.get(x, y);
      if (v) c.idx[y * c.w + x] = fn(v);
    }
  return c;
}

/** Build an index->index function from a name mapping (see remap). */
export function remapFn(mapping: Record<string, string>): (i: number) => number {
  const table = new Map<number, number>();
  for (const [from, to] of Object.entries(mapping)) {
    if (from.includes('.')) { table.set(pal(from), pal(to)); continue; }
    const a = ramp(from), b = ramp(to);
    a.forEach((idx, s) => table.set(idx, b[Math.round((s / Math.max(1, a.length - 1)) * (b.length - 1))]));
  }
  return (i) => table.get(i) ?? i;
}

/**
 * Remove orphan pixels: a pixel whose 4 neighbours are all opaque, none share its colour, and >= 3 share another
 * colour becomes that colour. Glints you placed on purpose survive if you call cleanup BEFORE glints.
 */
export function cleanup(c: PixelCanvas, mask?: Mask): PixelCanvas {
  const src = c.clone();
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      if (mask && !mask.has(x, y)) continue;
      const v = src.get(x, y);
      if (!v) continue;
      const ns = N4.map(([dx, dy]) => src.get(x + dx, y + dy));
      if (ns.some((n) => !n || n === v)) continue;
      const counts = new Map<number, number>();
      for (const n of ns) counts.set(n, (counts.get(n) ?? 0) + 1);
      for (const [n, k] of counts) if (k >= 3) { c.idx[y * c.w + x] = n; break; }
    }
  return c;
}

/** Debug helper: list of colour names used by a canvas (for reviewing palette discipline). */
export function colorsUsed(c: PixelCanvas): string[] {
  const s = new Set<number>();
  for (const v of c.idx) if (v) s.add(v);
  return [...s].sort((a, b) => a - b).map(nameOf);
}
