/**
 * Brews: every tea drink is the SAME porcelain cup on a saucer, so the liquor colour carries the tea (pale jade green,
 * amber oolong, red-brown black, straw-pale white, near-black brick); blends float a tiny ingredient (jasmine, plum,
 * ginger coin, chrysanthemum, rice grains, citrus peel). Whisked tea is a wide bowl with froth and a whisk; butter tea
 * a wooden bowl. Infusions vary the vessel (clay mug, glass tumbler, wooden cup, small bowl) so herbs read apart
 * from teas.
 */
import type { SpriteSource } from '@/core/art';
import type { Ink, PixelCanvas } from '@/art/kit';
import { GLAZE, LIQUOR, dish, front, stamp, stampIn, steam, vessel, type Inks } from './lib';

/** The tea cup: porcelain with an indigo foot line, on its saucer. */
function teacup(c: PixelCanvas, liquor: Inks, float?: (c: PixelCanvas) => void): void {
  vessel(c, 'cup', { glaze: GLAZE.porcelain, wall: 'mist.0', band: [10, 'indigo.3', 'indigo.2'], liquid: liquor }, (c) => float?.(c));
}

/** A glass tumbler: liquor seen through the glass, a lit streak, beads of water optional. */
function tumbler(c: PixelCanvas, liquor: Inks, o: { level?: number; beads?: boolean } = {}): void {
  const lv = o.level ?? 5;
  stamp(c, 0, 0, `
    ................
    ................
    ................
    ...gggggggggh...
    ...g.......gh...
    ...g.......gh...
    ...g.......gh...
    ...g.......gh...
    ...g.......gh...
    ...g.......gh...
    ...g.......gh...
    ...g.......gh...
    ....g.....gh....
    ....hhhhhhhh....
    ................
    ................
  `, { g: 'mist.3', h: 'mist.1' });
  for (let y = 4; y <= 12; y++) {
    const x0 = y === 12 ? 5 : 4, x1 = y === 12 ? 10 : 11;
    for (let x = x0; x <= x1; x++) {
      if (y < lv) c.set(x, y, x === x0 ? 'snow.3' : 'mist.4');
      else if (y === lv) c.set(x, y, liquor[3]);
      else c.set(x, y, x === x0 + 1 ? liquor[3] : x >= x1 - 1 ? liquor[0] : y > 10 ? liquor[1] : liquor[2]);
    }
  }
  if (o.beads) for (const [x, y] of [[3, 7], [12, 9], [3, 11], [12, 5]] as const) c.set(x, y, 'snow.3');
}

/** A clay mug with a loop handle on the right. */
function mug(c: PixelCanvas, glaze: Inks, liquor: Inks, float?: (c: PixelCanvas) => void): void {
  stamp(c, 11, 6, `
    .ab.
    b..c
    b..c
    .cc.
  `, { a: glaze[3], b: glaze[2], c: glaze[0] });
  vessel(c, 'cup', { glaze, wall: glaze[0], liquid: liquor }, (c) => float?.(c));
  // no saucer: clear the saucer rows and close the base
  for (let y = 11; y <= 13; y++) for (let x = 0; x < 16; x++) c.set(x, y, 0);
  stamp(c, 3, 11, `
    .2222111.
    ..11110..
  `, { 2: glaze[1], 1: glaze[0], 0: glaze[0] });
}

const dot = (x: number, y: number, ink: Ink) => (c: PixelCanvas) => c.set(x, y, ink);

