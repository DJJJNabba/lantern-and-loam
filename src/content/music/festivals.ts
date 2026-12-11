import type { MusicDef } from '@/core/schema/audio';
import { P, THEME, THEME_3, THEME_BASS, THEME_CHORDS, voice } from './_lib';

/**
 * Festivals. `festival` is the general daytime dance; `festival.night` the glowing evening ones (Firefly Vigil,
 * Lanternfall); `festival.winter` the Long Night Kindling, where the theme becomes a carol sung as a round.
 */

// ------------------------------------------------------------------------------------------------- festival
/**
 * "Flags on the Crane" - G major, 2/4 at 116 bpm. A lively village dance: oom-pah bass and chords, hand claps on the
 * off-beats, a flute reel. B: the main theme as a dance tune on the kalimba (the 4/4 theme in sixteenths, one 2/4 bar
 * per theme bar), the flute answering. Chords: A = I I IV I | I IV V I || I I IV I | IV I V I
 */
const OP = (r: string, c: string) => `${r} . ${c} .`;
const festival: MusicDef = {
  id: 'festival',
  title: 'Flags on the Crane',
  bpm: 116,
  meter: 2,
  key: 'G',
  scale: 'major',
  swing: 0.15,
  gain: 0.78,
  instruments: {
    flute: P.flute({ gain: 0.3, vibrato: { rate: 5.8, depth: 12, delay: 0.15 } }),
    kal: P.kal({ gain: 0.34, bright: 0.55 }),
    gtr: P.gtr({ gain: 0.26, decay: 0.6, bright: 0.45 }),
    bass: P.bass({ gain: 0.19, bright: 0.4 }),
    clap: P.hand({ gain: 0.3 }),
  },
  tracks: {
    flute: {
      inst: 'flute', octave: 5, grid: 2, reverb: 0.3, pan: 0.15, vary: { humanize: 0.006, velocity: 0.1, ghost: 0.05 },
      patterns: {
        a: "5 3 5 1' | 6 5 3:2 | 4 2 4 6 | 5 3 1:2 | 5 3 5 1' | 2' 1' 6 5 | 6 5 4 2 | 1:4 | "
          + "5 3 5 1' | 6 5 3:2 | 4 2 4 6 | 5 3 1:2 | 3' 2' 1' 6 | 5 6 1':2 | 2' 1' 7 2' | 1':4",
        b: ".:32 | 6 5 3 5 | 6:4 | 1' 6 5 3 | 2:4 | 3 5 6 1' | 2':2 1':2 | 6 #4 5 7, | 1:4",
      },
    },
    kal: {
      inst: 'kal', octave: 4, grid: 4, reverb: 0.25, pan: -0.15, vary: { velocity: 0.12, humanize: 0.004 },
      patterns: { b: { notes: `${THEME} | .:64`, grid: 4 } },
    },
    gtr: {
      inst: 'gtr', octave: 3, grid: 2, reverb: 0.18, pan: -0.25, vary: { velocity: 0.2, humanize: 0.004 },
      patterns: {
        a: [OP('.', '3+5+1\''), OP('.', '3+5+1\''), OP('.', '4+6+1\''), OP('.', '3+5+1\''), OP('.', '3+5+1\''), OP('.', '4+6+1\''), OP('.', '2+5+7,'), OP('.', '3+5+1\''),
          OP('.', '3+5+1\''), OP('.', '3+5+1\''), OP('.', '4+6+1\''), OP('.', '3+5+1\''), OP('.', '4+6+1\''), OP('.', '3+5+1\''), OP('.', '2+5+7,'), OP('.', '3+5+1\'')].join(' | '),
        b: [OP('.', '3+5+1\''), OP('.', '2+5+7,'), OP('.', '1+3+6'), '. . 2+#4+6 2+5+7,', OP('.', '4+6+1\''), OP('.', '3+5+1\''), '. . 1+3+6 2+5+7,', OP('.', '3+5+1\''),
          OP('.', '4+6+1\''), OP('.', '4+6+1\''), OP('.', '3+5+1\''), OP('.', '2+5+7,'), OP('.', '1+3+6'), OP('.', '2+4+6'), '. . 2+#4+6 2+5+7,', OP('.', '3+5+1\'')].join(' | '),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 2, reverb: 0.08, vary: { velocity: 0.12 },
      patterns: {
        a: [OP('1', '.'), OP('5,', '.'), OP('4,', '.'), OP('1', '.'), OP('1', '.'), OP('4,', '.'), OP('5,', '.'), OP('1', '.'),
          OP('1', '.'), OP('5,', '.'), OP('4,', '.'), OP('1', '.'), OP('4,', '.'), OP('1', '.'), OP('5,', '.'), '1 . 5, .'].join(' | '),
        b: [OP('1', '.'), OP('5,', '.'), OP('6,', '.'), '2 . 5, .', OP('4,', '.'), OP('1', '.'), '6, . 5, .', OP('1', '.'),
          OP('4,', '.'), OP('4,', '.'), OP('1', '.'), OP('5,', '.'), OP('6,', '.'), OP('2', '.'), '2 . 5, .', '1 . 5, .'].join(' | '),
      },
    },
    clap: {
      inst: 'clap', grid: 2, reverb: 0.15, vary: { drop: 0.06, velocity: 0.25, humanize: 0.005 },
      patterns: {
        p: 'dum . tek . | dum sh tek sh?0.5',
        fill: 'dum . tek . | dum sh tek sh | dum . tek . | dum sh tek sh | dum . tek . | dum sh tek sh | dum tek dum tek | tek tek tek tam',
      },
    },
  },
  sections: {
    A: { bars: 16, play: { flute: 'a', gtr: 'a', bass: 'a', clap: ['p', 'p', 'p', 'p', 'fill'] } },
    B: { bars: 16, play: { kal: 'b', flute: 'b', gtr: 'b', bass: 'b', clap: ['p', 'p', 'p', 'p', 'fill'] } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- festival.night
/**
 * "Fireflies on the Water" - Ab major, 3/4 at 58 bpm. Slow and glowing (Firefly Vigil, Lanternfall): a warm pad,
 * kalimba fireflies blinking at random, a flute melody that breathes; B: bells carry the theme in triple time.
 * Layer `lanterns_lit` adds high chimes.  Chords: A = I IV V I | vi ii I V    B = the theme's.
 */
const fnight: MusicDef = {
  id: 'festival.night',
  title: 'Fireflies on the Water',
  bpm: 58,
  meter: 3,
  key: 'Ab',
  scale: 'major',
  gain: 0.88,
  layers: { lanterns_lit: { default: 0, fade: 4, note: 'high chimes' } },
  instruments: {
    flute: P.flute({ gain: 0.28, breath: 0.45, vibrato: { rate: 4.4, depth: 14, delay: 0.45 } }),
    bell: P.bell({ gain: 0.22, decay: 3.4, bright: 0.34 }),
    fly: P.kal({ gain: 0.16, decay: 1.2, bright: 0.6 }),
    pad: P.pad({ gain: 0.085, bright: 0.38 }),
    bass: P.bass({ gain: 0.14, bright: 0.2 }),
    chime: P.bell({ gain: 0.1, decay: 2.2, bright: 0.6 }),
  },
  tracks: {
    flute: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.55, pan: 0.12, vary: { humanize: 0.02, velocity: 0.08 },
      patterns: { a: '5:4 3 2 | 1:6 | 2:2 3 5:3 | 3:6 | 6:4 5 3 | 2:4 1 2 | 3:6 | 2:6' },
    },
    bell: {
      inst: 'bell', octave: 5, grid: 2, reverb: 0.65, pan: -0.15, vary: { humanize: 0.015, velocity: 0.1 },
      patterns: { b: THEME_3 },
    },
    fly: {
      inst: 'fly', octave: 5, grid: 2, reverb: 0.7, pan: 0.35, vary: { humanize: 0.05, velocity: 0.4 },
      patterns: { f: "5?0.3 . . 1'?0.2 . . | . . 3?0.3 . . 6?0.2 | . 2'?0.25 . . . . | 5?0.2 . . . 3?0.3 ." },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.65,
      patterns: {
        a: voice('1+3+5:3 | 4+6+1:3 | 5+7+2:3 | 1+3+5:3 | 6,+1+3:3 | 2+4+6:3 | 1+3+5:3 | 5+7+2:3', 1, 10),
        b: voice('1+3+5:3 | 5+7+2:3 | 6,+1+3:3 | 2+#4+6:2 5+7+2:1 | 4+6+1:3 | 1+3+5:3 | 6,+1+3:2 5+7+2:1 | 1+3+5:3', 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.2,
      patterns: {
        a: '1:3 | 4,:3 | 5,:3 | 1:3 | 6,:3 | 2:3 | 1:3 | 5,:3',
        b: '1:3 | 5,:3 | 6,:3 | 2:2 5, | 4,:3 | 1:3 | 6,:2 5, | 1:3',
      },
    },
    chime: {
      inst: 'chime', octave: 6, grid: 2, layer: 'lanterns_lit', reverb: 0.75, pan: 0.4, vary: { humanize: 0.04, velocity: 0.35 },
      patterns: { c: "1?0.4 . . 5?0.3 . . | . 3?0.4 . . . . | 6?0.3 . . . 2?0.3 . | . . 5?0.4 . . ." },
    },
  },
  sections: {
    A: { bars: 8, play: { flute: 'a', fly: 'f', pad: 'a', bass: 'a', chime: 'c' } },
    B: { bars: 8, play: { bell: 'b', fly: 'f', pad: 'b', bass: 'b', chime: 'c' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- festival.winter
/**
 * "Long Night Kindling" - G major, 72 bpm. The theme as a carol sung as a ROUND. The round tune (6 bars) is built from
 * the theme's climb and fits one two-bar progression (I | IV V), so three voices can enter two bars apart:
 *   V  the flute sings the round tune alone          R  bell, flute, kalimba enter in turn (a three-part round)
 *   C  all together: the full theme as a carol         tag  a held I with bells, the lanterns kindling
 */
const SEG1 = "3:2 5 6 1':3 6 | 6:2 4:2 5:2 #4 5";
const SEG2 = '5:4 3:4 | 4:4 2:4';
const SEG3 = '1:2 5, 1 3:2 1:2 | 4,:2 6, 4, 5,:2 7, 5,';
const ROUND = `${SEG1} | ${SEG2} | ${SEG3}`;
const LOOP_PAD = voice('1+3+5:4 | 4+6+1:2 5+7+2:2', 1, 10);
const fwinter: MusicDef = {
  id: 'festival.winter',
  title: 'Long Night Kindling',
  bpm: 72,
  meter: 4,
  key: 'G',
  scale: 'major',
  gain: 0.82,
  instruments: {
    bell: P.bell({ gain: 0.18, decay: 3, bright: 0.36 }),
    flute: P.flute({ gain: 0.28, breath: 0.4 }),
    kal: P.kal({ gain: 0.3, decay: 1.6 }),
    pad: P.pad({ gain: 0.075, bright: 0.36 }),
    bass: P.bass({ gain: 0.15 }),
    gtr: P.gtr({ gain: 0.28, decay: 2.2, bright: 0.35 }),
  },
  tracks: {
    v1: { inst: 'bell', octave: 5, grid: 2, reverb: 0.55, pan: 0.25, vary: { humanize: 0.012 }, patterns: { r: `${ROUND} | ${ROUND}`, c: THEME, tag: "1:8 | 5,:4 1:4" } },
    v2: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.45, pan: -0.1, vary: { humanize: 0.015 },
      patterns: { solo: ROUND, r: { notes: `.:16 ${ROUND} ${SEG1} ${SEG2}`, beats: 48 }, c: THEME },
    },
    v3: { inst: 'kal', octave: 4, grid: 2, reverb: 0.4, pan: -0.3, vary: { humanize: 0.012, velocity: 0.1 }, patterns: { r: { notes: `.:32 ${ROUND} ${SEG1}`, beats: 48 } } },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.6,
      patterns: { loop: LOOP_PAD, c: voice(THEME_CHORDS.join(' | '), 1, 10), tag: '1+3+5:8' },
    },
    bass: { inst: 'bass', octave: 2, grid: 1, reverb: 0.15, patterns: { loop: '1:4 | 4,:2 5,:2', c: THEME_BASS, tag: '1:8' } },
    gtr: { inst: 'gtr', octave: 3, grid: 2, reverb: 0.35, pan: 0.3, vary: { velocity: 0.2, humanize: 0.01 }, patterns: { c: "1 5 1' 5 3' 5 1' 5 | 5, 2 5 2 7 2 5 2 | 6, 3 6 3 1' 3 6 3 | 2 #4 6 #4 5, 2 5 7, | 4, 1 4 1 6 1 4 1 | 1 5 1' 5 3' 5 1' 5 | 6, 3 6 3 5, 2 5 2 | 1 5 1' 3':5" } },
  },
  sections: {
    V: { bars: 6, play: { v2: 'solo', pad: 'loop', bass: 'loop' } },
    R: { bars: 12, play: { v1: 'r', v2: 'r', v3: 'r', pad: 'loop', bass: 'loop' } },
    C: { bars: 8, play: { v1: 'c', v2: 'c', gtr: 'c', pad: 'c', bass: 'c' } },
    tag: { bars: 2, play: { v1: 'tag', pad: 'tag', bass: 'tag' } },
  },
  arrangement: ['V', 'R', 'C', 'tag'],
  loop: 0,
};

export default [festival, fnight, fwinter] satisfies MusicDef[];
