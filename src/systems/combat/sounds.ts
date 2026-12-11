/**
 * Extra combat sfx, registered into `content.sfx` at init when the ids are not defined yet (the audio agent may
 * override any of them with a real recipe in src/content/sfx). Gentle, rounded sounds: this is a cosy game.
 */
import type { SfxDef } from '@/core/schema/audio';

export const COMBAT_SFX: SfxDef[] = [
  { id: 'combat.crit', gain: 0.6, vary: { pitch: 1 }, reverb: 0.15, tags: ['combat'], layers: [
    { kind: 'osc', wave: 'sine', freq: 260, sweep: { to: 70, time: 0.12 }, env: { a: 0.001, d: 0.14 }, gain: 0.6 },
    { kind: 'noise', color: 'pink', gain: 0.4, drive: 0.5, filter: { type: 'bandpass', freq: 1500, q: 0.8 }, env: { a: 0.001, d: 0.07 } },
    { kind: 'note', inst: 'bell', note: 'E6', at: 0.01, gain: 0.22 },
  ] },
  { id: 'combat.slam', gain: 0.7, vary: { pitch: 1 }, reverb: 0.2, tags: ['combat'], layers: [
    { kind: 'osc', wave: 'sine', freq: 120, sweep: { to: 40, time: 0.25 }, env: { a: 0.002, d: 0.3 }, gain: 0.8 },
    { kind: 'noise', color: 'brown', gain: 0.6, filter: { type: 'lowpass', freq: 900 }, env: { a: 0.002, d: 0.22 } },
  ] },
  { id: 'combat.dodge', gain: 0.4, vary: { pitch: 1.5 }, reverb: 0.04, tags: ['combat'], layers: [
    { kind: 'noise', color: 'pink', gain: 1, filter: { type: 'bandpass', freq: 600, to: 1800, time: 0.14, q: 1.2 }, env: { a: 0.02, d: 0.12 } },
  ] },
  { id: 'combat.shot', gain: 0.35, vary: { pitch: 2 }, reverb: 0.1, tags: ['combat'], layers: [
    { kind: 'osc', wave: 'triangle', freq: 520, sweep: { to: 880, time: 0.08 }, env: { a: 0.004, d: 0.09 }, gain: 0.5 },
    { kind: 'noise', color: 'white', gain: 0.15, filter: { type: 'highpass', freq: 3000 }, env: { a: 0.002, d: 0.04 } },
  ] },
  { id: 'combat.chime', gain: 0.3, throttle: 120, reverb: 0.35, tags: ['combat'], layers: [
    { kind: 'note', inst: 'bell', note: 'A6', gain: 0.4 },
  ] },
  { id: 'combat.hook', gain: 0.45, reverb: 0.1, tags: ['combat'], layers: [
    { kind: 'noise', color: 'pink', gain: 0.8, filter: { type: 'bandpass', freq: 2400, to: 600, time: 0.2, q: 2 }, env: { a: 0.005, d: 0.2 } },
  ] },
  { id: 'combat.boss', gain: 0.55, priority: 3, reverb: 0.4, duck: { amount: 0.4, hold: 0.6 }, tags: ['combat'], layers: [
    { kind: 'osc', wave: 'saw', freq: 'A1', filter: { type: 'lowpass', freq: 380 }, env: { a: 0.15, d: 1.1 }, gain: 0.5, unison: 3, spread: 14 },
    { kind: 'note', inst: 'pad', note: 'E3', at: 0.05, gain: 0.35 },
    { kind: 'note', inst: 'bell', note: 'B4', at: 0.3, gain: 0.18 },
  ] },
  { id: 'combat.victory', gain: 0.5, priority: 3, reverb: 0.45, duck: { amount: 0.5, hold: 1.2 }, tags: ['combat'], layers: [
    { kind: 'note', inst: 'bell', note: 'C5', at: 0, gain: 0.35 },
    { kind: 'note', inst: 'bell', note: 'G5', at: 0.18, gain: 0.3 },
    { kind: 'note', inst: 'bell', note: 'E6', at: 0.36, gain: 0.28 },
    { kind: 'note', inst: 'pad', note: 'C4', at: 0.05, gain: 0.25 },
  ] },
];
