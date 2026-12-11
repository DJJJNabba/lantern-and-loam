import type { MusicDef } from '@/core/schema/audio';
import { arp, fig, HEAD, P, shift, THEME, THEME_A, THEME_B, THEME_BASS, THEME_CHORDS, TURN, voice } from './_lib';

/** Story cues: warden (an awakening), letter (Ottilie's theme), heart (friendship scenes), finale (Cloudgate), credits. */

const II = "2 #4 6 2'";
const V = '5, 2 5 7';
/** Plucked arpeggios under the theme (gtr octave 3), shared by several cues. */
const THEME_ARP = [
  arp([1, -2, -1], '0 1 2 3 2 1 2 1'),
  `${fig(II, '0 1 2 3')} ${fig(V, '0 1 2 3')}`,
  arp([-3, 1], '0 1 2 3 2 1 2 1'),
  `${fig("6, 3 6 1'", '0 1 2 3')} ${fig(V, '0 1 2 3')}`,
  "1 5 1' 3':5",
].join(' | ');

// ------------------------------------------------------------------------------------------------- warden
/**
 * "The Warden Wakes" - F major, 60 bpm. The awakening cutscene: over a drone the theme enters one note per bar as
 * the lantern catches (S1), the climb then sounds at speed on kalimba as the halo blooms (S2), and the whole theme
 * blooms on flute with arpeggios, bells and bass (S3, which loops for as long as the scene holds).
 */
