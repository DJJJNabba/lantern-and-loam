/**
 * Utility / producer machines: grain mill (2x2), rice polisher, bee hive, incense roller, seed sorter, furnace,
 * charcoal kiln. 6-frame machine sheets: idle [0] · working [1-3] · done [4-5] (see _lib.ts). Owner: art-farmobjects.
 */
import { Mask, PixelCanvas, box3q, hash3, shadeBlob, shadeCylinder } from '@/art/kit';
import { band, beamH, ellipseFace, fireMouth, machine, postV, steam, type MState } from './_lib';

// ---------------------------------------------------------------------------------------------- grain mill (2x2)

/** Millstones under a little slate roof on four posts; a long sweep arm turns them. 32x40. */
function grainMill(c: PixelCanvas, s: MState, t: number): void {
  // stone platform
  box3q(c, 1, 27, 30, 6, 6, { ramp: 'stone', steps: [4, 3, 3, 2, 1] });
  for (let x = 4; x < 30; x += 6) c.vline(x, 33, 38, 'stone.1');
  c.hline(1, 30, 35, 'stone.1');
  // back posts
  postV(c, 4, 9, 28, 'wood', 2, 1);
  postV(c, 26, 9, 28, 'wood', 2, 1);
  // millstones (lower wide, upper narrower) + hopper
  shadeCylinder(c, 8, 24, 16, 6, { ramp: 'stone', from: 1, to: 4 });
  ellipseFace(c, 16, 24, 8, 2.2, ['stone.3', 'stone.4', 'stone.5']);
  shadeCylinder(c, 10, 19, 12, 5, { ramp: 'stone', from: 1, to: 4 });
  ellipseFace(c, 16, 19, 6, 1.8, ['stone.3', 'stone.4', 'stone.5']);
  c.hline(10, 21, 24, 'stone.1');
  // hopper: wooden funnel on a short neck
  c.polygon([[12, 11], [20, 11], [17.5, 17], [14.5, 17]], 'wood.2');
  c.hline(12, 19, 11, 'wood.4'); c.hline(13, 18, 12, 'straw.3');
  c.vline(12, 11, 13, 'wood.3'); c.vline(19, 11, 13, 'wood.1');
  c.rect(15, 17, 2, 2, 'wood.1');
  // flour spout + sack
  c.rect(23, 26, 3, 2, 'wood.2');
  if (s !== 'idle') {
    const full = s === 'done';
    const sack = Mask.ellipse(c.w, c.h, 26, full ? 29 : 30.5, full ? 3.6 : 3, full ? 4 : 2.6);
    shadeBlob(c, sack, { ramp: 'cloth', from: 1, to: 4, ambient: 0.35 });
    c.set(26, full ? 25 : 28, 'straw.2');
  }
  // sweep arm: a long pole through the upper stone
  const arm = s === 'working' ? t : 0;
  if (arm === 0) { beamH(c, 2, 16, 21, 2, 'wood', 4); c.vline(2, 18, 21, 'wood.3'); }
  if (arm === 1) { c.line(16, 21, 13, 31, 'wood.4'); c.line(17, 21, 14, 31, 'wood.2'); c.line(15, 21, 12, 31, 'wood.3'); }
  if (arm === 2) { beamH(c, 16, 29, 21, 2, 'wood', 3); c.vline(29, 18, 21, 'wood.2'); }
  // front posts + roof
  postV(c, 2, 9, 30, 'wood', 3, 1);
  postV(c, 28, 9, 30, 'wood', 2, 1);
  for (let y = 2; y <= 9; y++) {
    const inset = Math.max(0, 6 - y);
    for (let x = inset; x < 32 - inset; x++) {
      const row = (y - 2) % 3 === 2;
      c.set(x, y, row ? 'slate.1' : x < 12 ? 'slate.4' : x < 22 ? 'slate.3' : 'slate.2');
    }
  }
  c.hline(6, 25, 2, 'slate.4'); c.hline(8, 23, 1, 'slate.2');
  c.hline(0, 31, 9, 'slate.0');
  c.set(0, 7, 'slate.3'); c.set(31, 7, 'slate.2'); c.set(0, 6, 'slate.2'); c.set(31, 6, 'slate.1');
}

// ---------------------------------------------------------------------------------------------- rice polisher

