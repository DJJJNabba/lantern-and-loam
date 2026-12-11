/**
 * Shared drawing helpers for interior furniture and props (not an art module itself: no `.art.ts`).
 * Conventions used by every interiors sprite:
 *  - Canvas = footprint width × 16 + 2 px (1 px outline margin each side); anchor bottom-centre (`bc`), so the drawn
 *    body sits exactly on the footprint and may rise above it.
 *  - Light from the upper-left: lit top faces, darker south faces, shade on the right.
 *  - Light sources: frame 0 = unlit, frames 1.. = lit (anims `unlit` / `lit`). Lit pixels use emissive ramps only.
 */
import { Mask, PixelCanvas, box3q, hash3, outline, sheet, sprite, type Ink, type OutlineOpts } from '@/art/kit';
import type { AnimDef, SpriteMeta, SpriteSource } from '@/core/art';

export type C = PixelCanvas;

/** Width in px of an object canvas for a footprint `tw` tiles wide (with the outline margin). */
export const fw = (tw: number): number => tw * 16 + 2;

/** One-frame object sprite with outline. */
export function obj(id: string, w: number, h: number, draw: (c: C) => void, o: { meta?: SpriteMeta; outline?: boolean | OutlineOpts; post?: (c: C) => void } = {}): SpriteSource {
  const ol = o.outline ?? true;
  return sprite({ id: `obj.${id}`, w, h, meta: { shadow: 'none', ...o.meta }, draw: (c) => { draw(c); if (ol) outline(c, ol === true ? {} : ol); o.post?.(c); } });
}

/** Multi-frame object sprite with outline. */
export function objSheet(id: string, w: number, h: number, frames: number, draw: (c: C, f: number) => void,
  o: { meta?: SpriteMeta; anims?: Record<string, AnimDef>; outline?: boolean | OutlineOpts | ((f: number) => boolean | OutlineOpts); post?: (c: C, f: number) => void } = {}): SpriteSource {
  const ol = o.outline ?? true;
  return sheet({
    id: `obj.${id}`, w, h, frames, anims: o.anims, meta: { shadow: 'none', ...o.meta },
    draw: (c, f) => {
      draw(c, f);
      const oo = typeof ol === 'function' ? ol(f) : ol;
      if (oo) outline(c, oo === true ? {} : oo);
      o.post?.(c, f); // un-outlined overlay: steam, sparks, glow
    },
  });
}

/** Standard light-source anims: frame 0 unlit, frames 1..n lit (flicker loop). */
export function litAnims(litFrames: number, fps = 6): Record<string, AnimDef> {
  return { unlit: { frames: [0], fps: 1 }, lit: { frames: Array.from({ length: litFrames }, (_, i) => i + 1), fps } };
}

/** ¾ wooden block with subtle grain on the front face. Returns the box mask. */
export function woodBox(c: C, x: number, y: number, w: number, top: number, front: number, o: { ramp?: string; steps?: [number, number, number, number, number]; grain?: boolean; seed?: number } = {}): Mask {
  const ramp = o.ramp ?? 'wood';
  const m = box3q(c, x, y, w, top, front, { ramp, steps: o.steps ?? [4, 3, 3, 2, 1] });
  if (o.grain !== false) {
    const st = o.steps ?? [4, 3, 3, 2, 1];
    for (let j = 1; j < front - 1; j++)
      for (let i = 2; i < w - 2; i++) {
        const h = hash3(Math.floor((x + i) / 3), y + top + j, o.seed ?? 7);
        if (h < 0.08) { c.set(x + i, y + top + j, `${ramp}.${Math.max(0, st[3] - 1)}`); c.set(x + i + 1, y + top + j, `${ramp}.${Math.max(0, st[3] - 1)}`); }
      }
  }
  return m;
}

/** Top-face grain streaks (planks running left-right). */
export function topGrain(c: C, x: number, y: number, w: number, h: number, ramp = 'wood', step = 3, seed = 3): void {
  for (let j = 0; j < h; j++)
    for (let i = 1; i < w - 1; i++)
      if (hash3(Math.floor((x + i) / 4), y + j, seed) < 0.12) c.set(x + i, y + j, `${ramp}.${step - 1}`);
}

