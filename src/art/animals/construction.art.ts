/**
 * Building-site and landmark structures (`obj.struct.<id>`), ObjectDefs in src/content/objects/yard_animals.ts.
 *   struct.scaffold_s|m|l  bamboo scaffolding with tarps, lumber and a mason's line, used while Ilka builds.
 *                          Footprints 2x1 (32x44), 3x2 (48x56), 4x3 (64x68). Frame 0 = working, 1 = tarp flapping
 *                          (anim `idle` 2 f, 2 fps).
 *   struct.rubble_clearing rubble being cleared: stones, a barrow and a red rag flag. 2x1, 32x24.
 *   struct.plot_stake      plot / sold stake: frame 0 `plot` (blank tag), 1 `sold` (vermilion stamp). 16x24.
 *   struct.stone_toad      mossy guardian toad by the farmhouse door (Lantern of Loam nook). 1x1, 24x20.
 */
import { Mask, box3q, outline, shadeBlob, shadeCylinder, sheet, type PixelCanvas } from '@/art/kit';

type C = PixelCanvas;

function pole(c: C, x: number, y0: number, y1: number): void {
  shadeCylinder(c, x, y0, 2, y1 - y0 + 1, { ramp: 'bamboo', from: 1, to: 3 });
  for (let y = y0 + 4; y < y1; y += 7) c.hline(x, x + 1, y, 'bamboo.0'); // nodes
}
function bar(c: C, x0: number, x1: number, y: number): void {
  c.hline(x0, x1, y, 'bamboo.3'); c.hline(x0, x1, y + 1, 'bamboo.1');
}
function lash(c: C, x: number, y: number): void { c.set(x, y, 'cloth.4'); c.set(x + 1, y + 1, 'cloth.2'); }

function scaffold(c: C, f: number, size: 's' | 'm' | 'l'): void {
  const W = c.w, H = c.h, G = H - 1;
  const tiers = size === 's' ? 2 : size === 'm' ? 3 : 4;
  const xs: number[] = [];
  for (let x = 2; x < W - 3; x += size === 's' ? 13 : 14) xs.push(x);
  xs.push(W - 4);
  const top = 4;
  // back poles (a touch darker, offset up: depth)
  for (const x of xs) pole(c, x + 2, top - 2, G - 6);
  for (const x of xs) for (let y = top - 2; y <= G - 6; y++) if (c.get(x + 2, y)) { c.set(x + 2, y, 'bamboo.1'); c.set(x + 3, y, 'bamboo.0'); }
  // plank walkways per tier
  const step = Math.floor((G - top - 4) / tiers);
  for (let t = 1; t <= tiers; t++) {
    const y = top + t * step - 2;
    box3q(c, xs[0], y, W - 2 - xs[0] - 1, 1, 2, { ramp: 'wood' });
    for (let x = xs[0] + 3; x < W - 4; x += 5) c.set(x, y + 1, 'wood.1');
  }
  // tarp draped over the upper part of one bay, sagging, corner lifting on frame 1
  const tx0 = xs[0] + 1, tx1 = Math.min(W - 3, xs[0] + (size === 's' ? 16 : 22));
  const tarp = new Mask(W, H).addPolygon([[tx0, top], [tx1, top], [tx1 + (f ? 2 : 0), top + step + 2 - (f ? 2 : 0)], [(tx0 + tx1) / 2, top + step + 4], [tx0, top + step + 1]]);
  shadeBlob(c, tarp, { ramp: 'indigo', from: 2, to: 4, flat: 0.7 });
  for (let x = Math.round(tx0) + 2; x < tx1; x += 4) c.vline(x, top + 1, top + step - 1, 'indigo.2'); // folds
  // front poles + bars + lashings
  for (const x of xs) pole(c, x, top, G);
  for (let t = 0; t <= tiers; t++) {
    const y = top + t * step;
    bar(c, xs[0], W - 3, y);
    for (const x of xs) lash(c, x, y);
  }
  // diagonal brace
  c.line(xs[0] + 1, G - 2, xs[1] - 1, top + step + 1, 'bamboo.2');
  // lumber stack at the foot
  const lx = size === 's' ? 15 : W - 22;
  box3q(c, lx, G - 4, 14, 2, 3, { ramp: 'wood', steps: [5, 4, 3, 2, 1] });
  for (let i = 0; i < 4; i++) c.set(lx + 1 + i * 3, G - 2, 'wood.4');
  // mason's line: two pegs with a taut string across the front
  c.vline(1, G - 3, G, 'wood.3'); c.vline(W - 2, G - 3, G, 'wood.3');
  c.hline(2, W - 3, G - 2, 'straw.4');
  outline(c, {});
}

