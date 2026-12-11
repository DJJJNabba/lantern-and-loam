/**
 * Small sprites for the `living` system (owner: living): hand props villagers hold while they work, farm-life
 * creatures that no other sheet covers, and after-rain puddles.
 *
 *   living.px          1x1   white pixel (tinted + scaled into lines: fishing line, bee trails)
 *   living.float       5x6   fishing float, 2 f (bob)                     anchor centre
 *   living.broom       9x14  broom head down, 2 f (stroke left / right)  anchor bottom-centre (bristles)
 *   living.book        8x6   open book, 2 f (page turn)                   anchor centre
 *   living.cup         5x5   teacup                                       anchor centre
 *   living.bowl        7x5   noodle bowl + chopsticks                     anchor centre
 *   living.can         9x7   watering can, 2 f (level / tipped)           anchor centre
 *   living.board       12x8  board game on a cloth with pieces            anchor bottom-centre
 *   living.paper       7x5   sheet with ink lines                         anchor centre
 *   living.butterfly   7x5   4 f: cabbage-white open/closed, amber open/closed      anchor centre
 *   living.bee         4x3   2 f (wing blur)                              anchor centre
 *   living.crow        14x12 0 stand, 1 peck, 2 hop, 3 wings up, 4 wings down       anchor bottom-centre
 *   living.puddle      24x10 3 variants (drawn with alpha as it dries)     anchor centre, layer ground
 */
import { asciiSprite } from '@/art/kit';
import type { SpriteSource } from '@/core/art';

const C = 'c' as const;

