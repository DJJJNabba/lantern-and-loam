/**
 * UI skin — nine-slice panels ("paper, ink and lacquer", ART_BIBLE §6). All top-left anchored, meta.slice = [l, t, r, b].
 * The renderer TILES edge bands and centres: bands are uniform along their length; texture lives in corners/centre.
 * Sizes, insets and content offsets are listed in ./README.md.
 */
import { sprite, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { alphaRect, brassCorners, fibre, ring, ringTL, rings, roundCorners } from './lib';

type Slice = [number, number, number, number];
const nine = (id: string, w: number, h: number, slice: Slice, draw: (c: PixelCanvas) => void, meta: Record<string, unknown> = {}): SpriteSource =>
  sprite({ id, w, h, anchor: 'tl', meta: { slice, ...meta }, draw });

// ------------------------------------------------------------------------------------------- ui.panel (default)
/** Cream mulberry paper in a dark lacquered-wood frame with brass corner plates. Frame 5 px + 2 px paper bevel. */
function lacquerPanel(c: PixelCanvas): void {
  const { w, h } = c, B = 7;
  c.rect(0, 0, w, h, 'paper.3');
  fibre(c, B, B, w - 2 * B, h - 2 * B, 11);
  rings(c, 0, 0, w, h, [
    ring('wood.0'),
    { top: 'wood.4', left: 'wood.3', right: 'wood.1', bottom: 'wood.1' }, // lacquer catch-light (upper-left)
    { top: 'wood.2', left: 'wood.2', right: 'wood.1', bottom: 'wood.1' },
    ring('wood.1'),
    ring('wood.0'), // inner lip
    { top: 'paper.1', left: 'paper.1', right: 'paper.4', bottom: 'paper.4' }, // paper sits below the frame
    { top: 'paper.2', left: 'paper.2', right: 'paper.3', bottom: 'paper.3' },
  ]);
  roundCorners(c, 1);
  brassCorners(c, 0, 0, w, h, 5);
}

// ------------------------------------------------------------------------------------------- ui.panel.slim
/** HUD-weight version: 3 px lacquer + 1 px bevel, small brass dots. For clock plaques, counters, small popups. */
function slimPanel(c: PixelCanvas): void {
  const { w, h } = c, B = 4;
  c.rect(0, 0, w, h, 'paper.3');
  fibre(c, B, B, w - 2 * B, h - 2 * B, 5);
  rings(c, 0, 0, w, h, [
    ring('wood.0'),
    { top: 'wood.3', left: 'wood.2', right: 'wood.1', bottom: 'wood.1' },
    ring('wood.0'),
    { top: 'paper.1', left: 'paper.2', right: 'paper.4', bottom: 'paper.4' },
  ]);
  roundCorners(c, 1);
  for (const [x, y] of [[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2]]) c.set(x, y, 'straw.3');
  c.set(1, 1, 'straw.4');
}

// ------------------------------------------------------------------------------------------- ui.panel.paper
/** A loose sheet: pale paper, soft brown edge, lit top-left edge, folded bottom-right corner. */
function paperSheet(c: PixelCanvas): void {
  const { w, h } = c, B = 4;
  c.rect(0, 0, w, h, 'paper.3');
  fibre(c, B, B, w - 2 * B, h - 2 * B, 23);
  rings(c, 0, 0, w, h, [ring('paper.0'), ringTL('paper.4', 'paper.2'), ringTL('paper.3', 'paper.3')]);
  roundCorners(c, 1);
  // dog-ear: bottom-right corner folded over
  const x0 = w - 4, y0 = h - 4;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = x0 + i, y = y0 + j;
    if (i + j > 3) c.set(x, y, 0);
    else if (i + j === 3) c.set(x, y, 'paper.0');
  }
  c.set(x0, y0, 'paper.2'); c.set(x0 + 1, y0, 'paper.2'); c.set(x0, y0 + 1, 'paper.2');
  c.set(x0 + 1, y0 + 1, 'paper.1');
}

