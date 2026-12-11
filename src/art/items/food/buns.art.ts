/**
 * Buns and dumplings: steamed buns in round bamboo steamers, torn buns showing fillings, crescent dumplings.
 */
import type { SpriteSource } from '@/core/art';
import { GLAZE, dish, front, stamp, steam, steamer, vessel, type Inks } from './lib';
import type { PixelCanvas } from '@/art/kit';

const WHITE: Inks = ['paper.2', 'paper.3', 'paper.4', 'snow.3'];

/** A pleated bun 7 wide x 5 tall at (x, y); `pleat` = twist colour at the crown. */
function bun(c: PixelCanvas, x: number, y: number, inks: Inks = WHITE, pleat?: string, edge = 'paper.0'): void {
  front(c, x, y, `
    ..dcd..
    .cddcb.
    cdddcbb
    bccccba
    .bbbaa.
  `, { a: inks[0], b: inks[1], c: inks[2], d: inks[3] }, edge);
  if (pleat) { c.set(x + 3, y + 1, pleat); c.set(x + 2, y, pleat); c.set(x + 4, y + 1, pleat); }
}

/** A crescent dumpling with a crimped top edge, 7 x 4 at (x, y). */
function crescent(c: PixelCanvas, x: number, y: number, inks: Inks = WHITE, base?: string, edge = 'paper.0'): void {
  front(c, x, y, `
    ..ddd..
    .dcdcd.
    cdcccbb
    .bbbba.
  `, { a: inks[0], b: inks[1], c: inks[2], d: inks[3] }, edge);
  if (base) { c.set(x + 1, y + 3, base); c.set(x + 2, y + 3, base); c.set(x + 3, y + 3, base); c.set(x + 4, y + 3, base); }
}

export default [
  // steamed buns of miso and frost leek, nine pleats like a flower, in a bamboo steamer
  dish('kettle_buns', (c) => {
    steamer(c, { cy: 7, h: 5 }, (c) => {
      bun(c, 1, 3, WHITE, 'paper.2');
      bun(c, 8, 3, WHITE, 'paper.2');
      bun(c, 4, 5, WHITE, 'paper.2');
    });
  }, (c) => steam(c, 7, 2, 3)),

  // pillowy buns, one torn open: scrambled egg and wild leek inside
  dish('leek_egg_buns', (c) => {
    steamer(c, { cy: 8, h: 4 }, (c) => {
      bun(c, 7, 3);
      // the torn half: white shell around yellow egg and green leek
      stamp(c, 1, 4, `
        ..dddd..
        .dsyygd.
        csyygyyb
        bsgyyysb
        .bbbbba.
      `, { a: 'paper.2', b: 'paper.3', c: 'paper.4', d: 'snow.3', s: 'paper.4', y: 'straw.4', g: 'leaf.3' });
    });
  }),

  // white buns, one broken to show the dark glossy bean filling; a red dot on each crown
  dish('sweet_bean_buns', (c) => {
    vessel(c, 'plate', { glaze: GLAZE.celadon });
    bun(c, 7, 5);
    stamp(c, 1, 6, `
      ..dddd..
      .dkkkkd.
      ckkjkkkb
      bkkkkkkb
      .bbbbba.
    `, { a: 'paper.2', b: 'paper.3', c: 'paper.4', d: 'snow.3', k: 'plum.0', j: 'plum.2' });
    c.set(10, 5, 'vermilion.2');
  }),

  // buns stained brown where the cedar-cap juices soaked in, on a bamboo leaf
  dish('cedar_cap_buns', (c) => {
    steamer(c, { cy: 7, h: 5 }, (c) => {
      const B: Inks = ['earth.3', 'paper.1', 'paper.3', 'paper.4'];
      bun(c, 1, 3, B, 'earth.3');
      bun(c, 8, 3, B, 'earth.3');
      bun(c, 4, 5, B, 'earth.3');
      c.set(3, 6, 'earth.2'); c.set(11, 5, 'earth.2'); c.set(6, 8, 'earth.2');
    });
  }),

  // squash-dyed buns the colour of a harvest moon
  dish('golden_squash_buns', (c) => {
    steamer(c, { cy: 7, h: 5 }, (c) => {
      const G: Inks = ['autumn.3', 'autumn.4', 'straw.3', 'straw.4'];
      bun(c, 1, 3, G, 'autumn.3');
      bun(c, 8, 3, G, 'autumn.3');
      bun(c, 4, 5, G, 'autumn.3');
    });
  }),

  // crescent dumplings with crimped edges, bottoms fried crisp, on a dark plate
  dish('pleated_leek_dumplings', (c) => {
    vessel(c, 'plate', { glaze: GLAZE.tenmoku, dy: -1 });
    crescent(c, 1, 7, WHITE, 'straw.2');
    crescent(c, 8, 7, WHITE, 'straw.2');
    crescent(c, 4, 9, WHITE, 'earth.4');
    c.set(12, 12, 'leaf.4'); c.set(13, 12, 'leaf.2');
  }),

  // thin-skinned dumplings, the pink shrimp curled inside showing through, in a steamer
  dish('glass_shrimp_dumplings', (c) => {
    steamer(c, { cy: 7, h: 5 }, (c) => {
      const G: Inks = ['mist.1', 'mist.2', 'mist.4', 'snow.3'];
      for (const [x, y] of [[1, 3], [8, 3], [4, 5]] as const) {
        bun(c, x, y, G);
        stamp(c, x + 2, y + 2, `
          ab
          bb
        `, { a: 'blossom.3', b: 'blossom.2' });
      }
    });
  }),

  // plump cabbage dumplings, the way the Pantry has made them for decades: a heap on a plate
  dish('mistheart_dumplings', (c) => {
    vessel(c, 'plate', { glaze: GLAZE.porcelain, dy: -1 });
    crescent(c, 1, 8);
    crescent(c, 8, 8);
    crescent(c, 4, 5);
    stamp(c, 6, 11, `
      ab..
      .ab.
    `, { a: 'tea.4', b: 'tea.2' });
  }),

  // festival: pale pink rice dumplings dyed with blossom, three on a stick on a dish
  dish('mistblossom_dumplings', (c) => {
    vessel(c, 'plate', { glaze: GLAZE.jade, dy: 0 });
    const P: Inks = ['blossom.2', 'blossom.3', 'blossom.4', 'blossom.5'];
    for (const [x, y] of [[2, 6], [6, 4], [9, 8]] as const) {
      stamp(c, x, y, `
        .cdd.
        cdddc
        bcccb
        .bba.
      `, { a: P[0], b: P[1], c: P[2], d: P[3] });
    }
    stamp(c, 6, 9, `
      a.
      .b
    `, { a: 'blossom.5', b: 'leaf.3' });
  }),
] satisfies SpriteSource[];
