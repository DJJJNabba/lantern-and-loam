/**
 * Artisan machines: crocks, pots, casks, vats, presses, churn, loom, drying rack.
 * 6-frame machine sheets: idle [0] · working [1-3] · done [4-5] (see _lib.ts). Owner: art-farmobjects.
 */
import { Mask, PixelCanvas, box3q, fabric, hash3, shadeBlob, shadeCylinder } from '@/art/kit';
import { band, beamH, ellipseFace, fireMouth, machine, postV, potBody, staves, steam, type MState } from './_lib';

// ---------------------------------------------------------------------------------------------- pickling crock

/** Squat glazed crock, wooden lid, river-stone weight. 16x18. */
function picklingCrock(c: PixelCanvas, s: MState, t: number): void {
  const body = potBody(c, 8, 11.5, 6.5, 5.5, 'clay');
  // dark glaze over the shoulders, drip edge
  body.each((x, y) => {
    const drip = 9 + (hash3(x, 0, 4) > 0.5 ? 1 : 0);
    if (y <= drip) c.set(x, y, x < 6 ? 'earth.3' : x < 11 ? 'earth.2' : 'earth.1');
  });
  c.set(4, 8, 'earth.4'); c.set(5, 8, 'earth.4');
  // rim
  ellipseFace(c, 8, 6.5, 4.6, 1.5, ['earth.1', 'earth.2', 'earth.3']);
  const lidX = s === 'done' ? -3 : 0;
  const lidY = s === 'working' && t === 1 ? -1 : 0;
  if (s === 'done') {
    // brine and pickles in the open mouth
    const mouth = Mask.ellipse(c.w, c.h, 8, 6.5, 3.6, 1);
    mouth.each((x, y) => c.set(x, y, hash3(x, y, 2) > 0.5 ? 'tea.3' : 'tea.2'));
    c.set(9, 6, 'vermilion.3'); c.set(10, 6, 'vermilion.2');
  }
  // lid + weight stone
  ellipseFace(c, 8 + lidX, 5.5 + lidY, 4.6, 1.6, ['wood.2', 'wood.3', 'wood.4']);
  c.hline(4 + lidX, 12 + lidX, 7 + lidY, 'wood.1');
  shadeBlob(c, Mask.ellipse(c.w, c.h, 8 + lidX, 3.8 + lidY, 2.6, 1.8), { ramp: 'stone', from: 1, to: 4 });
}

// ---------------------------------------------------------------------------------------------- preserves pot

/** Copper pot of jam on a clay brazier. 16x20. */
function preservesPot(c: PixelCanvas, s: MState, t: number): void {
  // brazier
  box3q(c, 3, 14, 10, 1, 4, { ramp: 'stone', steps: [3, 3, 2, 1, 0] });
  c.set(3, 18, 'stone.1'); c.set(12, 18, 'stone.0');
  fireMouth(c, 6, 15, 4, 2, t, s === 'working' ? 2 : 0);
  // round-bellied copper pot
  const pot = Mask.ellipse(c.w, c.h, 8, 10.5, 6, 4);
  shadeBlob(c, pot, { ramp: 'copper', from: 0, to: 3, ambient: 0.25 });
  c.set(4, 9, 'copper.3'); c.set(5, 9, 'copper.3');
  // rim + contents
  ellipseFace(c, 8, 8, 6, 1.8, ['copper.1', 'copper.2', 'copper.3']);
  const jam = Mask.ellipse(c.w, c.h, 8, 8, 4.6, 1.1);
  jam.each((x, y) => c.set(x, y, x < 7 ? 'vermilion.2' : 'vermilion.1'));
  if (s === 'working') {
    const bx = [5, 9, 7][t];
    c.set(bx, 8, 'vermilion.4'); c.set(bx + 3 - t, 8, 'vermilion.3');
  }
  // handles
  c.set(1, 9, 'copper.1'); c.set(14, 9, 'copper.0');
  if (s === 'done') {
    // wooden ladle resting in the pot, a glossy drop
    c.line(9, 8, 13, 3, 'wood.3'); c.line(10, 8, 14, 3, 'wood.1');
    c.set(6, 8, 'vermilion.4');
  }
}