// ------------------------------------------------------------------------------------------- ui.panel.wood
/** Plank board in a dark frame (shop counters, signboards, storage). Boards are 6 px; centre tiles every 24 px. */
function woodPanel(c: PixelCanvas): void {
  const { w, h } = c, B = 5, cw = w - 2 * B, ch = h - 2 * B;
  // boards: texture is periodic over the centre (cw x ch); bands sample its clamped edge so tiling stays seamless
  const tex = (x: number, y: number): string => {
    const row = y % 6, board = Math.floor(y / 6);
    const grain = Math.sin(((x + board * 9) % cw) * (2 * Math.PI / cw) * 2 + board) + Math.sin(((x * 3 + board * 5) % cw) * (2 * Math.PI / cw));
    let v = row === 0 ? 'wood.1' : row === 1 ? 'wood.4' : row === 5 ? 'wood.2' : grain > 1.2 && row > 2 ? 'wood.2' : 'wood.3';
    if (board % 2 === 1 && x === (board * 7 + 9) % cw && row !== 0) v = 'wood.1'; // sparse staggered board joints
    return v;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
    c.set(x, y, tex(Math.min(Math.max(x - B, 0), cw - 1), Math.min(Math.max(y - B, 0), ch - 1)));
  rings(c, 0, 0, w, h, [
    ring('wood.0'),
    { top: 'wood.3', left: 'wood.2', right: 'wood.1', bottom: 'wood.1' },
    ring('wood.1'),
    ring('wood.0'),
    { top: 'wood.1', left: 'wood.2', right: 0, bottom: 0 },
  ]);
  roundCorners(c, 1);
  brassCorners(c, 0, 0, w, h, 3);
}

// ------------------------------------------------------------------------------------------- ui.panel.dark
/** Translucent indigo-ink overlay panel (HUD backplates, dim pop-ups, touch labels). Per-pixel alpha. */
function darkPanel(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'indigo.0');
  rings(c, 0, 0, w, h, [ring('ink.0'), ringTL('indigo.2', 'indigo.1')]);
  roundCorners(c, 2);
  c.set(1, 1, 0); c.set(w - 2, 1, 0); c.set(1, h - 2, 0); c.set(w - 2, h - 2, 0);
  c.set(1, 1, 'ink.0'); c.set(w - 2, 1, 'ink.0'); c.set(1, h - 2, 'ink.0'); c.set(w - 2, h - 2, 'ink.0');
  for (const [x, y] of [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]]) c.set(x, y, 'straw.2');
  alphaRect(c, 0, 0, w, h, 200);
  alphaRect(c, 2, 2, w - 4, h - 4, 184);
  for (const [x, y] of [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]]) c.setAlpha(x, y, 255);
  for (let x = 0; x < w; x++) { if (c.get(x, 0)) c.setAlpha(x, 0, 235); if (c.get(x, h - 1)) c.setAlpha(x, h - 1, 235); }
  for (let y = 0; y < h; y++) { if (c.get(0, y)) c.setAlpha(0, y, 235); if (c.get(w - 1, y)) c.setAlpha(w - 1, y, 235); }
}

// ------------------------------------------------------------------------------------------- ui.tooltip
/** Paper tag: chamfered left end with a punched string hole (see-through) and a red string. */
function tooltip(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'paper.4');
  fibre(c, 10, 7, w - 14, h - 11, 31, 4, 1.0);
  rings(c, 0, 0, w, h, [ring('wood.1'), ringTL('paper.4', 'paper.2')]);
  // chamfer top-left and bottom-left (4 px)
  const K = 4;
  for (let y = 0; y < h; y++) for (let x = 0; x < K + 1; x++) {
    const dt = x + y, db = x + (h - 1 - y);
    if (dt < K || db < K) c.set(x, y, 0);
    else if (dt === K || db === K) c.set(x, y, 'wood.1');
    else if (dt === K + 1) c.set(x, y, 'paper.4');
  }
  // punched hole with a reinforcing ring
  const hx = 6, hy = 5;
  for (const [i, j] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) c.set(hx + i, hy + j, j < 0 || i < 0 ? 'paper.1' : 'paper.2');
  c.set(hx, hy, 0);
  // string: out of the hole, up and to the left beyond the chamfer
  for (const [x, y] of [[5, 4], [4, 3], [3, 2], [2, 1], [1, 1], [0, 2]]) c.set(x, y, x === 5 ? 'vermilion.1' : 'vermilion.2');
  c.set(3, 1, 'vermilion.3');
}

