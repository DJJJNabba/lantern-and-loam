/**
 * Working farm-yard props: shipping crate, well, sign, scarecrow, hay bale, troughs, compost bin, tool rack,
 * wood pile, cart, barrel, crate stack. Bottom-centre anchor; footprints in src/content/objects/yard_props.ts.
 * Owner: art-farmobjects.
 */
import { Mask, PixelCanvas, box3q, glint, hash3, outline, shadeBlob, shadeCylinder, sheet, sprite } from '@/art/kit';
import { band, beamH, ellipseFace, machine, postV, staves, type MState } from './_lib';

// ---------------------------------------------------------------------------------------------- shipping crate (2x1)

/** Cedar shipping chest with brass corners and a painted chime mark. Frames 0 closed · 1 ajar · 2 open. 32x24. */
function shippingCrate(c: PixelCanvas, f: number): void {
  // body
  box3q(c, 2, 11, 28, 3, 10, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
  for (let x = 6; x < 29; x += 5) c.vline(x, 14, 20, 'wood.1');
  c.hline(2, 29, 17, 'wood.1');
  // brass corner fittings + latch
  for (const x of [2, 28]) { c.rect(x, 14, 2, 2, 'straw.3'); c.rect(x, 19, 2, 2, 'straw.2'); }
  // painted mark: a ring of three chimes
  for (const [x, y] of [[14, 15], [17, 15], [15, 17], [16, 17]] as const) c.set(x, y, 'vermilion.2');
  c.set(15, 14, 'vermilion.3'); c.set(16, 14, 'vermilion.3');
  // feet
  c.rect(3, 21, 3, 2, 'wood.1'); c.rect(26, 21, 3, 2, 'wood.0');
  if (f === 0) {
    box3q(c, 1, 8, 30, 4, 3, { ramp: 'wood', steps: [5, 4, 3, 2, 1] });
    for (let x = 5; x < 30; x += 6) c.set(x, 9, 'wood.3');
    c.rect(15, 10, 2, 3, 'straw.3'); c.set(15, 10, 'straw.4');
  } else if (f === 1) {
    // lid lifted a little: dark gap and the lid's front edge tilted up
    c.hline(2, 29, 11, 'ink.1');
    box3q(c, 1, 5, 30, 3, 4, { ramp: 'wood', steps: [5, 4, 3, 2, 1] });
    c.rect(15, 8, 2, 2, 'straw.3');
  } else {
    // lid fully open, leaning back: we see its underside; interior shadowed
    c.rect(3, 11, 26, 3, 'wood.0'); c.hline(3, 28, 11, 'ink.1');
    box3q(c, 1, 1, 30, 0, 9, { ramp: 'wood', steps: [3, 3, 2, 1, 1] });
    for (let x = 6; x < 29; x += 5) c.vline(x, 1, 8, 'wood.0');
    c.hline(1, 30, 1, 'wood.4');
    c.set(4, 11, 'straw.2'); c.set(27, 11, 'straw.2');
  }
}

// ---------------------------------------------------------------------------------------------- well (2x2 decor)

function well(c: PixelCanvas): void {
  // stone ring: a short cylinder of coursed stones, dark water opening
  const ring = Mask.rect(c.w, c.h, 4, 25, 24, 11);
  ring.addEllipse(16, 36, 12, 3);
  ring.each((x, y) => {
    const row = Math.floor((y - 25) / 3), off = row % 2 ? 3 : 0;
    const joint = (y - 25) % 3 === 2 || (x + off) % 6 === 0;
    const u = (x - 16) / 12;
    c.set(x, y, joint ? 'stone.1' : u < -0.4 ? 'stone.4' : u < 0.45 ? 'stone.3' : 'stone.2');
  });
  ellipseFace(c, 16, 25, 12, 3.6, ['stone.3', 'stone.4', 'stone.5']);
  const hole = Mask.ellipse(c.w, c.h, 16, 25, 9, 2.4);
  hole.each((x, y) => c.set(x, y, y < 25 ? 'deep.0' : 'deep.1'));
  c.hline(12, 15, 26, 'water.1');
  // timber posts and little slate roof
  postV(c, 5, 8, 26, 'wood', 3, 1);
  postV(c, 25, 8, 26, 'wood', 2, 1);
  beamH(c, 5, 26, 11, 2, 'wood', 3);
  // windlass + rope + bucket
  shadeCylinder(c, 9, 13, 14, 3, { ramp: 'wood', from: 1, to: 4, light: [-0.2, -0.95, 0.3] });
  c.hline(13, 18, 14, 'straw.2');
  c.vline(16, 16, 20, 'straw.2');
  box3q(c, 13, 19, 6, 1, 4, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
  band(c, 13, 18, 21, 'iron');
  c.set(27, 14, 'wood.2'); c.set(28, 15, 'wood.1'); // crank handle
  for (let y = 1; y <= 8; y++) {
    const inset = Math.max(0, 5 - y) * 2;
    for (let x = 1 + inset; x <= 30 - inset; x++) {
      const row = (y - 1) % 3 === 2;
      c.set(x, y, y === 8 ? 'slate.0' : row ? 'slate.1' : x < 12 ? 'slate.4' : x < 22 ? 'slate.3' : 'slate.2');
    }
  }
  c.hline(9, 22, 1, 'slate.4');
  c.set(0, 7, 'slate.2'); c.set(31, 7, 'slate.1');
  // moss on the ring
  for (const [x, y] of [[5, 27], [6, 26], [7, 27], [24, 34], [25, 33]] as const) c.set(x, y, 'moss.3');
}

// ---------------------------------------------------------------------------------------------- sign

function sign(c: PixelCanvas): void {
  postV(c, 7, 10, 18, 'wood', 3, 1);
  box3q(c, 1, 2, 14, 1, 8, { ramp: 'wood', steps: [5, 4, 4, 3, 1] });
  c.hline(2, 13, 3, 'wood.3');
  // painted lines of brushed characters (abstract)
  for (const [x, y, w] of [[3, 5, 4], [8, 5, 4], [3, 7, 6], [10, 7, 2]] as const) c.hline(x, x + w - 1, y, 'wood.1');
  c.set(12, 4, 'vermilion.2');
  c.set(6, 19, 'earth.2'); c.set(9, 19, 'earth.1');
}

// ---------------------------------------------------------------------------------------------- scarecrow post

function scarecrow(c: PixelCanvas): void {
  postV(c, 7, 12, 30, 'wood', 3, 1);
  // arms crossbar with straw tufts at the ends
  beamH(c, 1, 14, 12, 2, 'wood', 3);
  c.set(0, 13, 'straw.3'); c.set(0, 14, 'straw.2'); c.set(15, 13, 'straw.2'); c.set(15, 14, 'straw.1');
  // layered straw rain-cape
  for (let y = 13; y <= 24; y++) {
    const half = 3 + Math.floor((y - 13) / 2);
    for (let x = 8 - half; x < 8 + half; x++) {
      const layer = (y - 13) % 4 === 3;
      const u = (x - 8 + half) / (half * 2);
      c.set(x, y, layer ? 'straw.0' : u < 0.35 ? 'straw.2' : u < 0.75 ? 'straw.1' : 'straw.0');
      if (y === 24 && (x & 1)) c.set(x, y, 'earth.2');
    }
  }
  // cloth face
  shadeBlob(c, Mask.ellipse(c.w, c.h, 8, 9.5, 3, 3), { ramp: 'cloth', from: 2, to: 4 });
  c.set(7, 9, 'ink.1'); c.set(9, 9, 'ink.1'); c.hline(7, 9, 11, 'cloth.1');
  // wide conical bamboo hat
  for (let y = 2; y <= 7; y++) {
    const half = 1 + (y - 2) * 1.3;
    for (let x = Math.round(8 - half); x < Math.round(8 + half); x++) c.set(x, y, y === 7 ? 'straw.0' : x < 7 ? 'straw.4' : x < 10 ? 'straw.3' : 'straw.2');
  }
  c.set(8, 1, 'straw.2');
  // a little red cord tie
  c.set(10, 13, 'vermilion.3'); c.set(10, 14, 'vermilion.2');
}

// ---------------------------------------------------------------------------------------------- hay bale

function hayBale(c: PixelCanvas): void {
  const top = Mask.rect(c.w, c.h, 2, 2, 12, 4), face = Mask.rect(c.w, c.h, 2, 6, 12, 6);
  top.each((x, y) => c.set(x, y, hash3(x, y >> 1, 3) > 0.7 ? 'straw.3' : x < 8 ? 'straw.4' : 'straw.3'));
  face.each((x, y) => c.set(x, y, hash3(x >> 1, y, 5) > 0.75 ? 'straw.1' : x > 11 ? 'straw.1' : 'straw.2'));
  c.set(2, 2, 0); c.set(13, 2, 0);
  for (const x of [5, 10]) { c.vline(x, 2, 11, 'wood.2'); c.set(x, 6, 'wood.1'); }
  for (const [x, y] of [[1, 8], [14, 5], [4, 12], [12, 12]] as const) c.set(x, y, 'straw.3');
}

// ---------------------------------------------------------------------------------------------- troughs (2x1)

function feedTrough(c: PixelCanvas, full: boolean): void {
  postV(c, 3, 10, 14, 'wood', 2, 0); postV(c, 27, 10, 14, 'wood', 1, 0);
  box3q(c, 1, 4, 30, 4, 6, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
  c.rect(3, 5, 26, 2, full ? 'straw.2' : 'wood.0');
  if (full) for (let x = 3; x < 29; x++) { if (hash3(x, 1, 2) > 0.5) c.set(x, 4, 'straw.4'); c.set(x, 5, hash3(x, 2, 3) > 0.5 ? 'straw.3' : 'tea.3'); }
  c.vline(16, 8, 13, 'wood.1');
}

function waterTrough(c: PixelCanvas, f: number): void {
  box3q(c, 1, 4, 30, 4, 7, { ramp: 'stone', steps: [4, 3, 3, 2, 1] });
  for (let x = 8; x < 30; x += 8) c.vline(x, 8, 14, 'stone.1');
  if (f < 3) {
    c.rect(3, 5, 26, 2, 'water.2'); c.hline(3, 28, 5, 'water.1');
    const sx = 5 + f * 3;
    c.hline(sx, sx + 2, 6, 'water.4'); c.hline(sx + 12, sx + 13, 6, 'water.4'); c.set(sx + 1, 6, 'water.5');
  } else c.rect(3, 5, 26, 2, 'stone.1');
  c.set(2, 4, 'moss.3'); c.set(3, 4, 'moss.4'); c.set(29, 10, 'moss.2');
}

// ---------------------------------------------------------------------------------------------- compost bin (machine-like)

function compostBin(c: PixelCanvas, s: MState, t: number): void {
  // back slats
  for (let x = 2; x <= 13; x += 3) postV(c, x, 6, 9, 'wood', 2, 1);
  // heap inside
  if (s !== 'idle') {
    const heap = Mask.ellipse(c.w, c.h, 8, 9, 5.5, 3);
    heap.each((x, y) => {
      const h = hash3(x, y, 3 + (s === 'working' ? 0 : 7));
      c.set(x, y, s === 'working' ? (h > 0.7 ? 'tea.2' : h > 0.4 ? 'autumn.1' : 'earth.2') : h > 0.75 ? 'earth.3' : 'earth.1');
    });
  }
  // front slats with gaps, corner posts
  for (let y = 10; y <= 17; y += 2) { c.hline(1, 14, y, y === 10 ? 'wood.4' : 'wood.3'); c.hline(1, 14, y + 1, 'wood.1'); }
  postV(c, 1, 5, 18, 'wood', 3, 1); postV(c, 13, 5, 18, 'wood', 2, 0);
  void t;
}

// ---------------------------------------------------------------------------------------------- tool rack

function toolRack(c: PixelCanvas): void {
  postV(c, 1, 4, 22, 'wood', 3, 1); postV(c, 13, 4, 22, 'wood', 2, 1);
  beamH(c, 0, 15, 4, 2, 'wood', 4);
  beamH(c, 1, 14, 16, 2, 'wood', 3);
  // hoe
  c.vline(4, 6, 20, 'wood.4'); c.rect(3, 19, 3, 2, 'iron.2'); c.set(3, 19, 'iron.3');
  // rake
  c.vline(8, 6, 19, 'wood.3'); c.hline(6, 10, 20, 'iron.2'); for (const x of [6, 8, 10]) c.set(x, 21, 'iron.1');
  // sickle on a peg
  c.set(11, 7, 'wood.1'); c.vline(11, 8, 11, 'wood.4'); c.line(11, 7, 13, 9, 'iron.3'); c.set(13, 10, 'iron.2');
  glint(c, 3, 19, 'iron.3');
}

// ---------------------------------------------------------------------------------------------- wood pile

function woodPile(c: PixelCanvas): void {
  // a covered stack of split firewood: dark gaps, round end-grain discs, two stakes, a board roof
  c.rect(2, 5, 12, 11, 'wood.0');
  c.hline(2, 13, 5, 'wood.2'); c.hline(2, 13, 6, 'wood.1');
  for (let row = 0; row < 3; row++)
    for (let k = 0; k < 4; k++) {
      const x = 2 + k * 3 + (row === 1 ? 1 : 0), y = 7 + row * 3;
      if (x > 11) continue;
      // 3x3 disc: lit upper-left rim, pale heart, a darker lower-right edge
      c.set(x + 1, y, 'wood.4'); c.set(x, y + 1, 'wood.4'); c.set(x + 1, y + 1, 'wood.5');
      c.set(x + 2, y + 1, 'wood.3'); c.set(x + 1, y + 2, 'wood.3'); c.set(x + 2, y + 2, 'wood.2');
      c.set(x, y, 'wood.3'); c.set(x + 2, y, 'wood.3'); c.set(x, y + 2, 'wood.2');
      if (hash3(k, row, 4) > 0.6) c.set(x + 1, y + 1, 'wood.4');
    }
  postV(c, 0, 3, 16, 'wood', 3, 1); postV(c, 14, 3, 16, 'wood', 2, 0);
  // board roof
  beamH(c, 0, 15, 2, 2, 'wood', 4);
  c.hline(1, 14, 4, 'wood.1');
}

// ---------------------------------------------------------------------------------------------- hand cart (2x1)

function cart(c: PixelCanvas): void {
  // handles running left
  c.line(0, 9, 8, 12, 'wood.3'); c.line(0, 10, 8, 13, 'wood.1');
  // bed
  box3q(c, 7, 6, 22, 4, 6, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
  c.rect(9, 7, 18, 2, 'wood.1');
  for (let x = 12; x < 28; x += 5) c.vline(x, 10, 15, 'wood.1');
  // big spoked wheel
  const wheel = Mask.ellipse(c.w, c.h, 18, 17, 6, 6);
  const hub = Mask.ellipse(c.w, c.h, 18, 17, 1.6, 1.6);
  wheel.each((x, y) => {
    const d = Math.hypot(x + 0.5 - 18, y + 0.5 - 17);
    if (d > 4.6) c.set(x, y, x < 17 && y < 17 ? 'wood.3' : 'wood.1');
  });
  for (const [dx, dy] of [[1, 0], [0, 1], [0.7, 0.7], [0.7, -0.7]] as const) c.line(Math.round(18 - dx * 4), Math.round(17 - dy * 4), Math.round(18 + dx * 4), Math.round(17 + dy * 4), 'wood.2');
  hub.each((x, y) => c.set(x, y, 'iron.2'));
  // a sack in the bed
  shadeBlob(c, Mask.ellipse(c.w, c.h, 22, 6, 3.4, 2.6), { ramp: 'cloth', from: 1, to: 4 });
  // prop leg
  c.vline(28, 12, 21, 'wood.2');
}

// ---------------------------------------------------------------------------------------------- barrel, crate stack

function barrel(c: PixelCanvas): void {
  const m = new Mask(c.w, c.h);
  for (let y = 4; y <= 16; y++) { const b = Math.round(Math.sin(((y - 4) / 12) * Math.PI)); m.addRect(3 - b, y, 10 + b * 2, 1); }
  staves(c, 2, 4, 12, 13, 'wood', 1, 4, m);
  for (const y of [6, 14]) band(c, 2, 13, y, 'iron', m);
  ellipseFace(c, 8, 4, 5, 1.6, ['wood.2', 'wood.3', 'wood.4']);
  c.set(6, 4, 'wood.5');
}

function crate(c: PixelCanvas, x: number, y: number, w: number): void {
  box3q(c, x, y, w, 3, 7, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
  c.strokeRect(x, y + 3, w, 7, 'wood.1');
  c.line(x + 1, y + 8, x + w - 2, y + 4, 'wood.2');
  c.set(x + 1, y + 4, 'wood.3');
}

function crateStack(c: PixelCanvas): void {
  crate(c, 1, 12, 14);
  crate(c, 3, 2, 10);
  c.hline(4, 11, 12, 'wood.0');
  // a stencilled mark
  c.set(7, 7, 'vermilion.2'); c.set(8, 7, 'vermilion.2'); c.set(7, 8, 'vermilion.1');
}

export default [
  sheet({ id: 'obj.yard.shipping_crate', w: 32, h: 24, frames: 3,
    anims: { idle: { frames: [0], fps: 1 }, open: { frames: [0, 1, 2], fps: 12, loop: false }, close: { frames: [2, 1, 0], fps: 12, loop: false }, opened: { frames: [2], fps: 1 } },
    meta: { shadow: 'blob' }, draw: (c, f) => { shippingCrate(c, f); outline(c, {}); } }),
  sprite({ id: 'obj.yard.well', w: 32, h: 40, meta: { shadow: 'blob' }, draw: (c) => { well(c); outline(c, {}); } }),
  sprite({ id: 'obj.yard.sign', w: 16, h: 21, meta: { shadow: 'blob' }, draw: (c) => { sign(c); outline(c, {}); } }),
  sprite({ id: 'obj.yard.scarecrow_post', w: 16, h: 32, meta: { shadow: 'blob', sway: 1 }, draw: (c) => { scarecrow(c); outline(c, {}); } }),
  sprite({ id: 'obj.yard.hay_bale', w: 16, h: 14, meta: { shadow: 'blob' }, draw: (c) => { hayBale(c); outline(c, {}); } }),
  sheet({ id: 'obj.yard.feed_trough', w: 32, h: 16, frames: 2, anims: { empty: { frames: [0], fps: 1 }, full: { frames: [1], fps: 1 } },
    meta: { shadow: 'blob' }, draw: (c, f) => { feedTrough(c, f === 1); outline(c, {}); } }),
  sheet({ id: 'obj.yard.water_trough', w: 32, h: 16, frames: 4, anims: { full: { frames: [0, 1, 2], fps: 3 }, empty: { frames: [3], fps: 1 } },
    meta: { shadow: 'blob' }, draw: (c, f) => { waterTrough(c, f); outline(c, {}); } }),
  machine({ id: 'obj.yard.compost_bin', w: 16, h: 20, draw: compostBin, flag: [12, 7], fps: 2,
    fx: (c, s, t) => { if (s === 'working') { c.set(5 + t, 6 - t, 'mist.3'); c.set(10 - t, 5 - t, 'mist.2'); c.set(6 + t, 3 - t, 'mist.1'); } } }),
  sprite({ id: 'obj.yard.tool_rack', w: 16, h: 24, meta: { shadow: 'blob' }, draw: (c) => { toolRack(c); outline(c, {}); } }),
  sprite({ id: 'obj.yard.wood_pile', w: 16, h: 18, meta: { shadow: 'blob' }, draw: (c) => { woodPile(c); outline(c, {}); } }),
  sprite({ id: 'obj.yard.cart', w: 32, h: 24, meta: { shadow: 'blob' }, draw: (c) => { cart(c); outline(c, {}); } }),
  sprite({ id: 'obj.yard.barrel', w: 16, h: 18, meta: { shadow: 'blob' }, draw: (c) => { barrel(c); outline(c, {}); } }),
  sprite({ id: 'obj.yard.crate_stack', w: 16, h: 24, meta: { shadow: 'blob' }, draw: (c) => { crateStack(c); outline(c, {}); } }),
];
