import type { Freq, InstrumentPatch, SfxDef, SfxLayer } from '@/core/schema/audio';
import { arp, burst, note, noise, plip, swish, thump, tone } from './_helpers';
import { mixSfx } from './_mix';

/**
 * The Nine Lanterns and the valley's quieter magic. Local theatre sounds (cutscenes play them local).
 *   rite.*   ids the rites system plays (offering screen + awakening scene)
 *   warden.<lantern>  each Warden's presence: a soft choir-like "aah" chord + a signature timbre
 *            loam leaf stream grove hearth stone herd craft moon
 *   rite.relight  the whole relight sequence in one sound (flame catch -> glow swell -> choir)
 */
const R: Pick<SfxDef, 'priority' | 'tags'> = { priority: 3, tags: ['story'] };

/** A soft vowel "aah": two formant bands over a detuned saw, slow in and out. */
const choir = (n: Freq, at: number, len: number, g: number): SfxLayer[] => [
  { kind: 'osc', wave: 'saw', freq: n, unison: 3, spread: 12, at, filter: { type: 'bandpass', freq: 750, q: 1.6 }, env: { a: 0.6, d: 0.2, s: 0.8, h: len, r: 1.2 }, gain: g, vibrato: { rate: 4.5, depth: 8 } },
  { kind: 'osc', wave: 'saw', freq: n, unison: 2, spread: 10, at, filter: { type: 'bandpass', freq: 1150, q: 2.2 }, env: { a: 0.7, d: 0.2, s: 0.7, h: len, r: 1.2 }, gain: g * 0.45 },
];
const pad = (n: Freq, at: number, dur: number, g: number, p: Partial<InstrumentPatch> = {}): SfxLayer => note({ type: 'pad', attack: 0.6, release: 1.6, ...p }, n, at, g, { dur });

/** A Warden's presence: choir chord + signature layers. ~3.5 s, ducks the music. */
const warden = (id: string, chord: Freq[], sig: SfxLayer[]): SfxDef => ({
  id: `warden.${id}`, gain: 0.5, ...R, maxVoices: 1, reverb: 0.55, duck: { amount: 0.8, hold: 1.5 },
  layers: [...chord.flatMap((n, i) => choir(n, i * 0.08, 1.2, 0.07)), pad(chord[0], 0, 1.6, 0.16), ...sig],
});

