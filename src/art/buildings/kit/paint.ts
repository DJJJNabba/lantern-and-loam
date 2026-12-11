/**
 * Building kit — low-level painters: roof materials, wall materials, windows, doors, lanterns, signs, chimneys,
 * props, moss and snow. Everything paints palette names only. Light from the upper-left; ¾ view.
 * Used by `compose.ts` (parametric buildings) and directly by the custom structures.
 */
import { Mask, PixelCanvas, box3q, hash3, shadeCylinder, stoneWall, ascii, type Ink } from '@/art/kit';
import { pal, rampOf, shade } from '@/art/palette';

export const T = 16;
export type RoofMat = 'slate' | 'shingle' | 'thatch' | 'bark' | 'copper';
export type WallMat = 'plaster' | 'plank' | 'stone' | 'whitestone' | 'log' | 'bamboo' | 'slat' | 'screen';
export type LanternColor = 'amber' | 'red' | 'blue' | 'green' | 'pink';

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const mod = (v: number, n: number): number => ((v % n) + n) % n;

// ------------------------------------------------------------------------------------------------- roof materials

/** Inks per material, dark -> light (index 0 = shadow line, last = sunlit lip). */
export const ROOF_INKS: Record<RoofMat, string[]> = {
  slate: ['slate.0', 'slate.1', 'slate.2', 'slate.3', 'slate.4'],
  shingle: ['wood.0', 'wood.1', 'wood.2', 'wood.3', 'wood.4'],
  thatch: ['wood.0', 'wood.1', 'straw.0', 'straw.1', 'straw.2'],
  bark: ['wood.0', 'earth.1', 'wood.1', 'earth.2', 'wood.2'],
  copper: ['cedar.0', 'cedar.1', 'cedar.2', 'cedar.3', 'cedar.4'],
};

/**
 * Paint a roof face inside `m`. dir 'v' = the slope runs toward the viewer (courses are horizontal bands);
 * 'h' = the slope runs sideways (gable-front side slopes: courses are vertical bands, `ox` = the eave side x).
 * `light` shifts the whole face (+1 lit side, -1 shaded side). `oy` = eave row (courses count up from it).
 */
export function roofFace(c: PixelCanvas, m: Mask, mat: RoofMat, dir: 'v' | 'h', light: number, ox: number, oy: number, seed = 1): void {
  const inks = ROOF_INKS[mat];
  const top = inks.length - 1;
  m.each((x, y) => {
    // a = along the slope (distance from the eave), b = across the slope
    const a = dir === 'v' ? oy - y : Math.abs(x - ox);
    const b = dir === 'v' ? x - ox : y - oy;
    let s = 2;
    if (mat === 'slate' || mat === 'copper') {
      const rh = 5, tw = 4;
      const ia = mod(a, rh), ib = mod(b, tw);
      s = ib === 0 ? 3 : ib === 1 ? 3 : ib === 2 ? 2 : 1; // convex channel: lit left, gap on the right
      if (ia === 0 && ib <= 1) s = Math.min(top, s + 1); // lit tile lip (bottom of each course)
      if (ia === rh - 1) s = Math.max(0, s - 1); // shadow under the course above
      if (mat === 'copper' && hash3(x >> 2, y >> 3, seed) < 0.12) s = Math.min(top, s + 1); // patina blotches
    } else if (mat === 'shingle' || mat === 'bark') {
      const rh = 4, tw = 5;
      const course = Math.floor(a / rh), ia = mod(a, rh);
      const off = (course % 2) * 2;
      const col = Math.floor((b + off) / tw), ib = mod(b + off, tw);
      const tone = hash3(col, course, seed);
      s = tone < 0.25 ? 1 : tone < 0.8 ? 2 : 3;
      if (ia === 0) s = Math.min(top, s + 1);
      if (ia === rh - 1) s = 0;
      if (ib === tw - 1 && ia !== rh - 1) s = Math.max(0, s - 1);
    } else if (mat === 'thatch') {
      const rh = 6;
      const course = Math.floor(a / rh), ia = mod(a, rh);
      const strand = hash3(b, course, seed);
      const len = 2 + Math.floor(hash3(b, course, seed + 3) * 3);
      s = strand < 0.3 ? 2 : strand < 0.8 ? 3 : 4;
      if (ia > len) s = Math.max(1, s - 1); // shorter strands leave the darker layer beneath visible
      if (ia === rh - 1) s = 1; // bundle seam
      if (ia === 0 && strand > 0.5) s = 4;
    }
    c.set(x, y, inks[clamp(s + light, 0, top)]);
  });
}

/** Eave lift for upturned corners: px raised at distance d from the roof end. */
export const eaveLift = (d: number, span = 7, amt = 3): number => (d >= span ? 0 : Math.round(amt * Math.pow((span - d) / span, 1.7)));

/**
 * Front eave edge between x0..x1 whose fascia bottom row is y (with upturned corners for tile roofs, a fat rounded
 * lip for thatch). Returns the mask it painted (part of the roof for snow/moss).
 */
export function eaveEdge(c: PixelCanvas, x0: number, x1: number, y: number, mat: RoofMat, upturn = true): Mask {
  const m = new Mask(c.w, c.h);
  const put = (x: number, yy: number, col: Ink): void => { c.set(x, yy, col); m.set(x, yy); };
  for (let x = x0; x <= x1; x++) {
    const d = Math.min(x - x0, x1 - x);
    const lift = upturn && mat !== 'thatch' ? eaveLift(d) : 0;
    const yb = y - lift;
    if (mat === 'thatch') {
      const k = hash3(x, 5, 7);
      const round = d < 2 ? 1 : 0;
      put(x, yb - 3 + round, k < 0.5 ? 'straw.2' : 'straw.1');
      put(x, yb - 2 + round, 'straw.1');
      put(x, yb - 1, k < 0.3 ? 'wood.1' : 'straw.0');
      put(x, yb, x % 2 ? 'wood.1' : 'straw.0'); // cut ends
    } else if (mat === 'slate' || mat === 'copper') {
      const k = mod(x - x0, 4);
      const r = mat === 'copper' ? 'cedar' : 'slate';
      put(x, yb - 3, k === 1 ? `${r}.4` : k === 3 ? `${r}.1` : `${r}.3`); // tile end caps
      put(x, yb - 2, k === 3 ? `${r}.0` : k === 0 ? `${r}.2` : `${r}.3`);
      c.set(x, yb - 1, 'wood.1'); // fascia (not part of the snow/moss mask)
      c.set(x, yb, 'ink.0'); // under-eave shadow line
    } else {
      put(x, yb - 2, mod(x, 5) === 4 ? 'wood.2' : 'wood.3');
      c.set(x, yb - 1, 'wood.1');
      c.set(x, yb, 'ink.0');
    }
    // fill the gap the lift leaves above the corner
    for (let k = 1; k <= lift; k++) if (!c.get(x, yb + k) || m.has(x, yb + k)) { /* leave transparent: silhouette lifts */ }
  }
  return m;
}

