/**
 * Decor: rugs (layer 'floor'), potted plants and bonsai, vases (one with seasonal branches: `@spring/@autumn/@winter`
 * variants), wall scrolls, wall shelves, clocks and mirrors.
 * Wall pieces are drawn on a 32 px tall canvas: they sit on the LOWER row of a 2-row wall face (anchor = the floor line)
 * and hang in the plaster band above the wainscot rail.
 */
import { Mask, outline, shade, sprite, type PixelCanvas } from '@/art/kit';
import type { SpriteSource } from '@/core/art';
import { dots, fill, fw, h3, jar, obj, objSheet, woodBox } from './lib';

// ---------------------------------------------------------------------------------------------- rugs

type RugPaint = (i: number, j: number, w: number, h: number) => string | 0;

/** Rug on the floor layer: canvas = footprint + 2, anchor 1 px above the bottom so the body sits on the footprint. */
function rug(id: string, tw: number, th: number, paint: RugPaint, round = false): SpriteSource {
  const W = tw * 16 + 2, H = th * 16 + 2;
  return sprite({
    id: `obj.${id}`, w: W, h: H, anchor: [W / 2, H - 1], meta: { shadow: 'none', layer: 'floor' },
    draw: (c) => {
      const w = tw * 16 - 2, h = th * 16 - 2, x0 = 2, y0 = 2;
      const m = round ? new Mask(W, H).addEllipse(x0 + w / 2, y0 + h / 2, w / 2, h / 2) : Mask.rect(W, H, x0, y0, w, h);
      m.each((x, y) => { const v = paint(x - x0, y - y0, w, h); if (v) c.set(x, y, v); });
      // thickness: darker bottom edge row
      m.each((x, y) => { if (!m.has(x, y + 1)) c.set(x, y, shadeDown(c.get(x, y))); });
      outline(c, {});
    },
  });
}
const shadeDown = (i: number): number => shade(i, -1);

/** Ring-and-dot crest (the lantern motif) centred at (cx, cy) in rug-local coords. */
const crest = (i: number, j: number, cx: number, cy: number): number => {
  const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cy);
  return d < 1.1 ? 2 : d > 2.2 && d < 3.4 ? 1 : 0;
};

const rugSmall: RugPaint = (i, j, w, h) => {
  if (i === 0 || j === 0 || i === w - 1 || j === h - 1) return 'vermilion.1';
  if (i === 1 || j === 1 || i === w - 2 || j === h - 2) return 'paper.3';
  if (i === 2 || j === 2 || i === w - 3 || j === h - 3) return 'vermilion.1';
  for (const cx of [w * 0.25, w * 0.5, w * 0.75]) { const k = crest(i, j, cx, h / 2); if (k) return k === 2 ? 'straw.3' : 'paper.3'; }
  return (i + j) % 2 === 0 && j % 4 === 0 ? 'vermilion.3' : 'vermilion.2';
};

const rugRound: RugPaint = (i, j, w, h) => {
  const d = Math.hypot((i + 0.5 - w / 2) / (w / 2), (j + 0.5 - h / 2) / (h / 2));
  const ring = Math.floor(d * 7);
  const cols = ['straw.3', 'clay.2', 'straw.2', 'indigo.2', 'straw.3', 'clay.1', 'straw.1', 'straw.1'];
  const braid = (i + j * 2) % 4 === 0;
  const base = cols[Math.min(7, ring)];
  return braid ? shadeName(base) : base;
};
const shadeName = (n: string): string => { const [r, s] = n.split('.'); return `${r}.${Math.max(0, Number(s) - 1)}`; };

const rugLarge: RugPaint = (i, j, w, h) => {
  const e = Math.min(i, j, w - 1 - i, h - 1 - j);
  if (e === 0) return 'indigo.0';
  if (e < 3) return e === 1 ? 'paper.3' : 'paper.2';
  if (e === 3) return 'straw.2';
  if (e === 5 && (i + j) % 3 === 0) return 'indigo.3';
  // nine-dot medallion: ring of 8 dots + one in the centre
  const cx = w / 2, cy = h / 2;
  const d = Math.hypot((i + 0.5 - cx) / 1.3, j + 0.5 - cy);
  if (d < 1.2) return 'straw.4';
  if (d > 6 && d < 7) return 'straw.2';
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    if (Math.hypot(i + 0.5 - (cx + Math.cos(a) * 6.5), j + 0.5 - (cy + Math.sin(a) * 4.2)) < 1) return 'straw.3';
  }
  if (d < 6) return 'indigo.3';
  return 'indigo.2';
};

