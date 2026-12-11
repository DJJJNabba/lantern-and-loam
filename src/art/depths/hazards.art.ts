/**
 * Hazards (`depths_hazard` behaviour). Anim names the behaviour's `view()` should return:
 *   loose_ceiling  idle | warn (dust trickle, growing shadow) | fall (clods drop, impact, rubble; once)
 *   drip_slick     idle (slow drip ring)
 *   mist_bank      idle (slow churn) — per-pixel alpha, overhead layer
 *   steam_vent     idle | warn (hiss, glow) | burst (steam column)       (+ idle_lit = idle for the always-on light)
 *   ember_crack    idle (slow pulse) | warn (bright, sparks) | burst (flare)  (+ idle_lit)
 *   dream_pool     idle (slow spirit shimmer)  (+ idle_lit)
 * Translucent pieces (shadows, sheen, fog, steam) use per-pixel alpha; check them in the proof scene, not art-preview.
 */
import { Mask, PixelCanvas, hash3, valueNoise, sheet, type Ink } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { anims, softBlob, stamp } from './lib';

// ---------------------------------------------------------------------------------------------- loose ceiling

/** 16x32, bottom 16 px = the floor tile. Frames: 0 idle, 1-2 warn, 3-5 fall, 6 settled rubble. */
function looseCeiling(c: PixelCanvas, f: number): void {
  const fy = 24; // centre of the floor tile
  // shadow of the sagging ceiling: faint at idle, darker while warning
  const sh = f === 0 ? 40 : f <= 2 ? 70 + f * 20 : f <= 5 ? 120 : 0;
  if (sh) softBlob(c, 8, fy, 7, 4, () => 'ink.0', (d) => sh * (1 - d * d));
  // a small cone of fallen soil on the floor (the tell-tale)
  const pile = f === 6 ? ['..aab...', '.aabbd..', 'abbbddd.', '.ddddd..'] : ['.ab.', 'abbd'];
  const px = f === 6 ? 4 : 6, py = f === 6 ? fy - 1 : fy + 1;
  stamp(c, px, py, pile, { a: 'earth.3', b: 'earth.2', d: 'earth.1' });
  if (f === 6) stamp(c, 11, fy + 2, ['ab', 'bd'], { a: 'stone.3', b: 'stone.2', d: 'stone.0' });
  // warn: grit trickling down from above
  if (f === 1 || f === 2) for (let y = 2 + f; y < fy; y += 3) { c.set(7 + ((y >> 2) % 2), y, 'earth.2'); c.set(9, y + 1 + f, 'earth.3'); }
  // fall: clods dropping, then the impact puff
  if (f === 3) { stamp(c, 5, 4, ['.ab', 'abd', '.d.'], { a: 'earth.3', b: 'earth.2', d: 'earth.1' }); stamp(c, 10, 8, ['ab', 'bd'], { a: 'earth.3', b: 'earth.2', d: 'earth.1' }); }
  if (f === 4) { stamp(c, 5, 14, ['.ab', 'abd', '.d.'], { a: 'earth.3', b: 'earth.2', d: 'earth.1' }); stamp(c, 10, 18, ['ab', 'bd'], { a: 'stone.3', b: 'stone.2', d: 'stone.0' }); }
  if (f === 5) {
    softBlob(c, 8, fy - 1, 8, 5, () => 'earth.3', (d) => 150 * (1 - d));
    stamp(c, 3, fy - 4, ['a.....a', '..a.a..'], { a: 'earth.2' });
  }
}

// ---------------------------------------------------------------------------------------------- drip slick

/** 32x32 wet sheen on the floor; a drip ring expands at the drip point. */
function dripSlick(c: PixelCanvas, f: number): void {
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const n = valueNoise(x, y, { seed: 3, scale: 8 });
    const d = Math.hypot((x + 0.5 - 16) / 14, (y + 0.5 - 17) / 12) + (n - 0.5) * 0.5;
    if (d >= 1) continue;
    // calm film: mostly a dark wet tint, with sky-pale glare streaks lying left-up to right-down
    const streak = ((x - y * 0.6 + 64) % 11) < 1 && d < 0.55 && valueNoise(x, y, { seed: 4, scale: 4 }) > 0.55;
    c.set(x, y, streak ? 'mist.2' : d < 0.4 ? 'slate.1' : 'slate.2');
    c.setAlpha(x, y, streak ? 150 : Math.round(110 * (1 - d * d)));
  }
  // drip ring
  const r = [1.5, 3, 4.5][f];
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2, x = Math.round(19 + Math.cos(a) * r * 1.4), y = Math.round(14 + Math.sin(a) * r * 0.8);
    c.set(x, y, 'mist.3'); c.setAlpha(x, y, 210 - f * 50);
  }
  c.set(19, 14, 'mist.4'); c.setAlpha(19, 14, f === 0 ? 255 : 120);
}

