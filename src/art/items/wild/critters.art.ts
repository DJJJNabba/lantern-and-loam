/**
 * Critters for the bug net (src/content/items/wild_critters.ts): jewel-like, mostly top-down. Symmetric bodies are
 * drawn as a left half and mirrored into shadow (`sym`) so they stay lit from the upper-left; a few are posed in
 * side or three-quarter view for character (cricket, mantis, skimmer, woodlouse).
 */
import type { SpriteSource } from '@/core/art';
import { blob, dots, oval, path, pix, sym, wicon } from './lib';

const D = { a: 'b', b: 'c', c: 'd', w: 'x', W: 'w', g: 'h', y: 'z', e: 'e', k: 'k', s: 's', o: 'p' };

export default [
  // butterflies & flies --------------------------------------------------------------
  pix('item.lantern_swallowtail', sym(`
    .kk....
    kyyk...
    kyoyk..
    kyyyyk.
    kyyyyks
    .kyyyks
    ..kkyks
    .kyykks
    kyoyk.s
    kyyk...
    .kyk...
    ..ry...
    ...y...
  `, D, true), { k: 'ink.1', y: 'straw.3', z: 'straw.2', o: 'vermilion.3', p: 'vermilion.2', s: 'ink.2', r: 'vermilion.2' }, {
    post: (c) => { dots(c, 'straw.4', [3, 3], [4, 2]); dots(c, 'paper.4', [1, 4]); },
  }),
  pix('item.petal_hoverfly', sym(`
    .......
    www....
    wWWw...
    wWWWw..
    .wWWWwe
    ..wwWke
    .....yk
    .....ky
    .....yk
    .....ky
    ......y
  `, { w: 'x', W: 'w', e: 'e', k: 'k', y: 'z' }, true), { w: 'mist.2', W: 'snow.2', x: 'mist.1', e: 'clay.1', k: 'ink.0', y: 'straw.3', z: 'straw.2' }, {
    post: (c) => { dots(c, 'white', [3, 3]); },
  }),
  pix('item.mist_moth', sym(`
    a.....s
    .a...ss
    ..wwwss
    .wWWwws
    wWWwwws
    wWwgwws
    wwwwwws
    .wwwwws
    ..wwwws
    ...ww.s
    ......s
  `, { w: 'x', W: 'w', g: 'h', a: 'a', s: 't' }, true), { a: 'stone.3', w: 'mist.2', W: 'snow.2', x: 'mist.1', g: 'stone.3', h: 'stone.2', s: 'stone.4', t: 'stone.3' }, {
    after: (c) => { dots(c, 'spirit.3', [14, 13]); dots(c, 'spirit.2', [13, 14], [15, 11]); },
  }),

  // beetles ------------------------------------------------------------------------
  pix('item.teaback_jewel_beetle', sym(`
    .l...kk
    ..l.kkk
    ...lkkk
    .l.aaab
    l.aabbb
    ..abbbb
    ..abbbv
    lvabbbv
    .vabbbv
    l.vbbbv
    ..vvbbv
    ...vvvv
  `, { a: 'b', b: 'c', v: 'u', k: 'k', l: 'l' }, true), { a: 'tea.4', b: 'tea.3', c: 'tea.2', v: 'plum.3', u: 'plum.2', k: 'tea.1', l: 'ink.1' }, {
    post: (c) => { dots(c, 'tea.5', [5, 5], [5, 6]); dots(c, 'plum.4', [4, 10]); },
  }),
  pix('item.cedar_horn_beetle', sym(`
    ..h....
    ..hh..h
    ...hhhh
    ....hhh
    ...kkkk
    .l.kkkk
    l.aaaab
    ..abbbb
    l.abbbb
    .labbbb
    l.abbbc
    ..abbcc
    ...bccc
  `, { a: 'b', b: 'c', c: 'd', h: 'g', k: 'j' }, true), { a: 'wood.4', b: 'wood.3', c: 'wood.2', d: 'wood.1', h: 'wood.3', g: 'wood.2', k: 'wood.1', j: 'wood.0', l: 'wood.0' }, {
    post: (c) => { dots(c, 'wood.5', [4, 7], [4, 8]); },
  }),
  pix('item.lacquer_stag', sym(`
    .j.....
    .jj....
    ..jj...
    ...jj..
    ...jkkk
    .l.kkkk
    l..kkkk
    .laaabb
    l.abbbb
    .labbbb
    l.abbbb
    ..abbbc
    ...bbcc
  `, { a: 'b', b: 'c', j: 'i', k: 'k' }, true), { a: 'slate.2', b: 'ink.2', c: 'ink.1', j: 'wood.1', i: 'wood.0', k: 'ink.1', l: 'ink.1' }, {
    post: (c) => { dots(c, 'white', [4, 8]); dots(c, 'slate.4', [4, 9], [5, 8]); dots(c, 'vermilion.1', [3, 2]); },
  }),
  pix('item.hearth_ladybird', sym(`
    .......
    ...kkkk
    ..kwkkk
    .l.kkkk
    l.raaab
    ..raxab
    .lrabbb
    l.abbbb
    ..axbbk
    .labbbk
    ..abbbk
    ...bbbk
  `, { a: 'b', b: 'c', w: 'w', x: 'x', r: 'r' }, true), { a: 'vermilion.4', b: 'vermilion.3', c: 'vermilion.2', k: 'ink.0', w: 'paper.4', x: 'ink.0', l: 'ink.1', r: 'vermilion.4' }, {
    post: (c) => { dots(c, 'white', [5, 6]); },
  }),

  // dragonflies --------------------------------------------------------------------
  pix('item.jade_darner', sym(`
    ......e
    .....ee
    wwww.ek
    WWWWwkk
    xxxxwkk
    .....kk
    wwww.kk
    xWWWwkk
    .xxxx.k
    ......g
    ......k
    ......g
    ......k
    ......g
  `, { w: 'v', W: 'w', x: 'x', e: 'f', k: 'k', g: 'g' }, true), { e: 'tea.4', f: 'tea.3', w: 'mist.2', W: 'snow.2', v: 'mist.1', x: 'mist.0', k: 'leaf.3', g: 'leaf.1' }, {
    post: (c) => dots(c, 'white', [5, 0]),
  }),
  wicon('item.lanternfall_skimmer', (c) => {
    // a slim red dragonfly on the diagonal: two pairs of long clear wings across a lantern-red body
    for (const [cx, cy] of [[8.2, 2.8], [2.8, 8.2], [10.8, 5.4], [5.4, 10.8]] as const)
      blob(c, oval(cx, cy, 3.4, 1.15, -Math.PI / 4), ['mist.0', 'mist.1', 'mist.2', 'snow.2']);
    const body = [[4, 4], [5, 5], [6, 6], [7, 7], [8, 8], [9, 9], [10, 10], [11, 11], [12, 12], [13, 13]] as const;
    body.forEach(([x, y], i) => { c.set(x, y, i % 2 ? 'vermilion.2' : 'vermilion.3'); if (i < 4) c.set(x + 1, y, 'vermilion.1'); });
    blob(c, oval(3.6, 3.6, 1.7, 1.7), ['vermilion.1', 'vermilion.2', 'vermilion.3', 'vermilion.4']);
    dots(c, 'white', [3, 2]); dots(c, 'vermilion.0', [14, 14]);
  }),

  // songsters ----------------------------------------------------------------------
  pix('item.bell_cicada', sym(`
    .......
    ..e.kkk
    ..ekkkk
    ...wkkg
    ..wWwkg
    .wWwwkk
    .wWwwgk
    wWwwwgk
    wwwwwgk
    .wwww.k
    ..ww...
  `, { w: 'x', W: 'w', e: 'e', k: 'j', g: 'h' }, true), { w: 'mist.2', W: 'snow.2', x: 'mist.1', e: 'tea.4', k: 'leaf.1', j: 'leaf.0', g: 'straw.2', h: 'straw.1' }, {
    y: 2,
    post: (c) => { dots(c, 'straw.4', [7, 3]); dots(c, 'white', [3, 7]); },
  }),
  pix('item.chime_cricket', `
    ..............
    .a............
    ..a......a....
    ...a....a.....
    ....kk.a......
    ...kkkbbbbbb..
    ..ekkbbbbbbbbd
    ..kkkkcccccd..
    ...l.l.lhhh...
    ..l..l..h..h..
    .l...l...h..h.
  `, { a: 'wood.2', k: 'earth.1', b: 'earth.2', c: 'earth.1', d: 'earth.0', e: 'straw.4', l: 'earth.1', h: 'earth.2' }, {
    post: (c) => { dots(c, 'earth.3', [7, 7], [8, 7]); dots(c, 'straw.3', [6, 7]); },
  }),
  pix('item.prayerleaf_mantis', `
    .......aa.....
    ......abk.....
    ......abb.....
    .......bb.....
    ....b..bb.....
    ...b.b.bb.....
    ..b..b.bc.....
    .......bcc....
    .......abbc...
    ......aabbcc..
    .....l.abbbcc.
    ....l..l.bbccd
    ...l..l....cdd
    ......l......d
  `, { a: 'leaf.4', b: 'leaf.3', c: 'leaf.2', d: 'leaf.1', k: 'ink.0', l: 'leaf.2' }, {
    post: (c) => { dots(c, 'leaf.5', [8, 2]); dots(c, 'white', [9, 2]); },
  }),

  // little ground and water folk -----------------------------------------------------
  pix('item.tarn_strider', `
    l............l
    .l..........l.
    ..l........l..
    ...l..aa..l...
    ....l.ab.l....
    ......bb......
    ...lllbblll...
    ..l...bc...l..
    .l....bc....l.
    l.....cd.....l
    ......cd......
    ..............
  `, { a: 'slate.4', b: 'slate.3', c: 'slate.2', d: 'slate.1', l: 'slate.3' }, {
    post: (c) => {
      // dimples in the water under each foot
      dots(c, 'water.4', [0, 12], [1, 12], [13, 12], [14, 12], [0, 2], [14, 2]);
    },
  }),
  wicon('item.ember_firefly', (c) => {
    // dark head and wing cases, a big glowing amber lantern of a tail
    const tail = oval(8, 10.4, 3, 3.4);
    blob(c, tail, ['amber.1', 'amber.2', 'amber.3', 'amber.4']);
    dots(c, 'amber.4', [7, 9], [6, 9], [7, 10]);
    const wings = oval(8, 6.6, 3.4, 2.8);
    blob(c, wings, ['ink.0', 'ink.1', 'ink.2', 'wood.1']);
    c.vline(8, 5, 8, 'ink.0');
    blob(c, oval(8, 3.4, 1.6, 1.2), ['vermilion.0', 'vermilion.1', 'vermilion.2', 'vermilion.3']);
    path(c, [[7, 2], [6, 1], [5, 1]], 'ink.1'); path(c, [[9, 2], [10, 1], [11, 1]], 'ink.1');
    dots(c, 'wood.3', [6, 5]);
  }),
  wicon('item.pillstone_woodlouse', (c) => {
    // rolled into a grey bead, banded plates, one pair of feelers peeking out
    const ball = oval(8.4, 8.6, 5, 4.8);
    blob(c, ball, ['stone.1', 'stone.2', 'stone.3', 'stone.4', 'stone.5']);
    // plate bands following the curve of the bead
    for (let x = 0; x < 16; x++) {
      let top = -1;
      for (let y = 0; y < 16; y++) if (ball.has(x, y)) { top = y; break; }
      if (top < 0) continue;
      for (const k of [2, 4, 6, 8]) if (ball.has(x, top + k + 1)) c.set(x, top + k, 'stone.1');
    }
    path(c, [[4, 11], [3, 12], [2, 12]], 'stone.2'); path(c, [[5, 12], [5, 13], [4, 14]], 'stone.2');
    dots(c, 'stone.5', [6, 6]); dots(c, 'white', [6, 5]);
  }),
  wicon('item.frost_springtail', (c) => {
    // a speck of blue-black mid-hop over a little drift of snow
    const drift = oval(8, 13.4, 6.4, 2);
    blob(c, drift, ['snow.0', 'snow.1', 'snow.2', 'snow.3']);
    const body = oval(8.6, 7, 2.6, 1.8, -0.4);
    blob(c, body, ['indigo.0', 'indigo.1', 'indigo.2', 'indigo.3']);
    path(c, [[6, 6], [5, 4], [4, 3]], 'indigo.1'); path(c, [[7, 5], [7, 3], [8, 2]], 'indigo.1');
    path(c, [[10, 8], [11, 10]], 'indigo.2');
    dots(c, 'sky.3', [8, 6]);
    // hop arc
    dots(c, 'snow.1', [12, 11], [13, 9], [13, 8]);
  }),
] satisfies SpriteSource[];