/** Simple square leg / post, lit on the left. */
export function leg(c: C, x: number, y: number, h: number, w = 2, ramp = 'wood', lo = 1): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c.set(x + i, y + j, `${ramp}.${i === 0 && w > 1 ? lo + 1 : lo}`);
}

/** Vertical post (cylinder-ish, 3 px) */
export function post(c: C, x: number, y0: number, y1: number, ramp = 'wood', base = 2): void {
  for (let y = y0; y <= y1; y++) { c.set(x, y, `${ramp}.${base + 1}`); c.set(x + 1, y, `${ramp}.${base}`); c.set(x + 2, y, `${ramp}.${base - 1}`); }
}

/** Fill rect with a per-pixel function of local coords. */
export function fill(c: C, x: number, y: number, w: number, h: number, f: (i: number, j: number) => Ink | 0 | undefined): void {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const v = f(i, j);
      if (v) c.set(x + i, y + j, v);
    }
}

/** Plot a list of [x, y] points in one ink. */
export function dots(c: C, pts: ReadonlyArray<readonly [number, number]>, k: Ink): void {
  for (const [x, y] of pts) c.set(x, y, k);
}

/** Small lidded clay/ceramic jar, ~w wide, h tall, bottom at y. */
export function jar(c: C, cx: number, by: number, w: number, h: number, ramp = 'clay', lid: string | null = 'wood'): void {
  const rx = w / 2, cy = by - h / 2;
  const body = new Mask(c.w, c.h).addEllipse(cx, cy + 0.5, rx, h / 2);
  body.each((x, y) => {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / (h / 2);
    const l = -u * 0.8 - v * 0.6;
    const r = rampLen(ramp);
    let s = l > 0.45 ? r - 1 : l > -0.1 ? r - 2 : l > -0.6 ? r - 3 : Math.max(0, r - 4);
    if (y === by - 1) s = Math.max(0, r - 4);
    c.set(x, y, `${ramp}.${Math.max(0, s)}`);
  });
  if (lid) {
    const lw = Math.max(2, Math.round(w * 0.5));
    const lx = Math.round(cx - lw / 2);
    c.hline(lx, lx + lw - 1, by - h - 1, `${lid}.3`);
    c.hline(lx, lx + lw - 1, by - h, `${lid}.1`);
  }
}

const RAMP_LEN: Record<string, number> = {
  ink: 3, grass: 6, moss: 6, leaf: 6, tea: 6, cedar: 5, bamboo: 5, autumn: 6, blossom: 6, water: 6, deep: 3, mist: 5, sky: 4,
  snow: 4, stone: 6, slate: 5, earth: 6, clay: 4, wood: 6, straw: 5, paper: 5, vermilion: 5, indigo: 5, plum: 5, cloth: 5,
  glass: 3, copper: 4, iron: 4, silver: 4, moonsteel: 4, amber: 5, ember: 4, spirit: 4, firefly: 3,
};
export const rampLen = (r: string): number => RAMP_LEN[r] ?? 4;

/** Steam / vapour puffs (mist ramp) rising from (x, y), animated by frame f (loops every 4 frames). */
export function steam(c: C, x: number, y: number, f: number, height = 8): void {
  for (let k = 0; k < 2; k++) {
    const t = (((f % 4) + k * 2) % 4) / 4; // 0..1 rise
    const py = Math.round(y - t * height);
    const px = Math.round(x + Math.sin((t * 2 + k) * 2.4) * 1.2);
    if (t < 0.5) {
      dots(c, [[px, py], [px + 1, py], [px, py - 1]], 'mist.3');
      c.set(px + 1, py - 1, 'mist.4');
    } else {
      dots(c, [[px, py], [px + 1, py - 1]], 'mist.2');
    }
  }
}

