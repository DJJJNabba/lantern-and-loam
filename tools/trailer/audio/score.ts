/**
 * THE TRAILER SCORE - "Nine Steps Home" (original; built only on the game's own main theme, `THEME` in
 * src/content/music/_lib.ts). 62 bars of 4/4 at 100 BPM plus a ring-out to 150.000 s. Every bar line falls on a
 * multiple of 144 frames because every segment below is a MusicDef at exactly 100 BPM that starts on a bar line.
 *
 * Written as MusicDef data for the game's own sequencer, split into seven segments so the key can move:
 *   A  cold open        bars  1-5   D major    three plucked notes of the theme head (3 5 6), pad from bar 3, shimmer
 *   B  arrival          bars  6-15  D major    dawn: theme on pluck, flute answers; pulse at 10; harvest at 14
 *   C  the farm         bars 16-27  D major    montage groove, the theme on flute; four seasons 21-22; storm 27
 *   D  Kettlewick       bars 28-37  G major    the theme as a half-time village tune; dusk 33; Lanternfall 35-37
 *   E  the Hollow Stair bars 38-46  D minor    the theme INVERTED in low plucks, CELL ostinato, boss 43-44, cut dead
 *   F  the Wardens      bars 47-57  D major    one pluck; the flame; the theme returns; four bells; the finale
 *   G  title            bars 58-62  D major    logo bell + chord; the theme's last phrase; tonic at bar 61
 * D major is home because the game's own world sounds (harvest ladder, rites, warden chords, the shrine bell) are in D.
 *
 * Each segment may carry its own gain automation (`auto`) and a hard cut (`cutAt`): segments render through their own
 * mixer graph (own reverb), so a cut silences the segment's reverb tail too.
 */
import type { InstrumentPatch, MusicDef, MusicTrack, VaryRules } from '../../../src/core/schema/audio.ts';
import { arp, fig, invert, P, THEME_A, voice } from '../../../src/content/music/_lib.ts';
import { parseNotes } from '../../../src/engine/audio/notes.ts';

export const BPM = 100;
const BAR = 144; // frames
const bar = (n: number, beat = 0): number => (n - 1) * BAR + beat * 36;

// =============================================================================================== palette

const INST: Record<string, InstrumentPatch> = {
  gtr: P.gtr({ gain: 0.42, decay: 2.4, bright: 0.45 }),
  gtrSoft: P.gtr({ gain: 0.44, decay: 3.6, bright: 0.36 }),
  gtrLo: P.gtr({ gain: 0.4, decay: 2.2, bright: 0.32 }),
  flute: P.flute({ gain: 0.3 }),
  lowFlute: P.lowFlute({ gain: 0.32 }),
  kal: P.kal({ gain: 0.3 }),
  piano: P.piano({ gain: 0.34, decay: 1.6 }),
  bell: P.bell({ gain: 0.2, decay: 3.6 }),
  bellBig: P.bell({ gain: 0.24, decay: 6, bright: 0.28 }),
  chime: P.bell({ gain: 0.11, decay: 2.4, bright: 0.45 }),
  pad: P.pad({ gain: 0.075 }),
  padSlow: P.pad({ gain: 0.075, attack: 2.6, release: 3 }),
  /** Brumble's wordless choir: a slow, dark, wide pad (the engine's warden/pad timbre). */
  choir: P.pad({ gain: 0.095, attack: 2.2, release: 2.8, bright: 0.26, detune: 9 }),
  bass: P.bass({ gain: 0.17 }),
  bassSoft: P.bass({ gain: 0.15, attack: 0.3, release: 1.2 }),
  hand: P.hand({ gain: 0.3 }),
  accent: P.hand({ gain: 0.27 }),
};

// =============================================================================================== bar-wise writing

interface TrackSpec extends Omit<MusicTrack, 'patterns' | 'inst'> {
  inst: keyof typeof INST;
  /** Content per absolute bar number (1-based). Missing bars are rests; a bar may overflow into missing bars (ties). */
  bars: Record<number, string>;
  /** Marks a line that carries the theme (piano roll colour). */
  theme?: boolean;
}

export interface Segment {
  name: string;
  /** First bar (1-based) and number of bars. */
  bar: number;
  bars: number;
  def: MusicDef;
  /** Segment gain automation: [global frame, dB] points, linear in dB between points. */
  auto?: [number, number][];
  /** Hard stop (global frame): the segment, its reverb included, is silenced within 4 ms. */
  cutAt?: number;
  /** Track ids that carry the theme. */
  themeTracks: string[];
}

export const SCORE_ERRORS: string[] = [];

/** Map consecutive bars from `start`: seq(16, ['a', null, 'b']) -> { 16: 'a', 18: 'b' }. */
const seq = (start: number, list: (string | null | undefined)[]): Record<number, string> => {
  const o: Record<number, string> = {};
  list.forEach((s, i) => { if (s) o[start + i] = s; });
  return o;
};
/** Same pattern for a list of bars. */
const each = (bars: number[], s: string): Record<number, string> => Object.fromEntries(bars.map((b) => [b, s]));
const range = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** Chords voiced smoothly across bars (grid 1), one string per bar. */
const chords = (start: number, list: string[], lo = 1, hi = 10): Record<number, string> =>
  seq(start, voice(list.join(' | '), lo, hi).split(' | '));

