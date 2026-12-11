/**
 * Wall-layout sets (kit `wallSet`): frame = row * cols.length + col, cols = [left, mid0..mid3, right, single].
 *   terrace_wall, cliff: 3 rows — 0 cap (grass lip), 1 face (repeats for taller bands), 2 foot (weeds, contact shade)
 *   hedge:              2 rows — 0 leafy top, 1 face
 * Every texture repeats every 64 px horizontally (period) and every 16 px vertically, so the worldview's row rule
 * (cap, mid*, foot; a 2-tall band = cap + foot) always joins seamlessly.
 */
import { Mask, PixelCanvas, hash3, leafCluster, valueNoise, wallSet, type Ink } from '@/art/kit';
import { dryStone } from './shared';

type Ends = { left: boolean; right: boolean; period: number };
const wrap = (x: number, P: number): number => ((x % P) + P) % P;

// ---------------------------------------------------------------------------------------------- grass lip

/**
 * Overhanging turf on the top of a wall: grass surface continuing the terrace above, a lit edge where it turns down,
 * a turf front, ragged blades hanging over the stone and a deep shadow line under the overhang. Returns lip depth(x).
 */
function grassLip(c: PixelCanvas, body: (x: number, y: number) => boolean, P: number, seed: number, base = 5): (x: number) => number {
  const depth = (x: number): number => base + Math.floor(valueNoise(wrap(x, P), 0, { seed, scale: 4, period: P }) * 3.2);
  for (let x = 0; x < c.w; x++) {
    const wx = wrap(x, P), d = depth(x);
    for (let y = 0; y < d - 2; y++) if (body(x, y)) c.set(x, y, 'grass.3');
    // blades on the surface (periodic so mids tile)
    if (hash3(wx, 1, seed) < 0.16 && d > 5) { c.set(x, d - 4, 'grass.4'); c.set(x, d - 5, 'grass.4'); if (body(x + 1, d - 4)) c.set(x + 1, d - 4, 'grass.2'); }
    if (body(x, d - 2)) c.set(x, d - 2, 'grass.4');
    if (body(x, d - 1)) c.set(x, d - 1, 'grass.2');
    const hd = hash3(wx, 2, seed);
    const dangle = hd < 0.4 ? 1 + Math.floor(hash3(wx, 3, seed) * 3) : 0;
    for (let k = 0; k < dangle; k++) if (body(x, d + k)) c.set(x, d + k, k === dangle - 1 ? 'grass.1' : 'grass.2');
    const sy = d + dangle;
    if (body(x, sy)) c.set(x, sy, 'ink.0');
    if (body(x, sy + 1) && hash3(wx, 4, seed) < 0.55) c.set(x, sy + 1, 'stone.0');
  }
  return depth;
}

/** Weeds, ferns and pebbles at the foot of a wall (bottom rows of the strip). */
function footWeeds(c: PixelCanvas, body: (x: number, y: number) => boolean, P: number, seed: number): void {
  const H = c.h;
  for (let x = 0; x < c.w; x++) {
    if (!body(x, H - 1)) continue;
    // contact shade at the foot
    if (hash3(wrap(x, P), 9, seed) < 0.75) c.set(x, H - 1, 'stone.0');
  }
  for (let x = 1; x < c.w - 2; x++) {
    const wx = wrap(x, P), h = hash3(wx, 5, seed);
    if (!body(x, H - 1) || !body(x + 1, H - 1)) continue;
    if (h < 0.1) { // grass tuft
      c.set(x, H - 1, 'grass.2'); c.set(x, H - 2, 'grass.3'); c.set(x + 1, H - 1, 'grass.2'); c.set(x + 1, H - 3, 'grass.4'); c.set(x + 1, H - 2, 'grass.3');
      if (hash3(wx, 6, seed) < 0.5) { c.set(x - 1, H - 2, 'grass.4'); }
    } else if (h < 0.15 && x < c.w - 4) { // little fern
      c.set(x, H - 1, 'moss.2'); c.set(x + 1, H - 2, 'moss.3'); c.set(x + 2, H - 3, 'moss.4'); c.set(x + 1, H - 1, 'moss.1');
      c.set(x + 2, H - 2, 'moss.3'); c.set(x + 3, H - 2, 'moss.4'); c.set(x + 3, H - 1, 'moss.2');
    } else if (h < 0.19) { // pebble
      c.set(x, H - 2, 'stone.4'); c.set(x + 1, H - 2, 'stone.3'); c.set(x, H - 1, 'stone.1'); c.set(x + 1, H - 1, 'stone.0');
    }
  }
}

