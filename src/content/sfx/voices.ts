import type { SfxDef, SfxLayer } from '@/core/schema/audio';
import { mixSfx } from './_mix';

/**
 * Dialogue voice blips (`DialoguePage.voice`, played every few typed letters with a small pitch offset by the
 * dialogue box). Soft, vowel-ish, < 80 ms, so a full paragraph never tires the ear. One timbre per archetype:
 *   voice.child       high, quick, a little upward lilt
 *   voice.elder       low and unhurried, a slight waver
 *   voice.gruff       low, reedy "hm"
 *   voice.bright      perky plucked blip
 *   voice.calm        round, breathy, gentle attack
 *   voice.mysterious  glassy, with a faint echo
 * Older ids kept for existing callers: voice.soft / voice.low / voice.high / voice.warm, and ui.voice (default).
 */
const V: Pick<SfxDef, 'throttle' | 'maxVoices' | 'priority' | 'tags'> = { throttle: 45, maxVoices: 2, priority: 2, tags: ['voice'] };
const formant = (f: number, form: number, d: number, g: number, extra: Partial<Extract<SfxLayer, { kind: 'osc' }>> = {}): SfxLayer =>
  ({ kind: 'osc', wave: 'saw', freq: f, filter: { type: 'bandpass', freq: form, q: 2.2 }, env: { a: 0.008, d }, gain: g, ...extra });

export default mixSfx([
  { id: 'voice.soft', gain: 0.35, ...V, vary: { pitch: 2.5, gain: 0.15 }, reverb: 0.04,
    layers: [{ kind: 'osc', wave: 'sine', freq: 520, filter: { type: 'lowpass', freq: 2000 }, env: { a: 0.006, d: 0.05 }, gain: 0.5 }] },
  { id: 'voice.low', gain: 0.38, ...V, vary: { pitch: 2, gain: 0.15 }, reverb: 0.04,
    layers: [{ kind: 'osc', wave: 'triangle', freq: 230, filter: { type: 'lowpass', freq: 1200 }, env: { a: 0.006, d: 0.06 }, gain: 0.55 }] },
  { id: 'voice.high', gain: 0.3, ...V, vary: { pitch: 3, gain: 0.15 }, reverb: 0.04,
    layers: [{ kind: 'osc', wave: 'sine', freq: 900, env: { a: 0.004, d: 0.04 }, gain: 0.5 }] },
  { id: 'voice.warm', gain: 0.4, ...V, vary: { pitch: 2.5, gain: 0.15 }, reverb: 0.05,
    layers: [{ kind: 'note', inst: { type: 'mallet', decay: 0.12, bright: 0.2 }, note: 'G4', gain: 0.5 }] },
  // default when a page names no voice
  { id: 'ui.voice', gain: 0.34, ...V, vary: { pitch: 2, gain: 0.12 }, reverb: 0.04,
    layers: [{ kind: 'osc', wave: 'triangle', freq: 440, filter: { type: 'lowpass', freq: 1600 }, env: { a: 0.006, d: 0.05 }, gain: 0.5 }] },

  // ------------------------------------------------------------------ archetypes
  {
    id: 'voice.child', gain: 0.32, ...V, vary: { pitch: 3, gain: 0.15 }, reverb: 0.04,
    layers: [
      { kind: 'osc', wave: 'sine', freq: 760, sweep: { ratio: 1.12, time: 0.03 }, env: { a: 0.004, d: 0.04 }, gain: 0.5 },
      formant(760, 1800, 0.035, 0.12),
    ],
  },
  {
    id: 'voice.elder', gain: 0.42, ...V, vary: { pitch: 1.5, gain: 0.12 }, reverb: 0.06,
    layers: [
      { kind: 'osc', wave: 'triangle', freq: 210, vibrato: { rate: 6, depth: 25 }, filter: { type: 'lowpass', freq: 1100 }, env: { a: 0.012, d: 0.08 }, gain: 0.5 },
      formant(210, 650, 0.07, 0.18, { vibrato: { rate: 6, depth: 25 } }),
    ],
  },
  {
    id: 'voice.gruff', gain: 0.4, ...V, vary: { pitch: 1.5, gain: 0.12 }, reverb: 0.04,
    layers: [
      formant(120, 480, 0.06, 0.45, { drive: 0.25 }),
      { kind: 'osc', wave: 'sine', freq: 120, env: { a: 0.008, d: 0.06 }, gain: 0.35 },
    ],
  },
  {
    id: 'voice.bright', gain: 0.32, ...V, vary: { pitch: 2.5, gain: 0.12 }, reverb: 0.05,
    layers: [
      { kind: 'osc', wave: 'triangle', freq: 620, fm: { ratio: 2, index: 0.8, decay: 0.03 }, env: { a: 0.003, d: 0.05 }, gain: 0.45 },
      formant(620, 2200, 0.03, 0.08),
    ],
  },
  {
    id: 'voice.calm', gain: 0.4, ...V, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.08,
    layers: [
      { kind: 'osc', wave: 'sine', freq: 360, env: { a: 0.02, d: 0.07 }, gain: 0.5 },
      { kind: 'noise', color: 'pink', filter: { type: 'bandpass', freq: 900, q: 1.5 }, env: { a: 0.02, d: 0.05 }, gain: 0.06 },
    ],
  },
  {
    id: 'voice.mysterious', gain: 0.32, ...V, vary: { pitch: 2, gain: 0.12 }, reverb: 0.3,
    echo: { time: 0.11, feedback: 0.2, mix: 0.18 },
    layers: [
      { kind: 'osc', wave: 'sine', freq: 480, fm: { ratio: 3.5, index: 0.9, decay: 0.05 }, sweep: { ratio: 0.94, time: 0.06 }, env: { a: 0.01, d: 0.07 }, gain: 0.45 },
    ],
  },
] satisfies SfxDef[]);