// ------------------------------------------------------------------------------------------- ui.dialogue
/** Hand-scroll: paper between two lacquered rollers with brass end-caps. Portrait window is ui.dialogue.portrait. */
function dialogue(c: PixelCanvas): void {
  const { w, h } = c, R = 8, PT = 3; // roller width, paper top offset
  // paper
  c.rect(R, PT, w - 2 * R, h - 2 * PT, 'paper.3');
  fibre(c, 10, 7, w - 20, h - 14, 41);
  for (let x = R; x < w - R; x++) {
    c.set(x, PT, 'paper.0'); c.set(x, PT + 1, 'paper.4'); c.set(x, PT + 2, 'paper.3');
    c.set(x, h - PT - 1, 'paper.0'); c.set(x, h - PT - 2, 'paper.2'); c.set(x, h - PT - 3, 'paper.3');
  }
  for (let y = PT + 1; y < h - PT - 1; y++) {
    c.set(R, y, 'paper.1'); c.set(R + 1, y, 'paper.2'); // shade cast by the left roller
    c.set(w - R - 1, y, 'paper.2');
  }
  // rollers: cylinder shading across x, brass caps top and bottom
  const shadeX = ['wood.0', 'wood.2', 'wood.4', 'wood.3', 'wood.2', 'wood.1', 'wood.1', 'wood.0'];
  const capX = ['straw.1', 'straw.3', 'straw.4', 'straw.3', 'straw.3', 'straw.2', 'straw.1', 'straw.1'];
  const roller = (x0: number): void => {
    for (let y = 0; y < h; y++) for (let i = 0; i < R; i++) {
      const cap = y < 3 || y >= h - 3;
      let v = cap ? capX[i] : shadeX[i];
      if (!cap && (i === 0 || i === R - 1)) v = 'wood.0';
      if (cap && (y === 0 || y === h - 1)) v = i === 0 || i === R - 1 ? '' : 'wood.0';
      if (cap && (i === 0 || i === R - 1) && y !== 0 && y !== h - 1) v = 'wood.0';
      if (v) c.set(x0 + i, y, v); else c.set(x0 + i, y, 0);
    }
    // collar line where cap meets roller
    for (let i = 1; i < R - 1; i++) { c.set(x0 + i, 3, 'wood.0'); c.set(x0 + i, h - 4, 'wood.0'); }
    c.set(x0 + 2, 1, 'straw.4'); c.set(x0 + 2, h - 2, 'straw.3');
  };
  roller(0);
  roller(w - R);
}

/** 48x48 portrait window: lacquer frame with brass corners and a soft mist backdrop (centre tiles). */
function portraitWindow(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'mist.3');
  rings(c, 0, 0, w, h, [ring('wood.0'), { top: 'wood.3', left: 'wood.2', right: 'wood.1', bottom: 'wood.1' }, ring('wood.0')]);
  roundCorners(c, 1);
  brassCorners(c, 0, 0, w, h, 3);
}

// ------------------------------------------------------------------------------------------- nameplate / choices
/** Small lacquer plaque for the speaker's name (text paper.4). Brass pins at the ends. */
function nameplate(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'wood.1');
  rings(c, 0, 0, w, h, [ring('wood.0'), { top: 'wood.3', left: 'wood.2', right: 'wood.1', bottom: 'wood.0' }, { top: 'wood.2', left: 'wood.1', right: 'wood.1', bottom: 'wood.1' }]);
  roundCorners(c, 1);
  // end pins in the middle of the left/right caps would tile; put them in the top corners (h is fixed at 14)
  for (const x of [2, w - 3]) { c.set(x, 3, 'straw.3'); c.set(x, 4, 'straw.1'); }
  c.set(2, 3, 'straw.4');
}

