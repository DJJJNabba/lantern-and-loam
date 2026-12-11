import type { SfxDef } from '@/core/schema/audio';
import { burst, note, noise, swish, thump } from './_helpers';
import { mixSfx } from './_mix';

/**
 * Resource-gathering sounds played by `src/systems/resources` (it registers fallbacks of the same ids at init
 * only when missing; content loads first, so these win). Positional.
 */
export default mixSfx([
  {
    // a refused swing (tool too weak): dead, dull clunk
    id: 'res.dull', gain: 0.6, vary: { pitch: 1, gain: 0.1 }, reverb: 0.04, tags: ['tool'],
    layers: [thump(110, 70, 0.08, 0.6), burst('brown', 500, 0.7, 0.05, 0.4, 0, 0.0015), note({ type: 'wood', decay: 0.08 }, 'A2', 0, 0.25)],
  },
  {
    // a stump / log / bamboo splitting
    id: 'res.crack', gain: 0.65, vary: { pitch: 1.2 }, reverb: 0.12, tags: ['tool'],
    layers: [
      burst('pink', 1300, 1.2, 0.09, 0.55, 0, 0.0015, { drive: 0.35 }),
      thump(150, 60, 0.14, 0.55),
      burst('pink', 2600, 2, 0.06, 0.15, 0.05, 0.002),
      burst('brown', 600, 0.7, 0.18, 0.35, 0.06, 0.01),
    ],
  },
  {
    // leaves / brush shaking
    id: 'res.rustle', gain: 0.55, vary: { pitch: 2, gain: 0.15 }, reverb: 0.05, throttle: 60, tags: ['world'],
    layers: [
      noise('pink', { type: 'bandpass', freq: 2600, to: 1600, time: 0.3, q: 0.8 }, { a: 0.03, d: 0.12, s: 0.4, h: 0.08, r: 0.15 }, 0.5),
      burst('pink', 3800, 1, 0.15, 0.1, 0.08, 0.02),
    ],
  },
  {
    // foliage brushed by a walker (worldview plays it quietly, throttled)
    id: 'foliage.rustle', gain: 0.45, priority: 0, throttle: 150, maxVoices: 2, vary: { pitch: 2, gain: 0.2 }, reverb: 0.04, tags: ['world'],
    layers: [noise('pink', { type: 'bandpass', freq: 2400, to: 1800, time: 0.2, q: 0.8 }, { a: 0.03, d: 0.16 }, 0.5, { rate: 0.8 })],
  },
  {
    // a felled trunk hitting the ground
    id: 'res.thud', gain: 0.8, vary: { pitch: 0.8 }, reverb: 0.22, priority: 2, duck: { amount: 0.25, hold: 0.15 }, tags: ['world'],
    layers: [thump(68, 34, 0.45, 0.75), burst('brown', 380, 0.7, 0.5, 0.6, 0, 0.004), swish(1800, 700, 0.4, 0.3, 0.02, 0.7, { a: 0.01, d: 0.45 })],
  },
  {
    // picking forage: a soft green snap and a tiny bright tick
    id: 'res.forage', gain: 0.55, vary: { pitch: 1.5 }, reverb: 0.08, tags: ['world'],
    layers: [burst('pink', 2400, 1.6, 0.05, 0.35, 0, 0.002), note('mallet', 'E6', 0.03, 0.25), note('mallet', 'B6', 0.09, 0.18)],
  },
  {
    // bug net swish + catch
    id: 'res.net', gain: 0.6, vary: { pitch: 1 }, reverb: 0.08, tags: ['tool'],
    layers: [swish(1200, 4000, 0.14, 0.5, 0, 1.2, { a: 0.03, d: 0.1 }), note('bell', 'A5', 0.1, 0.2), note('bell', 'E6', 0.17, 0.16)],
  },
  {
    // tapping a spile into bark
    id: 'res.tap', gain: 0.6, vary: { pitch: 1 }, reverb: 0.08, tags: ['tool'],
    layers: [note({ type: 'wood', decay: 0.1 }, 'G4', 0, 0.4), note({ type: 'wood', decay: 0.1 }, 'G4', 0.12, 0.35), note({ type: 'wood', decay: 0.14 }, 'D5', 0.24, 0.35)],
  },
  {
    // small birds taking off
    id: 'res.flutter', gain: 0.4, vary: { pitch: 2, gain: 0.2 }, reverb: 0.05, throttle: 120, tags: ['world'],
    layers: [
      burst('pink', 1500, 1.5, 0.03, 0.4, 0, 0.005), burst('pink', 1700, 1.5, 0.03, 0.35, 0.05, 0.005),
      burst('pink', 1600, 1.5, 0.03, 0.3, 0.1, 0.005), burst('pink', 1800, 1.5, 0.03, 0.2, 0.15, 0.005),
    ],
  },
] satisfies SfxDef[]);
