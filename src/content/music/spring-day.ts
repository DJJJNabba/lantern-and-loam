import type { MusicDef } from '@/core/schema/audio';
import { HEAD, P, TURN } from './_lib';

/**
 * "Terrace Morning" - spring daytime on the farm. D major, 84 bpm. Plucked string arpeggios, a breathy bamboo flute,
 * kalimba answers, soft hand percussion. Rain layer: percussion drops out, raindrop mallets in.
 * C quotes the main theme on kalimba: the climb (HEAD) over vi, settling over IV and I, the lantern turn over V.
 * Chords: A = I vi IV V | I vi IV I     B = IV V iii vi | IV V I I     C = vi IV I V
 */
export default {
  id: 'spring.day',
  title: 'Terrace Morning',
  bpm: 84,
  meter: 4,
  key: 'D',
  scale: 'major',
  swing: 0.25,
  gain: 0.8,
  layers: { rain: { default: 0, fade: 5, note: 'percussion out, raindrop mallets in' }, night: { default: 0, fade: 6 } },
  instruments: {
    gtr: P.gtr({ gain: 0.4 }),
    flute: P.flute(),
    kal: P.kal({ gain: 0.32, bright: 0.4 }),
    pad: P.pad(),
    bass: P.bass({ gain: 0.18 }),
    hand: P.hand({ gain: 0.3 }),
  },
  tracks: {
    gtr: {
      inst: 'gtr', octave: 3, grid: 2, reverb: 0.3, pan: -0.15, vary: { velocity: 0.25, humanize: 0.008, drop: 0.04 },
      patterns: {
        I: '1 5 1\' 3\' 5\' 3\' 1\' 5',
        a: [
          '1 5 1\' 3\' 5\' 3\' 1\' 5 | 6, 3 6 1\' 3\' 1\' 6 3 | 4, 1 4 6 1\' 6 4 1 | 5, 2 5 7 2\' 7 5 2',
          '1 5 1\' 3\' 5\' 3\' 1\' 5 | 6, 3 6 1\' 3\' 1\' 6 3 | 4, 1 4 6 1\' 6 4 1 | 1 5 1\' 3\' 5\':4',
        ].join(' | '),
        b: [
          '4, 1 4 6 1\' 6 4 1 | 5, 2 5 7 2\' 7 5 2 | 3, 7, 3 5 7 5 3 7, | 6, 3 6 1\' 3\' 1\' 6 3',
          '4, 1 4 6 1\' 6 4 1 | 5, 2 5 7 2\' 7 5 2 | 1 5 1\' 3\' 5\' 3\' 1\' 5 | 1 5 1\' 3\':2 . 5,:2',
        ].join(' | '),
        c: '6, 3 6 1\' 3\':4 | 4, 1 4 6 1\':4 | 1 5 1\' 3\' 5\':4 | 5, 2 5 7 2\':4',
      },
    },
    flute: {
      inst: 'flute', octave: 5, grid: 2, reverb: 0.4, pan: 0.1, vary: { humanize: 0.012, velocity: 0.1 },
      patterns: {
        a: '3:3 2 1:2 2 3 | 6,:2 1 2 3:4 | 5:3 6 5 3 2:2 | 2:6 .:2 | 3:3 5 6 5 3 2 | 1:4 6,:2 1 2 | 3:2 2 1 6,:2 5,:2 | 1:6 .:2',
        a2: '3:3 2 1:2 2 3 | 6,:2 1 2 3:4 | 5:3 6 5 3 2:2 | 2:6 .:2 | 3:2 5 6 1\':3 6 | 5:4 3:2 2 1 | 2:2 3 5 3:2 2 1 | 1:6 .:2',
        counter: '.:32 | 6:8 | 7:8 | 1\':8 | 1\':6 .:2',
      },
    },
    kal: {
      inst: 'kal', octave: 5, grid: 2, reverb: 0.35, pan: 0.25, vary: { velocity: 0.2, humanize: 0.01, ghost: 0.15 },
      patterns: {
        b: '6 1\' 6 5 4 5 6:2 | 5 7 5 2 5:4 | 3 5 7 5 3:2 2 3 | 1\' 6 3 6 1\':4 | 6 1\' 2\' 1\' 6:2 5 6 | 5:2 2\' 1\' 7 5 2:2 | 1\':2 5 3 1:4 | .:6 5 6',
        // the main theme's climb and lantern turn
        c: { notes: `${HEAD} | 1':4 6:4 | 5:2 3 2 3:4 | ${TURN}`, octave: 4 },
      },
    },
    pad: {
      inst: 'pad', octave: 4, grid: 1, reverb: 0.5,
      patterns: {
        I: '1+3+5:4',
        a: '1+3+5:4 | 6,+1+3:4 | 4,+6,+1:4 | 5,+7,+2:4 | 1+3+5:4 | 6,+1+3:4 | 4,+6,+1:4 | 1+3+5:4',
        b: '4,+6,+1:4 | 5,+7,+2:4 | 3+5+7:4 | 6,+1+3:4 | 4,+6,+1:4 | 5,+7,+2:4 | 1+3+5:4 | 1+3+5:4',
        c: '6,+1+3:4 | 4,+6,+1:4 | 1+3+5:4 | 5,+7,+2:4',
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.1, vary: { velocity: 0.1 },
      patterns: {
        a: '1:2 5,:2 | 6,:2 3:2 | 4,:2 1:2 | 5,:2 2:2 | 1:2 5,:2 | 6,:2 3:2 | 4,:2 1:2 | 1:3 5,',
        b: '4,:2 1:2 | 5,:2 2:2 | 3:2 7,:2 | 6,:2 3:2 | 4,:2 1:2 | 5,:2 2:2 | 1:2 5,:2 | 1:4',
        c: '6,:4 | 4,:4 | 1:4 | 5,:4',
      },
    },
    hand: {
      inst: 'hand', grid: 2, reverb: 0.15, unless: 'rain', vary: { drop: 0.12, velocity: 0.25, humanize: 0.006 },
      patterns: {
        p: 'dum . sh . tek . sh sh?0.5 | dum . sh dum?0.4 tek . sh tam?0.3',
      },
    },
    drops: {
      inst: P.kal({ gain: 0.18, decay: 0.7, bright: 0.7 }), octave: 6, grid: 2, layer: 'rain', reverb: 0.6, vary: { drop: 0.5, humanize: 0.03 },
      patterns: { r: '1 . 5 . 3 6 . 2 | . 5 1\' . 3 . 6 .' },
    },
  },
  sections: {
    intro: { bars: 2, play: { gtr: 'I', pad: 'I' } },
    A: { bars: 8, play: { gtr: 'a', flute: 'a', pad: 'a', bass: 'a', hand: 'p', drops: 'r' } },
    B: { bars: 8, play: { gtr: 'b', kal: 'b', flute: { pick: ['counter'], chance: 0.6 }, pad: 'b', bass: 'b', hand: 'p', drops: 'r' } },
    A2: { bars: 8, play: { gtr: 'a', flute: { pick: ['a', 'a2'] }, pad: 'a', bass: 'a', hand: 'p', drops: 'r' } },
    C: { bars: 4, play: { gtr: 'c', kal: 'c', pad: 'c', bass: 'c', drops: 'r' } },
  },
  arrangement: ['intro', 'A', 'B', 'A2', 'C', 'B'],
  loop: 'A',
} satisfies MusicDef;
