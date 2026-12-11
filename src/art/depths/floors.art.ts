/**
 * Hollow Stair floors (dual-grid, frame = variant*16 + mask, TL1 TR2 BL4 BR8) and the cave pool water set.
 * Every floor blends with every other floor and with `void` (the dark beyond a ledge): a lit north lip, a dark south
 * rim and a 3 px ledge face (`lip`) under south edges, so a floor reads as a shelf above the black.
 * Fills are calm: one base tone + small deliberate clusters kept >= 2 px off the border (seamless in any order).
 */
import { PixelCanvas, hash3, worley, type Ink } from '@/art/kit';
import { T, caveTileset, clusters, stamp, type DecoCtx } from './lib';

const wrap16 = (x: number): number => ((x % 16) + 16) % 16;

// ---------------------------------------------------------------------------------------------- root cellars

/** Packed earth: warm brown, clods, pebbles, root threads, old straw from the pantry jars. */
function cellarFill(c: PixelCanvas, v: number): void {
  c.rect(0, 0, T, T, 'earth.2');
  // faint compacted streaks (periodic, very low contrast, never blotches)
  const L = { a: 'earth.4', b: 'earth.3', d: 'earth.1', s: 'stone.3', t: 'stone.2', r: 'wood.1', R: 'wood.2', w: 'straw.1', W: 'straw.2', o: 'clay.1' } as Record<string, Ink>;
  const pebble = ['.st', 'std', '.dd'], clod = ['ab', 'bd'], root = ['r...', '.rr.', '...R'], root2 = ['..R.', 'rr..', '...r'];
  const straw = ['W..', '.ww'], crack = ['d..', '.dd', '...'];
  const sets: Array<Array<readonly [readonly string[], Record<string, Ink>, number]>> = [
    [[pebble, L, 1]],
    [[root, L, 1], [clod, L, 1]],
    [[clod, L, 2], [pebble, L, 1]],
    [[crack, L, 1], [root2, L, 1]],
    [[straw, L, 2]],
    [[['oo', 'od'], L, 1], [clod, L, 1]],
  ];
  clusters(c, 100 + v * 17, sets[v % sets.length]);
}

// ---------------------------------------------------------------------------------------------- drip galleries

/** Wet pale limestone: cool slate base, wet sheen streaks, rimstone ridges, moss tufts, rare glow-moss flecks. */
function dripFill(c: PixelCanvas, v: number): void {
  c.rect(0, 0, T, T, 'slate.3');
  const L = { s: 'slate.4', S: 'mist.1', d: 'slate.2', m: 'moss.2', M: 'moss.3', g: 'spirit.1', G: 'spirit.2', r: 'mist.0', k: 'slate.1' } as Record<string, Ink>;
  const sheen = ['ss.', '.sS'], tuft = ['.M', 'mm'], glow = ['.G', 'mg'], pock = ['.d.', 'd.d'], rim = ['rrr.', 'kkkr', '....'], pool = ['.ss.', 'sSSs', '.ss.'];
  const sets: Array<Array<readonly [readonly string[], Record<string, Ink>, number]>> = [
    [[sheen, L, 1]],
    [[rim, L, 1], [pock, L, 1]],
    [[tuft, L, 2]],
    [[pool, L, 1]],
    [[glow, L, 1], [tuft, L, 1]],
    [[sheen, L, 1], [pock, L, 1]],
  ];
  clusters(c, 200 + v * 19, sets[v % sets.length]);
}

// ---------------------------------------------------------------------------------------------- lantern vaults

/**
 * Large square floor flags (one 16 px flag per tile; some variants split into halves or quarters), so the floor never
 * echoes the 8 px block courses of the vault WALLS. Calm and mid-dark on purpose: a flat body, a 1 px lit top/left
 * arris and a thin soft joint (stone.1, not black) — the wall faces keep the high-contrast blocks and black mortar,
 * so in a small light radius walls read as walls and the floor as floor. Joints sit on the tile border (+ internal
 * splits), so every variant tiles with every other.
 * Accents: a worn path polish, a hairline crack, a carved nine-dot, an inward spiral mason's mark.
 */
