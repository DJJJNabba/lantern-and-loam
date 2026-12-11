/**
 * Crossings: stone steps and wooden bridges (`single` autotile terrains).
 *
 * Frames 0..variants-1 are plain tiles that join in any arrangement — the worldview picks one by position hash
 * (`meta.variants`). After them comes an edge-aware layout in `meta.grid` = { offset, rows, mids, cols } using the
 * same rules as wall sets (row 0 top, middle rows repeat, last row bottom; cols left, mid*, right, single). A view that
 * understands `grid` gets rails, landing steps and worn centres; one that doesn't still gets a clean deck/stair.
 *   terrain.stairs_stone     steps climbing north (through a terrace_wall / cliff band)
 *   terrain.bridge_wood      deck for an east-west crossing (boards run north-south; rails on the N/S edges)
 *   terrain.bridge_wood.ns   deck for a north-south crossing (boards run east-west; rails on the W/E edges)
 */
import { PixelCanvas, hash3, pal, planks, sheet, type Ink } from '@/art/kit';
import type { SpriteSource } from '@/core/art';

const T = 16, MIDS = 2;
const COLS = ['left', ...Array.from({ length: MIDS }, (_, i) => `mid${i}`), 'right', 'single'];
type Pos = { row: 'top' | 'mid' | 'bottom' | 'plain'; left: boolean; right: boolean; x0: number; v: number };

/** Build a sheet: `plain` variants, then a 3-row grid drawn as strips so mids join. */
function crossing(id: string, plain: number, draw: (c: PixelCanvas, p: Pos) => void, meta: Record<string, unknown> = {}): SpriteSource {
  const frames = plain + 3 * COLS.length;
  return sheet({
    id, w: T, h: T, frames, anchor: 'tl',
    meta: { ...meta, variants: plain, grid: { offset: plain, rows: 3, mids: MIDS, cols: COLS } },
    draw: (c, f) => {
      if (f < plain) return draw(c, { row: 'plain', left: false, right: false, x0: 0, v: f });
      const g = f - plain, r = Math.floor(g / COLS.length), col = g % COLS.length;
      const row = (['top', 'mid', 'bottom'] as const)[r];
      // draw a whole strip (period 16*MIDS) and cut this tile out, so neighbouring mids line up
      const name = COLS[col];
      const left = name === 'left' || name === 'single', right = name === 'right' || name === 'single';
      const sw = name === 'single' ? T : T * (MIDS + 2);
      const s = new PixelCanvas(sw, T);
      draw(s, { row, left, right, x0: 0, v: 0 });
      const sx = name === 'left' || name === 'single' ? 0 : name === 'right' ? sw - T : T * (1 + Number(name.slice(3)));
      c.blit(s, -sx, 0);
    },
  });
}

// ---------------------------------------------------------------------------------------------- stairs

/**
 * Steps: 4 per tile. Each 4 px band = lit nosing, tread, south-facing riser, shadow line. Blocks are offset per step
 * (running bond). Centres are worn paler and rounder; moss creeps in from the edges.
 */
