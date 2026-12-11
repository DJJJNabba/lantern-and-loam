/**
 * Shared drawing helpers for farm objects (machines, irrigation, fences, paths, yard props).
 * Not an art module (no `.art.ts`): imported by the modules in this folder. Owner: art-farmobjects.
 *
 * MACHINE SHEET CONVENTION (see README): 6 frames — 0 idle · 1-3 working · 4-5 done — with named anims
 * `idle`, `working`, `done`. The "done" state always shows the product AND the shared ready pennant.
 */
import type { AnimDef, SpriteMeta, SpriteSource } from '@/core/art';
import { Mask, PixelCanvas, hash3, outline, rampInks, shadeBlob, shadeCylinder, sheet, type Ink } from '@/art/kit';

export type MState = 'idle' | 'working' | 'done';

export const MACHINE_ANIMS: Record<string, AnimDef> = {
  idle: { frames: [0], fps: 1 },
  working: { frames: [1, 2, 3], fps: 5 },
  done: { frames: [4, 5], fps: 2 },
};

/** Frame → (state, phase). */
export function stateOf(f: number): { s: MState; t: number } {
  if (f === 0) return { s: 'idle', t: 0 };
  if (f <= 3) return { s: 'working', t: f - 1 };
  return { s: 'done', t: f - 4 };
}

export interface MachineDef {
  id: string;
  w: number;
  h: number;
  /** Body drawing (outlined afterwards). */
  draw(c: PixelCanvas, s: MState, t: number): void;
  /** Where the ready pennant's stick foot goes (px), drawn in the done state. */
  flag?: [number, number];
  /** Un-outlined overlays drawn last (steam, smoke, bees, sparks, dust). */
  fx?(c: PixelCanvas, s: MState, t: number): void;
  meta?: SpriteMeta;
  /** Override the default `working` anim speed. */
  fps?: number;
}

/** A 6-frame machine sheet with idle/working/done anims, outlined, bottom-centre anchor. */
export function machine(d: MachineDef): SpriteSource {
  const anims: Record<string, AnimDef> = { ...MACHINE_ANIMS, working: { frames: [1, 2, 3], fps: d.fps ?? 5 } };
  return sheet({
    id: d.id, w: d.w, h: d.h, frames: 6, anims,
    meta: { shadow: 'blob', machine: { idle: [0], working: [1, 2, 3], done: [4, 5] }, ...d.meta },
    draw: (c, f) => {
      const { s, t } = stateOf(f);
      d.draw(c, s, t);
      if (s === 'done' && d.flag) pennant(c, d.flag[0], d.flag[1], t);
      outline(c, {});
      d.fx?.(c, s, t);
    },
  });
}

// ---------------------------------------------------------------------------------------------- shared marks

/**
 * The READY pennant: a little vermilion flag on a bamboo stick (stick foot at x,y; 8 px tall). Every machine's done
 * state carries it in the same spot-ish, so players learn one signal. Phase 0/1 flutters the cloth.
 */
export function pennant(c: PixelCanvas, x: number, y: number, phase: number): void {
  c.vline(x, y - 8, y, 'bamboo.3');
  c.set(x, y - 8, 'bamboo.4');
  if (phase === 0) {
    c.hline(x + 1, x + 4, y - 8, 'vermilion.3');
    c.hline(x + 1, x + 3, y - 7, 'vermilion.2');
    c.hline(x + 1, x + 2, y - 6, 'vermilion.2');
    c.set(x + 4, y - 7, 'vermilion.1');
  } else {
    c.hline(x + 1, x + 3, y - 8, 'vermilion.3');
    c.hline(x + 1, x + 4, y - 7, 'vermilion.2');
    c.set(x + 1, y - 6, 'vermilion.2');
    c.set(x + 4, y - 8, 'vermilion.4');
  }
  c.set(x + 1, y - 8, 'vermilion.4');
}

/** Soft steam wisp rising from (x, y): three small clusters drifting up/right with the phase. Draw after outline. */
export function steam(c: PixelCanvas, x: number, y: number, phase: number, n = 3, ramp: 'mist' | 'smoke' = 'mist'): void {
  const hi: Ink = ramp === 'mist' ? 'mist.4' : 'stone.4';
  const mid: Ink = ramp === 'mist' ? 'mist.2' : 'stone.3';
  const lo: Ink = ramp === 'mist' ? 'mist.1' : 'stone.2';
  for (let k = 0; k < n; k++) {
    const age = (k + phase / 3) / n; // 0 near the source .. 1 at the top
    const py = Math.round(y - age * 9);
    const px = Math.round(x + Math.sin((age * 3 + k) * 1.7) * 1.5 + age * 2);
    const big = age > 0.35;
    const col = age < 0.3 ? hi : age < 0.7 ? mid : lo;
    c.set(px, py, col);
    c.set(px + 1, py, col);
    if (big) { c.set(px, py - 1, col); if (age < 0.8) c.set(px + 1, py - 1, hi === col ? mid : col); }
  }
}

/** A thin ember mouth (fire opening) w×h at x,y: dark rim, glowing core flickering with phase. level 0..2. */
export function fireMouth(c: PixelCanvas, x: number, y: number, w: number, h: number, phase: number, level: number): void {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (level <= 0) { c.set(x + i, y + j, j === 0 ? 'ink.0' : 'stone.0'); continue; }
      const edge = i === 0 || i === w - 1 || j === 0;
      const flick = hash3(i, j, phase + 7) > 0.55 ? 1 : 0;
      let s = j === h - 1 ? 2 + flick : edge ? 0 : 1 + flick;
      if (level === 1) s = Math.max(0, s - 1);
      c.set(x + i, y + j, `ember.${Math.min(3, s)}`);
    }
  if (level > 0) c.set(x + 1 + (phase % Math.max(1, w - 2)), y + h - 1, 'ember.3');
}

