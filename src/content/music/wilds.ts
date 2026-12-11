import type { MusicDef } from '@/core/schema/audio';
import { arp, HEAD, invert, P, stretch, THEME_A, TURN, voice } from './_lib';

/**
 * Wild places. Maps opt in with MapDef.music: forest (Cedarhush), lake (Mirror Tarn), pasture (High Pasture),
 * springs (Steamrest), pass (the high switchbacks below Cloudgate).
 */

// ------------------------------------------------------------------------------------------------- forest
/**
 * "Cedarhush" - E minor, 60 bpm. Deep, slow and wooden: a low woodblock figure like dripping bark, a dark pad, a low
 * flute that wanders and rests. B: the theme's climb in minor on the flute at half speed, the woodblock answering.
 * Chords: A = i i VI VII | i iv VI v     B = i VI III VII | iv i VI v
 */
const forest: MusicDef = {
  id: 'forest',
  title: 'Cedarhush',
  bpm: 60,
  meter: 4,
  key: 'E',
  scale: 'minor',
  gain: 0.88,
  layers: { rain: { default: 0, fade: 5, note: 'drips' } },
  instruments: {
    wood: P.wood({ gain: 0.26, decay: 0.22 }),
    flute: P.lowFlute({ gain: 0.32 }),
    pad: P.pad({ gain: 0.085, bright: 0.25, attack: 2, release: 3 }),
    bass: P.bass({ gain: 0.16, bright: 0.2 }),
    kal: P.kal({ gain: 0.2, decay: 1.8, bright: 0.25 }),
  },
  tracks: {
    wood: {
      inst: 'wood', octave: 3, grid: 2, reverb: 0.45, pan: -0.3, vary: { drop: 0.15, velocity: 0.25, humanize: 0.02 },
      patterns: { w: '1:2 . 5, 1:2 . 3 | 1:3 5, 7,:2 . 5,' },
    },
    flute: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.55, pan: 0.15, vary: { humanize: 0.02, velocity: 0.1 },
      patterns: {
        a: '5:6 4 3 | 2:4 1:4 | 3:6 2 1 | 7,:6 .:2 | 5:4 6:4 | 7:4 6 5 4:2 | 3:6 2 1 | 1:6 .:2',
        b: `${stretch(HEAD, 2)} | 5:8 | .:8 | 4:4 3:4 | 2:6 .:2 | .:8 | ${TURN}`,
      },
    },
    kal: {
      inst: 'kal', octave: 5, grid: 2, reverb: 0.6, pan: 0.35, vary: { drop: 0.25, humanize: 0.03, velocity: 0.3 },
      patterns: { b: '.:8 | . . 5 . 3 . . . | .:8 | . 1 . . 7, . . . | .:8 | . . 3 . 1 . . . | .:8 | .:8' },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.65,
      patterns: {
        a: voice('1+3+5:4 | 1+3+5:4 | 6,+1+3:4 | 7,+2+4:4 | 6,+1+3:4 | 4+6+1:4 | 6,+1+3:4 | 5+7+2:4', 1, 9),
        b: voice('6,+1+3:4 | 4+6+1:4 | 3+5+7:4 | 7,+2+4:4 | 4+6+1:4 | 1+3+5:4 | 6,+1+3:4 | 2+#4+6:2 5+7+2:2', 1, 9),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.2, vary: { velocity: 0.1 },
      patterns: {
        a: '1:4 | 1:4 | 6,:4 | 7,:4 | 6,:4 | 4,:4 | 6,:4 | 5,:4',
        b: '6,:4 | 4,:4 | 3:4 | 7,:4 | 4,:4 | 1:4 | 6,:4 | 2:2 5,:2',
      },
    },
    drip: {
      inst: P.bell({ gain: 0.08, decay: 1.4, bright: 0.7 }), octave: 6, grid: 2, layer: 'rain', reverb: 0.7, vary: { drop: 0.6, humanize: 0.04 },
      patterns: { r: '1 . 5 . . 3 . . | . . 4 . 1 . . 5' },
    },
  },
  sections: {
    A: { bars: 8, play: { wood: 'w', flute: 'a', pad: 'a', bass: 'a', drip: 'r' } },
    B: { bars: 8, play: { wood: 'w', flute: 'b', kal: 'b', pad: 'b', bass: 'b', drip: 'r' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- lake
/**
 * "Mirror Tarn" - Ab major, 60 bpm. Wide and glassy: suspended pad chords that never quite resolve, kalimba ripples,
 * a bell far off. B: the bell plays the theme's climb and then its mirror image (the inversion), as if reflected.
 * Chords: sus2 / sus4 voicings on I, IV, vi, V.
 */
const lake: MusicDef = {
  id: 'lake',
  title: 'Mirror Tarn',
  bpm: 60,
  meter: 4,
  key: 'Ab',
  scale: 'major',
  gain: 1.1,
  layers: { rain: { default: 0, fade: 5, note: 'rings on the water' } },
  instruments: {
    pad: P.pad({ gain: 0.085, bright: 0.38, attack: 2.5, release: 3.5 }),
    bell: P.bell({ gain: 0.22, decay: 3.6, bright: 0.3 }),
    kal: P.kal({ gain: 0.2, decay: 1.5, bright: 0.35 }),
    bass: P.bass({ gain: 0.13, bright: 0.2 }),
  },
  tracks: {
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.7,
      patterns: {
        a: '1+2+5:8 | 4,+5,+1:8 | 6,+7,+3:8 | 5,+1+2:4 5,+6,+2:4',
        b: '4,+5,+1:8 | 1+2+5:8 | 6,+7,+3:8 | 5,+1+2:4 5,+7,+2:4',
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.25,
      patterns: { a: '1:8 | 4,:8 | 6,:8 | 5,:8', b: '4,:8 | 1:8 | 6,:8 | 5,:8' },
    },
    kal: {
      inst: 'kal', octave: 4, grid: 3, reverb: 0.6, pan: 0.3, vary: { drop: 0.35, humanize: 0.02, velocity: 0.35 },
      patterns: {
        r1: "1 2 5 1' 5 2 . . . . . . | .:12 | 4, 5, 1 4 1 5, . . . . . . | .:12",
        r2: "6, 7, 3 6 3 7, . . . . . . | .:12 | 5, 1 2 5 2 1 . . . . . . | .:12",
      },
    },
    bell: {
      inst: 'bell', octave: 5, grid: 2, reverb: 0.7, pan: -0.2, vary: { humanize: 0.02, velocity: 0.1 },
      patterns: {
        a: ".:16 | 5:8 | .:8 | .:16 | 3:4 2:4 | .:8",
        // the climb, then its reflection (mirror inversion around degree 3)
        b: `${HEAD} | 5:8 | ${invert(HEAD, 3)} | 1:8 | .:16 | 2:6 . 3 | 5:8`,
      },
    },
    rings: {
      inst: P.bell({ gain: 0.07, decay: 1.4, bright: 0.8 }), octave: 6, grid: 2, layer: 'rain', reverb: 0.75, vary: { drop: 0.6, humanize: 0.05 },
      patterns: { r: '1 . . 5 . . 2 . | . 6 . . 3 . . .' },
    },
  },
  sections: {
    A: { bars: 8, play: { pad: 'a', bass: 'a', kal: ['r1', 'r2'], bell: 'a', rings: 'r' } },
    B: { bars: 8, play: { pad: 'b', bass: 'b', kal: { pick: ['r2'], chance: 0.6 }, bell: 'b', rings: 'r' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- pasture
/**
 * "High Shelf" - A major, 104 bpm. Open fifths below, a goatherd's whistle tune that leaps about above, goat bells
 * tinkling at random. B: the whistle takes the theme's climb, the fifths shift to IV and V. Pentatonic over drones.
 */
const pasture: MusicDef = {
  id: 'pasture',
  title: 'High Shelf',
  bpm: 104,
  meter: 4,
  key: 'A',
  scale: 'major',
  swing: 0.2,
  gain: 0.78,
  layers: { rain: { default: 0, fade: 5, note: 'bells out, drops in' } },
  instruments: {
    whistle: P.flute({ gain: 0.26, breath: 0.2, bright: 0.7, vibrato: { rate: 6, depth: 10, delay: 0.15 } }),
    fifths: P.gtr({ gain: 0.3, decay: 2.2, bright: 0.3 }),
    drone: P.pad({ gain: 0.07, bright: 0.3 }),
    goat: P.bell({ gain: 0.08, decay: 1.2, bright: 0.65 }),
    bass: P.bass({ gain: 0.15 }),
    hand: P.hand({ gain: 0.18 }),
  },
  tracks: {
    whistle: {
      inst: 'whistle', octave: 5, grid: 2, reverb: 0.4, pan: 0.15, vary: { humanize: 0.008, velocity: 0.12, ghost: 0.08 },
      patterns: {
        a: "1' 5 1' 2' 3':2 2' 1' | 6:2 5:2 3:4 | 1' 5 1' 2' 3':2 5' 3' | 2':6 .:2 | 3' 2' 1' 6 5:2 3 5 | 6:2 1':2 5:4 | 3 5 6 5 3:2 2 1 | 1:6 .:2",
        b: `${THEME_A} | 3':2 2' 1' 6:2 5:2 | 6 1' 2' 3' 2':4 | 3' 2' 1' 6 5 3 2 3 | 1:6 .:2`,
      },
    },
    fifths: {
      inst: 'fifths', octave: 3, grid: 2, reverb: 0.35, pan: -0.2, vary: { velocity: 0.2, humanize: 0.01, drop: 0.05 },
      patterns: {
        a: "1+5:3 5:1 1+5:2 1':2 | 1+5:3 5 1+5:4",
        b: "1+5:3 5 1+5:2 1':2 | 5,+2:3 2 5,+2:4 | 6,+3:3 3 6,+3:4 | 2+6:3 6 5,+2:4 | 4,+1:3 1 4,+1:4 | 1+5:3 5 1+5:4 | 4,+1:3 1 5,+2:4 | 1+5:8",
      },
    },
    drone: { inst: 'drone', octave: 3, grid: 1, reverb: 0.55, patterns: { d: '1+5:8', b: '1+5:4 | 5,+2:4 | 6,+3:4 | 5,+2:4 | 4,+1:4 | 1+5:4 | 4,+1:2 5,+2:2 | 1+5:4' } },
    bass: { inst: 'bass', octave: 2, grid: 1, reverb: 0.15, patterns: { d: '1:4 | 1:2 5,:2', b: '1:4 | 5,:4 | 6,:4 | 2:2 5,:2 | 4,:4 | 1:4 | 4,:2 5,:2 | 1:4' } },
    goat: {
      inst: 'goat', octave: 6, grid: 4, reverb: 0.5, pan: 0.4, unless: 'rain', vary: { humanize: 0.03, velocity: 0.4 },
      patterns: { g: "1?0.25 . 1?0.15 . . . 5?0.2 . . 5?0.12 . . . . 2?0.2 . | . . 3?0.15 . . . . . 1?0.25 1?0.12 . . . . . ." },
    },
    hand: { inst: 'hand', grid: 2, reverb: 0.1, unless: 'rain', vary: { drop: 0.2, velocity: 0.3 }, patterns: { p: '. . sh . . . sh . | . . sh . . . sh tam?0.4' } },
    drops: {
      inst: P.kal({ gain: 0.14, decay: 0.7, bright: 0.65 }), octave: 6, grid: 2, layer: 'rain', reverb: 0.6, vary: { drop: 0.5, humanize: 0.03 },
      patterns: { r: '1 . 5 . 3 . . 2 | . 5 . 1\' . 3 . .' },
    },
  },
  sections: {
    A: { bars: 8, play: { whistle: 'a', fifths: 'a', drone: 'd', bass: 'd', goat: 'g', hand: 'p', drops: 'r' } },
    B: { bars: 8, play: { whistle: 'b', fifths: 'b', drone: 'b', bass: 'b', goat: 'g', hand: 'p', drops: 'r' } },
    D: { bars: 4, play: { fifths: 'a', drone: 'd', bass: 'd', goat: 'g', drops: 'r' } },
  },
  arrangement: ['A', 'B', 'D', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- springs
/**
 * "Steamrest" - Db major, 66 bpm. Liquid and warm: kalimba triplets rising and falling like bubbles, a warm pad, a
 * flute that floats. B: the kalimba picks out the theme's climb between the bubbles.
 * Chords: A = I iii IV I | vi IV ii V      B = IV I vi V | IV I ii V
 */
const springs: MusicDef = {
  id: 'springs',
  title: 'Steamrest',
  bpm: 66,
  meter: 4,
  key: 'Db',
  scale: 'major',
  gain: 0.85,
  instruments: {
    bub: P.kal({ gain: 0.24, decay: 1.1, bright: 0.35 }),
    kal: P.kal({ gain: 0.32, decay: 1.6, bright: 0.42 }),
    flute: P.flute({ gain: 0.28, breath: 0.45 }),
    pad: P.pad({ gain: 0.08, bright: 0.38 }),
    bass: P.bass({ gain: 0.16 }),
  },
  tracks: {
    bub: {
      inst: 'bub', octave: 3, grid: 3, reverb: 0.5, pan: -0.2, vary: { drop: 0.15, velocity: 0.3, humanize: 0.01 },
      patterns: {
        a: arp([1, 3, -3, 1, -1, -3, 2, -2], '0 1 2 3 4 3 2 1 2 1 0 1'),
        b: arp([-3, 1, -1, -2, -3, 1, 2, -2], '0 1 2 3 4 3 2 1 2 1 0 1'),
      },
    },
    flute: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.5, pan: 0.15, vary: { humanize: 0.015 },
      patterns: { a: '5:6 6 5 | 3:8 | 4:4 6:2 5 4 | 3:8 | 1\':6 7 6 | 4:8 | 2:4 4:2 6:2 | 5:8' },
    },
    kal: {
      inst: 'kal', octave: 5, grid: 2, reverb: 0.45, pan: 0.25, vary: { humanize: 0.015, velocity: 0.12 },
      patterns: { b: `${HEAD} | 5:8 | 3:2 5 6 2':3 1' | 6:8 | 6:3 5 3:2 2:2 | 1:8 | 2:4 #4:2 5:2 | 5:8` },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.6,
      patterns: {
        a: voice('1+3+5:4 | 3+5+7:4 | 4+6+1:4 | 1+3+5:4 | 6,+1+3:4 | 4+6+1:4 | 2+4+6:4 | 5+7+2:4', 1, 10),
        b: voice('4+6+1:4 | 1+3+5:4 | 6,+1+3:4 | 5+7+2:4 | 4+6+1:4 | 1+3+5:4 | 2+#4+6:2 5+7+2:2 | 5+7+2:4', 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.15,
      patterns: {
        a: '1:3 5, | 3:3 7, | 4,:3 1 | 1:4 | 6,:3 3 | 4,:3 1 | 2:3 6, | 5,:4',
        b: '4,:3 1 | 1:3 5, | 6,:3 3 | 5,:4 | 4,:3 1 | 1:3 5, | 2:3 6, | 5,:4',
      },
    },
  },
  sections: {
    A: { bars: 8, play: { bub: 'a', flute: 'a', pad: 'a', bass: 'a' } },
    B: { bars: 8, play: { bub: 'b', kal: 'b', pad: 'b', bass: 'b' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- pass
/**
 * "Thin Air" - E lydian, 54 bpm. Awe: high bells and a pale pad with no bass at all in A; in B a low drone arrives and
 * the flute sings the theme's climb - in lydian the lantern note (#4) is simply part of the scale up here.
 */
const pass: MusicDef = {
  id: 'pass',
  title: 'Thin Air',
  bpm: 54,
  meter: 4,
  key: 'E',
  scale: 'lydian',
  gain: 1.4,
  instruments: {
    bell: P.bell({ gain: 0.2, decay: 4, bright: 0.42 }),
    pad: P.pad({ gain: 0.08, bright: 0.45, attack: 3, release: 4 }),
    flute: P.flute({ gain: 0.28, breath: 0.55, vibrato: { rate: 4, depth: 12, delay: 0.6 } }),
    bass: P.bass({ gain: 0.14, bright: 0.15, attack: 0.8, release: 2 }),
  },
  tracks: {
    bell: {
      inst: 'bell', octave: 5, grid: 2, reverb: 0.75, pan: 0.25, vary: { humanize: 0.03, velocity: 0.2, drop: 0.1 },
      patterns: {
        a: "5:4 . 4 2:2 | .:8 | 1':4 . 7 6:2 | .:8 | 6:4 . 5 4:2 | .:8 | 2:4 . 3 1:2 | .:8",
        b: '.:8 | 5\':6 . . | .:8 | 4\':8 | .:8 | 3\':6 . . | .:8 | 2\':8',
      },
    },
    pad: {
      inst: 'pad', octave: 4, grid: 1, reverb: 0.75,
      patterns: {
        a: '1+2+5:8 | 2+4+6:8 | 1+3+5:8 | 2+5+6:8',
        b: voice('1+3+5:4 | 5+7+2:4 | 6,+1+3:4 | 2+4+6:2 5+7+2:2 | 1+3+5:4 | 2+4+6:4 | 5+7+2:4 | 2+4+6:2 5+7+2:2', 1, 10),
      },
    },
    bass: { inst: 'bass', octave: 2, grid: 1, reverb: 0.3, patterns: { b: '1:4 | 5,:4 | 6,:4 | 2:2 5,:2 | 1:4 | 2:4 | 5,:4 | 2:2 5,:2' } },
    flute: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.6, pan: -0.15, vary: { humanize: 0.02 },
      // in lydian the 4th is already raised: write the lantern note as a plain 4
      patterns: { b: `${THEME_A.replace(/#4/g, '4')} | 3:8 | 2:4 4:4 | 5:6 .:2 | ${TURN.replace('#4', '4')}` },
    },
  },
  sections: {
    A: { bars: 8, play: { bell: 'a', pad: 'a' } },
    B: { bars: 8, play: { bell: 'b', pad: 'b', bass: 'b', flute: 'b' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

export default [forest, lake, pasture, springs, pass] satisfies MusicDef[];
