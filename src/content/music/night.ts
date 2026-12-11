import type { MusicDef } from '@/core/schema/audio';
import { P } from './_lib';

/**
 * "Lantern Hours" - sparse night piece in A minor, 3/4, 66 bpm. Warm pad, soft bass, bells choosing between three
 * phrases, a breathy flute line in B. C: the flute sings the theme's second half ("Ottilie's half") in minor, re-barred
 * into 3/4, with long rests. Layers: `lanterns_lit` adds a kalimba shimmer; `rain` adds high dripping bells.
 * Chords: A/B = i iv VI v | i iv VII i      C = VI v i i | VI VII i i
 */
export default {
  id: 'night',
  title: 'Lantern Hours',
  bpm: 66,
  meter: 3,
  key: 'A',
  scale: 'minor',
  gain: 0.85,
  layers: {
    lanterns_lit: { default: 0, fade: 4, note: 'kalimba shimmer once the village lanterns are lit' },
    rain: { default: 0, fade: 5, note: 'high dripping bells' },
  },
  instruments: {
    pad: P.pad({ gain: 0.1, attack: 1.6, release: 2.5, bright: 0.35 }),
    bass: P.bass({ gain: 0.15, bright: 0.2, release: 0.6 }),
    bell: P.bell({ gain: 0.28, decay: 3.2, bright: 0.35 }),
    kal: P.kal({ gain: 0.2, decay: 1.4, bright: 0.3 }),
    flute: P.flute({ gain: 0.24, breath: 0.45, vibrato: { rate: 4.5, depth: 14, delay: 0.5 } }),
  },
  tracks: {
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.6,
      patterns: {
        a: '1+3+5:3 | 4+6+1\':3 | 6,+1+3:3 | 5,+7,+2:3 | 1+3+5:3 | 4+6+1\':3 | 7,+2+4:3 | 1+3+5:3',
        c: '6,+1+3:3 | 5,+7,+2:3 | 1+3+5:3 | 1+3+5:3 | 6,+1+3:3 | 7,+2+4:3 | 1+3+5:3 | 1+3+5:3',
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.15, vary: { velocity: 0.1 },
      patterns: {
        a: '1:3 | 4,:3 | 6,:3 | 5,:3 | 1:3 | 4,:3 | 7,:3 | 1:3',
        c: '6,:3 | 5,:3 | 1:3 | 1:2 5, | 6,:3 | 7,:3 | 1:3 | 1:3',
      },
    },
    bell: {
      inst: 'bell', octave: 4, grid: 1, reverb: 0.55, pan: 0.15, vary: { drop: 0.15, humanize: 0.015, velocity: 0.2 },
      patterns: {
        n1: '5:2 3 | 4:3 | 3:2 1 | 2:3 | 5:2 3 | 4 6 4 | 2:2 7, | 1:3',
        n2: '1\':3 | 6:2 4 | 3:3 | 7,:2 2 | 3:2 5 | 6:3 | 4:2 2 | 1:3',
        n3: '.:3 | 6:3 | .:2 5 | 5:3 | . 3 5 | 4:3 | .:3 | 1:3',
        c: '.:3 | .:2 5?0.7 | .:3 | 3\':3 | .:3 | .:2 2\'?0.6 | .:3 | 1\':3',
      },
    },
    flute: {
      inst: 'flute', octave: 4, grid: 1, reverb: 0.55, pan: -0.15, vary: { humanize: 0.02 },
      patterns: {
        b: '3:5 2 | 1:6 | 4:3 | 3:2 2 | 1:5 7,',
        // the theme's settling half, in minor and 3/4
        c: { notes: '6:3 5 3:2 | 2:6 | 1:2 2 3 5:2 | 5:4 .:2 | 3:2 2 1 6,:2 | 7,:2 2:4 | 1:6 | .:6', grid: 2 },
      },
    },
    kal: {
      inst: 'kal', octave: 4, grid: 2, layer: 'lanterns_lit', reverb: 0.5, pan: 0.3, vary: { drop: 0.45, velocity: 0.3, humanize: 0.012 },
      patterns: {
        a: '1 5 1\' 5 3\' 5 | 4 1\' 4\' 1\' 6 1\' | 6, 3 6 3 1\' 3 | 5, 2 5 7 5 2 | 1 5 1\' 5 3\' 5 | 4 1\' 4\' 1\' 6 1\' | 7, 4 7 2\' 7 4 | 1 5 1\' 3\' 5\' .',
        c: '6, 3 6 3 1\' 3 | 5, 2 5 7 5 2 | 1 5 1\' 5 3\' 5 | 1 5 1\' 5 3\' . | 6, 3 6 3 1\' 3 | 7, 4 7 2\' 7 4 | 1 5 1\' 5 3\' 5 | 1 5 1\' . . .',
      },
    },
    drip: {
      inst: P.bell({ gain: 0.1, decay: 1.6, bright: 0.8 }), octave: 6, grid: 2, layer: 'rain', reverb: 0.7, vary: { drop: 0.6, humanize: 0.04 },
      patterns: { r: '1 . 5 3 . . | . 4 . 1 . 5' },
    },
  },
  sections: {
    A: { bars: 8, play: { pad: 'a', bass: 'a', bell: { pick: ['n1', 'n2', 'n3'], chance: 0.9 }, kal: 'a', drip: 'r' } },
    B: { bars: 8, play: { pad: 'a', bass: 'a', flute: 'b', bell: { pick: ['n3'], chance: 0.5 }, kal: 'a', drip: 'r' } },
    C: { bars: 8, play: { pad: 'c', bass: 'c', flute: 'c', bell: 'c', kal: 'c', drip: 'r' } },
  },
  arrangement: ['A', 'B', 'A', 'C'],
  loop: 0,
} satisfies MusicDef;