/** Heavy ridge cap from x0..x1 at row y (top row), `h` px tall. Ends get ornaments added separately. */
export function ridgeCap(c: PixelCanvas, x0: number, x1: number, y: number, mat: RoofMat, h = 4): Mask {
  const m = Mask.rect(c.w, c.h, x0, y, x1 - x0 + 1, h);
  const mid = (x0 + x1) / 2;
  if (mat === 'thatch') {
    // bound straw ridge with dark ties
    m.each((x, yy) => {
      const j = yy - y;
      let col = j === 0 ? 'straw.3' : j === h - 1 ? 'wood.1' : x < mid ? 'straw.2' : 'straw.1';
      if (mod(x - x0, 6) === 0 && j > 0) col = 'wood.0';
      c.set(x, yy, col);
    });
    return m;
  }
  const r = mat === 'slate' ? 'slate' : mat === 'copper' ? 'cedar' : 'wood';
  m.each((x, yy) => {
    const j = yy - y;
    let s = j === 0 ? (x < mid ? 4 : 3) : j === h - 1 ? 0 : x < mid ? 2 : 1;
    if (j === 1 && mod(x - x0, 6) === 3) s = 3;
    c.set(x, yy, `${r}.${s}`);
  });
  return m;
}

export type RidgeOrnament = 'curl' | 'horn' | 'plain' | 'finial' | 'crane' | 'bell' | 'flame' | 'nine';

/** Ridge-end ornaments. `x0,x1` = ridge ends, y = ridge top row. */
export function ridgeOrnament(c: PixelCanvas, x0: number, x1: number, y: number, kind: RidgeOrnament, mat: RoofMat): void {
  const r = mat === 'slate' ? 'slate' : mat === 'copper' ? 'cedar' : 'wood';
  const curl = (x: number, dir: 1 | -1): void => {
    // ridge end-tile: a thick block that flares outward and up (reads as the weighted end of the ridge)
    const lit = dir < 0;
    c.set(x, y - 1, `${r}.${lit ? 4 : 2}`); c.set(x + dir, y - 1, `${r}.${lit ? 3 : 1}`);
    c.set(x + dir, y - 2, `${r}.${lit ? 4 : 2}`); c.set(x + dir * 2, y - 2, `${r}.${lit ? 3 : 1}`);
    c.set(x + dir, y, `${r}.${lit ? 3 : 1}`); c.set(x + dir, y + 1, `${r}.0`); c.set(x + dir, y + 2, `${r}.0`);
    c.set(x, y + 3, `${r}.0`);
  };
  if (kind === 'curl' || kind === 'nine') { curl(x0, -1); curl(x1, 1); }
  if (kind === 'horn') {
    for (const [x, dir] of [[x0, -1], [x1, 1]] as const) {
      for (let k = 0; k < 5; k++) { c.set(x + dir * Math.floor(k / 2), y - 1 - k, `${r}.${dir < 0 ? 4 - (k > 2 ? 1 : 0) : 2 - (k > 2 ? 1 : 0)}`); c.set(x + dir * Math.floor(k / 2) - dir, y - 1 - k, `${r}.${dir < 0 ? 3 : 1}`); }
    }
  }
  const cx = Math.round((x0 + x1) / 2);
  if (kind === 'finial') {
    // brass lantern-finial on the ridge centre
    c.rect(cx - 1, y - 2, 3, 2, 'straw.2'); c.set(cx - 1, y - 2, 'straw.3');
    c.rect(cx - 2, y - 5, 5, 3, 'straw.1'); c.hline(cx - 2, cx + 1, y - 5, 'straw.3'); c.set(cx - 1, y - 4, 'straw.4');
    c.set(cx, y - 6, 'straw.3'); c.set(cx, y - 7, 'straw.2');
  }
  if (kind === 'bell') {
    c.vline(cx, y - 3, y - 1, 'wood.1');
    c.rect(cx - 2, y - 7, 5, 4, 'straw.1'); c.hline(cx - 1, cx + 1, y - 8, 'straw.2'); c.set(cx - 1, y - 7, 'straw.3'); c.set(cx - 1, y - 6, 'straw.3'); c.hline(cx - 2, cx + 2, y - 4, 'straw.0');
  }
  if (kind === 'flame') {
    c.set(cx, y - 1, 'vermilion.1'); c.set(cx, y - 2, 'vermilion.2'); c.set(cx - 1, y - 3, 'vermilion.3'); c.set(cx, y - 3, 'vermilion.2'); c.set(cx, y - 4, 'vermilion.3'); c.set(cx + 1, y - 2, 'vermilion.1');
  }
  if (kind === 'crane') {
    // a bronze crane standing on the ridge (teahouse crest)
    const rows = [
      '..ab....',
      '.abb....',
      '..b.....',
      '..b.....',
      '..bb....',
      '.bbbbb..',
      'bbcbbbbc',
      '..bccc..',
      '...c....',
      '...c.c..',
    ];
    const leg: Record<string, string> = { a: 'vermilion.2', b: 'copper.2', c: 'copper.1' };
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (leg[row[i]]) c.set(cx - 4 + i, y - rows.length + j, leg[row[i]]); });
    c.set(cx - 2, y - 9, 'copper.3'); c.set(cx - 3, y - 4, 'copper.3'); c.set(cx - 2, y - 4, 'copper.3');
  }
  if (kind === 'nine') {
    // nine-dot plaque at the ridge centre
    c.rect(cx - 4, y - 7, 9, 7, 'stone.2'); c.hline(cx - 4, cx + 4, y - 7, 'stone.4'); c.vline(cx - 4, y - 7, y - 1, 'stone.3');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) c.set(cx - 2 + i * 2, y - 6 + j * 2, 'paper.4');
  }
}

// ------------------------------------------------------------------------------------------------- walls

export interface WallOpts { seed?: number; posts?: number[]; beam?: number | null }

