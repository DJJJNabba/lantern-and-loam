/**
 * Trap catches (snails, crayfish, crab, shrimp, mussel) and fishing junk (charmingly sad).
 * Crustaceans are hand-placed (symmetric forms are drawn as a left half and mirrored into shadow with `sym`);
 * shells and junk mix shaded shapes with hand-placed pixels.
 */
import type { SpriteSource } from '@/core/art';
import { type Legend, PixelCanvas, blob, dots, dotsOn, oval, path, pix, poly, stroke, sym, wicon } from './lib';

// ------------------------------------------------------------------ crustaceans

/** Crayfish from above, claws raised: left half, mirrored into shadow. */
const CRAYFISH = sym(`
  t..t...
  ab.b...
  abbc...
  .bbc...
  ..cb.aa
  ...kaab
  ..lbaab
  .l.cbab
  ..lcbbb
  ...ccbb
  ....cbb
  ...lcbb
  ...cbab
  ..ccbaa
`, { a: 'b', b: 'c', c: 'd' });

const crayLegend = (r: [string, string, string, string], tip: string, eye: string): Legend =>
  ({ a: r[3], b: r[2], c: r[1], d: r[0], l: r[1], t: tip, k: eye });

const SHRIMP = `
  ..........ff..
  ......fff...f.
  ...fff........
  ..f..aabb.....
  .f.aabbbbc....
  rrkabbbbbbc...
  ..abbbbcbbcc..
  ..bbcbbcbccd..
  ...l.l.lcccdd.
  ..l.l.l..ddtt.
  ..........ttt.
`;

const CURLED_SHRIMP = `
  .f............
  f.ff..........
  ....faabbb....
  ..rkabbbbbcc..
  ...abbbcbbbcc.
  ...bbcc..cbbcd
  ...lcl....cbcd
  ..l.l.....cccd
  ........ttccd.
  .......tttdd..
  ........tt....
`;

// ------------------------------------------------------------------ shells

function streamSnail(c: PixelCanvas): void {
  // slim foot creeping left with two tentacles
  const foot = poly([[1.5, 12.4], [3, 11.2], [12, 11.4], [13, 12.6], [2, 13.4]]);
  blob(c, foot, ['stone.2', 'stone.3', 'stone.4', 'stone.5']);
  path(c, [[2, 10], [1, 9]], 'stone.3'); path(c, [[3, 10], [3, 8]], 'stone.3');
  // tall turreted shell, apex to the upper right; whorl bands run across the axis
  const shell = poly([[4.5, 11.8], [5, 8], [8, 4.5], [12, 1.2], [13.4, 2.4], [13, 6], [11.8, 10], [10.5, 12]]);
  const bx = 8, by = 12, dx = 0.45, dy = -0.9;
  shell.each((x, y) => {
    const p = (x + 0.5 - bx) * dx + (y + 0.5 - by) * dy, q = (x + 0.5 - bx) * -dy + (y + 0.5 - by) * dx;
    const band = Math.floor(p / 2.2), f = p / 2.2 - band;
    const lit = q < -0.6 ? 2 : q < 1.2 ? 1 : 0;
    const k = f < 0.25 ? 'earth.1' : band % 2 ? (['earth.2', 'earth.3', 'earth.4'] as const)[lit] : (['straw.1', 'straw.2', 'straw.3'] as const)[lit];
    c.set(x, y, k);
  });
  dots(c, 'straw.4', [6, 8]);
}

function paddySnail(c: PixelCanvas): void {
  const foot = poly([[1.5, 12.6], [3, 11.4], [12, 11.4], [14, 12.6], [12.5, 13.6], [2.5, 13.6]]);
  blob(c, foot, ['earth.2', 'earth.3', 'earth.4', 'earth.5']);
  path(c, [[2, 10], [1, 9]], 'earth.4'); path(c, [[3, 10], [3, 8]], 'earth.4');
  // round globe shell: body whorl, a suture spiralling in, a pale worn apex
  const shell = oval(8.6, 7, 5.2, 4.9);
  blob(c, shell, ['wood.1', 'wood.2', 'wood.3', 'wood.4', 'wood.5']);
  shell.each((x, y) => {
    const r = Math.hypot(x + 0.5 - 9.6, y + 0.5 - 6.2), a = Math.atan2(y + 0.5 - 6.2, x + 0.5 - 9.6);
    const spiral = 1.3 + ((a + Math.PI) / (2 * Math.PI)) * 1.9;
    if (Math.abs(r - spiral) < 0.5 || Math.abs(r - spiral - 1.9) < 0.45) c.set(x, y, 'wood.1');
  });
  dots(c, 'paper.3', [9, 6], [10, 6]); dots(c, 'paper.2', [10, 5]);
  dots(c, 'wood.5', [5, 4], [6, 3]);
}

