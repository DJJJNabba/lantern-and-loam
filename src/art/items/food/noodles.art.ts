/**
 * Noodle dishes: deep bowls with broth, a tangle of strands and 2-3 toppings; cold noodles in a shallow bowl and on
 * a woven tray. Strands are hand-placed loops (lit `a`, shade `b`) over the broth.
 */
import type { SpriteSource } from '@/core/art';
import { BROTH, GLAZE, chopsticks, dish, sticksOut, stamp, stampIn, steam, vessel } from './lib';

/** A loose tangle of strands across the deep-bowl surface (x 3.., y 4..). */
const HEAP = `
  ...aaab...
  .aabdaabb.
  abbdabbdbc
  .bdabbdbcc
  ..cccdcc..
`;
const TANGLE = `
  .aab..aab..
  ab..bab..bb
  ..aab..aab.
  .ab..bab..b
  ...bb...bb.
`;
const BUCKH = ['earth.1', 'earth.2', 'earth.3', 'earth.4'] as const;
const RICEH = ['paper.1', 'paper.2', 'paper.4', 'snow.3'] as const;
const BUCK = { a: 'earth.5', b: 'earth.4', c: 'earth.3', d: 'earth.1' };
const RICEN = { a: 'snow.3', b: 'paper.4', c: 'paper.2', d: 'paper.1' };

export default [
  // dark broth and buckwheat, nothing else but two scallion rings
  dish('plain_broth_noodles', (c) => {
    vessel(c, 'deep', { glaze: GLAZE.porcelain, wall: 'mist.0', band: [11, 'indigo.3', 'indigo.2'], liquid: BROTH.dark }, (c, m) => {
      stamp(c, 3, 3, HEAP, BUCK);
      stampIn(c, m, 9, 4, `
        ab
        ..
        .ab
      `, { a: 'tea.4', b: 'tea.2' });
    });
    sticksOut(c);
  }),

  // mushroom broth, buckwheat, wild greens cut in a zig-zag, a mushroom slice
  dish('switchback_noodles', (c) => {
    vessel(c, 'deep', { glaze: GLAZE.celadon, band: [11, 'moss.4', 'moss.2'], liquid: BROTH.mushroom }, (c, m) => {
      stamp(c, 3, 3, HEAP, BUCK);
      stampIn(c, m, 2, 4, `
        ...........
        .a.a.a.....
        b.b.b.b....
        ......cd...
        .....cdde..
      `, { a: 'tea.4', b: 'tea.2', c: 'paper.3', d: 'earth.3', e: 'earth.1' });
    });
    sticksOut(c);
  }),

  // slippery rice noodles in a red slick, chili flakes, scallion
  dish('ember_noodles', (c) => {
    vessel(c, 'deep', { glaze: GLAZE.blackLacquer, wall: 'vermilion.0', band: [11, 'vermilion.2', 'vermilion.1'], liquid: BROTH.red }, (c, m) => {
      stamp(c, 3, 3, HEAP, RICEN);
      stampIn(c, m, 2, 4, `
        ..c.......c.
        ........d...
        .c.......e..
        ....d.c.....
      `, { c: 'autumn.4', d: 'tea.4', e: 'vermilion.0' });
    });
    sticksOut(c);
  }),

  // cloudy miso, rice noodles, tofu cubes bobbing, scallion; steaming
  dish('miso_noodle_soup', (c) => {
    vessel(c, 'deep', { glaze: GLAZE.cream, band: [11, 'vermilion.2', 'vermilion.1'], liquid: BROTH.miso }, (c, m) => {
      stamp(c, 3, 3, HEAP, RICEN);
      stampIn(c, m, 2, 4, `
        ..cd.....cd.
        ..de.....de.
        .......fg...
        ff..........
      `, { c: 'snow.3', d: 'paper.4', e: 'paper.2', f: 'tea.4', g: 'tea.2' });
    });
    sticksOut(c);
  }, (c) => steam(c, 7, 2, 3)),

  // pale fish stock, rice noodles, a pink-edged slice of fish and green herb
  dish('bridge_noodles', (c) => {
    vessel(c, 'deep', { glaze: GLAZE.indigo, band: [11, 'snow.2', 'mist.1'], liquid: BROTH.pale }, (c, m) => {
      stamp(c, 3, 3, HEAP, RICEN);
      stampIn(c, m, 2, 4, `
        .....abbbc..
        ....abbbcc..
        ..d..cccd...
        .de.........
      `, { a: 'blossom.4', b: 'snow.2', c: 'blossom.3', d: 'tea.4', e: 'tea.2' });
    });
    sticksOut(c);
  }),

  // cold noodles glossy with toasted sesame oil, seeds scattered, chopsticks lifting a strand
  dish('sesame_noodles', (c) => {
    vessel(c, 'shallow', { glaze: GLAZE.slate, liquid: ['earth.2', 'straw.1', 'straw.2', 'straw.3'] }, (c, m) => {
      stampIn(c, m, 2, 6, `
        .aab.aab.aa.
        ab..ab..ab.b
        .baab.aab.b.
        ..b...b..b..
      `, { a: 'straw.4', b: 'straw.1' });
      stampIn(c, m, 2, 6, `
        ..c.....c...
        .....c....c.
        .c......c...
        .....c......
      `, { c: 'paper.4' });
    });
    chopsticks(c, 6, 6, 8, ['vermilion.3', 'vermilion.1']);
    stamp(c, 7, 6, `
      a
      a
    `, { a: 'straw.4' });
  }),

  // festival: noodles rinsed in river water heaped on a woven tray, cucumber rounds and charred corn
  dish('splash_day_noodles', (c) => {
    // woven tray
    stamp(c, 0, 0, `
      ................
      ................
      ................
      ................
      ................
      ................
      ..abababababab..
      .bababababababc.
      .ababababababac.
      .babababababacc.
      ..cccccccccccc..
      ...dddddddddd...
    `, { a: 'straw.3', b: 'straw.2', c: 'straw.1', d: 'straw.0' });
    // heap of pale noodles
    stamp(c, 0, 0, `
      ................
      ................
      ................
      .....aab.ab.....
      ...aab.aab.ab...
      ..ab.aab.ab.ab..
      ..baab.ab.aab...
      ..b..bb.bb..b...
    `, { a: 'snow.3', b: 'mist.1' });
    // cucumber rounds (left) and charred corn (right)
    stamp(c, 2, 2, `
      .ab.......
      abcb......
      .bb....dde
      .......fdg
      ........g.
    `, { a: 'tea.5', b: 'tea.3', c: 'tea.1', d: 'straw.4', e: 'straw.3', f: 'earth.1', g: 'straw.2' });
  }),
] satisfies SpriteSource[];
