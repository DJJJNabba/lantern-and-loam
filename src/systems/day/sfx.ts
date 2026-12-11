/**
 * Sounds owned by the day system, registered into `game.content.sfx` at init when the id is not already defined
 * (content agents may override any of them by shipping the same id). All local UI sounds.
 */
import type { SfxDef } from '@/core/schema/audio';

const note = (inst: 'mallet' | 'bell' | 'wood' | 'pluck' | 'pad', n: string, at: number, gain: number) => ({ kind: 'note' as const, inst, note: n, at, gain });

export const DAY_SFX: SfxDef[] = [
  {
    // one coin landing on the tally: bright brass tick (pitch rises via opts.pitch)
    id: 'day.tick', gain: 0.42, priority: 2, throttle: 28, maxVoices: 6, vary: { pitch: 0.25 }, reverb: 0.12, tags: ['ui'],
    layers: [
      { kind: 'osc', wave: 'triangle', freq: 'A6', fm: { ratio: 3.01, index: 0.9, decay: 0.03 }, env: { a: 0.001, d: 0.07 }, gain: 0.35 },
      { kind: 'noise', color: 'white', gain: 0.06, filter: { type: 'highpass', freq: 6000 }, env: { a: 0.001, d: 0.012 } },
    ],
  },
  {
    // the total lands: a rising brass-and-bell flourish with a little echo
    id: 'day.flourish', gain: 0.55, priority: 3, reverb: 0.35, echo: { time: 0.16, feedback: 0.2, mix: 0.2 }, duck: { amount: 0.4 }, tags: ['ui'],
    layers: [
      note('bell', 'G5', 0, 0.32), note('bell', 'B5', 0.07, 0.3), note('bell', 'D6', 0.14, 0.3), note('bell', 'G6', 0.21, 0.34),
      note('mallet', 'G4', 0.21, 0.28), note('mallet', 'D5', 0.21, 0.22),
      { kind: 'osc', wave: 'triangle', freq: 'G6', fm: { ratio: 2, index: 0.5, decay: 0.2 }, at: 0.21, env: { a: 0.004, d: 0.6 }, gain: 0.12 },
    ],
  },
  {
    // crate lid pops + item drops in
    id: 'day.crate', gain: 0.6, priority: 2, throttle: 60, vary: { pitch: 0.6 }, reverb: 0.1, tags: ['world'],
    layers: [
      note('wood', 'D4', 0, 0.55),
      { kind: 'noise', color: 'pink', gain: 0.3, filter: { type: 'bandpass', freq: 900, q: 1.4 }, env: { a: 0.002, d: 0.05 } },
      note('wood', 'A4', 0.09, 0.35),
    ],
  },
  {
    // collapse: a soft body thud
    id: 'day.thud', gain: 0.75, priority: 3, reverb: 0.15, tags: ['world'],
    layers: [
      { kind: 'osc', wave: 'sine', freq: 110, sweep: { to: 45, time: 0.18 }, env: { a: 0.002, d: 0.28 }, gain: 0.7 },
      { kind: 'noise', color: 'brown', gain: 0.4, filter: { type: 'lowpass', freq: 400 }, env: { a: 0.002, d: 0.12 } },
    ],
  },
  {
    // morning: three soft mallet notes and a high bell, like a wind chime at dawn
    id: 'day.morning', gain: 0.45, priority: 2, reverb: 0.4, echo: { time: 0.22, feedback: 0.25, mix: 0.2 }, tags: ['ui'],
    layers: [note('mallet', 'D5', 0, 0.35), note('mallet', 'A5', 0.12, 0.3), note('mallet', 'F#5', 0.24, 0.3), note('bell', 'D7', 0.36, 0.1)],
  },
  {
    // late-night yawn cue: low descending flute-ish pad
    id: 'day.late', gain: 0.4, priority: 2, reverb: 0.35, tags: ['ui'],
    layers: [note('pad', 'A3', 0, 0.3), note('pad', 'E3', 0.25, 0.28)],
  },
];