// ---------------------------------------------------------------------------------------------- mist bank

/** 48x48 soft fog blob (overhead). 4 frames of slow churn: the lobes shift with a looping noise offset. */
function mistBank(c: PixelCanvas, f: number): void {
  const ph = (f / 4) * Math.PI * 2;
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
    const ox = Math.cos(ph) * 3, oy = Math.sin(ph) * 2;
    const n = valueNoise(x + ox, y + oy, { seed: 17, scale: 12 }) * 0.65 + valueNoise(x - ox * 2, y + oy, { seed: 18, scale: 6 }) * 0.35;
    const d = Math.hypot((x + 0.5 - 24) / 23, (y + 0.5 - 25) / 19) + (0.5 - n) * 0.55;
    if (d >= 1) continue;
    const a = Math.round(Math.min(1, (1 - d) * 1.6) * (110 + n * 60));
    if (a < 8) continue;
    c.set(x, y, n > 0.62 ? 'mist.4' : n > 0.45 ? 'mist.3' : 'mist.2');
    c.setAlpha(x, y, a);
  }
}

// ---------------------------------------------------------------------------------------------- steam vent

/**
 * 16x32: a hot fissure on the floor (bottom tile) and the steam above it.
 * Frames 0-1 idle (dull glow, thin wisp), 2-3 warn (bright, puffs, hiss), 4-6 burst (column).
 */
function steamVent(c: PixelCanvas, f: number): void {
  const by = 25;
  // fissure: dark rim of broken basalt around a glowing slot
  stamp(c, 2, by - 2, ['..aaab.aab...', '.abkkkkkkkba.', 'akkkkkkkkkkkb', '.bddddddddddb', '..ddd.ddd.d..'], { a: 'stone.2', b: 'stone.1', k: 'ink.0', d: 'ink.1' });
  const glow: Ink[] = f <= 1 ? ['ember.0', 'ember.1'] : f <= 3 ? ['ember.1', 'ember.2'] : ['ember.2', 'ember.3'];
  for (let x = 4; x < 13; x++) c.set(x, by, hash3(x, f, 3) < 0.5 ? glow[1] : glow[0]);
  if (f >= 2) for (let x = 5; x < 12; x += 2) c.set(x, by - 1, glow[0]);
  // steam
  const col = f <= 1 ? { top: by - 6 - f * 2, w: 2.5, a: 70 } : f <= 3 ? { top: by - 10, w: 4, a: 110 } : { top: 0, w: 6.5 - (f - 4) * 0.5, a: 190 };
  for (let y = col.top; y < by; y++) for (let x = 0; x < 16; x++) {
    const t = (y - col.top) / Math.max(1, by - col.top); // 0 top .. 1 bottom
    const wob = Math.sin(y * 0.5 + f * 1.7) * 1.2;
    const half = col.w * (0.55 + (1 - t) * 0.6);
    const d = Math.abs(x + 0.5 - 8 - wob * (1 - t)) / half;
    if (d >= 1) continue;
    const n = valueNoise(x, y + f * 5, { seed: 9, scale: 4 });
    const a = Math.round(col.a * (1 - d * d) * (0.55 + n * 0.6) * Math.min(1, (1 - t) * 3 + 0.2) * (f >= 4 ? 1 : Math.min(1, t * 2 + 0.2)));
    if (a < 14) continue;
    c.set(x, y, n > 0.55 ? 'mist.4' : 'mist.2');
    c.setAlpha(x, y, a);
  }
}

// ---------------------------------------------------------------------------------------------- ember crack