function line(name: string, t: TrackSpec, first: number, n: number): string {
  const grid = t.grid ?? 2;
  const S = 4 * grid;
  const out: string[] = [];
  let cum = 0;
  for (let b = first; b < first + n; b++) {
    const at = (b - first) * S;
    const src = t.bars[b];
    if (cum < at) { out.push(`.:${at - cum}`); cum = at; }
    if (src === undefined) continue;
    if (cum > at) { SCORE_ERRORS.push(`${name}: bar ${b - 1} overflows into bar ${b}`); continue; }
    const p = parseNotes(src);
    for (const e of p.errors) SCORE_ERRORS.push(`${name} bar ${b}: ${e}`);
    if (p.steps > 4 * S) SCORE_ERRORS.push(`${name} bar ${b}: ${p.steps} steps is far too long`);
    out.push(src);
    cum += p.steps;
  }
  const total = n * S;
  if (cum < total) out.push(`.:${total - cum}`);
  if (cum > total) SCORE_ERRORS.push(`${name}: runs ${cum - total} steps past the segment end`);
  for (const b of Object.keys(t.bars).map(Number)) if (b < first || b >= first + n) SCORE_ERRORS.push(`${name}: bar ${b} outside the segment`);
  return out.join(' | ');
}

function segment(name: string, first: number, n: number, key: string, scale: string, gain: number, tracks: Record<string, TrackSpec>,
  extra: Partial<Pick<Segment, 'auto' | 'cutAt'>> = {}): Segment {
  const defTracks: Record<string, MusicTrack> = {};
  const play: Record<string, string> = {};
  for (const [id, t] of Object.entries(tracks)) {
    const { bars: _b, theme: _t, inst, ...rest } = t;
    defTracks[id] = { ...rest, inst, patterns: { p: line(`${name}.${id}`, t, first, n) } };
    play[id] = 'p';
  }
  const def: MusicDef = {
    id: `trailer.${name}`, title: `Trailer ${name}`, bpm: BPM, meter: 4, key, scale, gain,
    instruments: INST, tracks: defTracks, sections: { all: { bars: n, play } }, arrangement: ['all'], loop: false, seed: 1000 + first,
  };
  return { name, bar: first, bars: n, def, themeTracks: Object.entries(tracks).filter(([, t]) => t.theme).map(([id]) => id), ...extra };
}

// small vary presets: tight timing (onsets stay within a few ms of the grid), a little life in velocity
const TIGHT: VaryRules = { humanize: 0.002, velocity: 0.06 };
const LOOSE: VaryRules = { humanize: 0.003, velocity: 0.14 };

// =============================================================================================== shared figures

/** The montage groove (16ths): frame drum, slap, shaker, tambourine. */
const GROOVE = 'dum@0.7 . sh@0.3 . tek@0.55 . sh@0.3 sh@0.24 dum@0.5 . sh@0.3 dum@0.42 tek@0.55 . sh@0.3 tam@0.34';
/** Driving pulse for the Hollow Stair. */
const DRIVE = 'dum@0.8 . tek@0.4 tek@0.3 dum@0.5 . tek@0.55 . dum@0.7 . tek@0.4 dum@0.4 . dum@0.45 tek@0.55 tek@0.35';
/** Boss: everything on sixteenths. */
const FURY = 'dum@0.9 tek@0.4 tek@0.5 tek@0.4 dum@0.7 tek@0.4 tek@0.6 tek@0.45 dum@0.9 tek@0.4 tek@0.5 dum@0.6 dum@0.7 tek@0.5 tek@0.6 tek@0.7';
/** Plucked chord rhythm for a groove bar: on 1, the and of 2, the and of 3, and 4. */
const strum = (c: string, v = 1): string => `${c}:2@${0.7 * v} . ${c}@${0.42 * v} . ${c}@${0.52 * v} ${c}@${0.38 * v} .`;
const strum2 = (c1: string, c2: string, v = 1): string => `${c1}:2@${0.7 * v} . ${c1}@${0.42 * v} . ${c2}@${0.6 * v} ${c2}@${0.38 * v} .`;
/** Bass for a groove bar: root, root, fifth, root. */
const walk = (r: string, f: string, v = 1): string => `${r}:3@${0.8 * v} ${r}@${0.55 * v} ${f}:2@${0.7 * v} ${r}:2@${0.62 * v}`;
const walk2 = (r1: string, r2: string, v = 1): string => `${r1}:3@${0.8 * v} ${r1}@${0.55 * v} ${r2}:3@${0.75 * v} ${r2}@${0.55 * v}`;
/** Crescendo helper: n tokens from a list, velocities from v0 to v1. */
const cresc = (notes: string[], v0: number, v1: number): string =>
  notes.map((n, i) => `${n}@${+(v0 + ((v1 - v0) * i) / Math.max(1, notes.length - 1)).toFixed(3)}`).join(' ');

/** The theme inverted around degree 3 (the stair walked downwards); its turn becomes b2 -> 1. */
const INV = invert(THEME_A, 3).split(' | ');
/** The theme's bars (THEME_A / THEME_B, for readability). */
const T1 = "3:2 5 6 1':3 6", T2 = '5:2 3:2 2:4', T3 = "3:2 5 6 2':3 1'", T4 = '6:2 #4:2 5:4';
const T5 = '6:3 5 3:2 2:2', T6 = '1:2 2 3 5:4';

// =============================================================================================== A - cold open (1-5)

const A = segment('A', 1, 5, 'D', 'major', 0.9, {
  // three single, widely spaced plucks: the first three notes of the theme (3 5 6), each just after a caption
  pluck: { inst: 'gtrSoft', octave: 4, grid: 2, reverb: 0.62, pan: -0.06, theme: true, bars: { 1: '. . . 3:5@0.62', 3: '. . 5:6@0.6', 5: '6:8@0.64' } },
  pad: { inst: 'padSlow', octave: 3, grid: 1, reverb: 0.7, bars: { 3: '1+5:8@0.55', 5: '4,+6,+1+5:4@0.7' } },
  bass: { inst: 'bassSoft', octave: 2, grid: 1, reverb: 0.25, bars: { 3: '1:8@0.4', 5: '4,:4@0.48' } },
  // bar 5: a soft rising shimmer (kalimba sixteenths climbing two octaves of the pentatonic)
  shimmer: {
    inst: 'kal', octave: 4, grid: 4, reverb: 0.65, pan: 0.18,
    bars: { 5: cresc(["5,", "6,", '1', '2', '3', '5', '6', "1'", "2'", "3'", "5'", "6'", "1''", "2''", "3''", "5''"], 0.08, 0.42) },
  },
}, { auto: [[0, -2], [bar(5), -2], [bar(6) - 2, 0]] });

