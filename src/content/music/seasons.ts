import type { MusicDef } from '@/core/schema/audio';
import { arp, fig, HEAD, P, THEME_A, TURN, voice } from './_lib';

/** Season day tracks (spring lives in spring-day.ts). Each has a `rain` layer: percussion out, raindrop mallets in. */

// ------------------------------------------------------------------------------------------------- summer
/**
 * "Paddy Haze" - G major, a lazy swaying 6/8 (meter 6 at 132 eighths per minute, one step per eighth).
 * A (16 bars): the flute's long-breathed tune over plucked arpeggios and a soft hand drum.
 * B (8 bars): the main theme re-barred into 6/8 on the kalimba while the flute holds long notes.
 * Chords: A = I IV I V vi IV ii V | I IV I V vi IV V I    B = I V vi II-V IV I vi-V I
 */
const SUMMER_ARP = '0 1 2 3 2 1';
const summer: MusicDef = {
  id: 'summer.day',
  title: 'Paddy Haze',
  bpm: 132,
  meter: 6,
  key: 'G',
  scale: 'major',
  gain: 0.8,
  layers: { rain: { default: 0, fade: 5, note: 'hand drum out, raindrop mallets in' } },
  instruments: {
    gtr: P.gtr({ gain: 0.36, decay: 2.2, bright: 0.4 }),
    flute: P.flute({ gain: 0.3, vibrato: { rate: 4.6, depth: 14, delay: 0.35 } }),
    kal: P.kal({ gain: 0.3 }),
    pad: P.pad({ gain: 0.07 }),
    bass: P.bass({ gain: 0.16 }),
    hand: P.hand({ gain: 0.26 }),
  },
  tracks: {
    gtr: {
      inst: 'gtr', octave: 3, grid: 1, reverb: 0.32, pan: -0.2, vary: { velocity: 0.22, humanize: 0.01, drop: 0.05 },
      patterns: {
        a: arp([1, -3, 1, -2, -1, -3, 3, -2, 1, -3, 1, -2, -1, 2, -2, 1], SUMMER_ARP),
        b: [arp([1, -2, -1], SUMMER_ARP), `${fig("2 #4 6 2'", '0 1 2')} ${fig('5, 2 5', '0 1 2')}`,
          arp([-3, 1], SUMMER_ARP), `${fig("6, 3 6", '0 1 2')} ${fig('5, 2 5', '0 1 2')}`, '1 5 1\':4'].join(' | '),
        intro: arp([1, -3], SUMMER_ARP),
      },
    },
    flute: {
      inst: 'flute', octave: 4, grid: 1, reverb: 0.42, pan: 0.12, vary: { humanize: 0.014, velocity: 0.1 },
      patterns: {
        a: '3:3 5:2 6 | 6:4 5:2 | 2:3 3:2 5 | 2:6 | 1:3 2:2 3 | 6:4 5:2 | 3:3 2:2 1 | 2:3 .:3 | '
          + "3:3 5:2 6 | 1':4 6:2 | 5:3 3:2 2 | 2:3 1:2 7, | 6,:3 1:2 3 | 4:4 3:2 | 2:6 | 1:6",
        a2: '3:3 5:2 6 | 6:4 5:2 | 2:3 3:2 5 | 2:6 | 1:3 2:2 3 | 6:3 1\':2 6 | 5:3 3:2 1 | 2:3 .:3 | '
          + "3:3 5:2 6 | 1':4 2':2 | 1':3 6:2 5 | 3:3 2:2 1 | 6,:3 1:2 3 | 4:2 3 2:3 | 2:6 | 1:6",
        hold: "5:6 | 5:6 | 1':6 | 7:6 | 6:6 | 5:6 | 3:3 2:3 | 1:6",
      },
    },
    kal: {
      inst: 'kal', octave: 4, grid: 1, reverb: 0.38, pan: 0.28, vary: { velocity: 0.15, humanize: 0.01, ghost: 0.08 },
      patterns: {
        // the theme in 6/8: climb, answer, higher climb, lantern turn | settling
        b: "3:2 5 6 1':2 | 6 5:2 3 2:2 | 3:2 5 6 2':2 | 1' 6:2 #4 5:2 | 6:3 5 3:2 | 1:2 2 3 5:2 | 3:2 2 1 6,:2 | 1:3 .:3",
      },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.5,
      patterns: {
        a: voice('1+3+5:6 | 4+6+1:6 | 1+3+5:6 | 5+7+2:6 | 6+1+3:6 | 4+6+1:6 | 3+5+7:6 | 5+7+2:6 | 1+3+5:6 | 4+6+1:6 | 1+3+5:6 | 5+7+2:6 | 6+1+3:6 | 2+4+6:6 | 5+7+2:6 | 1+3+5:6', 1, 10),
        b: voice('1+3+5:6 | 5+7+2:6 | 6+1+3:6 | 2+#4+6:4 5+7+2:2 | 4+6+1:6 | 1+3+5:6 | 6+1+3:3 5+7+2:3 | 1+3+5:6', 1, 10),
        intro: voice('1+3+5:6 | 4+6+1:6', 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.1, vary: { velocity: 0.12 },
      patterns: {
        a: '1:3 5,:3 | 4,:3 1:3 | 1:3 5,:3 | 5,:3 2:3 | 6,:3 3:3 | 4,:3 1:3 | 3:3 7,:3 | 5,:3 2:2 5, | '
          + '1:3 5,:3 | 4,:3 1:3 | 1:3 5,:3 | 5,:3 2:3 | 6,:3 3:3 | 2:3 6,:3 | 5,:3 2:3 | 1:6',
        b: '1:3 5,:3 | 5,:3 2:3 | 6,:3 3:3 | 2:4 5,:2 | 4,:3 1:3 | 1:3 5,:3 | 6,:3 5,:3 | 1:6',
      },
    },
    hand: {
      inst: 'hand', grid: 1, reverb: 0.15, unless: 'rain', vary: { drop: 0.1, velocity: 0.25, humanize: 0.008 },
      patterns: { p: 'dum . sh tek . sh?0.6 | dum . sh?0.5 tek sh tam?0.25', t: 'dum . sh tek . sh | dum . tek tek . .' },
    },
    drops: {
      inst: P.kal({ gain: 0.16, decay: 0.7, bright: 0.7 }), octave: 6, grid: 1, layer: 'rain', reverb: 0.6, vary: { drop: 0.5, humanize: 0.03 },
      patterns: { r: "5 . 3 . 1' . | . 6 . 2 . 5" },
    },
  },
  sections: {
    intro: { bars: 2, play: { gtr: 'intro', pad: 'intro' } },
    A: { bars: 16, play: { gtr: 'a', flute: { pick: ['a', 'a2'] }, pad: 'a', bass: 'a', hand: 'p', drops: 'r' } },
    B: { bars: 8, play: { gtr: 'b', kal: 'b', flute: { pick: ['hold'], chance: 0.6 }, pad: 'b', bass: 'b', hand: 'p', drops: 'r' } },
  },
  arrangement: ['intro', 'A', 'B', 'A', 'B'],
  loop: 'A',
};

// ------------------------------------------------------------------------------------------------- autumn
/**
 * "Long Shadows" - A dorian, 72 bpm. Wistful: kalimba lines that fall, a low flute that answers rising.
 * A: falling kalimba phrases, flute answers in the gaps. B: the theme in dorian on the low flute (C E F# A ...), its
 * lantern turn F# D# E landing on v. T: two-bar turnaround (IV, v) back to i.
 * Chords: A = i VII IV i | i VII IV v    B = i III IV II-v | i VII IV v
 */
const autumn: MusicDef = {
  id: 'autumn.day',
  title: 'Long Shadows',
  bpm: 72,
  meter: 4,
  key: 'A',
  scale: 'dorian',
  swing: 0.1,
  gain: 0.82,
  layers: { rain: { default: 0, fade: 5, note: 'brushes out, raindrop mallets in' } },
  instruments: {
    kal: P.kal({ gain: 0.34, decay: 1.6, bright: 0.38 }),
    flute: P.lowFlute(),
    gtr: P.gtr({ gain: 0.3, decay: 2.4, bright: 0.35 }),
    pad: P.pad({ gain: 0.075, bright: 0.32 }),
    bass: P.bass({ gain: 0.17 }),
    hand: P.hand({ gain: 0.2 }),
  },
  tracks: {
    kal: {
      inst: 'kal', octave: 4, grid: 2, reverb: 0.4, pan: 0.22, vary: { velocity: 0.15, humanize: 0.012, ghost: 0.1 },
      patterns: {
        a: "5:3 4 3:2 1:2 | 2:3 1 7,:4 | 6:3 5 4:2 2:2 | 1:6 .:2 | 1':3 7 6:2 5:2 | 4:3 3 2:4 | 6,:2 1 2 4:3 2 | 2:6 .:2",
        a2: "5:3 4 3 2 1:2 | 2:3 1 7,:4 | 6:3 5 4 3 2:2 | 1:6 .:2 | 1':3 7 6 5 4 5 | 4:3 3 2:4 | 6,:2 1 2 4:2 3 2 | 2:6 .:2",
        b: ".:32 | 5:3 4 3:2 1:2 | 2:3 1 7,:4 | 6:3 5 4:2 2:2 | 2:4 .:4",
      },
    },
    flute: {
      inst: 'flute', octave: 3, grid: 2, reverb: 0.45, pan: -0.12, vary: { humanize: 0.015, velocity: 0.08 },
      patterns: {
        a: '.:8 | .:6 5 7 | .:8 | .:4 1 2 3:2 | .:8 | .:6 1 2 | .:8 | 6:2 #4:2 5:4',
        b: { notes: `${THEME_A} | .:32`, octave: 4 },
        t: "4:4 3:2 2:2 | 6:2 #4:2 5:4",
      },
    },
    gtr: {
      inst: 'gtr', octave: 3, grid: 2, reverb: 0.3, pan: -0.25, vary: { velocity: 0.2, humanize: 0.01, drop: 0.06 },
      patterns: {
        a: arp([1, 0, -3, 1, 1, 0, -3, -2], '0:2 2:2 1 3 2:2'),
        b: [arp([1, 3, -3], '0:2 2:2 1 3 2:2'), "2:2 2':2 5, 7, 5:2", arp([1, 0, -3, -2], '0:2 2:2 1 3 2:2')].join(' | '),
        t: `${arp([-3], '0:2 2:2 1 3 2:2')} | 2:2 2':2 5, 7, 5:2`,
      },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.55,
      patterns: {
        a: voice('1+3+5:4 | 7,+2+4:4 | 4+6+1:4 | 1+3+5:4 | 1+3+5:4 | 7,+2+4:4 | 4+6+1:4 | 5+7+2:4', 1, 10),
        b: voice('1+3+5+6:4 | 3+5+7:4 | 4+6+1:4 | 2+#4+6:2 5+7+2:2 | 1+3+5:4 | 7,+2+4:4 | 4+6+1:4 | 5+7+2:4', 1, 10),
        t: voice('4+6+1:4 | 2+#4+6:2 5+7+2:2', 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.12, vary: { velocity: 0.1 },
      patterns: {
        a: '1:3 5, | 7,:3 4, | 4,:3 1 | 1:4 | 1:3 5, | 7,:3 4, | 4,:3 1 | 5,:4',
        b: '1:3 5, | 3:3 7, | 4,:3 1 | 2:2 5,:2 | 1:3 5, | 7,:3 4, | 4,:3 1 | 5,:4',
        t: '4,:4 | 2:2 5,:2',
      },
    },
    hand: {
      inst: 'hand', grid: 2, reverb: 0.2, unless: 'rain', vary: { drop: 0.25, velocity: 0.3, humanize: 0.01 },
      patterns: { p: '. . sh . . . sh?0.6 . | dum?0.5 . sh . . . sh tam?0.2' },
    },
    drops: {
      inst: P.kal({ gain: 0.15, decay: 0.8, bright: 0.65 }), octave: 6, grid: 2, layer: 'rain', reverb: 0.6, vary: { drop: 0.5, humanize: 0.03 },
      patterns: { r: '1 . 5 . 3 . . 2 | . 5 . 1\' . 3 . .' },
    },
  },
  sections: {
    A: { bars: 8, play: { kal: { pick: ['a', 'a2'] }, flute: 'a', gtr: 'a', pad: 'a', bass: 'a', hand: 'p', drops: 'r' } },
    B: { bars: 8, play: { flute: 'b', kal: 'b', gtr: 'b', pad: 'b', bass: 'b', drops: 'r' } },
    T: { bars: 2, play: { flute: 't', gtr: 't', pad: 't', bass: 't', drops: 'r' } },
  },
  arrangement: ['A', 'B', 'A', 'T', 'B', 'T'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- winter
/**
 * "Stillsnow" - C major, 58 bpm. Sparse and bell-like with lots of air: bells hold the theme's head, then wait;
 * a soft mallet answers in the gaps; the pad breathes; the bass only marks the downbeats.
 * A: bell phrases (picked per pass) over I IV vi V | I IV ii V.   B: slow falling mallet "snowfall", bells on the
 * lantern turn.  Rain layer (sleet days): high drip bells.
 */
const winter: MusicDef = {
  id: 'winter.day',
  title: 'Stillsnow',
  bpm: 58,
  meter: 4,
  key: 'C',
  scale: 'major',
  gain: 1.0,
  layers: { rain: { default: 0, fade: 5, note: 'high drip bells' } },
  instruments: {
    bell: P.bell({ gain: 0.24, decay: 3.4, bright: 0.32 }),
    kal: P.piano({ gain: 0.3 }),
    pad: P.pad({ gain: 0.08, attack: 2, release: 3, bright: 0.3 }),
    bass: P.bass({ gain: 0.15, bright: 0.2, release: 1 }),
  },
  tracks: {
    bell: {
      inst: 'bell', octave: 5, grid: 2, reverb: 0.6, pan: 0.15, vary: { humanize: 0.02, velocity: 0.15 },
      patterns: {
        a1: `${HEAD} | 5:6 .:2 | .:8 | 2:2 3 5 3:4 | 2:6 .:2 | .:8 | 6,:2 1 2 5,:4 | .:8`,
        a2: `${HEAD} | 5:4 6:4 | .:8 | 2:6 .:2 | 3:2 5 6 2':3 1' | 6:6 .:2 | .:8 | .:8`,
        a3: '.:8 | 5:2 6 5 6:4 | .:8 | 2:6 .:2 | .:8 | 1:2 2 3 5:4 | .:8 | 2:6 .:2',
        b: `.:24 | ${TURN} | .:16 | 6:2 #4:2 5:2 . 3 | 1:8`,
      },
    },
    kal: {
      inst: 'kal', octave: 4, grid: 2, reverb: 0.5, pan: -0.2, vary: { humanize: 0.02, velocity: 0.2, drop: 0.08 },
      patterns: {
        a: ".:8 | .:4 1':2 6:2 | 5:2 . 3 1:4 | .:8 | .:8 | .:4 4:2 6:2 | 5:8 | .:4 7,:2 2:2",
        b: "5':2 4' 2' 1':2 6 5 | 3:4 .:4 | 6:2 5 3 2:2 1 2 | 3:4 .:4 | 1':2 6 5 4:2 2 1 | 2:4 .:4 | 3:2 2 1 6,:2 5, 6, | 1:4 .:4",
      },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.65,
      patterns: {
        a: voice('1+3+5:4 | 4+6+1:4 | 6,+1+3:4 | 5,+7,+2:4 | 1+3+5:4 | 4+6+1:4 | 2+4+6:4 | 5,+7,+2:4', 1, 10),
        b: voice('4+6+1:4 | 1+3+5:4 | 6,+1+3:4 | 2+#4+6:2 5,+7,+2:2 | 4+6+1:4 | 1+3+5:4 | 6,+1+3:2 5,+7,+2:2 | 1+3+5:4', 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.2, vary: { drop: 0.15, velocity: 0.1 },
      patterns: {
        a: '1:4 | 4,:4 | 6,:4 | 5,:4 | 1:4 | 4,:4 | 2:4 | 5,:4',
        b: '4,:4 | 1:4 | 6,:4 | 2:2 5,:2 | 4,:4 | 1:4 | 6,:2 5,:2 | 1:4',
      },
    },
    drip: {
      inst: P.bell({ gain: 0.09, decay: 1.6, bright: 0.8 }), octave: 6, grid: 2, layer: 'rain', reverb: 0.7, vary: { drop: 0.6, humanize: 0.04 },
      patterns: { r: '1 . 5 3 . . 6 . | . 2 . 5 . 1\' . .' },
    },
  },
  sections: {
    A1: { bars: 8, play: { bell: 'a1', pad: 'a', bass: 'a', drip: 'r' } },
    A2: { bars: 8, play: { bell: 'a2', kal: 'a', pad: 'a', bass: 'a', drip: 'r' } },
    A3: { bars: 8, play: { bell: 'a3', kal: { pick: ['a'], chance: 0.6 }, pad: 'a', bass: 'a', drip: 'r' } },
    B: { bars: 8, play: { kal: 'b', bell: 'b', pad: 'b', bass: 'b', drip: 'r' } },
  },
  arrangement: ['A1', 'A2', 'B', 'A3', 'B'],
  loop: 0,
};

export default [summer, autumn, winter] satisfies MusicDef[];