/** Paint a wall rectangle in a material. `posts` = x positions of 3 px timber posts (plaster/screen). */
export function wall(c: PixelCanvas, x: number, y: number, w: number, h: number, mat: WallMat, o: WallOpts = {}): void {
  const seed = o.seed ?? 3;
  const m = Mask.rect(c.w, c.h, x, y, w, h);
  switch (mat) {
    case 'plaster':
    case 'screen':
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          let s = 3;
          if (hash3(x + i, y + j, seed) < 0.035) s = 2;
          if (mat === 'screen') s = (i % 5 === 0 || j % 6 === 0) ? -1 : 4;
          c.set(x + i, y + j, s < 0 ? 'wood.2' : `paper.${s}`);
        }
      break;
    case 'whitestone':
      c.rect(x, y, w, h, 'paper.3');
      stoneWall(c, { mask: m, size: 7, aspect: 0.6, gap: 1, seed, ramp: 'paper', steps: [1, 2, 3, 3, 4], mortar: 'paper.1', wrap: false });
      break;
    case 'stone':
      stoneWall(c, { mask: m, size: 7, aspect: 0.6, gap: 1.1, seed, steps: [1, 2, 3, 3, 4], mortar: 'stone.0', wrap: false });
      break;
    case 'plank':
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const b = Math.floor(i / 4), ib = i % 4;
          const tone = hash3(b, 1, seed);
          let s = tone < 0.3 ? 1 : tone < 0.85 ? 2 : 3;
          if (ib === 0) s = Math.min(3, s + 1);
          if (ib === 3) s = 0;
          if (hash3(b, Math.floor((y + j) / 3), seed + 4) > 0.9 && ib === 1) s = Math.max(1, s - 1); // grain
          c.set(x + i, y + j, `wood.${s}`);
        }
      break;
    case 'log':
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const jj = mod(j + y, 5);
          const s = jj === 0 ? 3 : jj === 1 ? 3 : jj === 2 ? 2 : jj === 3 ? 2 : 0;
          c.set(x + i, y + j, `wood.${hash3(i >> 3, (j + y) / 5 | 0, seed) < 0.2 && s > 0 ? s - 1 : s}`);
        }
      break;
    case 'bamboo':
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const ib = mod(i + x, 3);
          let s = ib === 0 ? 3 : ib === 1 ? 2 : 0;
          if (mod(j + y + (Math.floor((i + x) / 3) * 5) % 9, 9) === 0) s = 1; // nodes, staggered
          c.set(x + i, y + j, `bamboo.${s}`);
        }
      break;
    case 'slat':
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const jj = mod(j, 4);
          c.set(x + i, y + j, jj === 3 ? 'ink.1' : jj === 0 ? 'wood.3' : 'wood.2');
        }
      break;
  }
  if (mat === 'plaster' || mat === 'screen') {
    for (const px of o.posts ?? []) timberPost(c, px, y, y + h - 1);
    if (o.beam != null) { c.hline(x, x + w - 1, o.beam, 'wood.3'); c.hline(x, x + w - 1, o.beam + 1, 'wood.1'); }
  }
}

/** 3 px timber post (lit left face, dark right). */
export function timberPost(c: PixelCanvas, x: number, y0: number, y1: number, r = 'wood'): void {
  for (let y = y0; y <= y1; y++) { c.set(x, y, `${r}.3`); c.set(x + 1, y, `${r}.2`); c.set(x + 2, y, `${r}.1`); }
}

/** Corner posts at both ends of a wall. */
export function cornerPosts(c: PixelCanvas, x0: number, x1: number, y0: number, y1: number): void {
  timberPost(c, x0, y0, y1); timberPost(c, x1 - 2, y0, y1);
}

/** River-stone footing (stone plinth the house sits on). */
export function footing(c: PixelCanvas, x: number, y: number, w: number, h: number, seed = 12): Mask {
  const m = Mask.rect(c.w, c.h, x, y, w, h);
  stoneWall(c, { mask: m, size: 6, aspect: 0.7, gap: 1.2, seed, steps: [1, 2, 3, 3, 4], mortar: 'stone.0', wrap: false });
  c.hline(x, x + w - 1, y, 'stone.4');
  c.hline(x, x + w - 1, y + h - 1, 'stone.0');
  return m;
}

/** Darken rows under an eave (deep eaves throw a shadow band on the wall). Skips transparent pixels. */
export function eaveShadow(c: PixelCanvas, x0: number, x1: number, y: number, rows: [number, number][] = [[2, -2], [2, -1]]): void {
  let yy = y;
  for (const [n, steps] of rows) {
    for (let k = 0; k < n; k++, yy++)
      for (let x = x0; x <= x1; x++) {
        const v = c.get(x, yy);
        if (!v || v === pal('ink.0')) continue;
        c.set(x, yy, shade(v, steps));
      }
  }
}

// ------------------------------------------------------------------------------------------------- windows

export type WindowKind = 'lattice' | 'round' | 'shutter' | 'slit' | 'barred' | 'tall';

/** A window. Panes use the `glass` ramp (lit by the `windows.lit` row; the lit frame remaps them to amber). */
export function windowAt(c: PixelCanvas, x: number, y: number, w: number, h: number, kind: WindowKind = 'lattice', winter = false): void {
  if (kind === 'round') {
    const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) / 2;
    c.ellipse(cx, cy, r, r, 'wood.1');
    c.ellipse(cx, cy, r - 1, r - 1, (px, py) => {
      const dx = px + 0.5 - cx, dy = py + 0.5 - cy;
      if (Math.abs(dx) < 0.6 || Math.abs(dy) < 0.6) return 'wood.2';
      if (Math.abs(Math.abs(dx) - Math.abs(dy)) < 0.6 && r > 5) return 'wood.2';
      return dy < -r * 0.45 ? 'glass.0' : (px + py) % 7 === 0 ? 'glass.2' : 'glass.1';
    });
    c.set(Math.floor(cx - r + 1), Math.floor(cy - r + 2), 'wood.3');
    return;
  }
  c.strokeRect(x, y, w, h, 'wood.1');
  c.hline(x, x + w - 1, y, 'wood.2');
  for (let j = 1; j < h - 1; j++)
    for (let i = 1; i < w - 1; i++) {
      let bar = false;
      if (kind === 'lattice' || kind === 'tall' || kind === 'shutter') bar = i % 4 === 0 || j % 4 === 0;
      if (kind === 'barred') bar = i % 3 === 0;
      if (kind === 'slit') bar = j % 5 === 0;
      if (bar) { c.set(x + i, y + j, kind === 'barred' ? 'bamboo.2' : 'wood.2'); continue; }
      const refl = (i + j) % 9 === 0 || (i + j) % 9 === 1;
      c.set(x + i, y + j, j < 3 ? 'glass.0' : refl ? 'glass.2' : 'glass.1');
    }
  if (kind === 'barred') for (let i = 3; i < w - 1; i += 3) c.set(x + i, y + 1, 'bamboo.3');
  // sill
  c.hline(x - 1, x + w, y + h, 'wood.3');
  c.hline(x - 1, x + w, y + h + 1, 'wood.1');
  if (winter) c.hline(x - 1, x + w, y + h, 'snow.3');
  if (kind === 'shutter') {
    for (const sx of [x - 4, x + w + 1]) {
      c.rect(sx, y, 3, h, (px, py) => ((py - y) % 3 === 2 ? 'wood.1' : px === sx ? 'wood.3' : 'wood.2'));
    }
  }
}

/** Flower box under a window: clay trough + leafy clumps (seasonal leaf ramp) + a few blossoms. */
export function flowerBox(c: PixelCanvas, x: number, y: number, w: number, seed = 1, bloom: Ink = 'blossom.3'): void {
  for (let i = 0; i < w; i += 2) {
    const k = hash3(i, x, seed);
    c.set(x + i, y - 2, k < 0.5 ? 'leaf.4' : 'leaf.3'); c.set(x + i + 1, y - 2, 'leaf.3');
    c.set(x + i, y - 1, 'leaf.2'); c.set(x + i + 1, y - 1, 'leaf.1');
    if (k > 0.6) c.set(x + i, y - 3, bloom);
  }
  c.rect(x, y, w, 3, (px, py) => (py === y ? 'clay.3' : px < x + w / 2 ? 'clay.2' : 'clay.1'));
}

