/**
 * Farm soil: tilled ground (dry + wet dual-grid sets), paddy bunds, seed mound and fertilizer overlays.
 * Terrain-like sets carry NO outline (art bible §1). All earth is drawn with the `earth` ramp so the `wet` palette row
 * darkens it for free; `soil.tilled.wet` is the hand-tuned watered look (darker + water glints).
 */
import { PixelCanvas, dualInside, hash3, rng, sprite, sheet, tileset, valueNoise, type EdgeProfile, type Ink } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { drawSeedMound } from '../crops/lib/props';

const wrap16 = (v: number): number => ((v % 16) + 16) % 16;

/**
 * Freshly turned, ridged earth: two soft ridges per tile (period 8 px, see below). Each ridge has a
 * row of clods 3-6 px long with a lit crest, a body and a dark furrow below. `wet` shifts everything one step darker
 * and leaves a few water glints in the furrows.
 */
function tilledFill(c: PixelCanvas, v: number, wet: boolean): void {
  const d = wet ? 1 : 0;
  const e = (s: number): string => `earth.${Math.max(0, s - d)}`;
  const R = rng(`tilled-${v}`);
  // Two rounded ridges per tile (period 8 px vertically): the up-facing slope catches the light (lit crest), the
  // south slope falls into shade and a dark trough; the crest line wanders ±1 px along smooth noise (periodic in 16,
  // so tiles stay seamless) and breaks into clods — soft furrows, never straight plank bands with joints.
  const PROFILE = [4, 3, 3, 2, 2, 1, 2, 3]; // rows from the crest: crest, body, body, slope, slope, trough, rise, rise
  c.rect(0, 0, 16, 16, e(2)); // ridges wander independently: fill first so no pixel is left empty where they part
  for (let row = 0; row < 2; row++) {
    const y0 = row * 8;
    for (let x = 0; x < 16; x++) {
      const wob = Math.round((valueNoise(x, row * 5 + v * 11, { scale: 6, period: 16, seed: 17 }) - 0.5) * 2.6);
      for (let k = 0; k < 8; k++) {
        const y = wrap16(y0 + k + wob);
        let s = PROFILE[k];
        if (k === 0 && hash3(x >> 1, row, 11 + v) < 0.3) s = 3;          // crest breaks into clods
        if (k === 5 && hash3(x, row, 3 + v) < 0.25) s = 0;               // deep spots in the trough
        if (k === 4 && hash3(x, row, 5 + v) < 0.15) s = 1;
        c.set(x, y, e(s));
      }
    }
    // a lifted clod (lit top, shaded underside) and a crumble in the trough, per ridge
    const cx = R.int(1, 13), ty = wrap16(y0 + 5);
    c.set(cx, wrap16(y0 + 3), e(4)); c.set(cx + 1, wrap16(y0 + 3), e(3)); c.set(cx, wrap16(y0 + 4), e(2)); c.set(cx + 1, wrap16(y0 + 4), e(1));
    const dx = wrap16(cx + R.int(5, 9));
    c.set(dx, ty, e(3)); c.set(wrap16(dx + 1), ty, e(2));
  }
  if (v === 2) { c.set(10, 5, 'stone.4'); c.set(11, 5, 'stone.3'); c.set(10, 6, 'stone.2'); c.set(11, 6, 'stone.1'); }
  if (wet) {
    // standing water in a couple of furrows: a dark-teal sheen, one brighter glint
    for (const [x, y] of [[3 + v * 3, 5], [10 - v, 13]] as const) { const yy = wrap16(y + Math.round((valueNoise(x + 1, Math.floor(y / 8) * 5 + v * 11, { scale: 6, period: 16, seed: 17 }) - 0.5) * 2.6)); c.set(x, yy, 'water.1'); c.set(x + 1, yy, 'water.1'); c.set(x + 2, yy, 'water.2'); }
  }
}

const TILLED_EDGE: EdgeProfile = { amp: 0.3, scale: 5, seed: 31, top: ['earth.4'], bottom: ['earth.2'], lip: ['earth.1', 'earth.0'] };
// The wet set is mostly drawn OVER dry tilled soil (a watered patch inside a field): no lit crest on its north edge
// and a single soft furrow-coloured lip, so the wet/dry boundary reads as damp earth, not a raised step (fix-polish).
const TILLED_WET_EDGE: EdgeProfile = { amp: 0.22, scale: 5, seed: 31, top: ['earth.2'], bottom: ['earth.1'], lip: ['earth.1'] };

// ---------------------------------------------------------------------------------------------- paddy bund

/**
 * Low mud bank around a paddy (overlay, dual grid). Inside = paddy tiles. The interior is left transparent so the
 * paddy water (terrain/shader) shows; within ~4 px of the paddy boundary a mud bank is drawn: on the north shore we see
 * its lit crest and wet south-facing slope dropping to a dark waterline; on the south/west/east shores a crest with a
 * pale foam line where it meets the water.
 */
