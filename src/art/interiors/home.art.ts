/**
 * Home furniture: tables, cushions, stools, chairs, benches, dressers, wardrobes, step chest, folding screen, desk,
 * toy chest, cradle, basket, umbrella stand, hat stand. Bottom-centre anchors; canvas = footprint + 1 px outline margin.
 */
import { Mask, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { cushion, dots, fill, fw, h3, jar, leg, obj, objSheet, paperLattice, topGrain, woodBox } from './lib';

// ---------------------------------------------------------------------------------------------- tables & seats

function lowTable(c: PixelCanvas, tw: number): void {
  const x = 1, W = tw * 16, by = c.h - 2;
  leg(c, x + 1, by - 4, 5, 2, 'wood', 1); leg(c, x + W - 3, by - 4, 5, 2, 'wood', 1);
  woodBox(c, x, by - 13, W, 7, 3, { steps: [4, 4, 3, 2, 1], grain: false });
  topGrain(c, x, by - 12, W, 5, 'wood', 4, 31 + tw);
  c.hline(x, x + W - 1, by - 13, 'wood.5');
}

function sideTable(c: PixelCanvas): void {
  const x = 2, W = 14, by = c.h - 2;
  leg(c, x + 1, by - 6, 7, 2, 'wood', 0); leg(c, x + W - 3, by - 6, 7, 2, 'wood', 0);
  c.hline(x + 2, x + W - 3, by - 3, 'wood.1');
  woodBox(c, x, by - 14, W, 6, 2, { steps: [3, 2, 2, 1, 0], grain: false });
  c.hline(x, x + W - 1, by - 14, 'wood.4');
  // small dish with two sweets
  fill(c, x + 4, by - 12, 6, 2, (i, j) => (j === 1 ? 'paper.1' : i === 0 ? 'paper.4' : 'paper.3'));
  dots(c, [[x + 6, by - 13], [x + 7, by - 13]], 'blossom.3');
}

/** Square floor cushion with corner tassels and a stitched centre. */
function floorCushion(c: PixelCanvas, ramp: string): void {
  const x = 2, W = 12, by = c.h - 2;
  const n = ramp === 'straw' || ramp === 'indigo' || ramp === 'plum' || ramp === 'vermilion' ? 5 : 6;
  fill(c, x, by - 9, W, 7, (i, j) => (j === 0 ? `${ramp}.${n - 1}` : i < 2 || j < 2 ? `${ramp}.${n - 2}` : i > W - 3 ? `${ramp}.${n - 4}` : `${ramp}.${n - 3}`));
  fill(c, x, by - 2, W, 2, (i, j) => (j === 1 || i > W - 3 ? `${ramp}.${n - 5 < 0 ? 0 : n - 5}` : `${ramp}.${n - 4}`));
  // tufted centre stitch
  dots(c, [[x + 5, by - 6], [x + 6, by - 6], [x + 5, by - 5]], `${ramp}.${n - 4}`);
  c.set(x + 6, by - 5, `${ramp}.${n - 2}`);
  // tassels
  dots(c, [[x - 1, by - 9], [x + W, by - 9]], 'straw.3');
}

function stool(c: PixelCanvas): void {
  const cx = 8, by = c.h - 2;
  leg(c, cx - 5, by - 5, 6, 2, 'wood', 1); leg(c, cx + 3, by - 5, 6, 2, 'wood', 0); leg(c, cx - 1, by - 4, 4, 2, 'wood', 1);
  const seat = new Mask(c.w, c.h).addEllipse(cx, by - 8, 6, 3);
  seat.each((x, y) => c.set(x, y, y < by - 9 ? (x < cx ? 'wood.4' : 'wood.3') : 'wood.3'));
  c.hline(cx - 5, cx + 4, by - 6, 'wood.2'); c.hline(cx - 4, cx + 3, by - 5, 'wood.1');
}

/** Chair facing the viewer: seat, slatted backrest behind. */
function chair(c: PixelCanvas): void {
  const x = 3, W = 12, by = c.h - 2;
  // back posts + slats
  leg(c, x, by - 22, 17, 2, 'wood', 1); leg(c, x + W - 2, by - 22, 17, 2, 'wood', 0);
  fill(c, x, by - 23, W, 2, (i, j) => (j === 0 ? 'wood.4' : i > W - 4 ? 'wood.1' : 'wood.2'));
  for (const sx of [x + 4, x + 7]) c.vline(sx, by - 21, by - 11, 'wood.2');
  c.hline(x + 2, x + W - 3, by - 16, 'wood.1');
  // seat
  woodBox(c, x - 1, by - 10, W + 2, 4, 2, { steps: [4, 3, 3, 2, 1], grain: false });
  leg(c, x - 1, by - 4, 5, 2, 'wood', 1); leg(c, x + W - 1, by - 4, 5, 2, 'wood', 0);
}

function bench(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  for (const lx of [x + 2, x + W - 5]) leg(c, lx, by - 5, 6, 3, 'wood', 1);
  c.hline(x + 4, x + W - 5, by - 3, 'wood.1');
  woodBox(c, x, by - 11, W, 4, 2, { steps: [4, 3, 3, 2, 1] });
  topGrain(c, x, by - 11, W, 4, 'wood', 4, 13);
}

// ---------------------------------------------------------------------------------------------- storage

function pull(c: PixelCanvas, x: number, y: number): void {
  dots(c, [[x, y], [x + 1, y]], 'straw.3'); c.set(x, y + 1, 'straw.1'); c.set(x + 1, y + 1, 'straw.1');
}

function dresser(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  woodBox(c, x, by - 24, W, 4, 20, { steps: [4, 3, 3, 2, 1], grain: false });
  // three rows of drawers
  for (let r = 0; r < 3; r++) {
    const y = by - 19 + r * 6;
    c.hline(x + 1, x + W - 2, y + 5, 'wood.0');
    const cols = r === 0 ? 2 : 1;
    for (let k = 0; k < cols; k++) {
      const dx = x + 2 + k * (W - 4) / cols, dw = (W - 4) / cols - (cols > 1 ? 1 : 0);
      fill(c, dx, y + 1, dw, 4, (i, j) => (j === 0 ? 'wood.4' : i === dw - 1 ? 'wood.1' : 'wood.3'));
      pull(c, Math.floor(dx + dw / 2) - 1, y + 2);
    }
  }
  // little vase on top
  jar(c, x + 25, by - 22, 4, 5, 'moss', null);
  dots(c, [[x + 25, by - 28], [x + 24, by - 29], [x + 26, by - 29]], 'blossom.3');
  c.vline(x + 25, by - 27, by - 26, 'wood.1');
}

function wardrobe(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  woodBox(c, x, by - 38, W, 3, 37, { steps: [4, 3, 2, 2, 1], grain: false });
  // two doors: lattice paper upper panels, plank lower panels
  for (const dx of [x + 2, x + 17]) {
    fill(c, dx, by - 33, 13, 29, (i, j) => (i === 0 || j === 0 ? 'wood.3' : i === 12 || j === 28 ? 'wood.0' : 'wood.2'));
    paperLattice(c, dx + 2, by - 31, 9, 12, { gx: 3, gy: 4, bar: 'wood.1' });
    fill(c, dx + 2, by - 17, 9, 11, (i, j) => (j === 10 ? 'wood.1' : i % 3 === 2 ? 'wood.1' : 'wood.2'));
  }
  // iron hinges and ring pulls
  for (const hy of [by - 30, by - 10]) { c.set(x + 2, hy, 'iron.2'); c.set(x + W - 3, hy, 'iron.1'); }
  dots(c, [[x + 14, by - 20], [x + 17, by - 20]], 'iron.3');
  dots(c, [[x + 14, by - 19], [x + 17, by - 19]], 'iron.1');
  fill(c, x, by - 1, W, 2, (_i, j) => (j === 0 ? 'wood.1' : 'wood.0'));
}

/** Stepped storage chest (three stairs of drawers), an invented highland design. */
function stepChest(c: PixelCanvas): void {
  const x = 1, by = c.h - 2;
  // three columns, tallest on the left, each a box of drawers (the tops form a staircase)
  const cols = [[0, 11, 30], [11, 11, 21], [22, 10, 12]] as const;
  for (const [cx, cw, ch] of cols) {
    woodBox(c, x + cx, by - ch + 1, cw, 3, ch - 3, { steps: [4, 3, 3, 2, 1], grain: false });
    const n = Math.floor((ch - 4) / 6);
    for (let k = 0; k < n; k++) {
      const dy = by - 6 - k * 6;
      fill(c, x + cx + 1, dy, cw - 2, 5, (i, j) => (j === 0 ? 'wood.4' : i === cw - 3 || j === 4 ? 'wood.1' : 'wood.3'));
      c.set(x + cx + Math.floor(cw / 2) - 1, dy + 2, 'iron.3'); c.set(x + cx + Math.floor(cw / 2) - 1, dy + 3, 'iron.0');
    }
    if (cx > 0) c.vline(x + cx, by - ch + 4, by, 'wood.0');
  }
}

// ---------------------------------------------------------------------------------------------- screen & desk

/** Four-panel folding screen, zig-zag (alternating lit / shaded panels) with a misty mountain painting. */
function foldingScreen(c: PixelCanvas): void {
  const x = 1, by = c.h - 2, H = 27, top = by - H + 1;
  for (let p = 0; p < 4; p++) {
    const px = x + p * 8, lit = p % 2 === 0;
    const off = lit ? 0 : 2; // panels angled back sit slightly higher
    fill(c, px, top + off, 8, H - off, (i, j) => {
      if (i === 0 || i === 7 || j === 0 || j === H - off - 1) return i === 0 && lit ? 'wood.2' : 'wood.0';
      const gx = px + i, gy = top + off + j;
      // painting: two misty peaks + a moon
      const ridge1 = top + 12 + Math.abs(gx - (x + 10)) * 0.7;
      const ridge2 = top + 15 + Math.abs(gx - (x + 24)) * 0.55;
      let s = lit ? 'paper.4' : 'paper.2';
      if (gy > ridge2) s = lit ? 'slate.3' : 'slate.2';
      else if (gy > ridge1) s = lit ? 'slate.4' : 'slate.3';
      if (gy > top + 21) s = lit ? 'mist.2' : 'mist.1';
      const d2 = (gx - (x + 20)) ** 2 + (gy - (top + 6)) ** 2;
      if (d2 < 7) s = d2 < 3 ? 'straw.4' : 'straw.3';
      return s;
    });
  }
  for (let p = 0; p < 4; p++) c.vline(x + p * 8 + 4, by, by, 'wood.0');
}

function desk(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  leg(c, x + 1, by - 7, 8, 2, 'wood', 0);
  // drawer block on the right
  woodBox(c, x + 20, by - 9, 12, 0, 9, { steps: [4, 3, 3, 2, 1], grain: false });
  for (const dy of [by - 8, by - 4]) { fill(c, x + 21, dy, 10, 3, (i, j) => (j === 0 ? 'wood.4' : i === 9 ? 'wood.1' : 'wood.3')); c.set(x + 25, dy + 1, 'straw.3'); }
  woodBox(c, x, by - 17, W, 6, 2, { steps: [3, 3, 2, 1, 0], grain: false });
  c.hline(x, x + W - 1, by - 17, 'wood.4');
  // paper, inkstone, brush, a candle-less book
  fill(c, x + 4, by - 16, 9, 4, (i, j) => (j === 3 || i === 8 ? 'paper.2' : j === 1 && i > 1 && i < 7 ? 'ink.2' : 'paper.4'));
  fill(c, x + 15, by - 16, 4, 3, (i, j) => (j === 0 ? 'stone.2' : i === 3 ? 'ink.0' : 'stone.0'));
  c.line(x + 21, by - 16, x + 26, by - 14, 'wood.4'); c.set(x + 26, by - 14, 'ink.0');
  fill(c, x + 26, by - 17, 5, 3, (i, j) => (j === 0 ? 'vermilion.3' : i === 4 ? 'vermilion.0' : 'vermilion.2'));
}

// ---------------------------------------------------------------------------------------------- nursery

function toyChest(c: PixelCanvas): void {
  const x = 2, W = 14, by = c.h - 2;
  woodBox(c, x, by - 11, W, 3, 9, { ramp: 'clay', steps: [3, 3, 2, 2, 1], grain: false });
  // painted band with dots
  c.hline(x, x + W - 1, by - 6, 'straw.3');
  for (let i = 1; i < W; i += 3) c.set(x + i, by - 5, 'indigo.3');
  // toys peeking out: a spinning top, a ball, a little wooden horse head
  dots(c, [[x + 2, by - 14], [x + 3, by - 14], [x + 4, by - 14], [x + 3, by - 13], [x + 3, by - 15]], 'vermilion.3');
  c.set(x + 3, by - 16, 'wood.1');
  const ball = new Mask(c.w, c.h).addEllipse(x + 8, by - 13, 2.5, 2.5);
  ball.each((bx, bly) => c.set(bx, bly, bx < x + 8 ? 'sky.2' : 'sky.1'));
  c.set(x + 7, by - 14, 'snow.3');
  fill(c, x + 11, by - 16, 2, 5, (i) => (i === 0 ? 'wood.4' : 'wood.3'));
  c.set(x + 12, by - 17, 'wood.4'); c.set(x + 13, by - 16, 'wood.3'); c.set(x + 11, by - 15, 'ink.1');
}

function cradle(c: PixelCanvas, f: number): void {
  const x = 3, W = 26, by = c.h - 2, tilt = f === 1 ? 1 : 0;
  // rockers
  for (let i = -1; i <= W; i++) {
    const yy = by - 1 + Math.round(((i - W / 2) / (W / 2)) ** 2 * -2) + 1 + (i < W / 2 ? tilt : 0);
    c.set(x + i, yy, 'wood.1');
  }
  // basket body
  const body = new Mask(c.w, c.h).addRect(x + 1, by - 12 + tilt, W - 2, 9).addEllipse(x + W / 2, by - 4 + tilt, W / 2 - 1, 2);
  body.each((bx, bly) => {
    const i = bx - x;
    c.set(bx, bly, (bly + i) % 3 === 0 ? 'wood.2' : i < 4 ? 'wood.4' : i > W - 6 ? 'wood.2' : 'wood.3');
  });
  // quilt + pillow on top
  fill(c, x + 2, by - 15 + tilt, W - 4, 4, (i, j) => (j === 0 ? 'blossom.4' : i < 6 ? 'paper.4' : j === 3 ? 'blossom.1' : 'blossom.3'));
  fill(c, x + 2, by - 15 + tilt, 5, 3, (i, j) => (j === 2 ? 'paper.2' : i === 0 ? 'paper.4' : 'paper.3'));
  c.hline(x + 1, x + W - 2, by - 12 + tilt, 'wood.4');
}

// ---------------------------------------------------------------------------------------------- odds & ends

function basket(c: PixelCanvas): void {
  const x = 3, W = 12, by = c.h - 2;
  // produce heap
  const goods: Array<[number, number, string]> = [[3, -10, 'autumn.3'], [6, -11, 'tea.3'], [8, -10, 'autumn.4'], [5, -9, 'clay.2'], [9, -9, 'tea.4']];
  for (const [gx, gy, col] of goods) { const m = new Mask(c.w, c.h).addEllipse(x + gx, by + gy, 2, 1.8); m.each((px, py) => c.set(px, py, col)); }
  // woven basket
  fill(c, x, by - 8, W, 8, (i, j) => (j === 0 ? 'straw.3' : j === 7 ? 'straw.0' : (i + (j >> 1) * 2) % 4 < 2 ? 'straw.2' : 'straw.1'));
  dots(c, [[x - 1, by - 8], [x + W, by - 8]], 'straw.2');
}

function umbrellaStand(c: PixelCanvas): void {
  const x = 4, W = 9, by = c.h - 2;
  // umbrellas (closed, paper) leaning out
  const ums: Array<[number, string]> = [[x + 2, 'vermilion'], [x + 5, 'indigo'], [x + 7, 'straw']];
  for (const [ux, col] of ums) {
    for (let j = 0; j < 14; j++) { const off = Math.round((ux - (x + 4)) * j / 18); c.set(ux - off, by - 8 - j, `${col}.${j < 3 ? 1 : 2}`); c.set(ux - off + 1, by - 8 - j, `${col}.${j < 3 ? 0 : 1}`); }
    c.set(ux - Math.round((ux - (x + 4)) * 14 / 18), by - 23, 'wood.1');
  }
  // ceramic pot
  fill(c, x, by - 9, W, 9, (i, j) => (j === 0 ? 'slate.4' : j === 8 ? 'slate.0' : i < 2 ? 'slate.3' : i > W - 3 ? 'slate.1' : 'slate.2'));
  c.hline(x, x + W - 1, by - 5, 'paper.3');
}

function hatStand(c: PixelCanvas): void {
  const cx = 8, by = c.h - 2;
  c.vline(cx, by - 26, by - 1, 'wood.2'); c.vline(cx + 1, by - 26, by - 1, 'wood.1');
  c.hline(cx - 3, cx + 4, by, 'wood.1'); c.hline(cx - 2, cx + 3, by - 1, 'wood.2');
  // a straw hat on top and a cloak hanging from a peg
  const hat = new Mask(c.w, c.h).addEllipse(cx + 0.5, by - 26, 6, 2).addEllipse(cx + 0.5, by - 28, 2.5, 2);
  hat.each((x, y) => c.set(x, y, y < by - 27 ? (x <= cx ? 'straw.4' : 'straw.3') : x <= cx ? 'straw.3' : 'straw.2'));
  c.hline(cx - 2, cx + 3, by - 27, 'vermilion.2');
  fill(c, cx - 5, by - 22, 6, 13, (i, j) => (i === 0 ? 'indigo.3' : j === 12 ? 'indigo.0' : i === 5 ? 'indigo.1' : (i + j) % 7 === 0 ? 'indigo.1' : 'indigo.2'));
  c.set(cx + 2, by - 22, 'wood.3'); c.set(cx + 3, by - 22, 'wood.1');
}

const CUSHIONS: Array<[string, string]> = [['red', 'vermilion'], ['indigo', 'indigo'], ['green', 'tea'], ['gold', 'straw'], ['plum', 'plum']];

export default [
  obj('furn.low_table', fw(2), 18, (c) => lowTable(c, 2)),
  obj('furn.side_table', fw(1), 18, sideTable),
  ...CUSHIONS.map(([name, ramp]) => obj(`furn.cushion_${name}`, fw(1), 13, (c) => floorCushion(c, ramp))),
  obj('furn.stool', fw(1), 15, stool),
  obj('furn.chair', fw(1), 27, chair),
  obj('furn.bench', fw(2), 15, bench),
  obj('furn.dresser', fw(2), 32, dresser),
  obj('furn.wardrobe', fw(2), 42, wardrobe),
  obj('furn.step_chest', fw(2), 34, stepChest),
  obj('furn.folding_screen', fw(2), 30, foldingScreen),
  obj('furn.desk', fw(2), 21, desk),
  obj('furn.toy_chest', fw(1), 20, toyChest),
  objSheet('furn.cradle', fw(2), 20, 2, cradle, { anims: { idle: { frames: [0], fps: 1 }, rock: { frames: [0, 1], fps: 2 } } }),
  obj('furn.basket', fw(1), 16, basket),
  obj('furn.umbrella_stand', fw(1), 27, umbrellaStand),
  obj('furn.hat_stand', fw(1), 32, hatStand),
] satisfies SpriteSource[];

void cushion; void h3;