export default mixSfx([
  // ------------------------------------------------------------------ offering screen
  {
    id: 'rite.open', gain: 0.5, ...R, priority: 2, reverb: 0.4,
    layers: [noise('pink', { type: 'bandpass', freq: 400, to: 1400, time: 0.5, q: 0.8 }, { a: 0.2, d: 0.4 }, 0.25), note({ type: 'bell', decay: 2 }, 'D5', 0.15, 0.25), note({ type: 'bell', decay: 2 }, 'A5', 0.3, 0.18)],
  },
  {
    // an offering placed on the stone (the screen raises pitch up a ladder per fill)
    id: 'rite.offer', gain: 0.5, ...R, priority: 2, throttle: 60, reverb: 0.3,
    layers: [thump(220, 130, 0.06, 0.3), note('mallet', 'D5', 0, 0.4), note({ type: 'bell', decay: 1.2 }, 'A5', 0.02, 0.14), swish(1500, 3200, 0.25, 0.05, 0.02, 1, { a: 0.05, d: 0.2 })],
  },
  {
    // an offering set completed
    id: 'rite.set', gain: 0.55, ...R, reverb: 0.4, duck: { amount: 0.7, hold: 0.8 },
    layers: [...arp('mallet', ['D5', 'F#5', 'A5', 'D6'], 0.08, 0, { gain: 0.36 }), ...choir('D4', 0.2, 0.5, 0.06), ...choir('A4', 0.25, 0.5, 0.05), note({ type: 'bell', decay: 2.4 }, 'F#6', 0.32, 0.14)],
  },
  // ------------------------------------------------------------------ awakening scene
  {
    // the flame catches inside the lantern
    id: 'rite.kindle', gain: 0.55, ...R, reverb: 0.4,
    layers: [
      burst('pink', 2800, 1.6, 0.012, 0.15, 0, 0.0015, { drive: 0.4 }), burst('pink', 2400, 1.6, 0.012, 0.12, 0.09, 0.0015, { drive: 0.4 }),
      noise('brown', { type: 'lowpass', freq: 300, to: 1200, time: 0.6 }, { a: 0.1, d: 0.8 }, 0.5, { at: 0.12 }),
      tone('sine', 'D3', { a: 0.3, d: 1.2 }, 0.3, { at: 0.2 }), note({ type: 'bell', decay: 2 }, 'A5', 0.3, 0.2),
    ],
  },
  {
    // light blooms outward from the lantern: the glow swell
    id: 'rite.bloom', gain: 0.5, ...R, reverb: 0.55,
    layers: [swish(300, 3000, 1.4, 0.25, 0, 0.8, { a: 1, d: 0.6 }), pad('D4', 0, 1.2, 0.2), pad('A4', 0.15, 1.1, 0.16), pad('F#5', 0.3, 1, 0.12), note({ type: 'bell', decay: 3 }, 'D6', 1, 0.16)],
  },
  {
    // the boon is granted: the valley changes
    id: 'rite.boon', gain: 0.55, ...R, maxVoices: 1, reverb: 0.5, duck: { amount: 0.9, hold: 1.5 },
    layers: [
      ...arp('pluck', ['A4', 'D5', 'E5', 'F#5', 'A5', 'D6'], 0.1, 0, { gain: 0.34 }),
      ...choir('D4', 0.3, 1, 0.07), ...choir('F#4', 0.35, 1, 0.06), ...choir('A4', 0.4, 1, 0.06),
      note({ type: 'flute', breath: 0.3 }, 'A5', 0.7, 0.24, { dur: 1 }), note({ type: 'bell', decay: 3 }, 'D7', 0.6, 0.1),
    ],
  },
  {
    // a fox spirit's cry, far and soft (used by the Grove awakening)
    id: 'rite.fox', gain: 0.45, ...R, priority: 2, reverb: 0.6, echo: { time: 0.28, feedback: 0.3, mix: 0.3 },
    layers: [tone('triangle', 900, { a: 0.03, d: 0.1, s: 0.6, h: 0.15, r: 0.2 }, 0.3, { sweep: { to: 1300, time: 0.12 }, vibrato: { rate: 6, depth: 20 }, filter: { type: 'lowpass', freq: 2200 } }), note({ type: 'bell', decay: 2 }, 'E6', 0.1, 0.1)],
  },
  {
    // a distant temple bell in the awakening scene
    id: 'rite.bell', gain: 0.5, ...R, priority: 2, reverb: 0.6,
    layers: [note({ type: 'bell', decay: 4, bright: 0.3 }, 'D4', 0, 0.45), note({ type: 'bell', decay: 3, bright: 0.2 }, 'A4', 0.02, 0.15), tone('sine', 'D3', { a: 0.05, d: 3 }, 0.15)],
  },
  {
    // the ground knocks from below (the Stone Warden digging up)
    id: 'rite.thump', gain: 0.7, ...R, priority: 2, reverb: 0.4, vary: { pitch: 1 },
    layers: [thump(80, 38, 0.5, 0.7), noise('brown', { type: 'lowpass', freq: 300 }, { a: 0.01, d: 0.5 }, 0.5), burst('brown', 900, 1, 0.2, 0.2, 0.05, 0.02, { rate: 0.4 })],
  },
  {
    // the whole relight in one: flame catch -> glow swell -> the Warden's choir chord
    id: 'rite.relight', gain: 0.5, ...R, maxVoices: 1, reverb: 0.55, duck: { amount: 0.9, hold: 2 },
    layers: [
      burst('pink', 2800, 1.6, 0.012, 0.15, 0, 0.0015, { drive: 0.4 }), burst('pink', 2400, 1.6, 0.012, 0.12, 0.08, 0.0015, { drive: 0.4 }),
      noise('brown', { type: 'lowpass', freq: 300, to: 1100, time: 0.6 }, { a: 0.1, d: 0.8 }, 0.45, { at: 0.1 }),
      swish(300, 2600, 1.4, 0.2, 0.6, 0.8, { a: 1, d: 0.6 }),
      pad('D3', 0.6, 2, 0.2), pad('A3', 0.8, 1.8, 0.16),
      ...choir('D4', 1.4, 1.4, 0.07), ...choir('F#4', 1.5, 1.3, 0.06), ...choir('A4', 1.6, 1.2, 0.06),
      note({ type: 'bell', decay: 3.5 }, 'D6', 1.5, 0.16), note({ type: 'bell', decay: 3.5 }, 'A6', 1.9, 0.1),
    ],
  },
  // ------------------------------------------------------------------ the nine Wardens
  warden('loam', ['D3', 'A3', 'F#4'], [
    // Brumble the Loam Toad: low wooden croak-knocks
    note({ type: 'wood', decay: 0.3 }, 'D3', 0.6, 0.35), note({ type: 'wood', decay: 0.3 }, 'A2', 0.9, 0.3),
    tone('saw', 90, { a: 0.1, d: 0.2, s: 0.5, h: 0.3, r: 0.3 }, 0.12, { at: 1.3, vibrato: { rate: 18, depth: 60 }, filter: { type: 'bandpass', freq: 400, q: 3 } }),
  ]),
  warden('leaf', ['G3', 'D4', 'B4'], [
    // Pekoe the Tea Macaque: a breathy bamboo flute phrase
    note({ type: 'flute', breath: 0.5 }, 'B5', 0.6, 0.22, { dur: 0.35 }), note({ type: 'flute', breath: 0.5 }, 'D6', 1, 0.22, { dur: 0.35 }),
    note({ type: 'flute', breath: 0.5 }, 'A5', 1.4, 0.2, { dur: 0.8 }),
  ]),
  warden('stream', ['A3', 'E4', 'C#5'], [
    // Sill the Grey Heron: flowing water and a long bell
    plip(700, 0.5, 0.12), plip(900, 0.75, 0.1), plip(650, 1, 0.1), plip(1000, 1.3, 0.08),
    note({ type: 'bell', decay: 3 }, 'E6', 0.7, 0.14), swish(500, 1200, 1.5, 0.12, 0.3, 0.8, { a: 0.8, d: 0.8 }),
  ]),
  warden('grove', ['E3', 'B3', 'G4'], [
    // Russet the Cedar Fox: koto-like plucks
    ...arp({ type: 'pluck', bright: 0.4 }, ['E5', 'G5', 'B5', 'D6', 'E6'], 0.14, 0.5, { gain: 0.24 }),
  ]),
  warden('hearth', ['D3', 'F#3', 'A3'], [
    // Oben the Honey Bear: a warm low hum and crackle
    tone('sine', 'D2', { a: 0.6, d: 0.2, s: 0.8, h: 1, r: 1 }, 0.22),
    burst('pink', 2600, 1.6, 0.012, 0.1, 0.6, 0.0015, { drive: 0.4 }), burst('pink', 2900, 1.6, 0.012, 0.08, 0.9, 0.0015, { drive: 0.4 }),
    burst('pink', 2300, 1.6, 0.012, 0.08, 1.3, 0.0015, { drive: 0.4 }),
  ]),
  warden('stone', ['D3', 'A3', 'D4'], [
    // Dolm the Delving Badger: deep struck stone bells
    note({ type: 'bell', decay: 4, bright: 0.15 }, 'D3', 0.5, 0.3), note({ type: 'bell', decay: 3.5, bright: 0.15 }, 'A3', 0.95, 0.22),
    thump(70, 40, 0.4, 0.3, 0.5),
  ]),
  warden('herd', ['D4', 'A4', 'E5'], [
    // Tuft the Cliff Serow: far pasture bells on the wind
    note({ type: 'bell', decay: 1.2, bright: 0.6 }, 'A5', 0.6, 0.14), note({ type: 'bell', decay: 1.2, bright: 0.6 }, 'F#5', 0.85, 0.12),
    note({ type: 'bell', decay: 1.2, bright: 0.6 }, 'A5', 1.15, 0.1), swish(400, 900, 1.6, 0.15, 0.2, 0.7, { a: 0.8, d: 0.8 }),
  ]),
  warden('craft', ['B3', 'F#4', 'D5'], [
    // Vesper the Lantern Moth: shimmering bells over a velvet flutter
    ...arp({ type: 'bell', decay: 2 }, ['F#6', 'B6', 'D7', 'F#7'], 0.11, 0.6, { gain: 0.08 }),
    burst('pink', 800, 1.2, 0.03, 0.15, 0.5, 0.01), burst('pink', 850, 1.2, 0.03, 0.13, 0.58, 0.01), burst('pink', 820, 1.2, 0.03, 0.12, 0.66, 0.01),
  ]),
  warden('moon', ['D4', 'A4', 'E5', 'F#5'], [
    // Hush the Snow Owl: high air, a long silver bell, the owl's soft call
    swish(2000, 3500, 2, 0.06, 0.3, 0.6, { a: 1.2, d: 1 }),
    note({ type: 'bell', decay: 5, bright: 0.2 }, 'A6', 0.6, 0.12),
    tone('sine', 400, { a: 0.06, d: 0.1, s: 0.6, h: 0.15, r: 0.25 }, 0.18, { at: 1.4, sweep: { ratio: 0.93, time: 0.3 }, filter: { type: 'lowpass', freq: 900 } }),
  ]),
  // ------------------------------------------------------------------ valley magic
  {
    // a drifting spirit mote / wisp of light
    id: 'spirit.mote', gain: 0.4, priority: 1, throttle: 300, vary: { pitch: 3, gain: 0.2 }, reverb: 0.5, echo: { time: 0.17, feedback: 0.25, mix: 0.25 }, tags: ['story'],
    layers: [note({ type: 'bell', decay: 1.2, bright: 0.2 }, 'A6', 0, 0.14), tone('sine', 1760, { a: 0.05, d: 0.3 }, 0.04, { sweep: { ratio: 1.12, time: 0.3 } })],
  },
  {
    // the mist veil parting (spirit paths, the Glade)
    id: 'mist.part', gain: 0.5, ...R, priority: 2, reverb: 0.55, duck: { amount: 0.4, hold: 0.8 },
    layers: [swish(600, 2400, 1.6, 0.3, 0, 0.7, { a: 0.8, d: 0.9 }), pad('D4', 0.2, 1.2, 0.15), pad('E5', 0.4, 1, 0.1), note({ type: 'bell', decay: 2.5 }, 'B6', 1, 0.1)],
  },
  {
    // Ottilie's letter unfolding: old paper, careful hands
    id: 'letter.unfold', gain: 0.55, priority: 2, vary: { pitch: 0.5 }, reverb: 0.12, tags: ['story', 'ui'],
    layers: [
      noise('pink', { type: 'bandpass', freq: 1600, to: 2800, time: 0.18, q: 0.9 }, { a: 0.05, d: 0.16 }, 0.3, { rate: 0.5 }),
      noise('pink', { type: 'bandpass', freq: 2200, to: 1400, time: 0.2, q: 0.9 }, { a: 0.05, d: 0.18 }, 0.26, { at: 0.24, rate: 0.5 }),
      burst('pink', 1000, 1, 0.05, 0.2, 0.48, 0.004), note({ type: 'bell', decay: 1.6 }, 'D6', 0.5, 0.06),
    ],
  },
  {
    // festival applause: scattered soft hand claps (one burst; fire 2-3 for a bigger crowd)
    id: 'festival.clap', gain: 0.5, priority: 1, throttle: 150, vary: { gain: 0.1 }, reverb: 0.25, tags: ['world', 'festival'],
    layers: Array.from({ length: 14 }, (_, i): SfxLayer => ({
      kind: 'noise', color: 'pink', at: 0.03 + i * 0.07, chance: 0.85, vary: { at: 0.05, pitch: 3, gain: 0.3 },
      filter: { type: 'bandpass', freq: 1100 + (i % 4) * 260, q: 1.4 }, env: { a: 0.0015, d: 0.035 }, gain: 0.32,
    })),
  },
  {
    // a cheer from the festival crowd: a rising swell of voices
    id: 'festival.cheer', gain: 0.5, priority: 2, throttle: 800, reverb: 0.3, tags: ['world', 'festival'],
    layers: [
      noise('pink', { type: 'bandpass', freq: 700, to: 1100, time: 0.5, q: 1.2 }, { a: 0.2, d: 0.2, s: 0.7, h: 0.4, r: 0.6 }, 0.35),
      noise('pink', { type: 'bandpass', freq: 1400, to: 1900, time: 0.5, q: 1.5 }, { a: 0.25, d: 0.2, s: 0.6, h: 0.35, r: 0.6 }, 0.2),
      ...[0.1, 0.25, 0.4].map((at, i): SfxLayer => tone('saw', 300 + i * 70, { a: 0.05, d: 0.1, s: 0.5, h: 0.2, r: 0.2 }, 0.05, { at, sweep: { ratio: 1.3, time: 0.25 }, filter: { type: 'bandpass', freq: 900, q: 3 } })),
    ],
  },
  {
    // releasing a paper lantern to float away (the festival's lantern float)
    id: 'lantern.float', gain: 0.45, priority: 2, throttle: 200, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.5, tags: ['world', 'festival'],
    layers: [swish(500, 1600, 0.8, 0.25, 0, 0.8, { a: 0.3, d: 0.6 }), note({ type: 'bell', decay: 2 }, 'F#6', 0.4, 0.12), note({ type: 'bell', decay: 2 }, 'B6', 0.6, 0.08)],
  },
] satisfies SfxDef[]);