// =============================================================================================== B - arrival (6-15)

const B = segment('B', 6, 10, 'D', 'major', 0.8, {
  // the theme stated plainly on a plucked string ...
  pluck: {
    inst: 'gtr', octave: 4, grid: 2, reverb: 0.42, pan: -0.12, vary: TIGHT, theme: true,
    bars: seq(6, ["3:2@0.85 5@0.74 6@0.76 1':3@0.86 6@0.7", '5:2@0.8 3:2@0.74 2:4@0.76', null, null,
      '6:3@0.76 5@0.64 3:2@0.7 2:2@0.66', '1:2@0.7 2@0.6 3@0.66 5:4@0.76']),
  },
  // ... the bamboo flute answers with the higher climb and the lantern turn; at 14 the melody opens up (long notes:
  // the game's harvest pops fill every half beat), and 15 lifts on a #4 -> 5 into the farm
  flute: {
    inst: 'flute', octave: 4, grid: 2, reverb: 0.46, pan: 0.12, vary: TIGHT, theme: true,
    bars: { 8: T3, 9: T4, 14: "5:2@0.66 1':2@0.74 3':4@0.82", 15: "4':3@0.8 3'@0.7 2':2@0.74 #4':1@0.72 5':1@0.84" },
  },
  bell: { inst: 'bell', octave: 5, grid: 1, reverb: 0.6, pan: 0.2, bars: { 6: '1:4@0.62', 14: '1:2@0.5 5,:2@0.36' } },
  pad: { inst: 'pad', octave: 3, grid: 1, reverb: 0.55, bars: chords(6, ['1+3+5:4', '5,+7,+2:4', '6,+1+3:4', '2+#4+6:2 5,+7,+2:2', '4,+6,+1:4', '1+3+5:4', '1+3+5:2 1+2+5:2', '4,+6,+1:2 5,+1+2:2', '1+3+5+2:4', '4,+6,+1:2 5,+7,+2:2']) },
  bass: { inst: 'bass', octave: 2, grid: 1, reverb: 0.12, bars: seq(6, ['1:4@0.7', '5,:2 2:2', '6,:2 3:2', '2:2 5,:2', '4,:2 1:2', '1:2 5,:2', '1:2 1:2@0.6', '4,:2 5,:2', '1:4', '4,:2 5,:2']) },
  // bar 10: a gentle walking pulse (soft hand drum + low woodblock on the beat); 12-13 a shaker; 14 beats only
  perc: {
    inst: 'hand', grid: 4, reverb: 0.16,
    bars: {
      ...each([10, 11], 'dum@0.5 . . . tok@0.4 . . . dum@0.42 . . . tok@0.4 . . .'),
      ...each([12, 13], 'dum@0.5 . sh@0.24 . tok@0.4 . sh@0.22 . dum@0.42 . sh@0.24 . tok@0.4 . sh@0.28 .'),
      14: 'dum@0.6 . . . tok@0.45 . . . dum@0.5 . . . tok@0.45 . . .',
      15: `dum@0.6 . . . tok@0.45 . . . ${cresc(Array(8).fill('tek'), 0.28, 0.72)}`,
    },
  },
  // 12-13 light and expectant (the time-lapse): kalimba eighths; 15 a run up into the farm
  kal: {
    inst: 'kal', octave: 4, grid: 2, reverb: 0.36, pan: 0.24, vary: TIGHT,
    bars: { 12: "1@0.46 5@0.38 1'@0.44 5@0.36 3'@0.44 5@0.36 1'@0.42 5@0.34", 13: "4,@0.46 1@0.38 4@0.44 6@0.38 5,@0.46 2@0.38 5@0.44 1'@0.4" },
  },
  run: { inst: 'kal', octave: 4, grid: 4, reverb: 0.4, pan: 0.2, bars: { 15: `. . . . . . . . ${cresc(['5', '6', "1'", "2'", "3'", "5'", "6'", "1''"], 0.26, 0.56)}` } },
  // accompaniment: arpeggios under the theme, off-beat chords in the time-lapse, open strums for the harvest
  gtr2: {
    inst: 'gtrLo', octave: 3, grid: 2, reverb: 0.32, pan: 0.22, vary: LOOSE,
    bars: {
      10: "4,@0.5 1@0.4 4@0.45 6@0.4 1'@0.45 6@0.38 4@0.42 1@0.36", 11: "1@0.5 5@0.4 1'@0.45 3'@0.4 5'@0.42 3'@0.38 1'@0.4 5@0.36",
      12: '. 1+3+5@0.34 . 1+3+5@0.3 . 1+3+5@0.34 . 1+3+5@0.3', 13: '. 4,+6,+1@0.34 . 4,+6,+1@0.3 . 5,+1+2@0.36 . 5,+1+2@0.32',
      14: "1+5+1'+3'+5':8@0.5", 15: "4,+1+4+6:4@0.48 5,+2+5+1':4@0.52",
    },
  },
});

// =============================================================================================== C - the farm (16-27)

