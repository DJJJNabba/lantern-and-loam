/**
 * Outdoor ground: meadow grass, lush grass, dirt (dual-grid, frame = variant*16 + corner mask).
 * Grass sets are seasonal (the season rows recolour `grass`); `@autumn` swaps flowers for leaf litter and `@winter`
 * drops flowers for dry stalks poking through the snow.
 */
import { PixelCanvas, rng, soil, type Ink } from '@/art/kit';
import { T, richTileset, stampAt, type DecoCtx } from './shared';

type Season = 'base' | 'spring' | 'autumn' | 'winter';

// ---------------------------------------------------------------------------------------------- grass stamps
// legend: a grass.1 (root shade) b grass.2 c grass.3 (base) d grass.4 (blade) e grass.5 (sunlit tip)
const G: Record<string, Ink> = { a: 'grass.1', b: 'grass.2', c: 'grass.3', d: 'grass.4', e: 'grass.5' };

const TUFTS: string[][] = [
  ['.d..d', '.db.d', 'db.b.', '.bb..'],
  ['d.d.', '.dd.', 'bdb.', '.b..'],
  ['..d..', 'd.d.d', '.ddb.', '.bb..'],
  ['.d.', 'dbd', '.b.'],
  ['d..d.', '.dd.d', '.bdb.', '..b..'],
];
/** Long blades: a taller tuft with a sunlit tip. */
const BLADES: string[][] = [
  ['..e..', '.d.d.', '.d.dd', 'd.db.', '.db..', '.bb..'],
  ['e...', 'd.e.', 'd.d.', '.dd.', '.bdb', '..b.'],
  ['...e', '.e.d', '.d.d', 'd.dd', '.db.', '.b..'],
];
/** Clover: two or three trefoils with a dark underside. */
const CLOVER: string[][] = [
  ['.e..e.', 'ddd.dd', '.bd.db', '..b.b.'],
  ['..e...', '.ddde.', '..bddd', '..b.b.'],
  ['.e.', 'ddd', '.b.'],
];
/** Light drift: a soft clump of fresh short blades (reads as a sunlit patch, never as a grid blotch). */
const SUN_PATCH = ['..d.d...', '.d.dd.d.', 'd.dcd.dd', '.ddcdd.d', 'd.dd.dd.', '.b.db.b.', '..b..b..'];
const SHADE_PATCH = ['..b.b..', '.bb.bb.', 'b.bbb.b', '.bbabb.', 'b.b.bb.', '..a..a.'];

const FLOWER_COLS: Array<[Ink, Ink, Ink]> = [
  // petal, petal shade, centre
  ['blossom.4', 'blossom.3', 'straw.3'],
  ['straw.3', 'straw.2', 'straw.4'],
  ['mist.4', 'mist.2', 'straw.3'],
  ['plum.4', 'plum.3', 'straw.4'],
  ['sky.2', 'sky.1', 'mist.4'],
];
const FLOWER = ['.p.', 'pcq', '.s.'];
const FLOWER_SMALL = ['pq', 's.'];

const LEAVES: string[][] = [['.o.', 'oyr', '.r.'], ['oy', 'r.'], ['yo.', '.rr']];
const LEAF_INK: Record<string, Ink> = { o: 'autumn.4', y: 'autumn.5', r: 'autumn.2' };
const STALKS: string[][] = [['w..', 'w.w', '.ww', '.k.'], ['.w', 'ww', 'k.'], ['w.w', '.w.', '.k.']];
const STALK_INK: Record<string, Ink> = { w: 'straw.1', k: 'wood.1' };

/** Place `rows` at a random spot keeping `m` px from the tile border; tries a few spots. */
function place(c: PixelCanvas, R: ReturnType<typeof rng>, rows: readonly string[], legend: Record<string, Ink>, m = 2): boolean {
  for (let t = 0; t < 12; t++) {
    const x = R.int(m, T - m - rows[0].length), y = R.int(m, T - m - rows.length);
    if (stampAt(c, x, y, rows, legend, m)) return true;
  }
  return false;
}

/** Recipes per variant: what each meadow tile carries. Most tiles stay calm so props read on top. */
const MEADOW: string[][] = [
  ['tuft', 'tuft'],
  ['tuft', 'clover'],
  ['flower', 'tuft', 'flower'],
  ['sun', 'tuft'],
  ['blades', 'tuft'],
  ['shade', 'tuft'],
  ['tuft'],
  ['clover', 'flower', 'tuft'],
];

