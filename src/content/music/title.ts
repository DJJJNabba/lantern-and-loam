import type { MusicDef } from '@/core/schema/audio';
import { arp, fig, P, THEME, THEME_A, THEME_BASS, THEME_CHORDS, TURN, voice } from './_lib';

/**
 * "Nine Steps Up" - the main theme (see README.md for the motif). F major, 76 bpm.
 * intro: bells state the climb (bars 1-4) over a pad. A: the flute sings the whole theme over plucked arpeggios.
 * B: the kalimba's contrasting tune over vi IV I V, ending on the lantern turn. A2: the theme again with a bell
 * counter-line and hand drum. T: a two-bar turnaround (IV, II-V with the lantern turn) back into A.
 */
const II = "2 #4 6 2'";
const V = "5, 2 5 7";
const A_GTR = [
  arp([1, -2, -1], '0 1 2 3 2 1 2 1'),
  `${fig(II, '0 1 2 3')} ${fig(V, '0 1 2 3')}`,
  arp([-3, 1], '0 1 2 3 2 1 2 1'),
  `${fig("6, 3 6 1'", '0 1 2 3')} ${fig(V, '0 1 2 3')}`,
  "1 5 1' 3':5",
].join(' | ');
const B_GTR = [
  arp([-1, -3, 1, -2, -1, -3, 2], '0 . 2 1 3 . 2 1'),
  `${fig(II, '0 . 2 1')} ${fig(V, '0 . 2 1')}`,
].join(' | ');

export default {
  id: 'title',
  title: 'Nine Steps Up',
  bpm: 76,
  meter: 4,
  key: 'F',
  scale: 'major',
  swing: 0.12,
  gain: 0.8,
  instruments: {
    gtr: P.gtr({ decay: 2 }),
    flute: P.flute({ gain: 0.32 }),
    bell: P.bell(),
    kal: P.kal({ bright: 0.45 }),
    pad: P.pad({ gain: 0.08 }),
    bass: P.bass(),
    hand: P.hand({ gain: 0.26 }),
  },
  tracks: {
    gtr: {
      inst: 'gtr', octave: 3, grid: 2, reverb: 0.3, pan: -0.18, vary: { velocity: 0.22, humanize: 0.008, drop: 0.03 },
      patterns: {
        a: A_GTR,
        b: B_GTR,
        t: `${arp([-3], '0 1 2 3 2 1 2 1')} | ${fig(II, '0 1 2 3')} ${fig(V, '0 1 2 3')}`,
      },
    },
    theme: {
      inst: 'flute', octave: 4, grid: 2, reverb: 0.4, pan: 0.1, vary: { humanize: 0.01, velocity: 0.08 },
      patterns: {
        a: THEME,
        // same climb, a slightly ornamented settling
        a2: `${THEME_A} | 6:3 5 3 2 1 2 | 1:2 2 3 5:2 6 5 | 3:2 2 1 6,:2 2 3 | 1:6 .:2`,
        t: `6:4 1':2 6:2 | ${TURN}`,
      },
    },
    bell: {
      inst: 'bell', octave: 5, grid: 2, reverb: 0.55, pan: 0.2, vary: { humanize: 0.012, velocity: 0.1 },
      patterns: {
        intro: THEME_A.replace(/:3/g, ':3@0.7'),
        counter: { notes: "5,:4 1:4 | 7,:4 5,:4 | 6,:4 1:4 | 2:4 7,:4 | 1:4 4,:4 | 3,:4 5,:4 | .:8 | 5,:8", octave: 4, gain: 0.55 },
      },
    },
    kal: {
      inst: 'kal', octave: 4, grid: 2, reverb: 0.35, pan: 0.25, vary: { velocity: 0.18, ghost: 0.1, humanize: 0.01 },
      patterns: {
        b: "6:2 1' 2' 3':3 2' | 1':2 6:2 4:4 | 3:2 5 6 5:3 3 | 2:2 3:2 5:4 | 6:2 1' 2' 3':3 5' | 4':2 3' 2' 1':4 | 2':2 1' 6 4:3 6 | " + TURN,
      },
    },
    pad: {
      inst: 'pad', octave: 3, grid: 1, reverb: 0.5,
      patterns: {
        intro: voice(THEME_CHORDS.slice(0, 4).join(' | '), 1, 10),
        a: voice(THEME_CHORDS.join(' | '), 1, 10),
        b: voice('6,+1+3:4 | 4,+6,+1:4 | 1+3+5:4 | 5,+7,+2:4 | 6,+1+3:4 | 4,+6,+1:4 | 2+4+6:4 | 2+#4+6:2 5,+7,+2:2', 1, 10),
        t: voice('4,+6,+1:4 | 2+#4+6:2 5,+7,+2:2', 1, 10),
      },
    },
    bass: {
      inst: 'bass', octave: 2, grid: 1, reverb: 0.1, vary: { velocity: 0.1 },
      patterns: {
        a: THEME_BASS,
        b: '6,:2 3:2 | 4,:2 1:2 | 1:2 5,:2 | 5,:2 2:2 | 6,:2 3:2 | 4,:2 1:2 | 2:2 6,:2 | 2:2 5,:2',
        t: '4,:2 1:2 | 2:2 5,:2',
      },
    },
    hand: {
      inst: 'hand', grid: 2, reverb: 0.15, vary: { drop: 0.1, velocity: 0.25, humanize: 0.006 },
      patterns: { p: 'dum . sh . tek . sh . | dum . sh dum?0.5 tek . sh tam?0.4', t: 'dum . sh . tek . sh . | dum . tek . tek tek tam .' },
    },
  },
  sections: {
    intro: { bars: 4, play: { bell: 'intro', pad: 'intro' } },
    A: { bars: 8, play: { gtr: 'a', theme: { pick: ['a', 'a', 'a2'] }, pad: 'a', bass: 'a' } },
    B: { bars: 8, play: { gtr: 'b', kal: 'b', pad: 'b', bass: 'b', hand: 'p' } },
    A2: { bars: 8, play: { gtr: 'a', theme: { pick: ['a', 'a2'] }, bell: { pick: ['counter'], chance: 0.75 }, pad: 'a', bass: 'a', hand: 'p' } },
    T: { bars: 2, play: { gtr: 't', theme: 't', pad: 't', bass: 't', hand: 't' } },
  },
  arrangement: ['intro', 'A', 'B', 'A2', 'T'],
  loop: 'A',
} satisfies MusicDef;