const rugRunner: RugPaint = (i, j, w) => {
  if (i === 0 || i === w - 1) return 'tea.1';
  if (i === 1 || i === w - 2) return 'paper.3';
  if (j % 2 === 0 && (j < 2 || j > 42)) return 'paper.2'; // fringed ends
  const dj = (j % 8) - 4, di = i + 0.5 - w / 2;
  const diamond = Math.abs(dj) + Math.abs(di);
  if (diamond < 2) return 'straw.3';
  if (diamond > 3.5 && diamond < 4.6) return 'tea.4';
  return 'tea.2';
};

const rugWoven: RugPaint = (i, j, w) => {
  if (i < 2 || i > w - 3) return j % 2 === 0 ? 'paper.3' : 0; // fringe
  const bands = ['plum.2', 'plum.2', 'paper.3', 'straw.2', 'straw.2', 'paper.3', 'indigo.2', 'indigo.2', 'indigo.2', 'paper.3', 'clay.2', 'clay.2', 'paper.3'];
  const b = bands[Math.floor(j / 2.3) % bands.length];
  return (i + j) % 6 === 0 ? shadeName(b) : b;
};

// ---------------------------------------------------------------------------------------------- plants

function pot(c: PixelCanvas, cx: number, by: number, w: number, h: number, ramp = 'clay'): void {
  const x = cx - Math.floor(w / 2);
  const n = ramp === 'clay' ? 4 : 5;
  fill(c, x, by - h + 1, w, h, (i, j) => {
    const inset = j > h - 3 ? 1 : 0;
    if (i < inset || i >= w - inset) return 0;
    if (j === 0) return `${ramp}.${n - 1}`;
    if (j === 1) return `${ramp}.${n - 4 < 0 ? 0 : n - 4}`;
    return i < 2 ? `${ramp}.${n - 1}` : i > w - 3 ? `${ramp}.${n - 4 < 0 ? 0 : n - 4}` : `${ramp}.${n - 2}`;
  });
  c.hline(x + 1, x + w - 2, by - h + 2, 'earth.1');
}

function frond(c: PixelCanvas, x0: number, y0: number, dx: number, dy: number, len: number, ramp: string, lit: number): void {
  for (let k = 0; k < len; k++) {
    const t = k / len;
    const x = Math.round(x0 + dx * k), y = Math.round(y0 + dy * k + t * t * 3);
    c.set(x, y, `${ramp}.${t < 0.3 ? lit - 1 : lit}`);
    if (k % 2 === 0 && k > 0 && k < len - 1) { c.set(x, y - 1, `${ramp}.${lit}`); c.set(x, y + 1, `${ramp}.${lit - 2}`); }
  }
}

function plantFern(c: PixelCanvas): void {
  const cx = 9, by = c.h - 2;
  // a full Boston-style fern: long arching fronds (the upright ones longest), tips drooping past the pot rim; back
  // fronds first and darker so the crown has depth
  const fr: Array<[number, number, number, number]> = [
    [-0.4, -1, 2, 11], [0.45, -1, 2, 11], [-0.95, -0.35, 3, 9], [0.95, -0.35, 2, 9], [-0.7, -0.8, 4, 10],
    [0.7, -0.8, 3, 10], [-0.1, -1, 4, 12], [-1, 0.05, 3, 8], [1, 0.05, 2, 8], [0.25, -1, 3, 11],
  ];
  for (const [dx, dy, lit, len] of fr) frond(c, cx, by - 9, dx, dy, len, 'leaf', lit);
  pot(c, cx, by, 10, 8, 'clay');
}