function meadowFill(c: PixelCanvas, v: number, season: Season): void {
  c.rect(0, 0, T, T, 'grass.3');
  const R = rng(`meadow-${v}`);
  for (const what of MEADOW[v % MEADOW.length]) {
    if (what === 'tuft') place(c, R, R.pick(TUFTS), G);
    else if (what === 'blades') place(c, R, R.pick(BLADES), G);
    else if (what === 'sun') place(c, R, SUN_PATCH, G, 3);
    else if (what === 'shade') place(c, R, SHADE_PATCH, G, 3);
    else if (what === 'clover') { if (season !== 'winter') place(c, R, R.pick(CLOVER), G); else place(c, R, R.pick(TUFTS), G); }
    else if (what === 'flower') {
      if (season === 'winter') place(c, R, R.pick(STALKS), STALK_INK, 3);
      else if (season === 'autumn') place(c, R, R.pick(LEAVES), LEAF_INK, 3);
      else {
        const [p, q, cc] = FLOWER_COLS[R.int(0, season === 'spring' ? 3 : 4)];
        place(c, R, R.chance(0.5) ? FLOWER : FLOWER_SMALL, { p, q, c: cc, s: 'grass.2' }, 3);
      }
    }
  }
  if (season === 'spring' && v % 3 === 0) {
    const [p, q, cc] = FLOWER_COLS[R.int(0, 2)];
    place(c, R, FLOWER_SMALL, { p, q, c: cc, s: 'grass.2' }, 3);
  }
}

/** Grass edge: blade tips poke up over north edges, a few blades hang over the turf lip on south edges. */
function grassDeco(c: PixelCanvas, { I, h }: DecoCtx, tall: boolean): void {
  for (let y = 0; y < T; y++)
    for (let x = 0; x < T; x++) {
      if (I(x, y)) continue;
      // tips above a north edge (2 px blades; 3 px on lush grass)
      if (I(x, y + 1) && y >= 2 && h(x, y) < (tall ? 0.42 : 0.26)) {
        const len = tall && h(x, y, 1) < 0.5 ? 3 : 2;
        if (y - len + 1 < 0) continue;
        c.set(x, y, 'grass.3');
        c.set(x, y - 1, len === 2 ? 'grass.4' : 'grass.3');
        if (len === 3) c.set(x, y - 2, 'grass.4');
        continue;
      }
      // sideways tufts on east/west edges
      if (!I(x, y - 1) && (I(x - 1, y) || I(x + 1, y)) && I(x, y + 1) === false && h(x, y, 2) < 0.18 && x > 0 && x < T - 1 && y > 0) {
        c.set(x, y, 'grass.3'); c.set(x, y - 1, 'grass.4');
      }
      // blade hanging over the south turf lip
      if (I(x, y - 1) && h(x, y, 3) < (tall ? 0.4 : 0.22)) {
        c.set(x, y, 'grass.2');
        if (tall && y + 1 < T && h(x, y, 4) < 0.5) c.set(x, y + 1, 'grass.1');
      }
    }
}

const GRASS_EDGE = { amp: 0.44, scale: 6, seed: 5, top: ['grass.4'], bottom: ['grass.2'], lip: ['grass.1', 'earth.1'] };

function meadow(id: string, season: Season) {
  return richTileset({
    id, variants: MEADOW.length, meta: { seasonal: true },
    fill: (c, v) => meadowFill(c, v, season),
    edge: GRASS_EDGE,
    deco: (c, ctx) => grassDeco(c, ctx, false),
  });
}

// ---------------------------------------------------------------------------------------------- lush grass

/**
 * Lush grass: deeper base with dense, tall blades. The dense blade field is one wrapped texture shared by every
 * variant (so neighbouring variants never cut a blade), plus variant accents away from the border.
 */
function lushField(c: PixelCanvas, v: number): void {
  c.rect(0, 0, T, T, 'grass.2');
  const R = rng(`lush-field-${v}`);
  // deeper, denser tufts than the meadow (one step darker throughout), 3-4 per tile, kept inside the tile
  const deep: Record<string, Ink> = { a: 'grass.1', b: 'grass.1', c: 'grass.2', d: 'grass.3', e: 'grass.4' };
  const n = [4, 3, 4, 3][v % 4];
  for (let i = 0; i < n; i++) place(c, R, R.pick(TUFTS), deep, 1);
}