export default [
  dish('brewed_green_tea', (c) => teacup(c, LIQUOR.green, (c) => { c.set(9, 6, 'tea.1'); })),
  dish('brewed_oolong_tea', (c) => teacup(c, LIQUOR.oolong, (c) => {
    stamp(c, 8, 5, `
      ab
    `, { a: 'tea.2', b: 'tea.1' });
  })),
  dish('brewed_black_tea', (c) => teacup(c, LIQUOR.black)),
  dish('brewed_white_tea', (c) => teacup(c, LIQUOR.white, dot(8, 6, 'mist.2'))),
  dish('brewed_dark_brick_tea', (c) => teacup(c, LIQUOR.brick)),

  // whisked tea: a wide tea bowl of bright green froth, the bamboo whisk resting at the side
  dish('brewed_powdered_tea', (c) => {
    vessel(c, 'shallow', { glaze: GLAZE.tenmoku, wall: 'earth.1', liquid: LIQUOR.powdered }, (c, m) => {
      stampIn(c, m, 2, 6, `
        ...ab.ba....
        ..a.bab.ba..
        ...ba.ab....
        ............
      `, { a: 'tea.5', b: 'tea.4' });
    });
    front(c, 10, 0, `
      ..aab
      .abab
      .baba
      ..ab.
      ..ab.
      ...b.
    `, { a: 'bamboo.4', b: 'bamboo.2' }, 'bamboo.0');
  }),

  // blends: base liquor + a tiny floating ingredient
  dish('brewed_jasmine_green_tea', (c) => teacup(c, LIQUOR.green, (c) => {
    stamp(c, 7, 5, `
      .a.
      aba
      .a.
    `, { a: 'snow.3', b: 'straw.4' });
  })),
  dish('brewed_plum_oolong', (c) => teacup(c, LIQUOR.oolong, (c) => {
    stamp(c, 7, 5, `
      ab.
      bbc
    `, { a: 'bamboo.4', b: 'bamboo.3', c: 'bamboo.1' });
  })),
  dish('brewed_ginger_black_tea', (c) => teacup(c, LIQUOR.black, (c) => {
    stamp(c, 7, 5, `
      .ab.
      abbc
    `, { a: 'straw.4', b: 'straw.3', c: 'straw.1' });
  })),
  dish('brewed_chrysanthemum_white_tea', (c) => teacup(c, LIQUOR.white, (c) => {
    stamp(c, 6, 4, `
      .a.a.
      abcba
      .aba.
    `, { a: 'straw.4', b: 'straw.3', c: 'autumn.4' });
  })),
  dish('brewed_toasted_rice_tea', (c) => teacup(c, LIQUOR.green, (c) => {
    stamp(c, 5, 5, `
      a..b.a
      .b..a.
    `, { a: 'earth.4', b: 'straw.3' });
  })),
  dish('brewed_sunfruit_black_tea', (c) => teacup(c, LIQUOR.black, (c) => {
    stamp(c, 7, 5, `
      .ab
      abb
    `, { a: 'autumn.5', b: 'autumn.4' });
    c.set(5, 5, 'straw.4');
  })),

  // black tea churned with butter and salt, a lamp-lit sheen, in a turned wooden bowl
  dish('butter_tea', (c) => {
    vessel(c, 'rice', { glaze: GLAZE.wood, wall: 'wood.1', liquid: LIQUOR.butter, dy: -2 }, (c, m) => {
      stampIn(c, m, 3, 6, `
        .aa.......
        ...bb.....
      `, { a: 'snow.3', b: 'straw.4' });
    });
    // small stand ring
    stamp(c, 4, 13, `
      .aaaaaab
    `, { a: 'wood.2', b: 'wood.1' });
  }),

  // infusions
  // drowsy silver brew of chrysanthemum and lullmoth dust, sparkles in a porcelain cup
  dish('lullmoth_tea', (c) => teacup(c, LIQUOR.silver, (c) => {
    stamp(c, 5, 5, `
      a...b.
      ..b..a
    `, { a: 'snow.3', b: 'plum.4' });
  })),

  // toasted buckwheat steeped nutty brown, in a rough clay mug with grains floating
  dish('roasted_buckwheat_tea', (c) => mug(c, GLAZE.clay, LIQUOR.buckwheat, (c) => {
    stamp(c, 5, 5, `
      a..a..
      ...a.a
    `, { a: 'earth.5' });
  })),

  // brookmint steeped and cooled: a glass tumbler with a mint sprig
  dish('brookmint_infusion', (c) => {
    tumbler(c, LIQUOR.mint, { level: 5 });
    stamp(c, 7, 1, `
      .ab
      abc
      .d.
      .d.
    `, { a: 'tea.5', b: 'tea.4', c: 'tea.2', d: 'tea.1' });
  }),

  // resinous green brew in a wooden cup with a thyme sprig
  dish('goatsthyme_infusion', (c) => {
    mug(c, GLAZE.paleWood, LIQUOR.thyme);
    stamp(c, 4, 1, `
      a.a.
      .ab.
      a.b.
      ..b.
    `, { a: 'moss.4', b: 'moss.2' });
  }),

  // a bitter yellow tisane in a small slate-glazed bowl
  dish('wardwort_tisane', (c) => {
    vessel(c, 'rice', { glaze: GLAZE.slate, wall: 'slate.0', liquid: LIQUOR.yellow, dy: -1 }, (c, m) => {
      stampIn(c, m, 3, 7, `
        ..ab..
        ...b..
      `, { a: 'leaf.4', b: 'leaf.2' });
    });
  }),

  // ruby-red thornhip infusion in a glass cup
  dish('thornhip_infusion', (c) => {
    tumbler(c, LIQUOR.ruby, { level: 6 });
    stamp(c, 6, 5, `
      .ab
      abc
    `, { a: 'vermilion.4', b: 'vermilion.3', c: 'vermilion.1' });
  }),

  // cold lemony cooler beaded with water like the leaves it came from
  dish('mist_sorrel_cooler', (c) => {
    tumbler(c, LIQUOR.lemon, { level: 5, beads: true });
    stamp(c, 8, 2, `
      .ab
      abc
      bc.
    `, { a: 'leaf.5', b: 'leaf.4', c: 'leaf.2' });
  }),

  // a deep purple cordial in a little stemmed cup
  dish('hushberry_cordial', (c) => {
    stamp(c, 0, 0, `
      ................
      ................
      ................
      ....aaaaaaab....
      ...awwwwwwwwb...
      ...a~~~~~~~~b...
      ...aa~~~~~~bb...
      ....aaabbbbb....
      .....aabbbb.....
      .......ab.......
      .......ab.......
      .......ab.......
      .....aaabbb.....
      ....cccccccc....
      ................
      ................
    `, { a: 'mist.4', b: 'mist.2', c: 'mist.1', w: 'mist.0', '~': 'plum.2' });
    stamp(c, 4, 5, `
      .bbbbbb.
      abbbbbbb
      .aaa....
    `, { a: 'plum.3', b: 'plum.1' });
    c.set(6, 6, 'plum.4');
    for (let x = 5; x <= 10; x++) c.set(x, 7, x < 8 ? 'plum.2' : 'plum.1');
  }),

  // a faintly luminous green tea: fingertips glow for hours (firefly glow in the liquor)
  dish('glimmerfern_night_tea', (c) => teacup(c, LIQUOR.glow, (c) => {
    stamp(c, 5, 5, `
      .a..b.
      ...a..
    `, { a: 'firefly.2', b: 'spirit.3' });
  })),

  // a single steam-grown orchid opened in hot water, in a glass cup
  dish('kettle_orchid_steep', (c) => {
    tumbler(c, ['water.3', 'water.4', 'water.5', 'snow.3'], { level: 6 });
    stamp(c, 5, 3, `
      .a.a..
      abcba.
      .bdb..
      ..e...
    `, { a: 'blossom.5', b: 'blossom.4', c: 'blossom.2', d: 'straw.4', e: 'leaf.3' });
  }, (c) => steam(c, 9, 2, 2)),
] satisfies SpriteSource[];
