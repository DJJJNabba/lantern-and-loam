import type { SfxDef, SfxLayer } from '@/core/schema/audio';
import { burst, D5, noise, note, PENTA, plip, semi, swish, thump, tone } from './_helpers';
import { mixSfx } from './_mix';

/**
 * Farming: harvest ladder, planting, crops, irrigation, scarecrows. Positional: pass { x, y, mapId }.
 * `harvest.pop.N` (N = 0..7) climbs D major pentatonic from D5 (the key of the day theme): consecutive harvests
 * play N = min(7, streak), so a row of crops becomes a little rising melody.
 */
const F: Pick<SfxDef, 'tags'> = { tags: ['world', 'farm'] };
const popLayers = (): SfxLayer[] => [
  tone('sine', 280, { a: 0.002, d: 0.09 }, 0.45, { sweep: { to: 900, time: 0.045 } }),
  burst('pink', 2600, 1, 0.05, 0.18, 0, 0.002),
];
const ladder: SfxDef[] = PENTA.slice(0, 8).map((s, i) => ({
  id: `harvest.pop.${i}`, gain: 0.6, priority: 2, maxVoices: 3, throttle: 20, vary: { pitch: 0.1 }, reverb: 0.15, tags: ['world', 'harvest'],
  layers: [...popLayers(), note('mallet', semi(D5, s), 0.02, 0.42), note('bell', semi(D5 * 2, s), 0.02, 0.06)],
}));

