/**
 * Decor objects: pebbles, fallen leaves, twigs, mushroom ring, snow drift, puddle, lily pads, stepping stones.
 * Bottom-centre anchor. Upright solid things get the coloured outline; flat decals (leaves, puddle, lily pads)
 * do not, and carry `meta.layer: 'detail'` as a hint to draw them under the y-sorted layer.
 */
import { Mask, PixelCanvas, hash3, outline, ramp, rng, sheet, sprite, type Ink } from '@/art/kit';

/** Small ¾ pebble: lit top face, darker south face. */
function pebble(c: PixelCanvas, x: number, y: number, w: number, h: number, rampName = 'stone'): void {
  const rp = ramp(rampName), top = rp.length - 1;
  const m = new Mask(c.w, c.h).addEllipse(x + w / 2, y + h / 2, w / 2, h / 2);
  m.each((px, py) => {
    const u = (px + 0.5 - x) / w, v = (py + 0.5 - y) / h;
    let s = v < 0.6 ? (u < 0.45 ? 4 : 3) : u < 0.35 ? 3 : 2;
    if (v > 0.82) s = Math.max(0, s - 1);
    c.set(px, py, rp[Math.min(top, s)]);
  });
  if (w >= 3 && h >= 3) c.set(Math.floor(x + w * 0.3), Math.floor(y + h * 0.3), rp[top]);
}

function pebbles(c: PixelCanvas, set: Array<[number, number, number, number, string?]>): void {
  for (const [x, y, w, h, r] of set) pebble(c, x, y, w, h, r);
  outline(c);
}

/** Leaf: a 3x2 lens with a dark vein end. */
const LEAF: Array<[Ink, Ink, Ink]> = [['autumn.4', 'autumn.3', 'autumn.1'], ['autumn.5', 'autumn.4', 'autumn.2'], ['autumn.3', 'autumn.2', 'autumn.0'], ['straw.3', 'straw.2', 'straw.0']];

function fallenLeaves(c: PixelCanvas): void {
  const R = rng('leaves');
  const spots: Array<[number, number]> = [[2, 5], [6, 3], [10, 6], [13, 2], [8, 8], [4, 9], [15, 8]];
  for (const [x, y] of spots) {
    const [a, b, d] = R.pick(LEAF);
    if (R.chance(0.5)) { c.set(x, y, a); c.set(x + 1, y, a); c.set(x + 2, y, b); c.set(x + 1, y + 1, b); c.set(x + 2, y + 1, d); }
    else { c.set(x, y + 1, a); c.set(x + 1, y, a); c.set(x + 1, y + 1, b); c.set(x + 2, y, b); c.set(x + 2, y - 1, d); }
  }
}

function twigs(c: PixelCanvas): void {
  c.line(1, 6, 14, 3, 'wood.2');
  c.line(1, 7, 14, 4, 'wood.0');
  c.line(8, 5, 11, 1, 'wood.2'); c.set(11, 0, 'wood.3');
  c.line(4, 2, 10, 7, 'wood.3'); c.line(4, 3, 10, 8, 'wood.1');
  c.set(2, 6, 'wood.3'); c.set(3, 5, 'wood.3');
  c.set(13, 3, 'leaf.3'); c.set(14, 2, 'leaf.4');
}

/** One mushroom: domed cap (tan with cream flecks, or russet), pale stem, lit from the upper left. */
function mushroom(c: PixelCanvas, x: number, y: number, big: boolean, russet: boolean): void {
  const cap = russet ? ['clay.0', 'clay.1', 'clay.2', 'clay.3'] : ['earth.2', 'earth.3', 'earth.4', 'earth.5'];
  c.set(x, y, 'paper.2'); c.set(x + 1, y, 'paper.1'); c.set(x, y - 1, 'paper.3'); c.set(x + 1, y - 1, 'paper.1');
  const rows = big ? ['.lmm.', 'lmmmd', 'ddddk'] : ['lm.', 'mmd', 'ddk'].map((r) => '.' + r);
  const ox = x - (big ? 1 : 0) - 1, oy = y - 1 - rows.length;
  rows.forEach((r, j) => [...r].forEach((ch, i) => {
    if (ch === '.') return;
    c.set(ox + i, oy + j, ch === 'l' ? cap[3] : ch === 'm' ? cap[2] : ch === 'd' ? cap[1] : cap[0]);
  }));
  if (!russet) c.set(ox + 2, oy + 1, 'paper.3');
}

