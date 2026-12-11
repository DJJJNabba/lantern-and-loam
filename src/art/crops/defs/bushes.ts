/**
 * Perennial bushes: six tea cultivars and three berry bushes. Frames: growth 0..n, picked (n+1), dormant (n+2).
 * Tea is a clipped "plucking table": a low glossy dome with a flat top; when ready a bright new flush of 2-leaves-and-
 * a-bud stands on the table. Picked = the table sheared flat; dormant = dull, darker, no flush (off-season).
 */
import { Mask, canopy, hash3, rampOf, type Ink, type PixelCanvas } from '@/art/kit';

const rampStep = (i: number): number => rampOf(i)?.step ?? 0;
import { CX, GY, curve, fruit, stamp } from '../lib/draw';
import { cutting } from '../lib/seedlings';
import type { CropArt, Growth } from '../lib/sheet';

const B = GY - 1;

/** Bush body mask for growth step: small round (k1/k2), medium dome, full flat-topped table. */
function bodyMask(size: 'small' | 'mid' | 'full', table: boolean, top = 16): Mask {
  const m = new Mask(16, 32);
  if (size === 'small') m.addEllipse(8, B - 3, 4.2, 3.6);
  else if (size === 'mid') m.addEllipse(8, B - 4.5, 6, 5).addEllipse(5.5, B - 6, 3.5, 3).addEllipse(10.5, B - 6, 3.5, 3);
  else {
    m.addEllipse(8, B - 6, 7.2, 6.5).addEllipse(4, B - 7, 4, 5.5).addEllipse(12, B - 7, 4, 5.5);
    if (table) for (let y = 0; y < top; y++) for (let x = 0; x < 16; x++) m.set(x, y, false);
    if (table) for (let x = 2; x <= 13; x++) m.set(x, top, true);
  }
  // lift the canopy off the ground so the woody stems show beneath
  for (let x = 0; x < 16; x++) m.set(x, B, false);
  return m;
}

function stems(c: PixelCanvas, n: number): void {
  const xs = n >= 3 ? [CX - 2, CX + 1, CX + 3] : [CX, CX + 2];
  for (const x of xs) { c.set(x, B, 'wood.2'); c.set(x, B - 1, 'wood.1'); }
}

interface TeaStyle {
  ramp: string;
  steps: number[];
  clump: number;
  /** Draw the flush on the table top at column x (top row y). */
  flush(c: PixelCanvas, x: number, y: number, i: number): void;
  every: number;
  seed: number;
}

function teaBush(c: PixelCanvas, g: Growth, st: TeaStyle): void {
  if (g.k === 1) return cutting(c, 'tea');
  const size = g.k === 2 ? 'small' : g.k === 3 ? 'mid' : 'full';
  const shape = bodyMask(size, size === 'full');
  stems(c, size === 'small' ? 2 : 3);
  c.paintMask(shape.shrink(1), `${st.ramp}.0`);
  canopy(c, shape, { ramp: st.ramp, steps: st.steps, clump: size === 'small' ? 2.2 : st.clump, spacing: 1.0, seed: st.seed, bias: g.stage === 'dormant' ? -0.08 : -0.02 });
  // glossy glints: a few single lightest pixels on lit clump crowns
  if (g.stage !== 'dormant') for (const [x, y] of [[4, 18], [7, 20], [3, 21], [9, 17]] as const) if (shape.has(x, y) && shape.has(x - 1, y)) c.set(x, y, `${st.ramp}.5`);
  if (size !== 'full') return;
  // table top row
  const topY = (x: number): number => { let y = 0; while (y < 32 && !shape.has(x, y)) y++; return y; };
  if (g.stage === 'ripe') {
    // the whole table top flushes bright, then shoots stand on it
    for (let x = 1; x < 15; x++) { const y = topY(x); if (y < 32) { c.set(x, y, `tea.${hash3(x, 1, st.seed) < 0.5 ? 5 : 4}`); if (hash3(x, 2, st.seed) < 0.6) c.set(x, y + 1, 'tea.4'); } }
    for (let x = 2, i = 0; x <= 13; x += st.every, i++) st.flush(c, x, topY(x), i);
  } else if (g.stage === 'picked') {
    // freshly sheared: a flat, darker top edge with pale cut stubs
    for (let x = 1; x < 15; x++) { const y = topY(x); if (y < 32) { c.set(x, y, `${st.ramp}.2`); if (hash3(x, 3, st.seed) < 0.3) c.set(x, y - 1, 'tea.3'); } }
  } else if (g.stage === 'dormant') {
    // dull winter-hardened leaves, a few bronzed ones, bare twig tips poking out
    shape.each((x, y) => { const v = c.get(x, y); if (v) c.set(x, y, hash3(x, y, 77) < 0.05 ? 'wood.2' : `${st.ramp}.${Math.max(0, (rampStep(v)) - 1)}`); });
    for (const x of [3, 8, 12]) { const y = topY(x); c.set(x, y - 1, 'wood.2'); }
  }
}

