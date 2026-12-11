/**
 * Hollow Stair walls. Every set uses the worldview's INTERIOR wall rule (`meta.wall.cap`, see lib.ts):
 *   frames 0..13  face: row * 7 + col, cols [left, mid0..mid3, right, single]
 *                 row 0 = upper face (lit brow where the rock top turns down), row 1 = lower face + foot
 *   frames 14..29 cap:  14 + mask (mask bit = neighbour is NOT wall: N1 E2 S4 W8) — the dark rock top seen from above
 * So a room's north wall reads cap / face / foot (3 rows), side walls are cap columns with lit rims, the south wall is
 * a cap row. Face textures repeat every 64 px (4 mids) and are drawn from wrapped x so mids join.
 */
import { PixelCanvas, hash3, ink, shade, valueNoise, type Ink } from '@/art/kit';
import { T, caveWallSheet, faceFrame, stamp, wrap, type CapLook, type Ends } from './lib';

const vn = (x: number, y: number, seed: number, scale: number, P: number): number => valueNoise(wrap(x, P), y, { seed, scale, period: P });
const darker = (i: Ink): Ink => shade(ink(i), -1);

/** Call `fn(x)` for every strip column whose wrapped x is `at` (so features repeat each period in every mid). */
function every(c: PixelCanvas, P: number, at: number, fn: (x0: number) => void): void {
  for (let x0 = at - P; x0 < c.w + P; x0 += P) fn(x0);
}

// ---------------------------------------------------------------------------------------------- root cellars

function cellarFace(c: PixelCanvas, e: Ends): void {
  const W = c.w, H = c.h, P = e.period;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // wavy strata of packed earth: lighter upper face, darker lower face
    const s = y + vn(x, 0, 3, 16, P) * 4;
    const band = Math.floor(s / 6) % 3;
    let col: Ink = y < 15 ? (band === 1 ? 'earth.3' : 'earth.2') : band === 1 ? 'earth.2' : 'earth.1';
    if (band === 2 && hash3(wrap(x, P) >> 1, Math.floor(s / 6), 5) < 0.4) col = 'clay.0';
    c.set(x, y, col);
  }
  // embedded stones (clusters, lit top-left)
  for (let k = 0; k < 6; k++) {
    const sx = Math.floor(hash3(k, 1, 7) * P), sy = 6 + Math.floor(hash3(k, 2, 7) * 18);
    every(c, P, sx, (x0) => stamp(c, x0, sy, ['.ab.', 'abbd', '.dd.'], { a: 'stone.4', b: 'stone.3', d: 'stone.1' }));
  }
  // hanging root threads from the brow
  for (let x = 0; x < W; x++) {
    const wx = wrap(x, P);
    if (hash3(wx, 3, 9) > 0.16) continue;
    const len = 3 + Math.floor(hash3(wx, 4, 9) * 9);
    for (let k = 0; k < len; k++) c.set(x + (k > 5 && hash3(wx, 5, 9) < 0.5 ? 1 : 0), 3 + k, k === len - 1 ? 'wood.2' : 'wood.1');
  }
  // timber prop: a squared post with a head block, every 64 px (blackened cedar)
  every(c, P, 26, (x0) => {
    for (let y = 2; y < H - 1; y++) {
      c.set(x0, y, 'wood.3'); c.set(x0 + 1, y, 'wood.2'); c.set(x0 + 2, y, 'wood.2'); c.set(x0 + 3, y, 'wood.1'); c.set(x0 + 4, y, 'earth.0');
      if (hash3(x0, y, 11) < 0.15) c.set(x0 + 2, y, 'wood.1');
    }
    for (let x = x0 - 4; x < x0 + 9; x++) { c.set(x, 2, 'wood.3'); c.set(x, 3, 'wood.2'); c.set(x, 4, 'wood.1'); c.set(x, 5, 'earth.0'); }
    c.set(x0 - 4, 3, 'wood.1'); c.set(x0 + 8, 3, 'wood.0');
    c.set(x0 + 1, H - 2, 'wood.1'); c.set(x0 + 2, H - 2, 'wood.1');
  });
  // a rock-cut shelf with a small jar, once per period
  every(c, P, 46, (x0) => {
    for (let x = x0; x < x0 + 11; x++) { c.set(x, 15, 'earth.0'); c.set(x, 16, 'earth.0'); c.set(x, 17, 'earth.3'); c.set(x, 18, 'earth.1'); }
    for (let x = x0; x < x0 + 11; x++) for (let y = 11; y < 15; y++) c.set(x, y, 'earth.0');
    stamp(c, x0 + 3, 10, ['.cc.', 'cCCc', 'cCbc', '.bb.'].map((r) => r), { c: 'clay.2', C: 'clay.3', b: 'clay.1' });
    stamp(c, x0 + 3, 9, ['.ww.'], { w: 'wood.2' });
  });
  faceFrame(c, e, { brow: ['earth.3', 'earth.2'], underBrow: 'earth.0', foot: ['earth.1', 'earth.0', 'earth.0'], crease: 'earth.0', shade: darker });
  // clods at the foot
  for (let x = 1; x < W - 3; x++) if (hash3(wrap(x, P), 12, 13) < 0.08) stamp(c, x, H - 4, ['.a.', 'abd'], { a: 'earth.3', b: 'earth.2', d: 'earth.0' });
}

