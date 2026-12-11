/**
 * Fish and river dishes, plus skewers: grilled fish on sticks, whole fish on a leaf, salt crust, smoked trout on a
 * cedar plank, glazed carp steaks, hung smelt, fried loaches, chili crab, mushroom and tofu skewers.
 * Fish face left (head up-left) like the raw fish icons in items/wild.
 */
import type { SpriteSource } from '@/core/art';
import { GLAZE, dish, front, leaf, skewer, stamp, steam, vessel } from './lib';

/** Grilled skin: lit, mid, shade, dark, char. */
const SKIN = { a: 'straw.3', b: 'earth.4', c: 'earth.3', d: 'earth.2', k: 'wood.0', e: 'ink.0', g: 'snow.3' };

export default [
  // two little fish curled on green sticks, skins blistered
  dish('stick_grilled_fish', (c) => {
    stamp(c, 0, 0, `
      ................
      ...s.......s....
      ..abb.....abb...
      .aebc....aebc...
      .abbcd...abbcd..
      ..bkcd....bkcd..
      ..bbcd....bbcd..
      ..bckd....bckd..
      ..bccd....bccd..
      ...cd......cd...
      ..dtdd....dtdd..
      .d.t.d...d.t.d..
      ...s.......s....
      ...t.......t....
      ...t.......t....
      ................
    `, { ...SKIN, s: 'tea.4', t: 'tea.2' });
  }),

  // a river fish grilled whole on a leaf with a smear of something sour
  dish('herons_share', (c) => {
    leaf(c, 1, 14, 15, 5, 8, ['leaf.1', 'leaf.2', 'leaf.3', 'leaf.4'], { rib: false });
    stamp(c, 1, 4, `
      ...abbbb....d..
      .abebbbbbcc.ddd
      abbbbkbbbcccdd.
      .bbcccbkccddddd
      ..cddddddd...d.
    `, { ...SKIN });
    stamp(c, 4, 10, `
      .yy.
      yzzy
    `, { y: 'bamboo.4', z: 'bamboo.3' });
  }),

  // a big fish baked in a shell of spring salt, cracked open with a puff of steam
  dish('salt_crust_fish', (c) => {
    vessel(c, 'platter', { glaze: GLAZE.slate });
    stamp(c, 1, 5, `
      ...abbbbb.....
      .abbbbbbbbb.cc
      abbbbkrrrbbccc
      bbbbkrpprbbcc.
      .bcccccccbb.cc
      ..ccccccc.....
    `, { a: 'snow.3', b: 'mist.4', c: 'mist.2', k: 'mist.0', r: 'blossom.3', p: 'blossom.4' });
    c.set(3, 7, 'ink.1');
  }, (c) => steam(c, 8, 4, 3)),

  // trout smoked over cedar until its skin turns copper, laid on a cedar plank
  dish('cedar_smoked_trout', (c) => {
    stamp(c, 0, 9, `
      ..............a.
      .abbbbbbbbbbbbbc
      abbbbbbbbbbbbbcd
      cccccccccccccdd.
      .dddddddddddd...
    `, { a: 'wood.3', b: 'wood.3', c: 'wood.2', d: 'wood.1' });
    stamp(c, 1, 4, `
      ...abbbbb.....
      .abebbbbbbcc.dd
      abbbbbbbbccdddd
      .bccccccccdd.dd
      ..dddddddd.....
    `, { a: 'copper.3', b: 'copper.2', c: 'copper.1', d: 'copper.0', e: 'ink.0' });
    stamp(c, 3, 6, `
      ...d.d.d
    `, { d: 'copper.1' });
  }),

  // thick carp steaks under a miso glaze blistered brown, on a plate with a pickled ginger slip
  dish('miso_glazed_carp', (c) => {
    vessel(c, 'plate', { glaze: GLAZE.cream, dy: -1 });
    front(c, 2, 6, `
      .abbbbc.
      abbkbbcd
      abbbbkcd
      cccccccd
      .ddddd..
    `, { a: 'straw.3', b: 'earth.4', c: 'earth.3', d: 'earth.2', k: 'earth.1' }, 'paper.0');
    front(c, 7, 7, `
      .abbbbc.
      abkbbbcd
      abbbkbcd
      cccccccd
      .ddddd..
    `, { a: 'straw.3', b: 'earth.4', c: 'earth.3', d: 'earth.2', k: 'earth.1' }, 'earth.1');
    c.set(12, 12, 'blossom.3'); c.set(13, 12, 'blossom.2');
  }),

  // salted smelt dried on a string in the winter wind, hard and silver
  dish('hung_smelt', (c) => {
    stamp(c, 0, 0, `
      ................
      .r............r.
      ..rr.......rrr..
      ..q.rrrqrrr..q..
      .ddd...q....ddd.
      ..b...ddd....b..
      .abc...b....abc.
      .abc..abc...abc.
      .abc..abc...abc.
      .bbc..abc...bbc.
      .bec..bbc...bec.
      ..c...bec....c..
      .......c........
      ................
    `, { r: 'straw.2', q: 'straw.1', a: 'snow.3', b: 'silver.3', c: 'silver.1', d: 'silver.2', e: 'ink.0' });
  }),

  // tiny fish fried whole in rice flour, a heap on a paper sheet
  dish('crisp_loaches', (c) => {
    stamp(c, 0, 8, `
      ..aaaaaaaaaaa...
      .abbbbbbbbbbbb..
      abbbbbbbbbbbbbc.
      .bbbbbbbbbbbbcc.
      ..cccccccccccc..
    `, { a: 'paper.4', b: 'paper.3', c: 'paper.2' });
    const F = { a: 'straw.4', b: 'straw.3', c: 'straw.2', d: 'straw.1', e: 'ink.0' };
    front(c, 1, 6, `
      .abbbcc.d
      aebbbccdd
      .ccccd..d
    `, F, 'straw.1');
    front(c, 6, 4, `
      .abbbcc.d
      aebbbccdd
      .ccccd..d
    `, F, 'straw.1');
    front(c, 5, 8, `
      .abbbcc.d
      aebbbccdd
      .ccccd..d
    `, F, 'straw.1');
  }),

  // bank crabs smashed and tossed in ember paste, a claw held up
  dish('chili_bank_crab', (c) => {
    vessel(c, 'plate', { glaze: GLAZE.porcelain, dy: -1 });
    stamp(c, 1, 2, `
      ..ab.........
      .abb.........
      .bc..ab......
      ..ccbbc......
      ....abbbbc...
      ...abbbbbbc.k
      .k.bbkbbbbcc.
      ..ccbbbbccc..
      ...k.cccc.k..
    `, { a: 'vermilion.3', b: 'vermilion.2', c: 'vermilion.1', k: 'autumn.4' });
    stamp(c, 10, 2, `
      .g.
      g.h
      .h.
    `, { g: 'leaf.4', h: 'leaf.2' });
  }),

  // mushroom caps threaded on bamboo and seared until they weep dark juice
  dish('mushroom_skewers', (c) => {
    skewer(c, 2, 14, 13, 3);
    for (const [x, y] of [[8, 2], [5, 5], [2, 8]] as const) {
      front(c, x, y, `
        .abbc.
        abbbcc
        gggggh
        ..ee..
      `, { a: 'earth.4', b: 'earth.3', c: 'earth.2', g: 'paper.3', h: 'paper.1', e: 'paper.4' }, 'earth.0');
    }
  }),

  // tofu planks painted with miso, toasted until the glaze bubbles, on two sticks
  dish('miso_tofu_skewers', (c) => {
    skewer(c, 3, 15, 6, 1);
    skewer(c, 9, 15, 12, 1);
    for (const [x, y] of [[2, 2], [8, 2], [2, 8], [8, 8]] as const) {
      front(c, x, y, `
        .aaab
        abkbc
        bbbkc
        ccccd
        ppppq
      `, { a: 'straw.3', b: 'earth.4', c: 'earth.3', d: 'earth.2', k: 'earth.1', p: 'paper.4', q: 'paper.2' }, 'earth.1');
    }
  }),
] satisfies SpriteSource[];
