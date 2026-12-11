/**
 * GOLDEN REFERENCE — a 24x32 villager/farmer in four facings (frames: down, up, left, right).
 * Proportions: body ~14x26, slightly large head (12 px), feet at the bottom row, anchor bottom-centre.
 * Built from PARTS (masks painted back to front). The right facing mirrors the left GEOMETRY and then shades it, so
 * the light still comes from the upper-left (never flip a finished shaded sprite).
 * Jacket uses the dyeable `cloth` ramp: preview with `--row dye.indigo` etc.
 */
import { Mask, PixelCanvas, contactLine, outline, shadeBlob, sheet, type Ink } from '@/art/kit';

type Facing = 'down' | 'up' | 'left' | 'right';
interface Part { m: Mask; ramp: string | Ink[]; from?: number; to?: number; flat?: number }
interface Look { hair: string; skin: string }
const LOOK: Look = { hair: 'hair_chestnut', skin: 'skin2' };
const W = 24, H = 32;

const E = (cx: number, cy: number, rx: number, ry: number): Mask => Mask.ellipse(W, H, cx, cy, rx, ry);
const R = (x: number, y: number, w: number, h: number): Mask => Mask.rect(W, H, x, y, w, h);

/** Geometry for one facing (left is canonical for profiles). */
function build(f: Facing): { parts: Part[]; details: Array<[number, number, Ink]> } {
  const { hair, skin } = LOOK;
  const parts: Part[] = [];
  const details: Array<[number, number, Ink]> = [];
  const side = f === 'left' || f === 'right';
  // --- legs and shoes
  if (!side) {
    parts.push({ m: R(8, 25, 4, 5), ramp: 'slate', from: 1, to: 3 }, { m: R(12, 25, 4, 5), ramp: 'slate', from: 1, to: 3 });
    parts.push({ m: R(7, 30, 5, 2), ramp: 'wood', from: 1, to: 2 }, { m: R(12, 30, 5, 2), ramp: 'wood', from: 1, to: 2 });
  } else {
    parts.push({ m: R(12, 25, 4, 5), ramp: 'slate', from: 0, to: 2 }, { m: R(9, 25, 4, 5), ramp: 'slate', from: 1, to: 3 });
    parts.push({ m: R(11, 30, 5, 2), ramp: 'wood', from: 0, to: 1 }, { m: R(7, 30, 6, 2), ramp: 'wood', from: 1, to: 2 });
  }
  // --- torso (jacket) and arms
  if (!side) {
    const torso = R(7, 18, 10, 8).union(R(6, 19, 12, 6));
    parts.push({ m: R(4, 19, 3, 6).union(R(5, 18, 2, 1)), ramp: 'cloth', from: 1, to: 3 }); // left sleeve
    parts.push({ m: R(17, 19, 3, 6).union(R(17, 18, 2, 1)), ramp: 'cloth', from: 0, to: 2 }); // right sleeve (shade side)
    parts.push({ m: torso, ramp: 'cloth', from: 1, to: 4, flat: 1 });
    parts.push({ m: E(5.5, 25.5, 1.6, 1.4), ramp: skin, from: 1, to: 3 }, { m: E(18.5, 25.5, 1.6, 1.4), ramp: skin, from: 0, to: 2 });
  } else {
    parts.push({ m: R(8, 18, 9, 8).union(R(9, 17, 7, 1)), ramp: 'cloth', from: 1, to: 4, flat: 1 });
    parts.push({ m: R(11, 19, 2, 6).union(R(12, 20, 1, 4)), ramp: 'cloth', from: 1, to: 3 }); // near arm
    parts.push({ m: E(12.5, 25.5, 1.6, 1.4), ramp: skin, from: 1, to: 3 });
  }
  // --- head
  if (f === 'down') {
    parts.push({ m: E(12, 11.5, 6.6, 6.2), ramp: hair, from: 0, to: 2 });
    parts.push({ m: E(12, 13.6, 5, 4.4).subtract(R(0, 0, W, 10)), ramp: skin, from: 1, to: 3, flat: 0.5 });
  } else if (f === 'up') {
    parts.push({ m: E(12, 11.5, 6.6, 6.2).union(R(8, 16, 8, 2)), ramp: hair, from: 0, to: 2 });
  } else {
    parts.push({ m: E(12.3, 11.5, 5.9, 6.1).union(R(14, 15, 3, 3)), ramp: hair, from: 0, to: 2 });
    parts.push({ m: E(9.8, 13.6, 4.2, 4.3).subtract(R(0, 0, W, 10)).union(R(5, 13, 1, 2)), ramp: skin, from: 1, to: 3, flat: 0.5 });
  }
  // --- details (eyes, mouth, fringe, sash, collar)
  const sash: Ink = 'vermilion.2', sashD: Ink = 'vermilion.1';
  if (f === 'down') {
    details.push([9, 13, 'ink.0'], [9, 14, 'ink.0'], [14, 13, 'ink.0'], [14, 14, 'ink.0']);
    details.push([8, 15, 'blossom.2'], [15, 15, `${skin}.1`], [12, 16, `${skin}.1`]);
    // fringe: jagged hair edge over the forehead
    for (const [x, y] of [[7, 10], [8, 10], [9, 10], [10, 10], [11, 10], [13, 10], [14, 10], [15, 10], [16, 10], [8, 11], [9, 11], [12, 11], [15, 11], [16, 11], [7, 11], [7, 12], [16, 12]] as const)
      details.push([x, y, x < 12 ? `${hair}.1` : `${hair}.0`]);
    details.push([9, 8, `${hair}.2`], [10, 7, `${hair}.2`], [11, 7, `${hair}.2`], [8, 9, `${hair}.2`]); // shine
    // bob: strands falling past the cheeks
    details.push([6, 15, `${hair}.1`], [6, 16, `${hair}.0`], [7, 16, `${hair}.1`], [17, 15, `${hair}.0`], [17, 16, `${hair}.0`], [16, 16, `${hair}.0`]);
    details.push([11, 18, `${skin}.2`], [12, 18, `${skin}.1`], [11, 19, 'cloth.4'], [12, 19, 'cloth.2']); // collar V
    for (let x = 7; x < 17; x++) details.push([x, 23, x < 12 ? sash : sashD]);
    details.push([12, 24, sashD], [12, 20, 'cloth.1'], [12, 21, 'cloth.1'], [12, 22, 'cloth.1']); // front seam
  } else if (f === 'up') {
    details.push([9, 8, `${hair}.2`], [10, 7, `${hair}.2`], [11, 7, `${hair}.2`], [8, 9, `${hair}.2`]);
    details.push([10, 17, `${hair}.0`], [13, 17, `${hair}.0`], [12, 15, `${hair}.0`], [12, 16, `${hair}.0`]); // nape + parting
    for (let x = 7; x < 17; x++) details.push([x, 23, x < 12 ? sash : sashD]);
    details.push([11, 24, sash], [13, 24, sashD], [12, 24, 'vermilion.3']); // knot at the back
  } else {
    details.push([7, 13, 'ink.0'], [7, 14, 'ink.0'], [6, 16, `${skin}.1`], [8, 15, 'blossom.2']);
    details.push([11, 14, `${skin}.1`]); // ear
    for (const [x, y] of [[6, 10], [7, 10], [8, 10], [9, 10], [10, 10], [6, 11], [7, 11], [10, 11], [11, 11], [12, 11], [12, 12], [12, 13], [13, 12]] as const)
      details.push([x, y, `${hair}.1`]);
    details.push([9, 7, `${hair}.2`], [10, 7, `${hair}.2`], [8, 8, `${hair}.2`]);
    for (let x = 8; x < 17; x++) details.push([x, 23, x < 12 ? sash : sashD]);
  }
  return { parts, details };
}

function drawFacing(c: PixelCanvas, f: Facing): void {
  const flip = f === 'right';
  const { parts, details } = build(flip ? 'left' : f);
  const done: Mask[] = [];
  for (const p of parts) {
    const m = flip ? p.m.flipX() : p.m;
    shadeBlob(c, m, { ramp: p.ramp, from: p.from, to: p.to, flat: p.flat, ambient: 0.28 });
    // separate overlapping parts of the same material with a dark contact line
    for (const prev of done) contactLine(c, m, prev, -1);
    done.push(m);
  }
  for (const [x, y, col] of details) c.set(flip ? W - 1 - x : x, y, col);
  outline(c, {});
}

const FACINGS: Facing[] = ['down', 'up', 'left', 'right'];
export default [
  sheet({
    id: 'ref.char.player', w: W, h: H, frames: 4,
    anims: { idle_down: { frames: [0], fps: 2 }, idle_up: { frames: [1], fps: 2 }, idle_left: { frames: [2], fps: 2 }, idle_right: { frames: [3], fps: 2 } },
    meta: { shadow: 'blob', facings: FACINGS },
    draw: (c, f) => drawFacing(c, FACINGS[f]),
  }),
];
