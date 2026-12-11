/**
 * Small plates: tofu, mushrooms, vegetables, fritters and the ember-roast sweet potato.
 * Plates (`plate`, `square`, `shallow`) and fritters on a sheet of frying paper.
 */
import type { SpriteSource } from '@/core/art';
import type { PixelCanvas } from '@/art/kit';
import { BROTH, GLAZE, dish, front, leaf, stamp, stampIn, steam, vessel } from './lib';

/** Sheet of oil paper under fritters (rows 9..13). */
function paperSheet(c: PixelCanvas): void {
  stamp(c, 0, 9, `
    ...aaaaaaaaab...
    .aabbbbbbbbbbc..
    abbbbbbbbbbbbbc.
    .cbbbbbbbbbbbcc.
    ..ccccccccccc...
  `, { a: 'paper.4', b: 'paper.3', c: 'paper.2' });
  c.set(4, 11, 'straw.2'); c.set(10, 12, 'straw.2');
}
const GOLD = { a: 'straw.4', b: 'straw.3', c: 'straw.2', d: 'straw.1', e: 'earth.2' };

export default [
  // cucumbers cracked under a cleaver, tossed in something sharp with chili
  dish('smashed_cucumber', (c) => {
    vessel(c, 'plate', { glaze: GLAZE.porcelain, dy: -1 });
    const C = { a: 'tea.4', b: 'tea.2', c: 'tea.1', p: 'bamboo.4', q: 'bamboo.3' };
    front(c, 2, 6, `
      .ab.
      apqb
      bqqc
      .cc.
    `, C, 'tea.0');
    front(c, 7, 5, `
      .aab
      appqc
      bqqcc
    `, C, 'tea.0');
    front(c, 5, 9, `
      aab.
      bpqbc
      .ccc.
    `, C, 'tea.0');
    front(c, 10, 8, `
      .ab
      apb
      bcc
    `, C, 'tea.0');
    c.set(4, 11, 'vermilion.2'); c.set(9, 8, 'vermilion.2'); c.set(12, 11, 'vermilion.1');
  }),

  // soft tofu trembling in a red numbing sauce
  dish('ember_tofu', (c) => {
    vessel(c, 'shallow', { glaze: GLAZE.cream, band: [12, 'vermilion.2', 'vermilion.1'], liquid: BROTH.red }, (c, m) => {
      stampIn(c, m, 2, 6, `
        .tu...tu.g..
        .uv..tuuv.tu
        ..g..uvv..uv
        ...tu...g...
      `, { t: 'snow.3', u: 'paper.4', v: 'paper.2', g: 'leaf.4' });
    });
  }),

  // a cold white block of tofu under shredded perilla on a square dish
  dish('chilled_tofu', (c) => {
    vessel(c, 'square', { glaze: GLAZE.indigo });
    stamp(c, 3, 4, `
      ..gh.g...
      .aghgbb..
      abbbbbbc.
      abbbbbbcd
      abbbbbbcd
      cccccccdd
      .dddddd..
    `, { a: 'snow.3', b: 'paper.4', c: 'paper.3', d: 'paper.2', g: 'leaf.4', h: 'leaf.2' });
  }),

  // thick bolete slices browned in butter in a little iron skillet
  dish('butter_boletes', (c) => {
    stamp(c, 11, 5, `
      ..ab
      .ab.
      ab..
    `, { a: 'wood.3', b: 'wood.1' });
    vessel(c, 'shallow', { glaze: GLAZE.iron, wall: 'iron.0', liquid: ['straw.1', 'straw.2', 'straw.3', 'straw.4'], dy: -1 }, (c, m) => {
      const S = { a: 'earth.4', b: 'paper.3', c: 'paper.2', d: 'earth.2' };
      for (const [x, y] of [[3, 5], [8, 6], [4, 8]] as const) {
        stampIn(c, m.union(m.shift(0, -1)), x, y, `
          .aaa.
          abbcd
          .dcd.
        `, S);
      }
    });
  }),

  // a trembling egg custard in a cup with a dewcap sunk in it, faintly glowing
  dish('dewcap_custard', (c) => {
    vessel(c, 'cup', { glaze: GLAZE.porcelain, wall: 'mist.0', liquid: ['straw.2', 'straw.3', 'paper.4', 'snow.3'] }, (c, m) => {
      stampIn(c, m, 4, 5, `
        ........
        ...ab...
        ..bccd..
      `, { a: 'spirit.3', b: 'spirit.2', c: 'spirit.1', d: 'spirit.0' });
    });
  }),

  // black wood-ear ruffles dressed in something sour, sesame on top
  dish('wood_ear_salad', (c) => {
    vessel(c, 'shallow', { glaze: GLAZE.celadon }, (c, m) => {
      const W = { a: 'slate.2', b: 'slate.1', c: 'ink.1', d: 'ink.0' };
      const area = m.union(m.shift(0, -1)).union(m.shift(0, -2));
      // ruffled black ears with grey lit frills, red chili rings and green coriander for colour
      stampIn(c, area, 2, 4, `
        ..aab..aab..
        .abccbacccb.
        abcccdbccccd
        .bccdabccdd.
        ..aabccbcd..
        ..bccdcd....
      `, W);
      stampIn(c, area, 2, 4, `
        ............
        ...r......g.
        .........gh.
        .....p.r....
        .gh.......r.
        ..........p.
      `, { p: 'paper.4', r: 'vermilion.2', g: 'leaf.4', h: 'leaf.2' });
    });
  }),

  // curled fern tips in lacy batter, still spitting oil on the paper
  dish('fiddlehead_fritters', (c) => {
    paperSheet(c);
    for (const [x, y] of [[1, 5], [6, 3], [8, 7]] as const) {
      front(c, x, y, `
        .abb.
        ab.gc
        bcggc
        .gcc.
        ..d..
      `, { ...GOLD, g: 'tea.3' }, 'straw.0');
    }
  }),

  // shredded vegetables fried into a tangled golden nest
  dish('hillside_fritters', (c) => {
    paperSheet(c);
    stamp(c, 2, 3, `
      ...a.ab.a...
      ..abab.ababa
      .ab.boab.bc.
      abab.bcab.bc
      .bc.gbc.bcb.
      ab.cb.cbc.cd
      .cc.ccd.cc..
      ..dd...dd...
    `, { ...GOLD, o: 'autumn.4', g: 'leaf.3' });
  }),

  // single perilla leaves battered on one side, green showing through the gold
  dish('perilla_leaf_fritters', (c) => {
    paperSheet(c);
    leaf(c, 2, 11, 9, 2, 6, ['straw.1', 'straw.2', 'straw.3', 'straw.4'], { serrate: true });
    leaf(c, 6, 12, 14, 5, 6, ['leaf.1', 'straw.2', 'leaf.3', 'leaf.4'], { serrate: true });
  }),

  // pale bamboo shoots simmered in soy until ivory, in a small dark bowl
  dish('bamboo_shoot_simmer', (c) => {
    vessel(c, 'shallow', { glaze: GLAZE.tenmoku, wall: 'ink.1', liquid: BROTH.dark }, (c, m) => {
      const area = m.union(m.shift(0, -1)).union(m.shift(0, -2));
      const S = { a: 'paper.4', b: 'paper.3', c: 'straw.2', d: 'earth.3' };
      stampIn(c, area, 2, 4, `
        ...a....a...
        ..abc..abc..
        ..bdc..bdc..
        .abcc.abccd.
        .bbcd.bbcd..
        ..cd...cd...
      `, S);
    });
  }),

  // sweet potatoes pulled from the coals, charred skins split over gold steaming flesh
  dish('ember_roast_sweet_potato', (c) => {
    stamp(c, 0, 0, `
      ................
      ................
      ................
      ...........abb..
      .........abbbcc.
      .......abbbbccd.
      .....abbbkbccdd.
      ...abhhhhhhcdd..
      ..ahyyyyyyhkd...
      .ahyyzyyyyyhd...
      .bhyyyyzyyhcd...
      .bhyyyyyyhcd....
      .ckhhhhhhkd.....
      ..cdkkdddd......
      ................
      ................
    `, { a: 'plum.3', b: 'plum.2', c: 'plum.1', d: 'plum.0', k: 'ink.1', h: 'autumn.3', y: 'straw.4', z: 'straw.3' });
    // embers dusted on the skin
    c.set(12, 4, 'ink.1'); c.set(9, 5, 'ink.1');
  }, (c) => steam(c, 7, 4, 3)),
] satisfies SpriteSource[];