function stairs(c: PixelCanvas, p: Pos): void {
  const W = c.w;
  const wearW = (x: number): number => {
    if (p.row === 'plain') return [0, 0.6, 0.3, 0.9][p.v % 4] * Math.max(0, 1 - Math.abs(x - 7.5) / 9);
    const cx = (W - 1) / 2, half = W / 2;
    return Math.max(0, 1 - Math.abs(x - cx) / (half * 0.75));
  };
  // two 8 px steps per tile. Top to bottom: back of the tread (shaded by the riser above), lit tread, nosing
  // highlight, south-facing riser, dark contact line where it meets the tread below.
  for (let y = 0; y < T; y++)
    for (let x = 0; x < W; x++) {
      const step = y >> 3, ly = y & 7;
      const bw = 9 + (step % 2) * 3, off = step * 5 + 2;
      const joint = ((x + off) % bw) === 0;
      const wear = wearW(x) > 0.42 + hash3(x >> 1, step, 3) * 0.2;
      let col: Ink;
      if (ly === 0) col = 'stone.2';
      else if (ly <= 3) col = wear ? 'stone.4' : 'stone.3';
      else if (ly === 4) col = wear ? 'stone.4' : 'stone.5';
      else if (ly <= 6) col = joint ? 'stone.0' : ly === 5 ? 'stone.2' : 'stone.1';
      else col = 'ink.0';
      if (joint && ly >= 1 && ly <= 3) col = 'stone.1';
      if (wear && ly === 4 && hash3(x, step, 5) < 0.3) col = 'stone.3'; // rounded, worn nosing
      c.set(x, y, col);
    }
  // moss and grass creeping in at the outer edges of the flight
  const edgeMoss = (x: number): void => {
    for (let y = 0; y < T; y++) if ((y & 7) >= 1 && (y & 7) <= 3 && hash3(x, y, 9 + p.v) < 0.6) c.set(x, y, (y & 7) === 1 ? 'moss.2' : 'moss.3');
  };
  if (p.left) { edgeMoss(0); edgeMoss(1); for (let y = 0; y < T; y++) c.set(0, y, (y & 7) >= 5 ? 'stone.0' : 'moss.2'); }
  if (p.right) { edgeMoss(W - 1); edgeMoss(W - 2); for (let y = 0; y < T; y++) c.set(W - 1, y, 'stone.0'); }
  if (p.row === 'plain' && p.v % 4 === 2) { c.set(3, 2, 'moss.3'); c.set(4, 2, 'moss.4'); c.set(12, 10, 'moss.3'); c.set(13, 10, 'moss.2'); }
  if (p.row === 'top') {
    // the upper terrace's turf overhangs the first step
    for (let x = 0; x < W; x++) {
      const d = hash3(x, 1, 13) < 0.4 ? 2 : 1;
      for (let k = 0; k < d; k++) c.set(x, k, k === d - 1 ? 'grass.2' : 'grass.3');
    }
  }
  if (p.row === 'bottom') {
    // last riser sits on the lower ground: contact shade + a tuft at the sides
    for (let x = 0; x < W; x++) if (hash3(x, 2, 14) < 0.7) c.set(x, T - 1, 'stone.0');
    if (p.left) { c.set(1, T - 2, 'grass.3'); c.set(2, T - 1, 'grass.2'); c.set(1, T - 3, 'grass.4'); }
    if (p.right) { c.set(W - 2, T - 2, 'grass.3'); c.set(W - 3, T - 1, 'grass.2'); c.set(W - 2, T - 3, 'grass.4'); }
  }
}

// ---------------------------------------------------------------------------------------------- bridges

/** Weathered deck. dir 'v' = boards run north-south (east-west crossing). */
function deck(c: PixelCanvas, dir: 'h' | 'v', v: number): void {
  planks(c, { board: 4, dir, seed: 15, joints: 0, steps: [2, 3, 4] });
  // board ends: nails where the boards cross the hidden joists (every 8 px)
  for (let b = 0; b < c.w / 4; b++)
    for (const a of [3, 11]) {
      const x = dir === 'v' ? b * 4 + 1 : a, y = dir === 'v' ? a : b * 4 + 1;
      if (x < c.w && hash3(b, a, v + 2) < 0.55) c.set(x, y, 'iron.1');
    }
  if (v % 3 === 1) { const b = 1 + (v % 2); for (let k = 2; k < 13; k++) c.set(dir === 'v' ? b * 4 + 1 : k, dir === 'v' ? k : b * 4 + 1, hash3(k, b, 5) < 0.6 ? 'wood.2' : 'wood.3'); }
  if (v % 4 === 2) { c.set(6, 6, 'wood.1'); c.set(7, 6, 'wood.0'); c.set(6, 7, 'wood.2'); }
  if (v % 4 === 3) { c.set(9, 10, 'moss.3'); c.set(10, 10, 'moss.2'); }
}

/** Rail along one long edge: posts every 16 px, a lit top rail, and a fascia beam on the outer edge. */
function railEW(c: PixelCanvas, side: 'north' | 'south', p: Pos): void {
  const W = c.w;
  if (side === 'north') {
    // fascia hidden behind; the rail sits on the deck's far edge: posts y 0..7, rail beam y 2..4
    for (let x = 0; x < W; x++) { c.set(x, 0, 'wood.1'); c.set(x, 2, 'wood.4'); c.set(x, 3, 'wood.3'); c.set(x, 4, 'wood.1'); c.set(x, 5, 'wood.0'); }
    for (let x = 6; x < W; x += 16) for (let y = 0; y < 8; y++) { c.set(x, y, y === 0 ? 'wood.4' : 'wood.3'); c.set(x + 1, y, 'wood.1'); c.set(x + 2, y, y >= 5 ? 'wood.0' : 'wood.1'); }
  } else {
    // near edge: deck, then the rail in front (beam y 7..9 on posts), then the fascia beam and its shadow on the water
    for (let x = 0; x < W; x++) { c.set(x, 7, 'wood.4'); c.set(x, 8, 'wood.3'); c.set(x, 9, 'wood.1'); c.set(x, 11, 'wood.3'); c.set(x, 12, 'wood.2'); c.set(x, 13, 'wood.1'); c.set(x, 14, 'wood.0'); c.set(x, 15, 'water.0'); c.set(x, 10, 'wood.0'); }
    for (let x = 6; x < W; x += 16) for (let y = 5; y < 15; y++) { c.set(x, y, y === 5 ? 'wood.4' : 'wood.3'); c.set(x + 1, y, 'wood.2'); c.set(x + 2, y, 'wood.0'); }
  }
  if (p.left) for (let y = 0; y < T; y++) { c.set(0, y, 'wood.3'); c.set(1, y, 'wood.2'); c.set(2, y, 'wood.0'); }
  if (p.right) for (let y = 0; y < T; y++) { c.set(W - 3, y, 'wood.3'); c.set(W - 2, y, 'wood.2'); c.set(W - 1, y, 'wood.0'); }
}

