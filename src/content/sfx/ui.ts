import type { SfxDef } from '@/core/schema/audio';
import { arp, burst, note, noise, swish, tone } from './_helpers';
import { mixSfx } from './_mix';

/**
 * Interface sounds: soft, woody, short. Local only (never positional). The commonest (click, hover, drag, slider)
 * sit around -20 dBFS peak so they can be heard a thousand times.
 */
const ui: Pick<SfxDef, 'priority' | 'tags'> = { priority: 2, tags: ['ui'] };

export default mixSfx([
  {
    id: 'ui.click', gain: 0.5, ...ui, vary: { pitch: 0.5 }, reverb: 0.05,
    layers: [
      tone('sine', 1500, { a: 0.0015, d: 0.04 }, 0.6, { sweep: { to: 850, time: 0.025 } }),
      noise('pink', { type: 'bandpass', freq: 3200, q: 1.5 }, { a: 0.001, d: 0.012 }, 0.14),
    ],
  },
  {
    id: 'ui.hover', gain: 0.28, ...ui, priority: 1, throttle: 60, vary: { pitch: 0.3 }, reverb: 0.04,
    layers: [tone('sine', 2300, { a: 0.003, d: 0.025 }, 0.5)],
  },
  {
    id: 'ui.open', gain: 0.55, ...ui, reverb: 0.15,
    layers: [
      swish(700, 2600, 0.14, 0.35, 0, 1.2, { a: 0.05, d: 0.1 }),
      ...arp('mallet', ['A5', 'D6'], 0.06, 0.01, { gain: 0.45 }),
    ],
  },
  {
    id: 'ui.close', gain: 0.5, ...ui, reverb: 0.12,
    layers: [
      swish(2600, 700, 0.14, 0.3, 0, 1.2, { a: 0.03, d: 0.1 }),
      ...arp('mallet', ['D6', 'A5'], 0.06, 0, { gain: 0.4 }),
    ],
  },
  {
    id: 'ui.tab', gain: 0.6, ...ui, vary: { pitch: 0.3 }, reverb: 0.08,
    layers: [note('wood', 'A5', 0, 0.5), burst('pink', 3200, 2, 0.015, 0.1, 0, 0.001)],
  },
  {
    id: 'ui.error', gain: 0.5, ...ui, reverb: 0.08,
    sequence: { steps: [0, -3], interval: 0.11, decay: 0.9 },
    layers: [
      tone('triangle', 'E4', { a: 0.004, d: 0.13 }, 0.55, { filter: { type: 'lowpass', freq: 1400 } }),
      tone('sine', 'E3', { a: 0.004, d: 0.1 }, 0.3),
    ],
  },
  {
    id: 'ui.confirm', gain: 0.55, ...ui, reverb: 0.18,
    layers: [...arp('mallet', ['E5', 'B5'], 0.07, 0, { gain: 0.5 }), note('bell', 'B6', 0.07, 0.12)],
  },
  {
    id: 'ui.coin', gain: 0.5, ...ui, throttle: 45, vary: { pitch: 0.2 }, reverb: 0.15,
    sequence: { steps: [0, 5], interval: 0.065, decay: 1 },
    layers: [
      tone('triangle', 'E6', { a: 0.002, d: 0.16 }, 0.4, { fm: { ratio: 2, index: 0.6, decay: 0.05 } }),
      tone('sine', 'E7', { a: 0.0015, d: 0.05 }, 0.06),
    ],
  },
  {
    id: 'ui.toast', gain: 0.45, ...ui, reverb: 0.3, echo: { time: 0.18, feedback: 0.25, mix: 0.25 },
    layers: [note('bell', 'A5', 0, 0.4), note('mallet', 'E6', 0.05, 0.25)],
  },
  {
    id: 'ui.page', gain: 0.9, ...ui, priority: 1, vary: { pitch: 1, gain: 0.15 }, reverb: 0.05,
    layers: [
      noise('pink', { type: 'bandpass', freq: 2200, to: 4200, time: 0.07, q: 0.9 }, { a: 0.012, d: 0.06 }, 0.4),
      burst('pink', 1800, 1, 0.04, 0.25, 0.055, 0.004),
    ],
  },
  // ------------------------------------------------------------------ inventory / drag and drop
  {
    // lifting an item out of a slot (drag start): a light wooden "tup" with a tiny upward lift
    id: 'ui.pick', gain: 0.5, ...ui, vary: { pitch: 0.6 }, reverb: 0.06,
    layers: [note({ type: 'wood', decay: 0.07 }, 'D5', 0, 0.45), tone('sine', 900, { a: 0.003, d: 0.05 }, 0.18, { sweep: { to: 1500, time: 0.04 } })],
  },
  {
    // setting an item down into a slot: lower, felted knock
    id: 'ui.drop', gain: 0.55, ...ui, vary: { pitch: 0.6 }, reverb: 0.06,
    layers: [note({ type: 'wood', decay: 0.08 }, 'A4', 0, 0.45), burst('pink', 700, 1, 0.04, 0.25, 0, 0.002)],
  },
  {
    // dragging across slots: a barely-there tick
    id: 'ui.drag', gain: 0.22, ...ui, priority: 1, throttle: 50, vary: { pitch: 0.8 }, reverb: 0.02,
    layers: [tone('sine', 1800, { a: 0.002, d: 0.018 }, 0.5)],
  },
  {
    // can't put that there: one soft low bonk (gentler than ui.error)
    id: 'ui.invalid', gain: 0.5, ...ui, vary: { pitch: 0.3 }, reverb: 0.05,
    layers: [note({ type: 'wood', decay: 0.1 }, 'D3', 0, 0.5), tone('triangle', 'F3', { a: 0.004, d: 0.12 }, 0.25, { filter: { type: 'lowpass', freq: 900 } })],
  },
  {
    // equipping a tool, ring or garment: cloth swish + two bright metal ticks
    id: 'ui.equip', gain: 0.55, ...ui, vary: { pitch: 0.4 }, reverb: 0.12,
    layers: [swish(900, 2400, 0.1, 0.35), note('mallet', 'A5', 0.06, 0.3), note('bell', 'E6', 0.09, 0.1)],
  },
  {
    // splitting a stack: two tiny clicks apart
    id: 'ui.split', gain: 0.45, ...ui, vary: { pitch: 0.5 }, reverb: 0.05,
    layers: [note({ type: 'wood', decay: 0.05 }, 'F#5', 0, 0.4), note({ type: 'wood', decay: 0.05 }, 'B5', 0.06, 0.35)],
  },
  {
    // auto-sort: a quick shuffle of paper and wood
    id: 'ui.sort', gain: 0.55, ...ui, vary: { pitch: 0.4 }, reverb: 0.06,
    layers: [
      burst('pink', 2400, 1, 0.03, 0.3, 0), burst('pink', 2000, 1, 0.03, 0.28, 0.05), burst('pink', 2700, 1, 0.03, 0.26, 0.1),
      note({ type: 'wood', decay: 0.06 }, 'D5', 0.15, 0.3), note({ type: 'wood', decay: 0.06 }, 'A5', 0.2, 0.3),
    ],
  },
  {
    // throwing an item away: crumple, then a soft drop into a bin
    id: 'ui.trash', gain: 0.6, ...ui, vary: { pitch: 0.6 }, reverb: 0.08,
    layers: [
      burst('pink', 1800, 0.8, 0.06, 0.3, 0, 0.01, { rate: 0.6 }), burst('pink', 2600, 0.8, 0.05, 0.22, 0.06, 0.01, { rate: 0.5 }),
      { kind: 'osc', wave: 'sine', freq: 180, sweep: { to: 90, time: 0.08 }, env: { a: 0.003, d: 0.1 }, gain: 0.45, at: 0.14 },
      burst('brown', 500, 0.8, 0.08, 0.35, 0.14),
    ],
  },
  { id: 'ui.toggle.on', gain: 0.45, ...ui, reverb: 0.08, layers: [...arp({ type: 'mallet', decay: 0.4 }, ['A5', 'D6'], 0.05, 0, { gain: 0.45 })] },
  { id: 'ui.toggle.off', gain: 0.42, ...ui, reverb: 0.08, layers: [...arp({ type: 'mallet', decay: 0.4 }, ['D6', 'A5'], 0.05, 0, { gain: 0.42 })] },
  {
    // slider step (callers pass pitch = 0.8 + value * 0.6)
    id: 'ui.slider', gain: 0.3, ...ui, priority: 1, throttle: 40, reverb: 0.03,
    layers: [tone('triangle', 'A5', { a: 0.002, d: 0.03 }, 0.5)],
  },
  {
    id: 'ui.scroll', gain: 0.22, ...ui, priority: 1, throttle: 70, vary: { pitch: 0.6 }, reverb: 0.02,
    layers: [burst('pink', 2600, 2, 0.02, 0.5, 0, 0.002)],
  },
  {
    // a bubble pop (cutscene cards, emotes, little reveals)
    id: 'ui.pop', gain: 0.45, ...ui, vary: { pitch: 1 }, reverb: 0.08,
    layers: [tone('sine', 420, { a: 0.002, d: 0.06 }, 0.55, { sweep: { to: 1250, time: 0.04 } }), burst('pink', 2200, 1.5, 0.02, 0.12, 0.02)],
  },
  {
    // a dialogue box opens: paper swoosh up + a wooden tick
    id: 'ui.say', gain: 0.45, ...ui, vary: { pitch: 0.4 }, reverb: 0.08,
    layers: [swish(800, 2200, 0.09, 0.3, 0, 1.1, { a: 0.03, d: 0.07 }), note({ type: 'wood', decay: 0.07 }, 'A5', 0.06, 0.3)],
  },
  {
    // next dialogue page / skip
    id: 'ui.advance', gain: 0.4, ...ui, vary: { pitch: 0.5 }, reverb: 0.05,
    layers: [burst('pink', 2500, 1, 0.04, 0.3, 0, 0.008), note({ type: 'mallet', decay: 0.25 }, 'D6', 0.02, 0.22)],
  },
  {
    id: 'ui.choice.move', gain: 0.3, ...ui, throttle: 50, vary: { pitch: 0.2 }, reverb: 0.04,
    layers: [note({ type: 'wood', decay: 0.05 }, 'E6', 0, 0.45)],
  },
  {
    id: 'ui.choice.confirm', gain: 0.5, ...ui, reverb: 0.15,
    layers: [...arp({ type: 'mallet', decay: 0.6 }, ['F#5', 'A5', 'D6'], 0.045, 0, { gain: 0.38 })],
  },
  {
    // the game saved: a soft closing of a book + warm two-note bell
    id: 'ui.save', gain: 0.5, ...ui, reverb: 0.25,
    layers: [burst('brown', 600, 0.8, 0.07, 0.4, 0, 0.004), note('bell', 'D6', 0.08, 0.22), note('bell', 'A6', 0.2, 0.16)],
  },
  {
    // a map or big sheet unfolding
    id: 'ui.unfold', gain: 0.55, ...ui, vary: { pitch: 0.5 }, reverb: 0.1,
    layers: [
      noise('pink', { type: 'bandpass', freq: 1500, to: 3200, time: 0.2, q: 0.8 }, { a: 0.04, d: 0.18 }, 0.35, { rate: 0.6 }),
      burst('pink', 1100, 1, 0.05, 0.3, 0.22, 0.004),
    ],
  },
  {
    // a text field gains a letter (name entry)
    id: 'ui.type', gain: 0.28, ...ui, priority: 1, throttle: 30, vary: { pitch: 1.2 }, reverb: 0.02,
    layers: [note({ type: 'wood', decay: 0.04 }, 'B5', 0, 0.45)],
  },
] satisfies SfxDef[]);
