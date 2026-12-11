/**
 * Shop fittings: goods shelves (seeds, jars, teaware, cloth, remedies), tool rack, fish on ice, barrels, crates,
 * sacks, scales, display table, hanging herbs, tea chest, tasting counter (connects E/W), display cases (archive),
 * apothecary drawer wall, mortar table, big storage crock.
 */
import { Mask, sheet, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { dots, fill, fw, h3, jar, leg, obj, objSheet, topGrain, woodBox } from './lib';

// ---------------------------------------------------------------------------------------------- shelf units

type Goods = (c: PixelCanvas, x0: number, x1: number, by: number, shelf: number) => void;

/** Open shelf unit (2 wide, 3 shelves) in light wood; `goods` fills each shelf (bottom y = by). */
function shelfUnit(c: PixelCanvas, goods: Goods, ramp = 'wood'): void {
  const x = 1, W = 32, by = c.h - 2, H = 36, top = by - H + 1;
  fill(c, x, top, W, 3, (i, j) => (j === 0 ? `${ramp}.4` : j === 2 ? `${ramp}.1` : i < 20 ? `${ramp}.3` : `${ramp}.2`));
  fill(c, x, top + 3, W, H - 3, (i) => (i < 2 ? (i === 0 ? `${ramp}.3` : `${ramp}.2`) : i >= W - 2 ? `${ramp}.1` : `${ramp}.0`));
  const step = 10;
  for (let s = 0; s < 3; s++) {
    const sy = top + 3 + step * (s + 1) - 1;
    c.hline(x + 2, x + W - 3, sy, `${ramp}.3`); c.hline(x + 2, x + W - 3, sy + 1, `${ramp}.1`);
    goods(c, x + 2, x + W - 3, sy - 1, s);
  }
  fill(c, x, by - 1, W, 2, (_i, j) => (j === 0 ? `${ramp}.2` : `${ramp}.0`));
}

const seedPackets: Goods = (c, x0, x1, by, s) => {
  const art = ['tea.4', 'autumn.3', 'blossom.3', 'straw.3', 'vermilion.3', 'leaf.4', 'plum.3'];
  for (let x = x0 + 1, k = 0; x + 4 <= x1; x += 5, k++) {
    fill(c, x, by - 5, 4, 6, (i, j) => (j === 0 ? 'paper.4' : i === 3 ? 'paper.2' : j === 5 ? 'paper.1' : 'paper.3'));
    const col = art[(k + s * 3) % art.length];
    dots(c, [[x + 1, by - 3], [x + 2, by - 3], [x + 1, by - 2]], col);
    c.set(x + 2, by - 2, col.replace(/\.(\d)/, (_m, d) => `.${Math.max(0, Number(d) - 2)}`));
  }
};
const jarsGoods: Goods = (c, x0, x1, by, s) => {
  const ramps = ['clay', 'slate', 'clay', 'moss', 'clay'];
  let x = x0 + 3;
  for (let k = 0; x + 3 <= x1; k++) {
    const w = (k + s) % 3 === 0 ? 6 : 4, h = w === 6 ? 7 : 5;
    jar(c, x + w / 2 - 0.5, by + 1, w, h, ramps[(k + s) % ramps.length], (k + s) % 2 ? 'wood' : null);
    x += w + 1;
  }
};
const teawareGoods: Goods = (c, x0, x1, by, s) => {
  for (let x = x0 + 1, k = 0; x + 4 <= x1; k++) {
    if ((k + s) % 3 === 0) { // teapot
      jar(c, x + 3, by + 1, 6, 5, s === 1 ? 'slate' : 'clay', null);
      c.set(x - 1, by - 3, s === 1 ? 'slate.2' : 'clay.2'); c.hline(x + 2, x + 3, by - 5, s === 1 ? 'slate.3' : 'clay.3');
      x += 8;
    } else { // stacked cups
      fill(c, x, by - 2, 4, 3, (i, j) => (j === 0 ? 'snow.3' : i === 3 ? 'snow.0' : (s === 2 ? 'moss.4' : 'snow.2')));
      if (k % 2) fill(c, x, by - 5, 4, 3, (i, j) => (j === 0 ? 'snow.3' : i === 3 ? 'snow.0' : 'indigo.3'));
      x += 5;
    }
  }
};
const clothGoods: Goods = (c, x0, x1, by, s) => {
  const ramps = ['indigo', 'vermilion', 'plum', 'straw', 'tea', 'cloth', 'paper'];
  // folded cloth stacked in piles: each fold a 7 px band with a lit top edge and a dark fold line
  for (let x = x0, k = 0; x + 6 <= x1 + 1; x += 7, k++) {
    const layers = 2 + ((k + s) % 2);
    for (let r = 0; r < layers; r++) {
      const ramp = ramps[(k * 3 + r + s * 2) % ramps.length], n = ramp === 'tea' ? 6 : 5;
      fill(c, x, by - 1 - r * 3 - 1, 6, 2, (i, j) => (j === 0 ? `${ramp}.${n - 2}` : i === 5 ? `${ramp}.${n - 5}` : `${ramp}.${n - 3}`));
      c.hline(x, x + 5, by - r * 3, `${ramp}.${n - 5}`);
    }
  }
};
const remedyGoods: Goods = (c, x0, x1, by, s) => {
  for (let x = x0 + 1, k = 0; x + 3 <= x1; k++) {
    const t = (k + s * 2) % 4;
    if (t === 0) { // little glass bottle with a cork
      fill(c, x, by - 4, 3, 5, (i, j) => (j === 0 ? 'wood.3' : i === 0 ? 'water.4' : 'water.2'));
      x += 4;
    } else if (t === 1) { // paper packet tied with string
      fill(c, x, by - 3, 4, 4, (i, j) => (j === 0 || i === 0 ? 'paper.4' : 'paper.2'));
      c.vline(x + 2, by - 3, by, 'vermilion.2');
      x += 5;
    } else if (t === 2) { // herb jar
      jar(c, x + 2, by + 1, 4, 5, 'moss', 'wood');
      x += 5;
    } else { // dried root bundle
      dots(c, [[x, by], [x + 1, by - 1], [x + 2, by], [x + 1, by - 2], [x + 1, by - 3]], 'earth.4');
      x += 4;
    }
  }
};

// ---------------------------------------------------------------------------------------------- tool rack, fish

function toolRack(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2, top = by - 30;
  // backing board on two feet, a peg rail along the top
  fill(c, x, top, W, 28, (i, j) => (j === 0 ? 'wood.4' : j === 27 ? 'wood.0' : i === 0 ? 'wood.3' : i === W - 1 ? 'wood.0' : i % 8 === 7 ? 'wood.1' : 'wood.2'));
  fill(c, x, top + 3, W, 2, (_i, j) => (j === 0 ? 'wood.4' : 'wood.1'));
  leg(c, x + 2, by - 2, 3, 3, 'wood', 1); leg(c, x + W - 5, by - 2, 3, 3, 'wood', 0);
  const handle = (hx: number, y0: number, y1: number): void => { c.vline(hx, y0, y1, 'wood.4'); c.vline(hx + 1, y0, y1, 'wood.3'); c.set(hx, y0 - 1, 'iron.3'); };
  // hoe: handle + flat blade at the bottom
  handle(x + 4, top + 5, by - 7); fill(c, x + 2, by - 7, 6, 3, (i, j) => (j === 0 ? 'iron.3' : i > 3 ? 'iron.0' : 'iron.2'));
  // rake: handle + toothed head
  handle(x + 11, top + 5, by - 8); fill(c, x + 8, by - 8, 8, 1, () => 'iron.3');
  for (let i = 0; i < 8; i += 2) { c.set(x + 8 + i, by - 7, 'iron.1'); c.set(x + 8 + i, by - 6, 'iron.1'); }
  // sickle: short handle, curved blade
  handle(x + 18, top + 6, top + 12);
  dots(c, [[x + 19, top + 13], [x + 20, top + 14], [x + 21, top + 15], [x + 21, top + 16], [x + 20, top + 17], [x + 19, top + 17]], 'iron.3');
  dots(c, [[x + 20, top + 13], [x + 21, top + 14], [x + 22, top + 15], [x + 22, top + 16]], 'iron.1');
  // saw: wooden grip + rectangular blade
  fill(c, x + 24, top + 6, 4, 3, (i, j) => (j === 0 ? 'wood.4' : i === 3 ? 'wood.1' : 'wood.3'));
  fill(c, x + 24, top + 9, 5, 12, (i, j) => (i === 0 ? 'iron.3' : i === 4 ? (j % 2 ? 'iron.0' : 'iron.1') : 'iron.2'));
  // mallet resting on the foot rail
  fill(c, x + 17, by - 9, 6, 4, (i, j) => (j === 0 ? 'wood.4' : i === 5 ? 'wood.1' : 'wood.3'));
  c.vline(x + 19, by - 18, by - 10, 'wood.4');
}

function fishOnIce(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  leg(c, x + 2, by - 6, 7, 2, 'wood', 1); leg(c, x + W - 4, by - 6, 7, 2, 'wood', 0);
  // trough: wooden front, ice bed seen from above
  fill(c, x, by - 17, W, 10, (i, j) => (j === 0 ? 'wood.4' : i === 0 ? 'wood.3' : j === 9 ? 'wood.1' : i === W - 1 ? 'wood.1' : 'wood.3'));
  fill(c, x + 2, by - 16, W - 4, 6, (i, j) => ((i * 3 + j * 5) % 7 === 0 ? 'snow.3' : j === 0 ? 'mist.1' : (i + j) % 3 === 0 ? 'mist.4' : 'mist.3'));
  fill(c, x, by - 8, W, 3, (_i, j) => (j === 0 ? 'wood.2' : 'wood.1'));
  // fish laid diagonally
  const fish = (fx: number, fy: number, ramp: string): void => {
    const t = ramp === 'sky' ? 1 : 0;
    for (let i = 0; i < 7; i++) { c.set(fx + i, fy, `${ramp}.${(i < 3 ? 4 : 3) - t}`); c.set(fx + i, fy + 1, `${ramp}.${(i < 5 ? 2 : 1) - t}`); }
    dots(c, [[fx + 7, fy - 1], [fx + 7, fy + 2], [fx + 8, fy - 1], [fx + 8, fy + 2]], `${ramp}.2`);
    c.set(fx + 1, fy, 'ink.0');
  };
  fish(x + 3, by - 15, 'water'); fish(x + 12, by - 13, 'sky'); fish(x + 21, by - 15, 'water');
  dots(c, [[x + 9, by - 12], [x + 19, by - 14]], 'tea.4'); // garnish leaves
}

// ---------------------------------------------------------------------------------------------- containers

function barrel(c: PixelCanvas): void {
  const cx = 9, by = c.h - 2, w = 12, x = cx - 6;
  for (let y = by - 15; y <= by; y++) {
    const bulge = y > by - 12 && y < by - 2 ? 1 : 0;
    for (let i = -bulge; i < w + bulge; i++) {
      const u = (i + 0.5 - w / 2) / (w / 2 + bulge);
      const stave = (i + 1) % 3 === 0;
      c.set(x + i, y, u < -0.5 ? 'wood.4' : u < 0.2 ? (stave ? 'wood.2' : 'wood.3') : u < 0.6 ? 'wood.2' : 'wood.1');
    }
  }
  for (const hy of [by - 13, by - 3]) c.hline(x - 1, x + w, hy, 'iron.1');
  for (const hy of [by - 13, by - 3]) c.set(x, hy, 'iron.3');
  // lid (top face)
  const lid = new Mask(c.w, c.h).addEllipse(cx, by - 16, 6, 2);
  lid.each((px, py) => c.set(px, py, py < by - 16 ? 'wood.4' : 'wood.3'));
  c.hline(cx - 3, cx + 2, by - 16, 'wood.2');
}

function crate(c: PixelCanvas, by: number, x: number, w: number, h: number, goods: string | null): void {
  if (goods) for (let i = 1; i < w - 1; i += 2) { c.set(x + i, by - h - 1, `${goods}.3`); c.set(x + i + 1, by - h - 1, `${goods}.2`); c.set(x + i, by - h - 2, `${goods}.4`); }
  woodBox(c, x, by - h + 1, w, 3, h - 3, { steps: [4, 3, 3, 2, 1], grain: false });
  // slats and corner battens
  for (let j = by - h + 5; j < by; j += 3) c.hline(x + 1, x + w - 2, j, 'wood.1');
  c.vline(x, by - h + 4, by, 'wood.4'); c.vline(x + w - 1, by - h + 4, by, 'wood.0');
  if (!goods) c.hline(x + 1, x + w - 2, by - h + 2, 'wood.2');
}

function sack(c: PixelCanvas, cx: number, by: number, ramp: string, n: number, tied: boolean): void {
  const m = new Mask(c.w, c.h).addEllipse(cx, by - 5, 6, 5.5).addEllipse(cx, by - 9, 4.5, 4);
  m.each((x, y) => {
    const u = (x + 0.5 - cx) / 6, v = (y + 0.5 - (by - 6)) / 6;
    const l = -u * 0.7 - v * 0.6 + (h3(x, y >> 1, 2) - 0.5) * 0.25;
    c.set(x, y, `${ramp}.${l > 0.4 ? n - 1 : l > -0.2 ? n - 2 : l > -0.6 ? n - 3 : n - 4}`);
  });
  if (tied) { c.hline(cx - 2, cx + 2, by - 12, `${ramp}.${n - 4}`); dots(c, [[cx - 1, by - 14], [cx, by - 13], [cx + 1, by - 14]], `${ramp}.${n - 1}`); }
  else { fill(c, cx - 3, by - 13, 7, 2, (i, j) => (j === 0 ? 'paper.4' : (i % 2 ? 'paper.3' : 'paper.2'))); }
}

function scales(c: PixelCanvas): void {
  const cx = 9, by = c.h - 2;
  // small stand
  woodBox(c, cx - 6, by - 6, 13, 3, 4, { steps: [4, 3, 3, 2, 1], grain: false });
  // pillar + beam + pans
  c.vline(cx, by - 20, by - 7, 'straw.2'); c.vline(cx + 1, by - 20, by - 7, 'straw.0');
  c.hline(cx - 6, cx + 7, by - 20, 'straw.3'); c.set(cx, by - 21, 'straw.4');
  for (const px of [cx - 6, cx + 7]) {
    c.vline(px, by - 19, by - 15, 'straw.1');
    fill(c, px - 3, by - 14, 7, 2, (i, j) => (j === 0 ? 'straw.4' : i > 4 ? 'straw.0' : 'straw.2'));
  }
  dots(c, [[cx - 7, by - 15], [cx - 6, by - 15], [cx - 5, by - 15]], 'tea.4');
}

function displayTable(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  leg(c, x + 1, by - 6, 7, 2, 'wood', 1); leg(c, x + W - 3, by - 6, 7, 2, 'wood', 0);
  woodBox(c, x, by - 14, W, 6, 2, { steps: [4, 3, 3, 2, 1], grain: false });
  // cloth runner hanging over the front
  fill(c, x + 6, by - 14, 20, 10, (i, j) => (j === 9 ? (i % 2 ? 'indigo.1' : 0) : i === 0 ? 'indigo.3' : j > 5 ? 'indigo.1' : 'indigo.2'));
  // baskets of produce and a stack of bundles
  const basketAt = (bx: number, goods: string): void => {
    for (let i = 0; i < 7; i++) c.set(bx + i, by - 16, `${goods}.${i % 2 ? 3 : 4}`);
    for (let i = 1; i < 6; i++) c.set(bx + i, by - 17, `${goods}.3`);
    fill(c, bx, by - 15, 7, 3, (i, j) => (j === 0 ? 'straw.3' : (i + j) % 2 ? 'straw.1' : 'straw.2'));
  };
  basketAt(x + 2, 'autumn'); basketAt(x + 12, 'tea'); basketAt(x + 23, 'blossom');
}

function hangingHerbs(c: PixelCanvas): void {
  const x = 1, W = 32;
  // pole across the ceiling with bundles tied upside down
  fill(c, x, 2, W, 2, (_i, j) => (j === 0 ? 'wood.3' : 'wood.1'));
  dots(c, [[x, 0], [x, 1], [x + W - 1, 0], [x + W - 1, 1]], 'wood.1');
  const bundles: Array<[number, string, number]> = [[3, 'tea', 6], [9, 'straw', 5], [15, 'moss', 6], [21, 'earth', 6], [27, 'tea', 6]];
  for (const [bx, ramp, n] of bundles) {
    c.vline(x + bx, 4, 6, 'straw.1');
    c.hline(x + bx - 1, x + bx + 1, 7, 'vermilion.2'); // tie
    for (let j = 0; j < 9; j++) {
      const half = Math.min(3, 1 + (j >> 1)) - (j > 7 ? 1 : 0);
      for (let i = -half; i <= half; i++) {
        if (Math.abs(i) === half && h3(bx + i, j, 7) < 0.5) continue; // ragged leafy edge
        c.set(x + bx + i, 8 + j, `${ramp}.${i < 0 ? n - 2 : i > 0 ? n - 4 : n - 3}`);
      }
    }
  }
}

function teaChest(c: PixelCanvas): void {
  const x = 2, W = 14, by = c.h - 2;
  woodBox(c, x, by - 13, W, 4, 10, { steps: [4, 3, 3, 2, 1], grain: false });
  // paper label with a stamped mark, rope tie
  fill(c, x + 3, by - 8, 8, 6, (i, j) => (j === 0 || i === 0 ? 'paper.4' : i === 7 || j === 5 ? 'paper.1' : 'paper.3'));
  dots(c, [[x + 6, by - 6], [x + 7, by - 6], [x + 6, by - 5]], 'vermilion.2'); c.set(x + 7, by - 5, 'vermilion.3');
  c.hline(x + 4, x + 9, by - 4, 'ink.2');
  c.vline(x + 1, by - 13, by, 'straw.2'); c.hline(x, x + W - 1, by - 11, 'straw.1');
}

/** Dark lacquered tasting counter with a paper runner and tasting cups (connects E/W). */
function tastingCounter(c: PixelCanvas, e: boolean, w: boolean, m: number): void {
  const by = c.h - 2, top = by - 17;
  fill(c, 0, top, 16, 6, (_i, j) => (j === 0 ? 'wood.3' : 'wood.1'));
  fill(c, 0, top + 2, 16, 3, (i, j) => (j === 0 ? 'paper.4' : i % 8 === 7 ? 'paper.2' : 'paper.3'));
  fill(c, 0, top + 6, 16, 2, (_i, j) => (j === 0 ? 'wood.1' : 'wood.0'));
  fill(c, 0, top + 8, 16, 9, (i, j) => (j === 8 ? 'ink.0' : i % 8 === 7 ? 'ink.0' : j < 2 ? 'wood.1' : 'wood.0'));
  c.hline(0, 15, top + 10, 'vermilion.1');
  // cups: alternate tiles get a cup pair
  if (!(m & 1)) for (const cx of [3, 10]) fill(c, cx, top + 1, 3, 3, (i, j) => (j === 0 ? (i === 1 ? 'tea.3' : 'snow.3') : i === 2 ? 'snow.0' : 'snow.2'));
  if (!w) { c.vline(0, top, by, 'ink.0'); c.vline(1, top + 1, top + 5, 'wood.3'); }
  if (!e) { c.vline(15, top, by, 'ink.0'); }
  c.hline(0, 15, top - 1, 'wood.0'); c.hline(0, 15, by + 1, 'ink.0');
}

// ---------------------------------------------------------------------------------------------- archive & apothecary

/** Glass-topped display case. filled: relics on a cloth bed. */
function displayCase(c: PixelCanvas, filled: boolean): void {
  const x = 1, W = 32, by = c.h - 2;
  // base cabinet
  woodBox(c, x, by - 10, W, 0, 11, { steps: [4, 3, 3, 2, 1], grain: false });
  for (const dx of [x + 2, x + 17]) fill(c, dx, by - 8, 13, 6, (i, j) => (j === 0 || i === 0 ? 'wood.3' : i === 12 || j === 5 ? 'wood.1' : 'wood.2'));
  // glass box: frame + cloth bed + glass panes
  fill(c, x, by - 22, W, 12, (i, j) => (i === 0 || j === 0 ? 'wood.3' : i === W - 1 || j === 11 ? 'wood.1' : 0));
  fill(c, x + 1, by - 21, W - 2, 10, (_i, j) => (j < 4 ? 'plum.1' : 'plum.2'));
  if (filled) {
    // a bowl, a seal, a bird figure and a coin
    fill(c, x + 4, by - 16, 6, 3, (i, j) => (j === 0 ? 'clay.3' : i === 5 ? 'clay.0' : 'clay.2'));
    fill(c, x + 13, by - 17, 3, 4, (i, j) => (j === 0 ? 'moss.5' : i === 2 ? 'moss.2' : 'moss.4'));
    dots(c, [[x + 20, by - 17], [x + 21, by - 18], [x + 22, by - 17], [x + 21, by - 17], [x + 22, by - 16], [x + 23, by - 16], [x + 21, by - 16]], 'silver.2');
    c.set(x + 21, by - 18, 'silver.3');
    const coin = new Mask(c.w, c.h).addEllipse(x + 27, by - 15, 2, 1.5);
    coin.each((px, py) => c.set(px, py, px < x + 27 ? 'straw.4' : 'straw.2'));
  }
  // glass reflections
  for (let k = 0; k < 2; k++) c.line(x + 4 + k * 14, by - 20, x + 8 + k * 14, by - 13, 'sky.3');
  c.hline(x + 1, x + W - 2, by - 22, 'wood.4');
}

function apothecaryWall(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2, top = by - 37;
  woodBox(c, x, top, W, 2, 36, { steps: [4, 3, 2, 1, 0], grain: false });
  const cols = 5, rows = 6, dw = 6, dh = 5;
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < cols; k++) {
      const dx = x + 1 + k * dw, dy = top + 3 + r * (dh + 1);
      fill(c, dx, dy, dw - 1, dh, (i, j) => (j === 0 ? 'wood.4' : i === dw - 2 || j === dh - 1 ? 'wood.1' : 'wood.3'));
      c.set(dx + 1, dy + 1, 'paper.4'); c.set(dx + 2, dy + 1, 'paper.3');
      c.set(dx + 2, dy + 3, 'straw.3');
    }
}