function lushFill(c: PixelCanvas, v: number, season: Season): void {
  lushField(c, v);
  const R = rng(`lush-${v}`);
  const acc = [['blades'], [], ['blades', 'tuft'], [], ['flower', 'blades'], ['tuft'], [], ['blades']][v % 8];
  for (const what of acc) {
    if (what === 'blades') place(c, R, R.pick(BLADES), G);
    else if (what === 'tuft') place(c, R, R.pick(TUFTS), { ...G, b: 'grass.1', c: 'grass.2', d: 'grass.4' });
    else if (what === 'flower') {
      if (season === 'winter') place(c, R, R.pick(STALKS), STALK_INK, 3);
      else if (season === 'autumn') place(c, R, ['.y.', 'yoy', '.r.'], LEAF_INK, 3);
      else {
        const [p, q, cc] = FLOWER_COLS[R.int(0, 4)];
        place(c, R, FLOWER, { p, q, c: cc, s: 'grass.1' }, 3);
      }
    }
  }
}

function lush(id: string, season: Season) {
  return richTileset({
    id, variants: 8, meta: { seasonal: true },
    fill: (c, v) => lushFill(c, v, season),
    edge: { amp: 0.52, scale: 4, seed: 23, top: ['grass.3'], bottom: ['grass.1'], lip: ['grass.1', 'earth.1'] },
    deco: (c, ctx) => grassDeco(c, ctx, true),
  });
}

// ---------------------------------------------------------------------------------------------- dirt

const DIRT_EXTRA: string[][][] = [
  [],
  [['.ss', 'sSk', '.kk']],               // stone
  [['ww...', '.Ww..', '..ww.', '...k.']], // twig/root
  [['dd.', '.dd', '..d']],               // dry crack
  [['.ss.', 'sSSk', '.kk.']],            // flat stone
  [],
];
const DIRT_INK: Record<string, Ink> = { s: 'stone.3', S: 'stone.4', k: 'earth.1', w: 'wood.2', W: 'wood.3', d: 'earth.2' };

function dirtFill(c: PixelCanvas, v: number, season: 'base' | 'autumn' | 'winter'): void {
  soil(c, { seed: 21 + v * 5, pebbles: v === 3 ? 0.9 : 0.2, tufts: 3, margin: 3 });
  const R = rng(`dirt-${v}`);
  for (const s of DIRT_EXTRA[v % DIRT_EXTRA.length]) place(c, R, s, DIRT_INK, 3);
  if (season === 'autumn' && v % 2 === 0) place(c, R, R.pick(LEAVES), LEAF_INK, 3);
  if (season === 'winter') {
    // frozen ruts and a few soft snow patches; snow lies thicker in some tiles than others
    const patches = [['..ss.', '.ssSs', 'ssSs.', '.ss..'], ['.sss', 'sSs.', '.s..'], ['ss', 'Ss']];
    const n = [3, 2, 3, 1, 3, 2][v % 6]; // winter dirt should read as snow-dusted ground, not bare summer soil
    for (let i = 0; i < n; i++) place(c, R, R.pick(patches), { s: 'snow.1', S: 'snow.2' }, 2);
    place(c, R, ['ff.', '.ff'], { f: 'mist.1' }, 2);
    place(c, R, ['f.f', '.f.'], { f: 'mist.2' }, 2); // hoar frost
  }
}

const dirtSet = (season: 'base' | 'autumn' | 'winter') => richTileset({
  id: season === 'base' ? 'terrain.dirt' : `terrain.dirt@${season}`, variants: 6, meta: { seasonal: true },
  fill: (c, v) => dirtFill(c, v, season),
  edge: { amp: 0.4, scale: 6, seed: 9, bottom: ['earth.2'], lip: ['earth.1'] },
});

export default [
  meadow('terrain.grass', 'base'),
  meadow('terrain.grass@spring', 'spring'),
  meadow('terrain.grass@autumn', 'autumn'),
  meadow('terrain.grass@winter', 'winter'),
  lush('terrain.grass_lush', 'base'),
  lush('terrain.grass_lush@autumn', 'autumn'),
  lush('terrain.grass_lush@winter', 'winter'),
  dirtSet('base'),
  dirtSet('autumn'),
  dirtSet('winter'),
];