function plantBamboo(c: PixelCanvas): void {
  const cx = 9, by = c.h - 2;
  for (const [sx, top, lit] of [[cx - 3, 6, 3], [cx, 2, 4], [cx + 3, 9, 2]] as const) {
    for (let y = top; y < by - 8; y++) { c.set(sx, y, `bamboo.${lit}`); c.set(sx + 1, y, `bamboo.${lit - 1}`); if ((y - top) % 6 === 5) { c.set(sx, y, 'bamboo.0'); c.set(sx + 1, y, 'bamboo.0'); } }
    // leaves
    for (const [lx, ly, d] of [[sx - 1, top + 2, -1], [sx + 2, top + 4, 1], [sx - 1, top + 9, -1], [sx + 2, top + 12, 1]] as const)
      for (let k = 0; k < 4; k++) c.set(lx + d * k, ly + (k >> 1), k < 2 ? 'leaf.4' : 'leaf.3');
  }
  pot(c, cx, by, 12, 9, 'slate');
}

/** Bonsai on a shallow glazed tray: gnarled trunk + foliage pads. ramp = foliage ramp. */
function bonsai(c: PixelCanvas, ramp: string, n: number): void {
  const cx = 9, by = c.h - 2;
  // stand
  fill(c, cx - 7, by - 2, 15, 3, (i, j) => (j === 0 ? 'wood.3' : i < 2 || i > 12 ? 'wood.1' : j === 2 ? 0 : 'wood.1'));
  // tray (indigo glaze)
  fill(c, cx - 6, by - 6, 13, 4, (i, j) => (j === 0 ? 'indigo.4' : j === 3 ? 'indigo.1' : i < 3 ? 'indigo.3' : 'indigo.2'));
  c.hline(cx - 5, cx + 5, by - 7, 'moss.3');
  // trunk: an S-curve leaning left then right
  const pts: Array<[number, number]> = [[cx, by - 7], [cx, by - 8], [cx - 1, by - 9], [cx - 2, by - 10], [cx - 2, by - 11], [cx - 1, by - 12], [cx, by - 13], [cx + 1, by - 14], [cx + 2, by - 15], [cx + 2, by - 16]];
  for (const [x, y] of pts) { c.set(x, y, 'wood.2'); c.set(x + 1, y, 'wood.1'); }
  c.line(cx - 2, by - 11, cx - 5, by - 13, 'wood.1');
  c.line(cx + 2, by - 15, cx + 5, by - 17, 'wood.1');
  // foliage pads: flat clouds lit on top
  const pads: Array<[number, number, number, number]> = [[cx - 5, by - 14, 4, 2], [cx + 5, by - 18, 4, 2], [cx + 1, by - 19, 4.5, 2.2]];
  for (const [px, py, rx, ry] of pads) {
    const m = new Mask(c.w, c.h).addEllipse(px, py, rx, ry);
    m.each((x, y) => {
      const top = !m.has(x, y - 1), low = !m.has(x, y + 1);
      const tuft = h3(x, y, 5) < 0.25;
      c.set(x, y, top ? `${ramp}.${n - 1}` : low ? `${ramp}.${n - 4}` : tuft ? `${ramp}.${n - 2}` : `${ramp}.${n - 3}`);
    });
  }
}

function plantCamellia(c: PixelCanvas): void {
  const cx = 9, by = c.h - 2;
  const bush = new Mask(c.w, c.h).addEllipse(cx, by - 14, 6, 5).addEllipse(cx - 3, by - 11, 4, 3).addEllipse(cx + 3, by - 11, 4, 3);
  bush.each((x, y) => {
    const u = (x - cx) / 6, v = (y - (by - 14)) / 5;
    const l = -u * 0.6 - v * 0.8 + (h3(x >> 1, y >> 1, 3) - 0.5) * 0.6;
    c.set(x, y, l > 0.5 ? 'leaf.3' : l > -0.2 ? 'leaf.2' : 'leaf.1');
  });
  for (const [fx, fy] of [[cx - 3, by - 16], [cx + 2, by - 17], [cx + 4, by - 12], [cx - 4, by - 11], [cx, by - 13]] as const) {
    dots(c, [[fx, fy], [fx + 1, fy], [fx, fy + 1]], 'vermilion.3'); c.set(fx + 1, fy + 1, 'vermilion.1'); c.set(fx, fy, 'blossom.4');
  }
  pot(c, cx, by, 10, 7, 'stone');
}

// ---------------------------------------------------------------------------------------------- vases