function mushroomRing(c: PixelCanvas): void {
  // the ring itself: a faint darker, lusher circle of grass
  const ring = new Mask(c.w, c.h).addEllipse(16, 11, 13, 6).subtract(new Mask(c.w, c.h).addEllipse(16, 11, 11, 4.4));
  ring.each((x, y) => { if (hash3(x, y, 2) < 0.55) c.set(x, y, hash3(x, y, 3) < 0.6 ? 'grass.2' : 'grass.4'); });
  const pts = 7;
  const shapes: Array<[number, number, boolean, boolean]> = [];
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2 + 0.5;
    shapes.push([Math.round(15 + Math.cos(a) * 12), Math.round(11 + Math.sin(a) * 5.2) + 2, hash3(i, 0, 5) < 0.45, i === 2 || i === 5]);
  }
  shapes.sort((a, b) => a[1] - b[1]);
  const caps = new PixelCanvas(c.w, c.h);
  for (const [x, y, big, r] of shapes) mushroom(caps, x, y, big, r);
  outline(caps, { lit: 1 });
  c.blit(caps, 0, 0);
}

function snowDrift(c: PixelCanvas): void {
  const m = new Mask(c.w, c.h).addEllipse(10, 9, 9, 4.5).addEllipse(16, 9.5, 7, 3.4).addEllipse(7, 10, 6, 2.6);
  m.each((x, y) => {
    const top = !m.has(x, y - 1), bot = !m.has(x, y + 1) || !m.has(x, y + 2);
    const u = x / c.w;
    c.set(x, y, top ? (u < 0.6 ? 'snow.3' : 'snow.2') : bot ? (u < 0.3 ? 'snow.1' : 'snow.0') : u > 0.7 ? 'snow.1' : 'snow.2');
  });
  c.set(6, 6, 'snow.3'); c.set(7, 6, 'white');
}

/** Rain puddle, 3 frames: still, small ring, wide ring (anim 'ripple'). */
function puddle(c: PixelCanvas, f: number): void {
  const m = new Mask(c.w, c.h).addEllipse(12, 6, 10.5, 4.5).addEllipse(7, 7, 6, 3.5);
  // wet earth rim, then water with a darker inner top (bank shade) and a sky reflection streak
  m.grow(1).subtract(m).each((x, y) => c.set(x, y, y < 6 ? 'earth.1' : 'earth.2'));
  m.each((x, y) => c.set(x, y, !m.has(x, y - 1) || !m.has(x, y - 2) ? 'water.1' : 'water.2'));
  for (const [x, y] of [[6, 5], [7, 5], [8, 5], [10, 4], [11, 4], [16, 7], [17, 7]] as const) c.set(x, y, 'sky.2');
  c.set(9, 5, 'sky.3');
  if (f > 0) {
    const r = f === 1 ? 2.2 : 4;
    const ring = new Mask(c.w, c.h).addEllipse(14, 6.5, r, r * 0.5).subtract(new Mask(c.w, c.h).addEllipse(14, 6.5, r - 1, Math.max(0.1, r * 0.5 - 1)));
    ring.intersect(m).each((x, y) => c.set(x, y, f === 1 ? 'water.4' : 'water.3'));
  }
}

/** Lily pads: notched discs with a dark rim, lit upper-left; optionally one flower. */
function lilyPads(c: PixelCanvas, flower: boolean): void {
  const pads: Array<[number, number, number]> = [[6, 7, 4], [14, 5, 3.2], [15, 10, 2.6]];
  for (const [cx, cy, r] of pads) {
    const m = new Mask(c.w, c.h).addEllipse(cx, cy, r, r * 0.62);
    const notch = (x: number, y: number): boolean => x >= cx && Math.abs(y + 0.5 - cy) < 0.8 + (x - cx) * 0.15;
    m.each((x, y) => {
      if (notch(x, y)) return;
      const u = (x + 0.5 - cx) / r, v = (y + 0.5 - cy) / (r * 0.62);
      const edge = !m.has(x, y + 1) || !m.has(x + 1, y);
      c.set(x, y, edge && u + v > 0 ? 'moss.1' : u + v < -0.6 ? 'moss.4' : u + v < 0.3 ? 'moss.3' : 'moss.2');
    });
    c.set(Math.round(cx - r * 0.4), Math.round(cy - 1), 'moss.5');
  }
  if (flower) {
    const x = 6, y = 5;
    for (const [dx, dy, k] of [[0, -2, 'blossom.5'], [-1, -1, 'blossom.4'], [0, -1, 'blossom.5'], [1, -1, 'blossom.4'], [-2, 0, 'blossom.4'], [-1, 0, 'blossom.3'], [0, 0, 'straw.4'], [1, 0, 'blossom.3'], [2, 0, 'blossom.2'], [-1, 1, 'blossom.2'], [0, 1, 'blossom.2'], [1, 1, 'blossom.1']] as const) c.set(x + dx, y + dy, k);
  }
}

