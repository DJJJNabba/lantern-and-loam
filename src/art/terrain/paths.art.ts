/**
 * Laid paths: flagstone, cobble, plank walk (dual-grid, frame = variant*16 + corner mask).
 * Marked seasonal so the renderer picks `@autumn` (leaf litter) and `@winter` (snow-dusted) variants; the season rows
 * only touch the moss in the joints. Each path sheds a few pebbles/chips just beyond its edge.
 */
import { PixelCanvas, hash3, pal, planks, rng, type Ink } from '@/art/kit';
import { T, dryStone, richTileset, stampAt, type DecoCtx } from './shared';

type Season = 'base' | 'autumn' | 'winter';

const place = (c: PixelCanvas, R: ReturnType<typeof rng>, rows: readonly string[], legend: Record<string, Ink>, m = 3): boolean => {
  for (let t = 0; t < 12; t++) if (stampAt(c, R.int(m, T - m - rows[0].length), R.int(m, T - m - rows.length), rows, legend, m)) return true;
  return false;
};

// ---------------------------------------------------------------------------------------------- seasonal dressing

const LEAF_INK: Record<string, Ink> = { o: 'autumn.4', y: 'autumn.5', r: 'autumn.2', b: 'autumn.3' };
const LEAF_LITTER = [['.o.', 'oyr', '.r.'], ['yo', '.r'], ['b.', 'oy', '.r'], ['.yo', 'or.']];

/** Snow: settles in the joints (gap ink) and on the lit top-left of stones; a soft pile in a few spots. */
function snowDust(c: PixelCanvas, gaps: string[], v: number, salt: number): void {
  const gapIdx = new Set(gaps.map((g) => pal(g)));
  const src = c.clone();
  const isGap = (x: number, y: number): boolean => gapIdx.has(src.get(x, y));
  for (let y = 0; y < T; y++)
    for (let x = 0; x < T; x++) {
      if (!src.get(x, y)) continue;
      const h = hash3(x, y, 300 + v * 7 + salt);
      // snow only lodges in some joints and on a few stone shoulders: a dusting, not a speckle
      const drift = hash3(x >> 2, y >> 2, 400 + salt) < (salt === 2 ? 0.22 : 0.45);
      if (isGap(x, y)) { if (drift && h < 0.7) c.set(x, y, h < 0.35 ? 'snow.2' : 'snow.1'); }
      else if (drift && isGap(x, y - 1) && h < 0.25) c.set(x, y, 'snow.3');
    }
}

function winterPiles(c: PixelCanvas, R: ReturnType<typeof rng>): void {
  place(c, R, ['.lll.', 'lmmms', '.sss.'], { l: 'snow.3', m: 'snow.2', s: 'snow.1' });
}

function seasonal(c: PixelCanvas, v: number, season: Season, gaps: string[], salt: number): void {
  const R = rng(`path-season-${salt}-${v}`);
  if (season === 'autumn') {
    const n = [1, 2, 0, 1, 2, 1][v % 6];
    for (let i = 0; i < n; i++) place(c, R, R.pick(LEAF_LITTER), LEAF_INK, 2);
  } else if (season === 'winter') {
    snowDust(c, gaps, v, salt);
    if (v % 2 === 0) winterPiles(c, R);
  }
}

/** Pebbles / chips just outside the path edge (never across the tile border). */
function shed(c: PixelCanvas, { I, h }: DecoCtx, a: Ink, b: Ink, k: Ink, chance: number): void {
  for (let y = 0; y < T - 1; y++)
    for (let x = 0; x < T - 1; x++) {
      if (I(x, y) || I(x + 1, y) || I(x, y + 1)) continue;
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 3 && !near; dx++) if (I(x + dx, y + dy)) near = true;
      if (near && h(x, y, 5) < chance) { c.set(x, y, a); c.set(x + 1, y, b); c.set(x, y + 1, k); c.set(x + 1, y + 1, k); }
    }
}

// ---------------------------------------------------------------------------------------------- flagstone

