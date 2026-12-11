import type { SfxDef } from '@/core/schema/audio';
import { mixSfx } from './_mix';

/**
 * Footsteps: `step.<TerrainDef.footstep>`. Quiet, short, heavily varied so walking never sounds like a loop.
 * Play positionally: game.audio.sfx('step.grass', { x, y, mapId }).
 * Terrain footsteps: grass dirt stone wood sand water snow mat. Extra surfaces for map/system authors: `step.wade`
 * (knee-deep water), `step.bridge` (hollow planks over water), `step.cave` (stone with a small echo), `step.leaves`.
 */
const common: Pick<SfxDef, 'priority' | 'maxVoices' | 'throttle' | 'reverb' | 'vary' | 'tags'> = {
  priority: 0, maxVoices: 3, throttle: 70, reverb: 0.05, vary: { pitch: 1.5, gain: 0.25 }, tags: ['step'],
};

export default mixSfx([
  {
    id: 'step.grass', gain: 0.9, ...common,
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.55, filter: { type: 'bandpass', freq: 2800, q: 0.8 }, env: { a: 0.005, d: 0.06 }, vary: { at: 0.006 } },
      { kind: 'noise', color: 'pink', at: 0.025, gain: 0.2, filter: { type: 'bandpass', freq: 4200, q: 1 }, env: { a: 0.004, d: 0.04 } },
    ],
  },
  {
    id: 'step.dirt', gain: 0.45, ...common,
    layers: [
      { kind: 'noise', color: 'brown', gain: 0.7, filter: { type: 'lowpass', freq: 1100 }, env: { a: 0.003, d: 0.05 } },
      { kind: 'osc', wave: 'sine', freq: 95, sweep: { to: 60, time: 0.04 }, env: { a: 0.002, d: 0.04 }, gain: 0.3 },
      { kind: 'noise', color: 'pink', at: 0.012, gain: 0.12, filter: { type: 'bandpass', freq: 2200, q: 1 }, env: { d: 0.03 } },
    ],
  },
  {
    id: 'step.stone', gain: 0.65, ...common,
    layers: [
      { kind: 'noise', color: 'white', gain: 0.35, filter: { type: 'bandpass', freq: 2300, q: 2.2 }, env: { a: 0.001, d: 0.028 } },
      { kind: 'osc', wave: 'sine', freq: 320, sweep: { to: 210, time: 0.03 }, env: { a: 0.001, d: 0.035 }, gain: 0.25 },
    ],
  },
  {
    id: 'step.wood', gain: 0.35, ...common, reverb: 0.1,
    layers: [
      { kind: 'osc', wave: 'sine', freq: 230, sweep: { to: 175, time: 0.05 }, env: { a: 0.002, d: 0.07 }, gain: 0.5 },
      { kind: 'noise', color: 'pink', gain: 0.3, filter: { type: 'bandpass', freq: 950, q: 3 }, env: { a: 0.001, d: 0.035 } },
    ],
  },
  {
    id: 'step.sand', gain: 0.7, ...common,
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.5, rate: 0.6, filter: { type: 'bandpass', freq: 2900, q: 0.8 }, env: { a: 0.012, d: 0.08 } },
    ],
  },
  {
    id: 'step.water', gain: 1, ...common, reverb: 0.1,
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.85, filter: { type: 'bandpass', freq: 1500, to: 600, time: 0.1, q: 1.2 }, env: { a: 0.006, d: 0.12 } },
      { kind: 'osc', wave: 'sine', freq: 650, sweep: { to: 1300, time: 0.04 }, at: 0.03, env: { a: 0.003, d: 0.045 }, gain: 0.15, chance: 0.6 },
    ],
  },
  {
    id: 'step.snow', gain: 0.2, ...common,
    layers: [
      { kind: 'noise', color: 'white', gain: 0.4, rate: 0.45, drive: 0.4, filter: { type: 'bandpass', freq: 1700, q: 1.4 }, env: { a: 0.012, d: 0.08 } },
      { kind: 'noise', color: 'brown', gain: 0.25, filter: { type: 'lowpass', freq: 600 }, env: { a: 0.006, d: 0.05 } },
    ],
  },
  {
    id: 'step.mat', gain: 0.55, ...common,
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.5, filter: { type: 'lowpass', freq: 650 }, env: { a: 0.006, d: 0.05 } },
    ],
  },
  {
    id: 'step.wade', gain: 0.8, ...common, reverb: 0.1, vary: { pitch: 1.2, gain: 0.2 },
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.7, filter: { type: 'bandpass', freq: 900, to: 450, time: 0.18, q: 1 }, env: { a: 0.03, d: 0.18 } },
      { kind: 'noise', color: 'brown', gain: 0.4, filter: { type: 'lowpass', freq: 500 }, env: { a: 0.02, d: 0.15 } },
      { kind: 'osc', wave: 'sine', freq: 420, sweep: { to: 900, time: 0.05 }, at: 0.1, env: { a: 0.003, d: 0.05 }, gain: 0.12, chance: 0.7 },
    ],
  },
  {
    // hollow planks over water: a woody knock with a short resonant body
    id: 'step.bridge', gain: 0.38, ...common, reverb: 0.14,
    layers: [
      { kind: 'osc', wave: 'sine', freq: 180, sweep: { to: 140, time: 0.06 }, env: { a: 0.002, d: 0.11 }, gain: 0.5 },
      { kind: 'note', inst: { type: 'wood', decay: 0.09 }, note: 'D3', gain: 0.35, vary: { pitch: 1.5 } },
      { kind: 'noise', color: 'pink', gain: 0.22, filter: { type: 'bandpass', freq: 800, q: 3 }, env: { a: 0.001, d: 0.03 } },
    ],
  },
  {
    // cave stone: like step.stone, darker, with a short slap-back
    id: 'step.cave', gain: 0.6, ...common, reverb: 0.3, echo: { time: 0.09, feedback: 0.15, mix: 0.2 },
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.45, filter: { type: 'bandpass', freq: 1500, q: 2 }, env: { a: 0.0015, d: 0.03 } },
      { kind: 'osc', wave: 'sine', freq: 260, sweep: { to: 170, time: 0.03 }, env: { a: 0.002, d: 0.04 }, gain: 0.3 },
    ],
  },
  {
    // dry autumn leaves / forest litter
    id: 'step.leaves', gain: 0.75, ...common,
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.45, rate: 0.6, filter: { type: 'bandpass', freq: 2600, q: 0.9 }, env: { a: 0.008, d: 0.08 } },
      { kind: 'noise', color: 'pink', at: 0.03, gain: 0.25, rate: 0.5, filter: { type: 'bandpass', freq: 3400, q: 1.2 }, env: { a: 0.005, d: 0.05 } },
    ],
  },
] satisfies SfxDef[]);
