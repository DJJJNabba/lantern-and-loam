/**
 * Forage icons (src/content/items/wild_forage.ts): shoots, herbs tied in sprigs, wild flowers, berries, mushrooms
 * with distinct caps, lichen, winter roots and hot-spring specialities. Spirit-touched finds carry one soft
 * emissive accent (dewcap's bead, mistmote's speck, glimmerfern's tips, veilbloom's heart).
 */
import type { SpriteSource } from '@/core/art';
import { leafShape } from '@/art/kit';
import { type Ink, Mask, type PixelCanvas, blob, contactLine, dots, dotsOn, hash, oval, path, pix, poly, stroke, sym, wicon } from './lib';

// ------------------------------------------------------------------ shared plant parts

interface ShroomOpts {
  /** Cap centre x, cap bottom y, half width, height. */
  cx: number; cy: number; rw: number; rh: number;
  cap: readonly Ink[];
  /** Underside band (gills / sponge) colour. */
  under: Ink;
  stem: readonly Ink[];
  stemW: number; stemH: number;
  /** Lean of the stem in px from base to cap. */
  lean?: number;
}

/** Mushroom: domed cap over a lit stem; returns the cap mask for decoration. */
function shroom(c: PixelCanvas, o: ShroomOpts): Mask {
  const lean = o.lean ?? 0;
  const stem = stroke([[o.cx + lean, o.cy], [o.cx, o.cy + o.stemH]], o.stemW).union(oval(o.cx, o.cy + o.stemH - 0.6, o.stemW / 2 + 0.6, 1.2));
  blob(c, stem, o.stem);
  const cap = Mask.fromFn(16, 16, (x, y) => {
    const dx = (x + 0.5 - o.cx - lean) / o.rw, dy = (y + 0.5 - o.cy) / o.rh;
    return dy <= 0.25 && dx * dx + dy * dy <= 1;
  });
  blob(c, cap, o.cap);
  // underside band
  cap.each((x, y) => { if (!cap.has(x, y + 1) && y >= o.cy - 1) c.set(x, y, o.under); });
  contactLine(c, stem, cap, -1);
  return cap;
}

/** A sprig tie: a short band of straw (or cord) across the stems. */
function tie(c: PixelCanvas, x: number, y: number, w: number, k: [Ink, Ink] = ['straw.3', 'straw.1']): void {
  c.hline(x, x + w - 1, y, k[0]); c.hline(x, x + w - 1, y + 1, k[1]);
}

/** Frilly herb clump: an oval with a ragged edge. */
function frill(c: PixelCanvas, cx: number, cy: number, r: number, ramp: readonly Ink[], seed: number): Mask {
  const m = oval(cx, cy, r, r * 0.9);
  const e = m.edge();
  e.each((x, y) => { if (hash(x, y, seed) > 0.55) m.set(x, y, false); });
  blob(c, m, ramp);
  m.shrink(1).each((x, y) => { if (hash(x, y, seed + 1) > 0.78) c.set(x, y, ramp[0]); });
  return m;
}

const LEAF = ['leaf.1', 'leaf.2', 'leaf.3', 'leaf.4', 'leaf.5'] as const;
const TEA = ['tea.1', 'tea.2', 'tea.3', 'tea.4', 'tea.5'] as const;