const cellarCap: CapLook = {
  seed: 201,
  top: (x, y) => {
    const n = valueNoise(x, y, { seed: 5, scale: 4, period: 16 });
    if (n > 0.7 && hash3(x, y, 1) < 0.6) return 'earth.1';
    if (n < 0.2 && hash3(x, y, 2) < 0.5) return 'ink.1';
    return 'earth.0';
  },
  rimLit: ['earth.3', 'earth.2'], rimShade: ['earth.1'], southFace: ['earth.2', 'earth.1', 'earth.1', 'earth.0'],
  extra: (c) => { // a root crossing the top
    for (const [x, y] of [[4, 6], [5, 6], [6, 7], [7, 7], [8, 7]]) if (c.get(x, y)) c.set(x, y, 'wood.0');
  },
};

// ---------------------------------------------------------------------------------------------- drip galleries

function limestoneFace(c: PixelCanvas, e: Ends): void {
  const W = c.w, H = c.h, P = e.period;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wx = wrap(x, P);
    // flowstone curtains: vertical ribs whose phase drifts slowly with height, grouped into broad draperies (lit,
    // bulging) and recessed bays (in shade) so a long wall has big forms, not an even comb of stripes
    const rib = Math.sin((wx / P) * Math.PI * 2 * 10 + vn(x, 0, 21, 16, P) * 5 + y * 0.05);
    const bulge = vn(x, 0, 25, 12, P) - 0.5;                     // -0.5 bay .. +0.5 drapery
    const edgeLit = vn(x - 2, 0, 25, 12, P) - 0.5 < bulge - 0.12; // the left flank of a drapery catches the light
    const v = rib * 0.45 + bulge * 1.7 + (edgeLit ? 0.35 : 0) - (y > 18 ? 0.45 : 0) - Math.max(0, (y - 24) * 0.06);
    const col: Ink = v > 0.75 ? 'mist.2' : v > 0.3 ? 'mist.1' : v > -0.1 ? 'mist.0' : v > -0.5 ? 'slate.4' : v > -0.85 ? 'slate.3' : 'slate.2';
    c.set(x, y, col);
  }
  // flowstone lips: a lit rim (and its shadow) where a drapery bulges out, at a height that wanders
  for (let x = 0; x < W; x++) {
    if (vn(x, 0, 25, 12, P) < 0.58) continue;
    const ly = 10 + Math.round(vn(x, 0, 27, 20, P) * 5);
    c.set(x, ly, 'mist.2'); c.set(x, ly + 1, 'slate.3');
  }
  // wet streaks (dark) running down from drip points
  for (let x = 0; x < W; x++) {
    const wx = wrap(x, P);
    if (hash3(wx, 1, 23) > 0.07) continue;
    const y0 = 6 + Math.floor(hash3(wx, 2, 23) * 6), len = 6 + Math.floor(hash3(wx, 3, 23) * 12);
    for (let k = 0; k < len && y0 + k < H - 3; k++) c.set(x, y0 + k, k % 5 === 4 ? 'slate.3' : 'slate.2');
  }
  // glow-moss cushions on the lower face (moss + a few spirit flecks), twice per period
  for (const [ax, ay] of [[9, 21], [44, 18]] as const) every(c, P, ax, (x0) => {
    stamp(c, x0, ay, ['..mMm...', '.mMMMm..', 'mmmMmmm.', '.kmmmk..'], { m: 'moss.2', M: 'moss.3', k: 'moss.1' });
    stamp(c, x0, ay, ['...g....', '.....G..', '..G.....', '........'], { g: 'spirit.2', G: 'spirit.1' });
  });
  faceFrame(c, e, { brow: ['mist.2', 'mist.1'], underBrow: 'slate.2', foot: ['slate.2', 'slate.1', 'slate.0'], crease: 'slate.1', shade: darker });
  // dripstone teeth hanging from the brow
  for (let x = 0; x < W; x++) {
    const wx = wrap(x, P);
    const h = hash3(wx, 4, 29);
    if (h > 0.22 || hash3(wx - 1, 4, 29) <= 0.22) continue;
    const len = 2 + Math.floor(hash3(wx, 5, 29) * 4);
    for (let k = 0; k < len; k++) { c.set(x, 2 + k, k === len - 1 ? 'mist.2' : 'mist.1'); if (k < len - 2) c.set(x + 1, 2 + k, 'slate.3'); }
    c.set(x - 1, 2, 'slate.2');
  }
  // wet pebbles at the foot
  for (let x = 1; x < W - 3; x++) if (hash3(wrap(x, P), 6, 31) < 0.07) stamp(c, x, H - 3, ['ab', 'dd'], { a: 'mist.1', b: 'slate.3', d: 'slate.1' });
}