// ---------------------------------------------------------------------------------------------- fermenting cask

/** Upright cedar cask with bamboo hoops, a spigot and a bubbling airlock tube. 16x22. */
function fermentingCask(c: PixelCanvas, s: MState, t: number): void {
  const m = new Mask(c.w, c.h);
  for (let y = 7; y <= 20; y++) {
    const bulge = Math.round(Math.sin(((y - 7) / 13) * Math.PI) * 1);
    m.addRect(2 - bulge, y, 12 + bulge * 2, 1);
  }
  staves(c, 1, 7, 14, 14, 'wood', 1, 4, m);
  for (const y of [9, 14, 19]) band(c, 1, 14, y, 'bamboo', m);
  ellipseFace(c, 8, 7, 6, 1.6, ['wood.2', 'wood.3', 'wood.4']);
  c.hline(4, 11, 7, 'wood.2'); // lid seam
  // spigot
  c.rect(7, 15, 2, 2, 'wood.4'); c.set(8, 16, 'wood.1'); c.set(7, 17, 'wood.2');
  // airlock: bamboo tube on the lid
  c.vline(10, 3, 6, 'bamboo.3'); c.vline(11, 3, 6, 'bamboo.1'); c.hline(10, 11, 3, 'bamboo.4');
  if (s === 'done') {
    // cup under the spigot catching a drip
    box3q(c, 6, 18, 4, 1, 2, { ramp: 'clay', steps: [3, 3, 2, 1, 0] });
    c.set(7, 18, 'autumn.1'); c.set(8, 18, 'autumn.2');
  }
}

// ---------------------------------------------------------------------------------------------- vinegar jar

/** Tall narrow-necked jar, cloth cap tied with rope. 16x22. */
function vinegarJar(c: PixelCanvas, s: MState, t: number): void {
  potBody(c, 8, 13.5, 5.6, 6.8, 'clay');
  // neck
  shadeCylinder(c, 5, 5, 6, 3, { ramp: 'clay', from: 0, to: 3 });
  // a painted band
  c.hline(4, 12, 11, 'clay.0'); c.hline(4, 12, 12, 'earth.1');
  c.set(4, 12, 'clay.1');
  if (s === 'done') {
    // cap pulled back; dark vinegar in the mouth; dipper hanging on the side
    ellipseFace(c, 8, 5, 3, 1, ['earth.0', 'earth.1', 'earth.1']);
    c.set(7, 5, 'autumn.2');
    shadeBlob(c, Mask.ellipse(c.w, c.h, 12, 6, 2, 1.6), { ramp: 'cloth', from: 1, to: 4 });
    c.line(4, 4, 2, 9, 'bamboo.3'); c.set(2, 10, 'bamboo.1'); c.set(3, 10, 'bamboo.2');
    return;
  }
  // cloth cap that puffs while fermenting
  const puff = s === 'working' ? [0, 1, 0][t] : 0;
  const cap = Mask.ellipse(c.w, c.h, 8, 4.5 - puff * 0.5, 4, 2.2 + puff * 0.6);
  shadeBlob(c, cap, { ramp: 'cloth', from: 1, to: 4, ambient: 0.3 });
  c.hline(4, 12, 6, 'straw.2'); c.set(4, 6, 'straw.3'); c.set(12, 7, 'straw.1'); c.set(12, 8, 'straw.2');
}

// ---------------------------------------------------------------------------------------------- miso vat

