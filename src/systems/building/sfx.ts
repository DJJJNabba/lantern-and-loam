/** Sounds of the building system, registered into `content.sfx` at init unless content already defines the id. */
import type { SfxDef } from '@/core/schema/audio';

export const BUILDING_SFX: SfxDef[] = [
  {
    // one hammer tap on timber: woody knock + a short bright nail ping
    id: 'build.hammer', gain: 0.55, priority: 1, throttle: 90, maxVoices: 3, vary: { pitch: 1.2, gain: 0.15 }, reverb: 0.1, tags: ['world'],
    layers: [
      { kind: 'note', inst: 'wood', note: 'A3', gain: 0.6 },
      { kind: 'noise', color: 'pink', gain: 0.25, filter: { type: 'bandpass', freq: 1400, q: 1.2 }, env: { a: 0.001, d: 0.04 } },
      { kind: 'osc', wave: 'triangle', freq: 'E6', env: { a: 0.001, d: 0.05 }, gain: 0.08, chance: 0.6 },
    ],
  },
  {
    // a job finished / a wall stands again: warm rising mallets with a bell on top
    id: 'build.done', gain: 0.55, priority: 3, reverb: 0.35, echo: { time: 0.18, feedback: 0.2, mix: 0.18 }, duck: { amount: 0.4 }, tags: ['ui'],
    sequence: { steps: [0, 4, 7, 12], interval: 0.11, decay: 0.92 },
    layers: [{ kind: 'note', inst: 'mallet', note: 'D5', gain: 0.4 }, { kind: 'note', inst: 'bell', note: 'D6', gain: 0.12 }],
  },
  {
    // stones settling: a low thud and a gravel rattle
    id: 'build.stone', gain: 0.6, priority: 2, throttle: 80, vary: { pitch: 1.5 }, reverb: 0.15, tags: ['world'],
    layers: [
      { kind: 'osc', wave: 'sine', freq: 90, sweep: { to: 50, time: 0.15 }, env: { a: 0.002, d: 0.2 }, gain: 0.6 },
      { kind: 'noise', color: 'brown', gain: 0.35, filter: { type: 'bandpass', freq: 700, q: 0.8 }, env: { a: 0.004, d: 0.18 } },
    ],
  },
];