// ------------------------------------------------------------------------------------------------- doors

export type DoorKind = 'screen' | 'plank' | 'curtain' | 'double' | 'open' | 'round' | 'barn' | 'boarded';
export interface Crest { rows: string[]; ink?: string }

/** Small crests painted on curtains and signs (original motifs). */
export const CRESTS: Record<string, string[]> = {
  ring: ['.###.', '#...#', '#.#.#', '#...#', '.###.'],
  quince: ['..#..', '.###.', '#####', '#####', '.###.'],
  crane: ['.##..', '..#..', '.###.', '#####', '..#.#'],
  kettle: ['..#..', '.###.', '#####', '#####', '.###.'],
  steam: ['#.#.#', '.#.#.', '#.#.#', '.....', '#####'],
  leaf: ['...##', '..###', '.###.', '###..', '#....'],
  fish: ['.....', '.##.#', '#####', '.##.#', '.....'],
  hammer: ['####.', '####.', '.#...', '.#...', '.#...'],
  nine: ['#.#.#', '.....', '#.#.#', '.....', '#.#.#'],
  spiral: ['####.', '#..#.', '#.##.', '#...#', '#####'],
  book: ['##.##', '#.#.#', '#.#.#', '#.#.#', '##.##'],
  star: ['..#..', '.###.', '#####', '.###.', '.#.#.'],
  pick: ['####.', '#..##', '...#.', '..#..', '.#...'],
  bell: ['..#..', '.###.', '.###.', '#####', '..#..'],
  saw: ['#####', '#.#.#', '.....', '#####', '#...#'],
  herb: ['#.#.#', '.###.', '..#..', '..#..', '.###.'],
};

export function crest(c: PixelCanvas, x: number, y: number, name: string, inkName: Ink): void {
  const rows = CRESTS[name] ?? CRESTS.ring;
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') c.set(x + i, y + j, inkName); });
}

/**
 * Door (bottom row = `y + h - 1`, sits on the floor line). `lit` warms paper/curtain doorways for the night frame.
 * Draws a frame (posts + lintel) around it and a step stone below when `step`.
 */
export function door(c: PixelCanvas, x: number, y: number, w: number, h: number, kind: DoorKind, o: { lit?: boolean; cloth?: string; crest?: string; step?: boolean } = {}): void {
  const lit = !!o.lit;
  const mid = x + Math.floor(w / 2);
  // frame
  c.rect(x - 2, y - 2, w + 4, 2, (px, py) => (py === y - 2 ? 'wood.3' : 'wood.1'));
  timberPost(c, x - 2, y, y + h - 1); c.vline(x - 1, y, y + h - 1, 'wood.1');
  c.vline(x + w, y, y + h - 1, 'wood.2'); c.vline(x + w + 1, y, y + h - 1, 'wood.0');
  switch (kind) {
    case 'screen':
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const xx = x + i, yy = y + j;
          if (i === 0 || i === w - 1 || xx === mid || j === 0) { c.set(xx, yy, 'wood.2'); continue; }
          const bar = ((xx < mid ? i : xx - mid) % 4 === 2) || j % 5 === 0;
          if (bar) c.set(xx, yy, lit ? 'wood.1' : 'wood.2');
          else if (lit) c.set(xx, yy, j < 4 ? 'amber.1' : (i + j) % 5 === 0 ? 'amber.3' : 'amber.2');
          else c.set(xx, yy, j < 3 ? 'paper.2' : xx < mid ? 'paper.4' : 'paper.3');
        }
      c.vline(mid - 2, y + Math.floor(h / 2), y + Math.floor(h / 2) + 1, 'wood.0');
      if (h > 20) c.rect(x + 1, y + h - 5, w - 2, 4, (px) => (px === mid ? 'wood.2' : 'wood.2')); // kick panel
      if (h > 20) c.hline(x + 1, x + w - 2, y + h - 5, 'wood.3');
      break;
    case 'plank':
    case 'boarded':
    case 'round':
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const b = i % 4;
          c.set(x + i, y + j, b === 3 ? 'wood.1' : b === 0 ? 'wood.3' : 'wood.2');
        }
      if (kind === 'round') {
        // rounded top
        for (let i = 0; i < w; i++) {
          const d = Math.min(i, w - 1 - i);
          for (let k = 0; k < Math.max(0, 3 - d); k++) c.set(x + i, y + k, 0);
        }
      }
      c.hline(x, x + w - 1, y + 3, 'iron.1'); c.hline(x, x + w - 1, y + h - 5, 'iron.1');
      c.set(x + w - 4, y + Math.floor(h / 2), 'straw.3'); c.set(x + w - 4, y + Math.floor(h / 2) + 1, 'straw.1');
      if (kind === 'boarded') {
        c.line(x - 1, y + 4, x + w, y + h - 6, 'wood.4'); c.line(x - 1, y + 5, x + w, y + h - 5, 'wood.1');
        c.line(x - 1, y + h - 6, x + w, y + 4, 'wood.3'); c.line(x - 1, y + h - 5, x + w, y + 5, 'wood.1');
      }
      break;
    case 'curtain': {
      const cloth = o.cloth ?? 'indigo';
      c.rect(x, y, w, h, (px, py) => (lit ? (py > y + h - 6 ? 'amber.1' : 'amber.0') : py > y + h - 4 ? 'wood.0' : 'ink.1'));
      const ch = Math.round(h * 0.55);
      const panels = w >= 14 ? 3 : 2;
      const pw = w / panels;
      for (let j = 0; j < ch; j++)
        for (let i = 0; i < w; i++) {
          const p = Math.floor(i / pw), ip = i - p * pw;
          if (ip >= pw - 1 && j > 2) continue; // slits between panels
          const s = j === 0 ? 1 : ip < 1 ? 4 : ip < pw * 0.6 ? 3 : 2;
          c.set(x + i, y + j, `${cloth}.${s}`);
        }
      c.hline(x - 1, x + w, y, 'wood.1');
      crest(c, x + Math.floor(w / 2) - 2, y + Math.floor(ch / 2) - 2, o.crest ?? 'ring', cloth === 'paper' ? 'vermilion.2' : 'paper.4');
      break;
    }
    case 'double':
    case 'barn':
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const b = i % 4;
          c.set(x + i, y + j, b === 3 ? 'wood.1' : b === 0 ? 'wood.3' : 'wood.2');
        }
      c.vline(mid, y, y + h - 1, 'wood.0');
      for (const [a, b] of [[x, mid - 1], [mid + 1, x + w - 1]] as const) {
        c.line(a, y + 1, b, y + h - 2, 'wood.4'); c.line(a, y + 2, b, y + h - 1, 'wood.1');
        c.hline(a, b, y + 1, 'wood.4'); c.hline(a, b, y + h - 2, 'wood.1');
      }
      c.set(mid - 2, y + Math.floor(h / 2), 'iron.3'); c.set(mid + 2, y + Math.floor(h / 2), 'iron.3');
      break;
    case 'open':
      c.rect(x, y, w, h, (px, py) => (lit ? (py > y + h - 8 ? 'ember.1' : 'amber.0') : py < y + 3 ? 'ink.0' : 'ink.1'));
      break;
  }
  if (o.step !== false) {
    c.rect(x - 1, y + h, w + 2, 1, 'stone.4');
  }
}

