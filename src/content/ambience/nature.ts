import type { AmbienceDef, AmbienceEvent, SfxDef } from '@/core/schema/audio';
import { mixAmb } from '../sfx/_mix';

/**
 * Outdoor nature layers beyond the basic weather/water set in beds.ts: wind strengths, big water, seasonal birds,
 * insects and night life, paddies and the high pasture. Mix with game.audio.ambience({ id: level, ... }).
 */
type Recipe = Omit<SfxDef, 'id'>;
const chirp = (f: number, d = 0.06, ratio = 1.4): Recipe =>
  ({ reverb: 0.25, layers: [{ kind: 'osc', wave: 'sine', freq: f, sweep: { ratio, time: d * 0.75 }, env: { a: 0.006, d }, gain: 0.6 }] });
const whistle = (f: number, ratio: number, len: number): Recipe =>
  ({ reverb: 0.4, layers: [{ kind: 'osc', wave: 'sine', freq: f, sweep: { ratio, time: len }, env: { a: 0.025, d: 0.1, s: 0.6, h: len * 0.5, r: 0.08 }, gain: 0.5 }] });
const plipE = (f: number, gain: number, rate: number, pitch: [number, number] = [-6, 8]): AmbienceEvent =>
  ({ rate, gain: [gain * 0.3, gain], pitch, pan: [-0.8, 0.8], sfx: { reverb: 0.12, layers: [{ kind: 'osc', wave: 'sine', freq: f, sweep: { ratio: 2, time: 0.03 }, env: { a: 0.003, d: 0.045 }, gain: 0.35 }] } });