/** Branches in a vase; season picks the branch dressing. */
function vaseBranches(c: PixelCanvas, season: 'spring' | 'summer' | 'autumn' | 'winter'): void {
  const cx = 9, by = c.h - 2;
  // branches (wood twigs)
  const tw: Array<[number, number, number, number]> = [[cx, by - 9, cx - 5, by - 22], [cx, by - 9, cx + 4, by - 24], [cx - 1, by - 12, cx - 7, by - 16], [cx + 1, by - 14, cx + 6, by - 17]];
  for (const [x0, y0, x1, y1] of tw) c.line(x0, y0, x1, y1, 'wood.1');
  const tips: Array<[number, number]> = [[cx - 5, by - 22], [cx + 4, by - 24], [cx - 7, by - 16], [cx + 6, by - 17], [cx - 3, by - 17], [cx + 2, by - 19], [cx - 1, by - 20]];
  for (const [x, y] of tips) {
    if (season === 'spring') { dots(c, [[x, y], [x + 1, y], [x, y + 1]], 'blossom.4'); c.set(x + 1, y + 1, 'blossom.2'); c.set(x, y, 'blossom.5'); }
    else if (season === 'summer') { dots(c, [[x, y], [x + 1, y], [x, y + 1], [x - 1, y + 1]], 'leaf.4'); c.set(x + 1, y + 1, 'leaf.2'); }
    else if (season === 'autumn') { dots(c, [[x, y], [x + 1, y], [x, y + 1], [x - 1, y]], 'autumn.3'); c.set(x, y, 'autumn.4'); c.set(x + 1, y + 1, 'autumn.1'); }
    else { c.set(x, y, 'vermilion.3'); c.set(x + 1, y + 1, 'vermilion.2'); c.set(x, y - 1, 'snow.3'); }
  }
  // vase: tall-necked, glazed slate blue
  jar(c, cx, by, 8, 8, 'slate', null);
  fill(c, cx - 1, by - 11, 3, 3, (i) => (i === 0 ? 'slate.4' : i === 2 ? 'slate.1' : 'slate.3'));
}

function vaseTall(c: PixelCanvas): void {
  const cx = 9, by = c.h - 2;
  const m = new Mask(c.w, c.h).addEllipse(cx, by - 6, 5, 6).addRect(cx - 2, by - 19, 4, 8).addEllipse(cx, by - 19, 3, 1.3);
  m.each((x, y) => {
    const u = (x + 0.5 - cx) / 5;
    c.set(x, y, u < -0.45 ? 'moss.5' : u < 0.25 ? 'moss.4' : u < 0.6 ? 'moss.3' : 'moss.2');
  });
  c.hline(cx - 2, cx + 1, by - 20, 'moss.1');
  c.hline(cx - 3, cx + 3, by - 8, 'moss.2');
}

function vaseRound(c: PixelCanvas): void {
  const cx = 9, by = c.h - 2;
  // a squat porcelain jar: a broad shouldered globe on a foot ring, a short neck and a rolled lip; four tones with a
  // bright glaze highlight upper-left, cool shade lower-right; a painted indigo band of waves between two lines
  const gy = by - 6.5;
  const body = new Mask(c.w, c.h).addEllipse(cx, gy, 6.4, 5.6);
  body.each((x, y) => {
    const u = (x + 0.5 - cx) / 6.4, v = (y + 0.5 - gy) / 5.6;
    const l = -u * 0.65 - v * 0.55;
    let col = l > 0.55 ? 'white' : l > 0.15 ? 'snow.3' : l > -0.35 ? 'snow.2' : l > -0.7 ? 'snow.1' : 'snow.0';
    const band = Math.round(gy + 0.5);
    if (y === band - 2 || y === band + 2) col = 'indigo.2';
    else if (Math.abs(y - band) <= 1) col = (x + (y === band ? 0 : 2)) % 4 === 0 ? 'indigo.3' : y === band ? 'indigo.1' : col;
    c.set(x, y, col);
  });
  fill(c, cx - 2, by - 14, 5, 3, (i, j) => (j === 0 ? (i === 4 ? 'snow.1' : 'snow.3') : i === 0 ? 'snow.3' : i === 4 ? 'snow.0' : 'snow.2')); // neck
  fill(c, cx - 3, by - 15, 7, 1, (i) => (i < 3 ? 'snow.3' : 'snow.2')); // lip
  fill(c, cx - 3, by - 1, 7, 1, (i) => (i < 2 ? 'snow.1' : 'snow.0'));  // foot ring
}