const sprites: SpriteSource[] = [
  asciiSprite({ id: 'living.px', anchor: [0, 0], rows: ['W'], legend: { W: 'white' } }),

  asciiSprite({
    id: 'living.float', anchor: C, meta: { shadow: 'none' },
    frames: [
      ['..k..', '.RRR.', 'RRrRR', '.WWW.', '..W..', '.....'],
      ['.....', '..k..', '.RRR.', 'RRrRR', '.WWW.', '..W..'],
    ],
    legend: { k: 'ink.0', R: 'vermilion.2', r: 'vermilion.3', W: 'paper.4' },
    anims: { idle: { frames: [0, 1], fps: 2 } },
  }),

  asciiSprite({
    id: 'living.broom', meta: { shadow: 'none' },
    frames: [
      ['......w..', '......w..', '.....w...', '.....w...', '....w....', '....w....', '...w.....', '...w.....', '..sss....', '.ssSss...', '.sSsSs...', 'sSsSsSs..', 'ssssss...', '.........'],
      ['..w......', '..w......', '...w.....', '...w.....', '....w....', '....w....', '.....w...', '.....w...', '....sss..', '...ssSss.', '...sSsSs.', '..sSsSsSs', '...ssssss', '.........'],
    ],
    legend: { w: 'wood.2', s: 'straw.2', S: 'straw.3' },
  }),

  asciiSprite({
    id: 'living.book', anchor: C,
    frames: [
      ['.pppppp.', 'pPlPPlPp', 'pPlPPlPp', 'pPPPPPPp', 'pPPPPPPp', '.vvvvvv.'],
      ['.ppp....', 'pPlPPpp.', 'pPlPPPPp', 'pPPPPPlp', 'pPPPPPPp', '.vvvvvv.'],
    ],
    legend: { p: 'paper.2', P: 'paper.4', l: 'ink.1', v: 'vermilion.1' },
  }),

  asciiSprite({ id: 'living.cup', anchor: C, rows: ['.....', 'TwwwT', 'TtttT', '.TTT.', '..T..'], legend: { T: 'clay.2', t: 'clay.3', w: 'tea.3' } }),

  asciiSprite({ id: 'living.bowl', anchor: C, rows: ['.....ww', '..cwwc.', 'BnnnnnB', '.BbbbB.', '..BBB..'], legend: { w: 'wood.3', c: 'wood.2', B: 'indigo.2', b: 'indigo.3', n: 'straw.4' } }),

  asciiSprite({
    id: 'living.can', anchor: C,
    frames: [
      ['.....hh..', '....h..h.', 'sIIIIIh..', '.sIiiiI..', '..IIIII..', '..IiiiI..', '..IIIII..'],
      ['.........', '...hh....', 's.h..h...', '.sIIIIh..', '..sIiiII.', '...IIIII.', '....IIII.'],
    ],
    legend: { h: 'iron.1', s: 'iron.2', I: 'iron.2', i: 'iron.3' },
  }),

  asciiSprite({
    id: 'living.board', meta: { shadow: 'blob' },
    rows: ['............', '.WWWWWWWWWW.', '.WkWbWkWbWW.', '.WWWWWWWWWW.', '.WbWWkWWbkW.', '.WWWWWWWWWW.', 'cccccccccccc', '.cccccccccc.'],
    legend: { W: 'straw.3', k: 'ink.0', b: 'paper.4', c: 'indigo.2' },
  }),

  asciiSprite({ id: 'living.paper', anchor: C, rows: ['PPPPPPP', 'PlllPPP', 'PPllllP', 'PlllPPP', 'PPPPPPP'], legend: { P: 'paper.4', l: 'stone.2' } }),

  asciiSprite({
    id: 'living.butterfly', anchor: C, meta: { shadow: 'none' },
    frames: [
      ['WW.WW', 'WWkWW', '.WkW.', 'W.k.W', '.....'],
      ['.....', '.WkW.', '..k..', '.WkW.', '.....'],
      ['AA.AA', 'AakaA', '.AkA.', 'A.k.A', '.....'],
      ['.....', '.AkA.', '..k..', '.AkA.', '.....'],
    ],
    legend: { W: 'paper.4', k: 'ink.0', A: 'amber.3', a: 'amber.1' },
    anims: { white: { frames: [0, 1], fps: 9 }, amber: { frames: [2, 3], fps: 9 } },
  }),

  asciiSprite({ id: 'living.bee', anchor: C, meta: { shadow: 'none' }, frames: [['.ww.', 'YkYk', '.kY.'], ['w..w', 'YkYk', '.kY.']], legend: { w: 'paper.4', Y: 'straw.4', k: 'ink.0' } }),

  asciiSprite({
    id: 'living.crow', meta: { shadow: 'blob' },
    frames: [
      ['..............', '..............', '..............', '..............', '.......kk.....', '......kKkky...', '..kkkkkKkk....', '.kKKkKKKkk....', 'kkkKKKKkk.....', '...kkkkk......', '....y..y......', '....y..y......'],
      ['..............', '..............', '..............', '..............', '..............', '..............', '..kkkkkk......', '.kKKkKKKkk....', 'kkkKKKKkkkk...', '...kkkkk.Kky..', '....y..y......', '....y..y......'],
      ['..............', '..............', '..............', '.......kk.....', '......kKkky...', '..kkkkkKkk....', '.kKKkKKKkk....', 'kkkKKKKkk.....', '...kkkkk......', '...y....y.....', '..............', '..............'],
      ['..k.....k.....', '..kk...kk.....', '...kk.kk.kk...', '....kKkKkkky..', '..kkkKKKkk....', '.kKKKKKkk.....', 'kk..kkk.......', '..............', '..............', '..............', '..............', '..............'],
      ['..............', '..............', '..............', '.......kk.....', '..kkkkkKkkky..', '.kKKkKKKkk....', 'kkkKKKKkkk....', '..kkk.kkk.....', '.kk.....kk....', 'k.........k...', '..............', '..............'],
    ],
    legend: { k: 'ink.0', K: 'indigo.0', y: 'straw.2' },
  }),

  asciiSprite({
    id: 'living.puddle', anchor: C, meta: { layer: 'ground', shadow: 'none' },
    frames: [
      ['......dddddddd..........', '...dddwwwwwwwwddd.......', '.ddwwwwwwhhwwwwwwdd.....', 'dwwwwwwwwwwwwwwwwwwdd...', 'dwwwhhwwwwwwwwwwwwwwwd..', '.ddwwwwwwwwwwwwhwwwwwd..', '...ddddwwwwwwwwwwwddd...', '.......ddddddddddd......', '........................', '........................'],
      ['........................', '.....ddddd..............', '...ddwwwwwdd..dddd......', '..dwwwhwwwwwddwwwwdd....', '..dwwwwwwwwwwwwwwhwwd...', '...ddwwwwwwwwwwwwwwd....', '.....dddddwwwwwwddd.....', '..........dddddd........', '........................', '........................'],
      ['........................', '........................', '.........dddddd.........', '......dddwwwwwwddd......', '.....dwwwwwhwwwwwwd.....', '.....dwwwwwwwwwwwwd.....', '......ddddwwwwdddd......', '..........dddd..........', '........................', '........................'],
    ],
    legend: { d: 'water.1', w: 'water.3', h: 'water.5' },
  }),
];

export default sprites;
