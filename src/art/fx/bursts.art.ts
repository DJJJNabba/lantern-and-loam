/**
 * Puffs, smoke, rewards and feelings: puff/smoke frame strips (played over the lifetime), sparkle/star twinkles,
 * heart, music notes, spinning coin, emissive ember / spirit mote / firefly, bubble, zzz, hit and crit bursts, heal.
 * Emissive ramps (amber, ember, spirit, firefly) ignore night darkness and feed bloom.
 */
import { asciiSheet } from './util';

const PUFF = { a: 'snow.3', b: 'mist.4', c: 'mist.3', d: 'mist.2', e: 'mist.1' };
const SMOKE = { a: 'mist.3', b: 'mist.2', c: 'mist.1', d: 'stone.4', e: 'stone.3' };

export default [
  // dust / poof puff: round cloud that grows, breaks into lumps, dissolves (5 frames)
  asciiSheet({
    id: 'fx.puff', w: 14, h: 12, legend: PUFF,
    frames: [
      `
      .ab.
      abbc
      bbcd
      .cd.
      `,
      `
      ..aab.
      .abbbc
      abbbcc
      bbbccd
      .bccd.
      ..dd..
      `,
      `
      ...aa.ab..
      ..abbbbbc.
      .abbbbbcc.
      abbbbbccd.
      .bbbcccdd.
      ..bcdd.d..
      ...d......
      `,
      `
      ..aa....ab..
      .abbc..abbc.
      .bbcc.abbcc.
      ..cd..bbccd.
      .ab....cdd..
      abbc.......d
      .ccd........
      `,
      `
      ..a......b..
      .b.c......c.
      ............
      .........d..
      .b..........
      c..d........
      `,
    ],
  }),
  // chimney / fire smoke: soft lumpy cloud (5 frames, grows and thins)
  asciiSheet({
    id: 'fx.smoke', w: 16, h: 14, legend: SMOKE,
    frames: [
      `
      .aa.
      abbc
      bbcc
      .cc.
      `,
      `
      ..aab.
      .abbbc
      abbbcc
      abbccd
      .bccd.
      `,
      `
      ...aab...
      .aabbbbc.
      abbbbbccc
      abbbbccdd
      .bbcccdd.
      ..cdd....
      `,
      `
      ...aa..ab...
      .aabbbabbbc.
      abbbbbbbbcc.
      .bbbccbbccdd
      ..bccdd.cdd.
      ...dd.......
      `,
      `
      ...a....a....
      ..a.b..abb...
      .ab.bb.b.cc..
      ..b..c....cd.
      ...c.....d...
      `,
    ],
  }),
  // golden sparkle: twinkle in, flare, shrink (4 frames, emissive amber)
  asciiSheet({
    id: 'fx.sparkle', w: 9, h: 9, legend: { w: 'amber.4', a: 'amber.3', b: 'amber.2' },
    frames: [
      `
      w
      `,
      `
      .a.
      awa
      .a.
      `,
      `
      ....a....
      ....a....
      ...bwb...
      aaawwwaaa
      ...bwb...
      ....a....
      ....a....
      `,
      `
      ..a..
      ..w..
      awwwa
      ..w..
      ..a..
      `,
      `
      .b.
      bwb
      .b.
      `,
    ],
  }),
  // white glint (tintable)
  asciiSheet({ id: 'fx.glint', w: 5, h: 5, legend: { w: 'white' }, frames: ['.w.\nwww\n.w.', '..w..\n..w..\nwwwww\n..w..\n..w..'] }),
  asciiSheet({
    id: 'fx.star', w: 9, h: 9, legend: { a: 'straw.4', b: 'straw.3', c: 'straw.2' }, outline: { color: 'straw.0' },
    frames: [
      `
      ...a...
      ..aab..
      aaabbbc
      .abbbc.
      .bc.cc.
      `,
      `
      ..a..
      .abb.
      abbbc
      .b.c.
      `,
    ],
  }),
  asciiSheet({
    id: 'fx.heart', w: 9, h: 8, legend: { w: 'snow.3', a: 'vermilion.4', b: 'vermilion.3', c: 'vermilion.2' }, outline: { color: 'vermilion.0' },
    frames: [
      `
      .aa.ab.
      awaabbc
      aabbbbc
      .abbbc.
      ..bcc..
      ...c...
      `,
    ],
  }),
  asciiSheet({
    id: 'fx.note', w: 7, h: 9, legend: { a: 'plum.4', b: 'plum.3', c: 'plum.2' }, outline: { color: 'snow.2' },
    frames: [
      `
      ..ab
      ..a.b
      ..a..
      ..a..
      abb..
      bbc..
      `,
      `
      .abbb
      .a..b
      .a..b
      ab.ab
      bcabc
      ...bc
      `,
    ],
  }),
  // coin spin (4 frames: face, three-quarter, edge, three-quarter)
  asciiSheet({
    id: 'fx.coin', w: 8, h: 8, legend: { w: 'straw.4', a: 'straw.3', b: 'straw.2', c: 'straw.1' }, outline: { color: 'straw.0' },
    frames: [
      `
      .aab.
      awabb
      aabcb
      abbcb
      .bbb.
      `,
      `
      .ab.
      wabb
      abcb
      abcb
      .bb.
      `,
      `
      a
      w
      a
      b
      b
      `,
      `
      .ab.
      bwab
      bcab
      bcbb
      .bb.
      `,
    ],
  }),
  // ember: bright coal that cools as it rises (3 frames over life)
  asciiSheet({
    id: 'fx.ember', w: 3, h: 3, legend: { a: 'ember.3', b: 'ember.2', c: 'ember.1', d: 'ember.0' },
    frames: ['.b.\nbab\n.b.', 'bb\nbc', 'c'],
  }),
  // spirit mote: soft cyan glow, swells and fades (3 frames)
  asciiSheet({
    id: 'fx.mote', w: 5, h: 5, legend: { a: 'spirit.3', b: 'spirit.2', c: 'spirit.1' },
    frames: ['.b.\nbab\n.b.', '.cbc.\ncbabc\nbaaab\ncbabc\n.cbc.', '.c.\ncbc\n.c.'],
  }),
  // firefly: blink on / off
  asciiSheet({
    id: 'fx.firefly', w: 3, h: 3, legend: { a: 'firefly.2', b: 'firefly.1', c: 'firefly.0' },
    frames: ['.b.\nbab\n.b.', 'a', '.c.\ncbc\n.c.'],
  }),
  // bubble: ring with a glint, then pops (3 frames over life)
  asciiSheet({
    id: 'fx.bubble', w: 7, h: 7, legend: { w: 'snow.3', a: 'water.5', b: 'water.4' },
    frames: [
      `
      .aa.
      aw.a
      a..b
      .bb.
      `,
      `
      .aaa.
      aw..a
      a...b
      a...b
      .bbb.
      `,
      `
      w...a
      .....
      .....
      .....
      a...b
      `,
    ],
  }),
  asciiSheet({
    id: 'fx.zzz', w: 7, h: 7, legend: { a: 'sky.3', b: 'sky.1' }, outline: { color: 'indigo.2' },
    frames: [
      `
      aaaa
      ..ab
      .ab.
      ab..
      bbbb
      `,
      `
      aaa
      .ab
      ab.
      bbb
      `,
    ],
  }),
  // hit: white impact star (3 frames over a very short life)
  asciiSheet({
    id: 'fx.hit', w: 13, h: 13, legend: { w: 'snow.3', a: 'paper.4', b: 'paper.3' },
    frames: [
      `
      ..w..
      .www.
      wwwww
      .www.
      ..w..
      `,
      `
      w...a...w
      .w..a..w.
      ..wwwww..
      ..wwwww..
      aawwwwwaa
      ..wwwww..
      ..wwwww..
      .w..a..w.
      w...a...w
      `,
      `
      a.....b.....a
      .............
      ..a...b...a..
      .............
      .............
      .............
      b.b.......b.b
      .............
      .............
      .............
      ..a...b...a..
      .............
      a.....b.....a
      `,
    ],
  }),
  // crit: big amber/vermilion burst (3 frames)
  asciiSheet({
    id: 'fx.crit', w: 17, h: 17, legend: { w: 'snow.3', a: 'amber.4', b: 'amber.3', c: 'vermilion.3', d: 'vermilion.2' },
    frames: [
      `
      ...a...
      ..aaa..
      .aawaa.
      aawwwaa
      .aawaa.
      ..aaa..
      ...a...
      `,
      `
      ........c........
      ........b........
      ..c.....a.....c..
      ...b....a....b...
      ....a..aaa..a....
      .....aaawaaa.....
      ......awwwa......
      ....aaawwwaaa....
      cbaaaawwwwwaaaabc
      ....aaawwwaaa....
      ......awwwa......
      .....aaawaaa.....
      ....a..aaa..a....
      ...b....a....b...
      ..c.....a.....c..
      ........b........
      ........c........
      `,
      `
      ........d........
      .................
      ..d...........d..
      ...c.........c...
      .................
      .......bab.......
      ......b...b......
      ......a...a......
      d.c...b...b...c.d
      ......a...a......
      ......b...b......
      .......bab.......
      .................
      ...c.........c...
      ..d...........d..
      .................
      ........d........
      `,
    ],
  }),
  // heal: green plus (2 frames)
  asciiSheet({
    id: 'fx.heal', w: 7, h: 7, legend: { w: 'firefly.2', a: 'firefly.1', b: 'grass.4' }, outline: { color: 'grass.1' },
    frames: [
      `
      .a.
      awa
      .b.
      `,
      `
      ..a..
      ..w..
      awwwa
      ..w..
      ..b..
      `,
    ],
  }),
];