const limestoneCap: CapLook = {
  seed: 203,
  top: (x, y) => {
    const n = valueNoise(x, y, { seed: 7, scale: 4, period: 16 });
    if (n > 0.72) return 'slate.2';
    if (n < 0.24 && hash3(x, y, 3) < 0.6) return 'moss.1';
    return 'slate.1';
  },
  rimLit: ['mist.1', 'slate.3'], rimShade: ['slate.2'], southFace: ['slate.4', 'slate.3', 'slate.3', 'slate.2'],
  extra: (c) => { if (c.get(10, 9)) { c.set(10, 9, 'spirit.1'); c.set(9, 10, 'moss.2'); c.set(10, 10, 'moss.2'); } },
};

// ---------------------------------------------------------------------------------------------- lantern vaults

function vaultFace(c: PixelCanvas, e: Ends): void {
  const W = c.w, H = c.h, P = e.period;
  // three courses of dressed blocks + a plinth course at the foot
  const courses = [[3, 11], [11, 19], [19, 27], [27, 32]] as const;
  for (let x = 0; x < W; x++) {
    const wx = wrap(x, P);
    for (let ci = 0; ci < courses.length; ci++) {
      const [y0, y1] = courses[ci];
      const len = ci === 3 ? 32 : 16, off = ci === 3 ? 0 : (ci % 2) * 8;
      const bx = wrap(wx + off, P) % len, bid = Math.floor(wrap(wx + off, P) / len) + ci * 9;
      const tone = hash3(bid, ci, 61);
      for (let y = y0; y < y1; y++) {
        const ly = y - y0;
        let col: Ink = tone < 0.35 ? 'stone.2' : tone < 0.85 ? 'stone.3' : 'stone.4';
        if (ci === 3) col = 'stone.2';
        if (ly === y1 - y0 - 1 || bx === len - 1) col = 'stone.0';
        else if (ly === 0 || bx === 0) col = ci === 3 ? 'stone.3' : tone < 0.35 ? 'stone.3' : 'stone.4';
        else if (ly === y1 - y0 - 2 || bx === len - 2) col = 'stone.1';
        c.set(x, y, col);
      }
    }
  }
  // carved nine-dot (three rows of three, drilled dots with a lit lower lip) on the middle course
  every(c, P, 4, (x0) => {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { c.set(x0 + i * 2, 12 + j * 2, 'stone.0'); c.set(x0 + i * 2, 13 + j * 2, 'stone.4'); }
  });
  // inward spiral mason's mark on a lower block
  every(c, P, 22, (x0) => stamp(c, x0, 20, ['.ddd.', 'd...d', 'd.d.d', 'd.dd.', '.d...'], { d: 'stone.1' }));
  // empty lantern niche: arched recess with a stone sill and soot above
  every(c, P, 36, (x0) => {
    const niche = ['..kkkk..', '.kkkkkk.', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk'];
    stamp(c, x0, 8, niche, { k: 'indigo.0' });
    stamp(c, x0, 8, ['..aaaa..', '.a....b.', 'a......b', 'a.......', 'a.......', 'a.......', 'a.......', 'a.......', 'a.......', 'a.......', 'a.......'], { a: 'ink.0', b: 'stone.4' });
    for (let x = x0 - 1; x < x0 + 9; x++) { c.set(x, 19, 'stone.4'); c.set(x, 20, 'stone.3'); c.set(x, 21, 'stone.1'); }
    stamp(c, x0 + 2, 5, ['.ss.', 'ssss'], { s: 'stone.1' }); // soot stain above
    // a hollow nine-dot ring on the back of the niche (dark lantern)
    stamp(c, x0 + 3, 13, ['ii', 'ii'], { i: 'indigo.1' });
  });
  faceFrame(c, e, { brow: ['stone.4', 'stone.3', 'stone.1'], underBrow: 'stone.0', foot: ['stone.1', 'stone.0'], crease: 'stone.0', shade: darker });
}

const vaultCap: CapLook = {
  seed: 207,
  top: (x, y) => {
    // rubble core of the wall seen from above: dark, rough, cool (must not echo the flagstone floor)
    const n = valueNoise(x, y, { seed: 13, scale: 4, period: 16 });
    if (n > 0.7) return 'stone.1';
    if (n < 0.3) return 'indigo.0';
    return 'ink.2';
  },
  rimLit: ['stone.4', 'stone.2'], rimShade: ['stone.2'], southFace: ['stone.3', 'stone.2', 'stone.2', 'stone.1'],
};

// ---------------------------------------------------------------------------------------------- mistglass seams

/** One prism crystal (w px wide, h tall) pointing up: lit left facet, mid right facet, pale tip, glint. */
function prism(c: PixelCanvas, x0: number, yb: number, w: number, h: number, glow: boolean): void {
  for (let k = 0; k < h; k++) {
    const y = yb - k, taper = k > h - 3 ? k - (h - 3) : 0;
    for (let i = taper; i < w - taper; i++) {
      const left = i < w / 2;
      let col: Ink = left ? 'mist.3' : 'mist.1';
      if (i === taper) col = 'snow.2';
      if (i === w - 1 - taper) col = 'plum.3';
      if (k === h - 1) col = 'snow.3';
      c.set(x0 + i, y, col);
    }
  }
  if (glow) { c.set(x0 + 1, yb - Math.floor(h / 2), 'moonsteel.3'); c.set(x0 + 1, yb - Math.floor(h / 2) + 1, 'moonsteel.2'); }
}

function mistglassFace(c: PixelCanvas, e: Ends): void {
  const W = c.w, H = c.h, P = e.period;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // lilac rock broken into irregular facets: each facet a flat plane (lit or shaded), dark cleavage lines
    const a = valueNoise(wrap(x, P), y, { seed: 41, scale: 8, period: P }), b = valueNoise(wrap(x, P), y, { seed: 42, scale: 8, period: P });
    const facet = Math.floor(a * 4) * 4 + Math.floor(b * 4);
    const ea = (a * 4) % 1, eb = (b * 4) % 1;
    const lit = hash3(facet, 1, 43) < 0.5;
    let col: Ink = y < 15 ? (lit ? 'stone.4' : 'stone.3') : lit ? 'stone.3' : 'plum.3';
    if (ea < 0.09 || eb < 0.09) col = 'plum.2';
    else if ((ea < 0.2 || eb < 0.2) && lit && y < 22) col = 'plum.4';
    c.set(x, y, col);
  }
  // translucent-looking crystal veins: pale bands with a faint glow core
  for (let x = 0; x < W; x++) {
    const wx = wrap(x, P);
    const vy = 15 + Math.round(vn(x, 3, 44, 16, P) * 7);
    c.set(x, vy, 'mist.2'); c.set(x, vy + 1, 'mist.3'); c.set(x, vy + 2, 'plum.4');
    if (hash3(wx, 1, 43) < 0.08) c.set(x, vy + 1, 'moonsteel.2');
  }
  // crystal clusters jutting from the face
  every(c, P, 10, (x0) => { prism(c, x0, 27, 4, 10, true); prism(c, x0 + 4, 27, 3, 6, false); prism(c, x0 - 3, 27, 3, 5, false); });
  every(c, P, 44, (x0) => { prism(c, x0, 14, 3, 7, false); prism(c, x0 + 3, 14, 4, 9, true); });
  faceFrame(c, e, { brow: ['mist.2', 'stone.4'], underBrow: 'plum.2', foot: ['plum.2', 'plum.1', 'plum.1'], crease: 'plum.1', shade: darker });
  for (let x = 1; x < W - 3; x++) if (hash3(wrap(x, P), 7, 47) < 0.07) stamp(c, x, H - 3, ['.a', 'ab'], { a: 'mist.2', b: 'plum.3' });
}

