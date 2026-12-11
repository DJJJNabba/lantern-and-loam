/**
 * Animal-yard props (`obj.yard.<id>`), ObjectDefs in src/content/objects/yard_animals.ts. Bottom-centre anchor,
 * coloured outline, light upper-left. Frame conventions noted per sprite (and in src/art/animals/README.md).
 */
import { Mask, box3q, glint, outline, planks, shadeBlob, shadeCylinder, sheet, sprite, thatch, type PixelCanvas } from '@/art/kit';
import type { Ink } from '@/art/kit';

type C = PixelCanvas;

/** An egg (2x3 / 3x4) at x,y (top-left). */
function egg(c: C, x: number, y: number, kind: 'hen' | 'duck' | 'big'): void {
  const [lo, mid, hi]: Ink[] = kind === 'duck' ? ['water.3', 'water.4', 'water.5'] : kind === 'big' ? ['earth.4', 'earth.5', 'paper.4'] : ['paper.1', 'paper.3', 'paper.4'];
  const h = kind === 'big' ? 4 : 3, w = kind === 'big' ? 3 : 2;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c.set(x + i, y + j, j === 0 && i === 0 ? hi : i === w - 1 || j === h - 1 ? lo : mid);
  if (kind === 'hen') c.set(x + 1, y + 1, 'earth.4'); // speckle
}

/** Straw nest bowl. */
function nest(c: C, cx: number, cy: number, rx: number, ry: number): Mask {
  const m = Mask.ellipse(c.w, c.h, cx, cy, rx, ry);
  thatch(c, { mask: m, row: 2, seed: 4 });
  const hollow = Mask.ellipse(c.w, c.h, cx, cy - 0.5, rx - 1.5, ry - 1.2);
  c.paintMask(hollow, 'straw.1');
  return m;
}

function nestBox(c: C, f: number): void {
  // open-fronted cedar box, slanted plank roof
  box3q(c, 1, 5, 14, 2, 9, { ramp: 'wood' });
  c.rect(3, 9, 10, 4, 'wood.0'); // dark opening
  nest(c, 8, 12, 5, 2.4);
  if (f === 1) { egg(c, 6, 10, 'hen'); egg(c, 9, 10, 'hen'); }
  if (f === 2) { egg(c, 6, 10, 'duck'); egg(c, 9, 10, 'duck'); }
  if (f === 3) egg(c, 7, 9, 'big');
  if (f === 4) { egg(c, 5, 10, 'hen'); egg(c, 8, 9, 'big'); egg(c, 11, 10, 'duck'); }
  // roof
  c.polygon([[0, 6], [8, 1], [16, 6], [16, 7], [0, 7]], 'wood.3');
  c.hline(1, 14, 6, 'wood.2'); c.line(1, 5, 8, 1, 'wood.4');
  c.vline(1, 7, 15, 'wood.3'); c.vline(14, 7, 15, 'wood.1');
  outline(c, {});
}

function hayRack(c: C, full: boolean): void {
  // slatted V-rack on legs (2 tiles wide)
  for (const x of [2, 29]) { c.vline(x, 8, 23, 'wood.2'); c.vline(x + 1, 8, 23, 'wood.1'); }
  if (full) {
    const hay = Mask.ellipse(32, 24, 16, 9, 13, 5).union(Mask.rect(32, 24, 4, 9, 24, 6));
    thatch(c, { mask: hay, row: 3, seed: 9 });
    for (const [x, y] of [[5, 5], [10, 4], [20, 4], [26, 6]] as const) c.set(x, y, 'straw.4');
  }
  box3q(c, 3, 14, 26, 1, 3, { ramp: 'wood' });
  for (let x = 5; x < 28; x += 3) c.line(x, 6, x + 1, 14, 'wood.3');
  c.hline(3, 28, 6, 'wood.4');
  outline(c, {});
}

function saltLick(c: C): void {
  shadeCylinder(c, 7, 9, 3, 11, { ramp: 'wood', from: 1, to: 4 });
  const block = box3q(c, 3, 3, 10, 2, 5, { ramp: 'blossom', steps: [5, 4, 4, 3, 2] });
  void block;
  c.set(5, 4, 'snow.3'); c.set(10, 6, 'blossom.3'); c.set(7, 7, 'blossom.2'); // licked hollow
  c.hline(3, 12, 8, 'blossom.2');
  outline(c, {});
}