// ---------------------------------------------------------------------------------------------- wall pieces

/** Hanging scroll on a 32 px wall canvas. picture paints the inner panel (local coords, 8x16). */
function scroll(c: PixelCanvas, picture: (i: number, j: number) => string | 0): void {
  const x = 4, w = 10;
  c.set(x + 5, 1, 'wood.1'); c.set(x + 4, 2, 'wood.1'); c.set(x + 6, 2, 'wood.1'); // hanging cord
  c.hline(x - 1, x + w, 3, 'wood.2'); c.hline(x - 1, x + w, 4, 'wood.0');
  fill(c, x, 5, w, 19, (i, j) => (i === 0 || i === w - 1 ? 'straw.1' : j < 2 || j > 16 ? 'indigo.2' : 'paper.4'));
  fill(c, x + 1, 7, w - 2, 15, (i, j) => picture(i, j) || (j > 12 ? 'paper.3' : 0));
  c.hline(x - 1, x + w, 24, 'wood.2'); c.hline(x - 1, x + w, 25, 'wood.0');
  dots(c, [[x - 2, 24], [x + w + 1, 24]], 'wood.3');
}

const picMountain = (i: number, j: number): string | 0 => {
  const r1 = 6 + Math.abs(i - 3) * 1.4, r2 = 9 + Math.abs(i - 6) * 1.1;
  if (j > r2) return j > 12 ? 'slate.2' : 'slate.3';
  if (j > r1) return 'slate.4';
  if (i === 6 && j === 2) return 'vermilion.2';
  return 0;
};
const picCrane = (i: number, j: number): string | 0 => {
  const body: Array<[number, number]> = [[2, 6], [3, 6], [4, 6], [3, 7], [4, 7], [5, 7], [5, 5], [6, 4], [6, 3], [7, 3]];
  if (body.some(([x, y]) => x === i && y === j)) return 'snow.3';
  if (i === 1 && j === 5) return 'ink.1';
  if (j === 8 && (i === 3 || i === 4)) return 'ink.2';
  if (j > 8 && j < 12 && (i === 3 || i === 5)) return 'ink.2';
  if (i === 7 && j === 2) return 'vermilion.3';
  if (j >= 12 && (i + j) % 3 === 0) return 'water.3';
  return 0;
};
const picBrush = (i: number, j: number): string | 0 => {
  // invented brush glyphs: three stacked strokes columns
  const marks: Array<[number, number]> = [[3, 1], [4, 1], [3, 2], [2, 3], [3, 3], [4, 3], [5, 3], [3, 4], [4, 5], [4, 6], [3, 7], [2, 8], [4, 8], [5, 8], [3, 9], [3, 10], [4, 11], [2, 12]];
  if (marks.some(([x, y]) => x === i && y === j)) return 'ink.1';
  if (i === 6 && j === 12) return 'vermilion.2';
  if (i === 6 && j === 11) return 'vermilion.3';
  return 0;
};
const picLantern = (i: number, j: number): string | 0 => {
  const d = Math.hypot((i + 0.5 - 4) / 3, (j + 0.5 - 6) / 3.6);
  if (j === 1 && i > 2 && i < 6) return 'wood.1';
  if (j === 10 && i > 2 && i < 6) return 'wood.1';
  if (d < 1) return d < 0.45 ? 'straw.3' : 'vermilion.3';
  if (i === 4 && j > 10 && j < 13) return 'vermilion.2';
  return 0;
};

