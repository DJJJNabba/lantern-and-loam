/**
 * Tree products (src/content/items/wild_trees.ts): cones, keys, catkins, nuts, seeds and the tapped goods
 * (syrup, balm). Seeds read as seeds; tapped goods read as containers so they sit apart in a busy inventory.
 */
import type { SpriteSource } from '@/core/art';
import { leafShape, shadeCylinder } from '@/art/kit';
import { blob, dots, dotsOn, oval, path, pix, poly, stroke, sym, wicon } from './lib';

export default [
  wicon('item.cedar_cone', (c) => {
    // small, tight and round: a little barrel of shield-shaped scales in a brick pattern, a sprig of flat foliage
    leafShape(c, 9, 4, 14, 1.5, 3, { ramp: 'cedar', steps: [1, 2, 3, 4] });
    const cone = oval(7.4, 9, 4.2, 4.4);
    blob(c, cone, ['earth.0', 'earth.1', 'earth.2', 'earth.3', 'earth.4']);
    cone.shrink(1).each((x, y) => {
      const bx = (x + (Math.floor(y / 2) % 2) * 1.5) % 3, by = y % 2;
      if (by === 1 && bx < 1) c.set(x, y, 'earth.0');
      else if (by === 0 && bx < 1 && x < 8) c.set(x, y, 'earth.5');
    });
    c.set(9, 4, 'wood.2'); c.set(8, 5, 'wood.2');
  }),
  wicon('item.pine_cone', (c) => {
    // a long cone, broad below and tapering to the tip, its open woody scales spiralling as a diamond lattice: each
    // scale a lit lip (upper-left) over a dark gap (lower-right) — unlike the cedar cone's brick rows
    const cone = oval(7.6, 9.6, 4.3, 4.6, 0.2).union(oval(8.2, 5.4, 2.8, 3.6, 0.3));
    blob(c, cone, ['wood.0', 'wood.1', 'wood.2', 'wood.3', 'wood.4']);
    cone.shrink(1).each((x, y) => {
      const u = ((x + y) % 3 + 3) % 3, v = ((x - y + 30) % 3 + 3) % 3;
      if (u === 2 || v === 2) c.set(x, y, u === 2 && v === 2 ? 'wood.0' : 'wood.1');
      else if (u === 0 && v === 0) c.set(x, y, x + y < 17 ? 'wood.5' : 'wood.3');
    });
    path(c, [[7, 14], [7, 15]], 'wood.1');
  }),
  wicon('item.maple_key', (c) => {
    // a paired winged seed: two seed bulbs at the join, veined wings spreading in a V
    leafShape(c, 7, 10, 1.6, 3.2, 4, { ramp: 'autumn', steps: [2, 3, 4, 5] });
    leafShape(c, 9, 10, 14.4, 4.6, 4, { ramp: 'autumn', steps: [1, 2, 3, 4] });
    blob(c, oval(6.8, 10.8, 1.8, 1.6), ['wood.1', 'wood.2', 'wood.3', 'wood.4']);
    blob(c, oval(9.4, 10.8, 1.8, 1.6), ['wood.1', 'wood.2', 'wood.3', 'wood.4']);
    path(c, [[8, 12], [8, 13], [8, 14]], 'wood.2');
  }),
  pix('item.birch_catkin', `
    ...........ll.
    tttttttttttll.
    ....ab....ll..
    ....bc.....l..
    ...abc........
    ...bcd........
    ...abc..ab....
    ....bcd.bc....
    ....abc.bcd...
    ....bcd.abc...
    .....bc..bcd..
    .....abd.abc..
    ......bc..bd..
    .......d......
  `, { a: 'straw.3', b: 'straw.2', c: 'earth.3', d: 'earth.2', t: 'wood.1', l: 'leaf.3' }, {
    // tiny scale bands, and pollen like gold dust
    post: (c) => { for (let y = 4; y < 14; y += 2) for (let x = 3; x < 12; x++) if (c.get(x, y) === c.get(4, 5)) c.set(x, y, 'straw.1'); },
    after: (c) => dots(c, 'straw.4', [2, 9], [7, 14], [12, 13], [2, 13]),
  }),
  wicon('item.mistblossom_seed', (c) => {
    // a pearl-grey pit with a seam, always beaded with a cool drop
    const pit = oval(8, 8.6, 4.6, 5.4, 0.25);
    blob(c, pit, ['mist.0', 'mist.1', 'mist.2', 'mist.3', 'mist.4']);
    path(c, [[9, 4], [10, 6], [10, 9], [9, 12]], 'mist.0');
    dots(c, 'blossom.4', [6, 6]);
    dots(c, 'snow.3', [5, 6]);
    dots(c, 'spirit.2', [6, 11]); dots(c, 'spirit.3', [6, 10]);
  }),
  wicon('item.bamboo_rhizome', (c) => {
    // a knuckled pale root cutting, green buds pushing from each joint, roots trailing
    const root = stroke([[2, 11], [6, 9.5], [10, 9.5], [14, 7.5]], 3.4);
    blob(c, root, ['paper.1', 'paper.2', 'paper.3', 'paper.4']);
    for (const x of [5, 9, 12]) { c.vline(x, 8, 11, 'paper.0'); }
    for (const [x, y] of [[6, 7], [10, 7], [13, 5]] as const) { dots(c, 'bamboo.3', [x, y]); dots(c, 'bamboo.4', [x, y - 1]); dots(c, 'bamboo.2', [x + 1, y]); }
    path(c, [[4, 12], [3, 14]], 'paper.1'); path(c, [[8, 11], [8, 13], [9, 14]], 'paper.1'); path(c, [[11, 11], [12, 13]], 'paper.1');
  }),
  wicon('item.wild_chestnut', (c) => {
    // half an open prickly burr behind, the glossy nut in front with its pale base
    const burr = oval(10.4, 6.4, 4, 3.4);
    blob(c, burr, ['bamboo.0', 'bamboo.1', 'bamboo.2', 'bamboo.3']);
    for (const [x, y] of [[7, 3], [9, 2], [11, 2], [13, 3], [14, 5], [14, 7]] as const) c.set(x, y, 'bamboo.3');
    c.paintMask(oval(10.4, 7, 2.6, 2), 'paper.2');
    const nut = poly([[2, 11], [3.5, 7.5], [6.5, 6], [9.5, 8], [10.5, 11.5], [8.5, 14], [4, 14]]);
    blob(c, nut, ['wood.0', 'wood.1', 'wood.2', 'wood.3', 'wood.4']);
    nut.each((x, y) => { if (y >= 13) c.set(x, y, 'paper.2'); });
    c.hline(3, 9, 12, 'wood.1');
    dots(c, 'white', [5, 8]); dots(c, 'wood.5', [4, 9]);
    path(c, [[6, 6], [6, 5]], 'paper.2');
  }),
  wicon('item.pine_nut', (c) => {
    // a little heap of pale buttery kernels beside a cracked dark shell
    const shell = oval(11, 4.6, 2.4, 1.8, -0.6);
    blob(c, shell, ['earth.0', 'earth.1', 'earth.2', 'earth.3']);
    dots(c, 'earth.0', [10, 5], [11, 4]);
    for (const [x, y, a] of [[3.6, 8.4, -0.5], [8.4, 9.2, 0.35], [5.4, 12.6, 1.3], [11.2, 12.6, -0.2]] as const) {
      const k = oval(x, y, 1.3, 2.2, a);
      blob(c, k, ['straw.1', 'paper.2', 'paper.3', 'paper.4']);
    }
    dots(c, 'straw.2', [4, 11], [9, 12]);
  }),
  wicon('item.goldfan_nut', (c) => {
    // soft yellow husk, split to show the green kernel
    const husk = oval(8, 8.6, 5.4, 5);
    blob(c, husk, ['straw.1', 'straw.2', 'straw.3', 'straw.4']);
    const split = poly([[8, 4.5], [11.5, 7], [11, 11.5], [8, 13], [9, 9]]);
    c.paintMask(split, 'straw.0');
    blob(c, oval(9.6, 9, 1.6, 2.6), ['tea.1', 'tea.2', 'tea.3', 'tea.4']);
    path(c, [[8, 3], [8, 2], [9, 1]], 'wood.2');
    dots(c, 'paper.4', [5, 6]);
    dotsOn(c, 'straw.1', [4, 10], [6, 12]);
  }),
  wicon('item.maple_syrup', (c) => {
    // a glass jar of dark amber syrup, paper lid tied with cord, a slow drip down the side
    const jar = poly([[3.5, 5], [12.5, 5], [13.5, 8], [13.5, 12], [12, 14], [4, 14], [2.5, 12], [2.5, 8]]);
    blob(c, jar, ['autumn.0', 'autumn.1', 'autumn.2', 'autumn.3']);
    jar.each((x, y) => { if (y < 7) c.set(x, y, 'sky.2'); });
    shadeCylinder(c, 4, 2, 8, 3, { ramp: 'paper', from: 1, to: 4 });
    c.hline(3, 12, 4, 'straw.2'); c.set(3, 4, 'straw.3');
    dots(c, 'white', [4, 8]); dots(c, 'autumn.4', [4, 9], [4, 10]);
    dots(c, 'autumn.3', [12, 6], [12, 7]);
    // a little maple-leaf label
    dots(c, 'paper.4', [8, 10], [7, 10], [9, 10], [8, 9], [8, 11]); dots(c, 'vermilion.2', [8, 10]);
  }),
  wicon('item.cedar_balm', (c) => {
    // a little round cedar-wood box, lid tipped back, golden gum glistening inside
    shadeCylinder(c, 2, 8, 12, 5, { ramp: 'wood', from: 1, to: 4 });
    c.paintMask(oval(8, 8, 6, 2), 'wood.2');
    c.paintMask(oval(8, 8, 5, 1.4), 'straw.3');
    dots(c, 'straw.4', [5, 7], [6, 7]); dots(c, 'white', [5, 7]); dots(c, 'straw.2', [10, 8], [11, 8]);
    // lid leaning behind
    const lid = oval(9.6, 4, 5, 2.4, -0.25);
    blob(c, lid, ['wood.1', 'wood.2', 'wood.3', 'wood.4']);
    c.paintMask(oval(9.6, 3.8, 2, 0.9, -0.25), 'cedar.3');
    c.hline(2, 13, 11, 'wood.1');
  }),
  wicon('item.mistblossom_petal', (c) => {
    // one notched petal, curled at the tip, with the dewdrop that never rolls off
    const petal = poly([[3, 13], [2.5, 8], [4.5, 4], [8, 2], [11, 2.2], [13.5, 4], [12, 7], [9, 10.5], [5.5, 13.5]]).subtract(poly([[11, 2], [12.5, 2], [12, 4.5]]));
    blob(c, petal, ['blossom.2', 'blossom.3', 'blossom.4', 'blossom.5']);
    path(c, [[4, 12], [6, 9], [8, 6], [10, 4]], 'blossom.3');
    dots(c, 'blossom.5', [4, 6], [5, 5]);
    blob(c, oval(7.6, 9.4, 1.6, 1.6), ['sky.1', 'sky.2', 'sky.3', 'snow.3']);
    dots(c, 'spirit.3', [7, 9]);
  }),
  pix('item.goldfan_leaf', sym(`
    ..aaab.
    .aaabbb
    aaabbbb
    aabbbbb
    .abbbbb
    ..abbbb
    ...abbb
    ....abb
    .....ab
    ......s
    ......s
    ......s
  `, { a: 'b', b: 'c' }, true), { a: 'straw.4', b: 'straw.3', c: 'straw.2', s: 'straw.1' }, {
    post: (c) => {
      // fan veins radiating from the stalk; a soft notch in the rim
      for (const [x, y] of [[4, 4], [5, 6], [6, 8], [10, 4], [9, 6], [8, 8], [7, 5]] as const) c.set(x, y, 'straw.2');
      dots(c, 'straw.1', [7, 3]);
    },
  }),
] satisfies SpriteSource[];