// ---------------------------------------------------------------------------------------------- terrace wall

/** Big dressed corner stones (quoins) alternating long/short, tiling every 16 px vertically. */
function quoins(c: PixelCanvas, side: 'left' | 'right', from: number, body: (x: number, y: number) => boolean): void {
  const W = c.w;
  const blocks: Array<[number, number, number]> = [[0, 6, 7], [6, 11, 5], [11, 16, 7]]; // y0, y1 (within 16), width
  for (let y = from; y < c.h; y++) {
    const ly = y % 16;
    const [y0, y1, bw] = blocks.find(([a, b]) => ly >= a && ly < b)!;
    for (let k = 0; k < bw; k++) {
      const x = side === 'left' ? k : W - 1 - k;
      if (!body(x, y)) continue;
      let col: Ink = side === 'left' ? 'stone.3' : 'stone.2';
      if (ly === y0) col = side === 'left' ? 'stone.5' : 'stone.3';
      else if (ly === y1 - 1) col = 'stone.1';
      if (k === bw - 1) col = 'stone.0';
      else if (k === 0) col = side === 'left' ? 'stone.4' : 'stone.1';
      if (k === 1 && side === 'left' && ly !== y1 - 1 && ly !== y0) col = 'stone.4';
      // moss on the top of each quoin
      if (ly === y0 + 1 && k > 1 && k < bw - 2 && hash3(k, Math.floor(y / 16), 7) < 0.5) col = 'moss.3';
      c.set(x, y, col);
    }
  }
}

function terraceWall(c: PixelCanvas, ends: Ends, winter: boolean): void {
  const W = c.w, H = c.h, P = ends.period;
  const inset = (y: number): number => (y < 7 ? [5, 3, 2, 1, 1, 0, 0][y] : 0);
  const body = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < H && !(ends.left && x < inset(y)) && !(ends.right && x >= W - inset(y));
  // moss density decays from the damp top of the band; constant in the middle so rows always join
  const mossAt = (y: number): number => (y < 16 ? 0.38 + 0.3 * (1 - y / 16) : y >= H - 16 && H > 16 ? 0.38 + 0.12 * ((y - (H - 16)) / 16) : 0.38);
  dryStone(c, {
    w: W, h: H, px: P, py: 16, size: 9, aspect: 0.56, seed: 4, gap: 'stone.0', gapW: 1.15,
    steps: ['stone.1', 'stone.2', 'stone.3', 'stone.4'],
    clip: body,
    tint: (x, y, i) => {
      const hm = hash3(i.id, 1, 5);
      if (i.dy < -0.12 && hm < mossAt(y)) {
        if (winter) return i.dy < -0.3 ? 'snow.2' : i.step >= 2 ? 'snow.1' : 'mist.0';
        return i.dy < -0.32 ? (i.step >= 2 ? 'moss.4' : 'moss.3') : 'moss.2';
      }
      // pale lichen rosettes on a few stones
      if (hash3(i.id, 2, 5) < 0.06 && Math.abs(i.dx) < 0.15 && Math.abs(i.dy) < 0.18) return 'paper.0';
      return undefined;
    },
  });
  if (ends.left) quoins(c, 'left', 6, body);
  if (ends.right) quoins(c, 'right', 6, body);
  grassLip(c, body, P, 3);
  footWeeds(c, body, P, 11);
}

// ---------------------------------------------------------------------------------------------- cliff

/**
 * Natural rock face: big chiselled blocks (each split into a lit and a shaded plane), thin dark fissures, damp moss
 * on upper faces, small ferns hanging from a few joints, a ragged grass rim on top and scree at the foot.
 */
