import type { SfxDef } from '@/core/schema/audio';
import { arp, burst, note, swish, thump, tone } from './_helpers';
import { mixSfx } from './_mix';

/**
 * Rewards, money, notifications and stingers. All local (UI) sounds. Stingers duck the music so they read clearly
 * and are written in D major pentatonic so they sit on top of the day theme.
 */
const S: Pick<SfxDef, 'priority' | 'tags'> = { priority: 3, tags: ['stinger'] };
const coin = (n: string, at: number, g: number) => tone('triangle', n, { a: 0.002, d: 0.16 }, g, { at, fm: { ratio: 2, index: 0.6, decay: 0.05 }, vary: { pitch: 0.3 } });

export default mixSfx([
  // ------------------------------------------------------------------ money
  { id: 'coin.small', gain: 0.45, priority: 2, throttle: 40, vary: { pitch: 0.4 }, reverb: 0.12, tags: ['ui'], layers: [coin('A6', 0, 0.4)] },
  { id: 'coin.medium', gain: 0.45, priority: 2, throttle: 60, vary: { pitch: 0.3 }, reverb: 0.15, tags: ['ui'], layers: [coin('E6', 0, 0.38), coin('A6', 0.06, 0.36), coin('B6', 0.12, 0.3)] },
  {
    id: 'coin.large', gain: 0.45, priority: 3, throttle: 120, reverb: 0.22, duck: { amount: 0.3 }, tags: ['ui'],
    layers: [
      coin('D6', 0, 0.34), coin('F#6', 0.05, 0.32), coin('A6', 0.1, 0.32), coin('B6', 0.15, 0.3), coin('D7', 0.2, 0.26), coin('A6', 0.27, 0.22),
      burst('pink', 2600, 1.2, 0.18, 0.08, 0.02, 0.02), note('bell', 'D6', 0.2, 0.15),
    ],
  },
  {
    // buying: coins leave the purse, the goods thump onto the counter
    id: 'shop.buy', gain: 0.5, priority: 2, throttle: 80, vary: { pitch: 0.3 }, reverb: 0.12, tags: ['ui'],
    layers: [coin('B6', 0, 0.32), coin('E6', 0.05, 0.3), thump(170, 90, 0.08, 0.45, 0.12), burst('brown', 500, 0.8, 0.06, 0.3, 0.12)],
  },
  {
    // selling: a wooden till drawer + coins in
    id: 'shop.sell', gain: 0.5, priority: 2, throttle: 80, vary: { pitch: 0.3 }, reverb: 0.15, tags: ['ui'],
    layers: [note({ type: 'wood', decay: 0.08 }, 'D5', 0, 0.4), coin('A6', 0.08, 0.32), coin('D7', 0.14, 0.28), note('bell', 'A6', 0.14, 0.08)],
  },
  {
    // a shop or stall opens: a small brass door bell
    id: 'shop.bell', gain: 0.45, priority: 2, vary: { pitch: 0.3 }, reverb: 0.3, tags: ['ui'],
    layers: [note({ type: 'bell', decay: 1.2, bright: 0.6 }, 'A6', 0, 0.3), note({ type: 'bell', decay: 1, bright: 0.6 }, 'F#6', 0.09, 0.22), note({ type: 'bell', decay: 0.8 }, 'A6', 0.2, 0.12)],
  },
  // ------------------------------------------------------------------ getting things
  {
    id: 'item.get', gain: 0.5, priority: 2, throttle: 60, vary: { pitch: 0.3 }, reverb: 0.15, tags: ['ui'],
    layers: [tone('triangle', 600, { a: 0.003, d: 0.08 }, 0.3, { sweep: { to: 1200, time: 0.05 } }), ...arp('mallet', ['A5', 'D6'], 0.05, 0.02, { gain: 0.35 })],
  },
  {
    id: 'item.get.rare', gain: 0.5, ...S, reverb: 0.3, duck: { amount: 0.45 },
    layers: [
      ...arp('mallet', ['D6', 'F#6', 'A6', 'D7'], 0.055, 0, { gain: 0.32 }),
      ...arp({ type: 'bell', decay: 1.6 }, ['A6', 'D7'], 0.08, 0.2, { gain: 0.12 }),
      swish(3000, 5200, 0.4, 0.06, 0.05, 1, { a: 0.1, d: 0.35 }),
    ],
  },
  {
    // a key item: slower, grander, a held flute note
    id: 'item.get.key', gain: 0.5, ...S, reverb: 0.35, duck: { amount: 0.7, hold: 0.6 },
    layers: [
      ...arp('pluck', ['D5', 'A5', 'D6', 'E6'], 0.11, 0, { gain: 0.4 }),
      note({ type: 'flute', breath: 0.3 }, 'F#6', 0.42, 0.28, { dur: 0.8 }),
      note({ type: 'pad', attack: 0.3, release: 1 }, 'D4', 0.4, 0.22, { dur: 0.8 }),
      note({ type: 'pad', attack: 0.3, release: 1 }, 'A4', 0.4, 0.18, { dur: 0.8 }),
      note('bell', 'D7', 0.42, 0.1),
    ],
  },
  // ------------------------------------------------------------------ notifications
  { id: 'toast.good', gain: 0.42, priority: 2, reverb: 0.25, tags: ['ui'], layers: [note('mallet', 'A5', 0, 0.38), note('mallet', 'D6', 0.07, 0.32), note('bell', 'F#6', 0.07, 0.08)] },
  { id: 'toast.bad', gain: 0.45, priority: 2, reverb: 0.12, tags: ['ui'], layers: [note({ type: 'wood', decay: 0.12 }, 'E4', 0, 0.45), note({ type: 'mallet', decay: 0.5 }, 'C5', 0.09, 0.3)] },
  { id: 'toast.info', gain: 0.4, priority: 2, reverb: 0.2, tags: ['ui'], layers: [note('mallet', 'E6', 0, 0.35), note('bell', 'B6', 0.03, 0.06)] },
  {
    id: 'banner.in', gain: 0.5, priority: 2, reverb: 0.25, tags: ['ui'],
    layers: [swish(500, 2400, 0.3, 0.3, 0, 1, { a: 0.15, d: 0.2 }), note('pluck', 'D5', 0.22, 0.32), note('pluck', 'A5', 0.3, 0.28), note('bell', 'D6', 0.3, 0.08)],
  },
  { id: 'banner.out', gain: 0.45, priority: 2, reverb: 0.2, tags: ['ui'], layers: [swish(2400, 600, 0.3, 0.28, 0, 1, { a: 0.05, d: 0.28 })] },
  {
    id: 'quest.start', gain: 0.55, ...S, reverb: 0.3, duck: { amount: 0.5, hold: 0.3 },
    layers: [burst('pink', 1800, 0.9, 0.08, 0.2, 0, 0.02), ...arp('pluck', ['A4', 'D5', 'E5'], 0.1, 0.03, { gain: 0.4 }), note({ type: 'flute', breath: 0.35 }, 'A5', 0.3, 0.26, { dur: 0.4 })],
  },
  {
    // a quest counter ticked up (callers may raise pitch per step)
    id: 'quest.progress', gain: 0.45, priority: 2, throttle: 80, reverb: 0.2, tags: ['ui'],
    layers: [note('mallet', 'F#5', 0, 0.36), note('mallet', 'B5', 0.06, 0.3), note('bell', 'B6', 0.06, 0.06)],
  },
  {
    id: 'quest.done', gain: 0.6, ...S, reverb: 0.3, duck: { amount: 0.7, hold: 0.6 },
    layers: [
      ...arp('mallet', ['A5', 'B5', 'D6'], 0.11, 0, { gain: 0.45 }),
      note({ type: 'flute', breath: 0.3 }, 'D6', 0.22, 0.32, { dur: 0.7 }),
      note({ type: 'pad', attack: 0.2, release: 0.8 }, 'G4', 0.22, 0.25, { dur: 0.6 }),
      note({ type: 'pad', attack: 0.2, release: 0.8 }, 'D5', 0.22, 0.2, { dur: 0.6 }),
    ],
  },
  {
    // a letter in the mailbox: the little flag flips up + a two-note bell
    id: 'mail.arrive', gain: 0.5, priority: 2, reverb: 0.3, tags: ['ui'],
    layers: [note({ type: 'wood', decay: 0.06 }, 'A5', 0, 0.35), note('bell', 'D6', 0.1, 0.25), note('bell', 'A6', 0.24, 0.2)],
  },
  {
    // opening a letter: envelope tear + paper unfold
    id: 'mail.open', gain: 0.55, priority: 2, vary: { pitch: 0.4 }, reverb: 0.08, tags: ['ui'],
    layers: [
      { kind: 'noise', color: 'white', rate: 0.5, filter: { type: 'bandpass', freq: 2200, to: 3400, time: 0.12, q: 1.2 }, env: { a: 0.01, d: 0.12 }, gain: 0.2 },
      { kind: 'noise', color: 'pink', filter: { type: 'bandpass', freq: 1400, to: 2600, time: 0.18, q: 0.8 }, env: { a: 0.05, d: 0.15 }, gain: 0.3, at: 0.12 },
    ],
  },
  {
    id: 'level.up', gain: 0.6, ...S, reverb: 0.3, duck: { amount: 0.7, hold: 0.5 },
    layers: [
      ...arp('pluck', ['D5', 'F#5', 'A5', 'D6'], 0.085, 0, { gain: 0.45 }),
      ...arp('bell', ['D6', 'F#6', 'A6'], 0.0, 0.36, { gain: 0.14 }),
      note({ type: 'flute', breath: 0.35 }, 'A5', 0.34, 0.3, { dur: 0.6 }),
    ],
  },
  {
    // choosing a perk at a skill milestone: a firm, decided chord
    id: 'perk.choose', gain: 0.55, ...S, reverb: 0.3, duck: { amount: 0.5, hold: 0.3 },
    layers: [
      thump(220, 110, 0.12, 0.35), note('pluck', 'D5', 0, 0.35), note('pluck', 'A5', 0.012, 0.3), note('pluck', 'F#6', 0.024, 0.25),
      note('bell', 'D7', 0.05, 0.1),
    ],
  },
  {
    // a new recipe learned: page flip + bright little run
    id: 'recipe.new', gain: 0.5, ...S, priority: 2, reverb: 0.25, duck: { amount: 0.3 },
    layers: [burst('pink', 2400, 1, 0.06, 0.25, 0, 0.01), ...arp('mallet', ['E6', 'F#6', 'A6'], 0.06, 0.06, { gain: 0.32 }), note('bell', 'E7', 0.2, 0.06)],
  },
  {
    // an almanac / collection entry filled in: quill scratch + stamp + chime
    id: 'almanac.entry', gain: 0.5, priority: 2, reverb: 0.2, tags: ['ui'],
    layers: [
      { kind: 'noise', color: 'pink', filter: { type: 'bandpass', freq: 3000, to: 2200, time: 0.12, q: 2 }, env: { a: 0.02, d: 0.12 }, gain: 0.18 },
      thump(200, 120, 0.06, 0.4, 0.15), note({ type: 'wood', decay: 0.06 }, 'D5', 0.15, 0.3), note('bell', 'A6', 0.22, 0.14),
    ],
  },
  {
    id: 'achievement', gain: 0.55, ...S, reverb: 0.35, duck: { amount: 0.7, hold: 0.8 },
    layers: [
      ...arp('pluck', ['A4', 'D5', 'F#5', 'A5', 'D6'], 0.07, 0, { gain: 0.36 }),
      ...arp({ type: 'bell', decay: 2 }, ['D6', 'A6', 'D7'], 0.09, 0.35, { gain: 0.12 }),
      note({ type: 'pad', attack: 0.25, release: 1.2 }, 'D4', 0.3, 0.22, { dur: 0.9 }),
      note({ type: 'pad', attack: 0.25, release: 1.2 }, 'F#4', 0.3, 0.16, { dur: 0.9 }),
      note({ type: 'pad', attack: 0.25, release: 1.2 }, 'A4', 0.3, 0.16, { dur: 0.9 }),
    ],
  },
  // ------------------------------------------------------------------ hearts, energy, buffs
  {
    id: 'heart.up', gain: 0.55, ...S, reverb: 0.3, duck: { amount: 0.5 },
    layers: [...arp('mallet', ['E5', 'A5'], 0.12, 0, { gain: 0.45 }), note('bell', 'E6', 0.12, 0.15)],
  },
  { id: 'heart.down', gain: 0.45, priority: 2, reverb: 0.25, tags: ['ui'], layers: [...arp('mallet', ['A5', 'F#5', 'E5'], 0.13, 0, { gain: 0.36 })] },
  {
    id: 'energy.low', gain: 0.55, ...S, reverb: 0.2, duck: { amount: 0.4 },
    layers: [...arp('mallet', ['A4', 'E4'], 0.2, 0, { gain: 0.5 }), note({ type: 'pad', attack: 0.15, release: 0.5 }, 'A3', 0, 0.35, { dur: 0.4 })],
  },
  {
    // completely exhausted: a slow sigh downward
    id: 'energy.empty', gain: 0.5, ...S, reverb: 0.25, duck: { amount: 0.5 },
    layers: [
      { kind: 'noise', color: 'pink', filter: { type: 'bandpass', freq: 900, to: 400, time: 0.6, q: 1 }, env: { a: 0.15, d: 0.5 }, gain: 0.3 },
      ...arp('mallet', ['E5', 'B4', 'A4'], 0.18, 0.05, { gain: 0.36 }),
    ],
  },
  {
    // eating something restorative: a warm rising sparkle
    id: 'energy.restore', gain: 0.45, priority: 2, throttle: 150, reverb: 0.25, tags: ['ui'],
    layers: [tone('sine', 300, { a: 0.05, d: 0.3 }, 0.25, { sweep: { to: 600, time: 0.3 } }), ...arp('mallet', ['D6', 'E6', 'A6'], 0.06, 0.1, { gain: 0.22 })],
  },
  { id: 'buff.gain', gain: 0.45, priority: 2, reverb: 0.3, tags: ['ui'], layers: [swish(800, 3000, 0.35, 0.18, 0, 1.2, { a: 0.12, d: 0.25 }), note('bell', 'A6', 0.15, 0.18), note('bell', 'E7', 0.25, 0.08)] },
  { id: 'buff.end', gain: 0.4, priority: 2, reverb: 0.25, tags: ['ui'], layers: [swish(2600, 700, 0.35, 0.16, 0, 1.2, { a: 0.05, d: 0.3 }), note('bell', 'E6', 0.05, 0.12)] },
  // ------------------------------------------------------------------ the day cycle (ids used by src/systems/day)
  {
    id: 'day.sleep', gain: 0.55, ...S, reverb: 0.4, duck: { amount: 0.85, hold: 1 },
    layers: [
      ...arp('mallet', ['D6', 'A5', 'F#5', 'D5'], 0.26, 0, { gain: 0.4 }),
      note({ type: 'pad', attack: 0.5, release: 1.5 }, 'D4', 0, 0.3, { dur: 1 }),
      note({ type: 'pad', attack: 0.5, release: 1.5 }, 'A4', 0, 0.22, { dur: 1 }),
    ],
  },
  {
    // one coin landing on the day's tally (callers raise pitch per tick)
    id: 'day.tick', gain: 0.4, priority: 2, throttle: 28, maxVoices: 6, vary: { pitch: 0.25 }, reverb: 0.12, tags: ['ui'],
    layers: [tone('triangle', 'A6', { a: 0.0015, d: 0.07 }, 0.35, { fm: { ratio: 3.01, index: 0.9, decay: 0.03 } }), burst('pink', 4200, 1.5, 0.012, 0.05, 0, 0.001)],
  },
  {
    // the day's total lands
    id: 'day.flourish', gain: 0.55, ...S, reverb: 0.35, echo: { time: 0.16, feedback: 0.2, mix: 0.2 }, duck: { amount: 0.4 },
    layers: [
      ...arp('bell', ['A5', 'B5', 'D6', 'A6'], 0.07, 0, { gain: 0.3 }),
      note('mallet', 'D5', 0.21, 0.28), note('mallet', 'A5', 0.21, 0.22),
      tone('triangle', 'A6', { a: 0.004, d: 0.6 }, 0.1, { at: 0.21, fm: { ratio: 2, index: 0.5, decay: 0.2 } }),
    ],
  },
  {
    // the shipping crate lid + an item dropping in (positional when played at the crate)
    id: 'day.crate', gain: 0.6, priority: 2, throttle: 60, vary: { pitch: 0.6 }, reverb: 0.1, tags: ['world'],
    layers: [note('wood', 'D4', 0, 0.55), burst('pink', 900, 1.4, 0.05, 0.3, 0, 0.002), note('wood', 'A4', 0.09, 0.35)],
  },
  {
    // collapsing from exhaustion or staying up too late
    id: 'day.thud', gain: 0.75, ...S, reverb: 0.15,
    layers: [thump(110, 45, 0.28, 0.7), burst('brown', 400, 0.7, 0.12, 0.4)],
  },
  {
    // morning: dawn chime
    id: 'day.morning', gain: 0.45, ...S, priority: 2, reverb: 0.4, echo: { time: 0.22, feedback: 0.25, mix: 0.2 },
    layers: [note('mallet', 'D5', 0, 0.35), note('mallet', 'A5', 0.12, 0.3), note('mallet', 'F#5', 0.24, 0.3), note('bell', 'D7', 0.36, 0.08)],
  },
  {
    // it's getting late: low yawn
    id: 'day.late', gain: 0.4, ...S, priority: 2, reverb: 0.35,
    layers: [note({ type: 'pad', attack: 0.15, release: 0.8 }, 'A3', 0, 0.3, { dur: 0.4 }), note({ type: 'pad', attack: 0.15, release: 0.8 }, 'E3', 0.25, 0.28, { dur: 0.45 })],
  },
] satisfies SfxDef[]);