function wallShelf(c: PixelCanvas, tw: number): void {
  const x = 1, W = tw * 16, sy = 15;
  // brackets
  for (const bx of [x + 2, x + W - 4]) { c.vline(bx, sy + 1, sy + 4, 'wood.1'); c.set(bx + 1, sy + 1, 'wood.1'); }
  fill(c, x, sy - 1, W, 3, (i, j) => (j === 0 ? 'wood.4' : j === 2 ? 'wood.0' : i < W * 0.6 ? 'wood.3' : 'wood.2'));
  // items
  jar(c, x + 4, sy - 1, 5, 6, 'clay', 'wood');
  fill(c, x + 9, sy - 4, 5, 3, (i, j) => (j === 0 ? ['vermilion.3', 'indigo.3', 'tea.4'][i % 3] : ['vermilion.1', 'indigo.1', 'tea.2'][i % 3]));
  if (tw === 2) {
    // standing plate, small bowl, a tiny plant
    const plate = new Mask(c.w, c.h).addEllipse(x + 19, sy - 5, 3.5, 3.5);
    plate.each((px, py) => c.set(px, py, Math.hypot(px + 0.5 - (x + 19), py + 0.5 - (sy - 5)) < 2 ? 'indigo.3' : 'snow.2'));
    fill(c, x + 24, sy - 3, 4, 2, (i, j) => (j === 0 ? 'snow.3' : i === 3 ? 'snow.0' : 'snow.1'));
    jar(c, x + 30, sy - 1, 3, 3, 'clay', null);
    dots(c, [[x + 29, sy - 5], [x + 30, sy - 6], [x + 31, sy - 5], [x + 30, sy - 5]], 'leaf.4');
  }
}

function wallClock(c: PixelCanvas, f: number): void {
  const x = 4, w = 10;
  // case
  fill(c, x, 4, w, 20, (i, j) => (j === 0 ? 'wood.4' : i === 0 ? 'wood.3' : i === w - 1 || j === 19 ? 'wood.0' : 'wood.2'));
  // dial
  const cx = x + 5, cy = 9;
  const dial = new Mask(c.w, c.h).addEllipse(cx, cy, 3.6, 3.6);
  dial.each((px, py) => c.set(px, py, 'paper.4'));
  dots(c, [[cx, cy - 3], [cx + 3, cy], [cx, cy + 3], [cx - 3, cy]], 'ink.2');
  c.vline(cx, cy - 2, cy, 'ink.0'); c.hline(cx, cx + 1, cy, 'ink.0');
  // pendulum window
  fill(c, x + 2, 14, 6, 8, (i, j) => (i === 0 || j === 0 ? 'wood.0' : 'ink.1'));
  const sw = [-1, 0, 1, 0][f % 4];
  c.vline(cx + Math.round(sw * 0.5), 15, 18, 'straw.2');
  dots(c, [[cx + sw, 19], [cx + sw - 1, 19], [cx + sw, 20], [cx + sw - 1, 20]], 'straw.3');
  c.set(cx + sw - 1, 19, 'straw.4');
}

function tallClock(c: PixelCanvas, f: number): void {
  const x = 3, w = 12, by = c.h - 2;
  woodBox(c, x, by - 34, w, 2, 33, { steps: [4, 3, 2, 2, 1], grain: false });
  // hood with a little roof
  fill(c, x - 1, by - 36, w + 2, 3, (i, j) => (j === 0 ? 'wood.4' : j === 2 ? 'wood.0' : i < 7 ? 'wood.3' : 'wood.2'));
  const cx = x + 6, cy = by - 27;
  const dial = new Mask(c.w, c.h).addEllipse(cx, cy, 4, 4);
  dial.each((px, py) => c.set(px, py, Math.hypot(px + 0.5 - cx, py + 0.5 - cy) > 3.2 ? 'straw.2' : 'paper.4'));
  c.vline(cx, cy - 2, cy, 'ink.0'); c.line(cx, cy, cx - 2, cy + 1, 'ink.0');
  // pendulum window
  fill(c, x + 3, by - 20, 6, 14, (i, j) => (i === 0 || j === 0 ? 'wood.0' : 'ink.1'));
  const sw = [-1, 0, 1, 0][f % 4];
  c.vline(cx, by - 19, by - 11, 'straw.2');
  dots(c, [[cx + sw, by - 10], [cx + sw - 1, by - 10], [cx + sw, by - 9], [cx + sw - 1, by - 9]], 'straw.3');
  c.hline(x, x + w - 1, by - 3, 'wood.1');
}

