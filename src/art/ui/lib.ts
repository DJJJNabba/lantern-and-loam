/**
 * Shared drawing helpers for the UI skin (`ui.*`). Not an art module (no `.art.ts`): imported by the skin files.
 *
 * Nine-slice rule (the renderer TILES edge bands and the centre, it never stretches them): every border band must be
 * uniform along its length, and centre textures must tile seamlessly over the centre rect. Keep details in corners.
 */
import { PixelCanvas, paperFibre, type Ink } from '@/art/kit';

export type Side = 'top' | 'left' | 'right' | 'bottom';

/** Light from the upper-left: +1 lit (top/left facing), 0 neutral, -1 shade. Normal (nx, ny) points outwards. */
export const litness = (nx: number, ny: number): number => Math.sign(-(nx + ny));

/** Paint concentric rings: rings[d] = ink per side at distance d from the edge of rect (x, y, w, h). */
export function rings(c: PixelCanvas, x: number, y: number, w: number, h: number, ringsBySide: Array<Record<Side, Ink | 0>>): void {
  ringsBySide.forEach((r, d) => {
    const x0 = x + d, y0 = y + d, x1 = x + w - 1 - d, y1 = y + h - 1 - d;
    if (x1 < x0 || y1 < y0) return;
    // left/right first, top/bottom win at the corners (horizontal bands read stronger in the light)
    for (let j = y0; j <= y1; j++) { if (r.left) c.set(x0, j, r.left); if (r.right) c.set(x1, j, r.right); }
    for (let i = x0; i <= x1; i++) { if (r.top) c.set(i, y0, r.top); if (r.bottom) c.set(i, y1, r.bottom); }
  });
}

/** Same ink on every side. */
export const ring = (v: Ink | 0): Record<Side, Ink | 0> => ({ top: v, left: v, right: v, bottom: v });
/** Lit (top/left) vs shade (right/bottom) inks. */
export const ringTL = (lit: Ink | 0, shade: Ink | 0): Record<Side, Ink | 0> => ({ top: lit, left: lit, right: shade, bottom: shade });

/** Clear a staircase of `r` px at each corner (r=1: corner pixel; r=2: 2+1 px). */
export function roundCorners(c: PixelCanvas, r = 1, x = 0, y = 0, w = c.w, h = c.h): void {
  const cut = r === 1 ? [[0, 0]] : r === 2 ? [[0, 0], [1, 0], [0, 1]] : [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [0, 2]];
  for (const [i, j] of cut) {
    c.set(x + i, y + j, 0); c.set(x + w - 1 - i, y + j, 0);
    c.set(x + i, y + h - 1 - j, 0); c.set(x + w - 1 - i, y + h - 1 - j, 0);
  }
}

/** Faint mulberry fibre over a rect, seamless across that rect (use it exactly on the nine-slice centre). */
export function fibre(c: PixelCanvas, x: number, y: number, w: number, h: number, seed = 3, base = 3, fibres = 1.6): void {
  paperFibre(c, { x, y, w, h, seed, step: base, fibres, wrap: true });
}

/**
 * Brass corner fitting: a small triangular plate with a rivet, re-shaded per corner (never mirrored after shading).
 * (cx, cy) = the frame's outer corner pixel, (fx, fy) = direction into the panel (+1/-1). `size` = leg length.
 */
export function brassCorner(c: PixelCanvas, cx: number, cy: number, fx: number, fy: number, size = 6): void {
  const at = (i: number, j: number): [number, number] => [cx + i * fx, cy + j * fy];
  for (let j = 1; j <= size; j++)
    for (let i = 1; i <= size; i++) {
      const s = i + j;
      if (s > size + 1) continue;
      const [x, y] = at(i, j);
      let v: string;
      if (s === size + 1) v = litness(fx, fy) > 0 ? 'straw.4' : litness(fx, fy) < 0 ? 'straw.1' : 'straw.2'; // diagonal edge, normal = (fx, fy)
      else if (i === 1 || j === 1) {
        const n = i === 1 ? litness(-fx, 0) : litness(0, -fy);
        v = n > 0 ? 'straw.4' : n < 0 ? 'straw.2' : 'straw.3';
      } else v = 'straw.3';
      c.set(x, y, v);
    }
  // dark seam just outside the diagonal so the plate reads against lacquer
  for (let i = 1; i <= size + 1; i++) { const j = size + 2 - i; if (j >= 1) { const [x, y] = at(i, j); c.set(x, y, 'wood.0'); } }
  // rivet
  const r = Math.max(2, Math.floor((size + 2) / 3));
  const [rx, ry] = at(r, r);
  c.set(rx, ry, 'straw.1');
  const [hx, hy] = at(r - (fx > 0 ? 1 : 0), r - (fy > 0 ? 1 : 0));
  if (hx !== rx || hy !== ry) c.set(hx, hy, 'straw.4');
}

/** All four brass corners of a w x h rect at (x, y). */
export function brassCorners(c: PixelCanvas, x: number, y: number, w: number, h: number, size = 6): void {
  brassCorner(c, x, y, 1, 1, size);
  brassCorner(c, x + w - 1, y, -1, 1, size);
  brassCorner(c, x, y + h - 1, 1, -1, size);
  brassCorner(c, x + w - 1, y + h - 1, -1, -1, size);
}

/** Set alpha over a rect (per-pixel alpha for translucent UI: dark panels, touch controls). */
export function alphaRect(c: PixelCanvas, x: number, y: number, w: number, h: number, a: number): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (c.get(i, j)) c.setAlpha(i, j, a);
}

/** Set alpha on every opaque pixel matching a predicate. */
export function alphaWhere(c: PixelCanvas, a: number, pred: (i: number, x: number, y: number) => boolean): void {
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { const i = c.get(x, y); if (i && pred(i, x, y)) c.setAlpha(x, y, a); }
}

/** Distance helpers for round things. */
export const dist = (x: number, y: number, cx: number, cy: number): number => Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
