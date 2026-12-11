import type { MusicDef } from '@/core/schema/audio';
import { arp, bars, fig, HEAD, P, shift, stretch, THEME_A, THEME_B, THEME_CHORDS, TURN, voice } from './_lib';

/** Kettlewick by day and its interiors (MapDef.music ids: village, teahouse, shop, inn, archive, school, hall, shrine, lodge). */

// ------------------------------------------------------------------------------------------------- village
/**
 * "Kettle Row" - C major, 104 bpm, swung. Friendly bustle: a woodblock ostinato, a plucked tune, wood-and-shaker
 * percussion. B: the kalimba quotes the theme's climb (bars 1-4) and the woodblock answers with a playful run.
 * Chords: A = I IV I V | I IV V I     B = I V vi II-V | IV I ii V
 */
const WOOD_I = "5 . 1' . 5 . 3 .", WOOD_IV = "6 . 1' . 6 . 4 .", WOOD_V = "5 . 7 . 5 . 2' .", WOOD_vi = "6 . 3' . 6 . 3 .", WOOD_ii = "6 . 2' . 6 . 4 .";
const village: MusicDef = {
  id: 'village',
  title: 'Kettle Row',
  bpm: 104,
  meter: 4,
  key: 'C',
  scale: 'major',
  swing: 0.3,
  gain: 0.96,
  layers: { rain: { default: 0, fade: 5, note: 'percussion out' } },
  instruments: {
    lead: P.gtr({ gain: 0.42, decay: 1.4, bright: 0.55 }),
    wood: P.wood({ gain: 0.2 }),
    kal: P.kal({ gain: 0.32 }),
    pad: P.pad({ gain: 0.06 }),
    bass: P.bass({ gain: 0.17, bright: 0.35 }),
    hand: P.hand({ gain: 0.24 }),
  },
  tracks: {
    lead: {
      inst: 'lead', octave: 4, grid: 2, reverb: 0.25, pan: 0.15, vary: { humanize: 0.008, velocity: 0.15, ghost: 0.06 },
      patterns: {
        a: "1 3 5 3 6:2 5:2 | 4 6 1' 6 5:4 | 3 5 1' 5 6 5 3:2 | 2:2 5,:2 7,:2 2:2 | 1 3 5 3 6:2 5:2 | 4 6 1' 2' 1':2 6:2 | 5 4 3 2 5,:2 7,:2 | 1:4 .:4",
        b: ".:32 | 4 3 4 6 1':2 6:2 | 5 3 1 3 5:4 | 2 1 2 4 6:2 4:2 | 2:2 5,:2 7,:2 5,:2",
      },
    },
    wood: {
      inst: 'wood', octave: 4, grid: 2, reverb: 0.15, pan: -0.25, vary: { drop: 0.12, velocity: 0.25, humanize: 0.006 },
      patterns: {
        a: bars(WOOD_I, WOOD_IV, WOOD_I, WOOD_V, WOOD_I, WOOD_IV, WOOD_V, WOOD_I),
        b: bars(WOOD_I, WOOD_V, WOOD_vi, WOOD_ii, WOOD_IV, WOOD_I, WOOD_ii, WOOD_V),
      },
    },
    kal: {
      inst: 'kal', octave: 5, grid: 2, reverb: 0.3, pan: 0.3, vary: { velocity: 0.15, humanize: 0.008 },
      patterns: { b: `${THEME_A} | .:32` },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.4,
      patterns: {
        a: voice('1+3+5:4 | 4+6+1:4 | 1+3+5:4 | 5+7+2:4 | 1+3+5:4 | 4+6+1:4 | 5+7+2:4 | 1+3+5:4', 1, 10),
        b: voice(`${THEME_CHORDS.slice(0, 4).join(' | ')} | 4+6+1:4 | 1+3+5:4 | 2+4+6:4 | 5+7+2:4`, 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 2, reverb: 0.08, vary: { velocity: 0.15 },
      patterns: {
        a: '1:3 5, 1:2 5,:2 | 4,:3 1 4,:2 6,:2 | 1:3 5, 1:2 3:2 | 5,:3 2 5,:2 7,:2 | 1:3 5, 1:2 5,:2 | 4,:3 1 4,:2 6,:2 | 5,:3 2 5,:2 7,:2 | 1:4 5,:2 1:2',
        b: '1:3 5, 1:2 3:2 | 5,:3 2 5,:2 7,:2 | 6,:3 3 6,:2 1:2 | 2:2 #4,:2 5,:2 7,:2 | 4,:3 1 4,:2 6,:2 | 1:3 5, 1:2 3:2 | 2:3 6, 2:2 4:2 | 5,:3 2 5,:2 7,:2',
      },
    },
    hand: {
      inst: 'hand', grid: 2, reverb: 0.12, unless: 'rain', vary: { drop: 0.1, velocity: 0.25, humanize: 0.005 },
      patterns: { p: 'clk . sh tok clk sh tok?0.6 sh | clk . sh tok clk sh tok tam?0.3' },
    },
  },
  sections: {
    A: { bars: 8, play: { lead: 'a', wood: 'a', pad: 'a', bass: 'a', hand: 'p' } },
    B: { bars: 8, play: { kal: 'b', lead: 'b', wood: 'b', pad: 'b', bass: 'b', hand: 'p' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- teahouse
/**
 * "Second Steeping" - D major, 60 bpm. Refined and unhurried: a solo plucked string speaks two bars, a breathy flute
 * answers two, over open fifths. B: the plucked string plays the theme's climb alone, the flute answers with the
 * settling half. T: a two-bar sigh back home.
 */
const teahouse: MusicDef = {
  id: 'teahouse',
  title: 'Second Steeping',
  bpm: 60,
  meter: 4,
  key: 'D',
  scale: 'major',
  swing: 0.08,
  gain: 1.0,
  instruments: {
    koto: P.gtr({ gain: 0.46, decay: 2.8, bright: 0.62 }),
    flute: P.flute({ gain: 0.3, breath: 0.5, vibrato: { rate: 4.2, depth: 16, delay: 0.45 } }),
    pad: P.pad({ gain: 0.06, bright: 0.3 }),
    bass: P.bass({ gain: 0.13, bright: 0.2 }),
  },
  tracks: {
    koto: {
      inst: 'koto', octave: 4, grid: 2, reverb: 0.42, pan: -0.15, vary: { humanize: 0.015, velocity: 0.15 },
      patterns: {
        a: "3 5 6:2 5 3 2:2 | 1:2 6,:2 1:4 | .:16 | 5 6 1':2 2':2 1' 6 | 5:4 3:2 . 2 | .:16",
        b: `${THEME_A} | .:32`,
        t: "6 5 3 2 1:4 | 6,:2 1:2 2:4",
      },
    },
    flute: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.5, pan: 0.15, vary: { humanize: 0.02, velocity: 0.1 },
      patterns: {
        a: ".:16 | 2:3 3 5:4 | 6:2 5 3 2:4 | .:16 | 3:3 2 1:2 6,:2 | 1:6 .:2",
        b: `.:32 | ${THEME_B}`,
      },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.55,
      patterns: {
        a: '1+5:4 | 1+5:4 | 4+1\':4 | 1+5:4 | 6,+3:4 | 5,+2:4 | 4,+1:4 | 1+5:4',
        b: '1+5:4 | 5,+2:4 | 6,+3:4 | 2+6:2 5,+2:2 | 4,+1:4 | 1+5:4 | 6,+3:2 5,+2:2 | 1+5:4',
        t: '4,+1:4 | 5,+2:4',
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.2, vary: { drop: 0.1 },
      patterns: {
        a: '1:4 | 1:4 | 4,:4 | 1:4 | 6,:4 | 5,:4 | 4,:4 | 1:4',
        b: '1:4 | 5,:4 | 6,:4 | 2:2 5,:2 | 4,:4 | 1:4 | 6,:2 5,:2 | 1:4',
        t: '4,:4 | 5,:4',
      },
    },
  },
  sections: {
    A: { bars: 8, play: { koto: 'a', flute: 'a', pad: 'a', bass: 'a' } },
    B: { bars: 8, play: { koto: 'b', flute: 'b', pad: 'b', bass: 'b' } },
    T: { bars: 2, play: { koto: 't', pad: 't', bass: 't' } },
  },
  arrangement: ['A', 'B', 'T', 'A', 'T'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- shop
/**
 * "Open Shutters" - A major, 96 bpm, lightly swung. Cheerful counter music: a kalimba tune over off-beat plucked
 * chords and a shaker. B ("the haggle"): kalimba and flute trade bars over vi IV I V and settle on the lantern turn.
 */
const STAB = (c: string) => `. ${c} . ${c} . ${c} . ${c}`;
const shop: MusicDef = {
  id: 'shop',
  title: 'Open Shutters',
  bpm: 96,
  meter: 4,
  key: 'A',
  scale: 'major',
  swing: 0.2,
  gain: 0.85,
  instruments: {
    kal: P.kal({ gain: 0.34, bright: 0.5 }),
    flute: P.flute({ gain: 0.28 }),
    gtr: P.gtr({ gain: 0.24, decay: 0.8, bright: 0.4 }),
    bass: P.bass({ gain: 0.16, bright: 0.35 }),
    hand: P.hand({ gain: 0.2 }),
  },
  tracks: {
    kal: {
      inst: 'kal', octave: 4, grid: 2, reverb: 0.3, pan: 0.2, vary: { velocity: 0.15, humanize: 0.008, ghost: 0.08 },
      patterns: {
        a: "1 3 5:2 6 5 3:2 | 4 6 1':2 2' 1' 6:2 | 3 6 1':2 6 5 3 2 | 2:2 5:2 7,:2 5,:2 | 1 3 5:2 6 5 3:2 | 6 1' 2':2 3':2 2' 1' | 6 5 4 2 5,:2 7,:2 | 1:4 .:4",
        b: "6 1' 3':2 2' 1' 6:2 | .:8 | 5 3 1 3 5:4 | .:8 | 6 1' 3':2 2' 1' 6:2 | .:8 | 1':2 6 5 3:4 | .:8",
      },
    },
    flute: {
      inst: 'flute', octave: 5, grid: 2, reverb: 0.4, pan: -0.15, vary: { humanize: 0.01 },
      patterns: { b: `.:8 | 4:4 3:2 2 1 | .:8 | 2:4 5,:4 | .:8 | 4:2 6 4 1:4 | .:8 | ${TURN}` },
    },
    gtr: {
      inst: 'gtr', octave: 3, grid: 2, reverb: 0.2, pan: -0.25, vary: { velocity: 0.2, humanize: 0.006 },
      patterns: {
        a: bars(STAB('1+3+5'), STAB('4+6+1\''), STAB('6,+1+3'), STAB('5,+7,+2'), STAB('1+3+5'), STAB('4+6+1\''), STAB('5,+7,+2'), STAB('1+3+5')),
        b: bars(STAB('6,+1+3'), STAB('4+6+1\''), STAB('1+3+5'), STAB('5,+7,+2'), STAB('6,+1+3'), STAB('4+6+1\''), STAB('2+#4+6'), STAB('5,+7,+2')),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 2, reverb: 0.08, vary: { velocity: 0.12 },
      patterns: {
        a: '1:2 . 5, 1:2 3:2 | 4,:2 . 1 4,:2 6,:2 | 6,:2 . 3 6,:2 1:2 | 5,:2 . 2 5,:2 7,:2 | 1:2 . 5, 1:2 3:2 | 4,:2 . 1 4,:2 6,:2 | 5,:2 . 2 5,:2 7,:2 | 1:4 5,:4',
        b: '6,:2 . 3 6,:2 1:2 | 4,:2 . 1 4,:2 6,:2 | 1:2 . 5, 1:2 3:2 | 5,:2 . 2 5,:2 7,:2 | 6,:2 . 3 6,:2 1:2 | 4,:2 . 1 4,:2 6,:2 | 2:2 . 6, 2:2 #4,:2 | 5,:4 . 5, 7,:2',
      },
    },
    hand: {
      inst: 'hand', grid: 2, reverb: 0.1, vary: { drop: 0.15, velocity: 0.3, humanize: 0.005 },
      patterns: { p: 'sh . sh sh tek . sh sh?0.5 | sh . sh sh tek . sh tam?0.3' },
    },
  },
  sections: {
    A: { bars: 8, play: { kal: 'a', gtr: 'a', bass: 'a', hand: 'p' } },
    B: { bars: 8, play: { kal: 'b', flute: 'b', gtr: 'b', bass: 'b', hand: 'p' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- inn
/**
 * "The Steamrest Supper" - Bb major waltz (3/4, 132 bpm). Cosy and a little comic, after Berto: oom-pah bass and
 * chords, a flute that cannot resist a chromatic flourish (its lower neighbour is the theme's lantern note), knocks on
 * the bar. B, "the aside": the bass hams the theme's climb solo, then the flute's grand run lands on the lantern turn.
 * Chords: A1 = I I V V | V V I I   A2 = I I IV IV | I V I I   B = I I V V | IV II V V
 */
const OOM = (r: string, c: string) => `${r} ${c} ${c}`;
const inn: MusicDef = {
  id: 'inn',
  title: 'The Steamrest Supper',
  bpm: 132,
  meter: 3,
  key: 'Bb',
  scale: 'major',
  gain: 0.78,
  instruments: {
    flute: P.flute({ gain: 0.3, vibrato: { rate: 5.5, depth: 14, delay: 0.2 } }),
    gtr: P.gtr({ gain: 0.26, decay: 0.7, bright: 0.45 }),
    bass: P.bass({ gain: 0.2, bright: 0.45 }),
    kal: P.kal({ gain: 0.26 }),
    hand: P.hand({ gain: 0.22 }),
  },
  tracks: {
    flute: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.35, pan: 0.15, vary: { humanize: 0.01, velocity: 0.1 },
      patterns: {
        a1: "5:2 #4 5 6:2 | 3':4 1':2 | 7:2 1' 2' 4':2 | 2':6 | 4:2 3 4 5:2 | 2':4 7:2 | 1':2 5 3 1:2 | 1:4 .:2",
        a2: "5:2 #4 5 6:2 | 3':4 1':2 | 6:2 1':2 4':2 | 3':2 2' 1' 6:2 | 5:2 3 5 1':2 | 2':2 1' 7 6:2 | 1':6 | .:6",
        b: ".:24 | 1' 2' 3' 4' 5':2 | #4':2 5':4 | 3':2 2' 1' 6 5 | 5:4 .:2",
      },
    },
    gtr: {
      inst: 'gtr', octave: 3, grid: 1, reverb: 0.2, pan: -0.2, vary: { velocity: 0.2, humanize: 0.008 },
      patterns: {
        a1: bars(OOM('.', '3+5+1\''), OOM('.', '3+5+1\''), OOM('.', '2+4+5'), OOM('.', '2+4+5'), OOM('.', '2+4+5'), OOM('.', '2+4+5'), OOM('.', '3+5+1\''), OOM('.', '3+5+1\'')),
        a2: bars(OOM('.', '3+5+1\''), OOM('.', '3+5+1\''), OOM('.', '4+6+1\''), OOM('.', '4+6+1\''), OOM('.', '3+5+1\''), OOM('.', '2+4+5'), OOM('.', '3+5+1\''), '. 3+5+1\' .'),
        b: bars(OOM('.', '3+5+1\''), OOM('.', '3+5+1\''), OOM('.', '2+4+5'), OOM('.', '2+4+5'), OOM('.', '4+6+1\''), OOM('.', '2+#4+6'), OOM('.', '2+4+5'), '. 2+4+5 .'),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.1, vary: { velocity: 0.12 },
      patterns: {
        a1: '1 . . | 5, . . | 5, . . | 2 . . | 5, . . | 2 . . | 1 . . | 5, . .',
        a2: '1 . . | 5, . . | 4, . . | 1 . . | 1 . . | 5, . . | 1 . . | 1 . 5,',
        // the bass hams the theme's climb
        b: { notes: "3:2 5 6 1':2 | 6:2 5:2 3:2 | 2:6 | .:6 | 4,:2 . . . . | 2:2 . . . . | 5,:2 . . . . | 5,:2 . . 5, 7,", grid: 2 },
      },
    },
    hand: {
      inst: 'hand', grid: 1, reverb: 0.15, vary: { drop: 0.2, velocity: 0.3 },
      patterns: { p: 'tok . . | tok . . | tok . . | tok clk clk', b: '. . . | . . . | . . . | clk . clk | . . . | . . . | . . . | tok tok tok' },
    },
    kal: {
      inst: 'kal', octave: 5, grid: 1, reverb: 0.35, pan: 0.3, vary: { drop: 0.3, velocity: 0.2 },
      patterns: { a: '.:6 | . 5 4 | 2:3 | .:6 | . 1\' 7 | 6 5 3' },
    },
  },
  sections: {
    A1: { bars: 8, play: { flute: 'a1', gtr: 'a1', bass: 'a1', hand: 'p', kal: { pick: ['a'], chance: 0.5 } } },
    A2: { bars: 8, play: { flute: 'a2', gtr: 'a2', bass: 'a2', hand: 'p' } },
    B: { bars: 8, play: { flute: 'b', gtr: 'b', bass: 'b', hand: 'b' } },
  },
  arrangement: ['A1', 'A2', 'B', 'A1k', 'A2k', 'B'],
  loop: 0,
};
// Berto's flourish: the second time round the waltz goes up a semitone; the aside drops it back home.
for (const t of ['flute', 'gtr', 'bass']) {
  const pats = inn.tracks[t].patterns;
  for (const k of ['a1', 'a2']) {
    const p = pats[k];
    pats[`${k}k`] = typeof p === 'string' ? { notes: p, transpose: 1 } : { ...p, transpose: 1 };
  }
}
inn.sections.A1k = { bars: 8, play: { flute: 'a1k', gtr: 'a1k', bass: 'a1k', hand: 'p' } };
inn.sections.A2k = { bars: 8, play: { flute: 'a2k', gtr: 'a2k', bass: 'a2k', hand: 'p' } };

// ------------------------------------------------------------------------------------------------- archive
/**
 * "Dust and Ledgers" - D dorian, 88 bpm. Curious: a tick-tock woodblock, kalimba questions that end upward (some on
 * the raised fourth), plucked bass. B: bells turn the theme's climb into a question over i IV, answered by the turn.
 * Chords: A = i IV i IV | i IV ii v     B = i IV i IV | VII IV II v
 */
const archive: MusicDef = {
  id: 'archive',
  title: 'Dust and Ledgers',
  bpm: 88,
  meter: 4,
  key: 'D',
  scale: 'dorian',
  gain: 1.4,
  instruments: {
    tick: P.wood({ gain: 0.09, decay: 0.08 }),
    kal: P.kal({ gain: 0.32, decay: 1.1, bright: 0.4 }),
    bell: P.bell({ gain: 0.13 }),
    pluck: P.gtr({ gain: 0.34, decay: 0.9, bright: 0.3 }),
    pad: P.pad({ gain: 0.055, bright: 0.3 }),
  },
  tracks: {
    tick: {
      inst: 'tick', octave: 5, grid: 2, reverb: 0.15, pan: -0.3, vary: { velocity: 0.15, drop: 0.04 },
      patterns: { t: "5:2 1':2 5:2 1':2 | 5:2 1':2 5:2 1' 1'?0.4" },
    },
    kal: {
      inst: 'kal', octave: 4, grid: 2, reverb: 0.35, pan: 0.25, vary: { velocity: 0.15, humanize: 0.01, ghost: 0.06 },
      patterns: {
        a: "1 3 5 #4 5:2 .:2 | 6 5 3 1 2:4 | 1 3 5 6 1':2 .:2 | 7 6 5 3 4:4 | 3 1 3 5 7:2 .:2 | 1' 7 5 4 6:4 | 2' 1' 6 4 5 3 4 6 | 5:4 .:4",
      },
    },
    bell: {
      inst: 'bell', octave: 5, grid: 2, reverb: 0.5, pan: 0.15, vary: { humanize: 0.015 },
      patterns: { b: `3:2 5 6 1':2 .:2 | .:8 | 3:2 5 6 2':2 .:2 | .:8 | 7:4 6:4 | 4:8 | ${TURN} | .:8` },
    },
    pluck: {
      inst: 'pluck', octave: 2, grid: 2, reverb: 0.15, vary: { velocity: 0.2, humanize: 0.006 },
      patterns: {
        a: "1:2 . 5 1:2 . 5 | 4:2 . 1' 4:2 . 1' | 1:2 . 5 1:2 . 5 | 4:2 . 1' 4:2 . 1' | 1:2 . 5 1:2 . 5 | 4:2 . 1' 4:2 . 1' | 2:2 . 6 2:2 . 6 | 5:2 . 2' 5:2 . 2'",
        b: "1:2 . 5 1:2 . 5 | 4:2 . 1' 4:2 . 1' | 1:2 . 5 1:2 . 5 | 4:2 . 1' 4:2 . 1' | 7,:2 . 4 7,:2 . 4 | 4:2 . 1' 4:2 . 1' | 2:2 . #4 2:2 . 6 | 5:2 . 2' 5:2 . 2'",
      },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.5,
      patterns: {
        a: voice('1+3+5:4 | 4+6+1:4 | 1+3+5:4 | 4+6+1:4 | 1+3+5:4 | 4+6+1:4 | 2+4+6:4 | 5+7+2:4', 1, 10),
        b: voice('1+3+5:4 | 4+6+1:4 | 1+3+5:4 | 4+6+1:4 | 7,+2+4:4 | 4+6+1:4 | 2+#4+6:2 5+7+2:2 | 5+7+2:4', 1, 10),
      },
    },
  },
  sections: {
    A: { bars: 8, play: { tick: 't', kal: 'a', pluck: 'a', pad: 'a' } },
    B: { bars: 8, play: { tick: 't', bell: 'b', pluck: 'b', pad: 'b' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- school
/**
 * "Slate and Chalk" - G major, 100 bpm. A lesson: the kalimba (teacher) plays a bar, the plucked string (the class)
 * repeats it - usually right, sometimes a neighbour note off (generative `neighbor`). B: the lesson is the theme's
 * climb, then the same climb a step higher.
 */
const LESSON_A = ["1 2 3 4 5:2 3:2", "4 5 6 7 1':4", "1' 7 6 5 4:2 2:2", "3 2 1 7, 1:4"];
const LESSON_B = [HEAD, "5:2 3:2 2:4", shift(HEAD, 1), "6:2 #4:2 5:4"];
const lesson = (ph: string[]) => ph.flatMap((p) => [p, '.:8']).join(' | ');
const echo = (ph: string[]) => ph.flatMap((p) => ['.:8', p]).join(' | ');
const school: MusicDef = {
  id: 'school',
  title: 'Slate and Chalk',
  bpm: 100,
  meter: 4,
  key: 'G',
  scale: 'major',
  swing: 0.15,
  gain: 1.22,
  instruments: {
    kal: P.kal({ gain: 0.34, bright: 0.5 }),
    gtr: P.gtr({ gain: 0.36, decay: 1.1, bright: 0.5 }),
    pad: P.pad({ gain: 0.055 }),
    bass: P.bass({ gain: 0.15, bright: 0.35 }),
    hand: P.hand({ gain: 0.18 }),
  },
  tracks: {
    kal: { inst: 'kal', octave: 4, grid: 2, reverb: 0.3, pan: 0.25, vary: { humanize: 0.006 }, patterns: { a: lesson(LESSON_A), b: lesson(LESSON_B) } },
    gtr: { inst: 'gtr', octave: 4, grid: 2, reverb: 0.25, pan: -0.25, vary: { humanize: 0.015, neighbor: 0.06, velocity: 0.15 }, patterns: { a: echo(LESSON_A), b: echo(LESSON_B) } },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.4,
      patterns: {
        a: voice('1+3+5:8 | 4+6+1:8 | 4+6+1:4 2+4+6:4 | 1+3+5:8', 1, 10),
        b: voice('1+3+5:4 6+1+3:4 | 5+7+2:8 | 2+4+6:4 4+6+1:4 | 2+#4+6:2 5+7+2:2 5+7+2:4', 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.08,
      patterns: {
        a: '1 . 5, . | 1 . 3 . | 4, . 1 . | 4, . 1 . | 4, . 1 . | 2 . 6, . | 1 . 5, . | 1 . 5, .',
        b: '1 . 5, . | 6, . 3 . | 5, . 2 . | 5, . 7, . | 2 . 6, . | 4, . 1 . | 2 . 5, . | 5, . 2 .',
      },
    },
    hand: { inst: 'hand', grid: 2, reverb: 0.1, vary: { drop: 0.2, velocity: 0.3 }, patterns: { p: 'tok . . . rim . . . | tok . . tok rim . . .' } },
  },
  sections: {
    A: { bars: 8, play: { kal: 'a', gtr: 'a', pad: 'a', bass: 'a', hand: 'p' } },
    B: { bars: 8, play: { kal: 'b', gtr: 'b', pad: 'b', bass: 'b', hand: 'p' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- hall
/**
 * "Elder Hall" - Eb major, 72 bpm. Dignified: a half-note processional on the low flute over pad and walking bass,
 * a bell marking downbeats. B: the theme's climb in augmentation (twice as slow), bells beneath.
 * Chords: A = I I V I | IV I V I    B = the theme's first four bars, each held two bars.
 */
const hall: MusicDef = {
  id: 'hall',
  title: 'Elder Hall',
  bpm: 72,
  meter: 4,
  key: 'Eb',
  scale: 'major',
  gain: 0.84,
  instruments: {
    flute: P.lowFlute({ gain: 0.32 }),
    bell: P.bell({ gain: 0.16, decay: 3, bright: 0.3 }),
    pad: P.pad({ gain: 0.085, bright: 0.35 }),
    bass: P.bass({ gain: 0.17 }),
    gtr: P.gtr({ gain: 0.26, decay: 2.2, bright: 0.3 }),
  },
  tracks: {
    flute: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.5, pan: 0.1, vary: { humanize: 0.012 },
      patterns: {
        a: '1:4 3:4 | 5:4 6:2 5:2 | 2:4 5:4 | 3:8 | 4:4 6:4 | 5:4 3:2 1:2 | 2:4 7,:2 2:2 | 1:8',
        b: stretch(THEME_A, 2),
      },
    },
    bell: {
      inst: 'bell', octave: 4, grid: 1, reverb: 0.55, pan: -0.2, vary: { velocity: 0.1 },
      patterns: {
        a: '1:4 | 1:4 | 5,:4 | 1:4 | 4,:4 | 1:4 | 5,:4 | 1:4',
        b: '1:8 | 5,:8 | 6,:8 | 2:4 5,:4',
      },
    },
    gtr: {
      inst: 'gtr', octave: 3, grid: 2, reverb: 0.35, pan: -0.3, vary: { velocity: 0.15, humanize: 0.01 },
      patterns: { b: arp([1, 1, -2, -2, -1, -1], '0:2 1:2 2:2 3:2') + ' | ' + fig("2 #4 6 2'", '0:2 1:2 2:2 3:2') + ' | ' + fig("5, 2 5 7", '0:2 1:2 2:2 3:2') },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.55,
      patterns: {
        a: voice('1+3+5:4 | 1+3+5:4 | 5+7+2:4 | 1+3+5:4 | 4+6+1:4 | 1+3+5:4 | 5+7+2:4 | 1+3+5:4', 1, 10),
        b: voice('1+3+5:8 | 5+7+2:8 | 6,+1+3:8 | 2+#4+6:4 5+7+2:4', 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.12,
      patterns: {
        a: '1:2 5,:2 | 3:2 1:2 | 5,:2 7,:2 | 1:2 5,:2 | 4,:2 6,:2 | 1:2 3:2 | 5,:2 2:2 | 1:4',
        b: '1:4 | 3:4 | 5,:4 | 7,:4 | 6,:4 | 1:4 | 2:4 | 5,:4',
      },
    },
  },
  sections: {
    A: { bars: 8, play: { flute: 'a', bell: 'a', pad: 'a', bass: 'a' } },
    B: { bars: 8, play: { flute: 'b', bell: 'b', gtr: 'b', pad: 'b', bass: 'b' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- shrine
/**
 * "Hundred Steps" - D, 48 bpm. Very still: a drone (D and A) that never moves, bells struck rarely (the shrine bell's
 * three strokes appear now and then), long silences. B: the theme's climb on a bell at half speed, once.
 */
const shrine: MusicDef = {
  id: 'shrine',
  title: 'Hundred Steps',
  bpm: 48,
  meter: 4,
  key: 'D',
  scale: 'major',
  gain: 1.15,
  instruments: {
    bell: P.bell({ gain: 0.24, decay: 4, bright: 0.3 }),
    small: P.bell({ gain: 0.14, decay: 2.6, bright: 0.5 }),
    pad: P.pad({ gain: 0.09, attack: 3, release: 4, bright: 0.25 }),
    bass: P.bass({ gain: 0.13, bright: 0.15, attack: 1, release: 2 }),
  },
  tracks: {
    drone: { inst: 'pad', octave: 3, grid: 1, reverb: 0.7, patterns: { d: '1+5:8 | 1+5+2\':8' } },
    bass: { inst: 'bass', octave: 2, grid: 1, reverb: 0.3, patterns: { d: '1:8' } },
    bell: {
      inst: 'bell', octave: 4, grid: 2, reverb: 0.7, pan: 0.2, vary: { humanize: 0.03, velocity: 0.2 },
      patterns: {
        a1: ".:8 | 5:8 | .:8 | 3:4 2:4 | .:8 | .:8 | 6,:8 | .:8",
        a2: ".:8 | .:8 | 1':8 | .:8 | 6:4 5:4 | .:8 | .:8 | 2:8",
        b: `${stretch(HEAD, 2)} | .:16 | ${stretch(TURN, 2)} | .:16`,
      },
    },
    small: {
      inst: 'small', octave: 5, grid: 2, reverb: 0.75, pan: -0.25, vary: { velocity: 0.15 },
      patterns: { strikes: '.:40 | 1:3 1:3 1:10 | .:8', none: '.:64' },
    },
  },
  sections: {
    A1: { bars: 8, play: { drone: 'd', bass: 'd', bell: 'a1', small: { pick: ['strikes', 'none'] } } },
    A2: { bars: 8, play: { drone: 'd', bass: 'd', bell: 'a2' } },
    B: { bars: 8, play: { drone: 'd', bass: 'd', bell: 'b', small: { pick: ['strikes'], chance: 0.4 } } },
  },
  arrangement: ['A1', 'A2', 'B', 'A2', 'A1'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- lodge
/**
 * "Tall Tales" - G mixolydian, 92 bpm, heavily swung. Stout: a walking bass, plucked chords on 2 and 4, a flute that
 * tells the tale in leaps (and now and then exaggerates by an octave). B: the kalimba takes the theme's climb, the
 * flute caps it with the lantern turn. Chords: A = I bVII IV I | I bVII IV-V I    B = I V vi II-V | IV I bVII V
 */
const CH = (c: string) => `. ${c} . ${c}`;
const lodge: MusicDef = {
  id: 'lodge',
  title: 'Tall Tales',
  bpm: 92,
  meter: 4,
  key: 'G',
  scale: 'mixolydian',
  swing: 0.45,
  gain: 0.8,
  instruments: {
    flute: P.lowFlute({ gain: 0.3, vibrato: { rate: 5.2, depth: 14, delay: 0.25 } }),
    kal: P.kal({ gain: 0.32 }),
    gtr: P.gtr({ gain: 0.28, decay: 0.9, bright: 0.35 }),
    bass: P.bass({ gain: 0.2, bright: 0.4 }),
    hand: P.hand({ gain: 0.2 }),
  },
  tracks: {
    flute: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.35, pan: 0.15, vary: { humanize: 0.01, octave: 0.04 },
      patterns: {
        a: "5:3 1' 7:2 5:2 | 4:2 7,:2 2:4 | 6:2 1' 6 4:2 1:2 | 3:6 .:2 | 5:3 1' 3':2 2':2 | 1':2 7 5 4:4 | 6 5 4 6 5:2 2:2 | 1:6 .:2",
        b: `.:32 | 6:3 5 3:2 2:2 | 1:2 2 3 5:4 | 4:2 2 7, 2:2 4:2 | ${TURN}`,
      },
    },
    kal: { inst: 'kal', octave: 4, grid: 2, reverb: 0.3, pan: -0.15, vary: { velocity: 0.15, humanize: 0.01 }, patterns: { b: `${THEME_A} | .:32` } },
    gtr: {
      inst: 'gtr', octave: 3, grid: 1, reverb: 0.2, pan: -0.25, vary: { velocity: 0.2, humanize: 0.008 },
      patterns: {
        a: bars(CH('3+5+1\''), CH('2+4+7'), CH('1+4+6'), CH('3+5+1\''), CH('3+5+1\''), CH('2+4+7'), '. 1+4+6 . 2+5+7,', CH('3+5+1\'')),
        b: bars(CH('3+5+1\''), CH('2+5+7,'), CH('1+3+6'), '. 2+#4+6 . 2+5+7,', CH('1+4+6'), CH('3+5+1\''), CH('2+4+7'), CH('2+5+7,')),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.08, vary: { velocity: 0.15 },
      patterns: {
        a: "1 3 5 6 | 7, 2 4 2 | 4, 6, 1 6, | 1 5, 6, 7, | 1 3 5 6 | 7, 2 4 2 | 4, 6, 5, 7, | 1 5, 1 2",
        b: "1 3 5 3 | 5, 7, 2 5, | 6, 1 3 1 | 2 #4, 5, 7, | 4, 6, 1 6, | 1 3 5 3 | 7, 2 4 2 | 5, 6, 7, 2",
      },
    },
    hand: { inst: 'hand', grid: 2, reverb: 0.12, vary: { drop: 0.12, velocity: 0.3 }, patterns: { p: 'dum . . . tek . . sh | dum . . dum tek . . sh?0.5' } },
  },
  sections: {
    A: { bars: 8, play: { flute: 'a', gtr: 'a', bass: 'a', hand: 'p' } },
    B: { bars: 8, play: { kal: 'b', flute: 'b', gtr: 'b', bass: 'b', hand: 'p' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

export default [village, teahouse, shop, inn, archive, school, hall, shrine, lodge] satisfies MusicDef[];
