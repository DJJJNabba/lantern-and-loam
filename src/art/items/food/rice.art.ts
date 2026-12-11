/**
 * Rice dishes: rice bowls with the mound rising above the rim (`rice` vessel), a lacquer box, a pan, rolls and balls.
 */
import type { SpriteSource } from '@/core/art';
import { GLAZE, dish, dome, leaf, riceMound, stamp, steam, vessel } from './lib';

export default [
  // a bowl of short-grain rice so fresh the steam fogs your eyelashes
  dish('steamed_rice', (c) => {
    vessel(c, 'rice', { glaze: GLAZE.porcelain, wall: 'mist.0', band: [12, 'indigo.3', 'indigo.2'] }, () => {
      riceMound(c, 8, 8, 5.4, 3.6);
    });
  }, (c) => { steam(c, 6, 3, 3); steam(c, 10, 3, 2); }),

  // hot rice with a raw egg stirred through, glossy and pale gold; a yolk still whole on top
  dish('morning_rice_bowl', (c) => {
    vessel(c, 'rice', { glaze: GLAZE.cream, band: [12, 'leaf.3', 'leaf.2'] }, () => {
      riceMound(c, 8, 8, 5.4, 3.6, ['straw.2', 'straw.3', 'paper.4', 'snow.3'], 'straw.3');
      stamp(c, 7, 5, `
        .ab.
        abcd
        .cd.
      `, { a: 'straw.4', b: 'autumn.5', c: 'autumn.4', d: 'autumn.3' });
      c.set(10, 7, 'leaf.4'); c.set(11, 7, 'leaf.2');
    });
  }),

  // lacquer-dark eel on rice in a black box, the glaze caramelised at the edges
  dish('glazed_eel_rice', (c) => {
    vessel(c, 'box', { glaze: GLAZE.blackLacquer, wall: 'vermilion.0', band: [11, 'vermilion.2', 'vermilion.1'], liquid: ['mist.1', 'mist.3', 'snow.2', 'snow.3'] }, () => {
      stamp(c, 2, 5, `
        .aabbbbbbbbc.
        abbccbbccbbcd
        dbbbbbbbbbbbd
        .ddddddddddd.
      `, { a: 'clay.2', b: 'wood.2', c: 'wood.1', d: 'wood.0' });
      stamp(c, 3, 6, `
        .e...e...e
      `, { e: 'straw.3' });
    });
  }),

  // sticky rice studded with whole chestnuts
  dish('chestnut_rice', (c) => {
    vessel(c, 'rice', { glaze: GLAZE.brown, band: [12, 'earth.4', 'earth.2'] }, () => {
      riceMound(c, 8, 8, 5.4, 3.6, ['paper.1', 'paper.2', 'paper.3', 'paper.4'], 'paper.2');
      stamp(c, 4, 5, `
        ....ab....
        ab..bc..ab
        bc.....abc
        ...ab.....
        ...bc.....
      `, { a: 'straw.4', b: 'straw.3', c: 'earth.3' });
    });
  }),

  // tofu simmered amber in soy, sliding over a mound of rice
  dish('tofu_rice_bowl', (c) => {
    vessel(c, 'rice', { glaze: GLAZE.celadon, band: [12, 'moss.4', 'moss.2'] }, () => {
      riceMound(c, 8, 8.5, 5.4, 3.2);
      stamp(c, 3, 4, `
        ..abbbc.....
        .abbbbcd....
        .bbbbccdabc.
        ..ddddd.bbcd
        ........dddd
      `, { a: 'straw.4', b: 'autumn.4', c: 'autumn.3', d: 'clay.1' });
      c.set(8, 7, 'leaf.4'); c.set(9, 7, 'leaf.2');
    });
  }),

  // rice fried hard with red ember kraut in a black iron pan with a handle
  dish('kraut_fried_rice', (c) => {
    vessel(c, 'shallow', { glaze: GLAZE.iron, wall: 'iron.0', dy: -1 }, () => {
      riceMound(c, 7.5, 7.5, 5.6, 2.6, ['straw.1', 'straw.2', 'straw.3', 'paper.4'], 'straw.2');
      stamp(c, 3, 5, `
        ..a...a..
        a...b...a
        ..a..a.b.
        .b..a....
      `, { a: 'vermilion.2', b: 'leaf.4' });
    });
    stamp(c, 12, 4, `
      ..ab
      .ab.
      ab..
    `, { a: 'wood.4', b: 'wood.2' });
  }),

  // festival: rice folded with the year's first tea leaves
  dish('first_flush_rice', (c) => {
    vessel(c, 'rice', { glaze: GLAZE.jade, band: [12, 'paper.4', 'paper.2'] }, () => {
      riceMound(c, 8, 8, 5.4, 3.6);
      stamp(c, 4, 5, `
        ...a...b..
        .b...a...a
        a..b...b..
        ..a..b....
      `, { a: 'tea.4', b: 'tea.2' });
    });
    leaf(c, 9, 6, 13, 2, 3, ['tea.1', 'tea.2', 'tea.4', 'tea.5']);
  }),

  // rice and pickles rolled in perilla leaves: three rolls on a long plate, cut ends showing
  dish('perilla_rice_rolls', (c) => {
    vessel(c, 'platter', { glaze: GLAZE.cream });
    for (const x of [1, 5, 9]) {
      stamp(c, x, 7, `
        .aab.
        abbbc
        bdedc
        bdddc
        .ccc.
      `, { a: 'leaf.4', b: 'leaf.3', c: 'leaf.1', d: 'snow.2', e: x === 5 ? 'vermilion.2' : 'straw.3' });
    }
  }),

  // rice balls rubbed with miso and toasted, firm enough to survive a day in a pack, on a leaf
  dish('miso_rice_balls', (c) => {
    leaf(c, 1, 13, 15, 8, 6, ['bamboo.0', 'bamboo.1', 'bamboo.2', 'bamboo.3'], { rib: false });
    dome(c, 5.5, 8.5, 4, 3.8, ['earth.2', 'earth.3', 'earth.4', 'earth.5']);
    dome(c, 10.5, 9, 3.8, 3.6, ['earth.2', 'earth.3', 'earth.4', 'earth.5']);
    stamp(c, 3, 6, `
      .ab......
      a.c...ab.
      ......a.c
    `, { a: 'clay.1', b: 'clay.2', c: 'earth.2' });
  }),

  // a little of every pickle on the shelf, around the rice like the spokes of a cartwheel
  dish('crock_shelf_plate', (c) => {
    vessel(c, 'plate', { glaze: GLAZE.indigo, dy: -1 }, () => {
      stamp(c, 2, 7, `
        ............
        ...aa..bb...
        .cc.sss..dd.
        ...sssss....
        .ee.sss.ff..
        ............
      `, { a: 'vermilion.2', b: 'straw.3', c: 'tea.3', d: 'plum.2', e: 'autumn.4', f: 'moss.4', s: 'snow.2' });
    });
  }),
] satisfies SpriteSource[];
