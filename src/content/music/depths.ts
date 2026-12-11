import type { MusicDef } from '@/core/schema/audio';
import { arp, HEAD, invert, P, stretch, THEME_A, TURN, voice } from './_lib';

/**
 * The Hollow Stair. Six tracks on ONE idea, all centred on D: the STAIR CELL (`CELL`) is the theme's climb walked
 * backwards, down the steps (1' 6 5 3). Each stratum strips the texture and darkens the mode:
 *   cellars   D dorian 88   earthy pulse: frame drum, plucked cell, bass ostinato
 *   galleries D minor  76   dripping echoes: the cell on kalimba with a bell echo 3 eighths behind
 *   vaults    D minor  60   solemn carved-hall chorale (harmonic V), the cell augmented on low flute
 *   seams     D minor  66   crystalline shimmer: fast quiet mallets, bells high, no bass
 *   embers    D dorian 56   low warm drone, ember ticks, the cell slowly on low flute
 *   deep      D major  46   near silence; the THEME INVERTED on bells, luminous (its lantern turn becomes b2 -> 1)
 * Plus `boss` (E minor, urgent but playful) and `boss.victory` (E major stinger, no loop).
 */
const CELL = "1':2 6 5 3:4";

// ------------------------------------------------------------------------------------------------- 1 cellars
const cellars: MusicDef = {
  id: 'depths_cellars',
  title: 'Root Cellars',
  bpm: 88,
  meter: 4,
  key: 'D',
  scale: 'dorian',
  gain: 0.88,
  instruments: {
    pluck: P.gtr({ gain: 0.4, decay: 1.2, bright: 0.35 }),
    kal: P.kal({ gain: 0.3, decay: 1.2, bright: 0.38 }),
    pad: P.pad({ gain: 0.06, bright: 0.28 }),
    bass: P.bass({ gain: 0.19, bright: 0.35 }),
    hand: P.hand({ gain: 0.28 }),
  },
  tracks: {
    pluck: {
      inst: 'pluck', octave: 3, grid: 2, reverb: 0.3, pan: -0.15, vary: { velocity: 0.2, humanize: 0.008, ghost: 0.08 },
      patterns: {
        a: `${CELL} | 2:2 3 4 5:4 | 1':2 6 5 3:2 4 3 | 2:2 1 7, 1:4 | ${CELL} | 2:2 3 4 5:2 6 7 | 1':2 7 6 5:2 4 3 | 2:2 7, 2 1:4`,
        b: '1:2 . 5 1:2 . 5 | 5,:2 . 2 5,:2 . 2 | 4:2 . 1\' 4:2 . 1\' | 2:2 . #4 5,:2 . 2 | 1:2 . 5 1:2 . 5 | 7,:2 . 4 7,:2 . 4 | 4:2 . 1\' 1:2 . 5 | 2:2 . #4 5,:2 . 2',
      },
    },
    kal: {
      inst: 'kal', octave: 4, grid: 2, reverb: 0.4, pan: 0.25, vary: { humanize: 0.01, velocity: 0.12 },
      patterns: { b: `${THEME_A} | ${CELL} | 2:2 3 4 5:4 | 4:2 3 2 1:4 | ${TURN}` },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.45,
      patterns: {
        a: voice('1+3+5:4 | 7,+2+4:4 | 1+3+5:4 | 7,+2+4:4 | 1+3+5:4 | 4+6+1:4 | 1+3+5:4 | 7,+2+4:2 1+3+5:2', 1, 9),
        b: voice('1+3+5:4 | 5+7+2:4 | 4+6+1:4 | 2+#4+6:2 5+7+2:2 | 1+3+5:4 | 7,+2+4:4 | 4+6+1:2 1+3+5:2 | 2+#4+6:2 5+7+2:2', 1, 9),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 2, reverb: 0.1, vary: { velocity: 0.12 },
      patterns: { a: '1:2 . 1 5,:2 1:2 | 7,:2 . 7, 4,:2 7,:2', b: '1:2 . 1 5,:2 1:2 | 5,:2 . 5, 2:2 5,:2 | 4,:2 . 4, 1:2 4,:2 | 2:2 . 2 5,:2 5,:2 | 1:2 . 1 5,:2 1:2 | 7,:2 . 7, 4,:2 7,:2 | 4,:2 . 4, 1:2 1:2 | 2:2 . 2 5,:2 5,:2' },
    },
    hand: {
      inst: 'hand', grid: 2, reverb: 0.2, vary: { drop: 0.1, velocity: 0.25, humanize: 0.006 },
      patterns: { p: 'dum . . tok dum . tok . | dum . . tok dum tok . sh?0.4' },
    },
  },
  sections: {
    A: { bars: 8, play: { pluck: 'a', pad: 'a', bass: 'a', hand: 'p' } },
    B: { bars: 8, play: { pluck: 'b', kal: 'b', pad: 'b', bass: 'b', hand: 'p' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- 2 galleries
const GALLERY = `${CELL} | .:8 | 2:2 3 4 2:4 | .:8 | 5:2 4 3 1:4 | .:8 | 7,:2 1 2 1:4 | .:8`;
const galleries: MusicDef = {
  id: 'depths_galleries',
  title: 'Drip Galleries',
  bpm: 76,
  meter: 4,
  key: 'D',
  scale: 'minor',
  gain: 0.95,
  instruments: {
    kal: P.kal({ gain: 0.32, decay: 1.6, bright: 0.4 }),
    echo: P.bell({ gain: 0.11, decay: 2.2, bright: 0.45 }),
    flute: P.lowFlute({ gain: 0.28 }),
    drops: P.kal({ gain: 0.14, decay: 0.6, bright: 0.75 }),
    pad: P.pad({ gain: 0.07, bright: 0.25 }),
    bass: P.bass({ gain: 0.15, bright: 0.2 }),
  },
  tracks: {
    kal: { inst: 'kal', octave: 4, grid: 2, reverb: 0.55, pan: -0.2, vary: { humanize: 0.015, velocity: 0.15 }, patterns: { a: GALLERY } },
    // the same line three eighths later, softer, on the other side: an echo off wet stone
    echo: { inst: 'echo', octave: 5, grid: 2, reverb: 0.7, pan: 0.35, vary: { drop: 0.15 }, patterns: { a: { notes: `.:3 ${GALLERY}`, beats: 32 } } },
    flute: { inst: 'flute', octave: 4, grid: 2, reverb: 0.6, pan: 0.1, vary: { humanize: 0.02 }, patterns: { b: `${stretch(HEAD, 2)} | 5:8 | .:8 | 4:4 3:4 | 2:8 | .:8 | .:8` } },
    drops: {
      inst: 'drops', octave: 6, grid: 4, reverb: 0.7, pan: 0.3, vary: { humanize: 0.04, velocity: 0.4 },
      patterns: { r: "5?0.3 . . . . . 1'?0.25 . . . . . . . 3?0.3 . | . . . 6?0.2 . . . . . . 2?0.3 . . . . ." },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.6,
      patterns: {
        a: voice('1+3+5:8 | 6,+1+3:8 | 4+6+1:8 | 5+7+2:8', 1, 9),
        b: voice('6,+1+3:8 | 4+6+1:8 | 1+3+5:8 | 5+#7+2:8', 1, 9),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.25,
      patterns: { a: '1:8 | 6,:8 | 4,:8 | 5,:8', b: '6,:8 | 4,:8 | 1:8 | 5,:8' },
    },
  },
  sections: {
    A: { bars: 8, play: { kal: 'a', echo: 'a', drops: 'r', pad: 'a', bass: 'a' } },
    B: { bars: 8, play: { flute: 'b', drops: 'r', pad: 'b', bass: 'b' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- 3 vaults
const vaults: MusicDef = {
  id: 'depths_vaults',
  title: 'Lantern Vaults',
  bpm: 60,
  meter: 4,
  key: 'D',
  scale: 'minor',
  gain: 0.86,
  instruments: {
    flute: P.lowFlute({ gain: 0.3 }),
    pad: P.pad({ gain: 0.09, bright: 0.32, attack: 1.6, release: 2.6 }),
    bell: P.bell({ gain: 0.15, decay: 3.4, bright: 0.28 }),
    bass: P.bass({ gain: 0.16, bright: 0.25 }),
    kal: P.kal({ gain: 0.22, decay: 2, bright: 0.3 }),
  },
  tracks: {
    flute: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.6, pan: 0.1, vary: { humanize: 0.015 },
      patterns: {
        a: "1':4 6:2 5:2 | 6:8 | 5:4 4:4 | 3:8 | 1':4 6:4 | 6:4 5:4 | 2:4 #7,:4 | 1:8",
        b: `${stretch(HEAD, 2)} | 5:8 | 4:4 3:4 | 1:4 3:4 | 4:4 2:4 | #7,:4 2:4 | 1:8`,
      },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.65,
      patterns: {
        a: voice('1+3+5:4 | 4+6+1:4 | 7,+2+4:4 | 3+5+7:4 | 6,+1+3:4 | 4+6+1:4 | 5+#7+2:4 | 1+3+5:4', 1, 9),
        b: voice('1+3+5:4 | 6,+1+3:4 | 4+6+1:4 | 3+5+7:4 | 6,+1+3:4 | 4+6+1:4 | 5+#7+2:4 | 1+3+5:4', 1, 9),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.2,
      patterns: {
        a: '1:4 | 4,:4 | 7,:4 | 3:4 | 6,:4 | 4,:4 | 5,:4 | 1:4',
        b: '1:4 | 6,:4 | 4,:4 | 3:4 | 6,:4 | 4,:4 | 5,:4 | 1:4',
      },
    },
    bell: {
      inst: 'bell', octave: 4, grid: 1, reverb: 0.7, pan: -0.25, vary: { velocity: 0.15 },
      patterns: { a: "1':4 | .:4 | 7:4 | .:4 | 6:4 | .:4 | 5:4 | .:4" },
    },
    kal: {
      inst: 'kal', octave: 5, grid: 2, reverb: 0.6, pan: 0.3, vary: { drop: 0.3, humanize: 0.02 },
      patterns: { b: '.:8 | . . 3 . 1 . . . | .:8 | . . 5 . 3 . . . | .:8 | . . 1 . 6, . . . | .:8 | .:8' },
    },
  },
  sections: {
    A: { bars: 8, play: { flute: 'a', pad: 'a', bass: 'a', bell: 'a' } },
    B: { bars: 8, play: { flute: 'b', pad: 'b', bass: 'b', kal: 'b' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- 4 seams
const seams: MusicDef = {
  id: 'depths_seams',
  title: 'Mistglass Seams',
  bpm: 66,
  meter: 4,
  key: 'D',
  scale: 'minor',
  gain: 1.5,
  instruments: {
    shimmer: P.kal({ gain: 0.14, decay: 0.9, bright: 0.7 }),
    bell: P.bell({ gain: 0.2, decay: 3.8, bright: 0.5 }),
    pad: P.pad({ gain: 0.075, bright: 0.45, attack: 2.4, release: 3 }),
  },
  tracks: {
    shimmer: {
      inst: 'shimmer', octave: 4, grid: 4, reverb: 0.65, pan: 0.3, vary: { drop: 0.35, velocity: 0.35, humanize: 0.01 },
      patterns: {
        a: arp(["1 5 9 1' 5'", "1 5 9 1' 5'", "6, 3 7 1' 3'", "6, 3 7 1' 3'", "4, 1 4 6 1'", "4, 1 4 6 1'", "5, 2 5 7 2'", "5, 2 5 7 2'"], '0 1 2 3 4 3 2 1 2 3 4 3 2 1 2 1'),
      },
    },
    bell: {
      inst: 'bell', octave: 5, grid: 2, reverb: 0.75, pan: -0.2, vary: { humanize: 0.02, velocity: 0.15 },
      patterns: {
        a: `${CELL} | .:8 | .:8 | 2:2 3 4 2:4 | .:8 | 3:2 2 1 5,:4 | .:8 | .:8`,
        // the head and its mirror image in the crystal
        b: `${HEAD} | 5:8 | ${invert(HEAD, 3)} | 1:8 | .:8 | ${CELL} | .:8 | .:8`,
      },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.7,
      patterns: { a: "1+5+1':8 | 6,+3+6:8 | 4,+1+4:8 | 5,+2+5:8" },
    },
  },
  sections: {
    A: { bars: 8, play: { shimmer: 'a', bell: 'a', pad: 'a' } },
    B: { bars: 8, play: { shimmer: { pick: ['a'], chance: 0.7 }, bell: 'b', pad: 'a' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- 5 embers
const embers: MusicDef = {
  id: 'depths_embers',
  title: 'Ember Roots',
  bpm: 56,
  meter: 4,
  key: 'D',
  scale: 'dorian',
  gain: 0.9,
  instruments: {
    flute: P.lowFlute({ gain: 0.32, breath: 0.55 }),
    pad: P.pad({ gain: 0.09, bright: 0.2, attack: 2.5, release: 3.5 }),
    bass: P.bass({ gain: 0.17, bright: 0.2, attack: 0.6, release: 1.5 }),
    tick: P.hand({ gain: 0.18 }),
    wood: P.wood({ gain: 0.2, decay: 0.25 }),
  },
  tracks: {
    flute: {
      inst: 'flute', octave: 3, grid: 2, reverb: 0.55, pan: 0.1, vary: { humanize: 0.02 },
      patterns: {
        a: `1':4 6:2 5:2 | 3:8 | .:16 | 2:4 3:2 5:2 | 1:8 | .:16`,
        b: `.:16 | 6:4 5:4 | 3:4 2:4 | .:16 | ${TURN} | 5:8`,
      },
    },
    pad: { inst: 'pad', octave: 2, grid: 1, reverb: 0.55, patterns: { a: '1+5+1\':8 | 7,+4+7:8 | 1+5+1\':8 | 4,+1+4:8', b: '4,+1+4:8 | 1+5+1\':8 | 2+6+2\':4 5,+2+5:4 | 1+5+1\':8' } },
    bass: { inst: 'bass', octave: 2, grid: 1, reverb: 0.2, patterns: { a: '1:8 | 7,:8 | 1:8 | 4,:8', b: '4,:8 | 1:8 | 2:4 5,:4 | 1:8' } },
    tick: {
      inst: 'tick', grid: 4, reverb: 0.5, pan: 0.4, vary: { humanize: 0.03, velocity: 0.4 },
      patterns: { e: 'rim?0.3 . . . . . clk?0.15 . . . rim?0.2 . . . . . | . . . rim?0.25 . . . . clk?0.2 . . . . . . rim?0.15' },
    },
    wood: { inst: 'wood', octave: 2, grid: 1, reverb: 0.5, pan: -0.3, vary: { drop: 0.3, velocity: 0.2 }, patterns: { b: '1 . . . | . . 5, . | 1 . . . | . . . .' } },
  },
  sections: {
    A: { bars: 8, play: { flute: 'a', pad: 'a', bass: 'a', tick: 'e' } },
    B: { bars: 8, play: { flute: 'b', pad: 'b', bass: 'b', tick: 'e', wood: 'b' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- 6 deep
const INV = invert(THEME_A, 3).split(' | ');
const deep: MusicDef = {
  id: 'depths_deep',
  title: 'The Sleeping Deep',
  bpm: 46,
  meter: 4,
  key: 'D',
  scale: 'major',
  gain: 1.45,
  instruments: {
    bell: P.bell({ gain: 0.24, decay: 4.5, bright: 0.3 }),
    pad: P.pad({ gain: 0.08, bright: 0.3, attack: 4, release: 5 }),
    bass: P.bass({ gain: 0.14, bright: 0.12, attack: 0.05, release: 0.8 }),
    kal: P.kal({ gain: 0.14, decay: 2.4, bright: 0.25 }),
  },
  tracks: {
    // the whole climb, inverted: it now descends, and the lantern turn becomes b2 -> 1
    bell: {
      inst: 'bell', octave: 5, grid: 2, reverb: 0.8, pan: 0.15, vary: { humanize: 0.03 },
      patterns: { a: `${INV[0]} | .:8 | ${INV[1]} | .:8 | ${INV[2]} | .:8 | ${INV[3]} | .:8` },
    },
    kal: { inst: 'kal', octave: 4, grid: 2, reverb: 0.8, pan: -0.3, vary: { drop: 0.3, humanize: 0.03 }, patterns: { b: '.:16 | 5:8 | .:16 | 3:8 | .:8 | 1:8' } },
    pad: { inst: 'pad', octave: 3, grid: 1, reverb: 0.8, patterns: { a: '1+5+3\':8 | 4+1\'+6:8 | 5,+2+7:8 | 1+5+3\':8', b: '4+1\'+6:8 | 1+5+3\':8' } },
    // a faint heartbeat
    bass: { inst: 'bass', octave: 2, grid: 2, reverb: 0.3, vary: { velocity: 0.1 }, patterns: { h: '1@0.5 1@0.3 .:6 | .:8' } },
  },
  sections: {
    A: { bars: 8, play: { bell: 'a', pad: 'a', bass: 'h' } },
    B: { bars: 8, play: { kal: 'b', pad: 'b', bass: 'h' } },
  },
  arrangement: ['A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- boss
/**
 * "Trial of the Stair" - E minor, 132 bpm. Urgent but playful: driving hand drums, a low plucked ostinato, the flute
 * snapping the theme's climb in syncopation, kalimba answering. B: the stair cell tumbles in sequence, and the lantern
 * turn (A# -> B) rings out over a major II.
 */
const boss: MusicDef = {
  id: 'boss',
  title: 'Trial of the Stair',
  bpm: 132,
  meter: 4,
  key: 'E',
  scale: 'minor',
  gain: 0.78,
  instruments: {
    low: P.gtr({ gain: 0.34, decay: 0.6, bright: 0.4 }),
    flute: P.flute({ gain: 0.3, vibrato: { rate: 6, depth: 10, delay: 0.15 } }),
    kal: P.kal({ gain: 0.3, bright: 0.55 }),
    bass: P.bass({ gain: 0.18, bright: 0.45 }),
    drums: P.hand({ gain: 0.3 }),
    pad: P.pad({ gain: 0.05, bright: 0.4 }),
  },
  tracks: {
    low: {
      inst: 'low', octave: 2, grid: 2, reverb: 0.15, pan: -0.2, vary: { velocity: 0.2, humanize: 0.004 },
      patterns: {
        a: "1 1 5 1 7, 1 5 1 | 1 1 5 1 3 2 1 7, | 6, 6, 3 6, 1 6, 3 6, | 7, 7, 4 7, 5 4 2 7,",
        b: "6, 6, 3 6, 1 6, 3 6, | 4, 4, 1 4, 6, 4, 1 4, | 1 1 5 1 3 1 5 1 | 2 2 #4 2 5, 7, 2 5,",
      },
    },
    flute: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.3, pan: 0.15, vary: { humanize: 0.006, velocity: 0.1 },
      patterns: {
        a: `. 3 5 6 1':3 6 | 5:2 3 2:5 | . 3 5 6 2':3 1' | 7:2 5:2 7,:4`,
        b: `${CELL} | 6 5 4 2:5 | 5:2 4 3 1:4 | 6:2 #4:2 5:4`,
      },
    },
    kal: {
      inst: 'kal', octave: 5, grid: 2, reverb: 0.25, pan: -0.15, vary: { velocity: 0.2, ghost: 0.1 },
      patterns: { a: '.:8 | . . 1 . 3 . 5 . | .:8 | . . 2 . 4 . 7 .', b: '.:8 | 3 . 2 . 1 . 7, . | .:8 | 2 . #4 . 5 . 2 .' },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.08,
      patterns: { a: '1:2 1:2 | 1:2 5,:2 | 6,:2 6,:2 | 7,:2 5,:2', b: '6,:2 6,:2 | 4,:2 4,:2 | 1:2 1:2 | 2:2 5,:2' },
    },
    drums: {
      inst: 'drums', grid: 4, reverb: 0.12, vary: { drop: 0.08, velocity: 0.25, humanize: 0.003 },
      patterns: {
        p: 'dum . sh . tek . sh dum . . dum . tek . sh sh | dum . sh . tek . sh . dum . sh dum tek tek sh tek',
        fill: 'dum . sh . tek . sh dum . . dum . tek . sh sh | dum . tek tek dum . tek tek dum dum tek tek tek tek tek tek',
      },
    },
    pad: { inst: 'pad', octave: 3, grid: 1, reverb: 0.4, patterns: { a: voice('1+3+5:8 | 6,+1+3:4 7,+2+4:4', 1, 9), b: voice('6,+1+3:4 4+6+1:4 | 1+3+5:4 2+#4+6:2 5+7+2:2', 1, 9) } },
  },
  sections: {
    I: { bars: 4, play: { low: 'a', drums: 'p', bass: 'a' } },
    A: { bars: 8, play: { low: 'a', flute: 'a', kal: 'a', bass: 'a', drums: ['p', 'p', 'p', 'fill'], pad: 'a' } },
    B: { bars: 8, play: { low: 'b', flute: 'b', kal: 'b', bass: 'b', drums: ['p', 'p', 'p', 'fill'], pad: 'b' } },
  },
  arrangement: ['I', 'A', 'B', 'A', 'B'],
  loop: 'A',
};

/** "Light Kept" - the boss victory stinger: E major (the boss's minor, brightened), climb, lantern turn, home. No loop. */
const victory: MusicDef = {
  id: 'boss.victory',
  title: 'Light Kept',
  bpm: 112,
  meter: 4,
  key: 'E',
  scale: 'major',
  gain: 0.8,
  instruments: { flute: P.flute({ gain: 0.32 }), bell: P.bell({ gain: 0.2 }), gtr: P.gtr({ gain: 0.36 }), pad: P.pad({ gain: 0.08, attack: 0.3 }), bass: P.bass(), drums: P.hand({ gain: 0.26 }) },
  tracks: {
    flute: { inst: 'flute', octave: 4, grid: 2, reverb: 0.4, patterns: { f: "5, 1 3 5 6:2 1':2 | 6:2 #4:2 5:4 | 1':8" } },
    bell: { inst: 'bell', octave: 5, grid: 2, reverb: 0.6, pan: 0.2, patterns: { f: ".:8 | .:8 | 1+3+5:8" } },
    gtr: { inst: 'gtr', octave: 3, grid: 2, reverb: 0.3, pan: -0.2, patterns: { f: "1 5 1' 3' 5' 3' 1' 5 | 2 #4 6 2' 5, 2 5 7 | 1+5+1'+3':8" } },
    pad: { inst: 'pad', octave: 3, grid: 1, reverb: 0.5, patterns: { f: '1+3+5:4 | 2+#4+6:2 5+7+2:2 | 1+3+5:4' } },
    bass: { inst: 'bass', octave: 2, grid: 1, patterns: { f: '1:4 | 2:2 5,:2 | 1:4' } },
    drums: { inst: 'drums', grid: 4, reverb: 0.15, patterns: { f: 'dum . . . tek . . . dum . tek . tek . tek . | dum . . . tek . . . dum . . . tek tek tek tek | dum . . . . . . . . . . . . . . .' } },
  },
  sections: { S: { bars: 3, play: { flute: 'f', bell: 'f', gtr: 'f', pad: 'f', bass: 'f', drums: 'f' } } },
  arrangement: ['S'],
  loop: false,
};

export default [cellars, galleries, vaults, seams, embers, deep, boss, victory] satisfies MusicDef[];
