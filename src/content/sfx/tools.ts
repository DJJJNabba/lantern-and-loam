import type { SfxDef, SfxLayer } from '@/core/schema/audio';
import { burst, note, noise, plip, swish, thump, tone } from './_helpers';
import { mixSfx } from './_mix';

/**
 * Tool impacts: punchy but round, and never the same hit twice (GDD §14). The base ids (`tool.axe`, `tool.pick`)
 * randomise between three bodies on their own (layer `chance`); `tool.axe.1..3` / `tool.pick.1..3` are the fixed
 * variants for callers that want to cycle them. Tool sounds are positional: pass { x, y, mapId }.
 */
const T: Pick<SfxDef, 'tags'> = { tags: ['tool'] };

/** Wood chop: a thump + bark crack + a pitched wooden knock (the knock's note differs per variant). */
const chop = (knock: string, crack: number): SfxLayer[] => [
  thump(190, 85, 0.09, 0.6),
  burst('pink', crack, 1.3, 0.06, 0.45, 0, 0.0015, { drive: 0.25 }),
  note({ type: 'wood', decay: 0.16 }, knock, 0, 0.35),
];
/** Pick on rock: FM clink + grit + thump. */
const clink = (f: number, grit: number): SfxLayer[] => [
  tone('sine', f, { a: 0.0015, d: 0.16 }, 0.3, { fm: { ratio: 2.71, index: 1.8, decay: 0.06 } }),
  burst('pink', grit, 1.6, 0.03, 0.32, 0, 0.0015),
  thump(160, 95, 0.06, 0.5),
];