/** Lantern bullet used by choice rows (5x7) — lit or unlit. */
function lanternBullet(c: PixelCanvas, x: number, y: number, lit: boolean): void {
  const body = lit ? ['amber.4', 'amber.3', 'amber.2'] : ['paper.4', 'paper.2', 'paper.1'];
  c.hline(x + 1, x + 3, y, 'wood.0');
  for (let j = 1; j <= 4; j++) for (let i = 0; i < 5; i++) {
    const edge = (i === 0 || i === 4) && (j === 1 || j === 4);
    if (edge) continue;
    c.set(x + i, y + j, i === 0 ? body[2] : i === 1 ? body[0] : i === 4 ? body[2] : body[1]);
  }
  c.hline(x + 1, x + 3, y + 5, 'wood.0');
  c.set(x + 2, y + 6, lit ? 'vermilion.2' : 'paper.0');
  c.set(x + 1, y + 2, lit ? 'vermilion.2' : 'paper.1'); // painted crest stripe
  c.set(x + 2, y + 2, lit ? 'vermilion.2' : 'paper.1');
  c.set(x + 3, y + 2, lit ? 'vermilion.2' : 'paper.1');
}

function choice(c: PixelCanvas): void {
  const { w } = c;
  lanternBullet(c, 2, 2, false);
  for (let x = 10; x < w - 1; x += 2) c.set(x, 12, 'paper.1'); // dotted rule, period 2
}

function choiceSelected(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'paper.4');
  rings(c, 0, 0, w, h, [ring('amber.2'), { top: 'amber.4', left: 'amber.4', right: 'amber.3', bottom: 'amber.3' }]);
  roundCorners(c, 1);
  lanternBullet(c, 2, 2, true);
}

// ------------------------------------------------------------------------------------------- toast / prompt / input
/** Notification slip: paper with a vermilion lacquer spine on the left. */
function toast(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'paper.4');
  rings(c, 0, 0, w, h, [ring('wood.1'), ringTL('paper.4', 'paper.2')]);
  for (let y = 1; y < h - 1; y++) { c.set(1, y, 'vermilion.3'); c.set(2, y, 'vermilion.2'); c.set(3, y, 'vermilion.1'); c.set(4, y, 'paper.2'); }
  c.hline(1, 3, 1, 'vermilion.4');
  roundCorners(c, 1);
}

/** World prompt bubble with a tail at the bottom-left (tail tip at x=5, y=h-1). */
function prompt(c: PixelCanvas): void {
  const { w, h } = c, bh = h - 3; // body rows 0..bh-1
  c.rect(0, 0, w, bh, 'paper.4');
  rings(c, 0, 0, w, bh, [ring('ink.1'), ringTL('paper.4', 'paper.2')]);
  roundCorners(c, 2, 0, 0, w, bh);
  c.set(1, 1, 'ink.1'); c.set(w - 2, 1, 'ink.1'); c.set(1, bh - 2, 'ink.1'); c.set(w - 2, bh - 2, 'ink.1');
  // tail
  const tail: Array<[number, number, string]> = [
    [3, bh - 1, 'paper.2'], [4, bh - 1, 'paper.2'], [5, bh - 1, 'paper.2'], [6, bh - 1, 'paper.2'], [7, bh - 1, 'ink.1'],
    [2, bh - 1, 'ink.1'],
    [3, bh, 'ink.1'], [4, bh, 'paper.2'], [5, bh, 'paper.2'], [6, bh, 'ink.1'],
    [4, bh + 1, 'ink.1'], [5, bh + 1, 'ink.1'],
    [5, bh + 2, 'ink.1'],
  ];
  for (const [x, y, v] of tail) c.set(x, y, v);
}

/** Text field: recessed bright paper with an ink-brown edge. */
function input(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'paper.4');
  rings(c, 0, 0, w, h, [ring('wood.1'), ringTL('paper.1', 'paper.4'), ringTL('paper.3', 'paper.4')]);
  roundCorners(c, 1);
}

/** Brush-stroke divider (thin in the middle, pointed ends). Draw at height 5. */
function divider(c: PixelCanvas): void {
  const { w } = c;
  for (let x = 0; x < w; x++) {
    const e = Math.min(x, w - 1 - x);
    if (e >= 6) { c.set(x, 2, 'ink.2'); c.set(x, 3, 'paper.1'); continue; }
    if (e >= 1) c.set(x, 2, 'ink.2');
    if (e >= 3) c.set(x, e === 3 ? 1 : 2, 'ink.2');
    if (e === 4 || e === 5) { c.set(x, 1, 'ink.2'); c.set(x, 3, 'ink.2'); }
  }
  // tiny vermilion dots ride the ends like a seal flourish
  c.set(1, 2, 'vermilion.2'); c.set(w - 2, 2, 'vermilion.2');
}