const warden: MusicDef = {
  id: 'warden',
  title: 'The Warden Wakes',
  bpm: 60,
  meter: 4,
  key: 'F',
  scale: 'major',
  gain: 1.05,
  instruments: {
    bell: P.bell({ gain: 0.24, decay: 4, bright: 0.35 }),
    kal: P.kal({ gain: 0.32, decay: 1.6 }),
    flute: P.flute({ gain: 0.3 }),
    gtr: P.gtr({ gain: 0.36, decay: 2.2 }),
    pad: P.pad({ gain: 0.085, attack: 2.5, release: 3 }),
    bass: P.bass({ gain: 0.15, attack: 0.4, release: 1.2 }),
  },
  tracks: {
    bell: {
      inst: 'bell', octave: 5, grid: 2, reverb: 0.75, pan: 0.15, vary: { humanize: 0.02 },
      patterns: {
        notes: "3:8 | 5:8 | 6:8 | 1':8 | 6:4 5:4 | 3:8 | 2:8 | #4:4 5:4",
        counter: { notes: '5,:4 1:4 | 7,:4 5,:4 | 6,:4 1:4 | 2:4 7,:4 | 1:4 4,:4 | 3,:4 5,:4 | .:8 | 5,:8', octave: 4, gain: 0.6 },
      },
    },
    kal: { inst: 'kal', octave: 5, grid: 2, reverb: 0.55, pan: -0.2, vary: { humanize: 0.01 }, patterns: { climb: THEME_A } },
    flute: { inst: 'flute', octave: 4, grid: 2, reverb: 0.5, vary: { humanize: 0.01, velocity: 0.08 }, patterns: { a: THEME } },
    gtr: { inst: 'gtr', octave: 3, grid: 2, reverb: 0.35, pan: -0.2, vary: { velocity: 0.2, humanize: 0.008 }, patterns: { a: THEME_ARP } },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.7,
      patterns: {
        drone: '1+5:8 | 1+5:8 | 1+5+2\':8 | 1+5:4 5,+2+5:4',
        climb: voice(THEME_CHORDS.slice(0, 4).join(' | '), 1, 10),
        a: voice(THEME_CHORDS.join(' | '), 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.2,
      patterns: { drone: '1:16 | 1:8 | 1:4 5,:4', climb: '1:4 | 5,:4 | 6,:4 | 2:2 5,:2', a: THEME_BASS },
    },
  },
  sections: {
    S1: { bars: 8, play: { bell: 'notes', pad: 'drone', bass: 'drone' } },
    S2: { bars: 4, play: { kal: 'climb', pad: 'climb', bass: 'climb' } },
    S3: { bars: 8, play: { flute: 'a', gtr: 'a', bell: { pick: ['counter'], chance: 0.8 }, pad: 'a', bass: 'a' } },
  },
  arrangement: ['S1', 'S2', 'S3'],
  loop: 'S3',
};

// ------------------------------------------------------------------------------------------------- letter
/**
 * "Ottilie's Letter" - F major, 58 bpm. Tender and simple: a plucked string alone plays the theme's settling half
 * ("Ottilie's half"), the flute answers; in B the flute sings that half and the string accompanies; a two-bar coda.
 * Chords: IV I vi-V I | IV I ii-V I
 */
const letter: MusicDef = {
  id: 'letter',
  title: "Ottilie's Letter",
  bpm: 58,
  meter: 4,
  key: 'F',
  scale: 'major',
  swing: 0.06,
  gain: 0.9,
  instruments: {
    gtr: P.gtr({ gain: 0.44, decay: 2.6, bright: 0.4 }),
    flute: P.flute({ gain: 0.28, breath: 0.5, vibrato: { rate: 4.3, depth: 14, delay: 0.5 } }),
    pad: P.pad({ gain: 0.06, bright: 0.3 }),
    bass: P.bass({ gain: 0.12, bright: 0.2 }),
  },
  tracks: {
    gtr: {
      inst: 'gtr', octave: 4, grid: 2, reverb: 0.4, pan: -0.1, vary: { humanize: 0.018, velocity: 0.12 },
      patterns: {
        a: `${THEME_B} | .:32`,
        b: { notes: arp([-3, 1, -1, 1, -3, 1, 2, 1], '0 1 2 1 3 1 2 1'), octave: 3, gain: 0.7 },
        coda: "6:2 5 3 2:2 1:2 | 1:8",
      },
    },
    flute: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.5, pan: 0.15, vary: { humanize: 0.02 },
      patterns: { a: ".:32 | 6:4 5:2 4:2 | 3:8 | 2:3 1 7,:4 | 1:8", b: THEME_B.replace('1:6 .:2', '1:8') + " | 6:4 5:2 4:2 | 3:8 | 2:3 1 7,:4 | 1:8" },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.6,
      patterns: { a: voice('4+6+1:4 | 1+3+5:4 | 6,+1+3:2 5+7+2:2 | 1+3+5:4 | 4+6+1:4 | 1+3+5:4 | 2+4+6:2 5+7+2:2 | 1+3+5:4', 1, 10), coda: voice('4+6+1:4 | 1+3+5:4', 1, 10) },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.2,
      patterns: { a: '4,:4 | 1:4 | 6,:2 5,:2 | 1:4 | 4,:4 | 1:4 | 2:2 5,:2 | 1:4', coda: '4,:4 | 1:4' },
    },
  },
  sections: {
    A: { bars: 8, play: { gtr: 'a', flute: 'a', pad: 'a', bass: 'a' } },
    B: { bars: 8, play: { gtr: 'b', flute: 'b', pad: 'a', bass: 'a' } },
    coda: { bars: 2, play: { gtr: 'coda', pad: 'coda', bass: 'coda' } },
  },
  arrangement: ['A', 'B', 'coda'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- heart
/**
 * "Two Cups" - A major, 70 bpm. Friendship scenes: warm and close. A: the kalimba's tune over plucked arpeggios.
 * B: the plucked string takes the tune a third higher while the kalimba keeps the original beneath (two voices in
 * thirds, side by side), then the theme's climb and lantern turn close the scene.
 * Chords: A = I iii IV I | vi IV ii-V I     B = same, then I V vi II-V
 */
const HEART = "3:3 2 1:2 3:2 | 5:4 3:4 | 4:3 5 6:2 1':2 | 5:6 .:2 | 6:3 5 6:2 1':2 | 1':3 6 4:4 | 2:2 3 4 5:2 7,:2 | 1:6 .:2";
const heart: MusicDef = {
  id: 'heart',
  title: 'Two Cups',
  bpm: 70,
  meter: 4,
  key: 'A',
  scale: 'major',
  swing: 0.1,
  gain: 1.05,
  instruments: {
    kal: P.kal({ gain: 0.34, decay: 1.6, bright: 0.38 }),
    gtr: P.gtr({ gain: 0.34, decay: 2, bright: 0.4 }),
    lead: P.gtr({ gain: 0.38, decay: 2.2, bright: 0.5 }),
    pad: P.pad({ gain: 0.07 }),
    bass: P.bass({ gain: 0.14 }),
  },
  tracks: {
    kal: { inst: 'kal', octave: 4, grid: 2, reverb: 0.4, pan: 0.2, vary: { humanize: 0.012, velocity: 0.12, ghost: 0.06 }, patterns: { a: HEART, b: `${HEART.split(' | ').slice(0, 4).join(' | ')} | .:32` } },
    lead: { inst: 'lead', octave: 4, grid: 2, reverb: 0.4, pan: -0.15, vary: { humanize: 0.012 }, patterns: { b: `${shift(HEART.split(' | ').slice(0, 4).join(' | '), 2)} | ${THEME_A}` } },
    gtr: {
      inst: 'gtr', octave: 3, grid: 2, reverb: 0.3, pan: -0.25, vary: { velocity: 0.2, humanize: 0.01, drop: 0.05 },
      patterns: {
        a: [arp([1, 3, -3, 1, -1, -3], '0 1 2 3 2 1 2 1'), `${fig("2 6 2' 4'", '0 1 2 3')} ${fig(V, '0 1 2 3')}`, arp([1], '0 1 2 3 2 1 2 1')].join(' | '),
        b: [arp([1, 3, -3, 1], '0 1 2 3 2 1 2 1'), THEME_ARP.split(' | ').slice(0, 4).join(' | ')].join(' | '),
      },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.55,
      patterns: {
        a: voice('1+3+5:4 | 3+5+7:4 | 4+6+1:4 | 1+3+5:4 | 6,+1+3:4 | 4+6+1:4 | 2+4+6:2 5+7+2:2 | 1+3+5:4', 1, 10),
        b: voice(`1+3+5:4 | 3+5+7:4 | 4+6+1:4 | 1+3+5:4 | ${THEME_CHORDS.slice(0, 4).join(' | ')}`, 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.15,
      patterns: { a: '1:2 5,:2 | 3:2 7,:2 | 4,:2 1:2 | 1:4 | 6,:2 3:2 | 4,:2 1:2 | 2:2 5,:2 | 1:4', b: '1:2 5,:2 | 3:2 7,:2 | 4,:2 1:2 | 1:4 | 1:2 5,:2 | 5,:2 2:2 | 6,:2 3:2 | 2:2 5,:2' },
    },
  },
  sections: {
    A: { bars: 8, play: { kal: 'a', gtr: 'a', pad: 'a', bass: 'a' } },
    B: { bars: 8, play: { kal: 'b', lead: 'b', gtr: 'b', pad: 'b', bass: 'b' } },
  },
  arrangement: ['A', 'B', 'A', 'B'],
  loop: 0,
};

// ------------------------------------------------------------------------------------------------- finale
/**
 * "Cloudgate" - F major rising to G. Every earlier idea returns before the theme is heard complete:
 *   M  morning: dawn's bells climbing the head in sequence          D  the Depths' stair cell, descending, in F
 *   R  the Long Night round (two voices)                             T  THE THEME, complete, everything together (F)
 *   T2 the theme again a whole step higher (G) with dusk's counter-line and hand drums
 *   coda  the lantern turn echoed on bells, then home. Loops to T.
 */
const CELL = "1':2 6 5 3:4";
const finale: MusicDef = {
  id: 'finale',
  title: 'Cloudgate',
  bpm: 72,
  meter: 4,
  key: 'F',
  scale: 'major',
  gain: 0.8,
  instruments: {
    bell: P.bell({ gain: 0.2, decay: 3.2 }),
    flute: P.flute({ gain: 0.32 }),
    low: P.lowFlute({ gain: 0.28 }),
    kal: P.kal({ gain: 0.3 }),
    gtr: P.gtr({ gain: 0.38, decay: 2 }),
    pad: P.pad({ gain: 0.08 }),
    bass: P.bass({ gain: 0.17 }),
    hand: P.hand({ gain: 0.24 }),
  },
  tracks: {
    bell: {
      inst: 'bell', octave: 4, grid: 2, reverb: 0.6, pan: 0.2, vary: { humanize: 0.012 },
      patterns: {
        m: `${HEAD} | .:8 | ${shift(HEAD, 3)} | .:8`,
        r: "3:2 5 6 1':3 6 | 6:2 4:2 5:2 #4 5 | 5:4 3:4 | 4:4 2:4",
        t: { notes: THEME, octave: 5, gain: 0.5 },
        t2: { notes: THEME, octave: 5, gain: 0.5, transpose: 2 },
        coda: `${TURN} | .:8 | ${TURN} | 1':8`,
      },
    },
    flute: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.45, pan: -0.05, vary: { humanize: 0.01 },
      patterns: {
        r: { notes: ".:16 3:2 5 6 1':3 6 | 6:2 4:2 5:2 #4 5", beats: 16 },
        t: THEME,
        t2: { notes: THEME.replace('1:6 .:2', '1:8'), transpose: 2 },
      },
    },
    low: {
      inst: 'low', octave: 3, grid: 2, reverb: 0.5, pan: 0.15, vary: { humanize: 0.015 },
      patterns: {
        d: `${CELL} | 2:2 3 4 5:4 | ${shift(CELL, -1)} | 1:2 2 3 4:4`,
        counter: { notes: '5:8 | 5:4 4:4 | 3:8 | 2:8 | 6,:4 1:4 | 5:8 | 3:4 2:4 | 1:8', transpose: 2 },
      },
    },
    gtr: {
      inst: 'gtr', octave: 3, grid: 2, reverb: 0.3, pan: -0.25, vary: { velocity: 0.2, humanize: 0.008 },
      patterns: { t: THEME_ARP, t2: { notes: THEME_ARP, transpose: 2 }, d: arp([1, -2, -2, -3], '0 . 2 1 3 . 2 1') },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.55,
      patterns: {
        m: voice('1+3+5:4 | 6,+1+3:4 | 4+6+1:4 | 5+7+2:4', 1, 10),
        d: voice('1+3+5:4 | 5+7+2:4 | 5+7+2+4:4 | 4+6+1:4', 1, 10),
        r: voice('1+3+5:4 | 4+6+1:2 5+7+2:2', 1, 10),
        t: voice(THEME_CHORDS.join(' | '), 1, 10),
        t2: { notes: voice(THEME_CHORDS.join(' | '), 1, 10), transpose: 2 },
        coda: voice('2+#4+6:2 5+7+2:2 | 1+3+5:4 | 2+#4+6:2 5+7+2:2 | 1+3+5:4', 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.12,
      patterns: {
        m: '1:4 | 6,:4 | 4,:4 | 5,:4', d: '1:4 | 5,:4 | 5,:4 | 4,:4', r: '1:4 | 4,:2 5,:2',
        t: THEME_BASS, t2: { notes: THEME_BASS, transpose: 2 }, coda: '2:2 5,:2 | 1:4 | 2:2 5,:2 | 1:4',
      },
    },
    hand: { inst: 'hand', grid: 2, reverb: 0.15, vary: { drop: 0.1, velocity: 0.25 }, patterns: { p: 'dum . sh . tek . sh . | dum . sh dum?0.5 tek . sh tam?0.4' } },
  },
  sections: {
    M: { bars: 4, play: { bell: 'm', pad: 'm', bass: 'm' } },
    D: { bars: 4, play: { low: 'd', gtr: 'd', pad: 'd', bass: 'd' } },
    R: { bars: 4, play: { bell: 'r', flute: 'r', pad: 'r', bass: 'r' } },
    T: { bars: 8, play: { flute: 't', bell: 't', gtr: 't', pad: 't', bass: 't' } },
    T2: { bars: 8, play: { flute: 't2', bell: 't2', low: 'counter', gtr: 't2', pad: 't2', bass: 't2', hand: 'p' } },
    coda: { bars: 4, play: { bell: 'coda', pad: 'coda', bass: 'coda' } },
  },
  arrangement: ['M', 'D', 'R', 'T', 'T2', 'coda'],
  loop: 'T',
};

// ------------------------------------------------------------------------------------------------- credits
/**
 * "Nine Lanterns" - F major, 80 bpm, a medley: the theme (gtr + flute), the village's tune on woodblock and pluck,
 * Ottilie's half on a slow flute, the festival reel, the stair cell in minor colours (b3, b6), and the theme to close.
 */
const credits: MusicDef = {
  id: 'credits',
  title: 'Nine Lanterns',
  bpm: 80,
  meter: 4,
  key: 'F',
  scale: 'major',
  swing: 0.12,
  gain: 0.8,
  instruments: {
    flute: P.flute({ gain: 0.3 }), gtr: P.gtr({ gain: 0.38 }), lead: P.gtr({ gain: 0.4, decay: 1.4, bright: 0.55 }), wood: P.wood({ gain: 0.2 }),
    kal: P.kal({ gain: 0.32 }), bell: P.bell({ gain: 0.18 }), pad: P.pad({ gain: 0.075 }), bass: P.bass({ gain: 0.17 }), hand: P.hand({ gain: 0.24 }),
  },
  tracks: {
    flute: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.42, vary: { humanize: 0.01 },
      patterns: {
        theme: THEME,
        letter: `${THEME_B.replace('1:6 .:2', '1:8')} | 6:4 5:2 4:2 | 3:8 | 2:3 1 7,:4 | 1:8`,
        reel: { notes: "5 3 5 1' 6 5 3:2 | 4 2 4 6 5 3 1:2 | 5 3 5 1' 2' 1' 6 5 | 6 5 4 2 1:4", octave: 5 },
        end: THEME.replace('1:6 .:2', '1:8'),
      },
    },
    lead: { inst: 'lead', octave: 4, grid: 2, reverb: 0.25, pan: 0.15, patterns: { village: "1 3 5 3 6:2 5:2 | 4 6 1' 6 5:4 | 3 5 1' 5 6 5 3:2 | 2:2 5,:2 7,:2 2:2 | 1 3 5 3 6:2 5:2 | 4 6 1' 2' 1':2 6:2 | 5 4 3 2 5,:2 7,:2 | 1:4 .:4" } },
    wood: { inst: 'wood', octave: 4, grid: 2, reverb: 0.15, pan: -0.25, vary: { drop: 0.1 }, patterns: { village: "5 . 1' . 5 . 3 . | 6 . 1' . 6 . 4 . | 5 . 1' . 5 . 3 . | 5 . 7 . 5 . 2' ." } },
    kal: { inst: 'kal', octave: 4, grid: 2, reverb: 0.4, pan: 0.2, patterns: { cell: "1':2 b6 5 b3:4 | 2:2 b3 4 5:4 | 1':2 b6 5 b3:4 | 2:2 7, 2 1:4" } },
    bell: { inst: 'bell', octave: 5, grid: 2, reverb: 0.6, pan: 0.25, patterns: { end: { notes: THEME, gain: 0.45 }, coda: `${TURN} | 1':8` } },
    gtr: {
      inst: 'gtr', octave: 3, grid: 2, reverb: 0.3, pan: -0.2, vary: { velocity: 0.2, humanize: 0.008 },
      patterns: { theme: THEME_ARP, letter: arp([-3, 1, -1, 1, -3, 1, 2, 1], '0 1 2 1 3 1 2 1') },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.55,
      patterns: {
        theme: voice(THEME_CHORDS.join(' | '), 1, 10),
        village: voice('1+3+5:4 | 4+6+1:4 | 1+3+5:4 | 5+7+2:4 | 1+3+5:4 | 4+6+1:4 | 5+7+2:4 | 1+3+5:4', 1, 10),
        letter: voice('4+6+1:4 | 1+3+5:4 | 6,+1+3:2 5+7+2:2 | 1+3+5:4 | 4+6+1:4 | 1+3+5:4 | 2+4+6:2 5+7+2:2 | 1+3+5:4', 1, 10),
        reel: voice('1+3+5:2 4+6+1:2 | 4+6+1:2 1+3+5:2 | 1+3+5:2 4+6+1:2 | 5+7+2:2 1+3+5:2', 1, 10),
        cell: voice('1+b3+5:4 | b7,+2+4:4 | 1+b3+5:4 | 2+4+b6:2 5+7+2:2', 1, 10),
        coda: voice('2+#4+6:2 5+7+2:2 | 1+3+5:4', 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.1,
      patterns: {
        theme: THEME_BASS, village: '1:2 5,:2 | 4,:2 1:2 | 1:2 5,:2 | 5,:2 2:2 | 1:2 5,:2 | 4,:2 1:2 | 5,:2 2:2 | 1:4',
        letter: '4,:4 | 1:4 | 6,:2 5,:2 | 1:4 | 4,:4 | 1:4 | 2:2 5,:2 | 1:4', reel: '1 5, 4, 1 | 4, 1 1 5, | 1 5, 4, 1 | 5, 2 1 5,',
        cell: '1:4 | b7,:4 | 1:4 | 2:2 5,:2', coda: '2:2 5,:2 | 1:4',
      },
    },
    hand: { inst: 'hand', grid: 2, reverb: 0.15, vary: { drop: 0.1 }, patterns: { p: 'dum . tek . dum sh tek sh', village: 'clk . sh tok clk sh tok sh' } },
  },
  sections: {
    theme: { bars: 8, play: { flute: 'theme', gtr: 'theme', pad: 'theme', bass: 'theme' } },
    village: { bars: 8, play: { lead: 'village', wood: 'village', pad: 'village', bass: 'village', hand: 'village' } },
    letter: { bars: 8, play: { flute: 'letter', gtr: 'letter', pad: 'letter', bass: 'letter' } },
    reel: { bars: 4, play: { flute: 'reel', pad: 'reel', bass: 'reel', hand: 'p' } },
    cell: { bars: 4, play: { kal: 'cell', pad: 'cell', bass: 'cell' } },
    end: { bars: 8, play: { flute: 'end', bell: 'end', gtr: 'theme', pad: 'theme', bass: 'theme', hand: 'p' } },
    coda: { bars: 2, play: { bell: 'coda', pad: 'coda', bass: 'coda' } },
  },
  arrangement: ['theme', 'village', 'letter', 'reel', 'cell', 'end', 'coda'],
  loop: 0,
};

export default [warden, letter, heart, finale, credits] satisfies MusicDef[];