// harmony: 16 I | 17 V | 18 vi | 19 II-V | 20 IV | 21 spring I(add9) / summer IVmaj7 | 22 autumn vi7 / winter V sus4 |
//          23 I | 24 IV | 25 I | 26 I . V . | 27 the storm: Bbmaj7 over a D pedal
const I = '1+3+5', V = '5,+7,+2', VI = '6,+1+3', II = '2+#4+6', IV = '4,+6,+1';
const C = segment('C', 16, 12, 'D', 'major', 0.95, {
  // the theme (a little varied) on flute, an octave up, bright
  flute: {
    inst: 'flute', octave: 5, grid: 2, reverb: 0.36, pan: 0.1, vary: TIGHT, theme: true,
    bars: { 16: T1, 17: '5:2 3:2 2:3 3', 18: T3, 19: T4, 20: T5, 21: '. . . . 3:4@0.58', 23: T1 },
  },
  // the same line doubled softly on the plucked string
  lead: {
    inst: 'gtr', octave: 4, grid: 2, reverb: 0.3, pan: -0.16, vary: TIGHT, theme: true,
    bars: { 16: T1, 17: '5:2 3:2 2:3 3', 18: T3, 19: T4, 20: T5, 23: T1 },
    gain: 0.55,
  },
  kal: {
    inst: 'kal', octave: 4, grid: 2, reverb: 0.32, pan: 0.26, vary: LOOSE,
    bars: {
      ...seq(16, [arp([1]), arp([-2]), arp([-1]), `${fig("2 #4 6 2'", '0 1 2 3')} ${fig('5, 2 5 7', '0 1 2 3')}`, arp([-3])]),
      // seasons: spring sparkle (beats 1-2) ... autumn's low wistful line (bar 22 beats 1-2)
      21: "3'@0.5 5'@0.55 6'@0.6 2''@0.5 . . . .", 22: "6,@0.42 3@0.36 5@0.4 2'@0.34 . . . .",
      23: arp([1]),
      // fishing: lighter; beat 4 of bar 24 is left empty for the bite
      24: "4,@0.4 1@0.34 4@0.4 6@0.34 1'@0.4 6@0.3 . .", 25: "1@0.4 5@0.34 1'@0.4 3'@0.34 5@0.38 3@0.3 . .",
    },
  },
  // the catch: a little flourish on beat 4 of bar 25
  run: { inst: 'kal', octave: 4, grid: 4, reverb: 0.4, pan: 0.15, bars: { 25: `. . . . . . . . . . . . ${cresc(["3'", "5'", "6'", "1''"], 0.4, 0.6)}` } },
  gtr: {
    inst: 'gtrLo', octave: 3, grid: 2, reverb: 0.26, pan: 0.2, vary: LOOSE,
    bars: {
      ...seq(16, [strum(I), strum(V), strum(VI), strum2(II, V), strum(IV)]),
      22: '6,+1+3+5:4@0.5 .:4', 23: strum(I), 24: `${IV}:4@0.42 .:4`, 25: `${I}:4@0.4 .:4`,
      26: `${I}+1':2@0.9 .:2 ${V}+5:2@0.86 .:2`,
    },
  },
  bass: {
    inst: 'bass', octave: 2, grid: 2, reverb: 0.1, vary: { velocity: 0.08 },
    bars: {
      ...seq(16, [walk('1', '5,'), walk('5,', '2'), walk('6,', '3'), walk2('2', '5,'), walk('4,', '1')]),
      21: '1:4@0.7 4,:4@0.7', 22: '6,:4@0.6 5,:4@0.5', 23: walk('1', '5,'), 24: '4,:8@0.58', 25: '1:8@0.58',
      26: '1:2@0.95 .:2 5,:2@0.9 .:2', 27: '1:8@0.8',
    },
  },
  pad: {
    inst: 'pad', octave: 3, grid: 1, reverb: 0.5,
    bars: {
      ...chords(16, ['1+3+5:4', '5,+7,+2:4', '6,+1+3:4', '2+#4+6:2 5,+7,+2:2', '4,+6,+1:4', '1+2+3+5:2 4,+6,+1+3:2@0.95', '6,+1+3+5:2@0.7 5,+1+2:2@0.45', '1+3+5:4', '4,+6,+1:4@0.6', '1+3+5:4@0.6', '1+3+5:2 5,+7,+2:2']),
      27: 'b6,+1+b3+5:4@0.85',
    },
  },
  perc: {
    inst: 'hand', grid: 4, reverb: 0.14, vary: { velocity: 0.1, humanize: 0.002 },
    bars: {
      ...each([16, 17, 18, 19, 20, 23], GROOVE),
      21: 'tam@0.42 . . . . . . . sh@0.2 sh@0.24 sh@0.28 sh@0.32 sh@0.36 . . .',
      22: 'tok@0.38 . . . . . . . rim@0.22 . . . . . . .',
      24: 'sh@0.24 . sh@0.2 . tok@0.34 . sh@0.2 . sh@0.24 . sh@0.2 . . . . .',
      25: 'sh@0.24 . sh@0.2 . tok@0.34 . sh@0.2 . sh@0.24 . sh@0.2 . tok@0.3 . . .',
      26: 'dum@0.9 . sh@0.3 . tek@0.5 . sh@0.3 . dum@0.9 . sh@0.3 . tek@0.5 tek@0.4 tek@0.46 tek@0.52',
      // the storm: low drums only, beats 2 and 4 left clear for the thunder
      27: 'dum@0.9 . . dum@0.55 . . . . dum@0.8 . dum@0.6 . . . . .',
    },
  },
  // one clear accent on every bar's downbeat (the hard cuts land there); bar 26 two (beats 1 and 3)
  accent: {
    inst: 'accent', grid: 1, reverb: 0.2,
    bars: {
      ...each([16, 17, 18, 19, 20, 23, 24], 'dum+tam@1 . . .'),
      21: 'dum+tam@0.9 . . .', 22: 'dum@0.6 . . .', 25: 'dum@0.6 . . .', 26: 'dum+tam@1 . dum+tam@1 .', 27: 'dum@1 . . .',
    },
  },
  // seasons: spring's bell, winter's hushed bell chord (bar 22 beats 3-4)
  bell: { inst: 'bell', octave: 5, grid: 1, reverb: 0.62, pan: -0.2, bars: { 21: '3:2@0.36 . .', 22: ". . 5,+1+2:2@0.5", 26: '1:2@0.6 5,:2@0.5' } },
});

