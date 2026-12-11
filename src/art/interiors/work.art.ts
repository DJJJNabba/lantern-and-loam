/**
 * Workplaces: forge (lit coals), anvil, bellows, quench trough, carpenter's bench, lumber stack, kettle on brazier,
 * noodle pot, bun steamer (steam anims), inn table, bath bucket, reading desk, school desk, blackboard, globe.
 */
import { Mask, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { coals, dots, fill, flame, fw, h3, jar, leg, litAnims, obj, objSheet, steam, topGrain, woodBox } from './lib';

// ---------------------------------------------------------------------------------------------- smithy

/** Brick forge (2x2): stone hearth with a coal bed, a tapering hood and chimney. frame 0 cold, 1..3 glowing. */
function forge(c: PixelCanvas, f: number): void {
  const lit = f > 0, x = 1, W = 32, by = c.h - 2;
  // hearth block: lit top face (the coal bed sits in it) + stone front
  const blockTop = by - 18;
  fill(c, x, blockTop, W, 7, (i, j) => (j === 0 ? 'stone.4' : i < 3 || i > W - 4 || j > 5 ? 'stone.3' : 0));
  coals(c, x + 3, blockTop + 1, W - 6, 5, f, lit);
  if (lit) { flame(c, x + 12, blockTop + 2, f, 2); flame(c, x + 19, blockTop + 2, f + 1, 1); }
  fill(c, x, blockTop + 7, W, 12, (i, j) => {
    const row = Math.floor(j / 3), off = row % 2 ? 3 : 0;
    if (j % 3 === 2 || (i + off) % 6 === 5) return 'stone.0';
    return i < 2 ? 'stone.3' : i > W - 4 ? 'stone.1' : 'stone.2';
  });
  // ash pit opening at the front
  fill(c, x + 11, by - 6, 10, 6, (i, j) => (j === 0 ? 'stone.0' : lit && j > 3 && i > 1 && i < 8 ? (h3(i, f, 3) < 0.5 ? 'ember.0' : 'ink.0') : 'ink.0'));
  // hood: tapering brick/plaster hood and chimney above the hearth (at the back)
  const hood = new Mask(c.w, c.h).addPolygon([[x + 2, blockTop], [x + W - 2, blockTop], [x + W - 8, blockTop - 14], [x + 8, blockTop - 14]]);
  hood.each((px, py) => {
    const j = py - (blockTop - 14);
    c.set(px, py, j > 12 ? 'stone.0' : px < x + 12 ? 'earth.3' : px > x + W - 12 ? 'earth.1' : (j % 4 === 3 ? 'earth.1' : 'earth.2'));
  });
  // lit underside of the hood catches the glow
  if (lit) c.hline(x + 4, x + W - 5, blockTop - 1, 'ember.0');
  fill(c, x + 10, blockTop - 28, 12, 14, (i, j) => (j === 0 ? 'stone.4' : (j % 3 === 2 || (i + (Math.floor(j / 3) % 2) * 3) % 6 === 5) ? 'stone.0' : i < 2 ? 'stone.3' : i > 9 ? 'stone.1' : 'stone.2'));
  c.hline(x + 9, x + 22, blockTop - 28, 'stone.3');
}

function anvil(c: PixelCanvas): void {
  const cx = 9, by = c.h - 2;
  // stump
  fill(c, cx - 5, by - 7, 11, 8, (i, j) => (j === 0 ? 'wood.4' : j === 1 ? 'wood.3' : i < 2 ? 'wood.3' : i > 8 ? 'wood.1' : (i % 3 === 0 ? 'wood.1' : 'wood.2')));
  // anvil: horn on the left, waist, face
  fill(c, cx - 3, by - 11, 7, 4, (i, j) => (j === 3 ? 'iron.0' : i < 2 ? 'iron.2' : i > 4 ? 'iron.0' : 'iron.1'));
  fill(c, cx - 6, by - 15, 13, 4, (i, j) => (j === 0 ? 'iron.3' : j === 3 ? 'iron.0' : i < 4 ? 'iron.2' : 'iron.1'));
  dots(c, [[cx - 7, by - 14], [cx - 8, by - 14], [cx - 7, by - 13]], 'iron.2');
  c.set(cx - 2, by - 15, 'silver.3'); // worn bright spot
}

function bellows(c: PixelCanvas): void {
  const x = 2, by = c.h - 2;
  // wooden frame box with a pump handle; leather sides puffing out
  woodBox(c, x, by - 9, 14, 2, 8, { steps: [4, 3, 3, 2, 1], grain: false });
  fill(c, x + 2, by - 7, 10, 5, (i, j) => (j === 0 ? 'earth.4' : (i % 3 === 2 ? 'earth.1' : j > 3 ? 'earth.2' : 'earth.3')));
  c.vline(x + 12, by - 16, by - 9, 'wood.3'); c.vline(x + 13, by - 16, by - 9, 'wood.1');
  fill(c, x + 10, by - 17, 6, 2, (i, j) => (j === 0 ? 'wood.4' : i === 5 ? 'wood.0' : 'wood.2'));
  // nozzle
  fill(c, x - 1, by - 5, 3, 2, (i) => (i === 0 ? 'iron.1' : 'iron.2'));
}

function quenchTrough(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  fill(c, x, by - 13, W, 14, (i, j) => (j === 0 ? 'stone.4' : i === 0 ? 'stone.3' : j > 8 ? (j === 13 ? 'stone.0' : i > W - 4 ? 'stone.1' : 'stone.2') : 0));
  // rim + dark water with a cool sheen
  fill(c, x + 2, by - 12, W - 4, 2, () => 'stone.3');
  fill(c, x + 2, by - 10, W - 4, 6, (i, j) => (j === 0 ? 'deep.0' : (i + j * 3) % 9 === 0 ? 'water.3' : j < 3 ? 'deep.1' : 'deep.2'));
  c.vline(x + 1, by - 12, by - 4, 'stone.3'); c.vline(x + W - 2, by - 12, by - 4, 'stone.1');
  // tongs resting across
  c.line(x + 20, by - 14, x + 28, by - 9, 'iron.2'); c.line(x + 21, by - 14, x + 29, by - 10, 'iron.0');
}

// ---------------------------------------------------------------------------------------------- carpentry

function carpenterBench(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  // trestle legs (splayed)
  for (const lx of [x + 3, x + W - 6]) { c.line(lx, by - 9, lx - 1, by, 'wood.1'); c.line(lx + 2, by - 9, lx + 3, by, 'wood.0'); }
  c.hline(x + 3, x + W - 4, by - 4, 'wood.1');
  // thick beam top
  woodBox(c, x, by - 17, W, 5, 3, { steps: [4, 4, 3, 2, 1], grain: false });
  topGrain(c, x, by - 17, W, 5, 'wood', 4, 41);
  // a plank clamped on, with a hand plane and curly shavings
  fill(c, x + 2, by - 19, 20, 3, (i, j) => (j === 0 ? 'wood.5' : i === 19 ? 'wood.2' : 'wood.4'));
  fill(c, x + 6, by - 21, 2, 6, (i) => (i === 0 ? 'iron.3' : 'iron.1')); // clamp
  fill(c, x + 15, by - 22, 6, 3, (i, j) => (j === 0 ? 'wood.3' : i === 5 ? 'wood.0' : 'wood.2'));
  dots(c, [[x + 23, by - 18], [x + 24, by - 19], [x + 25, by - 18], [x + 27, by - 17], [x + 28, by - 18], [x + 12, by - 9], [x + 13, by - 8], [x + 20, by - 3]], 'straw.4');
  // chisels in a rack on the front
  for (let k = 0; k < 4; k++) { c.vline(x + 24 + k * 2, by - 13, by - 11, 'wood.4'); c.set(x + 24 + k * 2, by - 10, 'iron.3'); }
}

function lumberStack(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  // sleepers
  fill(c, x + 2, by - 1, 4, 2, () => 'wood.1'); fill(c, x + W - 6, by - 1, 4, 2, () => 'wood.1');
  // planks stacked edge-on (ends facing us on the right), slightly staggered lengths
  for (let r = 0; r < 5; r++) {
    const y = by - 4 - r * 3, inset = (r * 3) % 5;
    fill(c, x + inset, y - 2, W - inset - (r % 2) * 2, 3, (i, j, ) => (j === 0 ? 'wood.4' : j === 2 ? 'wood.1' : (h3(i >> 2, r, 3) < 0.2 ? 'wood.2' : 'wood.3')));
    // end grain
    const ex = x + W - 1 - (r % 2) * 2;
    c.set(ex, y - 1, 'straw.3'); c.set(ex, y, 'straw.2');
  }
  c.vline(x + 4, by - 18, by - 2, 'straw.1'); c.vline(x + W - 6, by - 18, by - 2, 'straw.1'); // straps
}

// ---------------------------------------------------------------------------------------------- kitchen & inn

/** Iron brazier with a bed of coals and a kettle on top. frames: 0 cold, 1..3 lit (steam is drawn un-outlined). */
function kettleBrazier(c: PixelCanvas, f: number): void {
  const lit = f > 0, cx = 9, by = c.h - 2;
  // three legs
  dots(c, [[cx - 5, by], [cx - 4, by - 1], [cx + 5, by], [cx + 4, by - 1], [cx, by]], 'iron.1');
  // bowl
  fill(c, cx - 6, by - 7, 13, 6, (i, j) => (j === 0 ? 'iron.3' : j === 5 ? 'iron.0' : i < 3 ? 'iron.2' : i > 9 ? 'iron.0' : 'iron.1'));
  coals(c, cx - 5, by - 8, 11, 1, f, lit);
  if (lit) fill(c, cx - 5, by - 6, 11, 1, (i) => (i % 3 === 0 ? 'ember.1' : 0));
  // kettle
  const k = new Mask(c.w, c.h).addEllipse(cx, by - 12, 4.5, 3.5);
  k.each((x, y) => c.set(x, y, y < by - 13 ? (x < cx ? 'iron.3' : 'iron.2') : x < cx - 2 ? 'iron.2' : 'iron.1'));
  c.hline(cx - 1, cx + 1, by - 16, 'iron.3');
  dots(c, [[cx + 5, by - 13], [cx + 6, by - 14]], 'iron.1');
  c.line(cx - 3, by - 15, cx, by - 19, 'wood.2'); c.line(cx, by - 19, cx + 3, by - 15, 'wood.1');
}

function noodlePot(c: PixelCanvas, f: number): void {
  const lit = f > 0, x = 2, by = c.h - 2;
  // stone stove block with a fire hole
  woodBox(c, x, by - 9, 14, 3, 7, { ramp: 'stone', steps: [4, 3, 3, 2, 1], grain: false });
  fill(c, x + 5, by - 4, 5, 3, (i) => (lit ? (i % 2 ? 'ember.2' : 'ember.1') : 'ink.0'));
  // big pot with broth and a ladle
  fill(c, x + 1, by - 16, 12, 8, (i, j) => (j === 0 ? 'iron.3' : j === 7 ? 'iron.0' : i < 3 ? 'iron.2' : i > 9 ? 'iron.0' : 'iron.1'));
  fill(c, x + 2, by - 16, 10, 2, (i, j) => (j === 0 ? 'straw.3' : i % 4 === 1 ? 'paper.4' : 'straw.2'));
  c.line(x + 10, by - 17, x + 13, by - 21, 'wood.3');
}

function bunSteamer(c: PixelCanvas, f: number): void {
  const lit = f > 0, x = 3, by = c.h - 2;
  // pot base
  fill(c, x, by - 5, 12, 6, (i, j) => (j === 0 ? 'iron.3' : j === 5 ? 'iron.0' : i < 3 ? 'iron.2' : 'iron.1'));
  if (lit) c.hline(x + 2, x + 9, by, 'ember.1');
  // stacked bamboo steamer baskets + lid
  for (let k = 0; k < 2; k++) {
    const y = by - 9 - k * 4;
    fill(c, x, y, 12, 4, (i, j) => (j === 0 ? 'straw.4' : j === 3 ? 'wood.2' : i < 2 ? 'wood.5' : i > 9 ? 'wood.3' : (i % 3 === 0 ? 'wood.3' : 'wood.4')));
  }
  // domed woven lid
  fill(c, x + 1, by - 16, 10, 3, (i, j) => (j === 0 ? (i > 1 && i < 8 ? 'wood.5' : 0) : j === 2 ? 'wood.3' : i < 5 ? 'wood.5' : 'wood.4'));
  c.hline(x + 5, x + 6, by - 17, 'wood.2');
}

function innTable(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  leg(c, x + 2, by - 6, 7, 3, 'wood', 1); leg(c, x + W - 5, by - 6, 7, 3, 'wood', 0);
  woodBox(c, x, by - 16, W, 7, 3, { steps: [3, 3, 2, 1, 0], grain: false });
  topGrain(c, x, by - 16, W, 7, 'wood', 3, 17);
  // two bowls with chopsticks and a sake-less flask
  for (const bx of [x + 4, x + 20]) {
    fill(c, bx, by - 14, 6, 3, (i, j) => (j === 0 ? (i > 0 && i < 5 ? 'straw.3' : 'snow.2') : i === 5 ? 'snow.0' : 'snow.1'));
    c.hline(bx + 1, bx + 4, by - 15, 'indigo.3');
    c.line(bx + 6, by - 15, bx + 8, by - 13, 'wood.4');
  }
  jar(c, x + 16, by - 10, 3, 6, 'slate', null);
}

function bathBucket(c: PixelCanvas): void {
  const cx = 9, by = c.h - 2, w = 12, x = cx - 6;
  fill(c, x, by - 8, w, 9, (i, j) => (j === 0 ? 'wood.4' : j === 8 ? 'wood.0' : i < 2 ? 'wood.4' : i > w - 3 ? 'wood.1' : (i % 3 === 2 ? 'wood.2' : 'wood.3')));
  c.hline(x, x + w - 1, by - 6, 'bamboo.2'); c.hline(x, x + w - 1, by - 2, 'bamboo.2');
  // water surface + ladle
  fill(c, x + 1, by - 10, w - 2, 2, (i, j) => (j === 0 ? 'wood.2' : (i % 4 === 1 ? 'water.4' : 'water.3')));
  c.line(x + w - 3, by - 10, x + w + 1, by - 15, 'wood.4');
  fill(c, x + 2, by - 11, 3, 2, (i) => (i === 0 ? 'wood.4' : 'wood.2'));
}

// ---------------------------------------------------------------------------------------------- school & archive

function readingDesk(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  leg(c, x + 2, by - 7, 8, 3, 'wood', 1); leg(c, x + W - 5, by - 7, 8, 3, 'wood', 0);
  // sloped top (higher at the back): 8 rows of top face
  fill(c, x, by - 18, W, 9, (i, j) => (j === 0 ? 'wood.4' : j === 8 ? 'wood.1' : i < 18 ? 'wood.3' : 'wood.2'));
  fill(c, x, by - 9, W, 2, (_i, j) => (j === 0 ? 'wood.2' : 'wood.0'));
  // open book on the slope + a ribbon
  fill(c, x + 8, by - 17, 16, 7, (i, j) => (i === 7 || i === 8 ? 'paper.1' : j === 6 ? 'paper.1' : j % 2 === 1 && i > 1 && i < 14 && i !== 7 && i !== 8 ? 'paper.2' : 'paper.4'));
  c.vline(x + 16, by - 10, by - 8, 'vermilion.2');
  // brass rail
  c.hline(x + 1, x + W - 2, by - 10, 'straw.2');
}

function schoolDesk(c: PixelCanvas): void {
  const x = 2, W = 14, by = c.h - 2;
  leg(c, x + 1, by - 6, 7, 2, 'wood', 1); leg(c, x + W - 3, by - 6, 7, 2, 'wood', 0);
  woodBox(c, x, by - 13, W, 5, 2, { steps: [4, 3, 3, 2, 1], grain: false });
  // slate tablet + chalk + inkpot
  fill(c, x + 2, by - 12, 7, 4, (i, j) => (i === 0 || j === 0 ? 'wood.2' : 'slate.1'));
  dots(c, [[x + 4, by - 10], [x + 5, by - 10], [x + 6, by - 11]], 'snow.2');
  fill(c, x + 10, by - 12, 2, 2, (i) => (i ? 'ink.0' : 'indigo.2'));
}

function blackboard(c: PixelCanvas): void {
  const x = 1, W = 32;
  fill(c, x, 3, W, 18, (i, j) => (i === 0 || j === 0 ? 'wood.3' : i === W - 1 || j === 17 ? 'wood.0' : i === 1 || j === 1 ? 'wood.1' : 0));
  fill(c, x + 2, 5, W - 4, 13, (i, j) => (h3(i >> 1, j >> 1, 4) < 0.08 ? 'moss.1' : 'moss.0'));
  // chalk: a sum, a star map dot pattern, a little drawn lantern
  dots(c, [[x + 4, 7], [x + 5, 7], [x + 6, 7], [x + 5, 6], [x + 5, 8], [x + 8, 7], [x + 9, 7], [x + 11, 6], [x + 11, 7], [x + 11, 8], [x + 13, 6], [x + 13, 8], [x + 14, 7]], 'snow.2');
  c.hline(x + 4, x + 14, 10, 'snow.1');
  dots(c, [[x + 19, 7], [x + 23, 9], [x + 21, 12], [x + 26, 8], [x + 25, 13]], 'snow.3');
  c.line(x + 19, 7, x + 23, 9, 'moss.2'); c.line(x + 23, 9, x + 26, 8, 'moss.2');
  dots(c, [[x + 6, 13], [x + 7, 12], [x + 8, 13], [x + 6, 14], [x + 8, 14], [x + 7, 15]], 'snow.1');
  // chalk ledge
  fill(c, x + 1, 21, W - 2, 2, (_i, j) => (j === 0 ? 'wood.3' : 'wood.0'));
  dots(c, [[x + 22, 20], [x + 23, 20]], 'snow.3');
}

/** Celestial globe on a brass stand (rings + a starred sphere). */
function globe(c: PixelCanvas): void {
  const cx = 9, by = c.h - 2;
  fill(c, cx - 5, by - 2, 11, 3, (i, j) => (j === 0 ? 'wood.4' : i > 7 ? 'wood.1' : 'wood.2'));
  c.vline(cx, by - 6, by - 3, 'straw.2');
  const sphere = new Mask(c.w, c.h).addEllipse(cx + 0.5, by - 13, 5.5, 5.5);
  sphere.each((x, y) => {
    const u = (x - cx) / 5.5, v = (y - (by - 13)) / 5.5;
    const l = -u * 0.6 - v * 0.6;
    c.set(x, y, l > 0.4 ? 'indigo.4' : l > -0.2 ? 'indigo.3' : 'indigo.2');
  });
  dots(c, [[cx - 2, by - 15], [cx + 2, by - 12], [cx, by - 10], [cx - 3, by - 11], [cx + 3, by - 16]], 'straw.4');
  // brass meridian ring
  for (let a = 0; a < 40; a++) {
    const t = (a / 40) * Math.PI * 2;
    const px = Math.round(cx + 0.5 + Math.cos(t) * 7), py = Math.round(by - 13 + Math.sin(t) * 6.5);
    if (px > cx + 0.5 + 0.5 && py > by - 14) continue; // ring passes behind on the lower right
    c.set(px, py, Math.cos(t) < 0 ? 'straw.3' : 'straw.1');
  }
  c.line(cx - 6, by - 10, cx + 6, by - 16, 'straw.2');
}

export default [
  objSheet('furn.forge', fw(2), 50, 4, forge, { anims: litAnims(3), meta: { light: { radius: 80, color: [1, 0.45, 0.2] } } }),
  obj('furn.anvil', fw(1), 18, anvil),
  obj('furn.bellows', fw(1), 20, bellows),
  obj('furn.quench_trough', fw(2), 17, quenchTrough),
  obj('furn.carpenter_bench', fw(2), 25, carpenterBench),
  obj('furn.lumber_stack', fw(2), 22, lumberStack),
  objSheet('furn.kettle_brazier', fw(1), 28, 4, kettleBrazier, { anims: litAnims(3), post: (c, f) => { if (f) steam(c, 15, c.h - 18, f, 6); } }),
  objSheet('furn.noodle_pot', fw(1), 30, 4, noodlePot, { anims: litAnims(3), post: (c, f) => { if (f) { steam(c, 6, c.h - 19, f, 8); steam(c, 10, c.h - 19, f + 2, 7); } } }),
  objSheet('furn.bun_steamer', fw(1), 28, 4, bunSteamer, { anims: litAnims(3), post: (c, f) => { if (f) { steam(c, 6, c.h - 20, f, 6); steam(c, 11, c.h - 19, f + 1, 5); } } }),
  obj('furn.inn_table', fw(2), 22, innTable),
  obj('furn.bath_bucket', fw(1), 18, bathBucket),
  obj('furn.reading_desk', fw(2), 22, readingDesk),
  obj('furn.school_desk', fw(1), 18, schoolDesk),
  obj('furn.blackboard', fw(2), 32, blackboard, { meta: { wall: true } }),
  obj('furn.globe', fw(1), 24, globe),
] satisfies SpriteSource[];
