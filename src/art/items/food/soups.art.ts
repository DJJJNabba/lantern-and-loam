/**
 * Soups, stews, porridges and hotpots. Deep bowls (`deep`), wide soup plates (`shallow`), ear-lugged clay pots
 * (`pot`). Toppings are stamped over the surface: deep/pot surface = x 2..13, y 4..8; shallow = x 2..13, y 6..9.
 */
import type { SpriteSource } from '@/core/art';
import { BROTH, GLAZE, dish, spoon, stamp, stampIn, steam, vessel } from './lib';

const TOFU = { t: 'snow.3', u: 'paper.4', v: 'paper.2' };

export default [
  // thin spring soup: radish rounds (white, pink rim) and peppery mustard greens, in a lacquered wooden bowl
  dish('radish_greens_soup', (c) => {
    vessel(c, 'shallow', { glaze: GLAZE.wood, wall: 'wood.1', liquid: BROTH.clear }, (c, m) => {
      stampIn(c, m, 2, 6, `
        ..ab...ff...
        .abcb.fgg.ab
        ..bb...g.abc
        ...ff.....b.
      `, { a: 'blossom.3', b: 'snow.2', c: 'snow.3', f: 'leaf.4', g: 'leaf.2' });
    });
  }),

  // miso swirling like weather seen from above, two tofu cubes, in a black lacquer bowl with a red interior
  dish('plain_miso_soup', (c) => {
    vessel(c, 'shallow', { glaze: GLAZE.blackLacquer, wall: 'vermilion.1', liquid: BROTH.miso }, (c, m) => {
      stampIn(c, m, 2, 6, `
        ..ss.....tu.
        .s..sss..uv.
        ..sss..s....
        .tu...ss....
      `, { s: 'earth.5', ...TOFU });
    });
  }),

  // velvet squash soup with a gold ring of melted butter spreading in the middle
  dish('hearth_squash_soup', (c) => {
    vessel(c, 'shallow', { glaze: GLAZE.cream, band: [11, 'earth.3', 'earth.2'], liquid: BROTH.squash }, (c, m) => {
      stampIn(c, m, 2, 6, `
        ....abba....
        ...ab..bc...
        ....bccc..d.
        ..........e.
      `, { a: 'straw.4', b: 'straw.3', c: 'straw.2', d: 'leaf.4', e: 'leaf.2' });
    });
    spoon(c, 8, 1);
  }),

  // clear winter broth, daikon rounds and wilting frostcress
  dish('snowroot_broth', (c) => {
    vessel(c, 'deep', { glaze: GLAZE.porcelain, wall: 'mist.0', band: [11, 'water.3', 'water.2'], liquid: BROTH.clear }, (c, m) => {
      stampIn(c, m, 2, 4, `
        ............
        ..abb...ff..
        .abbcb.fggf.
        ..bcc...gg..
        .....ab.....
      `, { a: 'snow.3', b: 'mist.4', c: 'mist.2', f: 'water.4', g: 'moss.3' });
    });
  }),

  // lotus-root rounds with lace holes floating in rosy bean broth
  dish('lotus_bean_soup', (c) => {
    vessel(c, 'deep', { glaze: GLAZE.celadon, band: [11, 'moss.4', 'moss.2'], liquid: BROTH.rosy }, (c, m) => {
      stampIn(c, m, 2, 4, `
        ............
        .abba..abba.
        abdbdbabdbdb
        .bbbb..bbbb.
        ...ee....e..
      `, { a: 'paper.4', b: 'paper.3', d: 'earth.3', e: 'clay.0' });
    });
  }),

  // frosty pale-blue rimecaps and daikon cubes in a dark clay pot
  dish('rimecap_stew', (c) => {
    vessel(c, 'pot', { glaze: GLAZE.clay, wall: 'clay.0', liquid: BROTH.mushroom }, (c, m) => {
      stampIn(c, m, 2, 3, `
        ...abb......
        ..abbbc.abc.
        ...dde.abbbc
        .tu..d..dde.
        .uv.......d.
        ......tu....
      `, { a: 'snow.3', b: 'mist.3', c: 'mist.1', d: 'paper.3', e: 'paper.1', ...TOFU });
    });
  }),

  // leek dumplings drifting in mushroom broth, their crisp skirts softening
  dish('dumpling_broth', (c) => {
    vessel(c, 'deep', { glaze: GLAZE.brown, band: [11, 'earth.4', 'earth.2'], liquid: BROTH.mushroom }, (c, m) => {
      stampIn(c, m, 2, 3, `
        ............
        ..abba......
        .abbbbc.abba
        ..cddc.abbbb
        ...g....cddc
        ....gf......
      `, { a: 'snow.3', b: 'paper.4', c: 'paper.2', d: 'straw.2', f: 'tea.4', g: 'tea.2' });
    });
    spoon(c, 8, 1);
  }),

  // blind cave fish in a broth with a faint blue shimmer (spirit glints glow when the lamp is low)
  dish('lamplit_cave_stew', (c) => {
    vessel(c, 'pot', { glaze: GLAZE.iron, wall: 'iron.0', liquid: BROTH.cave }, (c, m) => {
      stampIn(c, m, 2, 4, `
        ..s......s..
        .abbc..abc..
        ..ccs.abbcc.
        .s......s...
        ....abc.....
      `, { a: 'snow.3', b: 'mist.3', c: 'mist.1', s: 'spirit.2' });
    });
  }),

  // thick rust-red bean soup, a few whole beans
  dish('red_bean_soup', (c) => {
    vessel(c, 'shallow', { glaze: GLAZE.jade, liquid: BROTH.bean }, (c, m) => {
      stampIn(c, m, 2, 6, `
        ..ab....ab..
        ......ab..ab
        .ab.ab......
        .......ab...
      `, { a: 'vermilion.2', b: 'plum.0' });
    });
    spoon(c, 8, 3);
  }),

  // festival: pale-brown chestnut soup with a cream swirl, a chestnut, a tiny paper-lantern float
  dish('lanternfall_chestnut_soup', (c) => {
    vessel(c, 'deep', { glaze: GLAZE.paleWood, wall: 'wood.2', band: [11, 'vermilion.2', 'vermilion.1'], liquid: BROTH.chestnut }, (c, m) => {
      stampIn(c, m, 2, 4, `
        ............
        ..pppq..ab..
        .ppppq.abbc.
        ..qqq...cc..
        .....ss.....
      `, { p: 'paper.4', q: 'paper.2', a: 'earth.3', b: 'earth.2', c: 'earth.1', s: 'paper.4' });
    });
    // a little paper lantern bobbing at the front-left
    stamp(c, 3, 3, `
      .r.
      aab
      abb
      .r.
    `, { a: 'amber.4', b: 'amber.2', r: 'vermilion.1' });
  }),

  // festival: ginger soup in a cup, so hot it fogs the air
  dish('snowfair_ginger_soup', (c) => {
    vessel(c, 'cup', { glaze: GLAZE.clay, wall: 'clay.0', liquid: BROTH.ginger }, (c, m) => {
      stampIn(c, m, 4, 6, `
        ..ab.....
        ..bc.....
      `, { a: 'straw.4', b: 'straw.3', c: 'earth.3' });
    });
    // saucer
    stamp(c, 1, 11, `
      .aabbbbbbbbbc.
      abbbbbbbbbbbcc
      .cccccccccccc.
    `, { a: 'paper.4', b: 'paper.3', c: 'paper.1' });
  }, (c) => { steam(c, 6, 3, 3); steam(c, 9, 2, 2); }),

  // festival: nine ingredients from every corner of the mountain, floating in a ring
  dish('long_night_soup', (c) => {
    vessel(c, 'deep', { glaze: GLAZE.blackLacquer, wall: 'ink.1', band: [11, 'straw.3', 'straw.1'], liquid: BROTH.dark }, (c, m) => {
      stampIn(c, m, 2, 4, `
        ....ab.cc...
        .dd......ee.
        .ff..gg..hh.
        ..ii.....jj.
        .....kl.....
      `, {
        a: 'snow.3', b: 'mist.3', c: 'autumn.4', d: 'tea.4', e: 'blossom.3', f: 'straw.4', g: 'straw.3',
        h: 'leaf.3', i: 'clay.2', j: 'paper.4', k: 'vermilion.2', l: 'vermilion.1',
      });
    });
  }),

  // rice porridge with whatever the garden offered: carrot, greens, a skin forming
  dish('ninth_furrow_porridge', (c) => {
    vessel(c, 'shallow', { glaze: GLAZE.brown, band: [11, 'earth.4', 'earth.2'], liquid: BROTH.porridge }, (c, m) => {
      stampIn(c, m, 2, 6, `
        ..ss.....ab.
        .s..gh..ab..
        .....hg.....
        ..ab.....gh.
      `, { s: 'snow.3', a: 'autumn.4', b: 'autumn.3', g: 'leaf.4', h: 'leaf.2' });
    });
  }),

  // purple-black porridge with an egg yolk sunk in it like a lantern under dark water
  dish('ink_rice_porridge', (c) => {
    vessel(c, 'shallow', { glaze: GLAZE.cream, band: [11, 'plum.3', 'plum.2'], liquid: BROTH.ink }, (c, m) => {
      stampIn(c, m, 2, 6, `
        .....abb....
        ....abccd...
        .....cdd....
        .ee.......e.
      `, { a: 'straw.4', b: 'autumn.5', c: 'autumn.4', d: 'autumn.3', e: 'plum.3' });
    });
  }),

  // plain porridge with crumbled salted duck egg, orange and grainy
  dish('salted_egg_porridge', (c) => {
    vessel(c, 'shallow', { glaze: GLAZE.indigo, wall: 'indigo.1', liquid: BROTH.porridge }, (c, m) => {
      stampIn(c, m, 2, 6, `
        ...ab..b.a..
        ..b.aab..ba.
        ....b..ab...
        .gh.....b.gh
      `, { a: 'autumn.4', b: 'autumn.3', g: 'leaf.4', h: 'leaf.2' });
    });
  }),
] satisfies SpriteSource[];
