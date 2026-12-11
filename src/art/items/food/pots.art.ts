/**
 * Shared pots: hotpots and pot-cooked rice in ear-lugged clay / iron pots (`pot` vessel, surface x 2..13, y 4..8).
 */
import type { SpriteSource } from '@/core/art';
import { BROTH, GLAZE, brazier, dish, potFoot, stamp, stampIn, steam, vessel } from './lib';

const TOFU = { t: 'snow.3', u: 'paper.4', v: 'paper.2' };

export default [
  // the shared pot: tofu, greens, mushrooms, bubbling in the middle of the table
  dish('ninefold_hotpot', (c) => {
    vessel(c, 'pot', { glaze: GLAZE.clay, wall: 'clay.0', liquid: BROTH.mushroom }, (c, m) => {
      stampIn(c, m, 2, 4, `
        ..tu..gg.ab.
        .tuv.ggh.bcd
        ..vv..hh..d.
        .ab.o..tu...
        ..d.....uv..
      `, { ...TOFU, g: 'leaf.4', h: 'leaf.2', a: 'earth.4', b: 'earth.3', c: 'earth.2', d: 'paper.2', o: 'earth.4' });
    });
    brazier(c);
  }, (c) => { steam(c, 5, 2, 3); steam(c, 10, 1, 2); }),

  // fish and daikon in a dented iron pot that has crossed the tarn a thousand times
  dish('ferryman_hotpot', (c) => {
    vessel(c, 'pot', { glaze: GLAZE.iron, wall: 'iron.0', liquid: BROTH.pale }, (c, m) => {
      stampIn(c, m, 2, 4, `
        .abbc..ddd..
        ..ccc.deeef.
        ..ddd..fff..
        .deeef...ab.
        ..fff.......
      `, { a: 'blossom.4', b: 'snow.2', c: 'blossom.2', d: 'snow.3', e: 'mist.3', f: 'mist.1' });
    });
    brazier(c);
    // the dent: a dark notch in the front belly and a scuff on the rim
    stamp(c, 9, 10, `
      ab
      .a
    `, { a: 'iron.0', b: 'iron.1' });
    c.set(4, 2, 'iron.1');
  }),

  // a red rolling boil with chilis and tofu; the windows sweat
  dish('ember_pot', (c) => {
    vessel(c, 'pot', { glaze: GLAZE.tenmoku, wall: 'ink.1', band: [10, 'earth.3', 'earth.1'], liquid: BROTH.red }, (c, m) => {
      stampIn(c, m, 2, 4, `
        ..o...ab....
        .tu..abb..o.
        .uv...b..tu.
        ....o.....uv
        ..ab.....o..
      `, { ...TOFU, a: 'vermilion.3', b: 'vermilion.1', o: 'autumn.4' });
    });
    brazier(c);
  }, (c) => { steam(c, 6, 2, 3); steam(c, 10, 1, 2); }),

  // festival: honey-glazed roots and chestnuts, sauce dark and sticky as sap
  dish('obens_pot', (c) => {
    vessel(c, 'pot', { glaze: GLAZE.brown, wall: 'earth.0', liquid: ['wood.0', 'wood.1', 'clay.0', 'autumn.3'] }, (c, m) => {
      stampIn(c, m, 2, 4, `
        .aab...ef...
        ..abb.efgh..
        .....ghhh.ab
        .ef....aab..
        .gh.........
      `, { a: 'autumn.4', b: 'autumn.2', e: 'earth.4', f: 'earth.3', g: 'earth.2', h: 'wood.1' });
    });
    brazier(c);
  }),

  // rice cooked in the pot with mushrooms, a crisp brown crust showing at the edge
  dish('mushroom_rice_pot', (c) => {
    vessel(c, 'pot', { glaze: GLAZE.slate, wall: 'earth.2', liquid: BROTH.rice }, (c, m) => {
      // crust ring along the back wall
      stampIn(c, m, 2, 4, `
        .kkkkkkkkkk.
        k..........k
      `, { k: 'earth.3' });
      stampIn(c, m, 2, 4, `
        ............
        ..ab....abc.
        .abbc..dde..
        ..dd.ab..d..
        ....abbc....
      `, { a: 'earth.4', b: 'earth.3', c: 'earth.1', d: 'paper.2', e: 'paper.1' });
    });
    potFoot(c, GLAZE.slate);
  }),

  // crayfish boiled red in a clay pot, shells clacking against the lid set aside
  dish('crayfish_pot', (c) => {
    vessel(c, 'pot', { glaze: GLAZE.clay, wall: 'clay.0', liquid: BROTH.clear }, (c, m) => {
      stampIn(c, m, 2, 4, `
        .a.ab...a...
        .bccd..bccd.
        ..ccde.bcc.e
        .e....b..d..
        ..bccd......
      `, { a: 'vermilion.1', b: 'vermilion.3', c: 'vermilion.2', d: 'vermilion.1', e: 'vermilion.0' });
    });
    potFoot(c, GLAZE.clay);
  }),
] satisfies SpriteSource[];