// ------------------------------------------------------------------------------------------------- lanterns

const LANTERN_INKS: Record<LanternColor, { unlit: [string, string, string]; lit: [string, string, string, string] }> = {
  amber: { unlit: ['paper.2', 'paper.3', 'paper.4'], lit: ['amber.1', 'amber.2', 'amber.3', 'amber.4'] },
  red: { unlit: ['vermilion.1', 'vermilion.2', 'vermilion.3'], lit: ['ember.0', 'ember.1', 'ember.2', 'ember.3'] },
  blue: { unlit: ['indigo.2', 'indigo.3', 'indigo.4'], lit: ['spirit.0', 'spirit.1', 'spirit.2', 'spirit.3'] },
  green: { unlit: ['tea.2', 'tea.3', 'tea.4'], lit: ['firefly.0', 'firefly.0', 'firefly.1', 'firefly.2'] },
  pink: { unlit: ['blossom.2', 'blossom.3', 'blossom.4'], lit: ['blossom.3', 'amber.2', 'amber.3', 'amber.4'] },
};
export const LANTERN_LIGHT: Record<LanternColor, [number, number, number]> = {
  amber: [1, 0.64, 0.3], red: [1, 0.42, 0.24], blue: [0.45, 0.85, 0.95], green: [0.75, 0.95, 0.45], pink: [1, 0.6, 0.6],
};

/**
 * Small paper lantern hanging from (x, y) = the hook point (top of cord). Body 5 wide x 6 tall; total 11 px.
 * Returns the lantern body centre (for light positions).
 */
export function hangLantern(c: PixelCanvas, x: number, y: number, color: LanternColor = 'amber', lit = false, cord = 2): [number, number] {
  const L = LANTERN_INKS[color];
  c.vline(x, y, y + cord - 1, 'wood.0');
  const top = y + cord;
  c.hline(x - 1, x + 1, top, 'wood.1');
  c.hline(x - 2, x + 2, top + 1, 'wood.2');
  const by = top + 2;
  // 7 x 7 ribbed body, symmetric around x
  const half = [2, 3, 3, 3, 3, 3, 2];
  half.forEach((hw, j) => {
    for (let i = -hw; i <= hw; i++) {
      const u = i / 3.2;
      const rib = j === 2 || j === 4;
      let col: string;
      if (lit) {
        let s = Math.abs(u) > 0.8 ? 1 : u < 0.2 && j > 0 && j < 6 ? 3 : 2;
        if (rib) s = Math.max(0, s - 1);
        col = L.lit[s];
      } else {
        let s = u < -0.45 ? 2 : u < 0.4 ? 1 : 0;
        if (rib) s = Math.max(0, s - 1);
        col = L.unlit[s];
      }
      c.set(x + i, by + j, col);
    }
  });
  if (lit) { c.set(x - 1, by + 1, L.lit[3]); c.set(x - 1, by + 3, L.lit[3]); }
  // painted ring mark (unlit only; lit, the paper glows through it)
  if (color === 'amber') { c.set(x, by + 3, lit ? 'amber.1' : 'vermilion.2'); c.set(x + 1, by + 3, lit ? 'amber.1' : 'vermilion.1'); }
  c.hline(x - 2, x + 2, by + 7, 'wood.1');
  c.vline(x, by + 8, by + 9, color === 'amber' ? 'vermilion.2' : 'paper.3');
  return [x, by + 3];
}

// ------------------------------------------------------------------------------------------------- signs

/** A hanging trade sign on an iron bracket from the wall at (x, y) (bracket root), extending `dir`. */
export function hangingSign(c: PixelCanvas, x: number, y: number, symbol: string, o: { dir?: 1 | -1; board?: string; ink?: string; w?: number; h?: number } = {}): void {
  const dir = o.dir ?? 1, bw = o.w ?? 11, bh = o.h ?? 9;
  const len = bw + 1;
  for (let i = 0; i <= len; i++) c.set(x + dir * i, y, i === 0 ? 'iron.0' : 'iron.1');
  c.set(x + dir, y + 1, 'iron.1'); c.set(x + dir * 2, y + 2, 'iron.1');
  const bx = dir > 0 ? x + 2 : x - 2 - bw + 1;
  c.vline(bx + 1, y + 1, y + 1, 'iron.0'); c.vline(bx + bw - 2, y + 1, y + 1, 'iron.0');
  signBoard(c, bx, y + 2, bw, bh, symbol, o.board ?? 'wood', o.ink ?? 'paper.4');
}

/** A painted board with a trade symbol. */
export function signBoard(c: PixelCanvas, x: number, y: number, w: number, h: number, symbol: string, board = 'wood', inkName = 'paper.4'): void {
  c.rect(x, y, w, h, (px, py) => {
    if (py === y) return `${board}.4`;
    if (py === y + h - 1) return `${board}.1`;
    if (px === x) return `${board}.3`;
    if (px === x + w - 1) return `${board}.1`;
    return `${board}.2`;
  });
  crest(c, x + Math.floor((w - 5) / 2), y + Math.floor((h - 5) / 2), symbol, inkName);
}

/** Long horizontal name-board over a door: wood with three painted "brush" marks (no real letters). */
export function nameBoard(c: PixelCanvas, x: number, y: number, w: number, symbol?: string, inkName = 'paper.4', board = 'wood'): void {
  c.rect(x, y, w, 7, (px, py) => (py === y ? `${board}.4` : py === y + 6 ? `${board}.0` : px === x || px === x + w - 1 ? `${board}.1` : `${board}.1`));
  c.rect(x + 1, y + 1, w - 2, 5, `${board}.2`);
  // brush strokes
  const marks = Math.max(1, Math.floor((w - 4) / 6));
  for (let k = 0; k < marks; k++) {
    const mx = x + 3 + k * 6;
    if (symbol && k === Math.floor(marks / 2)) { crest(c, mx - 1, y + 1, symbol, inkName); continue; }
    c.vline(mx, y + 2, y + 4, inkName); c.set(mx + 1, y + 2, inkName); c.set(mx + 2, y + 4, inkName);
  }
}

// ------------------------------------------------------------------------------------------------- chimney