function cliff(c: PixelCanvas, ends: Ends, winter: boolean): void {
  const W = c.w, H = c.h, P = ends.period;
  const inset = (y: number): number => (y < 9 ? [7, 5, 3, 2, 2, 1, 1, 0, 0][y] : y > H - 4 ? [1, 2, 3][y - (H - 3)] ?? 0 : 0);
  const body = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < H && !(ends.left && x < inset(y)) && !(ends.right && x >= W - inset(y));
  // big angular blocks: each Worley cell is split into a lit plane and a shaded plane along its own random
  // diagonal (chiselled facets); fissures are thin and only drawn on the shaded side of each block
  const ferns: number[] = [];
  dryStone(c, {
    w: W, h: H, px: P, py: 16, size: 13, aspect: 0.62, seed: 211, gap: 'slate.1', gapW: 0.75,
    steps: ['slate.1', 'stone.1', 'stone.2', 'stone.3'],
    clip: body,
    tint: (x, y, i) => {
      const a = hash3(i.id, 1, 212) * Math.PI * 2;
      const plane = i.dx * Math.cos(a) + i.dy * Math.sin(a);
      const tone = hash3(i.id, 2, 212);
      const lit = i.dx + i.dy < -0.05;
      let s = plane > 0.04 ? 1 : 2;
      if (tone > 0.7) s++;
      if (lit && i.edge) s = Math.min(4, s + 1);
      else if (!lit && i.edge && i.dx + i.dy > 0.3) s = 0;
      // damp moss on the upper face of some blocks
      if (i.dy < -0.3 && hash3(i.id, 3, 212) < 0.3) return winter ? (i.dy < -0.4 ? 'snow.2' : 'snow.1') : i.dy < -0.4 ? 'moss.3' : 'moss.2';
      if (hash3(i.id, 4, 212) < 0.08 && Math.abs(i.dx) < 0.08) ferns.push(x * 1000 + y);
      return (['slate.1', 'stone.1', 'stone.2', 'stone.3', 'stone.4'] as Ink[])[s];
    },
  });
  const cracks: number[] = [];
  for (let x = 3; x < P; x += 21) cracks.push(x + Math.floor(hash3(x, 0, 21) * 9));
  // ferns hanging out of some cracks just under a ledge
  for (const cx0 of cracks) {
    if (hash3(cx0, 5, 26) > 0.45) continue;
    const fy = 2 + Math.floor(hash3(cx0, 6, 26) * 5);
    for (let rep = -1; rep <= 1; rep++) {
      const x = cx0 + rep * P;
      for (let y0 = fy; y0 < H; y0 += 16) {
        if (y0 < 8) continue;
        const pts: Array<[number, number, Ink]> = winter
          ? [[0, 0, 'wood.1'], [1, 1, 'wood.2'], [-1, 1, 'wood.1']]
          : [[0, 0, 'moss.2'], [1, 0, 'moss.3'], [2, 1, 'moss.4'], [3, 2, 'moss.3'], [-1, 1, 'moss.3'], [-2, 2, 'moss.2'], [1, 2, 'moss.2'], [0, 1, 'moss.1']];
        for (const [dx, dy, ink] of pts) if (body(x + dx, y0 + dy)) c.set(x + dx, y0 + dy, ink);
      }
    }
  }
  // ragged grass rim on top (thinner than the terrace lip) and a lit rock brow under it
  const d = grassLip(c, body, P, 31, 4);
  for (let x = 0; x < W; x++) { const y = d(x) + 2; if (body(x, y) && c.get(x, y) !== 0 && hash3(wrap(x, P), 8, 31) < 0.7) c.set(x, y, 'stone.4'); }
  // scree at the foot
  for (let x = 0; x < W - 2; x++) {
    const h = hash3(wrap(x, P), 10, 32);
    if (!body(x, H - 2) || !body(x + 2, H - 1)) continue;
    if (h < 0.14) { c.set(x, H - 3, 'stone.4'); c.set(x + 1, H - 3, 'stone.3'); c.set(x, H - 2, 'stone.3'); c.set(x + 1, H - 2, 'stone.2'); c.set(x + 2, H - 2, 'stone.1'); c.set(x, H - 1, 'stone.1'); c.set(x + 1, H - 1, 'stone.0'); }
  }
  footWeeds(c, body, P, 33);
}

// ---------------------------------------------------------------------------------------------- hedge