const flushPair = (hi: Ink, mid: Ink) => (c: PixelCanvas, x: number, y: number, i: number): void => {
  c.set(x, y - 1, mid); c.set(x + 1, y - 1, hi); c.set(x + (i % 2), y - 2, hi);
};

export const tea_kettlewick: CropArt = {
  id: 'tea_kettlewick', seed: 'wood.3',
  draw: ({ plant: c }, g) => teaBush(c, g, { ramp: 'tea', steps: [0, 1, 2, 3, 4], clump: 2.8, every: 3, seed: 4, flush: flushPair('tea.5', 'tea.4') }),
};

/** Posy's rooted cutting (content row `tea_kettlewick_rooted`, drawn with the Kettlewick bush; the row points its
 *  `sprite` at `crop.tea_kettlewick`, this sheet only keeps the one-drawing-per-row rule honest). */
export const tea_kettlewick_rooted: CropArt = { ...tea_kettlewick, id: 'tea_kettlewick_rooted' };

export const tea_cloud_needle: CropArt = {
  id: 'tea_cloud_needle', seed: 'wood.3',
  draw: ({ plant: c }, g) => teaBush(c, g, {
    // finer, paler bush; needle-thin upright pale shoots
    ramp: 'tea', steps: [1, 2, 3, 4, 4], clump: 2.2, every: 2, seed: 9,
    flush: (cv, x, y, i) => { cv.set(x, y - 1, 'tea.4'); cv.set(x, y - 2, 'tea.5'); if (i % 2 === 0) cv.set(x, y - 3, 'mist.4'); },
  }),
};

export const tea_red_terrace: CropArt = {
  id: 'tea_red_terrace', seed: 'wood.3',
  draw: ({ plant: c }, g) => teaBush(c, g, {
    // darker, sun-hardened leaves; bold flush with red-bronze stems
    ramp: 'tea', steps: [0, 0, 1, 2, 3], clump: 3, every: 3, seed: 13,
    flush: (cv, x, y, i) => { cv.set(x, y - 1, 'autumn.2'); cv.set(x + 1, y - 1, 'tea.4'); cv.set(x + 1, y - 2, i % 2 ? 'tea.5' : 'autumn.4'); },
  }),
};

export const tea_broadleaf: CropArt = {
  id: 'tea_broadleaf', seed: 'wood.3',
  draw: ({ plant: c }, g) => teaBush(c, g, {
    // big leathery clumps, a heavier dome; broad flush leaves
    ramp: 'tea', steps: [0, 1, 2, 3, 4], clump: 3.8, every: 4, seed: 21,
    flush: (cv, x, y) => { cv.set(x, y - 1, 'tea.4'); cv.set(x + 1, y - 1, 'tea.4'); cv.set(x, y - 2, 'tea.5'); cv.set(x + 1, y - 2, 'tea.4'); cv.set(x + 2, y - 1, 'tea.3'); },
  }),
};

export const tea_silvertip: CropArt = {
  id: 'tea_silvertip', seed: 'wood.3',
  draw: ({ plant: c }, g) => teaBush(c, g, {
    // silver-downed unopened buds standing on the table
    ramp: 'tea', steps: [0, 1, 2, 3, 4], clump: 2.6, every: 2, seed: 33,
    flush: (cv, x, y, i) => { cv.set(x, y - 1, 'tea.4'); cv.set(x, y - 2, i % 2 ? 'snow.2' : 'mist.3'); if (i % 3 === 0) cv.set(x, y - 3, 'snow.3'); },
  }),
};

export const tea_shade_jade: CropArt = {
  id: 'tea_shade_jade', seed: 'wood.3',
  draw: ({ plant: c }, g) => teaBush(c, g, {
    // shade-grown: deep vivid emerald body, soft jade flush
    ramp: 'moss', steps: [1, 2, 3, 4, 5], clump: 2.8, every: 3, seed: 41,
    flush: flushPair('tea.5', 'moss.5'),
  }),
};

// ---------------------------------------------------------------------------------------------- berries

