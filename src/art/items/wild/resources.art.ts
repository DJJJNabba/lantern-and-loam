/**
 * Canonical resources (src/content/items/wild_resources.ts): the humble staples players see most — kept chunky,
 * high-contrast and instantly readable at 1x.
 */
import type { SpriteSource } from '@/core/art';
import { leafShape } from '@/art/kit';
import { blob, dots, dotsOn, hash, oval, path, poly, stroke, wicon } from './lib';

export default [
  wicon('item.wood', (c) => {
    // a split log lying diagonally: bark along the top, pale split face below, end grain at the near (left) end
    const log = stroke([[4.5, 10.5], [11.5, 5]], 6.2);
    blob(c, log, ['wood.0', 'wood.1', 'wood.2', 'wood.3']);
    // split face: lighter wedge along the lower edge
    log.each((x, y) => { const s = (x - 4.5) * 0.62 - (y - 10.5) * -0.79; if (s > 4.2 && s < 7) c.set(x, y, (x + y) % 4 === 0 ? 'wood.4' : 'wood.3'); });
    // end grain
    const end = oval(4.3, 10.2, 2.9, 2.9);
    blob(c, end, ['wood.3', 'wood.4', 'wood.5'], { bias: 0.2 });
    path(c, [[3, 9], [4, 9], [5, 10], [5, 11], [4, 11], [3, 10]], 'wood.3');
    dots(c, 'wood.2', [4, 10]);
    // bark stripes
    path(c, [[6, 6], [8, 5]], 'wood.0'); path(c, [[9, 4], [11, 3]], 'wood.0'); path(c, [[8, 7], [10, 6]], 'wood.1');
    dots(c, 'wood.5', [2, 9]);
  }),
  wicon('item.hardwood', (c) => {
    // a dense squared block: lit top, darker front, tight rings on the end
    const top = poly([[2, 6], [8, 3], [14, 5.5], [8, 8.5]]);
    c.paintMask(top, (x, y) => ((x + 2 * y) % 5 === 0 ? 'clay.1' : 'wood.3'));
    const front = poly([[2, 6], [8, 8.5], [8, 14], [2, 11.5]]);
    c.paintMask(front, (x, y) => (y % 3 === 0 ? 'wood.1' : 'wood.2'));
    const side = poly([[8, 8.5], [14, 5.5], [14, 11], [8, 14]]);
    c.paintMask(side, 'wood.1');
    // end rings on the right face
    path(c, [[10, 9], [11, 8], [12, 8], [12, 9], [11, 10], [10, 10]], 'clay.1');
    dots(c, 'wood.0', [11, 9]);
    path(c, [[9, 9], [9, 11], [10, 12], [12, 11], [13, 9]], 'wood.0');
    c.line(2, 6, 8, 8, 'wood.4'); c.line(8, 8, 14, 5, 'wood.2');
    dots(c, 'wood.5', [6, 4], [7, 4]);
  }),
  wicon('item.stone', (c) => {
    const rock = poly([[2, 10], [3, 6], [6, 3.5], [11, 3.5], [14, 7], [13.5, 12], [9, 13.8], [4, 13.2]]);
    rock.each((x, y) => {
      const top = y < 8 - (x > 10 ? (x - 10) * 0.6 : 0);
      c.set(x, y, top ? (x < 8 ? 'stone.4' : 'stone.3') : x < 6 ? 'stone.3' : x < 11 ? 'stone.2' : 'stone.1');
    });
    c.line(3, 8, 13, 8, 'stone.3');
    c.line(4, 8, 11, 8, 'stone.4');
    path(c, [[9, 9], [10, 11], [9, 12]], 'stone.1');
    dots(c, 'stone.5', [5, 5], [6, 4]);
    dots(c, 'moss.3', [11, 4]);
  }),
  wicon('item.fiber', (c) => {
    // a green twist: two hanks of grass wrung together, loose blades at each end
    const a = stroke([[3, 12], [6, 9], [9, 7], [12, 4]], 2.6), b = stroke([[3, 9], [6, 10], [9, 6], [12, 6]], 2);
    blob(c, a.union(b), ['grass.1', 'grass.2', 'grass.3', 'grass.4', 'grass.5']);
    for (const [x, y] of [[5, 10], [7, 8], [9, 7], [11, 5]] as const) c.set(x, y, 'grass.1');
    path(c, [[12, 4], [13, 2], [14, 1]], 'grass.4'); path(c, [[12, 5], [14, 4]], 'grass.3'); path(c, [[11, 3], [11, 1]], 'grass.3');
    path(c, [[3, 12], [1, 14]], 'grass.3'); path(c, [[3, 11], [1, 11]], 'grass.2'); path(c, [[4, 13], [4, 14]], 'grass.2');
    dots(c, 'grass.5', [6, 8]);
  }),
  wicon('item.clay', (c) => {
    const lump = poly([[2, 11], [3, 7], [6, 4.5], [10, 4.5], [13.5, 7], [14, 11.5], [11, 13.6], [5, 13.6]]);
    blob(c, lump, ['clay.0', 'clay.1', 'clay.2', 'clay.3']);
    // a thumbprint: small dish with whorl
    c.paintMask(oval(8.6, 8.4, 2.2, 1.6), 'clay.1');
    path(c, [[8, 8], [9, 8], [10, 9]], 'clay.0');
    dots(c, 'clay.3', [7, 9]);
    dots(c, 'vermilion.4', [5, 6]);
  }),
  wicon('item.bamboo', (c) => {
    // a green-gold cane, diagonal, with knuckled nodes and one cut end showing it is hollow
    const cane = stroke([[3, 13], [13, 3]], 3.6);
    blob(c, cane, ['bamboo.0', 'bamboo.1', 'bamboo.2', 'bamboo.3', 'bamboo.4']);
    for (const t of [0.3, 0.62]) {
      const x = 3 + 10 * t, y = 13 - 10 * t;
      path(c, [[Math.round(x - 1.5), Math.round(y - 1.5)], [Math.round(x - 0.5), Math.round(y - 0.5)], [Math.round(x + 0.5), Math.round(y + 0.5)], [Math.round(x + 1.5), Math.round(y + 1.5)]], 'bamboo.0');
      dots(c, 'bamboo.4', [Math.round(x - 1.5), Math.round(y - 2.5)]);
    }
    // hollow cut end
    dots(c, 'straw.4', [13, 2], [14, 3], [12, 2]); dots(c, 'bamboo.0', [13, 3]);
    leafShape(c, 9, 7, 13, 9.5, 2.2, { ramp: 'bamboo', steps: [1, 2, 3, 4], vein: false });
  }),
  wicon('item.resin', (c) => {
    // an amber bead of pine resin (unlit: straw/autumn, not the emissive amber), a bubble and a speck of bark
    const drop = oval(8, 9.4, 4.4, 4.2).union(poly([[6, 7], [8, 1.5], [10, 7]]));
    blob(c, drop, ['autumn.2', 'autumn.3', 'autumn.4', 'straw.3', 'straw.4']);
    dots(c, 'straw.4', [6, 7], [6, 8]); dots(c, 'white', [7, 6]);
    dots(c, 'autumn.2', [10, 11], [9, 12]);
    dots(c, 'wood.1', [9, 9]);
  }),
  wicon('item.coal', (c) => {
    const lump = poly([[2, 10], [4, 5.5], [8, 3], [12, 4.5], [14, 8.5], [12.5, 12.5], [7, 14], [3, 13]]);
    lump.each((x, y) => {
      const facet = (x * 0.8 + y * 1.1) % 5;
      c.set(x, y, y < 7 && x < 9 ? 'ink.2' : facet < 1 ? 'ink.2' : x + y > 18 ? 'ink.0' : 'ink.1');
    });
    path(c, [[4, 8], [8, 7], [11, 9]], 'ink.0');
    // glitter
    dots(c, 'slate.4', [5, 6], [10, 6], [7, 11]); dots(c, 'white', [6, 5]); dots(c, 'plum.3', [12, 9]);
  }),
  wicon('item.sap', (c) => {
    // a little birch-bark cup brimming with clear sap
    const cup = poly([[2.5, 6], [13.5, 6], [12.4, 12], [10.6, 13.6], [5.4, 13.6], [3.6, 12]]);
    blob(c, cup, ['paper.1', 'paper.2', 'paper.3', 'paper.4']);
    // birch bark dashes
    for (const [x, y] of [[3, 8], [4, 8], [4, 11], [5, 11], [12, 10]] as const) c.set(x, y, 'ink.2');
    c.paintMask(oval(8, 6, 5.6, 1.6), (x) => (x < 7 ? 'sky.3' : x < 10 ? 'sky.2' : 'sky.1'));
    dots(c, 'white', [5, 6]);
    // a drop falling in
    dots(c, 'sky.2', [9, 2], [9, 3]); dots(c, 'white', [9, 2]);
  }),
  wicon('item.reed', (c) => {
    // three hollow reed stalks, one with a feathery plume; cut ends at the bottom
    for (const [x0, x1, k] of [[4, 6, 'bamboo.2'], [7, 8, 'bamboo.3'], [10, 9, 'bamboo.1']] as const) {
      c.line(x0, 14, x1, 3, k); c.line(x0 + 1, 14, x1 + 1, 3, k === 'bamboo.3' ? 'bamboo.4' : 'bamboo.2');
    }
    dots(c, 'straw.3', [4, 14], [7, 14], [10, 14]); dots(c, 'straw.1', [5, 14], [8, 14], [11, 14]);
    blob(c, oval(9.4, 2.6, 1.8, 2.4, 0.3), ['earth.2', 'earth.3', 'earth.4', 'earth.5']);
    leafShape(c, 6, 9, 1.5, 3, 2.2, { ramp: 'bamboo', steps: [1, 2, 3, 4], vein: false });
    dots(c, 'bamboo.0', [7, 9], [10, 7]);
  }),
  wicon('item.moss', (c) => {
    // a soft cushion: a lumpy mound of tufts, damp and dark underneath
    const mound = oval(8, 9.6, 6.4, 4).union(oval(5.6, 7.6, 3, 2.6)).union(oval(10.4, 7.2, 3.2, 2.8));
    blob(c, mound, ['moss.1', 'moss.2', 'moss.3', 'moss.4', 'moss.5']);
    mound.shrink(1).each((x, y) => { if (hash(x, y, 81) > 0.78) c.set(x, y, 'moss.2'); else if (hash(x, y, 82) > 0.9) c.set(x, y, 'moss.5'); });
    c.hline(3, 12, 13, 'earth.1'); c.hline(4, 11, 12, 'moss.1');
    dotsOn(c, 'moss.5', [5, 6], [9, 5]);
    dots(c, 'sky.2', [13, 11]);
  }),
] satisfies SpriteSource[];

