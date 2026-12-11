/**
 * Extra synthesised sounds used by the resources system (registered into `content.sfx` at init when missing, so the
 * audio owner can override any of them with a real definition of the same id).
 */
import type { Game } from '@/core/game';
import type { SfxDef } from '@/core/schema/audio';

export const RES_SFX: SfxDef[] = [
  { // refused swing: a dead, dull clunk
    id: 'res.dull', gain: 0.6, vary: { pitch: 1, gain: 0.1 }, reverb: 0.04, tags: ['tool'],
    layers: [
      { kind: 'osc', wave: 'sine', freq: 110, sweep: { to: 70, time: 0.06 }, env: { a: 0.001, d: 0.08 }, gain: 0.6 },
      { kind: 'noise', color: 'brown', gain: 0.4, filter: { type: 'lowpass', freq: 500 }, env: { a: 0.001, d: 0.05 } },
      { kind: 'note', inst: { type: 'wood', decay: 0.08 }, note: 'A2', gain: 0.25 },
    ],
  },
  { // a stump / log / bamboo splitting
    id: 'res.crack', gain: 0.65, vary: { pitch: 1.2 }, reverb: 0.12, priority: 1, tags: ['tool'],
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.55, drive: 0.35, filter: { type: 'bandpass', freq: 1300, q: 1.2 }, env: { a: 0.001, d: 0.09 } },
      { kind: 'osc', wave: 'sine', freq: 150, sweep: { to: 60, time: 0.12 }, env: { a: 0.001, d: 0.14 }, gain: 0.55 },
      { kind: 'noise', color: 'white', at: 0.05, gain: 0.15, filter: { type: 'bandpass', freq: 3000, q: 2 }, env: { a: 0.002, d: 0.06 } },
      { kind: 'noise', color: 'brown', at: 0.06, gain: 0.35, filter: { type: 'lowpass', freq: 600 }, env: { a: 0.01, d: 0.18 } },
    ],
  },
  { // leaves / brush shaking
    id: 'res.rustle', gain: 0.55, vary: { pitch: 2, gain: 0.15 }, reverb: 0.05, throttle: 60, tags: ['world'],
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.5, filter: { type: 'bandpass', freq: 2600, to: 1600, time: 0.3, q: 0.8 }, env: { a: 0.03, d: 0.12, s: 0.4, h: 0.08, r: 0.15 } },
      { kind: 'noise', color: 'white', at: 0.08, gain: 0.12, filter: { type: 'highpass', freq: 5000 }, env: { a: 0.02, d: 0.15 } },
    ],
  },
  { // a felled trunk hitting the ground
    id: 'res.thud', gain: 0.8, vary: { pitch: 0.8 }, reverb: 0.22, priority: 2, duck: { amount: 0.25, hold: 0.15 }, tags: ['world'],
    layers: [
      { kind: 'osc', wave: 'sine', freq: 68, sweep: { to: 34, time: 0.35 }, env: { a: 0.004, d: 0.45 }, gain: 0.75 },
      { kind: 'noise', color: 'brown', gain: 0.6, filter: { type: 'lowpass', freq: 380 }, env: { a: 0.004, d: 0.5 } },
      { kind: 'noise', color: 'pink', at: 0.02, gain: 0.3, filter: { type: 'bandpass', freq: 1800, to: 700, time: 0.4, q: 0.7 }, env: { a: 0.01, d: 0.45 } },
    ],
  },
  { // picking forage: a soft green snap and a tiny bright tick
    id: 'res.forage', gain: 0.55, vary: { pitch: 1.5 }, reverb: 0.08, tags: ['world'],
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.35, filter: { type: 'bandpass', freq: 2400, q: 1.6 }, env: { a: 0.002, d: 0.05 } },
      { kind: 'note', inst: { type: 'mallet' }, note: 'E6', at: 0.03, gain: 0.25 },
      { kind: 'note', inst: { type: 'mallet' }, note: 'B6', at: 0.09, gain: 0.18 },
    ],
  },
  { // bug net swish + catch
    id: 'res.net', gain: 0.6, vary: { pitch: 1 }, reverb: 0.08, tags: ['tool'],
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.5, filter: { type: 'bandpass', freq: 1200, to: 4200, time: 0.14, q: 1.2 }, env: { a: 0.03, d: 0.1 } },
      { kind: 'note', inst: { type: 'bell' }, note: 'A5', at: 0.1, gain: 0.2 },
      { kind: 'note', inst: { type: 'bell' }, note: 'E6', at: 0.17, gain: 0.16 },
    ],
  },
  { // tapping a spile into bark
    id: 'res.tap', gain: 0.6, vary: { pitch: 1 }, reverb: 0.08, tags: ['tool'],
    layers: [
      { kind: 'note', inst: { type: 'wood', decay: 0.1 }, note: 'G4', gain: 0.4 },
      { kind: 'note', inst: { type: 'wood', decay: 0.1 }, note: 'G4', at: 0.12, gain: 0.35 },
      { kind: 'note', inst: { type: 'wood', decay: 0.14 }, note: 'D5', at: 0.24, gain: 0.35 },
    ],
  },
  { // small birds taking off
    id: 'res.flutter', gain: 0.4, vary: { pitch: 2, gain: 0.2 }, reverb: 0.05, throttle: 120, tags: ['world'],
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.4, filter: { type: 'bandpass', freq: 1500, q: 1.5 }, env: { a: 0.005, d: 0.03 } },
      { kind: 'noise', color: 'pink', at: 0.05, gain: 0.35, filter: { type: 'bandpass', freq: 1700, q: 1.5 }, env: { a: 0.005, d: 0.03 } },
      { kind: 'noise', color: 'pink', at: 0.1, gain: 0.3, filter: { type: 'bandpass', freq: 1600, q: 1.5 }, env: { a: 0.005, d: 0.03 } },
      { kind: 'noise', color: 'pink', at: 0.15, gain: 0.2, filter: { type: 'bandpass', freq: 1800, q: 1.5 }, env: { a: 0.005, d: 0.03 } },
    ],
  },
];

export function registerSfx(game: Game): void {
  try {
    const reg = game.content?.sfx;
    if (!reg) return;
    const missing = RES_SFX.filter((d) => !reg.has(d.id));
    if (missing.length) reg.define(missing);
  } catch { /* audio content optional */ }
}