const mistglassCap: CapLook = {
  seed: 211,
  top: (x, y) => {
    const n = valueNoise(x, y, { seed: 9, scale: 4, period: 16 });
    if (n > 0.7) return 'plum.2';
    if (n < 0.22 && hash3(x, y, 4) < 0.5) return 'ink.2';
    return 'plum.1';
  },
  rimLit: ['plum.4', 'plum.3'], rimShade: ['plum.2'], southFace: ['stone.3', 'plum.3', 'plum.2', 'plum.1'],
  extra: (c) => { if (c.get(5, 5)) { c.set(5, 5, 'mist.3'); c.set(6, 5, 'mist.1'); c.set(5, 6, 'plum.3'); } if (c.get(11, 11)) c.set(11, 11, 'moonsteel.2'); },
};

// ---------------------------------------------------------------------------------------------- ember roots

function basaltFace(c: PixelCanvas, e: Ends): void {
  const W = c.w, H = c.h, P = e.period;
  // columns of varying width; each: lit left edge, dark body, joint on the right; random cross-joints
  const edges: number[] = [];
  for (let x = 0, k = 0; x < P; k++) { edges.push(x); x += 5 + Math.floor(hash3(k, 0, 51) * 4); }
  const colOf = (wx: number): [number, number, number] => {
    let i = 0;
    for (let k = 0; k < edges.length; k++) if (wx >= edges[k]) i = k;
    const end = i + 1 < edges.length ? edges[i + 1] : P;
    return [i, wx - edges[i], end - edges[i]];
  };
  for (let x = 0; x < W; x++) {
    const [ci, lx, w] = colOf(wrap(x, P));
    const tone = hash3(ci, 1, 53);
    const cross = 6 + Math.floor(hash3(ci, 2, 53) * 18);
    for (let y = 0; y < H; y++) {
      let col: Ink = y < 16 ? (tone < 0.5 ? 'stone.1' : 'stone.0') : tone < 0.5 ? 'stone.0' : 'ink.2';
      if (lx === 0) col = y < 18 ? 'stone.2' : 'stone.1';
      if (lx === w - 1) col = 'ink.1';
      if (y === cross && lx < w - 1) col = 'ink.1';
      if (y === cross + 1 && lx < w - 1 && lx > 0) col = 'stone.2';
      c.set(x, y, col);
    }
  }
  // glowing root-cords of the mountain crossing the face (emissive ember), once per period
  for (let x = 0; x < W; x++) {
    const wx = wrap(x, P);
    const y = 14 + Math.round(vn(x, 5, 55, 32, P) * 12);
    c.set(x, y - 1, 'ink.0'); c.set(x, y, hash3(wx, 3, 55) < 0.25 ? 'ember.2' : 'ember.1'); c.set(x, y + 1, 'ember.0'); c.set(x, y + 2, 'ink.0');
  }
  faceFrame(c, e, { brow: ['stone.3', 'stone.2'], underBrow: 'ink.0', foot: ['ink.1', 'ink.0', 'ink.0'], crease: 'ink.0', shade: darker });
  for (let x = 1; x < W - 3; x++) if (hash3(wrap(x, P), 8, 57) < 0.09) stamp(c, x, H - 3, ['.a.', 'abk'], { a: 'stone.2', b: 'stone.1', k: 'ink.0' });
}