/** Stone (or clay) chimney whose foot sits at row y (hidden in the roof). Returns the smoke point. */
export function chimney(c: PixelCanvas, x: number, y: number, h = 10, mat: 'stone' | 'clay' = 'stone', winter = false): [number, number] {
  const top = y - h;
  // column: coursed blocks, lit left column, shaded right column
  for (let yy = top + 3; yy <= y; yy++) {
    const course = Math.floor((yy - top - 3) / 3), iy = (yy - top - 3) % 3;
    for (let i = 0; i < 6; i++) {
      let col: string;
      if (mat === 'clay') col = i < 2 ? 'clay.3' : i < 4 ? 'clay.2' : 'clay.1';
      else col = i === 0 ? 'stone.4' : i < 4 ? 'stone.3' : 'stone.2';
      if (iy === 2) col = mat === 'clay' ? 'clay.0' : 'stone.1';
      if (iy !== 2 && i === ((course % 2) ? 2 : 4)) col = mat === 'clay' ? 'clay.1' : 'stone.1';
      if (i === 5) col = mat === 'clay' ? 'clay.0' : 'stone.1';
      c.set(x + i, yy, col);
    }
  }
  // cap slab
  box3q(c, x - 1, top, 8, 1, 2, { ramp: mat === 'stone' ? 'stone' : 'clay', steps: mat === 'stone' ? [5, 4, 3, 2, 1] : [3, 3, 2, 1, 0] });
  c.hline(x + 1, x + 4, top, 'ink.0');
  if (winter) c.hline(x - 1, x + 6, top - 1, 'snow.3');
  return [x + 2.5, top - 1];
}

/** Striped cloth awning over a shop front from x0..x1, its top edge at y, `drop` px deep with a scalloped hem. */
export function awning(c: PixelCanvas, x0: number, x1: number, y: number, cloth = 'vermilion', alt = 'paper', drop = 7): Mask {
  const m = new Mask(c.w, c.h);
  for (let x = x0; x <= x1; x++) {
    const stripe = Math.floor((x - x0) / 4) % 2 === 0;
    const r = stripe ? cloth : alt;
    const hem = (x - x0) % 4 === 1 || (x - x0) % 4 === 2 ? 1 : 0;
    for (let j = 0; j < drop + hem; j++) {
      const s = j === 0 ? 3 : j < drop * 0.4 ? 3 : j < drop - 1 ? 2 : 1;
      c.set(x, y + j, `${r}.${r === 'paper' ? s + 1 : s}`);
      m.set(x, y + j);
    }
  }
  c.hline(x0, x1, y, 'wood.1');
  return m;
}