export default mixAmb([
  // ------------------------------------------------------------------ wind
  {
    id: 'wind.gentle', gain: 0.6, tags: ['weather'],
    beds: [
      { color: 'pink', gain: 0.4, filter: { type: 'bandpass', freq: 420, q: 0.7 }, lfo: [{ target: 'freq', rate: 0.05, depth: 150 }, { target: 'gain', rate: 0.09, depth: 0.6 }, { target: 'gain', rate: 0.031, depth: 0.5 }] },
    ],
  },
  {
    id: 'wind.strong', gain: 0.6, tags: ['weather'],
    beds: [
      { color: 'pink', gain: 0.6, filter: { type: 'bandpass', freq: 600, q: 0.6 }, width: 0.9,
        lfo: [{ target: 'freq', rate: 0.11, depth: 380 }, { target: 'gain', rate: 0.17, depth: 0.7 }, { target: 'gain', rate: 0.053, depth: 0.5 }] },
      { color: 'brown', gain: 0.35, filter: { type: 'lowpass', freq: 260 }, lfo: [{ target: 'gain', rate: 0.13, depth: 0.6 }] },
      // whistling edges of the gusts
      { color: 'pink', gain: 0.06, filter: { type: 'bandpass', freq: 1500, q: 6 }, width: 0.9, lfo: [{ target: 'freq', rate: 0.07, depth: 500 }, { target: 'gain', rate: 0.15, depth: 0.95 }] },
    ],
    events: [
      // leaves and grit thrown past
      { rate: 0.5, gain: [0.1, 0.35], pitch: [-4, 4], pan: [-1, 1],
        sfx: { reverb: 0.05, layers: [{ kind: 'noise', color: 'pink', filter: { type: 'bandpass', freq: 2400, to: 1400, time: 0.4, q: 0.8 }, env: { a: 0.1, d: 0.35 }, gain: 0.4 }] } },
    ],
  },
  // ------------------------------------------------------------------ big water
  {
    id: 'river', gain: 0.6, tags: ['water'],
    beds: [
      { color: 'brown', gain: 0.45, filter: { type: 'lowpass', freq: 600 }, lfo: [{ target: 'gain', rate: 0.11, depth: 0.2 }] },
      { color: 'pink', gain: 0.35, filter: { type: 'bandpass', freq: 1100, q: 0.5 }, width: 0.9, lfo: [{ target: 'freq', rate: 0.21, depth: 300 }, { target: 'gain', rate: 0.17, depth: 0.25 }] },
    ],
    events: [plipE(520, 0.25, 4)],
  },
  {
    // a lake's edge: slow laps against stones
    id: 'lake', gain: 0.7, tags: ['water'],
    beds: [{ color: 'pink', gain: 0.18, filter: { type: 'lowpass', freq: 700 }, lfo: [{ target: 'gain', rate: 0.07, depth: 0.5 }] }],
    events: [
      { rate: 0.45, gain: [0.25, 0.6], pitch: [-3, 3], pan: [-0.7, 0.7],
        sfx: { reverb: 0.15, layers: [
          { kind: 'noise', color: 'pink', filter: { type: 'bandpass', freq: 650, to: 1100, time: 0.35, q: 0.9 }, env: { a: 0.2, d: 0.4 }, gain: 0.5 },
          { kind: 'osc', wave: 'sine', freq: 330, sweep: { ratio: 1.6, time: 0.05 }, at: 0.3, env: { a: 0.004, d: 0.06 }, gain: 0.15 },
        ] } },
    ],
  },
  {
    // Steamrest hot springs: soft steam hiss and slow fat bubbles
    id: 'hotspring', gain: 0.7, tags: ['water'],
    beds: [
      { color: 'pink', gain: 0.12, filter: { type: 'bandpass', freq: 2200, q: 0.6 }, lfo: [{ target: 'gain', rate: 0.09, depth: 0.6 }] },
      { color: 'brown', gain: 0.18, filter: { type: 'lowpass', freq: 400 } },
    ],
    events: [
      { rate: 1.6, gain: [0.2, 0.6], pitch: [-5, 5], pan: [-0.6, 0.6], phrase: { count: [1, 3], gap: [0.08, 0.2], step: [-3, 3] },
        sfx: { reverb: 0.25, layers: [{ kind: 'osc', wave: 'sine', freq: 230, sweep: { ratio: 1.8, time: 0.06 }, env: { a: 0.004, d: 0.09 }, gain: 0.4 }] } },
    ],
  },
  // ------------------------------------------------------------------ birds by season
  {
    // spring dawn chorus: busy, overlapping, bright
    id: 'birds.spring', gain: 0.85, tags: ['day', 'animal'],
    beds: [{ color: 'pink', gain: 0.04, filter: { type: 'highpass', freq: 2200 }, lfo: [{ target: 'gain', rate: 0.15, depth: 0.7 }] }],
    events: [
      { rate: 0.6, gain: [0.3, 0.7], pitch: [-6, 6], pan: [-0.9, 0.9], phrase: { count: [2, 7], gap: [0.06, 0.14], step: [-3, 4] }, sfx: chirp(2800) },
      { rate: 0.25, gain: [0.25, 0.55], pitch: [-4, 3], pan: [-0.7, 0.7], phrase: { count: [2, 4], gap: [0.25, 0.35], step: [-5, 2] }, sfx: whistle(1900, 1.3, 0.12) },
      { rate: 0.12, gain: [0.2, 0.4], pitch: [-2, 4], pan: [-0.8, 0.8],
        sfx: { reverb: 0.3, layers: [{ kind: 'osc', wave: 'sine', freq: 3300, vibrato: { rate: 28, depth: 120 }, env: { a: 0.02, d: 0.1, s: 0.7, h: 0.35, r: 0.1 }, gain: 0.3 }] } },
    ],
  },
  {
    // summer afternoon: drowsy, slower calls
    id: 'birds.summer', gain: 0.8, tags: ['day', 'animal'],
    events: [
      { rate: 0.15, gain: [0.25, 0.55], pitch: [-5, 2], pan: [-0.8, 0.8], phrase: { count: [2, 3], gap: [0.35, 0.5], step: [-2, 0] }, sfx: whistle(1600, 0.8, 0.2) },
      { rate: 0.12, gain: [0.2, 0.5], pitch: [-4, 4], pan: [-0.9, 0.9], phrase: { count: [1, 4], gap: [0.1, 0.18], step: [-2, 3] }, sfx: chirp(2500, 0.07) },
      // a wood-pigeon-like low coo
      { rate: 0.05, gain: [0.2, 0.4], pitch: [-2, 1], pan: [-0.7, 0.7], phrase: { count: [3, 4], gap: [0.3, 0.4], step: [-1, 1] },
        sfx: { reverb: 0.4, layers: [{ kind: 'osc', wave: 'sine', freq: 520, sweep: { ratio: 0.9, time: 0.2 }, filter: { type: 'lowpass', freq: 1000 }, env: { a: 0.04, d: 0.1, s: 0.6, h: 0.08, r: 0.12 }, gain: 0.4 }] } },
    ],
  },
  {
    // autumn: sparse, a robin-ish thin song now and then
    id: 'birds.autumn', gain: 0.75, tags: ['day', 'animal'],
    events: [
      { rate: 0.09, gain: [0.2, 0.5], pitch: [-3, 5], pan: [-0.8, 0.8], phrase: { count: [3, 6], gap: [0.09, 0.16], step: [-4, 4] }, sfx: whistle(2900, 0.85, 0.08) },
      { rate: 0.06, gain: [0.2, 0.4], pitch: [-4, 2], pan: [-0.9, 0.9], phrase: { count: [1, 2], gap: [0.2, 0.3] }, sfx: chirp(2200, 0.05) },
    ],
  },
  {
    // winter: near silence, the odd tit's two-note call
    id: 'birds.winter', gain: 0.6, tags: ['day', 'animal'],
    events: [{ rate: 0.04, gain: [0.15, 0.35], pitch: [-2, 2], pan: [-0.8, 0.8], phrase: { count: [2, 4], gap: [0.18, 0.24], step: [-3, 3] }, sfx: whistle(3400, 0.92, 0.07) }],
  },
  // ------------------------------------------------------------------ insects and night
  {
    id: 'cicadas', gain: 0.5, tags: ['day', 'insect', 'summer'],
    beds: [{ color: 'pink', gain: 0.25, filter: { type: 'bandpass', freq: 4200, q: 4 }, filter2: { type: 'lowpass', freq: 6000 }, width: 0.9,
      lfo: [{ target: 'gain', rate: 0.07, depth: 0.9 }, { target: 'gain', rate: 0.19, depth: 0.4 }] }],
    events: [
      { rate: 0.25, gain: [0.3, 0.7], pitch: [-1, 1], pan: [-0.9, 0.9],
        sfx: { reverb: 0.15, layers: [
          { kind: 'noise', color: 'pink', filter: { type: 'bandpass', freq: 3900, q: 5 }, env: { a: 0.6, d: 0.3, s: 0.8, h: 1.6, r: 1 }, gain: 0.5 },
          { kind: 'osc', wave: 'sine', freq: 3900, vibrato: { rate: 48, depth: 70 }, env: { a: 0.6, d: 0.3, s: 0.6, h: 1.6, r: 1 }, gain: 0.04 },
        ] } },
    ],
  },
  {
    // night hush with an owl (a fuller version of night.hush for forests)
    id: 'night.owl', gain: 0.6, tags: ['night'],
    beds: [{ color: 'pink', gain: 0.2, filter: { type: 'lowpass', freq: 320 }, lfo: [{ target: 'gain', rate: 0.05, depth: 0.5 }] }],
    events: [
      { rate: 0.06, gain: [0.3, 0.55], pitch: [-2, 1], pan: [-0.8, 0.8], sfx: 'bird.owl' },
      { rate: 0.03, gain: [0.1, 0.25], pitch: [-3, 3], pan: [-0.9, 0.9], sfx: 'res.rustle' },
    ],
  },
  {
    // summer dusk fireflies: tiny sparkles over the crickets
    id: 'fireflies', gain: 0.6, tags: ['night', 'summer'],
    events: [{ rate: 0.5, gain: [0.2, 0.6], pick: [0, 2, 4, 7, 9, 12], pan: [-0.8, 0.8], sfx: 'insect.firefly' }],
  },
  // ------------------------------------------------------------------ farmland and heights
  {
    // flooded paddies: frogs, trickles, the odd plop
    id: 'paddies', gain: 0.8, tags: ['water', 'farm'],
    beds: [{ color: 'pink', gain: 0.1, filter: { type: 'bandpass', freq: 900, q: 0.6 }, lfo: [{ target: 'gain', rate: 0.13, depth: 0.4 }] }],
    events: [
      plipE(600, 0.3, 2.5),
      { rate: 0.35, gain: [0.25, 0.6], pitch: [-4, 4], pan: [-0.9, 0.9], phrase: { count: [1, 3], gap: [0.14, 0.22] }, sfx: 'animal.frog' },
      { rate: 0.08, gain: [0.08, 0.18], pitch: [-3, 3], pan: [-0.7, 0.7], sfx: 'splash.small' },
    ],
  },
  {
    // the high pasture: open wind and distant herd bells
    id: 'pasture', gain: 0.65, tags: ['weather', 'farm'],
    beds: [
      { color: 'pink', gain: 0.45, filter: { type: 'bandpass', freq: 380, q: 0.6 }, width: 0.9, lfo: [{ target: 'freq', rate: 0.06, depth: 160 }, { target: 'gain', rate: 0.1, depth: 0.6 }, { target: 'gain', rate: 0.037, depth: 0.5 }] },
      { color: 'pink', gain: 0.05, filter: { type: 'bandpass', freq: 2200, q: 2 }, lfo: [{ target: 'gain', rate: 0.08, depth: 0.9 }] },
    ],
    events: [
      { rate: 0.25, gain: [0.1, 0.35], pick: [0, 2, 4, 7, 9], pan: [-0.9, 0.9], phrase: { count: [2, 5], gap: [0.25, 0.6], step: [-2, 2] },
        sfx: { reverb: 0.5, layers: [{ kind: 'note', inst: { type: 'bell', decay: 1.1, bright: 0.6 }, note: 'A5', gain: 0.35 }] } },
      { rate: 0.03, gain: [0.15, 0.3], pitch: [-2, 2], pan: [-0.8, 0.8], sfx: 'animal.goat' },
    ],
  },
] satisfies AmbienceDef[]);