function brushPeg(c: C): void {
  shadeCylinder(c, 6, 3, 4, 20, { ramp: 'wood', from: 1, to: 4 });
  c.hline(5, 10, 2, 'wood.4');
  c.set(10, 9, 'wood.3'); c.set(11, 9, 'wood.2'); // peg
  // brush: wooden back + bristles
  box3q(c, 9, 10, 6, 1, 2, { ramp: 'wood', steps: [5, 4, 4, 3, 2] });
  for (let x = 9; x < 15; x++) c.set(x, 13, x % 2 ? 'straw.1' : 'straw.2');
  c.vline(11, 8, 9, 'cloth.2'); // loop of cord
  outline(c, {});
}

function churnStand(c: C): void {
  // low plank platform + two tall churns
  box3q(c, 1, 17, 30, 2, 4, { ramp: 'wood' });
  for (const x of [5, 18]) {
    shadeCylinder(c, x, 4, 9, 13, { ramp: 'iron', from: 0, to: 3 });
    c.hline(x, x + 8, 7, 'iron.1'); c.hline(x, x + 8, 14, 'iron.1');
    shadeCylinder(c, x + 2, 1, 5, 3, { ramp: 'iron', from: 1, to: 3 }); // neck
    c.hline(x + 1, x + 7, 1, 'iron.3');
    glint(c, x + 2, 9);
  }
  outline(c, {});
}

function eggBasket(c: C, f: number): void {
  const body = Mask.ellipse(16, 12, 8, 7.5, 6.5, 3.5).union(Mask.rect(16, 12, 2, 7, 12, 3));
  shadeBlob(c, body, { ramp: 'straw', from: 1, to: 3, flat: 0.5 });
  for (let x = 2; x < 14; x += 2) for (let y = 7; y < 11; y++) if (body.has(x, y) && (x + y) % 4 === 0) c.set(x, y, 'straw.1');
  if (f > 0) { egg(c, 4, 4, 'hen'); egg(c, 7, 3, f === 2 ? 'duck' : 'hen'); egg(c, 10, 4, 'hen'); }
  c.hline(2, 13, 6, 'straw.4'); c.hline(2, 13, 7, 'straw.2'); // rim
  // handle
  for (let a = 0; a <= Math.PI; a += 0.1) c.set(Math.round(8 - Math.cos(a) * 5.4), Math.round(6 - Math.sin(a) * 5), 'wood.3');
  outline(c, {});
}

function duckHouse(c: C): void {
  // a low thatched A-frame on stilt-feet with a ramp
  box3q(c, 4, 18, 22, 1, 7, { ramp: 'wood' });
  planks(c, { x: 5, y: 19, w: 20, h: 6, ramp: 'wood', board: 3, dir: 'v', wrap: false });
  // round door
  const door = Mask.ellipse(32, 28, 15, 23, 3, 3).intersect(Mask.rect(32, 28, 0, 0, 32, 26));
  c.paintMask(door, 'wood.0');
  // roof
  const roof = new Mask(32, 28).addPolygon([[1, 19], [15, 3], [17, 3], [31, 19], [31, 21], [1, 21]]);
  thatch(c, { mask: roof, row: 3, seed: 2 });
  c.line(2, 19, 15, 4, 'straw.4');
  c.hline(1, 30, 20, 'straw.1');
  // ramp
  c.line(22, 27, 28, 24, 'wood.2'); c.line(22, 26, 28, 23, 'wood.4');
  outline(c, {});
}

function rabbitHutch(c: C, open: boolean): void {
  // raised hutch on legs: mesh front left, solid sleeping box right, slate lid
  for (const x of [3, 27]) { c.vline(x, 20, 27, 'wood.2'); c.vline(x + 1, 20, 27, 'wood.1'); }
  box3q(c, 2, 8, 28, 2, 12, { ramp: 'wood' });
  // mesh panel
  c.rect(4, 11, 14, 8, open ? 'wood.0' : 'iron.1');
  if (!open) for (let x = 4; x < 18; x++) for (let y = 11; y < 19; y++) if ((x + y) % 2 === 0) c.set(x, y, 'iron.2');
  if (open) { c.rect(4, 11, 14, 8, 'wood.0'); thatch(c, { x: 5, y: 15, w: 12, h: 4, row: 2, seed: 3, wrap: false }); c.line(4, 19, 0, 24, 'iron.2'); c.line(5, 19, 1, 25, 'iron.1'); }
  c.vline(19, 10, 19, 'wood.1');
  c.rect(21, 12, 6, 6, 'wood.2'); c.set(23, 15, 'wood.4');
  // lid
  box3q(c, 1, 4, 30, 4, 2, { ramp: 'slate' });
  outline(c, {});
}