// =============================================================================================== D - Kettlewick (28-37)

// harmony (G major): 28 I | 29 V | 30 vi | 31 II-V | 32 I | 33 vi9 (dusk) | 34 IVmaj7 | 35 IVmaj9 | 36 I add9 | 37 vi -> I
const D = segment('D', 28, 10, 'G', 'major', 0.86, {
  // the village tune: the theme, relaxed, plucked ...
  pluck: {
    inst: 'gtr', octave: 4, grid: 2, reverb: 0.36, pan: -0.14, vary: TIGHT, theme: true,
    bars: { ...seq(28, [T1, T2, T3, `6:2@0.7 #4:2@0.66 5:4@0.7`]), 36: "1+5:8@0.5", 37: '6,+3:4@0.4 1+5:4@0.36' },
  },
  // ... with the flute an octave above (28-30), the low flute at dusk (33-34), and the flute again in Lanternfall
  flute: {
    inst: 'flute', octave: 5, grid: 2, reverb: 0.42, pan: 0.14, vary: TIGHT, theme: true, gain: 0.8,
    bars: { ...seq(28, [T1, T2, T3]), 35: T5, 36: T6, 37: '3:2@0.62 2:2@0.56 1:4@0.5' },
  },
  lowFlute: { inst: 'lowFlute', octave: 4, grid: 2, reverb: 0.5, pan: 0.1, vary: TIGHT, theme: true, bars: { 33: T1, 34: T2 } },
  // the gift: a little answering phrase on the kalimba, thin
  kal: {
    inst: 'kal', octave: 4, grid: 2, reverb: 0.4, pan: 0.24, vary: LOOSE,
    bars: {
      28: fig("1 5 1' 3'", '0 . 2 1 3 . 2 1'), 29: fig("5, 2 5 7", '0 . 2 1 3 . 2 1'), 30: fig("6, 3 6 1'", '0 . 2 1 3 . 2 1'),
      32: "1':2@0.5 6@0.44 5@0.42 3:4@0.46",
      // Lanternfall: slow glowing arpeggios (fireflies)
      35: fig("4, 1 3 5 7", '0@0.3 1@0.26 2@0.3 3@0.26 4@0.32 3@0.26 2@0.28 1@0.24'),
      36: fig("1 5 2' 3' 5'", '0@0.34 1@0.3 2@0.34 3@0.3 4@0.36 3@0.3 2@0.32 1@0.28'),
      37: fig("6, 3 5 1'", '0@0.24 1@0.2 2@0.22 3@0.2 . . . .'),
    },
  },
  // the lanterns: high chimes enter at dusk (33), Lanternfall's bells carry the theme's second half (35-37)
  chime: {
    inst: 'chime', octave: 5, grid: 2, reverb: 0.7, pan: 0.3,
    bars: {
      33: ". 5@0.3 . 3@0.24 . 6@0.3 . 2'@0.24", 34: ". 1'@0.3 . 5@0.24 . 3'@0.3 . 6@0.26",
      35: ". 3'@0.3 . 5@0.26 . 2'@0.3 . 6@0.26", 36: ". 5'@0.32 . 3'@0.28 . 1''@0.3 . 5'@0.26", 37: ". 3'@0.2 . . . 5@0.16 . .",
    },
  },
  bells: { inst: 'bellBig', octave: 5, grid: 2, reverb: 0.7, pan: -0.1, theme: true, bars: { 35: T5, 36: T6.replace('5:4', '5:4@0.95'), 37: '3:2@0.6 2:2@0.5 1:4@0.45' } },
  pad: {
    inst: 'pad', octave: 3, grid: 1, reverb: 0.6,
    bars: chords(28, ['1+3+5:4', '5,+7,+2:4', '6,+1+3:4', '2+#4+6:2@0.6 5,+7,+2:2@0.6', '1+3+5:4@0.55', '6,+1+3+7:4', '4,+6,+1+3:4', '4,+6,+1+3+5:4@0.95', '1+3+5+2\':4@1', '6,+1+3:2@0.8 1+3+5:2@0.7']),
  },
  bass: { inst: 'bassSoft', octave: 2, grid: 1, reverb: 0.15, bars: seq(28, ['1:4@0.8', '5,:4@0.75', '6,:4@0.75', '2:2@0.6 5,:2@0.6', '1:4@0.5', '6,:4@0.7', '4,:4@0.72', '4,:4@0.78', '1:4@0.8', '6,:2@0.6 1:2@0.5']) },
  // half time: frame drum on 1, slap on 3, a light woodblock on the off-beats
  perc: {
    inst: 'hand', grid: 4, reverb: 0.16, vary: { velocity: 0.1, humanize: 0.002 },
    bars: {
      ...each([28, 29, 30], 'dum@0.6 . clk@0.22 . . . clk@0.18 . tek@0.46 . clk@0.22 . . . clk@0.18 .'),
      ...each([33, 34], 'dum@0.44 . . . . . . . tam@0.24 . . . . . . .'),
      36: 'dum@0.4 . . . . . . . . . . . . . . .',
    },
  },
  accent: { inst: 'accent', grid: 1, reverb: 0.3, bars: { 28: 'dum+tam@1 . . .', 30: 'dum@0.5 . . .' } },
  crash: { inst: 'bellBig', octave: 4, grid: 1, reverb: 0.6, bars: { 28: '1+5:4@0.7' } },
}, { auto: [[bar(28), 0], [bar(35), 0], [bar(36), 1.5], [bar(36, 3), 1.5], [bar(37), -1.5], [bar(37, 3), -10], [bar(38) - 4, -34]] });

// =============================================================================================== E - the Hollow Stair (38-46)