const basaltCap: CapLook = {
  seed: 213,
  top: (x, y) => {
    const row = y >> 3, lx = ((x + (row % 2) * 4) % 8 + 8) % 8, ly = y % 8;
    if (lx === 7 || ly === 7) return 'ink.0';
    if (lx === 0 || ly === 0) return 'ink.2';
    return 'ink.1';
  },
  rimLit: ['stone.2', 'stone.1'], rimShade: ['stone.1'], southFace: ['stone.2', 'stone.1', 'stone.0', 'ink.1'],
};

// ---------------------------------------------------------------------------------------------- sleeping deep

function heartFace(c: PixelCanvas, e: Ends): void {
  const W = c.w, H = c.h, P = e.period;
  // smooth shell-curves: nested arcs around centres below the face, like the inside of a great shell
  const centres = [[8, 40], [30, 44], [52, 38]] as const;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wx = wrap(x, P);
    let best = 1e9, bc = 0;
    centres.forEach(([cx, cy], i) => {
      for (const o of [-P, 0, P]) { const d = Math.hypot(wx - cx - o, (y - cy) * 1.3); if (d < best) { best = d; bc = i; } }
    });
    const ring = (best + bc * 3) % 7;
    let col: Ink = ring < 1 ? 'indigo.1' : ring < 4 ? 'indigo.2' : ring < 6 ? 'indigo.3' : 'indigo.4';
    if (y > 20 && col === 'indigo.4') col = 'indigo.3';
    c.set(x, y, col);
  }
  // slow spirit veins: thin meandering lines (emissive), sparse
  for (const [vx, seed] of [[18, 1], [47, 2]] as const) every(c, P, vx, (x0) => {
    let x = x0;
    for (let y = 4; y < H - 4; y++) {
      x += Math.round((hash3(y, seed, 63) - 0.5) * 1.6);
      c.set(x, y, y % 6 === 0 ? 'spirit.1' : 'spirit.0');
    }
  });
  faceFrame(c, e, { brow: ['indigo.4', 'indigo.3'], underBrow: 'indigo.1', foot: ['indigo.1', 'indigo.0', 'indigo.0'], crease: 'indigo.0', shade: darker });
  // moonmilk drips gathered at the foot
  for (let x = 1; x < W - 3; x++) if (hash3(wrap(x, P), 9, 65) < 0.06) stamp(c, x, H - 3, ['.a.', 'aba'], { a: 'mist.2', b: 'mist.3' });
}

const heartCap: CapLook = {
  seed: 217,
  top: (x, y) => {
    // smooth heart-rock seen from above: soft contour bands of a periodic field (no per-tile motif)
    const n = valueNoise(x, y, { seed: 11, scale: 8, period: 16 }) * 0.7 + valueNoise(x, y, { seed: 12, scale: 4, period: 16 }) * 0.3;
    const b = (n * 9) % 1;
    return b < 0.16 ? 'indigo.2' : b > 0.85 ? 'indigo.0' : 'indigo.1';
  },
  rimLit: ['indigo.4', 'indigo.3'], rimShade: ['indigo.2'], southFace: ['indigo.3', 'indigo.2', 'indigo.2', 'indigo.1'],
};

export default [
  caveWallSheet('terrain.cave_wall', cellarFace, cellarCap),
  caveWallSheet('terrain.cave_wall_limestone', limestoneFace, limestoneCap),
  caveWallSheet('terrain.vault_wall', vaultFace, vaultCap),
  caveWallSheet('terrain.cave_wall_mistglass', mistglassFace, mistglassCap),
  caveWallSheet('terrain.cave_wall_basalt', basaltFace, basaltCap),
  caveWallSheet('terrain.cave_wall_heart', heartFace, heartCap),
];