function mirrorWall(c: PixelCanvas): void {
  const cx = 9, cy = 11;
  const frame = new Mask(c.w, c.h).addEllipse(cx, cy, 6, 7);
  const glass = new Mask(c.w, c.h).addEllipse(cx, cy, 4.5, 5.5);
  frame.each((x, y) => c.set(x, y, x < cx - 2 || y < cy - 4 ? 'wood.3' : 'wood.1'));
  glass.each((x, y) => {
    const d = x - cx + (y - cy);
    c.set(x, y, d > -4 && d < -1 ? 'sky.3' : d > 1 && d < 3 ? 'sky.2' : 'sky.1');
  });
  c.set(cx, cy - 7, 'straw.3'); c.set(cx, cy - 8, 'straw.2');
}

function mirrorStand(c: PixelCanvas): void {
  const x = 2, W = 14, by = c.h - 2;
  // little two-drawer base
  woodBox(c, x, by - 9, W, 3, 7, { steps: [4, 3, 3, 2, 1], grain: false });
  for (const dy of [by - 5]) { c.hline(x + 1, x + W - 2, dy - 1, 'wood.1'); c.set(x + 7, dy + 1, 'straw.3'); }
  // posts + oval mirror
  c.vline(x + 1, by - 22, by - 10, 'wood.2'); c.vline(x + W - 2, by - 22, by - 10, 'wood.1');
  const cx = x + 7, cy = by - 17;
  const fr = new Mask(c.w, c.h).addEllipse(cx, cy, 5, 6);
  fr.each((px, py) => c.set(px, py, px < cx ? 'wood.3' : 'wood.1'));
  new Mask(c.w, c.h).addEllipse(cx, cy, 3.5, 4.5).each((px, py) => {
    const d = px - cx + (py - cy);
    c.set(px, py, d > -4 && d < -1 ? 'sky.3' : 'sky.1');
  });
  // comb on top
  fill(c, x + 10, by - 11, 3, 1, () => 'vermilion.2');
}

const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
const wall = (id: string, w: number, draw: (c: PixelCanvas) => void): SpriteSource => obj(id, w, 32, draw, { meta: { wall: true } });

export default [
  rug('furn.rug_small', 2, 1, rugSmall),
  rug('furn.rug_round', 2, 2, rugRound, true),
  rug('furn.rug_large', 3, 2, rugLarge),
  rug('furn.rug_runner', 1, 3, rugRunner),
  rug('furn.rug_woven', 3, 2, rugWoven),
  obj('furn.plant_fern', fw(1), 24, plantFern),
  obj('furn.plant_bamboo', fw(1), 36, plantBamboo),
  obj('furn.plant_camellia', fw(1), 24, plantCamellia),
  obj('furn.bonsai_pine', fw(1), 24, (c) => bonsai(c, 'cedar', 5)),
  obj('furn.bonsai_maple', fw(1), 24, (c) => bonsai(c, 'autumn', 6)),
  obj('furn.vase_branches', fw(1), 28, (c) => vaseBranches(c, 'summer'), { meta: { seasonal: true } }),
  ...SEASONS.filter((s) => s !== 'summer').map((s) => obj(`furn.vase_branches@${s}`, fw(1), 28, (c) => vaseBranches(c, s), { meta: { seasonal: true } })),
  obj('furn.vase_tall', fw(1), 24, vaseTall),
  obj('furn.vase_round', fw(1), 18, vaseRound),
  wall('furn.scroll_mountain', fw(1), (c) => scroll(c, picMountain)),
  wall('furn.scroll_crane', fw(1), (c) => scroll(c, picCrane)),
  wall('furn.scroll_brush', fw(1), (c) => scroll(c, picBrush)),
  wall('furn.scroll_lantern', fw(1), (c) => scroll(c, picLantern)),
  wall('furn.wall_shelf', fw(1), (c) => wallShelf(c, 1)),
  wall('furn.wall_shelf_long', fw(2), (c) => wallShelf(c, 2)),
  objSheet('furn.clock_wall', fw(1), 32, 4, wallClock, { meta: { wall: true }, anims: { tick: { frames: [0, 1, 2, 3], fps: 2 } } }),
  objSheet('furn.clock_tall', fw(1), 40, 4, tallClock, { anims: { tick: { frames: [0, 1, 2, 3], fps: 2 } } }),
  wall('furn.mirror_wall', fw(1), mirrorWall),
  obj('furn.mirror_stand', fw(1), 26, mirrorStand),
] satisfies SpriteSource[];