export default [
  // ------------------------------------------------------------------ spring
  pix('item.bamboo_shoot', `
    ........gg..
    .......gGg..
    .......gG...
    ......hgG...
    ......abc...
    .....aabcd..
    ....aahbcd..
    ....abbhcd..
    ...aabbbhcd.
    ...ahbbbbhd.
    ..aabhbbbbhd
    ..abbbhbbbcd
    .aabbbbhbccd
    ..eeeeeeeee.
  `, { a: 'wood.4', b: 'wood.3', c: 'wood.2', d: 'wood.1', h: 'earth.1', e: 'earth.2', g: 'bamboo.2', G: 'bamboo.4' }, {
    // furry sheath tips flaring out, and the lit edge of each sheath
    post: (c) => { dots(c, 'wood.4', [4, 5], [11, 9]); dots(c, 'wood.5', [4, 12], [5, 9], [6, 7]); },
  }),
  wicon('item.fiddlehead', (c) => {
    const pts: [number, number][] = [[8.5, 14.5], [9.6, 11.5], [10.6, 8.5]];
    for (let t = 0; t <= 2.15 * Math.PI; t += 0.15) {
      const r = 4.2 - t * 0.5;
      pts.push([7.2 + r * Math.cos(-t), 6.2 + r * Math.sin(-t)]);
    }
    const m = stroke(pts.slice(0, 10), 2.8).union(stroke(pts.slice(9), 2.2));
    blob(c, m, TEA);
    // inner edge of the curl in shadow so the spiral reads
    path(c, [[8, 5], [7, 5], [6, 6], [6, 7], [7, 8], [8, 8], [9, 7]], 'tea.1');
    dots(c, 'tea.5', [5, 3], [4, 4]);
    // papery brown flakes
    dots(c, 'wood.3', [10, 10], [11, 7]); dots(c, 'wood.2', [9, 12]);
  }),
  wicon('item.hollow_leek', (c) => {
    // roots
    path(c, [[3, 12], [2, 13]], 'paper.1'); path(c, [[4, 13], [4, 14]], 'paper.1'); path(c, [[2, 11], [1, 12]], 'paper.1');
    const bulb = oval(4.4, 11, 2.4, 1.9, -0.7);
    blob(c, bulb, ['paper.1', 'paper.2', 'paper.3', 'paper.4']);
    const stalk = stroke([[5, 10], [9.5, 5.5]], 2.4);
    blob(c, stalk, ['paper.2', 'paper.3', 'tea.4', 'paper.4']);
    stalk.each((x, y) => { if (x + y < 15) c.set(x, y, x - y > -1 ? 'tea.3' : 'tea.4'); });
    leafShape(c, 9, 6, 14, 1, 2.6, { ramp: 'tea', steps: [1, 2, 3, 4], vein: false });
    leafShape(c, 9, 6, 9.5, 1, 2.4, { ramp: 'tea', steps: [1, 2, 3, 4], vein: false });
    dots(c, 'paper.4', [3, 10]);
  }),
  pix('item.terrace_violet', `
    ....pp........
    ...pPpp...pp..
    ...ppyq..pPpp.
    ....qq...ppyq.
    .....s....qq..
    .pp...s...s...
    pPpp..s..s....
    ppyq...ss.....
    .qq..llsll....
    ...lLLllLLl...
    ..lLLl..lLLl..
    ...ll....ll...
  `, { p: 'plum.3', P: 'plum.4', q: 'plum.2', y: 'straw.4', s: 'leaf.2', l: 'leaf.2', L: 'leaf.3' }),
  pix('item.mist_sorrel', `
    ....a.........
    ...aab....a...
    ...abb...aab..
    ..aabbc..abbc.
    ..abbbc.aabbc.
    ..abbcc.abbbc.
    ..abscc.abbcc.
    .ab.s.cdabscd.
    .b..s..ab.s.d.
    ....s.....s...
    .....s...s....
    ......s.s.....
    .......s......
  `, { a: 'tea.4', b: 'tea.3', c: 'tea.2', d: 'tea.1', s: 'tea.2' }, {
    post: (c) => { dots(c, 'snow.3', [4, 5], [11, 6]); dots(c, 'spirit.3', [5, 8]); dots(c, 'mist.3', [12, 3]); },
  }),
  wicon('item.bank_parsley', (c) => {
    // a frilly paddy-bank posy: many small curled clumps on fine stems, tied with straw
    const heads: [number, number, number][] = [[4, 4, 2.2], [8, 2.6, 2.2], [11.6, 4.4, 2.1], [5.6, 7.6, 2], [10, 7.6, 2], [7.8, 5.6, 1.8]];
    for (const [x, y] of heads) c.line(7, 12, Math.round(x), Math.round(y), 'leaf.2');
    heads.forEach(([x, y, r], i) => frill(c, x, y, r, ['leaf.2', 'leaf.3', 'leaf.4', 'leaf.5', 'tea.5'], 50 + i));
    tie(c, 6, 11, 3);
    path(c, [[6, 13], [5, 14]], 'leaf.2'); path(c, [[8, 13], [9, 14]], 'leaf.2');
  }),
  pix('item.kettle_orchid', sym(`
    ......a
    .....aa
    .....ab
    aa...ab
    abaa.ab
    .abbabb
    ..abbpy
    ...bppp
    ..ab.pP
    .ab..pp
    ab....p
    ......s
    .....ls
    ....lls
  `, { a: 'b', b: 'c', p: 'q', P: 'p', l: 'L' }, true), { a: 'snow.3', b: 'paper.3', c: 'paper.2', p: 'blossom.3', P: 'blossom.4', q: 'blossom.2', y: 'straw.4', s: 'leaf.2', l: 'leaf.3', L: 'leaf.2' }, {
    post: (c) => dots(c, 'mist.3', [13, 2], [14, 1]),
  }),
  wicon('item.wardwort', (c) => {
    // a bundle hung upside down: tied stems at the top, grey leaves fanning down
    const grey = { ramp: 'moss', steps: [2, 3, 4, 5] as [number, number, number, number] };
    leafShape(c, 7, 4, 3, 13, 3.4, grey);
    leafShape(c, 8, 4, 12.5, 12.5, 3.4, grey);
    leafShape(c, 8, 4, 8, 14, 3.2, { ramp: 'stone', steps: [2, 3, 4, 5] });
    leafShape(c, 7, 5, 5, 11, 2.4, { ramp: 'stone', steps: [3, 4, 5, 5] });
    c.vline(7, 2, 4, 'wood.2'); c.vline(8, 2, 4, 'wood.3');
    tie(c, 6, 3, 4, ['vermilion.3', 'vermilion.1']);
    path(c, [[7, 2], [7, 1], [8, 1], [8, 2]], 'wood.2');
  }),

  // ------------------------------------------------------------------ mist-only / spirit finds
  wicon('item.dewcap', (c) => {
    shroom(c, { cx: 7.6, cy: 7.6, rw: 5.6, rh: 4.6, cap: ['slate.2', 'slate.3', 'slate.4', 'mist.1', 'mist.3'], under: 'slate.2', stem: ['mist.0', 'mist.1', 'mist.2', 'mist.3'], stemW: 2.6, stemH: 5.4 });
    // the single bead of dew on the cap, faintly glowing, and smaller beads along the rim
    dots(c, 'spirit.3', [8, 3]); dots(c, 'spirit.2', [9, 3], [8, 4]); dots(c, 'spirit.1', [9, 4]);
    dotsOn(c, 'snow.3', [4, 6], [11, 7]);
  }),
  wicon('item.mistmote_lichen', (c) => {
    // a cold grey stone crusted with silver-green rosettes
    const stone = poly([[2, 12], [3, 8.5], [6, 6.5], [11, 6.5], [14, 9], [14, 13], [3, 13.8]]);
    blob(c, stone, ['stone.1', 'stone.2', 'stone.3', 'stone.4']);
    for (const [x, y, r] of [[5, 9, 1.8], [9, 8, 2], [11.5, 10.5, 1.5], [7, 11.5, 1.4]] as const) {
      const ros = oval(x, y, r, r * 0.8);
      blob(c, ros, ['moss.3', 'moss.4', 'mist.1', 'mist.3']);
      dots(c, 'moss.2', [Math.floor(x), Math.floor(y)]);
    }
    // motes rising
    dots(c, 'spirit.3', [8, 3]); dots(c, 'spirit.2', [5, 4], [11, 2]); dots(c, 'mist.3', [10, 4]);
  }),

  // ------------------------------------------------------------------ summer
  wicon('item.hillbramble_berry', (c) => {
    leafShape(c, 1.5, 13.5, 13.5, 8, 6, { ramp: 'leaf', steps: [1, 2, 3, 4] });
    for (const [cx, cy] of [[4.6, 6.6], [10, 4.6], [8.4, 10.2]] as const) {
      const b = oval(cx, cy, 2.4, 2.7);
      blob(c, b, ['plum.0', 'plum.1', 'plum.2', 'plum.3']);
      // drupelets: a checker of little lit beads, brighter on the lit side
      b.shrink(1).each((x, y) => { if ((x + y) % 2 === 0) c.set(x, y, x + 0.5 < cx ? 'plum.4' : 'plum.2'); });
      dots(c, 'white', [Math.floor(cx - 1), Math.floor(cy - 1.5)]);
    }
    dots(c, 'leaf.1', [10, 1], [11, 1]); dots(c, 'leaf.2', [10, 2]);
  }),
  wicon('item.brookmint', (c) => {
    // a long square stem on the diagonal with well-spaced opposite pairs of bright, toothed leaves
    c.line(3, 14, 11, 3, 'tea.1');
    for (const [t, s] of [[0.32, 3.6], [0.62, 3.1], [0.86, 2.4]] as const) {
      const x = 3 + 8 * t, y = 14 - 11 * t;
      leafShape(c, x, y, x - s * 1.1, y - s * 0.55, s * 0.85, { ramp: 'tea', steps: [2, 3, 4, 5] });
      leafShape(c, x, y, x + s * 0.95, y + s * 0.2, s * 0.85, { ramp: 'tea', steps: [1, 2, 3, 4] });
    }
    leafShape(c, 11, 3, 12.5, 0.6, 1.8, { ramp: 'tea', steps: [2, 3, 4, 5], vein: false });
    dots(c, 'tea.1', [4, 13]);
  }),
  wicon('item.skybell_lily', (c) => {
    // arching stem, one leaf, a nodding blue bell with a flared rim and a gold clapper of stamens
    path(c, [[4, 14], [4, 13], [4, 12], [5, 11], [5, 10], [6, 9], [6, 8], [7, 7], [7, 6], [8, 5], [9, 4], [10, 4], [11, 5]], 'leaf.2');
    leafShape(c, 4, 13, 1.5, 7, 2.4, { ramp: 'leaf', steps: [1, 2, 3, 4] });
    const bell = poly([[9.5, 5.5], [13.5, 5.5], [14.4, 9], [15, 11.2], [8.2, 11.2], [9, 9]]);
    blob(c, bell, ['indigo.2', 'indigo.3', 'sky.0', 'sky.1', 'sky.2']);
    c.hline(8, 14, 11, 'indigo.3'); c.set(8, 11, 'sky.1');
    dots(c, 'straw.4', [11, 12]); dots(c, 'straw.3', [12, 12]);
    dots(c, 'sky.3', [10, 7]);
  }),
  wicon('item.glimmerfern', (c) => {
    // one frond: a curved rachis with alternating pinnae shrinking to the tip
    const rachis: [number, number][] = [[3, 14], [4, 12], [5, 10], [6.5, 8], [8, 6], [10, 4], [12, 2.5], [13.5, 1.5]];
    for (let i = 1; i < rachis.length - 1; i++) {
      const [x, y] = rachis[i], s = 3.6 - i * 0.42;
      leafShape(c, x, y, x - s, y - s * 0.6 - 0.5, s * 0.75, { ramp: 'moss', steps: [2, 3, 4, 5], vein: false });
      leafShape(c, x, y, x + s * 0.6 + 0.5, y + s * 0.2 + 0.4, s * 0.75, { ramp: 'moss', steps: [1, 2, 3, 4], vein: false });
    }
    for (let i = 0; i < rachis.length - 1; i++) c.line(Math.round(rachis[i][0]), Math.round(rachis[i][1]), Math.round(rachis[i + 1][0]), Math.round(rachis[i + 1][1]), 'moss.1');
    // the sea-green glow gathering at the pinna tips
    dotsOn(c, 'spirit.2', [2, 9], [4, 6], [6, 4], [8, 3]);
    dots(c, 'spirit.3', [13, 1]);
  }),
  wicon('item.apricot_cap', (c) => {
    // a frilled funnel: wavy rim, ridges running down into a short stem
    const stem = stroke([[8, 9], [8, 14]], 2.6);
    blob(c, stem, ['autumn.3', 'autumn.4', 'autumn.5', 'straw.4']);
    const cap = poly([[1.5, 5], [4, 3.5], [8, 4.2], [12, 3.2], [14.5, 5], [13, 7], [10, 9.5], [8, 10.5], [6, 9.5], [3, 7]]);
    blob(c, cap, ['autumn.2', 'autumn.3', 'autumn.4', 'autumn.5']);
    // dished top: a darker inner ellipse; ridges below
    c.paintMask(oval(8, 4.8, 5, 1.2), 'autumn.3');
    c.hline(5, 10, 4, 'autumn.2');
    path(c, [[5, 7], [6, 8]], 'autumn.2'); path(c, [[8, 7], [8, 9]], 'autumn.2'); path(c, [[11, 7], [10, 8]], 'autumn.2');
    dots(c, 'straw.4', [3, 4], [12, 3]);
  }),
  wicon('item.goatsthyme', (c) => {
    // woody twigs, tiny woolly grey-green leaves, a few pink flower heads, tied
    for (const [x1, y1] of [[3, 3], [7, 1], [11, 2], [13, 6]] as const) c.line(7, 12, x1, y1, 'wood.2');
    for (let i = 0; i < 40; i++) {
      const x = 2 + Math.floor(hash(i, 1, 61) * 12), y = 1 + Math.floor(hash(i, 2, 61) * 10);
      const dx = x - 7, dy = y - 12, ok = [[3, 3], [7, 1], [11, 2], [13, 6]].some(([a, b]) => Math.abs(dx * (b - 12) - dy * (a - 7)) / Math.hypot(a - 7, b - 12) < 1.4 && y < 11);
      if (ok) c.set(x, y, hash(i, 3, 61) > 0.5 ? 'moss.4' : 'moss.3');
    }
    dots(c, 'blossom.3', [3, 2], [7, 0], [11, 1]); dots(c, 'blossom.4', [4, 2], [12, 1]); dots(c, 'blossom.2', [13, 5]);
    tie(c, 6, 11, 3);
    path(c, [[7, 13], [6, 14]], 'wood.2'); path(c, [[8, 13], [8, 14]], 'wood.2');
  }),
  pix('item.cloudstar', sym(`
    ......a
    .....ab
    .....ab
    a...aab
    .aa.abb
    ..aaabb
    ..aabyy
    .aabbyG
    aab.bbb
    ....bb.
    ...bb..
    ...b..s
    ......s
    .....ls
  `, { a: 'b', b: 'c', y: 'Y', l: 'L' }, true), { a: 'snow.3', b: 'snow.1', c: 'mist.1', y: 'bamboo.4', Y: 'bamboo.3', G: 'bamboo.2', s: 'moss.2', l: 'moss.3', L: 'moss.2' }),

  // ------------------------------------------------------------------ autumn
  wicon('item.russet_bolete', (c) => {
    // stout and heavy: a fat barrel stem, a thick russet bun cap, a yellow sponge rim
    shroom(c, { cx: 7.6, cy: 7.4, rw: 6.4, rh: 5, cap: ['earth.1', 'earth.2', 'clay.1', 'clay.2', 'clay.3'], under: 'straw.3', stem: ['paper.1', 'paper.2', 'paper.3', 'paper.4'], stemW: 4.6, stemH: 5.6 });
    // the blue bruise where it was pressed
    dots(c, 'indigo.4', [10, 8]); dots(c, 'sky.1', [11, 8]);
    dots(c, 'paper.1', [6, 10], [7, 11], [6, 12]);
    dots(c, 'clay.3', [4, 4]);
  }),
  wicon('item.climbing_grape', (c) => {
    path(c, [[7, 1], [7, 2], [8, 3]], 'wood.2');
    path(c, [[9, 2], [11, 1], [12, 2], [11, 3]], 'leaf.3');
    leafShape(c, 8, 3, 2.5, 2, 3.4, { ramp: 'leaf', steps: [1, 2, 3, 4] });
    const grapes: [number, number][] = [[6, 5.5], [9, 5.5], [4.6, 8], [7.5, 8], [10.4, 8], [6, 10.5], [9, 10.5], [7.5, 13]];
    for (const [x, y] of grapes) {
      const g = oval(x, y, 1.6, 1.6);
      blob(c, g, ['indigo.1', 'indigo.2', 'indigo.3', 'sky.0']);
      contactLine(c, g, Mask.fromFn(16, 16, () => false), -1);
      c.set(Math.floor(x - 0.5), Math.floor(y - 0.5), 'sky.1');
    }
    // dusty bloom
    dots(c, 'mist.0', [10, 9], [8, 12]);
  }),
  wicon('item.thornhip', (c) => {
    path(c, [[1, 14], [3, 12], [5, 10], [7, 9], [9, 7], [11, 5]], 'wood.1');
    dots(c, 'wood.3', [4, 10], [8, 9], [6, 9]);
    for (const [x, y, r] of [[5, 5, 2.4], [11.2, 9.6, 2.6]] as const) {
      const hip = oval(x, y, r * 0.85, r);
      blob(c, hip, ['vermilion.0', 'vermilion.1', 'vermilion.2', 'vermilion.3', 'vermilion.4']);
      dots(c, 'snow.3', [Math.floor(x - 1), Math.floor(y - 1)]);
    }
    // dark sepal crowns and stalks
    dots(c, 'earth.1', [4, 2], [5, 2], [6, 2], [4, 1], [6, 1]);
    dots(c, 'earth.1', [12, 12], [13, 12], [11, 12], [13, 13], [11, 13]);
    path(c, [[6, 8], [7, 9]], 'wood.2'); path(c, [[10, 7], [9, 7]], 'wood.2');
  }),
  pix('item.ember_leaf', sym(`
    ......a
    .....aa
    .a...ab
    .aa..ab
    .aab.ab
    aaabbab
    .aabbbb
    ..abbbv
    aaabbbv
    .aabbbv
    ..abbbv
    ....bbv
    ......s
    ......s
  `, { a: 'b', b: 'c', v: 'v' }, true), { a: 'autumn.3', b: 'vermilion.2', c: 'vermilion.1', v: 'autumn.2', s: 'wood.2' }, {
    post: (c) => { dots(c, 'autumn.4', [4, 6], [7, 3]); dots(c, 'autumn.5', [6, 2]); },
  }),
  pix('item.ditch_caltrop', `
    a............a
    ab..........bc
    .bb........cc.
    ..bbaabbbbcc..
    ...abbbbbccd..
    ..aabbwwbccdd.
    ..abbwWWwcddd.
    ..abbbwwbcddd.
    ...bbbbbcccd..
    ....bbbcccd...
    ......cdd.....
    ......cd......
  `, { a: 'plum.2', b: 'plum.1', c: 'ink.1', d: 'ink.0', w: 'paper.4', W: 'snow.3' }, {
    post: (c) => dots(c, 'plum.3', [4, 4], [5, 4]),
  }),

  // ------------------------------------------------------------------ winter
  wicon('item.snowroot', (c) => {
    // knobbly white root dug from frozen soil, rootlets and a stub of red-green crown
    const root = stroke([[4, 4], [6, 7], [8, 10], [11, 13]], 4).union(oval(5.2, 5.4, 2.8, 2.4)).union(oval(9.6, 10.6, 2.2, 2));
    blob(c, root, ['mist.0', 'paper.2', 'paper.3', 'paper.4', 'snow.3']);
    path(c, [[12, 13], [13, 14], [14, 14]], 'paper.2'); path(c, [[3, 8], [2, 9]], 'paper.2'); path(c, [[9, 13], [8, 14]], 'paper.2');
    dots(c, 'earth.2', [7, 9], [10, 12], [6, 6]);
    dots(c, 'mist.0', [8, 8], [11, 11]);
    dots(c, 'vermilion.2', [3, 3], [4, 2]); dots(c, 'leaf.3', [5, 2], [6, 1]); dots(c, 'leaf.2', [3, 2]);
  }),
  wicon('item.frostcress', (c) => {
    for (const [x1, y1] of [[4, 4], [8, 2], [12, 4], [11, 8]] as const) c.line(7, 13, x1, y1, 'tea.2');
    for (const [x, y, r] of [[4, 4, 1.8], [8, 2.4, 1.8], [12, 4.4, 1.7], [11, 8, 1.6], [5, 8, 1.6], [8, 6.6, 1.5]] as const) {
      blob(c, oval(x, y, r, r * 0.85), TEA);
    }
    // frost needles
    for (const [x, y] of [[3, 3], [9, 1], [12, 3], [10, 8], [4, 8]] as const) c.set(x, y, 'snow.3');
    dots(c, 'snow.2', [7, 6], [13, 5]);
    path(c, [[6, 14], [7, 13], [8, 14]], 'tea.1');
  }),
  wicon('item.rimecap', (c) => {
    // slender velvet stem, orange cap wearing a crust of frost like sugar
    shroom(c, { cx: 7.8, cy: 6.6, rw: 5, rh: 3.8, cap: ['autumn.2', 'autumn.3', 'autumn.4', 'autumn.5'], under: 'autumn.2', stem: ['earth.0', 'earth.1', 'earth.2', 'wood.3'], stemW: 2, stemH: 7, lean: -1 });
    for (const [x, y] of [[5, 3], [6, 3], [8, 3], [9, 3], [7, 4], [10, 4], [4, 4], [11, 5]] as const) c.set(x, y, hash(x, y, 71) > 0.4 ? 'snow.3' : 'snow.2');
    dots(c, 'snow.1', [6, 4]);
  }),
  wicon('item.hushberry', (c) => {
    path(c, [[2, 13], [4, 11], [6, 9], [8, 7], [10, 5], [11, 3]], 'wood.1');
    leafShape(c, 10, 5, 14, 2.5, 2.6, { ramp: 'cedar', steps: [1, 2, 3, 4] });
    leafShape(c, 4, 11, 1.5, 7.5, 2.4, { ramp: 'cedar', steps: [1, 2, 3, 4] });
    for (const [x, y] of [[6.5, 6.5], [9.6, 8.4], [6, 10], [8.6, 11.6], [11.6, 11.2]] as const) {
      blob(c, oval(x, y, 1.7, 1.7), ['mist.0', 'mist.2', 'snow.1', 'snow.2', 'snow.3']);
      c.set(Math.floor(x - 0.5), Math.floor(y - 0.6), 'white');
    }
  }),

  // ------------------------------------------------------------------ hot springs, any season
  wicon('item.spring_cress', (c) => {
    // a lush, bright bunch: overlapping round leaves, tied, a breath of warm steam above
    for (const [x1, y1] of [[4, 6], [7, 4], [11, 5], [12, 9]] as const) c.line(7, 13, x1, y1, 'leaf.2');
    const leaves: [number, number, number][] = [[4, 6.5, 2.2], [8, 4.6, 2.3], [11.6, 6, 2.1], [12, 9.6, 1.8], [5, 9.6, 1.9], [8.6, 8.2, 2.1]];
    for (const [x, y, r] of leaves) { const m = oval(x, y, r, r * 0.85); blob(c, m, LEAF); }
    contactLine(c, oval(8.6, 8.2, 2.1, 1.8), oval(8, 4.6, 2.3, 2), -1);
    tie(c, 6, 11, 3, ['bamboo.4', 'bamboo.2']);
    path(c, [[7, 13], [6, 14]], 'leaf.2'); path(c, [[8, 13], [9, 14]], 'leaf.2');
    dots(c, 'mist.3', [3, 2], [4, 1], [12, 2]); dots(c, 'snow.3', [5, 5]);
  }),
  pix('item.spring_salt', `
    .....a........
    ....aab..a....
    ...aabbcaab...
    ..aaabbcabbc..
    .aawabbcbbbcc.
    aaaabbbcbbcccd
    abbbbbcccbbccd
    .bbbbbccrcccd.
    ..bccccrrcdd..
    ...ccccddd....
  `, { a: 'snow.3', b: 'paper.4', c: 'paper.3', d: 'paper.1', w: 'white', r: 'clay.3' }, { y: 3 }),
  wicon('item.veilbloom', (c) => {
    // a silver cupped flower holding a cold, steady light like a lantern behind paper
    path(c, [[8, 14], [8, 13], [8, 12], [7, 11], [7, 10]], 'moss.2');
    leafShape(c, 8, 13, 12.5, 10, 2.4, { ramp: 'moss', steps: [1, 2, 3, 4] });
    const cup = poly([[3, 3], [5.5, 5], [7.5, 1.6], [9.5, 5], [12, 3], [11.6, 7.5], [9.5, 10], [5.5, 10], [3.4, 7.5]]);
    blob(c, cup, ['silver.1', 'silver.2', 'silver.3', 'snow.3']);
    // the light inside, seen through the petal gaps
    dots(c, 'spirit.2', [7, 6], [8, 6], [6, 7], [9, 7], [7, 8]);
    dots(c, 'spirit.3', [7, 7], [8, 7]);
    path(c, [[5, 5], [6, 8]], 'silver.1'); path(c, [[10, 5], [9, 8]], 'silver.1');
    dots(c, 'snow.3', [4, 4]);
  }),
] satisfies SpriteSource[];
