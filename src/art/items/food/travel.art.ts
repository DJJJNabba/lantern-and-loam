/**
 * Travel food and snacks: toasted nuts in a paper twist, the delver's loaf, rice crackers, hot-spring eggs in a net
 * bag, tea-smoked eggs.
 */
import type { SpriteSource } from '@/core/art';
import { dish, egg, front, stamp } from './lib';
import { shadeBlob } from '@/art/kit';

export default [
  // a paper twist of nuts too hot to hold
  dish('hot_toasted_nuts', (c) => {
    stamp(c, 0, 0, `
      ................
      ................
      ................
      ................
      ...abbbbbbbbc...
      ...abbbbbbbcc...
      ....abbbbbbc....
      ....abbbbbcc....
      .....abbbbc.....
      .....abbbcc.....
      ......abbc......
      ......abcc......
      .......bc.......
      ........c.......
      ................
    `, { a: 'paper.4', b: 'paper.3', c: 'paper.1' });
    const N = { a: 'earth.5', b: 'earth.4', c: 'earth.3', d: 'earth.2' };
    for (const [x, y] of [[3, 2], [6, 1], [9, 2], [5, 3]] as const) {
      front(c, x, y, `
        .ab
        abc
        bcd
      `, N, 'earth.1');
    }
  }),

  // a dense black loaf heavy as a stone, studded with nuts and fruit
  dish('delvers_loaf', (c) => {
    stamp(c, 0, 0, `
      ................
      ................
      ................
      ................
      ......abbbb.....
      ....abbbbbbbc...
      ...abbbbbbbbbc..
      ..abbbbbbbbbbcc.
      ..bbbbbbbbbbbcd.
      ..cbbbbbbbbbccd.
      ..cccbbbbbbccdd.
      ...dccccccccdd..
      .....dddddddd...
      ................
    `, { a: 'earth.2', b: 'earth.1', c: 'earth.0', d: 'ink.1' });
    stamp(c, 3, 5, `
      ...n.....
      .r....n..
      .....r..n
      ..n......
      ......r..
    `, { n: 'straw.3', r: 'vermilion.1' });
    c.set(6, 4, 'earth.3'); c.set(7, 4, 'earth.3');
  }),

  // round soy-brushed crackers, a short stack and one standing up
  dish('rice_crackers', (c) => {
    const K = { a: 'straw.4', b: 'straw.3', c: 'autumn.3', d: 'earth.3', e: 'earth.2', s: 'earth.1' };
    // three round crackers fanned out, soy glaze pooled darker in the middle, a golden rim
    for (const [x, y] of [[1, 2], [7, 4], [3, 8]] as const) {
      front(c, x, y, `
        ..aabb..
        .abccbb.
        abcsdcbe
        abcddcbe
        .bccccbe
        ..beee..
      `, K, 'earth.1');
    }
  }),

  // eggs slow-cooked in a net bag in the hot spring
  dish('steamrest_eggs', (c) => {
    for (const [x, y] of [[5.5, 7.5], [10.5, 8], [8, 11]] as const) {
      const m = egg(x, y, 2.6, 3.1);
      shadeBlob(c, m, { ramp: ['paper.1', 'paper.2', 'paper.4', 'snow.3'], ambient: 0.3 });
    }
    // the net: a diamond mesh over the eggs, knotted at the top with a loop
    stamp(c, 0, 0, `
      ........ab......
      .......a..b.....
      ........ab......
      .......b..a.....
      ......b....a....
      .....b..a...a...
      ....b..a.a...a..
      ...a..a...a...a.
      ..a..a.....a..a.
      ...a..a...a..a..
      ....a..a.a..a...
      .....a..a..a....
      ......a...a.....
      .......a.a......
      ........a.......
    `, { a: 'straw.2', b: 'straw.1' });
  }),

  // eggs smoked over tea leaves until their shells crackle with brown veins; one peeled
  dish('tea_smoked_eggs', (c) => {
    const sh = egg(5.5, 8.5, 3.6, 4.4);
    shadeBlob(c, sh, { ramp: ['earth.1', 'earth.2', 'earth.3', 'earth.4'], ambient: 0.3 });
    stamp(c, 3, 5, `
      .a...
      ..a.a
      .a.a.
      a...a
      .a.a.
      ..a..
    `, { a: 'earth.0' });
    const pe = egg(10.5, 9.5, 3.4, 4.2);
    shadeBlob(c, pe, { ramp: ['earth.2', 'earth.3', 'paper.2', 'paper.3'], ambient: 0.3 });
    stamp(c, 9, 7, `
      .a..
      a.a.
      ...a
      .a..
    `, { a: 'earth.2' });
    c.set(9, 6, 'snow.3');
  }),
] satisfies SpriteSource[];