/** Little flame (emissive amber) of height 3..5 with flicker frame f. Base at (x, y). */
export function flame(c: C, x: number, y: number, f: number, size = 1): void {
  const lean = [0, 1, 0, -1][f % 4];
  const h = 3 + size + (f % 2);
  for (let j = 0; j < h; j++) {
    const t = j / h;
    const ox = Math.round(lean * t);
    const col = t < 0.35 ? 'amber.4' : t < 0.7 ? 'amber.3' : 'amber.2';
    c.set(x + ox, y - j, col);
    if (size > 1 && t < 0.5) { c.set(x + ox - 1, y - j, 'amber.2'); c.set(x + ox + 1, y - j, 'amber.2'); }
  }
  c.set(x, y, 'amber.4');
}

/** Bed of glowing coals in a rect (ember ramp), flicker by frame. lit=false → grey ash/charcoal. */
export function coals(c: C, x: number, y: number, w: number, h: number, f: number, lit: boolean): void {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const hv = hash3(x + i + (lit ? f * 5 : 0), y + j, 41);
      const lump = hash3(Math.floor((x + i) / 2), Math.floor((y + j) / 2), 13);
      if (!lit) { c.set(x + i, y + j, lump < 0.3 ? 'stone.2' : lump < 0.7 ? 'ink.1' : 'stone.1'); continue; }
      const s = lump < 0.25 ? 0 : lump < 0.6 ? 1 : hv < 0.5 ? 2 : 3;
      c.set(x + i, y + j, `ember.${j === 0 ? Math.max(0, s - 1) : s}`);
    }
}

/** Lattice / paper panel area: paper with thin wooden bars every `gx`/`gy`. */
export function paperLattice(c: C, x: number, y: number, w: number, h: number, o: { gx?: number; gy?: number; bar?: string; paper?: [string, string]; lit?: boolean } = {}): void {
  const gx = o.gx ?? 4, gy = o.gy ?? 5, bar = o.bar ?? 'wood.2';
  const [pl, pd] = o.lit ? ['amber.3', 'amber.2'] : (o.paper ?? ['paper.4', 'paper.3']);
  fill(c, x, y, w, h, (i, j) => (i % gx === gx - 1 || j % gy === gy - 1 ? bar : i < w / 2 ? pl : pd));
}

/** Folded cloth / cushion top highlight helper: an ellipse cushion shaded on a ramp. */
export function cushion(c: C, cx: number, cy: number, rx: number, ry: number, ramp: string): Mask {
  const n = rampLen(ramp);
  const m = new Mask(c.w, c.h).addEllipse(cx, cy, rx, ry);
  m.each((x, y) => {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
    const l = -u * 0.6 - v * 0.8;
    const s = l > 0.5 ? n - 1 : l > -0.15 ? n - 2 : l > -0.6 ? n - 3 : n - 4;
    c.set(x, y, `${ramp}.${Math.max(0, s)}`);
  });
  return m;
}

/** Book spines along a shelf: from x0..x1, bottom y, heights 4..6, palette cycling. */
export function books(c: C, x0: number, x1: number, by: number, seed = 1, maxH = 6): void {
  const cols = ['vermilion', 'indigo', 'tea', 'straw', 'plum', 'wood', 'slate'];
  let x = x0;
  while (x <= x1) {
    const r = hash3(x, by, seed);
    if (r < 0.1 && x + 2 <= x1) { x += 2; continue; } // gap
    const w = r < 0.5 ? 1 : 2;
    const h = maxH - 2 + Math.floor(hash3(x, by, seed + 1) * 3);
    const col = cols[Math.floor(hash3(x, 3, seed + 2) * cols.length)];
    const n = rampLen(col);
    for (let i = 0; i < w && x + i <= x1; i++)
      for (let j = 0; j < h; j++) c.set(x + i, by - j, j === h - 1 ? `${col}.${n - 2}` : `${col}.${i === 0 ? n - 3 : Math.max(0, n - 4)}`);
    c.set(x, by - Math.floor(h / 2), `paper.3`);
    x += w;
  }
}

/** Seeded 0..1 helper. */
export const h3 = hash3;