function vaultFill(c: PixelCanvas, v: number): void {
  // split layout per variant: [vertical split x?, horizontal split y?]
  const split = ([[0, 0], [8, 0], [0, 8], [0, 0], [8, 8], [0, 0]] as const)[v % 6];
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const fx = split[0] && x >= split[0] ? 1 : 0, fy = split[1] && y >= split[1] ? 1 : 0;
    const x0 = fx ? split[0] : 0, y0 = fy ? split[1] : 0;
    const x1 = fx || !split[0] ? 15 : split[0] - 1, y1 = fy || !split[1] ? 15 : split[1] - 1;
    const tone = hash3(fx + 2 * fy, v, 41);
    const body: Ink = tone < 0.72 ? 'stone.2' : 'stone.3';
    let col: Ink = body;
    if (x === x1 || y === y1) col = 'stone.1';                          // joint (soft, never black)
    else if (y === y0 || x === x0) col = body === 'stone.3' ? 'stone.4' : 'stone.3'; // lit arris
    c.set(x, y, col);
  }
  // grit: a couple of 2 px specks per flag, kept off the joints
  for (let k = 0; k < 3; k++) {
    const x = 3 + Math.floor(hash3(k, v, 43) * 9), y = 3 + Math.floor(hash3(k, v, 44) * 9);
    if (split[0] && Math.abs(x - split[0]) < 2) continue;
    if (split[1] && Math.abs(y - split[1]) < 2) continue;
    c.set(x, y, 'stone.1'); c.set(x + 1, y, 'stone.1');
  }
  const R = { p: 'stone.3', P: 'stone.4', d: 'stone.1', o: 'stone.0', n: 'stone.1' } as Record<string, Ink>;
  if (v === 1) stamp(c, 3, 3, ['pPPp'], R); // polish where feet passed
  if (v === 2) stamp(c, 10, 10, ['d..', '.d.', '.dd'], R); // hairline crack
  if (v === 3) stamp(c, 4, 1, ['n.n.n', '.....', 'n.n.n', '.....', 'n.n.n'], R); // nine-dot, worn faint
  if (v === 4) stamp(c, 9, 9, ['.dd.', 'd..d', 'd.d.', '.d..'], R); // inward spiral (mason's mark)
}

// ---------------------------------------------------------------------------------------------- mistglass seams

/** Pale lilac rock dusted with milky crystal grit; small crystal chips with faint (moonsteel) glints. */
function seamFill(c: PixelCanvas, v: number): void {
  c.rect(0, 0, T, T, 'stone.3');
  const L = { a: 'mist.3', b: 'mist.1', p: 'plum.4', P: 'plum.3', g: 'moonsteel.2', G: 'moonsteel.3', w: 'snow.2' } as Record<string, Ink>;
  const chip = ['.a', 'ab'], chipG = ['.G.', 'agb', '.P.'], lilac = ['pp', 'Pp'], vein = ['w...', '.aa.', '...b'], grit = ['a.a', '.b.'];
  const sets: Array<Array<readonly [readonly string[], Record<string, Ink>, number]>> = [
    [[chip, L, 2]],
    [[chipG, L, 1]],
    [[lilac, L, 1], [grit, L, 1]],
    [[vein, L, 1]],
    [[grit, L, 2]],
    [[chip, L, 1], [lilac, L, 1]],
  ];
  clusters(c, 300 + v * 23, sets[v % sets.length]);
}

// ---------------------------------------------------------------------------------------------- ember roots

/**
 * Dark columnar basalt seen from above: polygonal column tops (lit top-left bevel, dark joints), ash grit, and in a
 * minority of variants a thin warm crack glowing with the emissive `ember` ramp.
 */
function emberFill(c: PixelCanvas, v: number): void {
  // columnar basalt seen from above: polygonal column tops (periodic Worley cells), dark joints, lit top-left bevel
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const w = worley(x, y, { seed: 53, scale: 8, period: 16, jitter: 0.7 });
    const tone = hash3(w.id, v, 51);
    let s: Ink = tone < 0.55 ? 'stone.1' : tone < 0.92 ? 'stone.2' : 'stone.0';
    const e = w.f2 - w.f1;
    if (e < 1.1) s = 'ink.1';
    else if (e < 2.2) s = (x - w.cx) + (y - w.cy) < 0 ? (tone < 0.55 ? 'stone.2' : 'stone.3') : 'stone.0';
    c.set(x, y, s);
  }
  const L = { a: 'stone.3', A: 'mist.0', e: 'ember.0', E: 'ember.1', k: 'ink.1' } as Record<string, Ink>;
  if (v === 1) stamp(c, 3, 4, ['ke...', '.Eek.', '...ek'], L);
  if (v === 2) clusters(c, 444, [[['a.A'], L, 1]]);
  if (v === 4) clusters(c, 445, [[['.a', 'aA'], L, 1]]);
}

// ---------------------------------------------------------------------------------------------- sleeping deep

/** Moonmilk: soft milk-white floor with gentle flow ripples and, rarely, a faint spirit shimmer. */
function deepFill(c: PixelCanvas, v: number): void {
  // one step darker than before (mist.2, not mist.3) so the milk floor no longer bleaches to flat white under the
  // carried light; form comes from little rimstone pools (gours): a lit lip, a paler milk surface, a shaded front rim
  c.rect(0, 0, T, T, 'mist.2');
  const L = { r: 'mist.1', R: 'mist.0', s: 'spirit.3', S: 'spirit.2', w: 'mist.3', W: 'mist.4', i: 'indigo.4', l: 'mist.4', p: 'mist.3', d: 'mist.0', D: 'slate.4' } as Record<string, Ink>;
  const ripple = ['.rrr.', 'r...R'], ripple2 = ['rr..', '..rR'], shimmer = ['.s', 'S.'], dimple = ['.R.', 'R.r', '.r.'], blot = ['Ww', 'w.'];
  const gour = ['.llll.', 'lppppd', '.dDDd.'], gourS = ['.lll', 'lppd', '.dD.'], terrace = ['llll..', 'pppplll', 'dDDDppd', '...dDD.'];
  const sets: Array<Array<readonly [readonly string[], Record<string, Ink>, number]>> = [
    [[gour, L, 1], [ripple, L, 1]],
    [[ripple2, L, 1], [gourS, L, 1]],
    [[dimple, L, 1], [blot, L, 1]],
    [[terrace, L, 1], [shimmer, L, 1]],
    [[blot, L, 1], [gourS, L, 1]],
    [[ripple, L, 1], [dimple, L, 1]],
  ];
  clusters(c, 600 + v * 29, sets[v % sets.length]);
}

