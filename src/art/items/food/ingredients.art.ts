/**
 * Kitchen intermediates: noodles (raw bundles), tofu in its cedar press box, bun dough, broths, pounded rice, ember
 * paste. (Steamed rice lives in rice.art.ts.) Raw ingredients sit on boards or in work vessels, not on serving china,
 * so they read as "for cooking" next to the finished dishes.
 */
import type { SpriteSource } from '@/core/art';
import type { PixelCanvas } from '@/art/kit';
import { BROTH, GLAZE, dish, dome, front, stamp, stampIn, vessel } from './lib';

/** Cutting board (rows 10..13). */
function board(c: PixelCanvas): void {
  stamp(c, 0, 9, `
    ...aaaaaaaaaa...
    .aabbbbbbbbbbbc.
    abbbbbbbbbbbbbcc
    .cccccccccccccdd
    ..dddddddddddd..
  `, { a: 'wood.5', b: 'wood.4', c: 'wood.3', d: 'wood.2' });
}

export default [
  // grey-brown buckwheat noodles cut by hand, bundled, flour dust on the board
  dish('buckwheat_noodles', (c) => {
    board(c);
    stamp(c, 1, 3, `
      ..abababababa.
      .abababababab.
      abcbcbcbcbcbc.
      .bcbcbcbcbcbcd
      ..rrrsrrrrsrd.
      .bcbcbcbcbcbcd
      ..cdcdcdcdcd..
    `, { a: 'stone.5', b: 'earth.4', c: 'earth.3', d: 'earth.2', r: 'paper.4', s: 'vermilion.2' });
    c.set(2, 11, 'paper.4'); c.set(12, 11, 'paper.4'); c.set(13, 10, 'paper.3');
  }),

  // flat white rice noodles folded in a loose coil
  dish('rice_noodles', (c) => {
    board(c);
    stamp(c, 2, 3, `
      ..abbbbbbc..
      .abccccccbc.
      abcabbbbcdbc
      abcbcccdcdbd
      bccbccddccbd
      .bcdddddddd.
      ..cccccccc..
    `, { a: 'snow.3', b: 'snow.2', c: 'paper.3', d: 'paper.2' });
  }),

  // a trembling white block pressed in a cedar box
  dish('tofu', (c) => {
    vessel(c, 'box', { glaze: GLAZE.paleWood, wall: 'wood.2', liquid: BROTH.tofu }, () => {
      stamp(c, 3, 4, `
        .aaaaaaaab
        abbbbbbbbc
        bbbbbbbbbc
        bbbbbbbbcc
        cccccccccd
      `, { a: 'snow.3', b: 'paper.4', c: 'paper.3', d: 'paper.2' });
    });
  }),

  // a soft ball of dough with a thumb dent, in a wooden mixing bowl
  dish('bun_dough', (c) => {
    vessel(c, 'shallow', { glaze: GLAZE.wood, wall: 'wood.1' }, () => {
      dome(c, 8, 7, 5, 4, ['paper.2', 'paper.3', 'paper.4', 'snow.3']);
      stamp(c, 8, 5, `
        ab
        bc
      `, { a: 'paper.2', b: 'paper.3', c: 'paper.4' });
    });
    c.set(3, 4, 'paper.4'); c.set(12, 5, 'paper.4');
  }),

  // a dark clear broth in a lipped clay pitcher, smelling of the forest floor
  dish('mushroom_broth', (c) => {
    vessel(c, 'pot', { glaze: GLAZE.cream, wall: 'paper.1', liquid: BROTH.mushroom }, (c, m) => {
      stampIn(c, m, 2, 5, `
        .....ab.....
        ....abbc....
        ......dd....
      `, { a: 'earth.4', b: 'earth.3', c: 'earth.1', d: 'paper.3' });
    });
    stamp(c, 0, 12, `
      ...a111111110...
    `, { a: 'paper.1', 1: 'paper.1', 0: 'paper.0' });
    // a ladle handle
    stamp(c, 10, 0, `
      ...ab
      ..ab.
      .ab..
      ab...
    `, { a: 'wood.4', b: 'wood.2' });
  }),

  // pale stock from the ugliest little fish, a fishbone floating
  dish('fish_stock', (c) => {
    vessel(c, 'pot', { glaze: GLAZE.iron, wall: 'iron.0', liquid: BROTH.pale }, (c, m) => {
      stampIn(c, m, 2, 5, `
        ............
        .a.a.a.a.b..
        aaaaaaaaab..
        .a.a.a.a....
      `, { a: 'snow.3', b: 'mist.2' });
    });
    stamp(c, 0, 12, `
      ...a111111110...
    `, { a: 'iron.1', 1: 'iron.1', 0: 'iron.0' });
  }),

  // pearl rice beaten with a mallet into one stretchy mass, in a wooden mortar
  dish('pounded_rice', (c) => {
    vessel(c, 'pot', { glaze: GLAZE.wood, wall: 'wood.1', liquid: BROTH.rice }, () => {
      dome(c, 8, 6.5, 5, 2.8, ['mist.2', 'mist.4', 'snow.2', 'snow.3']);
    });
    stamp(c, 0, 12, `
      ...a111111110...
    `, { a: 'wood.2', 1: 'wood.2', 0: 'wood.1' });
    // mallet resting across
    front(c, 6, 0, `
      ......abb.
      .....abbbc
      ....ad.ccc
      ...ad..cc.
      ..ad......
      .ad.......
    `, { a: 'wood.4', b: 'wood.3', c: 'wood.2', d: 'wood.2' }, 'wood.1');
  }),

  // ground ember peppers in a little crock, its lid set aside
  dish('chili_paste', (c) => {
    vessel(c, 'rice', { glaze: GLAZE.brown, dy: -1 }, () => {
      dome(c, 8, 7.5, 5, 2.4, ['vermilion.0', 'vermilion.1', 'vermilion.2', 'vermilion.3']);
      stamp(c, 4, 6, `
        .a...a..
        ...a...a
      `, { a: 'autumn.4' });
    });
    // lid leaning on the right
    stamp(c, 10, 1, `
      .ab.
      abbc
      bccd
      .dd.
    `, { a: 'earth.4', b: 'earth.3', c: 'earth.2', d: 'earth.1' });
  }),
] satisfies SpriteSource[];
