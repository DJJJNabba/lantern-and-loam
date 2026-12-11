/**
 * Bait and tackle (src/content/items/wild_fishing.ts). Kesh carves the floats, so they are painted like little
 * lacquered toys; bait comes in leaf twists, tins and pots.
 */
import type { SpriteSource } from '@/core/art';
import { type PixelCanvas, blob, dots, dotsOn, hash, oval, path, pix, poly, sym, wicon } from './lib';
import { shadeCylinder } from '@/art/kit';

/** Small lidded tin/pot in ¾ view: body cylinder + elliptical top. */
function pot(c: PixelCanvas, x: number, y: number, w: number, h: number, ramp: string, from: number, to: number): void {
  shadeCylinder(c, x, y + 1, w, h, { ramp, from, to });
  c.paintMask(oval(x + w / 2, y + 1, w / 2, 1.6), `${ramp}.${to}`);
}

const DARK = { V: 'v', v: 'u', u: 'U', w: 'W', W: 'x', k: 'K', K: 'L', i: 'j', s: 't' };

export default [
  // ------------------------------------------------------------------ bait
  wicon('item.loam_worms', (c) => {
    // a twist of damp leaf, folded into a cone, worms spilling from the mouth
    const leaf = poly([[3, 7], [12, 5], [13, 7.5], [9, 12], [6.5, 14.5], [5.5, 13]]);
    blob(c, leaf, ['leaf.0', 'leaf.1', 'leaf.2', 'leaf.3']);
    path(c, [[5, 8], [7, 10], [7, 13]], 'leaf.1');
    path(c, [[3, 7], [6, 6], [9, 6], [12, 5]], 'leaf.3');
    path(c, [[3, 6], [3, 5], [2, 4], [3, 3], [4, 3]], ['blossom.3', 'blossom.4']);
    path(c, [[5, 6], [6, 5], [6, 4], [7, 3], [8, 4], [9, 4]], ['blossom.3', 'blossom.4', 'blossom.2']);
    path(c, [[9, 5], [10, 4], [11, 3], [12, 3], [13, 2]], ['blossom.2', 'blossom.3']);
    dots(c, 'blossom.5', [7, 3], [2, 4]);
    dots(c, 'earth.2', [10, 7], [11, 6]);
  }),
  wicon('item.bran_ball', (c) => {
    const ball = oval(8, 8.6, 5.4, 5.2);
    blob(c, ball, ['straw.0', 'straw.1', 'paper.1', 'paper.2', 'paper.3']);
    ball.shrink(1).each((x, y) => { if (hash(x, y, 41) > 0.8) c.set(x, y, hash(x, y, 42) > 0.5 ? 'wood.3' : 'straw.1'); });
    dots(c, 'paper.4', [5, 6], [6, 5]);
    // a little cloud of bran drifting off it
    dots(c, 'mist.2', [13, 3], [14, 4], [12, 2]);
  }),
  wicon('item.hopper_bait', (c) => {
    pot(c, 3, 7, 10, 6, 'iron', 0, 3);
    c.hline(3, 12, 8, 'iron.1');
    dotsOn(c, 'iron.0', [6, 7], [8, 7], [10, 7]);
    // a grasshopper ticking on the lid
    const hop = oval(8, 5, 3, 1.3, -0.2);
    blob(c, hop, ['tea.1', 'tea.2', 'tea.3', 'tea.4']);
    path(c, [[9, 4], [11, 2], [12, 4]], 'tea.2');
    path(c, [[5, 4], [4, 2]], 'tea.3');
    dots(c, 'ink.0', [5, 5]);
  }),
  wicon('item.glowmoss_bait', (c) => {
    const ball = oval(8, 8.6, 5.2, 5);
    blob(c, ball, ['clay.0', 'clay.1', 'clay.2', 'clay.3']);
    // glow-moss rolled in: soft spirit patches shining through
    ball.shrink(1).each((x, y) => { if (hash(x, y, 43) > 0.72) c.set(x, y, 'spirit.1'); });
    dots(c, 'spirit.2', [6, 6], [7, 7], [10, 9], [8, 11]);
    dots(c, 'spirit.3', [6, 5], [10, 8]);
  }),
  wicon('item.dewcap_paste', (c) => {
    // a little glazed pot of grey paste beaded with cold dew
    pot(c, 3, 7, 10, 6, 'slate', 1, 4);
    c.paintMask(oval(8, 8, 4.2, 1.2), 'stone.4');
    dots(c, 'stone.3', [6, 8], [9, 8]);
    dots(c, 'snow.3', [5, 7], [8, 7]);
    dots(c, 'spirit.3', [11, 7]);
    // a dollop on top with beads
    blob(c, oval(8, 5.6, 3, 1.8), ['stone.2', 'stone.3', 'stone.4', 'stone.5']);
    dots(c, 'spirit.2', [7, 5]); dots(c, 'snow.3', [9, 4]);
  }),
  wicon('item.sinker_dough', (c) => {
    const lump = poly([[3, 9], [5, 5], [9, 4], [12, 6], [13, 10], [11, 13], [6, 13.5], [3.5, 12]]);
    blob(c, lump, ['earth.0', 'earth.1', 'earth.2', 'stone.3']);
    // a pebble pressed into it and an oily sheen
    blob(c, oval(9.6, 9.6, 1.8, 1.4), ['stone.1', 'stone.2', 'stone.3', 'stone.4']);
    dots(c, 'plum.3', [6, 6]); dots(c, 'sky.2', [7, 6]);
    dotsOn(c, 'earth.1', [5, 10], [7, 12]);
  }),

  // ------------------------------------------------------------------ tackle
  pix('item.cork_float', sym(`
    ...w
    ...v
    ...s
    ..Vv
    .Vvv
    Vvvv
    wwww
    Wwww
    vvvv
    kkkk
    .kkk
    ..kk
    ...s
    ...s
  `, DARK, true), { V: 'vermilion.4', v: 'vermilion.3', u: 'vermilion.2', U: 'vermilion.1', w: 'paper.4', W: 'paper.3', x: 'paper.2', k: 'wood.4', K: 'wood.3', L: 'wood.2', s: 'wood.2', t: 'wood.1' }, {
    post: (c) => { dots(c, 'snow.3', [6, 5]); dots(c, 'vermilion.1', [6, 9], [7, 9]); },
  }),
  pix('item.heron_quill_float', `
    ............ww
    ...........wWw
    ..........wWx.
    .........WWx..
    ........vVu...
    .......WWx....
    ......WWx.....
    .....iij......
    ....WWx.......
    ...WWx........
    ..xxx.........
    .tt...........
    t.............
  `, { w: 'snow.3', W: 'mist.2', x: 'mist.0', v: 'vermilion.3', V: 'vermilion.4', u: 'vermilion.1', i: 'indigo.3', j: 'indigo.1', t: 'wood.2' }),
  wicon('item.bell_float', (c) => {
    // painted float on top (indigo cap, cream belly), a brass bell hanging beneath
    c.vline(8, 1, 2, 'wood.2');
    const body = oval(8, 6, 3.6, 3.4);
    blob(c, body, ['paper.1', 'paper.2', 'paper.3', 'paper.4']);
    body.each((x, y) => { if (y < 5) c.set(x, y, x < 7 ? 'indigo.3' : x < 10 ? 'indigo.2' : 'indigo.1'); });
    c.hline(5, 11, 5, 'vermilion.2'); c.set(5, 5, 'vermilion.3');
    c.vline(8, 9, 10, 'straw.1');
    const bell = poly([[6, 14], [6.6, 11.5], [8, 10.5], [9.6, 11.5], [10.2, 14]]);
    blob(c, bell, ['straw.0', 'straw.1', 'straw.2', 'straw.3', 'straw.4']);
    c.hline(6, 10, 13, 'straw.1'); dots(c, 'straw.0', [8, 14]);
    dots(c, 'snow.3', [6, 4], [7, 12]);
  }),
  wicon('item.split_sinker', (c) => {
    const bead = oval(8, 8.2, 4, 3.8);
    blob(c, bead, ['iron.0', 'iron.1', 'iron.2', 'iron.3']);
    // the pinched split the line runs through
    path(c, [[5, 7], [6, 8], [7, 8], [8, 8], [9, 9], [10, 9], [11, 10]], 'iron.0');
    dots(c, 'iron.3', [6, 5], [7, 5]); dots(c, 'snow.3', [6, 6]);
  }, (c) => {
    // fine line, drawn after the outline so it stays 1 px
    path(c, [[1, 3], [2, 4], [3, 5], [4, 6]], 'paper.2');
    path(c, [[12, 11], [13, 12], [13, 13], [14, 14]], 'paper.2');
  }),
  wicon('item.silk_leader', (c) => {
    // silk wound on a little carved winding card
    const card = poly([[3, 2], [13, 2], [13, 4], [11, 5], [11, 11], [13, 12], [13, 14], [3, 14], [3, 12], [5, 11], [5, 5], [3, 4]]);
    blob(c, card, ['wood.1', 'wood.2', 'wood.3', 'wood.4']);
    for (let y = 5; y <= 11; y++) c.hline(5, 11, y, y % 2 ? 'paper.3' : y < 8 ? 'paper.4' : 'paper.2');
    c.vline(4, 5, 11, 'paper.1');
    // loose end with a tiny knot
    path(c, [[11, 7], [12, 8], [13, 8], [14, 9], [14, 10]], 'paper.3');
    dots(c, 'paper.4', [6, 5], [7, 5]);
  }),
  wicon('item.brass_spinner', (c) => {
    dots(c, 'iron.2', [4, 5]);
    dots(c, 'vermilion.3', [5, 6]);
    // the curled blade
    const blade = oval(8.6, 8.4, 3.6, 2.2, 0.8);
    blob(c, blade, ['straw.0', 'straw.1', 'straw.2', 'straw.3', 'straw.4']);
    path(c, [[7, 9], [8, 10], [9, 10]], 'straw.1');
    dots(c, 'snow.3', [7, 7]);
    // treble hook
    path(c, [[11, 11], [12, 12], [12, 13], [13, 14], [14, 13]], 'iron.1');
    dots(c, 'iron.3', [11, 11]);
  }, (c) => path(c, [[1, 2], [2, 3], [3, 4]], 'paper.2')),
  pix('item.red_cord_knot', `
    .....vvu.....
    .....v.u.....
    .....vvu.....
    ..vvv.v.vvu..
    .vV.vvvvv.u..
    .vV.vsVsv.u..
    ..vvvVvVvuu..
    ....vvsvu....
    ...vv.v.uu...
    ...vV.v.uu...
    ....vvvuu....
    ......g......
    .....vvu.....
    .....vvu.....
  `, { V: 'vermilion.4', v: 'vermilion.3', u: 'vermilion.1', g: 'straw.3', s: 'vermilion.2' }, {
    post: (c) => {
      // the tassel below the bead is dark from many dunkings
      for (let x = 0; x < 16; x++) for (let y = 14; y < 16; y++) if (c.get(x, y)) c.set(x, y, x < 8 ? 'vermilion.1' : 'vermilion.0');
    },
    after: (c) => { c.set(6, 15, 'vermilion.0'); c.set(8, 15, 'vermilion.0'); },
  }),
] satisfies SpriteSource[];