// ---------------------------------------------------------------------------------------------- edge deco

/** Crumbs and pebbles spilling past the south ledge (in the lip band), seam-safe because they come from the field. */
const crumbs = (a: Ink, b: Ink) => (c: PixelCanvas, { I, h }: DecoCtx): void => {
  for (let y = 1; y < T - 1; y++) for (let x = 1; x < T - 2; x++) {
    if (I(x, y) || I(x + 1, y) || !I(x, y - 1) || !I(x + 1, y - 1)) continue;
    if (h(x, y, 3) < 0.07) { c.set(x, y, a); c.set(x + 1, y, b); }
  }
};

// ---------------------------------------------------------------------------------------------- cave water

/** Still black-green pool: near-black body, sparse dim flecks the shader animates, rare glow-moss light from below. */
function poolFill(c: PixelCanvas, v: number): void {
  c.rect(0, 0, T, T, 'moss.0');
  const L = { a: 'cedar.1', b: 'cedar.2', g: 'spirit.0', d: 'deep.0' } as Record<string, Ink>;
  const sets: Array<Array<readonly [readonly string[], Record<string, Ink>, number]>> = [
    [[['ab'], L, 1]],
    [[['a..', '.ab'], L, 1]],
    [[['.g', 'a.'], L, 1]],
    [[['dd.', '.dd'], L, 1], [['ab'], L, 1]],
  ];
  clusters(c, 700 + v * 31, sets[v % 4], 3);
}

export default [
  caveTileset({
    id: 'terrain.cave_floor', variants: 6, fill: cellarFill,
    edge: { amp: 0.4, scale: 5, seed: 101, top: ['earth.3'], bottom: ['earth.1'], lip: ['earth.1', 'earth.0', 'ink.1'] },
    deco: crumbs('earth.2', 'earth.1'),
  }),
  caveTileset({
    id: 'terrain.cave_floor_moss', variants: 6, fill: dripFill,
    edge: { amp: 0.36, scale: 6, seed: 103, top: ['slate.4', 'mist.0'], bottom: ['slate.2'], lip: ['slate.1', 'slate.0', 'ink.1'] },
    deco: crumbs('slate.3', 'slate.1'),
  }),
  caveTileset({
    id: 'terrain.vault_floor', variants: 6, fill: vaultFill,
    edge: { amp: 0.22, scale: 8, seed: 107, top: ['stone.4'], bottom: ['stone.1'], side: [], lip: ['stone.1', 'stone.0', 'ink.1'] },
    deco: crumbs('stone.2', 'stone.0'),
  }),
  caveTileset({
    id: 'terrain.cave_floor_crystal', variants: 6, fill: seamFill,
    edge: { amp: 0.4, scale: 5, seed: 109, top: ['mist.2', 'stone.4'], bottom: ['plum.2'], lip: ['plum.2', 'plum.1', 'ink.1'] },
    deco: crumbs('mist.1', 'plum.2'),
  }),
  caveTileset({
    id: 'terrain.cave_floor_ember', variants: 6, fill: emberFill,
    edge: { amp: 0.3, scale: 6, seed: 113, top: ['stone.3'], bottom: ['stone.0'], lip: ['ink.1', 'ink.0', 'ink.0'] },
    deco: crumbs('stone.1', 'ink.1'),
  }),
  caveTileset({
    id: 'terrain.cave_floor_moonmilk', variants: 6, fill: deepFill,
    edge: { amp: 0.42, scale: 5, seed: 127, top: ['snow.3', 'mist.4'], bottom: ['mist.1'], lip: ['indigo.3', 'indigo.2', 'indigo.1'] },
    deco: crumbs('mist.2', 'indigo.2'),
  }),
  caveTileset({
    id: 'terrain.cave_water', variants: 4, fill: poolFill, meta: { water: true },
    // shore: wet dark stone rim on the north bank, a faint pale tide line on the other shores
    edge: { amp: 0.32, scale: 6, seed: 131, top: ['stone.1', 'ink.1', 'deep.0'], bottom: ['cedar.2', 'moss.1'], side: ['cedar.2', 'moss.1'] },
  }),
];
