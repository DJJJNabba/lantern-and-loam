import type { AmbienceDef } from '@/core/schema/audio';
import { mixAmb } from '../sfx/_mix';

/**
 * Ambience layers. Mix any combination: game.audio.ambience({ wind: 0.5, birds: 1, stream: 0.7 }).
 * Beds are continuous filtered noise; events are scattered one-shots (Poisson). All synthesised.
 */
const defs = mixAmb([
  {
    id: 'wind', gain: 0.7, tags: ['weather'],
    beds: [
      { color: 'pink', gain: 0.55, filter: { type: 'bandpass', freq: 480, q: 0.7 },
        lfo: [{ target: 'freq', rate: 0.07, depth: 230 }, { target: 'gain', rate: 0.11, depth: 0.7 }, { target: 'gain', rate: 0.043, depth: 0.5 }] },
      { color: 'white', gain: 0.07, filter: { type: 'bandpass', freq: 2600, q: 2.5 }, width: 0.9,
        lfo: [{ target: 'gain', rate: 0.09, depth: 0.9 }, { target: 'freq', rate: 0.05, depth: 700 }] },
    ],
  },
  {
    id: 'rain.light', gain: 0.6, tags: ['weather'],
    beds: [
      { color: 'pink', gain: 0.4, filter: { type: 'highpass', freq: 900 }, filter2: { type: 'lowpass', freq: 4800 }, width: 0.8,
        lfo: [{ target: 'gain', rate: 0.17, depth: 0.15 }] },
    ],
    events: [
      { rate: 16, gain: [0.15, 0.5], pitch: [-7, 7], pan: [-0.9, 0.9],
        sfx: { reverb: 0.05, layers: [{ kind: 'noise', color: 'pink', filter: { type: 'bandpass', freq: 3000, q: 2.5 }, env: { a: 0.0015, d: 0.012 }, gain: 0.5 }] } },
      { rate: 1.5, gain: [0.1, 0.3], pitch: [-4, 6], pan: [-0.8, 0.8],
        sfx: { reverb: 0.1, layers: [{ kind: 'osc', wave: 'sine', freq: 1500, sweep: { ratio: 1.5, time: 0.02 }, env: { a: 0.001, d: 0.03 }, gain: 0.3 }] } },
    ],
  },
  {
    id: 'rain.heavy', gain: 0.45, tags: ['weather'],
    beds: [
      { color: 'white', gain: 0.32, filter: { type: 'lowpass', freq: 5200 }, filter2: { type: 'highpass', freq: 500 }, width: 0.9,
        lfo: [{ target: 'gain', rate: 0.12, depth: 0.25 }] },
      { color: 'brown', gain: 0.45, filter: { type: 'lowpass', freq: 420 }, lfo: [{ target: 'gain', rate: 0.07, depth: 0.3 }] },
    ],
    events: [
      { rate: 30, gain: [0.2, 0.55], pitch: [-8, 6], pan: [-1, 1],
        sfx: { reverb: 0.05, layers: [{ kind: 'noise', color: 'white', filter: { type: 'bandpass', freq: 3200, q: 2 }, env: { a: 0.001, d: 0.014 }, gain: 0.4 }] } },
    ],
  },
  {
    id: 'stream', gain: 0.9, tags: ['water'],
    beds: [
      { color: 'pink', gain: 0.32, filter: { type: 'bandpass', freq: 1300, q: 0.6 }, lfo: [{ target: 'freq', rate: 0.31, depth: 280 }, { target: 'gain', rate: 0.23, depth: 0.25 }] },
      { color: 'white', gain: 0.07, filter: { type: 'bandpass', freq: 3600, q: 1 }, lfo: [{ target: 'gain', rate: 1.3, depth: 0.6 }] },
    ],
    events: [
      { rate: 5, gain: [0.08, 0.28], pitch: [-6, 8], pan: [-0.7, 0.7],
        sfx: { reverb: 0.1, layers: [{ kind: 'osc', wave: 'sine', freq: 600, sweep: { ratio: 2.1, time: 0.035 }, env: { a: 0.003, d: 0.045 }, gain: 0.35 }] } },
    ],
  },
  {
    id: 'waterfall', gain: 0.45, tags: ['water'],
    beds: [
      { color: 'brown', gain: 0.6, filter: { type: 'lowpass', freq: 700 }, lfo: [{ target: 'gain', rate: 0.13, depth: 0.15 }] },
      { color: 'pink', gain: 0.3, filter: { type: 'bandpass', freq: 1700, q: 0.5 }, width: 0.9, lfo: [{ target: 'freq', rate: 0.09, depth: 300 }] },
      { color: 'white', gain: 0.04, filter: { type: 'highpass', freq: 5200 } },
    ],
  },
  {
    id: 'crickets', gain: 0.85, tags: ['night', 'insect'],
    beds: [{ color: 'pink', gain: 0.05, filter: { type: 'lowpass', freq: 700 } }],
    events: [
      { rate: 1.4, gain: [0.25, 0.6], pitch: [-1, 1], pan: [-0.9, 0.9], phrase: { count: [3, 7], gap: [0.034, 0.042] },
        sfx: { reverb: 0.15, layers: [{ kind: 'osc', wave: 'sine', freq: 4300, env: { a: 0.003, d: 0.018 }, gain: 0.4 }] } },
      { rate: 0.6, gain: [0.2, 0.45], pitch: [-1, 1], pan: [-0.6, 0.6], phrase: { count: [2, 4], gap: [0.05, 0.06] },
        sfx: { reverb: 0.2, layers: [{ kind: 'osc', wave: 'sine', freq: 3500, fm: { ratio: 0.03, index: 4 }, env: { a: 0.004, d: 0.03 }, gain: 0.35 }] } },
    ],
  },
  {
    id: 'birds', gain: 0.9, tags: ['day', 'animal'],
    beds: [{ color: 'pink', gain: 0.05, filter: { type: 'highpass', freq: 2200 }, lfo: [{ target: 'gain', rate: 0.15, depth: 0.7 }] }],
    events: [
      // quick chirp runs
      { rate: 0.35, gain: [0.3, 0.7], pitch: [-6, 6], pan: [-0.9, 0.9], phrase: { count: [2, 6], gap: [0.07, 0.15], step: [-3, 4] },
        sfx: { reverb: 0.25, layers: [{ kind: 'osc', wave: 'sine', freq: 2800, sweep: { ratio: 1.4, time: 0.045 }, env: { a: 0.006, d: 0.06 }, gain: 0.6 }] } },
      // two-note whistle from further away
      { rate: 0.13, gain: [0.25, 0.5], pitch: [-4, 3], pan: [-0.7, 0.7], phrase: { count: [1, 3], gap: [0.28, 0.38], step: [-5, -2] },
        sfx: { reverb: 0.4, layers: [{ kind: 'osc', wave: 'sine', freq: 1900, sweep: { ratio: 1.3, time: 0.12 }, env: { a: 0.025, d: 0.1, s: 0.6, h: 0.05, r: 0.08 }, gain: 0.5 }] } },
      // soft trill
      { rate: 0.07, gain: [0.2, 0.4], pitch: [-2, 4], pan: [-0.8, 0.8],
        sfx: { reverb: 0.3, layers: [{ kind: 'osc', wave: 'sine', freq: 3300, vibrato: { rate: 28, depth: 120 }, env: { a: 0.02, d: 0.1, s: 0.7, h: 0.35, r: 0.1 }, gain: 0.3 }] } },
    ],
  },
  {
    id: 'frogs', gain: 0.9, tags: ['night', 'animal', 'water'],
    events: [
      { rate: 0.55, gain: [0.3, 0.7], pitch: [-4, 4], pan: [-0.9, 0.9], phrase: { count: [1, 3], gap: [0.14, 0.22] },
        sfx: { gain: 1, reverb: 0.2, layers: [{ kind: 'osc', wave: 'saw', freq: 150, vibrato: { rate: 26, depth: 90 }, filter: { type: 'bandpass', freq: 620, q: 4 }, env: { a: 0.012, d: 0.05, s: 0.5, h: 0.04, r: 0.04 }, gain: 1 }] } },
      { rate: 0.2, gain: [0.2, 0.5], pitch: [-2, 2], pan: [-0.6, 0.6],
        sfx: { gain: 1, reverb: 0.3, layers: [{ kind: 'osc', wave: 'triangle', freq: 330, sweep: { ratio: 1.25, time: 0.08 }, filter: { type: 'lowpass', freq: 1200 }, env: { a: 0.02, d: 0.12 }, gain: 0.8 }] } },
    ],
  },
  {
    id: 'fire', gain: 0.6, tags: ['indoor'],
    beds: [
      { color: 'brown', gain: 0.4, filter: { type: 'lowpass', freq: 480 }, width: 0.3, lfo: [{ target: 'gain', rate: 0.7, depth: 0.4 }, { target: 'gain', rate: 0.23, depth: 0.3 }] },
      { color: 'pink', gain: 0.07, filter: { type: 'bandpass', freq: 900, q: 0.8 } },
    ],
    events: [
      { rate: 3, gain: [0.2, 0.7], pitch: [-8, 8], pan: [-0.4, 0.4], phrase: { count: [1, 5], gap: [0.01, 0.06] },
        sfx: { reverb: 0.05, layers: [{ kind: 'noise', color: 'white', drive: 0.5, filter: { type: 'bandpass', freq: 3000, q: 1.5 }, env: { a: 0.001, d: 0.008 }, gain: 0.5 }] } },
      { rate: 0.4, gain: [0.2, 0.5], pitch: [-4, 4], pan: [-0.3, 0.3],
        sfx: { reverb: 0.08, layers: [{ kind: 'osc', wave: 'sine', freq: 900, sweep: { ratio: 0.35, time: 0.02 }, env: { a: 0.001, d: 0.025 }, gain: 0.3 }] } },
    ],
  },
  {
    id: 'cave.drips', gain: 0.65, reverb: 0.6, tags: ['cave'],
    beds: [{ color: 'brown', gain: 0.14, filter: { type: 'lowpass', freq: 220 }, lfo: [{ target: 'gain', rate: 0.05, depth: 0.5 }] }],
    events: [
      { rate: 0.6, gain: [0.2, 0.6], pitch: [-5, 7], pan: [-0.8, 0.8],
        sfx: { layers: [{ kind: 'osc', wave: 'sine', freq: 1350, sweep: { ratio: 1.8, time: 0.03 }, env: { a: 0.001, d: 0.05 }, gain: 0.5 }] } },
    ],
  },
  {
    id: 'bamboo', gain: 0.9, tags: ['forest'],
    beds: [{ color: 'pink', gain: 0.25, filter: { type: 'bandpass', freq: 2500, q: 0.8 }, width: 0.9, lfo: [{ target: 'gain', rate: 0.12, depth: 0.8 }, { target: 'freq', rate: 0.05, depth: 600 }] }],
    events: [
      { rate: 0.12, gain: [0.3, 0.6], pitch: [-5, 5], pan: [-0.8, 0.8],
        sfx: { reverb: 0.2, layers: [{ kind: 'osc', wave: 'saw', freq: 95, sweep: { ratio: 1.12, time: 0.5 }, vibrato: { rate: 14, depth: 25 }, filter: { type: 'bandpass', freq: 700, q: 8 }, env: { a: 0.15, d: 0.2, s: 0.5, h: 0.25, r: 0.3 }, gain: 0.2 }] } },
      { rate: 0.22, gain: [0.2, 0.5], pick: [0, 3, 5, 7, 10], pan: [-0.9, 0.9], phrase: { count: [1, 3], gap: [0.15, 0.4], step: [-2, 2] },
        sfx: { reverb: 0.3, layers: [{ kind: 'note', inst: { type: 'wood', decay: 0.2 }, note: 'A3', gain: 0.45 }] } },
    ],
  },
  {
    id: 'chimes', gain: 0.8, reverb: 0.4, tags: ['village'],
    beds: [{ color: 'pink', gain: 0.08, filter: { type: 'bandpass', freq: 600, q: 0.7 }, lfo: [{ target: 'gain', rate: 0.1, depth: 0.8 }] }],
    events: [
      { rate: 0.6, gain: [0.3, 0.7], pick: [0, 2, 4, 7, 9, 12, 14], pan: [-0.5, 0.5], phrase: { count: [1, 4], gap: [0.1, 0.35] },
        sfx: { gain: 1, layers: [{ kind: 'note', inst: { type: 'bell', decay: 3 }, note: 'D6', gain: 0.5 }] } },
    ],
  },
  {
    id: 'night.hush', gain: 0.6, tags: ['night'],
    beds: [
      { color: 'pink', gain: 0.22, filter: { type: 'lowpass', freq: 350 }, lfo: [{ target: 'gain', rate: 0.06, depth: 0.5 }] },
      { color: 'white', gain: 0.012, filter: { type: 'bandpass', freq: 6200, q: 5 }, lfo: [{ target: 'gain', rate: 0.4, depth: 0.6 }] },
    ],
    events: [
      // a far-off owl-like hoot (two or three soft tones)
      { rate: 0.04, gain: [0.2, 0.4], pitch: [-2, 1], pan: [-0.8, 0.8], phrase: { count: [2, 3], gap: [0.38, 0.5], step: [-1, 0] },
        sfx: { reverb: 0.5, layers: [{ kind: 'osc', wave: 'sine', freq: 410, sweep: { ratio: 0.93, time: 0.25 }, filter: { type: 'lowpass', freq: 900 }, env: { a: 0.05, d: 0.15, s: 0.5, h: 0.12, r: 0.2 }, gain: 0.3 }] } },
    ],
  },
] satisfies AmbienceDef[]);

/** `cave` (used by the depths map) is the generic cave bed. */
export default [...defs, { ...defs.find((d) => d.id === 'cave.drips')!, id: 'cave' }];