/** Shop counter (wooden) with goods on top; baseline y. */
export function counter(c: PixelCanvas, x: number, y: number, w: number, goods: 'jars' | 'fish' | 'greens' | 'tea' | 'none' = 'none'): void {
  box3q(c, x, y - 9, w, 2, 7, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
  c.hline(x, x + w - 1, y - 5, 'wood.1');
  for (let i = x + 2; i < x + w - 2; i += 4) {
    if (goods === 'jars') { c.rect(i, y - 12, 3, 3, 'clay.2'); c.set(i, y - 12, 'clay.3'); c.set(i + 1, y - 13, 'clay.1'); }
    if (goods === 'fish') { c.hline(i, i + 2, y - 10, 'silver.2'); c.set(i + 3, y - 10, 'water.2'); c.set(i, y - 11, 'silver.3'); }
    if (goods === 'greens') { c.rect(i, y - 11, 3, 2, 'leaf.3'); c.set(i + 1, y - 12, 'leaf.4'); }
    if (goods === 'tea') { c.rect(i, y - 12, 2, 3, 'straw.2'); c.set(i, y - 12, 'straw.3'); }
  }
}

/** Wooden balcony railing across x0..x1 with its handrail at row y (6 px tall). */
export function railing(c: PixelCanvas, x0: number, x1: number, y: number, r = 'wood'): void {
  c.hline(x0, x1, y, `${r}.4`); c.hline(x0, x1, y + 1, `${r}.1`);
  for (let x = x0; x <= x1; x += 3) { c.vline(x, y + 2, y + 5, `${r}.3`); c.vline(x + 1, y + 2, y + 5, `${r}.1`); }
  c.hline(x0, x1, y + 6, `${r}.2`); c.hline(x0, x1, y + 7, `${r}.0`);
}

/** Soft steam puff column (mist ramp) rising from (x, y); `phase` shifts it for animation. */
export function steam(c: PixelCanvas, x: number, y: number, h = 14, phase = 0): void {
  for (let k = 0; k < 3; k++) {
    const t = ((k / 3 + phase) % 1);
    const cy = y - t * h, r = 1.5 + t * 2.5;
    const cx = x + Math.sin((t + k) * 5) * 2;
    c.ellipse(cx, cy, r, r * 0.8, (px, py) => (py < cy - r * 0.3 ? 'mist.4' : px < cx ? 'mist.3' : 'mist.2'));
  }
}

/** Heavy shrine rope (twisted straw) swagged between x0..x1 at row y, with paper streamers. */
export function shrineRope(c: PixelCanvas, x0: number, x1: number, y: number, sag = 3): void {
  for (let x = x0; x <= x1; x++) {
    const t = (x - x0) / Math.max(1, x1 - x0);
    const yy = Math.round(y + Math.sin(t * Math.PI) * sag);
    const tw = (x % 3);
    c.set(x, yy - 1, tw === 0 ? 'straw.3' : 'straw.2'); c.set(x, yy, tw === 1 ? 'straw.1' : 'straw.2'); c.set(x, yy + 1, 'straw.0');
  }
  const n = Math.max(2, Math.floor((x1 - x0) / 10));
  for (let k = 1; k <= n; k++) {
    const x = Math.round(x0 + (k * (x1 - x0)) / (n + 1));
    const t = (x - x0) / Math.max(1, x1 - x0);
    const yy = Math.round(y + Math.sin(t * Math.PI) * sag) + 2;
    c.vline(x, yy, yy + 4, 'paper.4'); c.set(x + 1, yy + 1, 'paper.3'); c.set(x + 1, yy + 3, 'paper.3'); c.set(x, yy + 5, 'paper.2');
  }
}

/** Small bronze bell hanging from (x, y). */
export function bell(c: PixelCanvas, x: number, y: number): void {
  c.vline(x, y, y + 1, 'vermilion.1');
  c.rect(x - 1, y + 2, 3, 3, 'straw.1'); c.set(x - 1, y + 2, 'straw.3'); c.set(x - 1, y + 3, 'straw.2');
  c.hline(x - 2, x + 2, y + 5, 'straw.0'); c.set(x, y + 6, 'straw.2');
}

/** Lacquered vermilion post (shrine). */
export function lacquerPost(c: PixelCanvas, x: number, y0: number, y1: number): void {
  timberPost(c, x, y0, y1, 'vermilion');
  c.set(x, y1, 'ink.1'); c.set(x + 1, y1, 'ink.1'); c.set(x + 2, y1, 'ink.0');
}

// ------------------------------------------------------------------------------------------------- props

/** Stacked firewood: round log ends in rows (bottom row y = baseline). */
export function firewood(c: PixelCanvas, x: number, y: number, w = 12, rows = 3, winter = false): void {
  for (let r = 0; r < rows; r++) {
    const n = Math.floor((w - (r % 2) * 2) / 4);
    for (let k = 0; k < n; k++) {
      const lx = x + (r % 2) * 2 + k * 4, ly = y - 3 - r * 3;
      c.rect(lx, ly, 4, 4, 'wood.1');
      c.set(lx + 1, ly + 1, 'wood.4'); c.set(lx + 2, ly + 1, 'wood.4'); c.set(lx + 1, ly + 2, 'wood.3'); c.set(lx + 2, ly + 2, 'wood.5');
      if (hash3(lx, ly, 2) < 0.3) c.set(lx + 2, ly + 2, 'wood.3');
    }
  }
  if (winter) c.hline(x + 1, x + w - 2, y - rows * 3 - 1, 'snow.3');
}

/** Potted shrub (clay pot + seasonal leaf clump). Baseline y. */
export function pottedPlant(c: PixelCanvas, x: number, y: number, kind: 'shrub' | 'bamboo' | 'pine' | 'flower' = 'shrub', winter = false): void {
  c.rect(x, y - 4, 7, 4, (px, py) => (py === y - 4 ? 'clay.3' : px < x + 3 ? 'clay.2' : px < x + 6 ? 'clay.1' : 'clay.0'));
  c.hline(x - 1, x + 7, y - 5, 'clay.2'); c.set(x - 1, y - 5, 'clay.3');
  if (kind === 'bamboo') {
    for (const [sx, hh] of [[x + 2, 12], [x + 4, 9]] as const) {
      c.vline(sx, y - 5 - hh, y - 6, 'bamboo.2'); c.vline(sx + 1, y - 5 - hh, y - 6, 'bamboo.1');
      c.set(sx - 1, y - 4 - hh, 'bamboo.3'); c.set(sx + 2, y - 2 - hh, 'bamboo.3'); c.set(sx - 2, y - 3 - hh, 'bamboo.4');
    }
    return;
  }
  const leaf = kind === 'pine' ? 'cedar' : 'leaf';
  const cy = y - 9;
  c.ellipse(x + 3.5, cy, 4.5, 3.8, (px, py) => {
    const u = px - (x + 3.5), v = py - cy;
    const s = u + v < -2 ? 4 : u + v < 1 ? 3 : 2;
    return `${leaf}.${winter && leaf === 'leaf' ? Math.max(1, s - 1) : s}`;
  });
  c.set(x + 1, cy - 2, `${leaf}.4`); c.set(x + 5, cy + 2, `${leaf}.1`);
  if (kind === 'flower' && !winter) { c.set(x + 2, cy - 1, 'blossom.4'); c.set(x + 5, cy - 2, 'blossom.3'); c.set(x + 4, cy + 1, 'blossom.4'); }
  if (winter) { c.hline(x + 1, x + 5, cy - 4, 'snow.3'); c.set(x + 2, cy - 3, 'snow.2'); }
}

/** Big clay storage jar (crock). Baseline y. */
export function jar(c: PixelCanvas, x: number, y: number, ramp = 'clay', w = 7, h = 8): void {
  const m = Mask.ellipse(c.w, c.h, x + w / 2, y - h / 2, w / 2, h / 2);
  const cx = x + w / 2, cyy = y - h / 2;
  m.each((px, py) => {
    const u = (px + 0.5 - cx) / (w / 2), v = (py + 0.5 - cyy) / (h / 2);
    const l = -u * 0.7 - v * 0.6;
    const r = ramp === 'clay' ? (l > 0.45 ? 3 : l > -0.1 ? 2 : l > -0.6 ? 1 : 0) : (l > 0.45 ? 4 : l > -0.1 ? 3 : l > -0.6 ? 2 : 1);
    c.set(px, py, `${ramp}.${r}`);
  });
  c.hline(Math.round(cx - 2), Math.round(cx + 1), y - h - 1, ramp === 'clay' ? 'clay.1' : `${ramp}.1`);
  c.hline(Math.round(cx - 1), Math.round(cx), y - h, 'ink.1');
}

/** Wooden barrel with iron hoops. Baseline y. */
export function barrel(c: PixelCanvas, x: number, y: number): void {
  shadeCylinder(c, x, y - 9, 7, 9, { ramp: 'wood', from: 1, to: 4, ambient: 0.25 });
  c.hline(x, x + 6, y - 7, 'iron.1'); c.hline(x, x + 6, y - 3, 'iron.1');
  c.hline(x + 1, x + 5, y - 10, 'wood.3'); c.hline(x + 1, x + 5, y - 9, 'wood.1');
}

/** Stack of crates. Baseline y. */
export function crates(c: PixelCanvas, x: number, y: number, n = 2): void {
  for (let k = 0; k < n; k++) {
    const cx = x + (k === 2 ? 3 : k * 8), cy = y - (k === 2 ? 15 : 8);
    box3q(c, cx, cy, 8, 2, 6, { ramp: 'wood', steps: [4, 3, 3, 2, 1] });
    c.line(cx + 1, cy + 3, cx + 6, cy + 6, 'wood.1');
  }
}

/** Bamboo drying rack with round trays (tea, herbs, fish). Baseline y. */
export function dryingRack(c: PixelCanvas, x: number, y: number, w = 18, what: 'tea' | 'herb' | 'fish' | 'cloth' = 'tea', winter = false): void {
  const hgt = 14;
  for (const px of [x, x + w - 2]) { c.vline(px, y - hgt, y - 1, 'bamboo.2'); c.vline(px + 1, y - hgt, y - 1, 'bamboo.1'); }
  c.hline(x - 1, x + w, y - hgt, 'bamboo.3'); c.hline(x - 1, x + w, y - hgt + 1, 'bamboo.1');
  for (const ty of [y - 9, y - 4]) {
    c.hline(x + 1, x + w - 2, ty, 'bamboo.3'); c.hline(x + 1, x + w - 2, ty + 1, 'bamboo.0');
    for (let i = x + 2; i < x + w - 2; i++) {
      if (what === 'tea') c.set(i, ty - 1, hash3(i, ty, 1) < 0.5 ? 'tea.3' : 'tea.2');
      if (what === 'herb') c.set(i, ty - 1, hash3(i, ty, 1) < 0.5 ? 'moss.3' : 'autumn.3');
    }
  }
  if (what === 'fish') for (let i = x + 3; i < x + w - 3; i += 3) { c.vline(i, y - hgt + 2, y - hgt + 6, 'silver.2'); c.set(i, y - hgt + 6, 'silver.1'); c.set(i, y - hgt + 2, 'water.1'); }
  if (what === 'cloth') c.rect(x + 2, y - hgt + 2, w - 4, 6, (px) => (px % 4 < 2 ? 'indigo.3' : 'indigo.2'));
  if (winter) c.hline(x - 1, x + w, y - hgt - 1, 'snow.3');
}

/** Hanging herb/onion bundle under an eave from (x, y). */
export function herbBundle(c: PixelCanvas, x: number, y: number, kind: 'herb' | 'onion' | 'pepper' = 'herb'): void {
  c.vline(x, y, y + 1, 'wood.0');
  const ramp = kind === 'herb' ? ['moss.4', 'moss.3', 'moss.2'] : kind === 'onion' ? ['straw.3', 'straw.2', 'straw.1'] : ['vermilion.3', 'vermilion.2', 'vermilion.1'];
  c.set(x - 1, y + 2, ramp[0]); c.set(x, y + 2, ramp[1]); c.set(x + 1, y + 2, ramp[1]);
  c.set(x - 1, y + 3, ramp[1]); c.set(x, y + 3, ramp[2]); c.set(x + 1, y + 3, ramp[2]);
  c.set(x, y + 4, ramp[2]);
}

/** Low wooden bench. Baseline y. */
export function bench(c: PixelCanvas, x: number, y: number, w = 14): void {
  box3q(c, x, y - 6, w, 2, 2, { ramp: 'wood', steps: [4, 3, 2, 1, 1] });
  c.rect(x + 1, y - 2, 2, 2, 'wood.1'); c.rect(x + w - 3, y - 2, 2, 2, 'wood.0');
}

// ------------------------------------------------------------------------------------------------- moss & snow

/** Moss clusters (seasonal `moss` ramp) on the pixels of `m` that face up (pixel above is outside m or roof edge). */
export function moss(c: PixelCanvas, m: Mask, amount: number, seed = 5, rowLimit?: [number, number]): void {
  if (amount <= 0) return;
  const pts: [number, number][] = [];
  m.each((x, y) => { if (!rowLimit || (y >= rowLimit[0] && y <= rowLimit[1])) pts.push([x, y]); });
  if (!pts.length) return;
  // a few deliberate clumps: lit top-left pixels, darker underside, 3-6 px wide
  const n = Math.max(1, Math.round((pts.length / 260) * amount * 4));
  const CLUMP = ['.ab.', 'abbc', '.cc.'];
  const CLUMP2 = ['ab..', 'bbc.', '.ccc'];
  for (let k = 0; k < n; k++) {
    const [x, y] = pts[Math.floor(hash3(k, seed, 77) * pts.length)];
    const rows = hash3(k, seed, 3) < 0.5 ? CLUMP : CLUMP2;
    rows.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) {
        const ch = r[i];
        if (ch === '.' || !m.has(x + i, y + j)) continue;
        c.set(x + i, y + j, ch === 'a' ? 'moss.4' : ch === 'b' ? 'moss.3' : 'moss.2');
      }
    });
  }
}