function flagFill(c: PixelCanvas, v: number, season: Season): void {
  dryStone(c, {
    w: T, h: T, px: T, py: T, size: 10, aspect: 0.7, seed: 101, gap: 'stone.1', gapW: 0.95,
    steps: ['stone.3', 'stone.3', 'stone.4', 'stone.5'],
    tint: (x, y, i) => {
      // per-variant: a mossy joint corner, a worn pale slab, a hairline crack, kept off the border
      if (x < 2 || y < 2 || x > 13 || y > 13) return undefined;
      const k = hash3(i.id, v, 9);
      if (v % 3 === 1 && k < 0.35 && i.dy > 0.25 && i.edge) return 'moss.3';
      if (v % 3 === 2 && k < 0.3 && i.step >= 1) return i.step >= 2 ? 'stone.4' : 'stone.3';
      return undefined;
    },
  });
  // moss in some joints
  const R = rng(`flag-${v}`);
  for (let y = 2; y < T - 2; y++) for (let x = 2; x < T - 2; x++) if (c.get(x, y) === pal('stone.1') && hash3(x, y, 17 + v) < 0.3) c.set(x, y, 'moss.2');
  if (v % 4 === 3) place(c, R, ['k..', '.kk', '...'], { k: 'stone.2' });
  seasonal(c, v, season, ['stone.1', 'moss.2'], 1);
}

// ---------------------------------------------------------------------------------------------- cobble

function cobbleFill(c: PixelCanvas, v: number, season: Season): void {
  dryStone(c, {
    w: T, h: T, px: T, py: T, size: 5.4, aspect: 0.8, seed: 203, gap: 'stone.1', gapW: 1.0,
    steps: ['stone.2', 'stone.3', 'stone.3', 'stone.4'],
    tint: (x, y, i) => {
      const k = hash3(i.id, 1, 207);
      if (k < 0.1) return ['slate.2', 'slate.3', 'slate.3', 'slate.4'][i.step];
      if (k > 0.9 && v % 2 === 1 && x > 1 && y > 1 && x < 14 && y < 14) return ['stone.2', 'stone.3', 'stone.3', 'stone.4'][i.step];
      return undefined;
    },
  });
  for (let y = 2; y < T - 2; y++) for (let x = 2; x < T - 2; x++) if (c.get(x, y) === pal('stone.1') && hash3(x, y, 29 + v) < 0.18) c.set(x, y, 'moss.2');
  seasonal(c, v, season, ['stone.1', 'moss.2'], 2);
}

// ---------------------------------------------------------------------------------------------- plank walk

function plankFill(c: PixelCanvas, v: number, season: Season): void {
  planks(c, { board: 4, dir: 'h', seed: 5, joints: 0.25, steps: [2, 3, 4] });
  const R = rng(`plank-${v}`);
  // nail pairs at board ends; a knot; a darker weathered board
  for (let b = 0; b < 4; b++) {
    if (hash3(b, v, 3) < 0.35) { const x = 2 + Math.floor(hash3(b, v, 4) * 11); c.set(x, b * 4 + 1, 'iron.1'); c.set(x, b * 4 + 2, 'wood.1'); }
  }
  if (v % 3 === 1) place(c, R, ['.k.', 'kKk'], { k: 'wood.1', K: 'wood.0' }, 2);
  if (v % 4 === 2) for (let x = 3; x < 13; x++) if (c.get(x, 9) !== pal('wood.1')) c.set(x, 9, hash3(x, 9, v) < 0.5 ? 'wood.2' : 'wood.3');
  seasonal(c, v, season, ['wood.1'], 3);
}

// ---------------------------------------------------------------------------------------------- sets

function sets(season: Season) {
  const sfx = season === 'base' ? '' : `@${season}`;
  const meta = { seasonal: true };
  return [
    richTileset({
      id: `terrain.path_stone${sfx}`, variants: 6, meta, fill: (c, v) => flagFill(c, v, season),
      edge: { amp: 0.36, scale: 6, seed: 61, top: ['stone.4'], bottom: ['stone.1'], side: [], lip: ['earth.1'] },
      deco: (c, ctx) => shed(c, ctx, 'stone.4', 'stone.3', 'stone.1', 0.05),
    }),
    richTileset({
      id: `terrain.path_cobble${sfx}`, variants: 6, meta, fill: (c, v) => cobbleFill(c, v, season),
      edge: { amp: 0.4, scale: 5, seed: 67, bottom: ['stone.0'], lip: ['earth.1'] },
      deco: (c, ctx) => shed(c, ctx, 'stone.3', 'stone.2', 'earth.1', 0.06),
    }),
    richTileset({
      id: `terrain.path_plank${sfx}`, variants: 6, meta, fill: (c, v) => plankFill(c, v, season),
      // boardwalk: nearly straight edges, a lit board end on top and a 2 px timber side + shadow below
      edge: { amp: 0.1, scale: 8, seed: 71, top: ['wood.4'], bottom: ['wood.1'], side: ['wood.2'], lip: ['wood.0', 'earth.1'] },
    }),
  ];
}

export default [...sets('base'), ...sets('autumn'), ...sets('winter')];