// ---------------------------------------------------------------------------------------------- materials

/** A 2 px wide vertical wooden post (lit left column, shaded right). */
export function postV(c: PixelCanvas, x: number, y0: number, y1: number, ramp = 'wood', light = 3, dark = 1): void {
  c.vline(x, y0, y1, `${ramp}.${light}`);
  c.vline(x + 1, y0, y1, `${ramp}.${dark}`);
}

/** Bamboo pole, vertical (2 px), with darker nodes every `node` px. */
export function bambooV(c: PixelCanvas, x: number, y0: number, y1: number, node = 5): void {
  for (let y = y0; y <= y1; y++) {
    const n = (y - y0) % node === node - 1;
    c.set(x, y, n ? 'bamboo.2' : 'bamboo.4');
    c.set(x + 1, y, n ? 'bamboo.0' : 'bamboo.2');
  }
}

/** Bamboo pole, horizontal (2 px tall), top lit. */
export function bambooH(c: PixelCanvas, x0: number, x1: number, y: number, node = 6, seed = 0, hi = 4): void {
  for (let x = x0; x <= x1; x++) {
    const n = (x - x0 + seed) % node === node - 1;
    c.set(x, y, `bamboo.${n ? hi - 2 : hi}`);
    c.set(x, y + 1, `bamboo.${n ? Math.max(0, hi - 4) : hi - 2}`);
  }
}

/** Horizontal wooden beam (h px tall) with a lit top row. */
export function beamH(c: PixelCanvas, x0: number, x1: number, y: number, h = 2, ramp = 'wood', top = 4): void {
  for (let j = 0; j < h; j++) c.hline(x0, x1, y + j, `${ramp}.${j === 0 ? top : j === h - 1 ? Math.max(1, top - 2) : top - 1}`);
}

/** Rope / hoop band across a cylinder: straw for rope, bamboo for hoops. */
export function band(c: PixelCanvas, x0: number, x1: number, y: number, ramp = 'bamboo', mask?: Mask): void {
  const inks = rampInks(ramp);
  for (let x = x0; x <= x1; x++) {
    if (mask && !mask.has(x, y)) continue;
    const u = (x - x0) / Math.max(1, x1 - x0);
    c.set(x, y, inks[Math.min(inks.length - 1, u < 0.3 ? inks.length - 1 : u < 0.75 ? inks.length - 2 : 1)]);
  }
}

/** Staved cylinder (vat, cask, churn): shaded cylinder plus vertical stave seams. */
export function staves(c: PixelCanvas, x: number, y: number, w: number, h: number, ramp = 'wood', from = 1, to = 4, mask?: Mask): Mask {
  const m = mask ?? Mask.rect(c.w, c.h, x, y, w, h);
  shadeCylinder(c, x, y, w, h, { ramp, from, to, ambient: 0.2, mask: m });
  for (let sx = x + 3; sx < x + w - 1; sx += 3)
    for (let yy = y; yy < y + h; yy++) if (m.has(sx, yy) && hash3(sx, yy, 2) > 0.2) c.set(sx, yy, `${ramp}.${from}`);
  return m;
}

/** Lit elliptical top face (lid, rim, liquid surface). `inks` dark→light. */
export function ellipseFace(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, inks: Ink[]): Mask {
  const m = Mask.ellipse(c.w, c.h, cx, cy, rx, ry);
  m.each((x, y) => {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
    const lit = -u * 0.6 - v * 0.8;
    const k = lit > 0.35 ? inks.length - 1 : lit > -0.25 ? inks.length - 2 : Math.max(0, inks.length - 3);
    c.set(x, y, inks[k]);
  });
  return m;
}

/** Round-bellied clay pot/jar body by ellipse + optional neck; shaded on a ramp. Returns mask. */
export function potBody(c: PixelCanvas, cx: number, cy: number, rx: number, ry: number, ramp = 'clay', from?: number, to?: number): Mask {
  const m = Mask.ellipse(c.w, c.h, cx, cy, rx, ry);
  shadeBlob(c, m, { ramp, from, to, ambient: 0.25 });
  return m;
}

/** Woven texture (bamboo / straw basketry) over a mask: alternating 2 px stitches. */
export function weave(c: PixelCanvas, m: Mask, ramp = 'straw', lo = 1, hi = 3, rowH = 2): void {
  m.each((x, y) => {
    const row = Math.floor(y / rowH), alt = ((x >> 1) + row) & 1;
    c.set(x, y, `${ramp}.${alt ? hi : lo + 1}`);
    if (y % rowH === rowH - 1 && alt === 0) c.set(x, y, `${ramp}.${lo}`);
  });
}

/** Little leaf heap (tea leaves) inside a mask, ramp steps chosen by an olive/green `tone`. */
export function leafHeap(c: PixelCanvas, m: Mask, ramp: string, seed: number, steps: [number, number, number] = [2, 3, 4]): void {
  const b = m.bounds();
  if (!b) return;
  m.each((x, y) => {
    const h = hash3(x >> 1, y, seed);
    const top = (y - b.y) / Math.max(1, b.h);
    const s = h > 0.75 ? steps[2] : top < 0.4 && h > 0.35 ? steps[2] : h < 0.25 ? steps[0] : steps[1];
    c.set(x, y, `${ramp}.${s}`);
  });
}

/** Clamp helper. */
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