/** Foot-worked pestle: a see-saw beam on a post drops a wooden head into a stone mortar. 16x24. */
function ricePolisher(c: PixelCanvas, s: MState, t: number): void {
  // mortar (left)
  box3q(c, 1, 16, 8, 2, 5, { ramp: 'stone', steps: [4, 3, 3, 2, 1] });
  ellipseFace(c, 5, 16.5, 2.6, 1, ['stone.0', 'stone.1', 'stone.1']);
  if (s === 'done') { c.hline(3, 6, 16, 'paper.4'); c.hline(4, 5, 15, 'snow.3'); c.set(6, 15, 'paper.3'); }
  // pivot post (right)
  postV(c, 11, 11, 21, 'wood', 2, 1);
  box3q(c, 9, 20, 6, 1, 1, { ramp: 'stone', steps: [3, 3, 2, 1, 1] });
  // beam: left end height varies (up = 4, down = 10)
  const left = s === 'working' ? [4, 10, 7][t] : 6;
  const right = 12 + Math.round((12 - left) * 0.25);
  c.line(3, left, 15, right - 3, 'wood.4'); c.line(3, left + 1, 15, right - 2, 'wood.2');
  // pestle head hanging under the left end
  const hy = left + 2;
  box3q(c, 3, hy, 4, 1, Math.max(2, 14 - hy), { ramp: 'wood', steps: [4, 4, 3, 2, 1] });
  // foot pedal end
  c.rect(14, right - 3, 2, 2, 'wood.3');
  if (s === 'working' && t === 1) { c.set(2, 15, 'paper.4'); c.set(8, 14, 'paper.4'); }
}

// ---------------------------------------------------------------------------------------------- bee hive

/** Upright hollow cedar-log hive with a slate cap and a landing board. 16x24. */
function beeHive(c: PixelCanvas, s: MState, _t: number): void {
  shadeCylinder(c, 3, 8, 10, 14, { ramp: 'wood', from: 1, to: 4 });
  for (let y = 9; y < 22; y++) if (hash3(3, y, 2) > 0.45) c.set(10 + (y % 2), y, 'wood.1');
  for (let y = 10; y < 21; y += 3) c.set(5, y, 'wood.4');
  band(c, 3, 12, 11, 'straw'); band(c, 3, 12, 19, 'straw');
  // entrance + landing board
  c.rect(7, 15, 3, 2, 'ink.0'); c.set(7, 15, 'wood.0');
  c.hline(6, 10, 17, 'wood.4');
  if (s === 'done') {
    // honey seeping on the board; a chunk of comb beside it
    c.set(8, 18, 'straw.3'); c.set(8, 19, 'straw.2');
    c.rect(11, 20, 3, 2, 'straw.3'); c.set(11, 20, 'straw.4'); c.set(13, 21, 'straw.1'); c.set(12, 21, 'straw.2');
  }
  // slate cap with a stone weight
  for (let y = 4; y <= 8; y++) {
    const inset = Math.max(0, 7 - y) * 2;
    for (let x = 1 + inset; x <= 14 - inset; x++) c.set(x, y, y === 8 ? 'slate.1' : x < 7 ? 'slate.4' : x < 11 ? 'slate.3' : 'slate.2');
  }
  shadeBlob(c, Mask.ellipse(c.w, c.h, 8, 3.2, 2, 1.4), { ramp: 'stone', from: 1, to: 4 });
}

/** Bees orbiting the entrance (after outline: tiny dots with a dark body, no outline). */
function bees(c: PixelCanvas, s: MState, t: number): void {
  if (s === 'idle') return;
  const pts: Array<[number, number]> = s === 'working'
    ? ([[[3, 13], [13, 10], [10, 4]], [[5, 10], [14, 14], [12, 6]], [[2, 9], [12, 12], [14, 4]]] as Array<Array<[number, number]>>)[t]
    : [[3, 13], [13, 12]];
  for (const [x, y] of pts) { c.set(x, y, 'straw.3'); c.set(x + 1, y, 'ink.1'); }
}

// ---------------------------------------------------------------------------------------------- incense roller