/** Wide cedar vat weighed down with river stones; the stones settle while it works. 16x18. */
function misoVat(c: PixelCanvas, s: MState, t: number): void {
  staves(c, 1, 8, 14, 9, 'wood', 1, 4);
  for (const y of [10, 15]) band(c, 1, 14, y, 'straw');
  if (s === 'working') { c.set(4, 13, 'earth.1'); c.set(4, 14, 'earth.1'); if (t > 0) c.set(5, 14, 'earth.1'); }
  ellipseFace(c, 8, 8, 7, 2, ['wood.2', 'wood.3', 'wood.4']);
  if (s === 'done') {
    // lid slid back; tan miso showing
    const miso = Mask.ellipse(c.w, c.h, 8, 8.4, 5.4, 1.2);
    miso.each((x, y) => c.set(x, y, hash3(x, y, 3) > 0.6 ? 'straw.3' : 'earth.4'));
    ellipseFace(c, 11, 6.5, 4.4, 1.4, ['wood.2', 'wood.3', 'wood.4']);
    shadeBlob(c, Mask.ellipse(c.w, c.h, 11, 4.6, 2.4, 1.6), { ramp: 'stone', from: 1, to: 4 });
    return;
  }
  // inner lid + stones (settle by a pixel on the working beat)
  ellipseFace(c, 8, 7.5, 5.2, 1.4, ['wood.1', 'wood.2', 'wood.3']);
  const d = s === 'working' && t === 2 ? 1 : 0;
  shadeBlob(c, Mask.ellipse(c.w, c.h, 6, 5.6 + d, 2.8, 2), { ramp: 'stone', from: 1, to: 4 });
  shadeBlob(c, Mask.ellipse(c.w, c.h, 10.5, 6 + d, 2.2, 1.6), { ramp: 'slate', from: 0, to: 4 });
  shadeBlob(c, Mask.ellipse(c.w, c.h, 8.5, 3.8 + d, 1.8, 1.4), { ramp: 'stone', from: 2, to: 5 });
}

// ---------------------------------------------------------------------------------------------- cheese press

