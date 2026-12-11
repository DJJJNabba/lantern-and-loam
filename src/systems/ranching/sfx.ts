/** Animal voices and ranch chores, registered into `content.sfx` at init unless content already defines the id. */
import type { SfxDef } from '@/core/schema/audio';

const W = ['world'];

export const RANCH_SFX: SfxDef[] = [
  {
    // a hen's contented "buk-buk-bukaa": three nasal blips, the last one rising
    id: 'animal.hen', gain: 0.4, throttle: 300, vary: { pitch: 1.5 }, reverb: 0.08, tags: W,
    sequence: { steps: [0, 0, 5], interval: 0.085, decay: 0.95 },
    layers: [{ kind: 'osc', wave: 'square', freq: 720, sweep: { to: 560, time: 0.05 }, env: { a: 0.004, d: 0.055 }, filter: { type: 'bandpass', freq: 1400, q: 2 }, gain: 0.35 }],
  },
  {
    // a duck's quack: a buzzy, nasal saw through a narrow band
    id: 'animal.duck', gain: 0.45, throttle: 350, vary: { pitch: 1.2 }, reverb: 0.08, tags: W,
    sequence: { steps: [0, -2], interval: 0.16, decay: 0.8 },
    layers: [{ kind: 'osc', wave: 'saw', freq: 340, sweep: { to: 260, time: 0.12 }, env: { a: 0.005, d: 0.13 }, filter: { type: 'bandpass', freq: 1100, q: 3 }, drive: 0.3, gain: 0.4 }],
  },
  {
    // a rabbit: a soft nose-snuffle and a thump of the foot
    id: 'animal.rabbit', gain: 0.4, throttle: 400, vary: { pitch: 1 }, tags: W,
    layers: [
      { kind: 'noise', color: 'pink', filter: { type: 'bandpass', freq: 3200, q: 1.5 }, env: { a: 0.01, d: 0.06 }, gain: 0.25 },
      { kind: 'osc', wave: 'sine', freq: 90, sweep: { to: 55, time: 0.08 }, at: 0.09, env: { a: 0.002, d: 0.1 }, gain: 0.5 },
    ],
  },
  {
    // a goat's bleat: a wavering "mehh"
    id: 'animal.goat', gain: 0.4, throttle: 500, vary: { pitch: 1.5 }, reverb: 0.12, tags: W,
    layers: [{ kind: 'osc', wave: 'saw', freq: 410, sweep: { to: 360, time: 0.4 }, vibrato: { rate: 14, depth: 40 }, env: { a: 0.03, d: 0.42 }, filter: { type: 'lowpass', freq: 1800 }, gain: 0.3 }],
  },
  {
    // a cow's low, warm moo
    id: 'animal.cow', gain: 0.5, throttle: 800, vary: { pitch: 1 }, reverb: 0.2, tags: W,
    layers: [
      { kind: 'osc', wave: 'saw', freq: 130, sweep: { to: 105, time: 0.7 }, env: { a: 0.08, d: 0.75 }, filter: { type: 'lowpass', freq: 600, to: 900, time: 0.3 }, gain: 0.45 },
      { kind: 'osc', wave: 'sine', freq: 65, sweep: { to: 52, time: 0.7 }, env: { a: 0.08, d: 0.7 }, gain: 0.3 },
    ],
  },
  {
    // silk moths: a papery flutter
    id: 'animal.moth', gain: 0.3, throttle: 500, tags: W,
    layers: [{ kind: 'noise', color: 'white', rate: 0.5, filter: { type: 'bandpass', freq: 5000, q: 0.8 }, env: { a: 0.02, d: 0.25 }, vary: { gain: 0.3 }, gain: 0.25 }],
  },
  {
    // koi rising: a round bloop and a small splash
    id: 'animal.koi', gain: 0.45, throttle: 400, vary: { pitch: 2 }, reverb: 0.15, tags: W,
    layers: [
      { kind: 'osc', wave: 'sine', freq: 300, sweep: { to: 720, time: 0.07 }, env: { a: 0.003, d: 0.09 }, gain: 0.45 },
      { kind: 'noise', color: 'pink', at: 0.05, filter: { type: 'highpass', freq: 2500 }, env: { a: 0.002, d: 0.08 }, gain: 0.15 },
    ],
  },
  {
    // petting: a soft brush of fur and a tiny warm chime
    id: 'ranch.pet', gain: 0.4, throttle: 150, vary: { pitch: 1 }, reverb: 0.2, tags: W,
    layers: [
      { kind: 'noise', color: 'pink', filter: { type: 'bandpass', freq: 2200, q: 0.7 }, env: { a: 0.03, d: 0.18 }, gain: 0.2 },
      { kind: 'note', inst: 'bell', note: 'A6', at: 0.06, gain: 0.12 },
    ],
  },
  {
    // milk into the pail: two squirts with a ringing tin
    id: 'ranch.milk', gain: 0.45, throttle: 200, vary: { pitch: 1 }, tags: W,
    sequence: { steps: [0, 2], interval: 0.14 },
    layers: [
      { kind: 'noise', color: 'white', filter: { type: 'bandpass', freq: 3800, to: 2200, time: 0.08, q: 2 }, env: { a: 0.004, d: 0.08 }, gain: 0.25 },
      { kind: 'osc', wave: 'triangle', freq: 'E6', env: { a: 0.002, d: 0.12 }, gain: 0.06 },
    ],
  },
  {
    // shears: two crisp snips
    id: 'ranch.shear', gain: 0.45, throttle: 200, vary: { pitch: 1 }, tags: W,
    sequence: { steps: [0, 3], interval: 0.12 },
    layers: [{ kind: 'noise', color: 'white', filter: { type: 'highpass', freq: 5000 }, env: { a: 0.001, d: 0.03 }, gain: 0.3 }, { kind: 'osc', wave: 'square', freq: 2400, env: { a: 0.001, d: 0.015 }, gain: 0.05 }],
  },
  {
    // feed poured into a trough: a dry grainy rattle
    id: 'ranch.fill', gain: 0.45, throttle: 150, vary: { pitch: 1 }, tags: W,
    layers: [{ kind: 'noise', color: 'pink', rate: 0.6, filter: { type: 'bandpass', freq: 1800, q: 0.9 }, env: { a: 0.02, d: 0.3 }, gain: 0.35 }],
  },
];