function bundFrame(c: PixelCanvas, mask: number, v: number): void {
  const e: EdgeProfile = { amp: 0.35, scale: 5, seed: 41 };
  const IN = (x: number, y: number): boolean => dualInside(mask, x, y, e);
  // distance (px) from a paddy pixel to the nearest outside pixel in each direction, sampled up to 4 px (the field is
  // consistent up to 3 px outside the tile, so we clamp the probe so seams stay identical)
  const probe = (x: number, y: number, dx: number, dy: number): number => {
    for (let k = 1; k <= 4; k++) {
      const px = x + dx * k, py = y + dy * k;
      if (px < -3 || py < -3 || px > 18 || py > 18) return 9;
      if (!IN(px, py)) return k;
    }
    return 9;
  };
  if (mask === 0 || mask === 15) return;
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      if (!IN(x, y)) continue;
      const n = probe(x, y, 0, -1), s = probe(x, y, 0, 1), w = probe(x, y, -1, 0), ea = probe(x, y, 1, 0);
      const h = hash3(x, y, 51 + v);
      let col: Ink | 0 = 0;
      if (n <= 4) {
        // north shore: grassy crest, lit mud top, wet slope, dark waterline
        col = n === 1 ? (h < 0.3 ? 'grass.3' : 'earth.4') : n === 2 ? 'earth.3' : n === 3 ? (h < 0.5 ? 'earth.2' : 'earth.1') : 'water.0';
      } else if (s <= 3) {
        // south shore: we look at the bank's top; a foam line where it meets the water
        col = s === 1 ? 'earth.2' : s === 2 ? (h < 0.3 ? 'earth.4' : 'earth.3') : 'water.4';
      } else if (w <= 3 || ea <= 3) {
        const k = Math.min(w, ea);
        col = k === 1 ? (w < ea ? 'earth.4' : 'earth.2') : k === 2 ? 'earth.3' : 'water.4';
      }
      if (col) c.set(x, y, col);
    }
}

function bundSet(): SpriteSource {
  return sheet({
    id: 'soil.paddy_bund', w: 16, h: 16, frames: 32, anchor: 'tl',
    meta: { autotile: 'dual', variants: 2 },
    draw: (c, f) => bundFrame(c, f & 15, f >> 4),
  });
}

// ---------------------------------------------------------------------------------------------- fertilizer

/**
 * Fertilizer overlays (16x16, top-left, drawn over the tilled tile). Frames per kind:
 *   soil.fert.quality  0 loam (black crumbs) · 1 rich loam (black + pale bone-meal flecks) · 2 spirit loam (+ glints)
 *   soil.fert.speed    0 quickroot · 1 swiftroot (green-brown fizz specks, more for the stronger tonic)
 *   soil.fert.retain   0 dew moss · 1 deep dew moss (moss tufts)
 *   soil.fert.mist     0 mist tonic (pale cool damp patches)
 */
function fertQuality(c: PixelCanvas, f: number): void {
  const R = rng(`fq-${f}`);
  for (let i = 0; i < 9 + f * 3; i++) {
    const x = R.int(2, 12), y = R.int(2, 12);
    c.set(x, y, 'earth.0'); if (R.chance(0.6)) c.set(x + 1, y, 'ink.1');
    if (R.chance(0.4)) c.set(x, y - 1, 'earth.1');
  }
  if (f >= 1) for (let i = 0; i < 5; i++) { const x = R.int(2, 13), y = R.int(2, 13); c.set(x, y, 'paper.3'); }
  if (f === 2) for (const [x, y] of [[4, 4], [11, 7], [6, 12]] as const) { c.set(x, y, 'spirit.3'); c.set(x + 1, y, 'spirit.1'); }
}
function fertSpeed(c: PixelCanvas, f: number): void {
  const R = rng(`fs-${f}`);
  for (let i = 0; i < 6 + f * 4; i++) {
    const x = R.int(2, 13), y = R.int(2, 13);
    c.set(x, y, R.chance(0.5) ? 'bamboo.3' : 'bamboo.2');
    if (R.chance(0.4)) c.set(x + 1, y + 1, 'bamboo.1');
  }
  for (let i = 0; i < 2 + f * 2; i++) { const x = R.int(2, 13), y = R.int(2, 13); c.set(x, y, 'bamboo.4'); }
}
function fertRetain(c: PixelCanvas, f: number): void {
  const R = rng(`fr-${f}`);
  for (let i = 0; i < 3 + f * 2; i++) {
    const x = R.int(2, 11), y = R.int(3, 12);
    c.set(x, y, 'moss.4'); c.set(x + 1, y, 'moss.3'); c.set(x + 2, y, 'moss.3');
    c.set(x, y + 1, 'moss.2'); c.set(x + 1, y + 1, 'moss.2'); c.set(x + 2, y + 1, 'moss.1');
    if (R.chance(0.5)) c.set(x + 1, y - 1, 'moss.5');
  }
}
function fertMist(c: PixelCanvas): void {
  const R = rng('fm');
  for (let i = 0; i < 6; i++) {
    const x = R.int(2, 12), y = R.int(2, 13);
    c.set(x, y, 'mist.2'); c.set(x + 1, y, 'mist.3'); c.set(x + 2, y, 'mist.1');
  }
}

export default [
  tileset({ id: 'soil.tilled', variants: 3, fill: (c, v) => tilledFill(c, v, false), edge: TILLED_EDGE }),
  tileset({ id: 'soil.tilled.wet', variants: 3, fill: (c, v) => tilledFill(c, v, true), edge: TILLED_WET_EDGE }),
  bundSet(),
  sprite({ id: 'soil.seed_mound', w: 16, h: 16, draw: (c) => drawSeedMound(c, 8, 13) }),
  sheet({ id: 'soil.fert.quality', w: 16, h: 16, frames: 3, anchor: 'tl', draw: fertQuality }),
  sheet({ id: 'soil.fert.speed', w: 16, h: 16, frames: 2, anchor: 'tl', draw: fertSpeed }),
  sheet({ id: 'soil.fert.retain', w: 16, h: 16, frames: 2, anchor: 'tl', draw: fertRetain }),
  sheet({ id: 'soil.fert.mist', w: 16, h: 16, frames: 1, anchor: 'tl', draw: fertMist }),
] satisfies SpriteSource[];
