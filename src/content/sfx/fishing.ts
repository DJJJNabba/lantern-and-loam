import type { SfxDef } from '@/core/schema/audio';
import { arp, burst, note, noise, plip, swish, thump, tone } from './_helpers';
import { mixSfx } from './_mix';

/**
 * Fishing. The minigame's own sounds are local; cast/plop/splash are positional at the bobber.
 *   fish.cast -> fish.plop -> (fish.nibble ...) -> fish.bite -> fish.reel (throttled ratchet; pass pitch 0.8..1.6
 *   from line tension) + fish.strain when tension is high -> fish.catch[.large|.legendary] | fish.snap | fish.escape
 * `tool.rod.cast`, `tool.reel`, `tool.bite` are the original ids and remain for existing callers; `fishing.splash|snap|
 * plop|catch` (the fishing system's ids) are aliases of the fish.* recipes.
 */
const FI: Pick<SfxDef, 'tags'> = { tags: ['fishing'] };

const defs = mixSfx([
  {
    id: 'tool.rod.cast', gain: 0.9, vary: { pitch: 1 }, reverb: 0.12, tags: ['tool', 'fishing'],
    layers: [
      swish(3000, 700, 0.32, 0.8, 0, 1.3, { a: 0.05, d: 0.26 }),
      tone('triangle', 1900, { a: 0.03, d: 0.08, s: 0.5, h: 0.15, r: 0.12 }, 0.07, { sweep: { to: 850, time: 0.35 }, vibrato: { rate: 40, depth: 25 } }),
      noise('pink', { type: 'bandpass', freq: 1300, to: 500, time: 0.12 }, { a: 0.004, d: 0.12 }, 0.55, { at: 0.55 }),
    ],
  },
  {
    id: 'tool.reel', gain: 0.6, priority: 0, throttle: 40, maxVoices: 2, vary: { pitch: 0.6 }, reverb: 0.02, tags: ['tool', 'fishing'],
    layers: [burst('pink', 3600, 3, 0.012, 0.4, 0, 0.001), tone('sine', 1900, { a: 0.0015, d: 0.015 }, 0.2)],
  },
  {
    id: 'tool.bite', gain: 0.9, priority: 2, vary: { pitch: 1 }, reverb: 0.15, tags: ['tool', 'fishing'],
    layers: [
      noise('pink', { type: 'bandpass', freq: 1500, to: 480, time: 0.18, q: 1.1 }, { a: 0.004, d: 0.2 }, 0.55),
      tone('sine', 380, { a: 0.002, d: 0.09 }, 0.3, { sweep: { to: 950, time: 0.07 } }),
      plip(1500, 0.09, 0.12, 1.7, 0.04), plip(1200, 0.16, 0.09, 1.7, 0.04),
    ],
  },
  // ------------------------------------------------------------------ the minigame
  { id: 'fish.cast', gain: 0.85, ...FI, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.1, layers: [swish(2800, 800, 0.3, 0.75, 0, 1.3, { a: 0.04, d: 0.26 }), tone('triangle', 1700, { a: 0.03, d: 0.2 }, 0.05, { sweep: { to: 800, time: 0.25 }, vibrato: { rate: 38, depth: 25 } })] },
  { id: 'fish.plop', gain: 0.6, ...FI, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.12, layers: [plip(320, 0, 0.45, 2.6, 0.07), noise('pink', { type: 'bandpass', freq: 1300, to: 600, time: 0.12, q: 1 }, { a: 0.003, d: 0.14 }, 0.35)] },
  { id: 'fish.nibble', gain: 0.4, ...FI, throttle: 150, vary: { pitch: 2, gain: 0.2 }, reverb: 0.1, layers: [plip(900, 0, 0.35, 1.6, 0.035), { ...plip(1100, 0.07, 0.2, 1.6, 0.03), chance: 0.6 }] },
  {
    // THE BITE: unmistakable but not shrill — a splash, a firm drum and a rising two-note call
    id: 'fish.bite', gain: 0.75, ...FI, priority: 3, reverb: 0.15, duck: { amount: 0.35, hold: 0.2 },
    layers: [
      noise('pink', { type: 'bandpass', freq: 1500, to: 500, time: 0.18, q: 1 }, { a: 0.003, d: 0.2 }, 0.55),
      thump(220, 110, 0.1, 0.4),
      note('perc', 'tek', 0, 0.35),
      note('mallet', 'A5', 0.03, 0.4), note('mallet', 'E6', 0.12, 0.42), note('bell', 'E7', 0.12, 0.05),
    ],
  },
  {
    // reel ratchet click: callers pass pitch from line tension (0.8 slack .. 1.6 near snapping)
    id: 'fish.reel', gain: 0.55, ...FI, priority: 1, throttle: 45, maxVoices: 3, vary: { pitch: 0.4 }, reverb: 0.02,
    layers: [burst('pink', 3000, 3, 0.014, 0.35, 0, 0.001), tone('triangle', 1500, { a: 0.0015, d: 0.02 }, 0.18)],
  },
  {
    // line under strain: a taut creak (re-trigger while tension is high)
    id: 'fish.strain', gain: 0.45, ...FI, throttle: 250, maxVoices: 2, vary: { pitch: 1, gain: 0.1 }, reverb: 0.05,
    layers: [tone('saw', 260, { a: 0.04, d: 0.05, s: 0.7, h: 0.15, r: 0.08 }, 0.22, { sweep: { ratio: 1.15, time: 0.25 }, vibrato: { rate: 27, depth: 30 }, filter: { type: 'bandpass', freq: 1400, q: 8 } })],
  },
  {
    // the line snaps: a twang dropping away + a slap of slack line on water
    id: 'fish.snap', gain: 0.6, ...FI, priority: 3, reverb: 0.15, duck: { amount: 0.3 },
    layers: [
      tone('triangle', 1300, { a: 0.0015, d: 0.25 }, 0.3, { sweep: { to: 260, time: 0.22 } }),
      note({ type: 'pluck', bright: 0.7, decay: 0.6 }, 'E5', 0, 0.3),
      burst('pink', 2600, 1.5, 0.03, 0.25, 0, 0.001),
      noise('pink', { type: 'bandpass', freq: 1200, to: 500, time: 0.15, q: 1 }, { a: 0.005, d: 0.15 }, 0.25, { at: 0.3 }),
    ],
  },
  { id: 'fish.slack', gain: 0.45, ...FI, throttle: 300, reverb: 0.06, layers: [noise('pink', { type: 'bandpass', freq: 1800, to: 700, time: 0.4, q: 1.5 }, { a: 0.05, d: 0.35 }, 0.3), tone('triangle', 500, { a: 0.03, d: 0.3 }, 0.06, { sweep: { to: 300, time: 0.3 } })] },
  {
    // the fish thrashing at the surface during the fight
    id: 'fish.splash', gain: 0.6, ...FI, throttle: 220, vary: { pitch: 2, gain: 0.15 }, reverb: 0.12,
    layers: [noise('pink', { type: 'bandpass', freq: 1700, to: 700, time: 0.15, q: 1 }, { a: 0.004, d: 0.18 }, 0.5), plip(450, 0.04, 0.18), { ...plip(700, 0.11, 0.12), chance: 0.7 }],
  },
  {
    id: 'fish.catch', gain: 0.55, ...FI, priority: 3, reverb: 0.25, duck: { amount: 0.5, hold: 0.3 }, tags: ['fishing', 'stinger'],
    layers: [plip(400, 0, 0.3, 2.2, 0.06), noise('pink', { type: 'bandpass', freq: 1500, to: 700, time: 0.15, q: 1 }, { a: 0.003, d: 0.15 }, 0.3), ...arp('mallet', ['D5', 'F#5', 'A5'], 0.08, 0.1, { gain: 0.4 })],
  },
  {
    id: 'fish.catch.large', gain: 0.55, ...FI, priority: 3, reverb: 0.3, duck: { amount: 0.65, hold: 0.5 }, tags: ['fishing', 'stinger'],
    layers: [
      noise('pink', { type: 'bandpass', freq: 1300, to: 600, time: 0.3, q: 0.9 }, { a: 0.004, d: 0.3 }, 0.35),
      ...arp('pluck', ['D5', 'A5', 'D6', 'F#6'], 0.09, 0.08, { gain: 0.4 }),
      note('bell', 'A6', 0.35, 0.14), note({ type: 'pad', attack: 0.15, release: 0.8 }, 'D4', 0.3, 0.2, { dur: 0.5 }),
    ],
  },
  {
    // a legendary fish: the valley holds its breath
    id: 'fish.catch.legendary', gain: 0.55, ...FI, priority: 3, reverb: 0.4, duck: { amount: 0.9, hold: 1.2 }, tags: ['fishing', 'stinger'],
    layers: [
      thump(160, 70, 0.3, 0.4),
      noise('pink', { type: 'bandpass', freq: 1200, to: 500, time: 0.5, q: 0.8 }, { a: 0.004, d: 0.5 }, 0.35),
      ...arp('pluck', ['A4', 'D5', 'E5', 'F#5', 'A5', 'D6'], 0.08, 0.1, { gain: 0.36 }),
      note({ type: 'flute', breath: 0.3 }, 'F#6', 0.6, 0.26, { dur: 0.5 }), note({ type: 'flute', breath: 0.3 }, 'A6', 1.1, 0.26, { dur: 0.9 }),
      note({ type: 'pad', attack: 0.4, release: 1.5 }, 'D4', 0.5, 0.22, { dur: 1.5 }), note({ type: 'pad', attack: 0.4, release: 1.5 }, 'A4', 0.5, 0.18, { dur: 1.5 }),
      note({ type: 'bell', decay: 3 }, 'D7', 1.1, 0.1), note({ type: 'bell', decay: 3 }, 'A6', 1.25, 0.08),
    ],
  },
  { id: 'fish.escape', gain: 0.5, ...FI, priority: 2, reverb: 0.2, layers: [noise('pink', { type: 'bandpass', freq: 1400, to: 600, time: 0.2, q: 1 }, { a: 0.004, d: 0.2 }, 0.35), ...arp('mallet', ['A5', 'F#5', 'D5'], 0.1, 0.08, { gain: 0.3 })] },
  {
    // fishing up a treasure chest
    id: 'fish.treasure', gain: 0.55, ...FI, priority: 3, reverb: 0.3, duck: { amount: 0.5 }, tags: ['fishing', 'stinger'],
    layers: [note('perc', 'clk', 0, 0.4), ...arp('bell', ['D6', 'F#6', 'A6', 'D7'], 0.07, 0.06, { gain: 0.2 }), plip(500, 0, 0.2)],
  },
] satisfies SfxDef[]);

/** Ids used by src/systems/fishing (same recipes as the fish.* set). */
const ALIASES: [string, string][] = [['fishing.splash', 'fish.splash'], ['fishing.snap', 'fish.snap'], ['fishing.plop', 'fish.plop'], ['fishing.catch', 'fish.catch']];
export default [...defs, ...ALIASES.map(([id, of]) => ({ ...defs.find((d) => d.id === of)!, id }))];
