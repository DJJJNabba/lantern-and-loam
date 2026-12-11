import type { MusicDef } from '@/core/schema/audio';
import { arp, HEAD, P, shift, stretch, THEME, THEME_B, THEME_BASS, THEME_CHORDS, TURN, voice } from './_lib';

/** Times of day: dawn, dusk (the lamplighter's round) and the standalone rainy-day piece. */

// ------------------------------------------------------------------------------------------------- dawn
/**
 * "First Light" - Eb major, 66 bpm. A short rising cue that loops gently: bells climb the theme's head three times,
 * each a little higher, over a bass that walks up; in B the flute stretches the head to half speed while plucked
 * arpeggios rise and a kalimba twitters like the first birds.
 * Chords: A = I vi IV V | I ii IV V     B = IV I/3 ii V | IV vi ii V
 */
const dawn: MusicDef = {
  id: 'dawn',
  title: 'First Light',
  bpm: 66,
  meter: 4,
  key: 'Eb',
  scale: 'major',
  gain: 0.92,
  instruments: {
    bell: P.bell({ gain: 0.22, decay: 3.2, bright: 0.35 }),
    flute: P.flute({ gain: 0.28, breath: 0.45 }),
    gtr: P.gtr({ gain: 0.32, decay: 2.4, bright: 0.38 }),
    kal: P.kal({ gain: 0.2, decay: 0.8, bright: 0.6 }),
    pad: P.pad({ gain: 0.085, attack: 2.2, release: 2.6, bright: 0.35 }),
    bass: P.bass({ gain: 0.15, bright: 0.25 }),
  },
  tracks: {
    bell: {
      inst: 'bell', octave: 4, grid: 2, reverb: 0.6, pan: 0.15, vary: { humanize: 0.015, velocity: 0.12 },
      patterns: {
        a: `${HEAD} | .:8 | ${shift(HEAD, 3)} | .:8 | ${shift(HEAD, 7)} | .:8 | 3':2 5' 6' 1'':4 | .:8`,
      },
    },
    flute: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.5, pan: -0.1, vary: { humanize: 0.015 },
      patterns: { b: `${stretch(HEAD, 2)} | 5:8 | 4:4 2:4 | ${stretch("3:2 5 6 2':3 1'", 2)} | ${TURN} | .:8` },
    },
    gtr: {
      inst: 'gtr', octave: 3, grid: 2, reverb: 0.35, pan: -0.25, vary: { velocity: 0.2, humanize: 0.01, drop: 0.05 },
      patterns: { b: arp([-3, 3, 2, -2, -3, -1, 2, -2], '0 1 2 3 4 3 2 1') },
    },
    kal: {
      inst: 'kal', octave: 6, grid: 4, reverb: 0.5, pan: 0.35, vary: { drop: 0.3, humanize: 0.02, velocity: 0.3 },
      patterns: { birds: '.:10 5 6 5:2 .:2 | .:16 | .:6 3?0.5 5 3:2 .:6 | .:16 | .:8 6 5 6 1\':2 .:3 | .:16 | .:16 | .:16' },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.6,
      patterns: {
        a: voice('1+3+5:4 | 6,+1+3:4 | 4+6+1:4 | 5+7+2:4 | 1+3+5:4 | 2+4+6:4 | 4+6+1:4 | 5+1+2:2 5+7+2:2', 1, 10),
        b: voice('4+6+1:4 | 3+5+1:4 | 2+4+6:4 | 5+7+2:4 | 4+6+1:4 | 6,+1+3:4 | 2+#4+6:2 5+7+2:2 | 5+1+2:2 5+7+2:2', 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.15, vary: { velocity: 0.1 },
      patterns: {
        a: '1:4 | 6,:4 | 4,:4 | 5,:4 | 1:4 | 2:4 | 4,:2 3:2 | 5,:4',
        b: '4,:4 | 3:4 | 2:4 | 5,:4 | 4,:4 | 6,:4 | 2:4 | 5,:4',
      },
    },
  },
  sections: {
    A: { bars: 8, play: { bell: 'a', pad: 'a', bass: 'a' } },
    B: { bars: 8, play: { flute: 'b', gtr: 'b', kal: 'birds', pad: 'b', bass: 'b' } },
  },
  arrangement: ['A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- dusk
/**
 * "Lamplighter's Round" - Bb major, 68 bpm. The lantern-lighting hour: the whole theme on a warm plucked string with
 * a slow flute counter-melody beneath; in B the lamplighter walks (steady plucked quarters) and the flute hums her
 * tune. Layer `lanterns_lit`: high chimes, as if every lantern had a wind-bell.
 * Chords: A = the theme's (I V vi II-V | IV I vi-V I)    B = IV I/3 ii V | IV I vi-V V
 */
const dusk: MusicDef = {
  id: 'dusk',
  title: "Lamplighter's Round",
  bpm: 68,
  meter: 4,
  key: 'Bb',
  scale: 'major',
  swing: 0.1,
  gain: 0.82,
  layers: { lanterns_lit: { default: 0, fade: 4, note: 'chimes' }, rain: { default: 0, fade: 5, note: 'drops' } },
  instruments: {
    lead: P.gtr({ gain: 0.46, decay: 2.6, bright: 0.5 }),
    walk: P.gtr({ gain: 0.26, decay: 1.2, bright: 0.3 }),
    flute: P.lowFlute({ gain: 0.28 }),
    pad: P.pad({ gain: 0.075 }),
    bass: P.bass({ gain: 0.16 }),
    chime: P.bell({ gain: 0.12, decay: 2.4, bright: 0.55 }),
  },
  tracks: {
    lead: {
      inst: 'lead', octave: 4, grid: 2, reverb: 0.38, pan: 0.12, vary: { humanize: 0.012, velocity: 0.12 },
      patterns: { a: THEME, t: `5:4 3:4 | ${TURN}` },
    },
    flute: {
      inst: 'flute', octave: 3, grid: 2, reverb: 0.5, pan: -0.15, vary: { humanize: 0.015, velocity: 0.08 },
      patterns: {
        counter: '5:8 | 5:4 4:4 | 3:8 | 2:8 | 6,:4 1:4 | 5:8 | 3:4 2:4 | 1:8',
        hum: { notes: "1':4 6:2 5:2 | 3:4 5:4 | 6:2 5 4 2:4 | 5:8 | 1':4 2':2 1':2 | 5:4 3:4 | 3:2 2 1 6,:2 2:2 | 5,:8", octave: 4 },
      },
    },
    walk: {
      inst: 'walk', octave: 3, grid: 1, reverb: 0.25, pan: -0.25, vary: { velocity: 0.2, humanize: 0.01 },
      patterns: { b: "4, 1 4 1 | 3, 1 3 5 | 2 4 6 4 | 5, 2 5 7, | 4, 1 4 6 | 1 3 5 3 | 6, 1 5, 2 | 5, 2 5 2" },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.55,
      patterns: {
        a: voice(THEME_CHORDS.join(' | '), 1, 10),
        b: voice('4+6+1:4 | 3+5+1:4 | 2+4+6:4 | 5+7+2:4 | 4+6+1:4 | 1+3+5:4 | 6,+1+3:2 5+7+2:2 | 5+7+2:4', 1, 10),
        t: voice('4+6+1:4 | 2+#4+6:2 5+7+2:2', 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.12, vary: { velocity: 0.1 },
      patterns: {
        a: THEME_BASS,
        b: '4,:2 1:2 | 3:2 1:2 | 2:2 6,:2 | 5,:2 2:2 | 4,:2 1:2 | 1:2 5,:2 | 6,:2 5,:2 | 5,:4',
        t: '4,:2 1:2 | 2:2 5,:2',
      },
    },
    chime: {
      inst: 'chime', octave: 5, grid: 2, layer: 'lanterns_lit', reverb: 0.7, pan: 0.4, vary: { humanize: 0.04, velocity: 0.35 },
      patterns: {
        c: "1?0.5 . . 5?0.4 . 3?0.5 . . | . 6?0.4 . . 2'?0.3 . 5?0.4 . | 3?0.5 . . . 1'?0.4 . 6?0.3 . | . . 5?0.5 . . 2?0.4 . .",
        t: "1?0.5 . . 5?0.4 . 3?0.5 . . | . 6?0.4 . . 2'?0.3 . 5?0.4 .",
      },
    },
    drops: {
      inst: P.kal({ gain: 0.14, decay: 0.7, bright: 0.65 }), octave: 6, grid: 2, layer: 'rain', reverb: 0.6, vary: { drop: 0.5, humanize: 0.03 },
      patterns: { r: '1 . 5 . 3 . . 2 | . 5 . 1\' . 3 . .' },
    },
  },
  sections: {
    A: { bars: 8, play: { lead: 'a', flute: 'counter', pad: 'a', bass: 'a', chime: 'c', drops: 'r' } },
    B: { bars: 8, play: { walk: 'b', flute: 'hum', pad: 'b', bass: 'b', chime: 'c', drops: 'r' } },
    T: { bars: 2, play: { lead: 't', pad: 't', bass: 't', chime: 't', drops: 'r' } },
  },
  arrangement: ['A', 'B', 'A', 'T'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- rain
/**
 * "Paper Screens" - Ab major, 70 bpm. The standalone rainy-day piece for a piano-like mallet: right hand melody,
 * left hand broken chords, a very soft pad, raindrop mallets high up. B: the theme's settling half, then a new
 * descending answer. (The season tracks also carry a `rain` layer; atmosphere plays this one only where a map asks.)
 * Chords: A = I iii IV I | vi ii V V    B = IV I vi-V I | IV iii ii V
 */
const rain: MusicDef = {
  id: 'rain',
  title: 'Paper Screens',
  bpm: 70,
  meter: 4,
  key: 'Ab',
  scale: 'major',
  swing: 0.08,
  gain: 1.06,
  instruments: {
    rh: P.piano({ gain: 0.36 }),
    lh: P.piano({ gain: 0.24, decay: 1.8, bright: 0.25 }),
    pad: P.pad({ gain: 0.06, bright: 0.3 }),
    drops: P.kal({ gain: 0.13, decay: 0.6, bright: 0.7 }),
  },
  tracks: {
    rh: {
      inst: 'rh', octave: 4, grid: 2, reverb: 0.45, pan: 0.1, vary: { humanize: 0.015, velocity: 0.12 },
      patterns: {
        a: `5:3 3 1:2 3:2 | 2:3 3 5:4 | 6:3 5 4:2 1:2 | 3:6 .:2 | 1':3 7 6:2 3:2 | 4:3 3 2:4 | 5:2 7, 2 5:4 | ${TURN}`,
        b: `${THEME_B.replace('1:6 .:2', '1:4 .:4')} | 4:2 5 6 1':4 | 3:2 5 6 5:4 | 2:2 3 4 6:4 | 5:6 .:2`,
      },
    },
    lh: {
      inst: 'lh', octave: 3, grid: 2, reverb: 0.4, pan: -0.15, vary: { velocity: 0.2, humanize: 0.01, drop: 0.06 },
      patterns: {
        a: arp([1, 3, -3, 1, -1, 2, -2, -2], '0 1 2 1 3 1 2 1'),
        b: arp([-3, 1, -1, 1, -3, 3, 2, -2], '0 1 2 1 3 1 2 1'),
      },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.6,
      patterns: {
        a: voice('1+3+5:4 | 3+5+7:4 | 4+6+1:4 | 1+3+5:4 | 6,+1+3:4 | 2+4+6:4 | 5+7+2:4 | 5+7+2:4', 1, 10),
        b: voice('4+6+1:4 | 1+3+5:4 | 6,+1+3:2 5+7+2:2 | 1+3+5:4 | 4+6+1:4 | 3+5+7:4 | 2+4+6:4 | 5+7+2:4', 1, 10),
      },
    },
    drops: {
      inst: 'drops', octave: 6, grid: 4, reverb: 0.65, pan: 0.3, vary: { drop: 0.55, humanize: 0.04, velocity: 0.4 },
      patterns: { r: '5 . . . . . 3 . . . . . . 1\' . . | . . . 6 . . . . 2 . . . . . 5 . | . 3 . . . . . . 6 . . . . 1\' . . | . . . . . 5 . . . . 2 . . . . .' },
    },
  },
  sections: {
    A: { bars: 8, play: { rh: 'a', lh: 'a', pad: 'a', drops: 'r' } },
    B: { bars: 8, play: { rh: 'b', lh: 'b', pad: 'b', drops: 'r' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

export default [dawn, dusk, rain] satisfies MusicDef[];