function berryBody(c: PixelCanvas, g: Growth, ramp: string, steps: number[], seed: number): Mask | null {
  if (g.k === 1) { cutting(c, ramp === 'moss' ? 'moss' : 'leaf'); return null; }
  const shape = bodyMask(g.k === 2 ? 'small' : 'full', false);
  stems(c, 3);
  c.paintMask(shape.shrink(1), `${ramp}.0`);
  canopy(c, shape, { ramp, steps, clump: g.k === 2 ? 2.4 : 3.2, spacing: 1.05, seed, bias: -0.02 });
  return shape;
}

/** Bare arching canes / twigs (dormant berry bushes). */
function bare(c: PixelCanvas, col: Ink, tip: Ink, arch: number): void {
  for (const [dx, dy] of [[-6, -9], [-3, -13], [1, -14], [4, -12], [6, -8]] as const) {
    curve(c, [CX + 0.5, B], [CX + 0.5 + dx * 0.3, B + dy - arch], [CX + 0.5 + dx, B + dy], col);
    c.set(CX + dx, B + dy, tip);
  }
}

export const thimbleberry: CropArt = {
  id: 'thimbleberry', seed: 'wood.3',
  draw({ plant: c, front }, g) {
    // a mound of big soft maple-like leaves; ripe = soft red thimble berries; dormant = bare red canes
    if (g.stage === 'dormant') return bare(c, 'clay.1', 'clay.2', 3);
    const shape = berryBody(c, g, 'leaf', [1, 2, 3, 4, 5], 7);
    if (!shape) return;
    const spots: [number, number][] = [[4, 19], [9, 17], [12, 21], [6, 23], [10, 24], [2, 23]];
    if (g.stage === 'ripe') for (const [x, y] of spots) stamp(front, x, y, ['ab', 'cd'], { a: 'vermilion.4', b: 'vermilion.3', c: 'vermilion.2', d: 'vermilion.1' });
    else if (g.stage === 'picked' || g.k === 2) for (const [x, y] of spots.slice(0, 3)) stamp(front, x, y, ['ab', 'ba'], { a: 'paper.4', b: 'paper.3' });
  },
};

export const lantern_gooseberry: CropArt = {
  id: 'lantern_gooseberry', seed: 'wood.3',
  draw({ plant: c, front }, g) {
    // leafy shrub hung with papery orange husks shaped like tiny lanterns
    if (g.stage === 'dormant') {
      bare(c, 'wood.2', 'wood.3', 1);
      stamp(front, CX + 3, B - 10, ['a', 'b', 'b'], { a: 'wood.2', b: 'paper.1' });
      return;
    }
    const shape = berryBody(c, g, 'leaf', [0, 1, 2, 3, 4], 11);
    if (!shape) return;
    const spots: [number, number][] = [[3, 20], [8, 18], [12, 20], [6, 23], [11, 24]];
    const ripe = g.stage === 'ripe';
    if (ripe || g.stage === 'picked') {
      const n = ripe ? 5 : 2;
      for (const [x, y] of spots.slice(0, n))
        stamp(front, x - 1, y, ['.s.', 'LMD', 'LrD', 'MrD', '.D.'], ripe ? { s: 'leaf.1', L: 'autumn.5', M: 'autumn.4', r: 'autumn.3', D: 'autumn.2' } : { s: 'leaf.1', L: 'tea.4', M: 'tea.3', r: 'tea.3', D: 'tea.2' });
    }
  },
};

export const frost_currant: CropArt = {
  id: 'frost_currant', seed: 'wood.3',
  draw({ plant: c, front }, g) {
    // an upright twiggy shrub of blue-green palmate leaves; ripe = strings of black currants dusted with frost bloom
    if (g.stage === 'dormant') return bare(c, 'wood.1', 'wood.3', 0);
    const shape = berryBody(c, g, 'moss', [1, 2, 3, 4, 5], 17);
    if (!shape) return;
    const strigs: [number, number][] = [[3, 19], [7, 21], [11, 18], [9, 24], [5, 25]];
    if (g.stage === 'ripe') {
      // hanging strings of glossy black-blue berries with a frosty bloom
      for (const [x, y] of strigs) stamp(front, x - 1, y - 1, ['.s.', 'ab.', 'cbd', '.ab', '.cd', '..b'], { s: 'wood.2', a: 'snow.1', b: 'indigo.1', c: 'indigo.2', d: 'indigo.0' });
    } else if (g.stage === 'picked') for (const [x, y] of strigs.slice(0, 2)) { front.set(x, y - 1, 'wood.2'); front.set(x, y, 'tea.3'); front.set(x, y + 1, 'tea.2'); }
    void fruit;
  },
};