// D minor. harmony: 38 i (drone) | 39 i | 40 bVI-bVII | 41 VImaj7 (awe) | 42 i | 43 i-bVI | 44 bVII-V | 45 bVI | 46 bVII-V
const E = segment('E', 38, 9, 'D', 'minor', 0.95, {
  // the theme inverted, low plucks
  pluck: { inst: 'gtrLo', octave: 3, grid: 2, reverb: 0.3, pan: -0.1, vary: TIGHT, theme: true, bars: { 38: INV[0], 39: INV[1], 40: INV[2], 41: '6,+3:8@0.62', 42: INV[3] }, gain: 1.4 },
  // the stair cell (1' 6 5 3), low mallets, driving
  mallet: {
    inst: 'piano', octave: 3, grid: 2, reverb: 0.22, pan: 0.18, vary: LOOSE,
    bars: {
      ...each([39, 42, 43], "1'@0.62 6@0.42 5@0.46 3@0.42 1'@0.56 6@0.42 5@0.46 3@0.42"),
      40: "1'@0.62 6@0.42 4@0.46 3@0.42 2'@0.56 7@0.42 5@0.46 4@0.42",
      44: "2'@0.66 7@0.46 5@0.5 4@0.46 2'@0.6 #7@0.5 5@0.52 2@0.48",
    },
  },
  bass: {
    inst: 'bass', octave: 2, grid: 2, reverb: 0.08,
    bars: {
      38: '1:8@0.9', 39: '1@0.8 1@0.5 1@0.6 1@0.5 1@0.72 1@0.5 1@0.6 1@0.5', 40: '6,@0.8 6,@0.5 6,@0.6 6,@0.5 7,@0.75 7,@0.5 7,@0.6 7,@0.5',
      41: '6,:8@0.6', 42: '1@0.8 1@0.5 1@0.6 1@0.5 1@0.72 1@0.5 1@0.6 1@0.5',
      43: '1@0.9 1@0.6 1@0.7 1@0.6 6,@0.9 6,@0.6 6,@0.7 6,@0.6', 44: '7,@0.9 7,@0.6 7,@0.7 7,@0.6 5,@0.9 5,@0.6 5,@0.7 5,@0.6',
      45: '6,:4@0.9 6,:4@0.9', 46: '7,:4@0.9 5,:4@0.95',
    },
  },
  pad: {
    inst: 'pad', octave: 3, grid: 1, reverb: 0.45,
    bars: { 38: '1,+5,+1:4@0.8', ...chords(39, ['1+3+5:4@0.6', '6,+1+3:2@0.6 7,+2+4:2@0.6', '6,+1+3+5:4@0.9', '1+3+5:4@0.6', '1+3+5:2@0.8 6,+1+3:2@0.8', '7,+2+4:2@0.85 5,+#7,+2:2@0.9', '6,+1+3:4@0.8', '7,+2+4:2@0.95 5,+#7,+2:2@1']) },
  },
  perc: { inst: 'hand', grid: 4, reverb: 0.12, vary: { velocity: 0.1, humanize: 0.002 }, bars: { ...each([39, 40, 42], DRIVE), ...each([43, 44], FURY), ...each([45, 46], DRIVE) } },
  // a hit on every downbeat; boss hits on beat 3 of 43 and 44; four accents two beats apart in 45-46
  accent: {
    inst: 'accent', grid: 1, reverb: 0.25,
    bars: { 38: 'dum@1 . . .', ...each([39, 40, 42], 'dum+tam@1 . . .'), 41: 'dum+tam@0.85 . . .', ...each([43, 44, 45, 46], 'dum+tam@1 . dum+tam@1 .') },
  },
  // the boss: the theme's head in the minor, high and urgent
  flute: { inst: 'flute', octave: 5, grid: 2, reverb: 0.3, pan: 0.12, vary: TIGHT, theme: true, bars: { 43: T1, 44: '5:2 3:2 2:2 1:2', 45: '5:8@0.7', 46: '6:4@0.75 #7:4@0.85' } },
  // the vault lantern is relit (f 5796 = bar 41 beat 2): a bell tone to ring
  bell: { inst: 'bellBig', octave: 4, grid: 1, reverb: 0.75, pan: 0.1, bars: { 41: '. 5+1\':3@0.8' } },
  // the riser under 45-46: kalimba tremolo climbing and swelling, cut dead at the end of 46
  trem: {
    inst: 'kal', octave: 4, grid: 4, reverb: 0.15, pan: -0.15,
    bars: {
      45: cresc(['1', '5', '1', '5', '1', '5', '1', '5', '1', '5', '1', '5', '1', '5', '1', '5'], 0.14, 0.42),
      46: cresc(['2', '6', '2', '6', '3', '#7', '3', '#7', '4', "1'", '4', "1'", '5', "2'", '5', "2'"], 0.44, 0.74),
    },
  },
}, { cutAt: bar(47) });

// =============================================================================================== F - the Wardens (47-57)

