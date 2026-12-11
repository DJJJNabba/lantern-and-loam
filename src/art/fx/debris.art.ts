/**
 * Debris particles knocked out by tools: soil clods, water droplets + splash crown + ripple, wood chips, stone
 * shards, leaves (seasonal), petals, seeds, feathers. Small, bold, lit from the upper-left, coloured outlines.
 * Variants are frames (presets pick a random frame; leaves/petals cycle frames to tumble).
 */
import { asciiSheet } from './util';

const CLOD = { a: 'earth.5', b: 'earth.4', c: 'earth.3', d: 'earth.2' };
const DROP = { w: 'snow.3', a: 'water.5', b: 'water.4', c: 'water.3', d: 'water.2', e: 'water.1' };
const WOOD = { a: 'wood.5', b: 'wood.4', c: 'wood.3', d: 'wood.2', e: 'wood.1' };
const STONE = { a: 'stone.5', b: 'stone.4', c: 'stone.3', d: 'stone.2' };
const LEAF = { a: 'leaf.5', b: 'leaf.4', c: 'leaf.3', d: 'leaf.2' };
const PETAL = { a: 'blossom.5', b: 'blossom.4', c: 'blossom.3', d: 'blossom.2' };

export default [
  asciiSheet({
    id: 'fx.clod', w: 7, h: 6, legend: CLOD, outline: true,
    frames: [
      `
      ab.
      bbc
      ccd
      `,
      `
      .ab
      abc
      bcd
      cd.
      `,
      `
      ab
      cd
      `,
      `
      .abb
      bbcd
      .cd.
      `,
    ],
  }),
  asciiSheet({
    id: 'fx.drop', w: 5, h: 6, legend: DROP,
    frames: [
      `
      .a.
      .ab
      wbc
      bcd
      .e.
      `,
      `
      .a.
      wbc
      .d.
      `,
      `
      a
      d
      `,
    ],
  }),
  // splash crown rising out of water, bottom-anchored on the surface (5 frames, played over the lifetime)
  asciiSheet({
    id: 'fx.splash', w: 17, h: 14, legend: DROP, anchor: 'bc', align: 'bottom',
    frames: [
      `
      ..w..
      .waw.
      .aba.
      abbba
      .ccc.
      `,
      `
      ....w....
      .w..a..w.
      .a.wbw.a.
      .ab.b.ba.
      ..abbba..
      .abbcbba.
      ..ccccc..
      `,
      `
      ..w.......w..
      ..a...w...a..
      .wa..wbw..aw.
      .ab...b...ba.
      ab.a.....a.ba
      .bba.....abb.
      ..bbbcccbbb..
      ...ccc.ccc...
      `,
      `
      .w.............w.
      .a....w...w....a.
      .................
      ..a...........a..
      .a.b.........b.a.
      ..bb.........bb..
      ...bcc.....ccb...
      .....ccc.ccc.....
      `,
      `
      .................
      .................
      ...a.........a...
      .................
      ..b...........b..
      ...cc.......cc...
      .....ccc.ccc.....
      `,
    ],
  }),
  // ripple ring on a water surface (5 frames expanding, played over the lifetime)
  asciiSheet({
    id: 'fx.ripple', w: 26, h: 12, legend: { a: 'water.5', b: 'water.4' },
    frames: [
      `
      .aaa.
      a...b
      .bbb.
      `,
      `
      ..aaaaa..
      .a.....a.
      b.......b
      .bb...bb.
      ...bbb...
      `,
      `
      ....aaaaaa....
      ..aa......aa..
      .a..........a.
      b............b
      .bb........bb.
      ...bbbbbbbb...
      `,
      `
      ......aaaaaaaa......
      ...aaa........aaa...
      .aa..............aa.
      b..................b
      .b................b.
      ..bbb..........bbb..
      .....bbbbbbbbbb.....
      `,
      `
      ........aaaaaaaaaa........
      ....aaaa..........aaaa....
      ..aa..................aa..
      .a......................a.
      .b......................b.
      ..bb..................bb..
      ....bbbb..........bbbb....
      ........bbbbbbbbbb........
      `,
    ],
  }),
  asciiSheet({
    id: 'fx.chip', w: 8, h: 6, legend: WOOD, outline: true,
    frames: [
      `
      abbc
      .cdd
      `,
      `
      ab
      bc
      cd
      `,
      `
      aab.
      bccd
      `,
      `
      .ab
      abc
      cd.
      `,
    ],
  }),
  asciiSheet({
    id: 'fx.shard', w: 7, h: 7, legend: STONE, outline: true,
    frames: [
      `
      .a.
      abb
      bcd
      `,
      `
      ab.
      bbc
      .cd
      `,
      `
      aab
      .cd
      `,
      `
      a..
      bb.
      bcd
      .dd
      `,
    ],
  }),
  // leaf tumbling: 4 frames (flat, tilted, edge-on, flipped) - seasonal (the season rows recolour `leaf`)
  asciiSheet({
    id: 'fx.leaf', w: 8, h: 7, legend: LEAF, outline: true, meta: { seasonal: true },
    frames: [
      `
      ..ab
      .abc
      abcd
      bcd.
      d...
      `,
      `
      .ab.
      abbc
      bccd
      .dd.
      `,
      `
      ...a
      ..bc
      .cd.
      d...
      `,
      `
      ba..
      cba.
      dcbb
      .dcc
      ...d
      `,
    ],
  }),
  asciiSheet({
    id: 'fx.petal', w: 6, h: 5, legend: PETAL, outline: { color: 'blossom.1' },
    frames: [
      `
      ab.
      bbc
      .c.
      `,
      `
      ab
      bc
      `,
      `
      .ab
      abc
      `,
    ],
  }),
  asciiSheet({
    id: 'fx.seed', w: 5, h: 4, legend: { a: 'straw.4', b: 'straw.2', c: 'earth.3' }, outline: true,
    frames: ['ab\nbc', 'abc', 'a\nb\nc'],
  }),
  asciiSheet({
    id: 'fx.feather', w: 9, h: 5, legend: { a: 'snow.3', b: 'paper.4', c: 'paper.3', d: 'paper.2', e: 'wood.2' }, outline: { color: 'paper.1' },
    frames: [
      `
      .abbb..
      abbccde
      .cdd...
      `,
      `
      ..abb..
      .abccd.
      ebcd...
      `,
    ],
  }),
];