/** Three flat stepping stones on a diagonal, mossy tops, thin south faces. */
function steppingStones(c: PixelCanvas): void {
  const stones: Array<[number, number, number, number]> = [[3, 9, 9, 5], [13, 6, 8, 4.5], [22, 2, 8, 4.5]];
  for (const [x, y, w, h] of stones) {
    const top = new Mask(c.w, c.h).addEllipse(x + w / 2, y + h / 2, w / 2, h / 2);
    const face = top.shift(0, 2).subtract(top);
    face.each((px, py) => c.set(px, py, px < x + w * 0.3 ? 'stone.2' : 'stone.1'));
    top.each((px, py) => {
      const u = (px + 0.5 - x) / w, v = (py + 0.5 - y) / h;
      c.set(px, py, u + v < 0.7 ? 'stone.5' : u + v < 1.3 ? 'stone.4' : 'stone.3');
    });
    c.set(x + Math.floor(w * 0.6), y + Math.floor(h * 0.6), 'moss.3');
    c.set(x + Math.floor(w * 0.6) + 1, y + Math.floor(h * 0.6), 'moss.2');
  }
  outline(c);
}

export default [
  sprite({ id: 'decor.pebbles.a', w: 14, h: 8, meta: { shadow: 'none' }, draw: (c) => pebbles(c, [[1, 2, 5, 4], [6, 3, 4, 3], [9, 1, 3, 3]]) }),
  sprite({ id: 'decor.pebbles.b', w: 14, h: 9, meta: { shadow: 'none' }, draw: (c) => pebbles(c, [[2, 2, 7, 5], [8, 4, 4, 3, 'slate']]) }),
  sprite({ id: 'decor.pebbles.c', w: 16, h: 8, meta: { shadow: 'none' }, draw: (c) => pebbles(c, [[1, 3, 3, 3], [5, 1, 3, 2], [7, 4, 3, 3, 'slate'], [11, 2, 3, 3], [13, 5, 2, 2]]) }),
  sprite({ id: 'decor.fallen_leaves', w: 18, h: 11, meta: { shadow: 'none', layer: 'detail' }, draw: fallenLeaves }),
  sprite({ id: 'decor.twigs', w: 16, h: 9, meta: { shadow: 'none', layer: 'detail' }, draw: twigs }),
  sprite({ id: 'decor.mushroom_ring', w: 32, h: 22, meta: { shadow: 'none', seasonal: true }, draw: mushroomRing }),
  sprite({ id: 'decor.snow_drift', w: 24, h: 13, meta: { shadow: 'none' }, draw: snowDrift }),
  sheet({ id: 'decor.puddle', w: 24, h: 12, frames: 3, anims: { ripple: { frames: [0, 0, 1, 2], fps: 6 } }, meta: { shadow: 'none', layer: 'detail' }, draw: puddle }),
  sprite({ id: 'decor.lily_pads', w: 20, h: 13, meta: { seasonal: true, shadow: 'none', layer: 'detail' }, draw: (c) => lilyPads(c, false) }),
  sprite({ id: 'decor.lily_pads.flower', w: 20, h: 13, meta: { seasonal: true, shadow: 'none', layer: 'detail' }, draw: (c) => lilyPads(c, true) }),
  sprite({ id: 'decor.stepping_stones', w: 32, h: 16, meta: { shadow: 'none', layer: 'detail' }, draw: steppingStones }),
];