// D major. 47 one pluck | 48 anticipation, the flame on beat 3 | 49 I | 50 V (Brumble's choir) | 51 vi-II | 52 I-IV
// (bells) | 53 vi-Vsus4 (bells) | 54 I-IV  55 II-V (the finale, crest) | 56 I-IV  57 IV-V (playful, winding down)
const F = segment('F', 47, 11, 'D', 'major', 0.95, {
  // bar 47: one soft pluck (the theme's first note, major again) in the silence
  breath: { inst: 'gtrSoft', octave: 4, grid: 2, reverb: 0.55, theme: true, bars: { 47: '. . 3:6@0.5' } },
  // the theme returns from the flame (6840 = bar 48 beat 3): a pick-up climb, then the whole first half
  flute: {
    inst: 'flute', octave: 5, grid: 2, reverb: 0.48, pan: 0.1, vary: TIGHT, theme: true,
    bars: {
      48: '. . . . 3:2@0.7 5@0.72 6@0.74', 49: "1':3@0.82 6@0.72 5:2@0.76 3:2@0.72", 50: '2:4@0.74 3:2@0.72 5@0.74 6@0.76',
      51: "2':3@0.84 1'@0.76 6:2@0.74 #4:2@0.72", 52: '5:8@0.7',
      54: "3:2@0.9 5@0.86 6@0.88 1':3@0.95 6@0.84", 55: "2':3@1 1'@0.9 6:2@0.88 #4@0.84 5@0.9",
    },
  },
  pluck: {
    inst: 'gtr', octave: 4, grid: 2, reverb: 0.4, pan: -0.14, vary: TIGHT, theme: true, gain: 0.8,
    bars: {
      48: '. . . . 3:2@0.6 5@0.6 6@0.62', 49: "1':3@0.66 6@0.6 5:2@0.62 3:2@0.6", 50: '2:4@0.6 3:2@0.6 5@0.6 6@0.62',
      51: "2':3@0.7 1'@0.64 6:2@0.62 #4:2@0.6", 54: "3:2@0.8 5@0.76 6@0.78 1':3@0.85 6@0.74", 55: "2':3@0.9 1'@0.8 6:2@0.78 #4@0.74 5@0.8",
    },
  },
  // play together / play anywhere: the head, bright and quick on the kalimba, winding down to the tonic
  play: {
    inst: 'kal', octave: 5, grid: 2, reverb: 0.34, pan: 0.2, vary: LOOSE, theme: true,
    bars: { 56: "3@0.6 5@0.55 6@0.58 1'@0.62 6@0.5 5@0.52 3@0.5 5@0.54", 57: '6@0.5 5@0.46 3@0.44 2@0.42 1:4@0.4' },
  },
  // the flame: a bell, a sparkle up, then four rising bell tones for the four Wardens (the head: 3 5 6 1')
  bell: {
    inst: 'bellBig', octave: 5, grid: 1, reverb: 0.72, pan: 0.16,
    bars: { 48: '. . 1:2@0.75', 52: '3:2@0.74 5:2@0.8', 53: "6:2@0.86 1':2@0.94", 54: "1':4@0.8", 55: "2':4@0.8", 56: '3:4@0.5' },
  },
  bellLo: { inst: 'bell', octave: 4, grid: 1, reverb: 0.6, pan: -0.16, bars: { 52: '3:2@0.6 5:2@0.64', 53: "6:2@0.68 1':2@0.72" } },
  sparkle: { inst: 'kal', octave: 4, grid: 4, reverb: 0.55, pan: 0.25, bars: { 48: `. . . . . . . . ${cresc(['1', '3', '5', "1'", "3'", "5'", "1''", "3''"], 0.24, 0.5)}` } },
  arp: {
    inst: 'kal', octave: 4, grid: 2, reverb: 0.36, pan: 0.26, vary: LOOSE, gain: 0.85,
    bars: {
      49: arp([1], '0@0.36 1@0.3 2@0.34 3@0.3 4@0.36 3@0.3 2@0.32 1@0.28'), 50: arp([-2], '0@0.36 1@0.3 2@0.34 3@0.3 4@0.36 3@0.3 2@0.32 1@0.28'),
      51: `${fig("6, 3 6 1'", '0@0.36 1@0.3 2@0.34 3@0.3')} ${fig("2 #4 6 2'", '0@0.36 1@0.3 2@0.34 3@0.3')}`,
      54: `${fig(`1 5 1' 3'`, '0 1 2 3')} ${fig("4, 1 4 6", '0 1 2 3')}`, 55: `${fig("2 #4 6 2'", '0 1 2 3')} ${fig('5, 2 5 #4', '0 1 2 3')}`,
    },
  },
  choir: {
    inst: 'choir', octave: 3, grid: 1, reverb: 0.75,
    bars: { 50: "5,+2+5+7:4@0.9", 51: "6,+3+6+1':2@0.95 2+#4+6+2':2@1", 52: "1+5+1'+3':4@0.8", 53: "6,+3+6+1':2@0.85 5,+2+5+1':2@0.9", 54: "1+5+1'+3':2@1 4,+1+4+6:2@1", 55: "2+6+2'+#4':2@1 5,+2+5+1':1@1 5,+2+5+7:1@1" },
  },
  pad: {
    inst: 'pad', octave: 3, grid: 1, reverb: 0.6,
    bars: { 47: '. . 1+5:2@0.22', 48: '1+5:2@0.35 1+3+5:2@0.85', ...chords(49, ['1+3+5:4', '5,+7,+2:4', '6,+1+3:2 2+#4+6:2', '1+3+5:2 4,+6,+1:2', '6,+1+3:2 5,+1+2:2', '1+3+5:2 4,+6,+1:2', '2+#4+6:2 5,+7,+2:2', '1+3+5:2@0.7 4,+6,+1:2@0.6', '4,+6,+1:2@0.55 5,+7,+2:2@0.5']) },
  },
  bass: {
    inst: 'bass', octave: 2, grid: 2, reverb: 0.12,
    bars: {
      48: '.:4 1:4@0.7', 49: '1:8@0.75', 50: '5,:8@0.72', 51: '6,:4@0.72 2:4@0.72', 52: '1:4@0.72 4,:4@0.72', 53: '6,:4@0.75 5,:4@0.8',
      54: walk2('1', '4,', 1.1), 55: walk2('2', '5,', 1.15), 56: '1:4@0.6 4,:4@0.55', 57: '4,:4@0.5 5,:4@0.45',
    },
  },
  gtr: {
    inst: 'gtrLo', octave: 3, grid: 2, reverb: 0.28, pan: 0.2, vary: LOOSE,
    bars: { 54: strum2('1+3+5', '4,+6,+1', 1.1), 55: strum2('2+#4+6', '5,+7,+2', 1.15), 56: '. 1+3+5@0.4 . 1+3+5@0.34 . 4,+6,+1@0.38 . 4,+6,+1@0.32', 57: '. 4,+6,+1@0.34 . 4,+6,+1@0.28 . 5,+7,+2@0.3 . .' },
  },
  perc: {
    inst: 'hand', grid: 4, reverb: 0.14, vary: { velocity: 0.1, humanize: 0.002 },
    bars: {
      ...each([49, 50, 51], 'dum@0.48 . . . . . sh@0.18 . tek@0.34 . . . . . sh@0.18 .'),
      52: 'dum@0.5 . . . . . . . dum@0.4 . . . . . . .', 53: `dum@0.5 . . . . . . . ${cresc(Array(8).fill('tek'), 0.26, 0.7)}`,
      ...each([54, 55], GROOVE),
      56: 'tok@0.4 . sh@0.24 . clk@0.32 . sh@0.24 . tok@0.36 . sh@0.24 . clk@0.32 . sh@0.24 .', 57: 'tok@0.34 . sh@0.2 . clk@0.28 . sh@0.2 . tok@0.3 . . . . . . .',
    },
  },
  accent: { inst: 'accent', grid: 1, reverb: 0.3, bars: { 48: '. . dum@0.75 .', 49: 'dum@0.6 . . .', 52: 'dum@0.6 . . .', 54: 'dum+tam@1 . . .', 55: 'dum+tam@1 . . .', 56: 'dum@0.6 . . .' } },
}, { auto: [[bar(47), 0], [bar(57), 0], [bar(57, 3), -3], [bar(58) - 2, -10]] });

