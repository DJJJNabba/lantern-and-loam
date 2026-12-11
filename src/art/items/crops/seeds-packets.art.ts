/**
 * Seed packets: folded paper packets tied with twine. The label band is the first planting season (spring rose,
 * summer leaf, autumn amber, winter sky); the painted glyph is the crop in its key colours; the spilled seeds show
 * the seed itself. Grains and beans come in kraft paper, everything else in cream mulberry paper.
 * Paper twists (radish, sesame) are a second, rounder packet shape.
 */
import type { SpriteSource } from '@/core/art';
import { drawn, packet, twist, type Ink, type Legend, type Season } from './shared';

type Seeds = ReadonlyArray<readonly [number, number, Ink]>;
/** Seed spill presets: a little heap to the lower right of the packet (x 12..14, y 11..14). */
const tiny = (a: Ink, b: Ink): Seeds => [[13, 12, b], [12, 13, a], [14, 13, b], [13, 13, a], [12, 14, b], [13, 14, a], [14, 14, a]];
const flat = (a: Ink, b: Ink): Seeds => [[12, 12, b], [13, 12, a], [13, 13, b], [12, 14, a], [13, 14, b], [14, 14, a], [14, 13, a]];
const big = (a: Ink, b: Ink, s: Ink): Seeds => [[12, 11, b], [13, 11, a], [12, 12, a], [13, 12, s], [13, 13, b], [14, 13, a], [13, 14, a], [14, 14, s]];

function pk(id: string, season: Season, glyph: string, legend: Legend, seeds: Seeds, kraft = false): SpriteSource {
  return drawn(`${id}_seeds`, (c) => packet(c, { season, glyph, legend, seeds, kraft }));
}