// ------------------------------------------------------------------------------------------- banners / boards
/** Item-get ribbon: vermilion lacquer band with brass pinstripes and swallow-tail ends folded behind. */
function banner(c: PixelCanvas): void {
  const { w, h } = c, T = 9; // tail width
  const top = 2, bot = h - 4; // body rows
  // tails (behind, lower by 3)
  const tail = (x0: number, dir: number): void => {
    for (let y = top + 4; y <= bot + 3; y++) for (let i = 0; i < T; i++) {
      const x = dir > 0 ? x0 + i : x0 - i;
      const mid = (top + 4 + bot + 3) / 2, notch = 3 - Math.abs(y - mid) * 0.9;
      if (i < notch) continue;
      const edge = y === top + 4 || y === bot + 3 || i < notch + 1;
      c.set(x, y, edge ? 'vermilion.0' : y < mid ? 'vermilion.1' : 'vermilion.0');
    }
  };
  tail(0, 1); tail(w - 1, -1);
  // body
  for (let y = top; y <= bot; y++) for (let x = 4; x < w - 4; x++) {
    let v = 'vermilion.2';
    if (y === top || y === bot) v = 'vermilion.0';
    else if (y === top + 1) v = 'vermilion.3';
    else if (y === top + 2 || y === bot - 2) v = 'straw.3';
    else if (y === bot - 1) v = 'vermilion.1';
    if (x === 4 || x === w - 5) v = 'vermilion.0';
    c.set(x, y, v);
  }
  // fold shadow where body overlaps tails
  for (let y = top + 4; y <= bot; y++) { c.set(5, y, c.get(5, y) && y > top + 2 ? 'vermilion.1' : c.get(5, y)); }
  c.set(4, top, 0); c.set(w - 5, top, 0);
}

/** Day-summary header board: lacquer-edged plank hanging from two red cords. Title text paper.4 / outline ink. */
function header(c: PixelCanvas): void {
  const { w, h } = c, top = 5;
  for (let y = top; y < h; y++) for (let x = 0; x < w; x++) {
    const r = y - top;
    c.set(x, y, r === 1 ? 'wood.3' : r === 2 ? 'wood.2' : r >= h - top - 3 ? 'wood.0' : 'wood.1');
  }
  rings(c, 0, top, w, h - top, [ring('wood.0'), { top: 'wood.4', left: 'wood.3', right: 'wood.1', bottom: 'wood.1' }]);
  roundCorners(c, 1, 0, top, w, h - top);
  // vermilion lacquer end caps (in the corners), brass pins
  for (const x0 of [1, w - 5]) for (let y = top + 1; y < h - 1; y++) for (let i = 0; i < 4; i++) {
    const r = y - top;
    c.set(x0 + i, y, r === 1 ? 'vermilion.3' : r >= h - top - 3 ? 'vermilion.1' : 'vermilion.2');
  }
  for (const x of [2, w - 3]) { c.set(x, top + 3, 'straw.4'); c.set(x, top + 4, 'straw.1'); }
  // cords
  for (const x of [6, w - 7]) { for (let y = 0; y < top; y++) c.set(x + (y < 2 ? (x < w / 2 ? 1 : -1) : 0), y, y % 2 ? 'vermilion.1' : 'vermilion.2'); }
}

/** Hotbar tray: a long lacquered tray the slots sit in (slots drawn on top with 1-2 px gaps). */
function hotbarFrame(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'wood.0');
  rings(c, 0, 0, w, h, [
    ring('wood.0'),
    { top: 'wood.4', left: 'wood.3', right: 'wood.1', bottom: 'wood.1' },
    { top: 'wood.2', left: 'wood.2', right: 'wood.1', bottom: 'wood.1' },
    ring('wood.0'),
  ]);
  roundCorners(c, 1);
  brassCorners(c, 0, 0, w, h, 3);
}