/** Timber frame, screw and press-board over a bamboo cheese hoop; whey drips into the tray. 16x24. */
function cheesePress(c: PixelCanvas, s: MState, t: number): void {
  // base tray
  box3q(c, 1, 18, 14, 2, 3, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
  c.hline(3, 12, 19, 'mist.1');
  // posts + crossbeam
  postV(c, 2, 4, 18, 'wood', 3, 1);
  postV(c, 12, 4, 18, 'wood', 2, 1);
  beamH(c, 1, 14, 3, 3, 'wood', 4);
  // cheese hoop (bamboo ring with cloth)
  const yb = s === 'working' ? [10, 11, 12][t] : s === 'done' ? 7 : 10;
  if (s === 'done') {
    shadeCylinder(c, 4, 13, 8, 5, { ramp: 'straw', from: 2, to: 4, ambient: 0.4 });
    ellipseFace(c, 8, 13, 4, 1.4, ['paper.3', 'paper.4', 'paper.4']);
  } else {
    shadeCylinder(c, 4, 13, 8, 5, { ramp: 'bamboo', from: 1, to: 3 });
    ellipseFace(c, 8, 13, 4, 1.4, ['cloth.3', 'cloth.4', 'cloth.4']);
    c.hline(4, 11, 15, 'bamboo.0');
  }
  // screw from the beam down to the board
  for (let y = 6; y < yb; y++) c.set(7 + (y & 1), y, (y & 1) ? 'iron.1' : 'iron.3');
  c.vline(8, 0, 2, 'wood.3'); c.hline(5, 11, 1, 'wood.4'); c.set(11, 1, 'wood.2');
  // press board
  box3q(c, 4, yb, 8, 1, 2, { ramp: 'wood', steps: [5, 4, 3, 2, 1] });
  if (s === 'working') c.set(6 + t, 18, 'mist.3');
}

// ---------------------------------------------------------------------------------------------- butter churn

/** Tall staved churn with a plunging dasher. 16x24. */
function churn(c: PixelCanvas, s: MState, t: number): void {
  const m = new Mask(c.w, c.h);
  for (let y = 10; y <= 22; y++) { const w = 9 + Math.floor((y - 10) / 5) * 2; m.addRect(8 - Math.floor(w / 2), y, w, 1); }
  staves(c, 2, 10, 12, 13, 'wood', 1, 4, m);
  for (const y of [12, 17, 21]) band(c, 2, 13, y, 'bamboo', m);
  ellipseFace(c, 8, 10, 4.6, 1.4, ['wood.2', 'wood.3', 'wood.5']);
  const dy = s === 'working' ? [0, -2, -1][t] : 0;
  // dasher rod + cross handle
  c.vline(8, 3 + dy, 9, 'wood.4'); c.vline(9, 4 + dy, 9, 'wood.2');
  c.hline(6, 11, 3 + dy, 'wood.3'); c.set(6, 3 + dy, 'wood.4'); c.set(11, 3 + dy, 'wood.1');
  if (s === 'working' && t === 1) { c.set(5, 9, 'paper.4'); c.set(11, 8, 'paper.3'); }
  if (s === 'done') {
    // a pat of butter on a leaf at the foot
    box3q(c, 5, 7, 4, 1, 2, { ramp: 'straw', steps: [4, 4, 3, 3, 2] });
  }
}

// ---------------------------------------------------------------------------------------------- oil press

/** Stone basin with a long lever beam; golden oil runs from the spout into a jar. 16x22. */
function oilPress(c: PixelCanvas, s: MState, t: number): void {
  // pivot post at the left
  postV(c, 1, 5, 18, 'wood', 3, 1);
  // stone basin
  box3q(c, 3, 12, 11, 2, 6, { ramp: 'stone', steps: [4, 3, 3, 2, 1] });
  c.hline(4, 12, 12, 'stone.1');
  // spout
  c.rect(12, 15, 3, 1, 'stone.3'); c.set(14, 16, 'stone.2');
  // jar under the spout
  potBody(c, 13, 19, 2.2, 2, 'clay');
  // lever beam from the pivot (x=2,y=6) to the right; tip y depends on stroke
  const tip = s === 'working' ? [6, 9, 8][t] : 5;
  c.line(2, 6, 15, tip, 'wood.4'); c.line(2, 7, 15, tip + 1, 'wood.2');
  // press block under the beam
  const by = s === 'working' ? [9, 10, 10][t] : 8;
  box3q(c, 6, by, 5, 1, 3, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
  if (s === 'working') { c.set(14, 16 + (t % 2), 'straw.3'); }
  if (s === 'done') { c.set(12, 17, 'straw.4'); c.set(13, 17, 'straw.3'); c.set(14, 17, 'straw.2'); }
}

// ---------------------------------------------------------------------------------------------- loom

/** Two-tile frame loom: warp threads, indigo cloth, a flying shuttle and a beater bar. 32x26. */
function loom(c: PixelCanvas, s: MState, t: number): void {
  // side frames
  postV(c, 2, 2, 23, 'wood', 3, 1);
  postV(c, 28, 2, 23, 'wood', 2, 1);
  beamH(c, 1, 30, 2, 2, 'wood', 4);
  // warp threads
  for (let x = 5; x <= 26; x += 2) c.vline(x, 4, 13, x < 14 ? 'cloth.4' : 'cloth.3');
  // woven cloth
  const clothTop = s === 'done' ? 9 : 12;
  fabric(c, { ramp: 'indigo', steps: [2, 3], x: 4, y: clothTop, w: 24, h: 17 - clothTop });
  // breast beam with cloth roll
  shadeCylinder(c, 3, 17, 26, 3, { ramp: 'indigo', from: 1, to: 4, light: [-0.2, -0.95, 0.3] });
  if (s === 'done') { shadeCylinder(c, 3, 16, 26, 5, { ramp: 'indigo', from: 1, to: 4, light: [-0.2, -0.95, 0.3] }); c.hline(3, 28, 18, 'indigo.1'); }
  beamH(c, 1, 30, 20, 2, 'wood', 3);
  // bench feet
  postV(c, 5, 22, 24, 'wood', 2, 0); postV(c, 25, 22, 24, 'wood', 2, 0);
  // beater bar
  const by = s === 'working' ? [10, 11, 10][t] : 10;
  if (s !== 'done') beamH(c, 3, 28, by, 2, 'wood', 5);
  // shuttle with a straw-coloured bobbin
  const sx = s === 'working' ? [6, 13, 21][t] : 22;
  if (s !== 'done') {
    c.hline(sx, sx + 4, by - 1, 'wood.4'); c.set(sx, by - 1, 'wood.2'); c.set(sx + 4, by - 1, 'wood.2');
    c.set(sx + 2, by - 1, 'straw.3');
  }
}

// ---------------------------------------------------------------------------------------------- drying rack

/** Bamboo A-frame with two poles of hanging fruit/mushrooms that swing in the breeze and shrivel. 16x24. */
function dryingRack(c: PixelCanvas, s: MState, t: number): void {
  c.line(2, 22, 5, 2, 'wood.3'); c.line(3, 22, 6, 2, 'wood.1');
  c.line(13, 22, 10, 2, 'wood.2'); c.line(12, 22, 9, 2, 'wood.1');
  for (const y of [4, 12]) { c.hline(1, 14, y, 'bamboo.3'); c.hline(1, 14, y + 1, 'bamboo.1'); for (let x = 3; x < 14; x += 5) c.set(x, y, 'bamboo.1'); }
  if (s === 'idle') return;
  const sw = s === 'working' ? [0, 1, 0][t] - (t === 2 ? 1 : 0) : 0;
  for (const [row, y0] of [[0, 6], [1, 14]] as const)
    for (let k = 0; k < 4; k++) {
      const x = 3 + k * 3 + (row ? 1 : 0);
      const len = 2 + ((k + row) % 2);
      c.vline(x, y0, y0 + len - 1, 'straw.1');
      const fx = x + (k % 2 === 0 ? sw : -sw), fy = y0 + len;
      if (s === 'working') {
        // plump persimmon / mushroom slices
        const persimmon = (k + row) % 2 === 0;
        c.rect(fx - 1, fy, 2, 2, persimmon ? 'autumn.4' : 'paper.3');
        c.set(fx - 1, fy, persimmon ? 'autumn.5' : 'paper.4');
        if (persimmon) c.set(fx, fy + 1, 'autumn.3');
      } else {
        // shrivelled, darker
        c.set(fx - 1, fy, (k + row) % 2 === 0 ? 'autumn.2' : 'wood.3');
        c.set(fx, fy, (k + row) % 2 === 0 ? 'autumn.1' : 'wood.2');
        c.set(fx - 1, fy + 1, 'autumn.1');
      }
    }
}

export default [
  machine({ id: 'obj.machine.pickling_crock', w: 16, h: 18, draw: picklingCrock, flag: [13, 9], fps: 3,
    fx: (c, s, t) => { if (s === 'working') { c.set(5 + t * 2, 5 - t, 'mist.4'); } } }),
  machine({ id: 'obj.machine.preserves_pot', w: 16, h: 20, draw: preservesPot, flag: [2, 10], fps: 6,
    fx: (c, s, t) => { if (s === 'working') steam(c, 7, 6, t); } }),
  machine({ id: 'obj.machine.fermenting_cask', w: 16, h: 22, draw: fermentingCask, flag: [3, 8], fps: 3,
    fx: (c, s, t) => {
      if (s === 'working') { const y = [2, 0, -1][t]; if (y >= 0) { c.set(10, y, 'mist.4'); c.set(11, y, 'mist.3'); } else c.set(12, 0, 'mist.2'); }
      if (s === 'done' && t === 1) c.set(8, 17, 'autumn.3');
    } }),
  machine({ id: 'obj.machine.vinegar_jar', w: 16, h: 22, draw: vinegarJar, flag: [13, 10], fps: 2 }),
  machine({ id: 'obj.machine.miso_vat', w: 16, h: 18, draw: misoVat, flag: [3, 8], fps: 2 }),
  machine({ id: 'obj.machine.cheese_press', w: 16, h: 24, draw: cheesePress, flag: [13, 18], fps: 3 }),
  machine({ id: 'obj.machine.churn', w: 16, h: 24, draw: churn, flag: [13, 20], fps: 6 }),
  machine({ id: 'obj.machine.oil_press', w: 16, h: 22, draw: oilPress, flag: [9, 12], fps: 3 }),
  machine({ id: 'obj.machine.loom', w: 32, h: 26, draw: loom, flag: [27, 9], fps: 5 }),
  machine({ id: 'obj.machine.drying_rack', w: 16, h: 24, draw: dryingRack, flag: [13, 12], fps: 2 }),
];