function mortarTable(c: PixelCanvas): void {
  const x = 2, W = 14, by = c.h - 2;
  leg(c, x + 1, by - 5, 6, 2, 'wood', 1); leg(c, x + W - 3, by - 5, 6, 2, 'wood', 0);
  woodBox(c, x, by - 12, W, 6, 2, { steps: [4, 3, 3, 2, 1], grain: false });
  // stone mortar with pestle and a pinch of herbs
  const m = new Mask(c.w, c.h).addEllipse(x + 6, by - 12, 4, 3);
  m.each((px, py) => c.set(px, py, py < by - 13 ? 'stone.4' : px < x + 5 ? 'stone.3' : 'stone.2'));
  fill(c, x + 4, by - 14, 4, 1, () => 'moss.2');
  c.line(x + 8, by - 13, x + 11, by - 18, 'wood.3'); c.set(x + 11, by - 18, 'wood.4');
  dots(c, [[x + 11, by - 10], [x + 12, by - 10], [x + 12, by - 11]], 'tea.4');
}

function crock(c: PixelCanvas): void {
  jar(c, 9, c.h - 2, 13, 14, 'clay', 'wood');
  c.hline(4, 13, c.h - 10, 'clay.0');
  fill(c, 6, c.h - 9, 6, 4, (i, j) => (j === 0 || i === 0 ? 'paper.4' : 'paper.3'));
  dots(c, [[8, c.h - 7], [9, c.h - 7]], 'ink.2');
}