/** Clipped hedge: a lit leafy top (row 0) over a darker leafy face (row 1) with stems at the foot. Seasonal. */
function hedge(c: PixelCanvas, ends: Ends, winter: boolean): void {
  const W = c.w, H = c.h, P = ends.period;
  const inset = (y: number): number => (y < 6 ? [5, 3, 2, 1, 1, 0][y] : y > H - 4 ? [1, 1, 2][y - (H - 3)] ?? 0 : 0);
  const body = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < H && !(ends.left && x < inset(y)) && !(ends.right && x >= W - inset(y));
  const shape = Mask.fromFn(W, H, (x, y) => body(x, y));
  // winter: hedges are clipped evergreens, so the winter set uses the tea ramp (muted by the winter row) under snow
  const rp = winter ? 'tea' : 'leaf';
  c.paintMask(shape, (_x, y) => (y > H - 4 ? `${rp}.0` : `${rp}.1`));
  const prev = c.clip;
  c.clip = shape;
  // periodic clump lattice: draw each clump at x, x-P, x+P so mids tile
  const rowsY = [3, 8, 13, 18, 23, 27];
  rowsY.forEach((cy, r) => {
    for (let k = 0; k < P / 6; k++) {
      const cx0 = k * 6 + (r % 2) * 3 + (hash3(k, r, 41) - 0.5) * 2;
      const level = cy < 14 ? 0.64 - cy * 0.012 + (hash3(k, r, 42) - 0.5) * 0.14 : 0.4 - (cy - 14) * 0.02 + (hash3(k, r, 42) - 0.5) * 0.1;
      for (const off of [-P, 0, P]) {
        const cx = cx0 + off;
        if (cx < -6 || cx > W + 6) continue;
        leafCluster(c, cx, cy, cy < 14 ? 3.6 : 3.2, { ramp: rp, level, seed: k * 31 + r, stretch: 1.15, lit: 0.32 });
      }
    }
  });
  c.clip = prev;
  // the top-face / front-face turn: a dark crease
  for (let x = 0; x < W; x++) { const y = 15 + Math.round((hash3(wrap(x, P), 1, 43) - 0.5) * 1.6); if (body(x, y) && hash3(wrap(x, P), 2, 43) < 0.7) c.set(x, y, `${rp}.1`); }
  // stems at the foot
  for (let x = 2; x < W - 2; x++) if (hash3(wrap(x, P), 3, 44) < 0.12 && body(x, H - 2)) { c.set(x, H - 2, 'wood.1'); c.set(x, H - 1, 'wood.0'); }
  if (winter) {
    // snow lying on the top surface; lighter on the lit side
    for (let x = 0; x < W; x++) {
      let y = 0;
      while (y < 10 && !body(x, y)) y++;
      const d = 2 + Math.floor(valueNoise(wrap(x, P), 0, { seed: 45, scale: 4, period: P }) * 3);
      for (let k = 0; k < d; k++) if (body(x, y + k)) c.set(x, y + k, k === 0 ? 'snow.3' : k === d - 1 ? 'snow.0' : 'snow.2');
      if (hash3(wrap(x, P), 4, 45) < 0.2 && body(x, y + d + 4)) { c.set(x, y + d + 3, 'snow.1'); c.set(x, y + d + 4, 'snow.2'); }
    }
  }
}

export default [
  wallSet({ id: 'terrain.terrace_wall', rows: 3, meta: { seasonal: true }, draw: (c, e) => terraceWall(c, e, false) }),
  wallSet({ id: 'terrain.terrace_wall@winter', rows: 3, meta: { seasonal: true }, draw: (c, e) => terraceWall(c, e, true) }),
  wallSet({ id: 'terrain.cliff', rows: 3, meta: { seasonal: true }, draw: (c, e) => cliff(c, e, false) }),
  wallSet({ id: 'terrain.cliff@winter', rows: 3, meta: { seasonal: true }, draw: (c, e) => cliff(c, e, true) }),
  wallSet({ id: 'terrain.hedge', rows: 2, meta: { seasonal: true }, draw: (c, e) => hedge(c, e, false) }),
  wallSet({ id: 'terrain.hedge@winter', rows: 2, meta: { seasonal: true }, draw: (c, e) => hedge(c, e, true) }),
];