function bridgeEW(c: PixelCanvas, p: Pos): void {
  deck(c, 'v', p.v);
  if (p.row === 'top') railEW(c, 'north', p);
  if (p.row === 'bottom') railEW(c, 'south', p);
  // abutment ends: a stone sill where the deck lands on the bank
  if (p.row === 'mid' || p.row === 'plain') {
    if (p.left) for (let y = 0; y < T; y++) { c.set(0, y, 'stone.4'); c.set(1, y, 'stone.3'); c.set(2, y, 'stone.1'); }
    if (p.right) for (let y = 0; y < T; y++) { c.set(T - 3, y, 'stone.3'); c.set(T - 2, y, 'stone.2'); c.set(T - 1, y, 'stone.0'); }
  }
}

function bridgeNS(c: PixelCanvas, p: Pos): void {
  deck(c, 'h', p.v);
  const W = c.w;
  // side rails (west lit, east shaded) with posts every 16 px of the flight
  const rail = (x0: number, lit: boolean): void => {
    for (let y = 0; y < T; y++) { c.set(x0, y, lit ? 'wood.4' : 'wood.3'); c.set(x0 + 1, y, lit ? 'wood.3' : 'wood.2'); c.set(x0 + 2, y, 'wood.0'); }
    for (const y of [5]) { c.set(x0, y, 'wood.5'); c.set(x0 + 1, y, 'wood.4'); c.set(x0, y + 1, 'wood.1'); c.set(x0 + 1, y + 1, 'wood.1'); }
  };
  if (p.left) rail(0, true);
  if (p.right) rail(W - 3, false);
  if (p.row === 'top') for (let x = 0; x < W; x++) { c.set(x, 0, 'stone.4'); c.set(x, 1, 'stone.3'); c.set(x, 2, 'stone.1'); }
  if (p.row === 'bottom') for (let x = 0; x < W; x++) { c.set(x, 13, 'wood.2'); c.set(x, 14, 'wood.1'); c.set(x, 15, 'wood.0'); }
}

/** Winter: snow settles on the lit, upward-facing surfaces (treads, rail tops, deck boards) in soft drifts. */
function snowOn(draw: (c: PixelCanvas, p: Pos) => void, tops: string[]): (c: PixelCanvas, p: Pos) => void {
  const top = new Set(tops.map((t) => pal(t)));
  return (c, p) => {
    draw(c, p);
    const src = c.clone();
    for (let y = 0; y < c.h; y++)
      for (let x = 0; x < c.w; x++) {
        if (!top.has(src.get(x, y))) continue;
        const drift = hash3(x >> 2, y >> 1, 77 + p.v) < 0.5;
        const edge = x < 3 || x > c.w - 4;
        if (drift || edge) c.set(x, y, hash3(x, y, 78) < 0.6 ? 'snow.2' : 'snow.3');
      }
  };
}

const SEASONAL = { seasonal: true };
export default [
  crossing('terrain.stairs_stone', 4, stairs, SEASONAL),
  crossing('terrain.stairs_stone@winter', 4, snowOn(stairs, ['stone.3', 'stone.4']), SEASONAL),
  crossing('terrain.bridge_wood', 4, bridgeEW, SEASONAL),
  crossing('terrain.bridge_wood@winter', 4, snowOn(bridgeEW, ['wood.4', 'stone.4']), SEASONAL),
  crossing('terrain.bridge_wood.ns', 4, bridgeNS, SEASONAL),
  crossing('terrain.bridge_wood.ns@winter', 4, snowOn(bridgeNS, ['wood.4', 'wood.5', 'stone.4']), SEASONAL),
];
