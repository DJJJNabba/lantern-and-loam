/**
 * Sweets and cakes: rice cakes, candied chestnuts, honeycomb pastries, jelly, persimmon cake, nine-dot honey cakes,
 * chilled cloudmelon, sesame brittle and the firefly-vigil leaf parcels.
 */
import type { SpriteSource } from '@/core/art';
import { GLAZE, dish, front, stamp, stampIn, vessel } from './lib';

export default [
  // pillowy rice cakes dusted with flour on a board, one pulled into a long thread
  dish('rice_cakes', (c) => {
    stamp(c, 0, 10, `
      ..abbbbbbbbbbb..
      .abbbbbbbbbbbbc.
      .cccccccccccccd.
      ..dddddddddddd..
    `, { a: 'wood.4', b: 'wood.3', c: 'wood.2', d: 'wood.1' });
    const W = { a: 'snow.3', b: 'paper.4', c: 'paper.3', d: 'paper.2', f: 'snow.2' };
    front(c, 1, 6, `
      .afb.
      abbbc
      bbbcd
      .ddd.
    `, W, 'paper.1');
    front(c, 9, 6, `
      .afb.
      abbbc
      bbbcd
      .ddd.
    `, W, 'paper.1');
    front(c, 5, 8, `
      .afb.
      abbbc
      bbbcd
      .ddd.
    `, W, 'paper.1');
    // a dusting of flour on the board
    c.set(2, 11, 'snow.3'); c.set(12, 12, 'snow.3'); c.set(13, 11, 'paper.4');
  }),

  // chestnuts in a hard honey glaze that shatters like thin amber glass, in a paper cone
  dish('candied_chestnuts', (c) => {
    stamp(c, 0, 0, `
      ................
      ................
      ................
      ................
      ................
      ................
      .aaabbbbbbbbbbc.
      ..abbbbbbbbbcc..
      ...bbbbbbbbcc...
      ....bbbbbbcc....
      .....bbbbcc.....
      ......bbcc......
      .......cc.......
      ................
    `, { a: 'paper.4', b: 'paper.3', c: 'paper.1' });
    const N = { a: 'straw.4', b: 'autumn.4', c: 'autumn.3', d: 'earth.2', g: 'snow.3' };
    for (const [x, y] of [[2, 3], [7, 2], [5, 4], [10, 4]] as const) {
      front(c, x, y, `
        .gb.
        abbc
        bccd
        .dd.
      `, N, 'earth.1');
    }
  }),

  // flaky pastries leaking honey from every fold
  dish('honeycomb_pastries', (c) => {
    vessel(c, 'plate', { glaze: GLAZE.paleWood, dy: 0 });
    const P = { a: 'paper.4', b: 'straw.4', c: 'straw.3', d: 'straw.2', e: 'earth.3', h: 'autumn.4', i: 'autumn.3' };
    front(c, 1, 5, `
      ..abb..
      .abhbc.
      abcbccd
      bchccde
      .dhdde.
      ..i....
    `, P, 'earth.2');
    front(c, 7, 4, `
      ..abb..
      .abbhc.
      abcbccd
      bcchcde
      .ddhde.
      ....i..
    `, P, 'earth.2');
  }),

  // a wobbling red jelly set in a teacup
  dish('berry_jelly', (c) => {
    vessel(c, 'cup', { glaze: GLAZE.cream, liquid: ['vermilion.1', 'vermilion.2', 'vermilion.3', 'blossom.4'] }, (c, m) => {
      stampIn(c, m, 4, 5, `
        ........
        ..a.....
        .....bb.
      `, { a: 'snow.3', b: 'plum.1' });
    });
    // dome of jelly rising out of the cup
    stamp(c, 4, 3, `
      .abbbb.
      abbbbbc
    `, { a: 'blossom.4', b: 'vermilion.3', c: 'vermilion.2' });
    c.set(5, 3, 'snow.3');
  }),

  // a dense orange cake, one slice cut out
  dish('persimmon_cake', (c) => {
    stamp(c, 0, 0, `
      ................
      ................
      ................
      ................
      .....aaaabbb....
      ...aabbbbbbbbc..
      ..abbbbbbbbbbcc.
      ..ddddddddd.bcc.
      ..eeeeeeeee.ecc.
      ..efefefeff.fec.
      ..eeeeeeeee.eec.
      ..ggggggggg.ggg.
      ...hhhhhhhhhhh..
      ................
    `, { a: 'autumn.5', b: 'autumn.4', c: 'autumn.3', d: 'straw.4', e: 'autumn.4', f: 'straw.3', g: 'autumn.2', h: 'autumn.1' });
    c.set(6, 4, 'leaf.3'); c.set(7, 4, 'leaf.4'); c.set(7, 3, 'wood.1');
  }),

  // small honey cakes pressed with nine dots in a ring, each dot a tiny well of glaze
  dish('nine_dot_honey_cakes', (c) => {
    vessel(c, 'plate', { glaze: GLAZE.indigo });
    stamp(c, 3, 2, `
      ...abbb...
      .abbbbbbc.
      abbdbdbbcc
      abdbbbdbcc
      abbbebbbcc
      abdbbbdbcc
      .bbdbdbcc.
      .cbbbbccc.
      ..ffffff..
    `, { a: 'straw.4', b: 'straw.3', c: 'straw.2', d: 'autumn.4', e: 'autumn.3', f: 'earth.2' });
  }),

  // cloudmelon cooled in the river, cut into cold wedges on a leaf
  dish('chilled_cloudmelon', (c) => {
    // a bed of ice chips in a shallow blue bowl
    vessel(c, 'shallow', { glaze: GLAZE.indigo, liquid: ['sky.1', 'sky.2', 'sky.3', 'snow.3'] }, (c, m) => {
      stampIn(c, m, 2, 6, `
        .ab..ab.a.b.
        b.ab.b.ab.ab
        .ba.ab..b.a.
      `, { a: 'snow.3', b: 'sky.3' });
    });
    // two wedges of pale green flesh standing on the ice, netted grey-white rind underneath
    const F = { a: 'tea.5', b: 'tea.4', c: 'tea.3', s: 'paper.3', r: 'mist.3', q: 'mist.1' };
    front(c, 2, 2, `
      a.....
      aa....
      aba...
      abba..
      absba.
      abbbba
      rrrrrq
    `, F, 'tea.1');
    front(c, 7, 3, `
      .....a
      ....aa
      ...aba
      ..absb
      .abbbb
      abbbbc
      rrrrqq
    `, F, 'tea.1');
  }),

  // a shard of syrup-glass packed with seeds
  dish('sesame_brittle', (c) => {
    stamp(c, 0, 0, `
      ................
      ................
      ................
      ...ab...........
      ..abbbb.........
      ..abpbbbbc......
      .abbbbpbbbcc....
      .abpbbbbbpbcc...
      ..bbbbpbbbbbccd.
      ..cbpbbbbpbbcdd.
      ...ccbbbpbbcdd..
      .....cccbbcdd...
      ........cddd....
      ................
    `, { a: 'straw.4', b: 'straw.3', c: 'straw.2', d: 'straw.1', p: 'paper.4' });
    c.set(4, 6, 'snow.3');
  }),

  // festival: sweet rice cakes tied in mulberry leaves with grass string
  dish('firefly_parcels', (c) => {
    const L = { a: 'leaf.4', b: 'leaf.3', c: 'leaf.2', d: 'leaf.1', s: 'straw.4', t: 'straw.2' };
    front(c, 1, 6, `
      ..ab...
      .abbs..
      abbsbc.
      bbsbbcd
      .tbccd.
      ..cdd..
    `, L, 'leaf.0');
    front(c, 7, 3, `
      ..ab...
      .abbs..
      abbsbc.
      bbsbbcd
      .tbccd.
      ..cdd..
    `, L, 'leaf.0');
    front(c, 7, 8, `
      ..ab...
      .abbs..
      abbsbc.
      bbsbbcd
      .tbccd.
      ..cdd..
    `, L, 'leaf.0');
  }),
] satisfies SpriteSource[];