/** Low lacquered board on short legs: a roller, resin paste, sticks; one stick smoulders. 16x18. */
function incenseRoller(c: PixelCanvas, s: MState, t: number): void {
  postV(c, 2, 13, 16, 'wood', 1, 0); postV(c, 12, 13, 16, 'wood', 1, 0);
  box3q(c, 1, 8, 14, 5, 2, { ramp: 'vermilion', steps: [2, 2, 1, 1, 0] });
  // paper work surface
  c.rect(2, 8, 12, 4, 'paper.3'); c.hline(2, 13, 8, 'paper.4'); c.hline(2, 13, 11, 'paper.2');
  // resin paste lump
  c.rect(3, 9, 2, 2, 'plum.2'); c.set(3, 9, 'plum.3');
  // sticks laid out
  const n = s === 'idle' ? 1 : 3;
  for (let k = 0; k < n; k++) c.hline(6, 12, 9 + k, k % 2 ? 'plum.1' : 'plum.2');
  // roller rides back and forth while working
  const rx = s === 'working' ? [5, 7, 9][t] : 9;
  c.rect(rx, 7, 3, 3, 'wood.3'); c.hline(rx, rx + 2, 7, 'wood.5'); c.hline(rx, rx + 2, 9, 'wood.1');
  c.set(rx - 1, 8, 'wood.2'); c.set(rx + 3, 8, 'wood.1');
  if (s === 'done') {
    // a tied bundle of finished sticks standing in a little cup
    box3q(c, 11, 4, 3, 1, 3, { ramp: 'clay', steps: [3, 3, 2, 1, 0] });
    c.vline(11, 0, 4, 'plum.2'); c.vline(12, 1, 4, 'plum.3'); c.vline(13, 0, 4, 'plum.1');
    c.hline(11, 13, 3, 'vermilion.3');
  }
}

// ---------------------------------------------------------------------------------------------- seed sorter