// =============================================================================================== G - title (58-62.5)

const G = segment('G', 58, 5, 'D', 'major', 0.9, {
  // the logo: one warm bell and a full, resolved chord
  bell: { inst: 'bellBig', octave: 5, grid: 1, reverb: 0.75, pan: 0.1, bars: { 58: '1:8@0.8', 61: '1:8@0.32' } },
  bellLo: { inst: 'bellBig', octave: 4, grid: 1, reverb: 0.7, pan: -0.1, bars: { 58: '1+5:8@0.45' } },
  strum: { inst: 'gtrSoft', octave: 3, grid: 4, reverb: 0.5, pan: -0.08, bars: { 58: "1@0.62 5@0.58 1'@0.56 3'@0.56 5':12@0.6" } },
  // the theme's last phrase, simply, on the plucked string: ... home on the tonic at bar 61
  pluck: { inst: 'gtrSoft', octave: 4, grid: 2, reverb: 0.5, pan: -0.06, theme: true, bars: { 60: '3:2@0.62 2@0.56 1@0.56 6,:2@0.56 2:2@0.6', 61: '1:16@0.62' } },
  pad: { inst: 'padSlow', octave: 3, grid: 1, reverb: 0.65, bars: { 58: "1+3+5+2':8@0.85", 60: '6,+1+3:2@0.6 5,+7,+2:2@0.55', 61: '1+3+5:8@0.6' } },
  bass: { inst: 'bassSoft', octave: 2, grid: 1, reverb: 0.2, bars: { 58: '1:8@0.5', 60: '6,:2@0.4 5,:2@0.4', 61: '1:8@0.42' } },
}, { auto: [[bar(58), 0], [bar(61), 0], [bar(62), -4], [8960, -24], [8984, -80]] });

export const SCORE: Segment[] = [A, B, C, D, E, F, G];

/** Global music automation (dB), applied to the whole music stem after the segments. */
export const MUSIC_AUTO: [number, number][] = [[0, 0], [8984, 0]];

/**
 * Hits the music must articulate (frame, label): the onset check verifies an onset within +-1 frame of each.
 */
export const HITS: { f: number; what: string }[] = [
  { f: 54, what: 'cold open pluck 1' }, { f: 324, what: 'cold open pluck 2' }, { f: 576, what: 'cold open pluck 3' },
  { f: bar(6), what: 'dawn' },
  ...range(16, 28).map((n) => ({ f: bar(n), what: `bar ${n} downbeat` })),
  { f: bar(26, 2), what: 'bar 26 beat 3' },
  { f: bar(38), what: 'deep drum (Hollow Stair)' },
  ...range(39, 46).map((n) => ({ f: bar(n), what: `bar ${n} downbeat` })),
  { f: 5796, what: 'vault bell' }, { f: 6120, what: 'boss slam' }, { f: 6264, what: 'counter-blow' },
  { f: 6336, what: 'accent 1' }, { f: 6408, what: 'accent 2' }, { f: 6480, what: 'accent 3' }, { f: 6552, what: 'accent 4' },
  { f: 6660, what: 'bar 47 pluck' }, { f: 6840, what: 'the flame' },
  { f: 7344, what: 'warden bell 1' }, { f: 7416, what: 'warden bell 2' }, { f: 7488, what: 'warden bell 3' }, { f: 7560, what: 'warden bell 4' },
  { f: bar(54), what: 'finale' }, { f: bar(55), what: 'crest' }, { f: bar(58), what: 'logo' }, { f: bar(61), what: 'final tonic' },
];

/** Validate the score (bar lengths, tokens). Returns a list of problems (empty = fine). */
export function checkScore(): string[] {
  const errs = [...SCORE_ERRORS];
  let expect = 1;
  for (const s of SCORE) {
    if (s.bar !== expect) errs.push(`segment ${s.name} starts at bar ${s.bar}, expected ${expect}`);
    expect = s.bar + s.bars;
    if (s.def.bpm !== BPM) errs.push(`segment ${s.name}: bpm ${s.def.bpm}`);
  }
  if (expect !== 63) errs.push(`score ends before bar ${expect}, expected 63 (62 bars + ring-out)`);
  return errs;
}