/** Chime counter: dark lacquer plaque with a pierced brass chime coin in its left cap. Draw at height 16. */
function coinPlaque(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'wood.1');
  rings(c, 0, 0, w, h, [ring('wood.0'), { top: 'wood.3', left: 'wood.2', right: 'wood.1', bottom: 'wood.0' }]);
  roundCorners(c, 1);
  // inset paper strip behind the numbers (uniform band from x=15)
  for (let x = 15; x < w - 3; x++) { c.set(x, 3, 'wood.0'); for (let y = 4; y < h - 3; y++) c.set(x, y, y === 4 ? 'paper.2' : 'paper.3'); c.set(x, h - 3, 'wood.2'); }
  for (let y = 3; y < h - 2; y++) { c.set(w - 3, y, 'wood.2'); }
  c.set(w - 3, 3, 'wood.0');
  // coin: brass disc r=5 centred (8, 8) with a square hole, hung from a red cord
  for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) {
    const dx = x + 0.5 - 8, dy = y + 0.5 - 8, d = Math.hypot(dx, dy);
    if (d > 5.6) continue;
    const l = -(dx + dy) / 8;
    let v = d > 4.7 ? 'straw.1' : l > 0.35 ? 'straw.4' : l > -0.2 ? 'straw.3' : 'straw.2';
    if (d > 3.6 && d <= 4.7 && l < -0.1) v = 'straw.1';
    c.set(x, y, v);
  }
  c.rect(7, 7, 2, 2, 'wood.0');
  c.set(6, 6, 'straw.4'); c.set(9, 9, 'straw.4');
  c.set(8, 1, 'vermilion.2'); c.set(8, 2, 'vermilion.1'); c.set(7, 1, 'vermilion.2');
}

/** Key-cap blank (toolkit draws the key label on the top face, y offset 2). */
function keycap(c: PixelCanvas): void {
  const { w, h } = c;
  c.rect(0, 0, w, h, 'paper.4');
  rings(c, 0, 0, w, h, [ring('ink.1'), ringTL('snow.3', 'paper.2')]);
  for (let x = 1; x < w - 1; x++) { c.set(x, h - 2, 'paper.1'); c.set(x, h - 3, 'paper.2'); }
  roundCorners(c, 1);
}

export default [
  nine('ui.panel', 32, 32, [7, 7, 7, 7], lacquerPanel, { content: 7 }),
  nine('ui.panel.slim', 16, 16, [4, 4, 4, 4], slimPanel, { content: 4 }),
  nine('ui.panel.paper', 24, 24, [4, 4, 4, 4], paperSheet, { content: 4 }),
  nine('ui.panel.wood', 34, 34, [5, 5, 5, 5], woodPanel, { content: 5 }),
  nine('ui.panel.dark', 16, 16, [4, 4, 4, 4], darkPanel, { content: 4 }),
  nine('ui.tooltip', 30, 18, [10, 7, 4, 4], tooltip, { content: [10, 4, 4, 3] }),
  nine('ui.dialogue', 48, 36, [10, 7, 10, 7], dialogue, { content: [12, 6, 12, 6] }),
  nine('ui.dialogue.portrait', 54, 54, [3, 3, 3, 3], portraitWindow, { content: 3 }),
  nine('ui.nameplate', 32, 14, [5, 6, 5, 3], nameplate, { content: [5, 3, 5, 2] }),
  nine('ui.choice', 24, 14, [10, 10, 3, 3], choice, { content: [10, 2, 3, 2] }),
  nine('ui.choice.selected', 24, 14, [10, 10, 3, 3], choiceSelected, { content: [10, 2, 3, 2] }),
  nine('ui.toast', 28, 18, [8, 5, 4, 5], toast, { content: [7, 4, 4, 4] }),
  nine('ui.prompt', 24, 18, [9, 5, 5, 8], prompt, { content: [4, 3, 4, 6], tail: [5, 17] }),
  nine('ui.input', 24, 14, [3, 3, 3, 3], input, { content: 3 }),
  nine('ui.divider', 24, 5, [8, 0, 8, 0], divider),
  nine('ui.banner', 48, 20, [13, 9, 13, 10], banner, { content: [13, 3, 13, 5] }),
  nine('ui.summary.header', 40, 24, [10, 9, 10, 4], header, { content: [6, 6, 6, 3] }),
  nine('ui.hotbar.frame', 24, 24, [5, 5, 5, 5], hotbarFrame, { content: 4 }),
  nine('ui.coin.plaque', 40, 16, [16, 13, 4, 2], coinPlaque, { content: [17, 4, 4, 3] }),
  nine('ui.key', 12, 13, [3, 3, 3, 5], keycap, { content: [2, 2, 2, 4] }),
];