/** Cedar cabinet with a winnowing hopper, a hand crank wheel and little seed drawers. 16x22. */
function seedSorter(c: PixelCanvas, s: MState, t: number): void {
  box3q(c, 1, 10, 12, 2, 9, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
  // drawers: 2x2 with brass pulls
  for (const [x, y] of [[2, 13], [7, 13], [2, 17], [7, 17]] as const) {
    c.rect(x, y, 4, 3, 'wood.2'); c.hline(x, x + 3, y, 'wood.3'); c.set(x + 2, y + 1, 'straw.3');
  }
  if (s === 'done') {
    // bottom-left drawer pulled out, full of seeds
    box3q(c, 1, 17, 6, 1, 3, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
    c.hline(2, 5, 17, 'earth.4'); c.set(3, 17, 'straw.3'); c.set(5, 17, 'earth.5');
    c.set(3, 19, 'straw.3');
  }
  // hopper funnel on top
  c.polygon([[3, 3], [11, 3], [9, 9], [5, 9]], 'wood.3');
  c.hline(3, 10, 3, 'wood.5'); c.hline(4, 9, 4, 'earth.2');
  c.vline(9, 4, 8, 'wood.1');
  // crank wheel on the right side
  ellipseFace(c, 13, 13, 2.6, 2.6, ['wood.1', 'wood.2', 'wood.3']);
  const spoke = s === 'working' ? t : 0;
  if (spoke === 0) c.hline(11, 15, 13, 'wood.0');
  if (spoke === 1) c.line(11, 11, 15, 15, 'wood.0');
  if (spoke === 2) c.vline(13, 11, 15, 'wood.0');
  const hx = [15, 15, 13][spoke], hy = [13, 15, 11][spoke];
  c.set(hx, hy, 'wood.4'); c.set(hx, hy - 1, 'wood.5');
}

// ---------------------------------------------------------------------------------------------- furnace

/** Fieldstone beehive furnace with a clay chimney; ember-lit mouth. 16x28. */
function furnace(c: PixelCanvas, s: MState, t: number): void {
  const dome = new Mask(c.w, c.h).addEllipse(8, 18, 7, 9).subtract(Mask.rect(c.w, c.h, 0, 26, 16, 4));
  dome.addRect(1, 18, 14, 8);
  // stones: irregular courses
  dome.each((x, y) => {
    const row = Math.floor((y - 9) / 3), off = row % 2 ? 2 : 0;
    const joint = (y - 9) % 3 === 2 || (x + off) % 5 === 0;
    const u = (x - 8) / 7;
    const lit = u < -0.3 ? 4 : u < 0.35 ? 3 : 2;
    c.set(x, y, joint ? 'stone.1' : `stone.${y < 12 ? Math.min(5, lit + 1) : lit}`);
  });
  // chimney
  shadeCylinder(c, 9, 2, 4, 9, { ramp: 'clay', from: 0, to: 3 });
  c.hline(9, 12, 2, 'clay.3'); c.hline(9, 12, 3, 'clay.0');
  // mouth arch + ledge
  const level = s === 'working' ? 2 : s === 'done' ? 1 : 0;
  fireMouth(c, 5, 19, 6, 5, t, level);
  c.hline(5, 10, 18, 'stone.0'); c.set(4, 19, 'stone.0'); c.set(11, 19, 'stone.0');
  if (level === 2) { c.set(4, 20, 'ember.0'); c.set(11, 20, 'ember.0'); c.hline(5, 10, 17, 'ember.0'); }
  box3q(c, 3, 24, 10, 1, 2, { ramp: 'stone', steps: [4, 4, 2, 1, 1] });
  if (s === 'done') {
    // a freshly cast bar cooling on the ledge
    c.hline(5, 9, 24, 'straw.4'); c.hline(5, 9, 25, 'straw.2'); c.set(5, 24, 'snow.3');
  }
}

// ---------------------------------------------------------------------------------------------- charcoal kiln

/** Sod-covered earthen dome with a vent; glowing cracks while it smoulders. 16x20. */
function charcoalKiln(c: PixelCanvas, s: MState, t: number): void {
  const dome = new Mask(c.w, c.h).addEllipse(8, 14, 7, 7).subtract(Mask.rect(c.w, c.h, 0, 18, 16, 4));
  dome.addRect(1, 14, 14, 4);
  shadeBlob(c, dome, { ramp: 'earth', from: 1, to: 4, ambient: 0.25 });
  // sod patches
  for (const [x, y] of [[4, 9], [5, 9], [6, 8], [10, 10], [11, 10], [3, 13], [12, 14], [13, 14]] as const) c.set(x, y, hash3(x, y, 1) > 0.5 ? 'moss.3' : 'moss.2');
  c.set(5, 8, 'moss.4');
  // vent
  c.rect(7, 7, 3, 2, 'earth.0'); c.hline(7, 9, 6, 'earth.4');
  if (s === 'working') c.set(8, 8, t === 1 ? 'ember.2' : 'ember.1');
  // stoke-hole bricked with stones; cracks glow while working
  c.rect(6, 14, 4, 4, 'stone.2'); c.hline(6, 9, 14, 'stone.4'); c.vline(8, 15, 17, 'stone.1');
  if (s === 'working') {
    c.set(7, 15 + (t % 2), 'ember.2'); c.set(9, 16, t === 2 ? 'ember.3' : 'ember.1');
    c.set(3, 16, 'ember.0'); c.set(12, 12 + t % 2, 'ember.1');
  }
  if (s === 'done') {
    // heap of charcoal sticks at the foot
    for (const [x, y, k] of [[11, 17, 0], [12, 17, 1], [13, 17, 0], [12, 16, 1], [13, 16, 2], [14, 17, 1]] as const)
      c.set(x, y, k === 2 ? 'stone.3' : k ? 'stone.1' : 'stone.0');
  }
}

export default [
  machine({ id: 'obj.machine.mill', w: 32, h: 40, draw: grainMill, flag: [29, 26], fps: 3,
    fx: (c, s, t) => { if (s === 'working') { c.set(24 + t, 25 - t, 'paper.4'); c.set(27, 24 - t, 'paper.3'); } } }),
  machine({ id: 'obj.machine.rice_polisher', w: 16, h: 24, draw: ricePolisher, flag: [9, 14], fps: 4 }),
  machine({ id: 'obj.machine.bee_hive', w: 16, h: 24, draw: beeHive, flag: [13, 9], fps: 6, fx: bees }),
  machine({ id: 'obj.machine.incense_roller', w: 16, h: 18, draw: incenseRoller, flag: [2, 8], fps: 3,
    fx: (c, s, t) => { if (s !== 'idle') { c.set(13, s === 'done' ? -1 : 7, 'plum.4'); if (s === 'working') steam(c, 12, 6, t, 2, 'smoke'); } } }),
  machine({ id: 'obj.machine.seed_maker', w: 16, h: 22, draw: seedSorter, flag: [11, 10], fps: 4,
    fx: (c, s, t) => { if (s === 'working') { c.set(1 + t, 9 - t, 'straw.4'); c.set(2, 7 - t, 'straw.3'); } } }),
  machine({ id: 'obj.machine.furnace', w: 16, h: 28, draw: furnace, flag: [13, 23], fps: 6,
    fx: (c, s, t) => { if (s === 'working') steam(c, 10, 1, t, 3, 'smoke'); },
    meta: { light: { radius: 40, color: [1, 0.5, 0.2] } } }),
  machine({ id: 'obj.machine.charcoal_kiln', w: 16, h: 20, draw: charcoalKiln, flag: [3, 15], fps: 4,
    fx: (c, s, t) => { if (s === 'working') steam(c, 8, 6, t, 3, 'smoke'); },
    meta: { light: { radius: 20, color: [1, 0.45, 0.2] } } }),
];