/** True for colours that are glass or emissive (never snowed on). */
function isGlow(i: number): boolean {
  const r = rampOf(i)?.name;
  return r === 'glass' || r === 'amber' || r === 'ember' || r === 'spirit' || r === 'firefly';
}

/**
 * Winter: whiten a roof mask (keeps the tile rhythm as blue shade lines) and cap every upward-facing
 * silhouette edge with snow. Call before the outline.
 */
export function snowRoof(c: PixelCanvas, roof: Mask, seed = 9): void {
  roof.each((x, y) => {
    const v = c.get(x, y);
    if (!v || isGlow(v)) return;
    const r = rampOf(v);
    const name = r?.name;
    if (name === 'ink') return;
    const t = r ? r.step / Math.max(1, r.indices.length - 1) : 0.5;
    const n = hash3(x >> 2, y >> 1, seed);
    // keep the tile rhythm: course shadows become blue-grey lines, lips stay brightest
    let col = t >= 0.7 ? 'snow.3' : t > 0.3 ? (n < 0.6 ? 'snow.3' : 'snow.2') : (n < 0.5 ? 'snow.2' : 'snow.1');
    if (t <= 0.1 && hash3(x, y >> 1, seed + 1) < 0.5) col = 'snow.1';
    c.set(x, y, col);
  });
}

/**
 * Icicles along the eaves (winter, fix-polish): under the lowest roof pixel of a column, now and then a 1-3 px spike
 * (white root, blue-white body, a glinting tip). Never two side by side; drawn after the outline so they stay light.
 */
export function icicles(c: PixelCanvas, roof: Mask, seed = 13): void {
  let last = -9;
  const b = roof.bounds();
  if (!b) return;
  for (let x = b.x + 2; x < b.x + b.w - 2; x++) {
    let y = -1;
    for (let yy = b.y + b.h - 1; yy >= b.y; yy--) if (roof.has(x, yy)) { y = yy; break; }
    if (y < 0 || x - last < 3 || hash3(x, y, seed) > 0.3) continue;
    // only under a real eave edge (the roof continues to both sides), not at a gable tip
    if (!roof.has(x - 1, y) || !roof.has(x + 1, y)) continue;
    // hang from below the dark eave board / outline, so the spike reads against the wall
    let y0 = y + 1;
    const dark = (v: number): boolean => { const r = rampOf(v); return !!r && (r.name === 'ink' || ((r.name === 'wood' || r.name === 'earth') && r.step <= 1)); };
    while (y0 < c.h && y0 - y < 5 && c.get(x, y0) && dark(c.get(x, y0))) y0++;
    const len = 2 + Math.floor(hash3(x, y, seed + 1) * 3);
    for (let k = 0; k < len && y0 + k < c.h; k++) c.set(x, y0 + k, k === 0 ? 'snow.3' : k === len - 1 ? 'snow.0' : 'snow.1');
    if (len >= 3 && hash3(x, y, seed + 2) < 0.5) c.set(x + 1, y0, 'snow.2'); // a fatter root on the longer ones
    last = x;
  }
}

/** Snow caps on every upward-facing edge (any opaque pixel with transparent above and opaque sides). */
export function snowCaps(c: PixelCanvas, depth = 2): void {
  const src = c.clone();
  for (let y = 1; y < c.h; y++)
    for (let x = 1; x < c.w - 1; x++) {
      const v = src.get(x, y);
      if (!v || src.get(x, y - 1) || isGlow(v)) continue;
      if (!src.get(x - 1, y) && !src.get(x + 1, y)) continue; // lone spikes (cords, posts) stay bare
      c.set(x, y, 'snow.3');
      if (depth > 1 && src.get(x, y + 1) && !isGlow(src.get(x, y + 1))) c.set(x, y + 1, hash3(x, y, 3) < 0.5 ? 'snow.2' : 'snow.1');
      if (hash3(x, y, 4) < 0.35 && !src.get(x, y - 1)) c.set(x, y - 1, 'snow.3'); // soft lumps on top
    }
}

/** Remap glass to emissive amber (the lit frame; matches what the windows.lit row does at runtime). */
export function lightGlass(c: PixelCanvas): void {
  const g0 = pal('glass.0'), g1 = pal('glass.1'), g2 = pal('glass.2');
  const a1 = pal('amber.1'), a2 = pal('amber.2'), a3 = pal('amber.3'), a4 = pal('amber.4');
  c.map((i, x, y) => (i === g0 ? a1 : i === g1 ? ((x + y) % 7 === 0 ? a4 : a3) : i === g2 ? a3 : i === a4 ? a4 : i === a2 ? a2 : i));
}

/** ASCII helper re-exported for custom glyphs. */
export { ascii };