function catCushion(c: C): void {
  const m = Mask.ellipse(16, 10, 8, 6, 7, 3.4);
  shadeBlob(c, m, { ramp: 'vermilion', from: 1, to: 4, flat: 0.6 });
  const dent = Mask.ellipse(16, 10, 8, 5.6, 4, 1.6);
  shadeBlob(c, dent, { ramp: 'vermilion', from: 1, to: 2 });
  c.set(4, 6, 'straw.3'); c.set(12, 6, 'straw.3'); // tassels
  c.set(2, 7, 'straw.2'); c.set(14, 7, 'straw.2');
  outline(c, {});
}

function owlPerch(c: C): void {
  shadeCylinder(c, 7, 6, 3, 26, { ramp: 'wood', from: 1, to: 4 });
  box3q(c, 1, 5, 14, 1, 2, { ramp: 'wood' });
  // bark knots + a tuft of moss + a hanging feather
  c.set(8, 14, 'wood.1'); c.set(8, 22, 'wood.1');
  c.hline(2, 4, 5, 'moss.3');
  c.vline(13, 8, 10, 'paper.3'); c.set(13, 11, 'wood.2');
  outline(c, {});
}

function incubator(c: C, on: boolean): void {
  // cedar box on short legs, a round mica window glowing amber, a vent cap
  c.vline(3, 20, 23, 'wood.1'); c.vline(12, 20, 23, 'wood.1');
  box3q(c, 1, 6, 14, 3, 12, { ramp: 'wood' });
  const win = Mask.ellipse(16, 24, 8, 14, 3.5, 3.2);
  if (on) {
    c.paintMask(win, 'amber.2');
    c.paintMask(Mask.ellipse(16, 24, 7.5, 13.5, 2, 1.8), 'amber.3');
    c.set(7, 13, 'amber.4');
    egg(c, 7, 14, 'hen');
  } else {
    c.paintMask(win, 'glass.1'); c.set(6, 12, 'glass.2');
  }
  c.hline(4, 11, 10, 'wood.4');
  shadeCylinder(c, 6, 2, 4, 4, { ramp: 'copper', from: 0, to: 3 });
  c.hline(6, 9, 2, 'copper.3');
  outline(c, {});
}

export default [
  sheet({
    id: 'obj.yard.nest_box', w: 16, h: 16, frames: 5, meta: { shadow: 'blob' },
    anims: {
      empty: { frames: [0], fps: 1 }, hen_egg: { frames: [1], fps: 1 }, duck_egg: { frames: [2], fps: 1 },
      double_yolk_egg: { frames: [3], fps: 1 }, mixed: { frames: [4], fps: 1 }, idle: { frames: [0], fps: 1 },
    },
    draw: nestBox,
  }),
  sheet({ id: 'obj.yard.hay_rack', w: 32, h: 24, frames: 2, meta: { shadow: 'blob' }, anims: { empty: { frames: [0], fps: 1 }, full: { frames: [1], fps: 1 } }, draw: (c, f) => hayRack(c, f === 1) }),
  sprite({ id: 'obj.yard.salt_lick', w: 16, h: 20, meta: { shadow: 'blob' }, draw: saltLick }),
  sprite({ id: 'obj.yard.brush_peg', w: 16, h: 24, meta: { shadow: 'cast' }, draw: brushPeg }),
  sprite({ id: 'obj.yard.milk_churn_stand', w: 32, h: 24, meta: { shadow: 'blob' }, draw: churnStand }),
  sheet({ id: 'obj.yard.egg_basket', w: 16, h: 12, frames: 3, meta: { shadow: 'blob' }, anims: { empty: { frames: [0], fps: 1 }, full: { frames: [1], fps: 1 }, mixed: { frames: [2], fps: 1 } }, draw: eggBasket }),
  sprite({ id: 'obj.yard.duck_house', w: 32, h: 28, meta: { shadow: 'cast' }, draw: duckHouse }),
  sheet({ id: 'obj.yard.rabbit_hutch', w: 32, h: 28, frames: 2, meta: { shadow: 'cast' }, anims: { closed: { frames: [0], fps: 1 }, open: { frames: [1], fps: 1 } }, draw: (c, f) => rabbitHutch(c, f === 1) }),
  sprite({ id: 'obj.yard.cat_cushion', w: 16, h: 10, meta: { shadow: 'none' }, draw: catCushion }),
  sprite({ id: 'obj.yard.owl_perch', w: 16, h: 32, meta: { shadow: 'cast', perch: [8, 4] }, draw: owlPerch }),
  sheet({
    id: 'obj.yard.incubator', w: 16, h: 24, frames: 2, meta: { shadow: 'blob', light: { radius: 28, color: [1, 0.62, 0.3] } },
    anims: { idle: { frames: [0], fps: 1 }, working: { frames: [1], fps: 1 }, off: { frames: [0], fps: 1 }, on: { frames: [1], fps: 1 } },
    draw: (c, f) => incubator(c, f === 1),
  }),
];