const SHELVES: Array<[string, Goods, string?]> = [
  ['furn.shelf_seeds', seedPackets], ['furn.shelf_jars', jarsGoods], ['furn.shelf_teaware', teawareGoods, 'wood'],
  ['furn.shelf_cloth', clothGoods], ['furn.shelf_remedies', remedyGoods],
];

export default [
  ...SHELVES.map(([id, g, r]) => obj(id, fw(2), 40, (c) => shelfUnit(c, g, r))),
  obj('furn.tool_rack', fw(2), 34, toolRack),
  obj('furn.fish_ice', fw(2), 22, fishOnIce),
  obj('furn.barrel', fw(1), 22, barrel),
  obj('furn.crate', fw(1), 18, (c) => crate(c, c.h - 2, 2, 14, 12, null)),
  obj('furn.crate_produce', fw(1), 20, (c) => crate(c, c.h - 2, 2, 14, 12, 'autumn')),
  obj('furn.crate_stack', fw(1), 30, (c) => { crate(c, c.h - 2, 2, 14, 12, null); crate(c, c.h - 14, 3, 12, 11, null); }),
  obj('furn.sack', fw(1), 18, (c) => sack(c, 9, c.h - 2, 'cloth', 5, true)),
  obj('furn.sack_rice', fw(1), 18, (c) => sack(c, 9, c.h - 2, 'paper', 5, false)),
  obj('furn.sacks', fw(2), 20, (c) => { sack(c, 10, c.h - 3, 'cloth', 5, true); sack(c, 24, c.h - 3, 'paper', 5, false); sack(c, 17, c.h - 2, 'cloth', 5, true); }),
  obj('furn.scales', fw(1), 26, scales),
  obj('furn.display_table', fw(2), 22, displayTable),
  obj('furn.hanging_herbs', fw(2), 20, hangingHerbs, { meta: { layer: 'overhead' } }),
  obj('furn.tea_chest', fw(1), 18, teaChest),
  sheet({ id: 'obj.furn.tasting_counter', w: 16, h: 22, frames: 16, meta: { connects: true, shadow: 'none' }, draw: (c, m) => tastingCounter(c, !!(m & 2), !!(m & 8), m) }),
  objSheet('furn.display_case', fw(2), 26, 2, (c, f) => displayCase(c, f === 1), { anims: { empty: { frames: [0], fps: 1 }, filled: { frames: [1], fps: 1 } } }),
  obj('furn.display_case_filled', fw(2), 26, (c) => displayCase(c, true)),
  obj('furn.apothecary_drawers', fw(2), 40, apothecaryWall),
  obj('furn.mortar_table', fw(1), 20, mortarTable),
  obj('furn.crock', fw(1), 20, crock),
] satisfies SpriteSource[];

void topGrain;