/** 32x20 crack in basalt. Frames 0-3 idle pulse, 4-5 warn (bright + sparks), 6-7 burst (flare). */
function emberCrack(c: PixelCanvas, f: number): void {
  const by = 14;
  const path: number[] = [];
  for (let x = 2; x < 30; x++) path[x] = by + Math.round(Math.sin(x * 0.45) * 1.5 + (x > 16 ? -1 : 0));
  const pulse = f < 4 ? [0, 1, 2, 1][f] : f < 6 ? 3 : 4;
  for (let x = 2; x < 30; x++) {
    const y = path[x], wide = x > 6 && x < 26 ? 1 : 0;
    // broken rim
    c.set(x, y - 1 - wide, 'stone.2'); c.set(x, y + 1 + wide, 'ink.1');
    const core: Ink = pulse === 0 ? 'ember.0' : pulse === 1 ? 'ember.1' : pulse === 2 ? 'ember.2' : 'ember.3';
    c.set(x, y, core);
    if (wide) { c.set(x, y - 1, pulse >= 2 ? 'ember.1' : 'ember.0'); c.set(x, y + 1, 'ember.0'); }
  }
  // a side branch
  for (let k = 0; k < 4; k++) { c.set(9 + k, path[9] + 2 + k, pulse >= 2 ? 'ember.1' : 'ember.0'); c.set(10 + k, path[9] + 2 + k, 'ink.1'); }
  if (f >= 4) { // sparks / flare above the crack
    const sp = f === 4 ? [[8, 9], [15, 7], [22, 10]] : f === 5 ? [[10, 6], [17, 4], [24, 7], [13, 9]] : [[7, 3], [12, 1], [19, 2], [25, 5], [15, 6]];
    for (const [x, y] of sp) { c.set(x, y, 'ember.3'); c.set(x, y + 1, 'ember.1'); }
  }
  if (f >= 6) softBlob(c, 16, by - 2, 14, 6, (d) => (d < 0.4 ? 'ember.3' : 'ember.2'), (d) => 160 * (1 - d) * (f === 6 ? 1 : 0.6));
}

// ---------------------------------------------------------------------------------------------- dream pool

/** 32x32 milky indigo pool in a moonmilk rim, slow spirit shimmer drifting across (4 frames). */
function dreamPool(c: PixelCanvas, f: number): void {
  const rim = new Mask(32, 32).addEllipse(16, 17, 14.5, 11.5);
  const water = new Mask(32, 32).addEllipse(16, 17.5, 12.5, 9.5);
  rim.each((x, y) => c.set(x, y, y < 12 ? 'mist.4' : y > 24 ? 'mist.1' : 'mist.3'));
  water.each((x, y) => {
    const d = Math.hypot((x + 0.5 - 16) / 12.5, (y + 0.5 - 17.5) / 9.5);
    c.set(x, y, d > 0.85 ? 'indigo.3' : d > 0.55 ? 'indigo.2' : 'plum.1');
  });
  // inner bank shadow (north edge of the water: we look down past the lip)
  water.each((x, y) => { if (!water.has(x, y - 1) || !water.has(x, y - 2)) c.set(x, y, 'indigo.1'); });
  // shimmer: spirit flecks drifting along slow arcs
  const flecks: Array<[number, number]> = [[10, 15], [18, 20], [22, 14], [14, 22], [8, 19]];
  flecks.forEach(([x, y], i) => {
    const X = x + ((f + i) % 4) - 1, Y = y + (((f + i * 2) % 4) > 1 ? 1 : 0);
    if (!water.has(X, Y) || !water.has(X + 1, Y)) return;
    c.set(X, Y, (f + i) % 2 ? 'spirit.2' : 'spirit.1'); c.set(X + 1, Y, 'spirit.0');
  });
  if (f % 2 === 0) { c.set(16, 17, 'spirit.3'); }
}

export default [
  sheet({ id: 'obj.depths.loose_ceiling', w: 16, h: 32, frames: 7, meta: { layer: 'floor' }, anims: anims({ idle: [[0], 1], warn: [[1, 2], 8], fall: [[3, 4, 5, 6], 10, false] }), draw: looseCeiling }),
  sheet({ id: 'obj.depths.drip_slick', w: 32, h: 32, frames: 3, meta: { layer: 'floor' }, anims: anims({ idle: [[0, 1, 2, 2, 2, 2], 4] }), draw: dripSlick }),
  sheet({ id: 'obj.depths.mist_bank', w: 48, h: 48, frames: 4, meta: { layer: 'overhead' }, anims: anims({ idle: [[0, 1, 2, 3], 1.5] }), draw: mistBank }),
  sheet({ id: 'obj.depths.steam_vent', w: 16, h: 32, frames: 7, meta: { layer: 'floor' }, anims: anims({ idle: [[0, 1], 2], idle_lit: [[0, 1], 2], warn: [[2, 3], 10], burst: [[4, 5, 6, 5], 10] }), draw: steamVent }),
  sheet({ id: 'obj.depths.ember_crack', w: 32, h: 20, frames: 8, meta: { layer: 'floor' }, anims: anims({ idle: [[0, 1, 2, 3], 2], idle_lit: [[0, 1, 2, 3], 2], warn: [[4, 5], 10], burst: [[6, 7], 10] }), draw: emberCrack }),
  sheet({ id: 'obj.depths.dream_pool', w: 32, h: 32, frames: 4, meta: { layer: 'floor' }, anims: anims({ idle: [[0, 1, 2, 3], 1.5], idle_lit: [[0, 1, 2, 3], 1.5] }), draw: dreamPool }),
] satisfies SpriteSource[];