export default [
  wicon('item.stream_snail', streamSnail),
  pix('item.stone_crayfish', CRAYFISH, crayLegend(['stone.1', 'stone.2', 'earth.3', 'stone.4'], 'sky.1', 'ink.0'), {
    post: (c) => {
      // short feelers and the blue claw tips
      path(c, [[5, 5], [4, 4], [4, 3]], 'earth.2'); path(c, [[10, 5], [11, 4], [11, 3]], 'earth.2');
      dots(c, 'sky.2', [1, 1], [4, 1]);
    },
  }),
  pix('item.bank_crab', `
    .tt...........
    taac..........
    abbc.......ss.
    bbcd..k..k.sst
    .cdc..b..b.cc.
    ...cabbbbbbc..
    .l.aabbbbbbbc.
    l.aabbbbbbbbcl
    .labbbbbbbbbc.
    l.bbbbbbbbbccl
    .lcbbbbbbbccl.
    l..dcccccccd.l
    .....dddd.....
  `, { a: 'earth.4', b: 'earth.3', c: 'earth.2', d: 'earth.1', t: 'paper.3', k: 'ink.0', l: 'earth.2', s: 'earth.3' }, {
    post: (c) => { dots(c, 'clay.2', [2, 3], [3, 4]); dots(c, 'earth.5', [5, 7]); },
  }),
  pix('item.glass_shrimp', SHRIMP, { a: 'snow.3', b: 'snow.1', c: 'mist.1', d: 'mist.0', f: 'mist.1', r: 'snow.2', k: 'ink.0', l: 'mist.0', t: 'mist.2' }, {
    post: (c) => dotsOn(c, 'tea.3', [6, 8], [7, 8], [8, 8], [9, 9], [10, 9]),
  }),
  wicon('item.tarn_mussel', (c) => {
    // two blue-black valves, gaping to show the rainbow nacre
    const lower = oval(8, 9.6, 6.4, 3.2, -0.35);
    blob(c, lower, ['indigo.0', 'indigo.1', 'deep.2', 'indigo.3']);
    const inner = oval(7.6, 8.2, 5.2, 1.9, -0.35);
    c.paintMask(inner, (x) => (['plum.4', 'sky.2', 'tea.5', 'straw.4', 'blossom.4'] as const)[Math.floor((x + 1) / 2.4) % 5]);
    const upper = oval(7.4, 6.4, 6, 2.4, -0.35);
    blob(c, upper.subtract(inner.shift(0, 1)), ['indigo.0', 'indigo.1', 'indigo.2', 'indigo.3', 'indigo.4']);
    path(c, [[4, 9], [6, 9], [8, 8], [10, 7], [12, 6]], 'indigo.0');
    dots(c, 'indigo.4', [4, 6], [5, 5]);
  }),
  wicon('item.paddy_snail', paddySnail),
  pix('item.steam_shrimp', CURLED_SHRIMP, { a: 'blossom.4', b: 'blossom.3', c: 'blossom.2', d: 'blossom.1', f: 'blossom.2', r: 'blossom.4', k: 'ink.0', l: 'blossom.1', t: 'clay.3' }, {
    y: 3,
    post: (c) => dots(c, 'mist.3', [11, 1], [12, 0], [10, 2], [13, 2]),
  }),
  pix('item.blind_crayfish', CRAYFISH, crayLegend(['mist.0', 'mist.1', 'mist.3', 'snow.2'], 'blossom.4', 'mist.3'), {
    post: (c) => {
      // long trembling feelers sweeping out past the claws
      path(c, [[5, 5], [4, 4], [3, 4], [1, 5], [0, 7]], 'mist.2'); path(c, [[10, 5], [11, 4], [12, 4], [14, 5], [15, 7]], 'mist.1');
    },
  }),

  // ------------------------------------------------------------------ junk
  wicon('item.driftwood', (c) => {
    const m = stroke([[2, 12], [6, 9.5], [10, 7], [13.5, 3]], 3.2).union(stroke([[8, 8], [9, 4.5], [7.5, 2.5]], 1.8));
    blob(c, m, ['stone.2', 'earth.3', 'stone.4', 'mist.1', 'mist.3']);
    path(c, [[4, 11], [6, 10], [8, 9]], 'stone.3'); path(c, [[10, 6], [12, 5]], 'mist.1');
    dots(c, 'earth.1', [7, 9], [11, 6]); dots(c, 'earth.2', [7, 10]);
    dots(c, 'mist.4', [3, 10]);
  }),
  pix('item.waterlogged_sandal', `
    ...aab....
    ..abbbb...
    .abvbbbc..
    .abbvbbc..
    abbbvbbcc.
    abvvVvvbc.
    avbbbbbvc.
    vbbbbbbbv.
    .bbbbbbcc.
    .bbcbcbcc.
    .bcdcdccd.
    .cdddddcd.
    ..dddddd..
    ...dddd...
  `, { a: 'straw.4', b: 'straw.3', c: 'straw.2', d: 'earth.2', v: 'vermilion.1', V: 'vermilion.2' }, {
    // woven rows and a sodden, darkened heel
    post: (c) => { for (let y = 3; y < 13; y += 2) for (let x = 4; x < 12; x++) if (c.get(x, y) === c.get(4, 9) && (x + y) % 3 === 0) c.set(x, y, 'straw.2'); },
    after: (c) => dots(c, 'sky.2', [12, 13], [13, 15], [3, 15]),
  }),
  wicon('item.tangled_line', (c) => {
    for (const [cx, cy, rx, ry, a] of [[7.5, 8, 5, 3.4, 0.3], [8, 7.5, 3.6, 5, -0.4], [8.5, 8.5, 4.4, 2.6, -0.9]] as const) {
      const ring = oval(cx, cy, rx, ry, a).subtract(oval(cx, cy, rx - 1, ry - 1, a));
      ring.each((x, y) => c.set(x, y, (x + y) % 5 === 0 ? 'mist.0' : 'mist.2'));
    }
    path(c, [[1, 12], [2, 13], [3, 13]], 'mist.1');
    // the rusted hook winking in the middle
    path(c, [[8, 5], [8, 6], [8, 7], [8, 8], [9, 9], [10, 8]], 'copper.1');
    dots(c, 'copper.2', [8, 5]); dots(c, 'snow.3', [10, 7]);
  }),
  wicon('item.cracked_teacup', (c) => {
    const body = poly([[2, 5], [14, 5], [13, 10], [11, 12.5], [5, 12.5], [3, 10]]);
    blob(c, body, ['moss.1', 'moss.2', 'moss.3', 'moss.4', 'moss.5']);
    c.rect(6, 13, 5, 1, 'moss.1');
    c.paintMask(oval(8, 5, 6, 1.6), 'moss.0');
    c.hline(3, 13, 4, 'moss.5');
    // a snail has moved in
    dots(c, 'wood.3', [9, 4], [10, 4]); dots(c, 'wood.4', [9, 3]); dots(c, 'wood.2', [10, 3]); dots(c, 'stone.4', [8, 4]);
    path(c, [[5, 6], [6, 7], [5, 8], [6, 9], [6, 10]], 'moss.0');
    dots(c, 'moss.5', [4, 7]);
  }),
  wicon('item.soggy_lantern_paper', (c) => {
    // a collapsed paper lantern: squashed globe, sagging ribs, torn flap
    const globe = oval(8, 9.4, 6.4, 4.2).subtract(poly([[9, 4], [13, 4], [12, 7], [10, 6.5]]));
    blob(c, globe, ['vermilion.0', 'vermilion.1', 'vermilion.2', 'vermilion.3', 'vermilion.4']);
    for (const [y, sag] of [[7, 0], [10, 1], [12, 0]] as const)
      globe.each((x, yy) => { if (yy === y + (x > 6 && x < 11 ? sag : 0)) c.set(x, yy, 'wood.1'); });
    c.rect(5, 4, 5, 1, 'wood.2'); c.set(5, 4, 'wood.3');
    // faded crest and a torn flap drooping
    dots(c, 'paper.2', [6, 8], [7, 8]); dots(c, 'paper.1', [6, 9]);
    dots(c, 'vermilion.2', [12, 14], [13, 14]); dots(c, 'vermilion.1', [13, 15]);
    dots(c, 'sky.2', [3, 14], [8, 15]);
  }),
  pix('item.clump_of_pondweed', `
    ..a.....a.....
    .ab.a..abb.a..
    abbbbbabbbbbc.
    bbcbbbcbbcbcc.
    bccbcccccbcccd
    .cdccdcccdccd.
    .d.cd.dcd.cd..
    .d..d..d...d..
    .d..d..d...d..
    ....d......d..
  `, { a: 'leaf.5', b: 'leaf.4', c: 'leaf.3', d: 'leaf.2' }, {
    post: (c) => {
      dotsOn(c, 'tea.5', [4, 5], [9, 6]);
      dots(c, 'sky.2', [2, 13], [6, 14], [12, 13]);
    },
  }),
] satisfies SpriteSource[];