function rubble(c: C): void {
  const stones: Array<[number, number, number, number]> = [[8, 18, 5, 4], [14, 16, 5, 4.5], [11, 20, 4, 3], [19, 19, 4, 3.2], [5, 21, 3, 2.4]];
  for (const [x, y, rx, ry] of stones) {
    const m = Mask.ellipse(32, 24, x, y, rx, ry);
    shadeBlob(c, m, { ramp: 'stone', from: 1, to: 4 });
  }
  c.set(12, 14, 'moss.3'); c.set(13, 14, 'moss.4'); c.set(7, 16, 'moss.3');
  // barrow
  box3q(c, 21, 14, 9, 1, 4, { ramp: 'wood' });
  shadeBlob(c, Mask.ellipse(32, 24, 23, 13.5, 2.5, 1.5), { ramp: 'stone', from: 2, to: 4 });
  shadeBlob(c, Mask.ellipse(32, 24, 29.5, 20.5, 2, 2), { ramp: 'wood', from: 0, to: 2 });
  c.line(21, 18, 18, 22, 'wood.3');
  // flag on a stick
  c.vline(4, 6, 20, 'wood.3');
  c.rect(5, 6, 5, 3, 'vermilion.3'); c.hline(5, 9, 8, 'vermilion.1'); c.set(10, 7, 'vermilion.2');
  outline(c, {});
}

function plotStake(c: C, sold: boolean): void {
  c.vline(7, 6, 23, 'wood.3'); c.vline(8, 6, 23, 'wood.1');
  c.set(7, 23, 'wood.2');
  // tag (paper, tied with red cord)
  box3q(c, 3, 4, 10, 0, 8, { ramp: 'paper', steps: [4, 4, 4, 3, 2] });
  c.set(7, 3, 'vermilion.3'); c.set(8, 3, 'vermilion.2');
  if (sold) {
    for (const [x, y] of [[6, 6], [7, 6], [8, 6], [5, 7], [9, 7], [5, 8], [9, 8], [6, 9], [7, 9], [8, 9]] as const) c.set(x, y, 'vermilion.2');
    c.set(7, 7, 'vermilion.3'); c.set(7, 8, 'vermilion.3');
  } else {
    c.hline(5, 10, 6, 'ink.2'); c.hline(5, 8, 8, 'ink.2'); c.hline(5, 9, 10, 'ink.2');
  }
  outline(c, {});
}

function stoneToad(c: C): void {
  // low rounded toad body, broad head, heavy lids, a wide smile; moss and a carved spiral on its back
  const haunchL = Mask.ellipse(24, 20, 5, 15.5, 4, 3.4), haunchR = Mask.ellipse(24, 20, 19, 15.5, 4, 3.4);
  const body = Mask.ellipse(24, 20, 12, 12.5, 9.5, 6.5);
  shadeBlob(c, haunchL.union(haunchR), { ramp: 'stone', from: 1, to: 4 });
  shadeBlob(c, body, { ramp: 'stone', from: 1, to: 5 });
  // eyes: domes with heavy lids
  for (const x of [7, 17]) {
    shadeBlob(c, Mask.ellipse(24, 20, x, 7.5, 2.6, 2.2), { ramp: 'stone', from: 2, to: 5 });
    c.hline(x - 1, x + 1, 8, 'stone.1'); c.hline(x - 1, x + 1, 7, 'stone.4');
  }
  // smile
  c.line(5, 13, 8, 14, 'stone.1'); c.hline(8, 15, 14, 'stone.1'); c.line(15, 14, 18, 13, 'stone.1');
  c.hline(9, 14, 15, 'stone.3');
  // front feet
  for (const x of [8, 15]) { c.hline(x - 1, x + 1, 19, 'stone.2'); c.set(x - 1, 18, 'stone.3'); }
  // moss cap on the back + a carved spiral
  for (const [x, y] of [[10, 6], [11, 6], [12, 6], [13, 6], [11, 5], [12, 5], [9, 7], [14, 7], [4, 13], [20, 13]] as const) c.set(x, y, (x + y) % 2 ? 'moss.3' : 'moss.4');
  for (const [x, y] of [[12, 10], [13, 10], [13, 11], [12, 11], [11, 11], [11, 10], [11, 9], [12, 9], [13, 9], [14, 9]] as const) c.set(x, y, 'stone.2');
  c.set(12, 10, 'stone.4');
  outline(c, {});
}

const anim2 = { idle: { frames: [0, 1], fps: 2 } };
export default [
  sheet({ id: 'obj.struct.scaffold_s', w: 32, h: 44, frames: 2, anims: anim2, meta: { shadow: 'cast' }, draw: (c, f) => scaffold(c, f, 's') }),
  sheet({ id: 'obj.struct.scaffold_m', w: 48, h: 56, frames: 2, anims: anim2, meta: { shadow: 'cast' }, draw: (c, f) => scaffold(c, f, 'm') }),
  sheet({ id: 'obj.struct.scaffold_l', w: 64, h: 68, frames: 2, anims: anim2, meta: { shadow: 'cast' }, draw: (c, f) => scaffold(c, f, 'l') }),
  sheet({ id: 'obj.struct.rubble_clearing', w: 32, h: 24, frames: 1, meta: { shadow: 'blob' }, draw: rubble }),
  sheet({ id: 'obj.struct.plot_stake', w: 16, h: 24, frames: 2, anims: { plot: { frames: [0], fps: 1 }, sold: { frames: [1], fps: 1 } }, meta: { shadow: 'cast' }, draw: (c, f) => plotStake(c, f === 1) }),
  sheet({ id: 'obj.struct.stone_toad', w: 24, h: 20, frames: 1, meta: { shadow: 'blob' }, draw: stoneToad }),
];