export default [
  pk('mustard_greens', 'spring', `
    .h.h.h.
    hghghgh
    gggggg.
    dgggggd
    .dgggd.
    ...w...
    ...w...`, { g: 'tea.3', h: 'tea.4', d: 'tea.2', w: 'paper.4' }, tiny('ink.1', 'stone.2')),

  pk('buckwheat', 'spring', `
    .a..a..
    aba.aba
    .r.a.r.
    ..rba..
    ..rrr..
    ...r...
    ...r...`, { a: 'earth.1', b: 'earth.3', r: 'vermilion.2' }, flat('earth.0', 'earth.2'), true),

  pk('scallion', 'spring', `
    .g.g.g.
    .g.g.g.
    .h.g.h.
    .h.h.h.
    .w.w.w.
    .w.w.w.
    ..u.u..`, { g: 'leaf.2', h: 'leaf.3', w: 'paper.4', u: 'paper.1' }, tiny('ink.1', 'stone.2')),

  pk('snow_pea', 'spring', `
    ......l
    ....hhl
    ..hhdh.
    .hdhh..
    hhdh...
    hhh....
    .......`, { h: 'tea.4', d: 'tea.2', l: 'leaf.2' }, big('tea.3', 'tea.4', 'mist.3')),

  pk('cabbage', 'spring', `
    .......
    ..mnm..
    .mnnlm.
    mnlmnlm
    mlnmllm
    .mlllm.
    ..mmm..`, { m: 'moss.2', n: 'moss.4', l: 'moss.3' }, tiny('clay.1', 'clay.2')),

  pk('broad_bean', 'spring', `
    .......
    ......g
    .ggggg.
    gtwtwtg
    gggggg.
    .ggg...
    .......`, { g: 'leaf.2', t: 'tea.4', w: 'paper.4' }, big('wood.2', 'wood.3', 'wood.0'), true),

  pk('millet', 'summer', `
    .ss....
    sts....
    .sts...
    ..sts..
    ...ssg.
    ....gg.
    .....g.`, { s: 'straw.3', t: 'straw.1', g: 'bamboo.1' }, tiny('straw.3', 'straw.4'), true),

  pk('chili', 'summer', `
    ...gg..
    ..rgg..
    ..rr...
    ..rr...
    ...rr..
    ....r..
    .......`, { r: 'vermilion.2', g: 'leaf.2' }, flat('paper.3', 'paper.2')),

  pk('bottle_gourd', 'summer', `
    ...w...
    ..hh...
    ..gh...
    .hhhg..
    hhhhgg.
    hhhggg.
    .gggg..`, { h: 'tea.4', g: 'tea.3', w: 'wood.2' }, big('paper.2', 'paper.3', 'wood.3')),

  pk('cucumber', 'summer', `
    .....dd
    ....dgd
    ...dgd.
    ..dkd..
    .dgd...
    dgd....
    .d.....`, { d: 'leaf.1', g: 'leaf.3', k: 'leaf.4' }, flat('paper.4', 'paper.3')),

  pk('eggplant', 'summer', `
    .gg....
    gggp...
    .pqqp..
    .pqppp.
    ..pppp.
    ...ppp.
    ....p..`, { g: 'leaf.2', p: 'plum.2', q: 'plum.3' }, tiny('wood.4', 'wood.3')),

  pk('corn', 'summer', `
    ...y...
    ..yvy..
    ..vyy..
    ..yyv..
    .gyvyg.
    .gyyyg.
    ..ggg..`, { y: 'straw.3', v: 'plum.3', g: 'bamboo.2' }, [[12, 12, 'straw.3'], [13, 12, 'plum.3'], [12, 14, 'vermilion.2'], [14, 13, 'paper.4'], [13, 14, 'straw.3']], true),

  pk('soybean', 'summer', `
    ..ttt..
    .g.t.g.
    .gg.gg.
    .gg.gg.
    .gg.gg.
    ..g..g.
    .......`, { g: 'bamboo.2', t: 'wood.3' }, big('straw.3', 'straw.4', 'straw.2'), true),

  pk('cloudmelon', 'summer', `
    ...g...
    ..mmm..
    .mnmnm.
    mnmnmff
    mmnmfff
    .mnmff.
    ..mmm..`, { m: 'mist.1', n: 'mist.3', f: 'tea.5', g: 'leaf.2' }, flat('paper.3', 'paper.2')),

  pk('perilla', 'summer', `
    ...g...
    ..ggg..
    .ggggp.
    ggggpp.
    .ggppp.
    ..gpp..
    ...g...`, { g: 'leaf.3', p: 'plum.2' }, tiny('earth.3', 'earth.2')),

  pk('squash', 'autumn', `
    ...w...
    ..ddd..
    .dgdgd.
    dgdgdgd
    dgdgdgd
    .ddddd.
    .......`, { d: 'cedar.1', g: 'cedar.3', w: 'wood.3' }, big('paper.4', 'paper.3', 'tea.3')),

  pk('daikon', 'autumn', `
    .gg....
    .ggg...
    ..hw...
    ..ww...
    ...ww..
    ...ww..
    ....w..`, { g: 'tea.3', h: 'tea.4', w: 'paper.4' }, tiny('earth.2', 'earth.3')),

  pk('chrysanthemum', 'autumn', `
    ..yyy..
    .yzyzy.
    yzyzyzy
    .yzyzy.
    ..yyy..
    ...g...
    ..gg...`, { y: 'straw.3', z: 'straw.2', g: 'leaf.2' }, [[12, 12, 'straw.2'], [12, 13, 'straw.1'], [14, 13, 'straw.2'], [14, 14, 'straw.1']]),

  pk('leek', 'autumn', `
    c.c.c..
    .ccc...
    ..cm...
    ..ww...
    ..ww...
    ..ww...
    .u.u...`, { c: 'cedar.3', m: 'moss.4', w: 'paper.4', u: 'paper.1' }, tiny('ink.2', 'stone.1')),

  pk('carrot', 'autumn', `
    .g.g.g.
    ..ggg..
    ..ooo..
    ..oro..
    ...oo..
    ...o...
    ...o...`, { g: 'tea.3', o: 'autumn.3', r: 'autumn.2' }, flat('wood.3', 'wood.4')),

  pk('kale', 'winter', `
    .w.w.w.
    wkwkwkw
    kkkjkkk
    .kjkjk.
    ..kkk..
    ...g...
    ...g...`, { k: 'cedar.2', j: 'cedar.3', w: 'mist.3', g: 'moss.4' }, tiny('slate.3', 'slate.2')),

  pk('turnip', 'winter', `
    ..g.g..
    ...g...
    .ppppp.
    pppqppp
    wwwwwww
    .wwwww.
    ...w...`, { g: 'tea.3', p: 'plum.3', q: 'plum.4', w: 'paper.4' }, tiny('clay.2', 'clay.1')),

  // ---- paper twists
  drawn('radish_seeds', (c) => twist(c, {
    paper: ['blossom.2', 'blossom.3', 'blossom.4', 'blossom.5'],
    mark: [[5, 9, 'vermilion.2'], [6, 9, 'vermilion.2'], [5, 10, 'vermilion.1'], [6, 10, 'vermilion.1'], [6, 8, 'leaf.3'], [5, 8, 'leaf.2'], [7, 8, 'leaf.3']],
    seeds: [[12, 12, 'clay.1'], [13, 13, 'clay.2'], [14, 11, 'clay.1'], [13, 14, 'clay.1'], [14, 14, 'clay.2']],
  })),
  drawn('sesame_seeds', (c) => twist(c, {
    paper: ['wood.2', 'wood.3', 'wood.4', 'wood.5'],
    mark: [[5, 9, 'ink.1'], [6, 10, 'ink.1'], [7, 9, 'ink.1'], [6, 8, 'ink.1']],
    seeds: [[12, 12, 'paper.4'], [13, 13, 'paper.3'], [14, 11, 'paper.4'], [13, 14, 'paper.4'], [14, 14, 'paper.3'], [12, 14, 'paper.3']],
  })),
];