export default mixSfx([
  { id: 'harvest.pop', gain: 0.65, vary: { pitch: 1.5 }, reverb: 0.1, tags: ['world', 'harvest'], layers: popLayers() },
  ...ladder,
  {
    // a quality (silver/gold) harvest: sparkle on top of the pop
    id: 'harvest.quality', gain: 0.45, priority: 2, throttle: 40, vary: { pitch: 0.5 }, reverb: 0.3, tags: ['world', 'harvest'],
    layers: [note({ type: 'bell', decay: 1 }, 'A6', 0, 0.16), note({ type: 'bell', decay: 1 }, 'D7', 0.06, 0.12), swish(4000, 5500, 0.25, 0.05, 0, 1, { a: 0.05, d: 0.2 })],
  },
  {
    id: 'seed.plant', gain: 0.9, ...F, vary: { pitch: 1.5 }, reverb: 0.05,
    layers: [burst('brown', 850, 0.7, 0.06, 0.85, 0, 0.003), burst('brown', 750, 0.7, 0.06, 0.7, 0.08, 0.003), tone('sine', 2100, { a: 0.0015, d: 0.012 }, 0.08, { at: 0.01 })],
  },
  {
    // scattering fertilizer / soil amendment: a granular shake
    id: 'fertilizer.spread', gain: 0.6, ...F, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.05,
    layers: [
      noise('white', { type: 'bandpass', freq: 3000, q: 0.8 }, { a: 0.04, d: 0.1, s: 0.5, h: 0.1, r: 0.12 }, 0.12, { rate: 0.35 }),
      noise('brown', { type: 'lowpass', freq: 1200 }, { a: 0.04, d: 0.2 }, 0.3, { rate: 0.5 }),
    ],
  },
  {
    // a crop reaching harvest stage, seen on the morning walk
    id: 'crop.ready', gain: 0.35, ...F, priority: 1, throttle: 120, vary: { pitch: 1 }, reverb: 0.25,
    layers: [note({ type: 'bell', decay: 0.8 }, 'F#6', 0, 0.16), note({ type: 'mallet', decay: 0.4 }, 'B6', 0.05, 0.14)],
  },
  {
    // a crop dying (season change, no water): a dry crumple downward
    id: 'crop.wither', gain: 0.55, ...F, vary: { pitch: 1.5 }, reverb: 0.08,
    layers: [noise('pink', { type: 'bandpass', freq: 2400, to: 900, time: 0.3, q: 1 }, { a: 0.02, d: 0.3 }, 0.35, { rate: 0.5 }), thump(200, 90, 0.1, 0.25, 0.15)],
  },
  {
    // pulling weeds by hand: a fibrous rip and a soil puff
    id: 'weeds.pull', gain: 0.7, ...F, vary: { pitch: 1.5, gain: 0.1 }, reverb: 0.04,
    layers: [noise('pink', { type: 'bandpass', freq: 1600, to: 3000, time: 0.08, q: 1.2 }, { a: 0.01, d: 0.08 }, 0.45, { rate: 0.7 }), burst('brown', 600, 0.8, 0.07, 0.35, 0.06)],
  },
  {
    // the sickle through a weed patch: swish + leafy scatter
    id: 'weeds.cut', gain: 0.75, ...F, vary: { pitch: 2, gain: 0.12 }, reverb: 0.05,
    layers: [swish(1400, 3600, 0.1, 0.5, 0, 1.3, { a: 0.02, d: 0.08 }), burst('pink', 2200, 0.8, 0.12, 0.3, 0.05, 0.01, { rate: 0.6 })],
  },
  // ------------------------------------------------------------------ irrigation
  {
    // opening a flume gate: wooden slide + water starting to run
    id: 'flume.start', gain: 0.6, ...F, reverb: 0.15,
    layers: [
      note({ type: 'wood', decay: 0.12 }, 'D4', 0, 0.4),
      noise('pink', { type: 'bandpass', freq: 600, to: 1400, time: 0.6, q: 0.8 }, { a: 0.3, d: 0.3, s: 0.6, h: 0.2, r: 0.4 }, 0.4),
      plip(700, 0.4, 0.12), plip(900, 0.55, 0.1),
    ],
  },
  {
    // the running flume, re-triggered every second or so by the irrigation system: a short trickle
    id: 'flume.tick', gain: 0.4, ...F, priority: 0, throttle: 300, maxVoices: 3, vary: { pitch: 2, gain: 0.2 }, reverb: 0.12,
    layers: [
      noise('pink', { type: 'bandpass', freq: 1200, q: 1 }, { a: 0.15, d: 0.1, s: 0.6, h: 0.3, r: 0.4 }, 0.3),
      { ...plip(800, 0.15, 0.14), vary: { pitch: 5, at: 0.1 } }, { ...plip(1000, 0.45, 0.12), vary: { pitch: 5, at: 0.15 }, chance: 0.7 },
    ],
  },
  {
    id: 'flume.stop', gain: 0.55, ...F, reverb: 0.12,
    layers: [note({ type: 'wood', decay: 0.12 }, 'A3', 0, 0.4), noise('pink', { type: 'bandpass', freq: 1300, to: 500, time: 0.5, q: 0.8 }, { a: 0.01, d: 0.5 }, 0.3), plip(600, 0.3, 0.1)],
  },
  {
    // wading / working in a flooded paddy
    id: 'paddy.slosh', gain: 0.75, ...F, vary: { pitch: 1.5, gain: 0.15 }, reverb: 0.1,
    layers: [noise('pink', { type: 'bandpass', freq: 800, to: 450, time: 0.2, q: 1.2 }, { a: 0.03, d: 0.22 }, 0.6), burst('brown', 400, 0.8, 0.18, 0.4, 0.02), { ...plip(500, 0.12, 0.12, 1.8), chance: 0.6 }],
  },
  {
    // a paddy filling: a long gentle inflow
    id: 'paddy.flood', gain: 0.55, ...F, reverb: 0.15,
    layers: [noise('pink', { type: 'bandpass', freq: 500, to: 1100, time: 1.2, q: 0.8 }, { a: 0.5, d: 0.2, s: 0.7, h: 0.6, r: 0.8 }, 0.4), plip(500, 0.4, 0.1), plip(650, 0.9, 0.1), plip(560, 1.4, 0.08)],
  },
  {
    // a sprinkler pulse
    id: 'sprinkler.spray', gain: 0.5, ...F, priority: 0, throttle: 200, vary: { pitch: 1, gain: 0.1 }, reverb: 0.06,
    layers: [noise('pink', { type: 'bandpass', freq: 2800, q: 0.9 }, { a: 0.05, d: 0.1, s: 0.6, h: 0.3, r: 0.3 }, 0.25), burst('pink', 1200, 1, 0.08, 0.2, 0, 0.005)],
  },
  // ------------------------------------------------------------------ scarecrows and crows
  {
    id: 'crow.caw', gain: 0.4, tags: ['world', 'animal'], vary: { pitch: 1.5 }, reverb: 0.25,
    sequence: { steps: [0, -1], interval: 0.33, decay: 0.8 },
    layers: [
      tone('saw', 880, { a: 0.02, d: 0.08, s: 0.6, h: 0.08, r: 0.08 }, 0.35, { sweep: { to: 620, time: 0.2 }, vibrato: { rate: 32, depth: 45 }, drive: 0.3, filter: { type: 'bandpass', freq: 1300, q: 2.5 } }),
      burst('pink', 2000, 2, 0.15, 0.08, 0, 0.02),
    ],
  },
  {
    // a crow startled off the field (by a scarecrow or the player)
    id: 'crow.flee', gain: 0.5, tags: ['world', 'animal'], vary: { pitch: 1.5 }, reverb: 0.15,
    layers: [
      burst('pink', 1300, 1.3, 0.04, 0.4, 0, 0.004), burst('pink', 1400, 1.3, 0.04, 0.36, 0.07, 0.004), burst('pink', 1200, 1.3, 0.04, 0.3, 0.14, 0.004),
      tone('saw', 900, { a: 0.02, d: 0.12 }, 0.18, { at: 0.05, sweep: { to: 700, time: 0.12 }, vibrato: { rate: 30, depth: 40 }, filter: { type: 'bandpass', freq: 1300, q: 3 } }),
    ],
  },
  {
    // a scarecrow's hanging bell-charm in a gust (each scarecrow may chime when wind rises)
    id: 'scare.chime', gain: 0.5, tags: ['world', 'farm'], vary: { pitch: 0.5 }, reverb: 0.35, throttle: 400,
    layers: [
      note({ type: 'bell', decay: 1.4, bright: 0.3 }, 'A5', 0, 0.3, { vary: { at: 0.04 } }),
      { ...note({ type: 'bell', decay: 1.2, bright: 0.3 }, 'E6', 0.14, 0.22), vary: { at: 0.05 }, chance: 0.7 },
      { ...note({ type: 'wood', decay: 0.1 }, 'D5', 0.06, 0.2), chance: 0.6 },
    ],
  },
] satisfies SfxDef[]);