export default mixSfx([
  // ------------------------------------------------------------------ hoe and watering
  {
    // hoe into soil (the till itself)
    id: 'tool.hoe', gain: 0.75, ...T, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.06,
    layers: [thump(125, 55, 0.11, 0.6), burst('brown', 800, 0.7, 0.12, 0.6, 0, 0.002), burst('pink', 2100, 0.9, 0.09, 0.22, 0.03, 0.004)],
  },
  {
    // hoe into turf: a fibrous rip before the soil
    id: 'tool.hoe.grass', gain: 0.75, ...T, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.06,
    layers: [
      thump(120, 60, 0.1, 0.5),
      noise('pink', { type: 'bandpass', freq: 1800, to: 3200, time: 0.08, q: 1 }, { a: 0.004, d: 0.1 }, 0.4, { rate: 0.7 }),
      burst('brown', 700, 0.7, 0.1, 0.45, 0.02),
    ],
  },
  {
    // hoe hits stone or a hard path: a dull jarring clank, no dig
    id: 'tool.hoe.stone', gain: 0.7, ...T, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.08,
    layers: [tone('sine', 820, { a: 0.0015, d: 0.09 }, 0.22, { fm: { ratio: 1.41, index: 1.2, decay: 0.04 } }), thump(150, 90, 0.07, 0.5), burst('pink', 1500, 1.8, 0.03, 0.3, 0, 0.0015)],
  },
  {
    // soil settling into a furrow after the hoe (quiet tail, layered under tool.hoe by callers that want it)
    id: 'tool.till', gain: 0.6, ...T, vary: { pitch: 2, gain: 0.15 }, reverb: 0.04,
    layers: [burst('brown', 900, 0.8, 0.06, 0.5, 0, 0.006, { rate: 0.6 }), burst('brown', 1100, 0.8, 0.05, 0.35, 0.07, 0.006, { rate: 0.5 }), burst('pink', 2400, 1, 0.03, 0.12, 0.09, 0.004)],
  },
  {
    id: 'tool.water', gain: 0.95, ...T, vary: { pitch: 1 }, reverb: 0.1,
    layers: [
      noise('pink', { type: 'bandpass', freq: 900, to: 1900, time: 0.45, q: 1.4 }, { a: 0.06, d: 0.1, s: 0.6, h: 0.22, r: 0.22 }, 0.45),
      noise('pink', { type: 'bandpass', freq: 3600, q: 1 }, { a: 0.08, d: 0.1, s: 0.5, h: 0.2, r: 0.2 }, 0.08),
      { ...plip(800, 0.12, 0.14), vary: { pitch: 4 } }, { ...plip(700, 0.24, 0.12), vary: { pitch: 4 } }, { ...plip(900, 0.37, 0.1), vary: { pitch: 4 }, chance: 0.7 },
    ],
  },
  {
    // can is empty: a dry hollow rattle + one last drip
    id: 'tool.water.empty', gain: 0.6, ...T, vary: { pitch: 0.8 }, reverb: 0.08,
    layers: [note({ type: 'wood', decay: 0.1 }, 'A3', 0, 0.35), tone('sine', 420, { a: 0.002, d: 0.12 }, 0.2, { fm: { ratio: 1.5, index: 0.8, decay: 0.06 } }), plip(1100, 0.16, 0.12)],
  },
  {
    // refilling the can at water: a rising glug as it fills
    id: 'tool.water.refill', gain: 0.6, ...T, reverb: 0.12,
    sequence: { steps: [0, 2, 4, 5, 7, 9], interval: 0.09, decay: 0.95 },
    layers: [plip(260, 0, 0.35, 2.4, 0.06), burst('pink', 700, 1, 0.08, 0.2, 0, 0.01)],
  },
  // ------------------------------------------------------------------ axe and trees
  {
    id: 'tool.axe', gain: 0.75, ...T, vary: { pitch: 1.2, gain: 0.1 }, reverb: 0.1,
    layers: [
      thump(190, 85, 0.09, 0.6),
      burst('pink', 1700, 1.3, 0.06, 0.45, 0, 0.0015, { drive: 0.25 }),
      { ...note({ type: 'wood', decay: 0.16 }, 'D4', 0, 0.35), chance: 0.4 },
      { ...note({ type: 'wood', decay: 0.18 }, 'A3', 0, 0.35), chance: 0.4 },
      { ...note({ type: 'wood', decay: 0.14 }, 'E4', 0, 0.3), chance: 0.4 },
      { ...burst('pink', 2600, 1.5, 0.04, 0.15, 0.03), chance: 0.5 },
    ],
  },
  { id: 'tool.axe.1', gain: 0.75, ...T, vary: { pitch: 1, gain: 0.1 }, reverb: 0.1, layers: chop('D4', 1700) },
  { id: 'tool.axe.2', gain: 0.75, ...T, vary: { pitch: 1, gain: 0.1 }, reverb: 0.1, layers: chop('A3', 1450) },
  { id: 'tool.axe.3', gain: 0.75, ...T, vary: { pitch: 1, gain: 0.1 }, reverb: 0.1, layers: chop('E4', 2000) },
  {
    // axe on a stump, sapling or log end: shorter, duller
    id: 'tool.axe.soft', gain: 0.7, ...T, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.06,
    layers: [thump(150, 80, 0.07, 0.55), burst('brown', 900, 1, 0.05, 0.4, 0, 0.0015), note({ type: 'wood', decay: 0.08 }, 'B3', 0, 0.3)],
  },
  {
    // the final blow: crack, creak, rush of leaves, ground thump (the whole fall in one sound)
    id: 'tool.axe.final', gain: 0.6, ...T, vary: { pitch: 0.8 }, reverb: 0.2, duck: { amount: 0.3, hold: 0.2 }, priority: 2,
    layers: [
      thump(170, 70, 0.1, 0.6),
      burst('pink', 1500, 1.1, 0.08, 0.5, 0, 0.0015, { drive: 0.3 }),
      tone('saw', 120, { a: 0.05, d: 0.1, s: 0.6, h: 0.15, r: 0.12 }, 0.16, { at: 0.08, sweep: { to: 95, time: 0.35 }, vibrato: { rate: 23, depth: 35 }, filter: { type: 'bandpass', freq: 800, q: 5 } }),
      swish(2200, 900, 0.5, 0.35, 0.3, 0.7, { a: 0.15, d: 0.4 }),
      thump(75, 38, 0.4, 0.7, 0.78),
      burst('brown', 450, 0.7, 0.5, 0.55, 0.78, 0.004),
    ],
  },
  {
    // the trunk groaning before it goes (standalone)
    id: 'tree.creak', gain: 0.55, tags: ['world'], vary: { pitch: 1.5 }, reverb: 0.2,
    layers: [
      tone('saw', 110, { a: 0.08, d: 0.1, s: 0.7, h: 0.35, r: 0.2 }, 0.2, { sweep: { to: 85, time: 0.6 }, vibrato: { rate: 19, depth: 40 }, filter: { type: 'bandpass', freq: 700, q: 6 } }),
      tone('saw', 160, { a: 0.1, d: 0.1, s: 0.5, h: 0.2, r: 0.15 }, 0.1, { at: 0.2, sweep: { to: 130, time: 0.4 }, vibrato: { rate: 27, depth: 30 }, filter: { type: 'bandpass', freq: 1100, q: 7 } }),
    ],
  },
  {
    // the crown sweeping through the air as it topples
    id: 'tree.fall', gain: 0.6, tags: ['world'], vary: { pitch: 1 }, reverb: 0.25, priority: 2,
    layers: [swish(2600, 700, 0.8, 0.45, 0, 0.7, { a: 0.3, d: 0.5 }), burst('pink', 1600, 0.6, 0.4, 0.2, 0.3, 0.1, { rate: 0.6 })],
  },
  {
    id: 'tree.thud', gain: 0.8, tags: ['world'], vary: { pitch: 0.8 }, reverb: 0.22, priority: 2, duck: { amount: 0.25, hold: 0.15 },
    layers: [thump(70, 36, 0.45, 0.75), burst('brown', 380, 0.7, 0.5, 0.55, 0, 0.004), swish(1800, 700, 0.4, 0.25, 0.02, 0.7, { a: 0.01, d: 0.4 })],
  },
  {
    // shaking a fruit tree: leaf rustle + a couple of soft fruit drops
    id: 'tree.shake', gain: 0.6, tags: ['world'], vary: { pitch: 1.5 }, reverb: 0.08,
    layers: [
      noise('pink', { type: 'bandpass', freq: 2600, to: 1600, time: 0.4, q: 0.8 }, { a: 0.03, d: 0.12, s: 0.5, h: 0.15, r: 0.2 }, 0.5),
      { ...thump(220, 120, 0.06, 0.35, 0.3), chance: 0.8 }, { ...thump(260, 140, 0.05, 0.3, 0.42), chance: 0.6 },
    ],
  },
  // ------------------------------------------------------------------ pickaxe
  {
    id: 'tool.pick', gain: 0.65, ...T, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.15,
    layers: [
      { ...tone('sine', 1250, { a: 0.0015, d: 0.16 }, 0.3, { fm: { ratio: 2.71, index: 1.8, decay: 0.06 } }), chance: 0.5 },
      { ...tone('sine', 1100, { a: 0.0015, d: 0.14 }, 0.3, { fm: { ratio: 2.41, index: 1.6, decay: 0.05 } }), chance: 0.5 },
      burst('pink', 3000, 1.6, 0.03, 0.32, 0, 0.0015),
      thump(160, 95, 0.06, 0.5),
      { ...burst('pink', 2000, 1.2, 0.05, 0.12, 0.03, 0.004, { rate: 0.5 }), chance: 0.5 },
    ],
  },
  { id: 'tool.pick.1', gain: 0.65, ...T, vary: { pitch: 1, gain: 0.1 }, reverb: 0.15, layers: clink(1250, 3000) },
  { id: 'tool.pick.2', gain: 0.65, ...T, vary: { pitch: 1, gain: 0.1 }, reverb: 0.15, layers: clink(1050, 2600) },
  { id: 'tool.pick.3', gain: 0.65, ...T, vary: { pitch: 1, gain: 0.1 }, reverb: 0.15, layers: clink(1420, 3300) },
  {
    // hitting an ore vein: the rock answers with a bright metallic ping
    id: 'tool.pick.ore', gain: 0.6, ...T, vary: { pitch: 1 }, reverb: 0.22,
    layers: [...clink(1250, 3000), note({ type: 'bell', decay: 0.9, bright: 0.4 }, 'A6', 0.01, 0.16)],
  },
  {
    // a gem node: glassy sparkle on top of the hit
    id: 'tool.pick.gem', gain: 0.55, ...T, vary: { pitch: 0.8 }, reverb: 0.3,
    layers: [...clink(1250, 3000), note({ type: 'bell', decay: 1.2 }, 'E7', 0.03, 0.08), note({ type: 'bell', decay: 1.2 }, 'B6', 0.08, 0.08)],
  },
  {
    id: 'tool.pick.break', gain: 0.6, ...T, vary: { pitch: 1 }, reverb: 0.2, priority: 2,
    layers: [
      thump(115, 55, 0.17, 0.6),
      burst('pink', 1800, 1, 0.1, 0.45, 0, 0.0015, { drive: 0.3 }),
      burst('brown', 650, 0.7, 0.26, 0.5, 0.04, 0.01),
      burst('pink', 3000, 1.2, 0.18, 0.18, 0.06, 0.01, { rate: 0.5 }),
      burst('pink', 2500, 1.5, 0.12, 0.12, 0.16, 0.005, { rate: 0.4 }),
    ],
  },
  // ------------------------------------------------------------------ sickle, swings, charge
  {
    id: 'tool.sickle', gain: 0.95, ...T, vary: { pitch: 2, gain: 0.15 }, reverb: 0.05,
    layers: [swish(1400, 4200, 0.11, 0.7, 0, 1.4, { a: 0.035, d: 0.09 }), burst('pink', 4000, 1, 0.05, 0.25, 0.06)],
  },
  {
    // a generic tool swing through air (no target)
    id: 'tool.swing', gain: 0.8, ...T, priority: 0, vary: { pitch: 2, gain: 0.15 }, reverb: 0.03,
    layers: [swish(600, 1800, 0.14, 0.6, 0, 1.3, { a: 0.05, d: 0.1 })],
  },
  {
    // charging a tool (callers pass pitch 1 + level * 0.12)
    id: 'tool.charge', gain: 0.45, ...T, priority: 2, throttle: 80, reverb: 0.1,
    layers: [note({ type: 'mallet', decay: 0.3 }, 'A5', 0, 0.35), tone('sine', 440, { a: 0.03, d: 0.15 }, 0.12, { sweep: { to: 880, time: 0.15 } })],
  },
  {
    id: 'tool.charge.full', gain: 0.45, ...T, priority: 2, reverb: 0.2,
    layers: [note('mallet', 'D6', 0, 0.35), note('bell', 'A6', 0.02, 0.15), swish(2000, 4000, 0.2, 0.08, 0, 1, { a: 0.05, d: 0.15 })],
  },
  // ------------------------------------------------------------------ ranching tools
  {
    // shears through wool: two soft snips
    id: 'tool.shears', gain: 0.6, ...T, vary: { pitch: 1.2 }, reverb: 0.05,
    layers: [burst('pink', 3600, 2, 0.04, 0.3, 0, 0.004), tone('sine', 2400, { a: 0.002, d: 0.03 }, 0.08), burst('pink', 3300, 2, 0.04, 0.28, 0.13, 0.004), tone('sine', 2200, { a: 0.002, d: 0.03 }, 0.07, { at: 0.13 })],
  },
  {
    // milk pail: squirts into a tin bucket
    id: 'tool.pail', gain: 0.6, ...T, vary: { pitch: 1 }, reverb: 0.12,
    layers: [
      noise('pink', { type: 'bandpass', freq: 2400, to: 1400, time: 0.12, q: 2 }, { a: 0.01, d: 0.12 }, 0.35),
      noise('pink', { type: 'bandpass', freq: 2200, to: 1300, time: 0.12, q: 2 }, { a: 0.01, d: 0.12 }, 0.3, { at: 0.22 }),
      tone('sine', 900, { a: 0.003, d: 0.25 }, 0.06, { fm: { ratio: 2.3, index: 0.6, decay: 0.1 } }),
    ],
  },
  {
    // grooming brush strokes
    id: 'tool.brush', gain: 0.6, ...T, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.04,
    layers: [swish(1800, 2800, 0.16, 0.4, 0, 1, { a: 0.04, d: 0.14 }), swish(2600, 1900, 0.16, 0.35, 0.18, 1, { a: 0.04, d: 0.14 })],
  },
  {
    // the bug net (also played by resources as res.net)
    id: 'tool.net', gain: 0.6, ...T, vary: { pitch: 1 }, reverb: 0.06,
    layers: [swish(1200, 3800, 0.14, 0.5, 0, 1.2, { a: 0.03, d: 0.1 })],
  },
] satisfies SfxDef[]);
