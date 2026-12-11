/**
 * Interior stations with fixed ids other systems rely on: bed, double bed, chest, workbench, kitchen stove, tea table,
 * shop counter (connects E/W), notice board, bookshelf, mailbox. See src/art/interiors/README.md for footprints.
 */
import { Mask, outline, sheet, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { books, coals, cushion, dots, fill, flame, fw, h3, jar, leg, litAnims, obj, objSheet, steam, topGrain, woodBox } from './lib';

// ---------------------------------------------------------------------------------------------- beds

/** Low platform bed with a lattice headboard, futon, pillow(s) and a patterned quilt. tw = 1 or 2 tiles wide. */
function bed(c: PixelCanvas, tw: number): void {
  const W = tw * 16, x0 = 1, H = c.h, by = H - 2; // body bottom row
  const top = by - 32 + 1; // footprint top row
  // platform: top rim + front face
  woodBox(c, x0, top + 4, W, 26, 4, { steps: [3, 3, 3, 2, 1] });
  // headboard: posts + a panel with a paper lattice
  fill(c, x0, top - 4, W, 9, (i, j) => (i < 2 || i >= W - 2 ? (i === 0 || i === W - 2 ? 'wood.3' : 'wood.1') : j < 2 ? (j === 0 ? 'wood.4' : 'wood.2') : j === 8 ? 'wood.0' : 'wood.2'));
  fill(c, x0 + 3, top - 1, W - 6, 4, (i, j) => (i % 4 === 3 || j === 3 ? 'wood.1' : j === 0 ? 'paper.2' : 'paper.3'));
  // futon (sheet) over the platform
  fill(c, x0 + 1, top + 5, W - 2, 25, (i, j) => (i === 0 ? 'paper.4' : i === W - 3 ? 'paper.1' : j === 24 ? 'paper.1' : 'paper.3'));
  // pillows
  const pillows = tw === 1 ? [x0 + 3] : [x0 + 3, x0 + 18];
  for (const px of pillows) {
    fill(c, px, top + 6, 10, 5, (i, j) => (j === 4 ? 'paper.1' : j === 0 || i === 0 ? 'paper.4' : i === 9 ? 'paper.2' : 'paper.3'));
    c.hline(px + 1, px + 8, top + 8, 'indigo.3'); // stripe
  }
  // quilt: indigo with a turned-down sheet edge and a scattered three-dot motif
  const qy = top + 13, qh = 17;
  fill(c, x0 + 1, qy, W - 2, qh, (i, j) => {
    if (j === 0) return 'paper.4';
    if (j === 1) return 'paper.2';
    if (j === qh - 1) return 'indigo.0';
    if (i === 0) return 'indigo.3';
    if (i === W - 3) return 'indigo.1';
    return j < 4 ? 'indigo.3' : 'indigo.2';
  });
  for (let j = 5; j < qh - 2; j += 5)
    for (let i = 3 + ((j / 5) % 2) * 4; i < W - 4; i += 8) dots(c, [[x0 + 1 + i, qy + j], [x0 + 2 + i, qy + j + 1], [x0 + i, qy + j + 1]], 'straw.2');
  // quilt drape over the front edge
  fill(c, x0 + 1, by - 4, W - 2, 2, (i, j) => (i === 0 ? 'indigo.2' : j === 0 ? 'indigo.1' : 'indigo.0'));
}

// ---------------------------------------------------------------------------------------------- chest

/** Wooden storage chest with brass fittings and a lacquered lid. frame 0 closed, 1 open. */
function chest(c: PixelCanvas, open: boolean): void {
  const x = 2, W = 14, by = c.h - 2;
  // body front
  woodBox(c, x, by - 9, W, 0, 10, { steps: [4, 3, 3, 2, 1] });
  fill(c, x, by - 9, W, 1, () => 'wood.1'); // lid seam
  if (!open) {
    // lid: lit top face + front lip
    fill(c, x, by - 15, W, 5, (i, j) => (j === 0 ? 'vermilion.3' : i < 7 ? 'vermilion.2' : 'vermilion.1'));
    fill(c, x, by - 10, W, 1, () => 'vermilion.0');
  } else {
    // lid swung back (seen edge-on, standing up), dark interior with a few goods
    fill(c, x, by - 19, W, 6, (i, j) => (j === 0 ? 'vermilion.2' : i < 7 ? 'vermilion.1' : 'vermilion.0'));
    fill(c, x + 1, by - 13, W - 2, 4, (_i, j) => (j === 0 ? 'wood.0' : 'ink.1'));
    dots(c, [[x + 3, by - 11], [x + 4, by - 11], [x + 4, by - 12]], 'tea.3');
    dots(c, [[x + 8, by - 11], [x + 9, by - 11], [x + 9, by - 12]], 'straw.3');
  }
  // brass corner plates and hasp
  for (const cx of [x, x + W - 2]) fill(c, cx, by - 8, 2, 2, (i, j) => (i === 0 && j === 0 ? 'straw.4' : 'straw.2'));
  for (const cx of [x, x + W - 2]) fill(c, cx, by - 2, 2, 2, (i, j) => (i === 0 && j === 0 ? 'straw.3' : 'straw.1'));
  fill(c, x + 6, by - 9, 2, 4, (i, j) => (j === 3 ? 'straw.1' : i === 0 ? 'straw.4' : 'straw.2'));
  c.set(x + 6, by - 6, 'ink.1');
}

// ---------------------------------------------------------------------------------------------- workbench

function workbench(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  // legs + lower stretcher shelf with a plank
  leg(c, x + 1, by - 13, 14, 3, 'wood', 1);
  leg(c, x + W - 4, by - 13, 14, 3, 'wood', 1);
  fill(c, x + 4, by - 4, W - 8, 2, (_i, j) => (j === 0 ? 'wood.3' : 'wood.1'));
  // under-shelf goods: a wood offcut and a bucket
  fill(c, x + 6, by - 7, 9, 3, (i, j) => (j === 0 ? 'wood.4' : i === 8 ? 'wood.1' : 'wood.3'));
  fill(c, x + 19, by - 9, 5, 5, (i, j) => (j === 0 ? 'wood.4' : j === 2 ? 'iron.1' : i === 0 ? 'wood.3' : 'wood.2'));
  // thick top: top face 7 px + front 3 px
  woodBox(c, x, by - 23, W, 7, 3, { steps: [4, 4, 3, 2, 1] });
  topGrain(c, x, by - 23, W, 7, 'wood', 4, 9);
  // vise on the left front
  fill(c, x + 2, by - 15, 5, 4, (i, j) => (j === 0 ? 'iron.3' : i === 4 ? 'iron.0' : 'iron.1'));
  c.hline(x + 1, x + 7, by - 12, 'wood.2');
  // tools on top: saw (blade + handle), mallet, plane, shavings
  fill(c, x + 4, by - 22, 11, 2, (i, j) => (j === 0 ? 'iron.3' : i % 2 ? 'iron.1' : 'iron.2'));
  fill(c, x + 15, by - 23, 3, 3, (i) => (i === 0 ? 'wood.4' : 'wood.2'));
  fill(c, x + 21, by - 20, 6, 3, (i, j) => (j === 0 ? 'wood.4' : i === 5 ? 'wood.1' : 'wood.2'));
  c.set(x + 23, by - 21, 'iron.2'); c.set(x + 24, by - 21, 'iron.1');
  fill(c, x + 19, by - 22, 2, 2, () => 'wood.3');
  c.vline(x + 20, by - 21, by - 18, 'wood.1');
  dots(c, [[x + 9, by - 18], [x + 10, by - 19], [x + 12, by - 18], [x + 28, by - 21], [x + 29, by - 20]], 'straw.4');
}

// ---------------------------------------------------------------------------------------------- stove

/** Clay-and-stone kitchen range with two fire mouths and a pot. frame 0 cold, 1..3 lit. */
function stove(c: PixelCanvas, f: number): void {
  const lit = f > 0, x = 1, W = 32, by = c.h - 2;
  // body: plastered clay block, lit top face
  woodBox(c, x, by - 22, W, 7, 16, { ramp: 'earth', steps: [4, 4, 3, 3, 2], grain: false });
  fill(c, x, by - 22, W, 1, () => 'earth.5');
  // stone base course
  fill(c, x, by - 3, W, 4, (i, j) => (j === 0 ? 'stone.3' : (i + (j > 1 ? 3 : 0)) % 7 === 0 ? 'stone.0' : i > W - 6 ? 'stone.1' : 'stone.2'));
  // two arched fire mouths
  for (const mx of [x + 5, x + 19]) {
    const mouth = new Mask(c.w, c.h).addRect(mx, by - 10, 8, 7).addEllipse(mx + 4, by - 10, 4, 2.5);
    mouth.each((px, py) => c.set(px, py, 'ink.0'));
    if (lit) {
      coals(c, mx + 1, by - 5, 6, 2, f, true);
      flame(c, mx + 3, by - 6, f, 1); flame(c, mx + 5, by - 6, f + 1, 1);
    } else coals(c, mx + 1, by - 5, 6, 2, 0, false);
    // brick arch
    for (const [ax, ay] of [[0, -11], [1, -12], [2, -13], [3, -13], [4, -13], [5, -13], [6, -12], [7, -11]] as const) c.set(mx + ax, by + ay, 'clay.0');
  }
  // top: two burner rings; a pot on the left and a kettle on the right
  for (const bx of [x + 6, x + 20]) {
    fill(c, bx, by - 20, 7, 3, (i, j) => (j === 0 || i === 0 ? 'clay.0' : 'ink.0'));
  }
  // iron pot
  fill(c, x + 5, by - 25, 9, 6, (i, j) => (j === 0 ? 'iron.3' : j === 5 ? 'iron.0' : i < 2 ? 'iron.2' : i > 6 ? 'iron.0' : 'iron.1'));
  c.hline(x + 4, x + 14, by - 24, 'iron.2');
  c.set(x + 9, by - 26, 'iron.3');
  // clay kettle
  fill(c, x + 20, by - 24, 7, 5, (i, j) => (j === 0 ? 'clay.3' : j === 4 ? 'clay.0' : i < 2 ? 'clay.2' : 'clay.1'));
  dots(c, [[x + 27, by - 22], [x + 28, by - 23]], 'clay.1');
  c.hline(x + 21, x + 25, by - 26, 'wood.1'); c.set(x + 21, by - 25, 'wood.1'); c.set(x + 25, by - 25, 'wood.1');
}
function stoveSteam(c: PixelCanvas, f: number): void {
  const x = 1, by = c.h - 2;
  if (f > 0) { steam(c, x + 9, by - 28, f, 6); steam(c, x + 23, by - 28, f + 2, 5); }
}

// ---------------------------------------------------------------------------------------------- tea table

function teaTable(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  // short legs with an apron
  leg(c, x + 1, by - 5, 6, 3, 'wood', 0); leg(c, x + W - 4, by - 5, 6, 3, 'wood', 0);
  // dark lacquer top: thick slab
  woodBox(c, x, by - 15, W, 8, 3, { steps: [2, 2, 1, 1, 0], grain: false });
  fill(c, x, by - 15, W, 1, (i) => (i < 20 ? 'wood.3' : 'wood.2')); // lit back edge
  fill(c, x + 1, by - 12, W - 2, 1, (i) => (i % 9 === 4 ? 'wood.3' : 0)); // lacquer sheen streaks
  // bamboo tray
  fill(c, x + 4, by - 13, 24, 5, (i, j) => (j === 0 || i === 0 ? 'bamboo.4' : j === 4 ? 'bamboo.1' : i % 3 === 2 ? 'bamboo.2' : 'bamboo.3'));
  // teapot (clay) with spout and handle
  jar(c, x + 10, by - 9, 7, 6, 'clay', null);
  c.set(x + 6, by - 12, 'clay.2'); c.set(x + 5, by - 13, 'clay.2');
  dots(c, [[x + 9, by - 16], [x + 10, by - 16], [x + 11, by - 16]], 'clay.3');
  c.set(x + 10, by - 17, 'wood.1');
  // cups
  for (const cx of [x + 17, x + 21, x + 25]) {
    fill(c, cx, by - 12, 3, 3, (i, j) => (j === 0 ? (i === 1 ? 'tea.2' : 'paper.4') : i === 2 ? 'paper.2' : 'paper.3'));
  }
}

// ---------------------------------------------------------------------------------------------- shop counter

/** Lacquered wooden counter, connects E/W. Front panel of vertical boards, brass edge, goods-free top. */
function counter(c: PixelCanvas, e: boolean, w: boolean): void {
  const by = c.h - 2, top = by - 19;
  // top: 6 px top face (with a lit back edge) + 2 px front lip
  fill(c, 0, top, 16, 6, (_i, j) => (j === 0 ? 'wood.4' : j < 3 ? 'wood.3' : 'wood.3'));
  topGrain(c, 0, top + 1, 16, 4, 'wood', 3, 21);
  fill(c, 0, top + 6, 16, 2, (_i, j) => (j === 0 ? 'wood.2' : 'wood.1'));
  // front panel: vertical boards
  fill(c, 0, top + 8, 16, 10, (i, j) => (j === 9 ? 'wood.0' : i % 5 === 4 ? 'wood.0' : i % 5 === 0 ? 'wood.2' : 'wood.1'));
  // brass trim line
  c.hline(0, 15, top + 9, 'straw.1');
  for (let i = 2; i < 16; i += 5) c.set(i, top + 9, 'straw.3');
  // ends
  if (!w) { c.vline(0, top, by, 'ink.0'); c.vline(1, top + 1, top + 5, 'wood.4'); c.vline(1, top + 8, by - 1, 'wood.2'); }
  if (!e) { c.vline(15, top, by, 'ink.0'); c.vline(14, top + 8, by - 1, 'wood.0'); }
  c.hline(0, 15, top - 1, 'wood.0');
  c.hline(0, 15, by + 1, 'wood.0');
}

// ---------------------------------------------------------------------------------------------- notice board

function noticeBoard(c: PixelCanvas): void {
  const x = 1, W = 32, by = c.h - 2;
  // posts
  leg(c, x + 2, by - 30, 31, 3, 'wood', 1); leg(c, x + W - 5, by - 30, 31, 3, 'wood', 1);
  // board
  fill(c, x + 1, by - 26, W - 2, 16, (i, j) => (j === 0 || i === 0 ? 'wood.3' : j === 15 ? 'wood.0' : i === W - 3 ? 'wood.1' : (j % 5 === 4 ? 'wood.1' : 'wood.2')));
  // little slate roof
  fill(c, x - 1 + 1, by - 32, W, 4, (i, j) => (j === 0 ? 'slate.4' : j === 3 ? 'slate.0' : i % 4 === 3 ? 'slate.1' : 'slate.2'));
  c.set(x, by - 33, 'slate.3'); c.set(x + W - 1, by - 33, 'slate.1');
  // pinned papers
  const notes: Array<[number, number, number, number, string]> = [[4, -24, 7, 8, 'paper.4'], [13, -23, 8, 6, 'paper.3'], [22, -25, 6, 9, 'paper.4'], [12, -16, 6, 5, 'paper.4']];
  for (const [nx, ny, nw, nh, col] of notes) {
    fill(c, x + nx, by + ny, nw, nh, (i, j) => (j === nh - 1 || i === nw - 1 ? 'paper.1' : j > 1 && j % 2 === 0 && i > 0 && i < nw - 2 ? 'ink.2' : col));
    c.set(x + nx + Math.floor(nw / 2), by + ny, 'vermilion.3');
  }
}

// ---------------------------------------------------------------------------------------------- bookshelf

function bookshelf(c: PixelCanvas, tw: number): void {
  const x = 1, W = tw * 16, by = c.h - 2, H = c.h - 4, top = by - H + 1;
  // carcass: lit top, sides, back
  fill(c, x, top, W, 3, (i, j) => (j === 0 ? 'wood.4' : j === 2 ? 'wood.1' : i < W * 0.6 ? 'wood.3' : 'wood.2'));
  fill(c, x, top + 3, W, H - 3, (i) => (i < 2 ? (i === 0 ? 'wood.3' : 'wood.2') : i >= W - 2 ? 'wood.1' : 'wood.0'));
  const shelves = tw === 2 ? 4 : 3;
  const step = Math.floor((H - 5) / shelves);
  for (let s = 0; s < shelves; s++) {
    const sy = top + 3 + step * (s + 1) - 1;
    c.hline(x + 2, x + W - 3, sy, 'wood.3');
    c.hline(x + 2, x + W - 3, sy + 1, 'wood.1');
    books(c, x + 2, x + W - 3, sy - 1, 11 + s * 5 + tw, Math.min(6, step - 2));
    // a small jar or scroll in some gaps
    if (s === 1) jar(c, x + W - 6, sy, 3, 3, 'clay', null);
  }
  fill(c, x, by - 1, W, 2, (_i, j) => (j === 0 ? 'wood.2' : 'wood.0'));
}

// ---------------------------------------------------------------------------------------------- mailbox

function mailbox(c: PixelCanvas, full: boolean): void {
  const cx = 8, by = c.h - 2;
  leg(c, cx - 1, by - 12, 13, 3, 'wood', 1);
  fill(c, cx - 3, by, 7, 1, () => 'stone.2');
  // box
  woodBox(c, cx - 5, by - 21, 11, 3, 8, { steps: [4, 3, 3, 2, 1] });
  // little roof
  fill(c, cx - 6, by - 24, 13, 3, (i, j) => (j === 0 ? (i < 7 ? 'slate.4' : 'slate.3') : j === 2 ? 'slate.0' : 'slate.2'));
  // slot + crest
  c.hline(cx - 3, cx + 2, by - 16, 'ink.0');
  dots(c, [[cx - 1, by - 14], [cx, by - 14], [cx - 1, by - 13], [cx, by - 13]], 'vermilion.2');
  if (full) {
    fill(c, cx - 2, by - 18, 5, 3, (i, j) => (j === 0 ? 'paper.4' : i === 4 ? 'paper.1' : 'paper.3'));
    c.set(cx, by - 17, 'vermilion.3');
    // red flag up
    fill(c, cx + 6, by - 24, 3, 2, () => 'vermilion.3'); c.vline(cx + 6, by - 22, by - 16, 'wood.1');
  }
}

export default [
  obj('furn.bed', fw(1), 42, (c) => bed(c, 1)),
  obj('furn.bed_double', fw(2), 42, (c) => bed(c, 2)),
  objSheet('furn.chest', 18, 24, 2, (c, f) => chest(c, f === 1), { anims: { closed: { frames: [0], fps: 1 }, open: { frames: [1], fps: 1 } } }),
  obj('furn.workbench', fw(2), 30, workbench),
  objSheet('furn.stove', fw(2), 36, 4, stove, { anims: litAnims(3), post: stoveSteam, meta: { light: { radius: 64, color: [1, 0.55, 0.25] } } }),
  obj('furn.tea_table', fw(2), 22, teaTable),
  sheet({
    id: 'obj.furn.shop_counter', w: 16, h: 24, frames: 16, meta: { connects: true, shadow: 'none' },
    draw: (c, m) => counter(c, !!(m & 2), !!(m & 8)),
  }),
  obj('furn.notice_board', fw(2), 38, noticeBoard),
  obj('furn.bookshelf', fw(2), 40, (c) => bookshelf(c, 2)),
  obj('furn.bookshelf_small', fw(1), 32, (c) => bookshelf(c, 1)),
  objSheet('furn.mailbox', 18, 28, 2, (c, f) => mailbox(c, f === 1), { anims: { empty: { frames: [0], fps: 1 }, full: { frames: [1], fps: 1 } }, meta: { shadow: 'cast' } }),
] satisfies SpriteSource[];

void cushion; void outline;
