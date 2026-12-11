import type { AmbienceBed, AmbienceDef, AmbienceEvent } from '@/core/schema/audio';
import { mixAmb } from '../sfx/_mix';

/**
 * Place beds: indoors (rain on the roof, forge, teahouse, inn), the Hollow Stair biomes and the festival crowd.
 * Cave beds by biome flavour (suggested mapping for the depths system / BiomeDef):
 *   root_cellars cave.earthy · drip_galleries cave.wet · lantern_vaults cave.stone · mistglass_seams cave.crystal
 *   ember_roots cave.ember · sleeping_deep cave.deep        (`cave.drips` stays the generic default)
 */

/** Indistinct talk: speech-band noise with syllable-rate wobble, plus far voice-like blips. */
const murmur = (level: number, centre = 600): AmbienceBed[] => [
  { color: 'pink', gain: level, filter: { type: 'bandpass', freq: centre, q: 1.2 }, width: 0.8,
    lfo: [{ target: 'gain', rate: 3.7, depth: 0.5 }, { target: 'gain', rate: 0.23, depth: 0.4 }, { target: 'freq', rate: 2.9, depth: centre * 0.3 }] },
  { color: 'pink', gain: level * 0.5, filter: { type: 'bandpass', freq: centre * 2.1, q: 1.6 }, width: 0.8,
    lfo: [{ target: 'gain', rate: 4.3, depth: 0.6 }, { target: 'freq', rate: 3.3, depth: centre * 0.5 }] },
];
const voices = (rate: number, gain: number): AmbienceEvent => ({
  rate, gain: [gain * 0.4, gain], pitch: [-5, 7], pan: [-0.8, 0.8], phrase: { count: [2, 6], gap: [0.09, 0.16], step: [-2, 2] },
  sfx: { reverb: 0.3, layers: [{ kind: 'osc', wave: 'saw', freq: 200, filter: { type: 'bandpass', freq: 800, q: 3 }, env: { a: 0.02, d: 0.08 }, gain: 0.25, vary: { pitch: 3 } }] },
});
const drip = (freq: number, rate: number, gain: number, reverb = 0.6): AmbienceEvent => ({
  rate, gain: [gain * 0.35, gain], pitch: [-5, 7], pan: [-0.8, 0.8],
  sfx: { reverb, layers: [{ kind: 'osc', wave: 'sine', freq, sweep: { ratio: 1.8, time: 0.03 }, env: { a: 0.002, d: 0.05 }, gain: 0.5 }] },
});
const rumble = (gain: number, cut = 200): AmbienceBed => ({ color: 'brown', gain, filter: { type: 'lowpass', freq: cut }, width: 0.3, lfo: [{ target: 'gain', rate: 0.05, depth: 0.5 }, { target: 'gain', rate: 0.017, depth: 0.4 }] });

export default mixAmb([
  // ------------------------------------------------------------------ indoors
  {
    // rain heard from inside: a soft roof patter and gutter drips
    id: 'rain.roof', gain: 0.6, tags: ['weather', 'indoor'],
    beds: [
      { color: 'pink', gain: 0.3, filter: { type: 'bandpass', freq: 1300, q: 0.5 }, filter2: { type: 'lowpass', freq: 3500 }, width: 0.8, lfo: [{ target: 'gain', rate: 0.13, depth: 0.2 }] },
      { color: 'brown', gain: 0.2, filter: { type: 'lowpass', freq: 300 } },
    ],
    events: [
      { rate: 9, gain: [0.1, 0.35], pitch: [-6, 6], pan: [-0.9, 0.9],
        sfx: { reverb: 0.05, layers: [{ kind: 'noise', color: 'pink', filter: { type: 'bandpass', freq: 2000, q: 2 }, env: { a: 0.001, d: 0.012 }, gain: 0.4 }] } },
      drip(900, 0.6, 0.3, 0.2),
    ],
  },
  {
    // the smithy: fire roar, the bellows, an anvil now and then
    id: 'forge', gain: 0.6, tags: ['indoor', 'village'],
    beds: [
      { color: 'brown', gain: 0.45, filter: { type: 'lowpass', freq: 500 }, width: 0.3, lfo: [{ target: 'gain', rate: 0.6, depth: 0.35 }, { target: 'gain', rate: 0.19, depth: 0.3 }] },
      { color: 'pink', gain: 0.08, filter: { type: 'bandpass', freq: 900, q: 0.8 } },
    ],
    events: [
      { rate: 2.5, gain: [0.2, 0.6], pitch: [-8, 8], pan: [-0.4, 0.4], phrase: { count: [1, 4], gap: [0.01, 0.06] },
        sfx: { reverb: 0.05, layers: [{ kind: 'noise', color: 'pink', drive: 0.5, filter: { type: 'bandpass', freq: 2800, q: 1.5 }, env: { a: 0.0015, d: 0.008 }, gain: 0.5 }] } },
      { rate: 0.12, gain: [0.3, 0.6], pitch: [-1, 1], pan: [-0.5, 0.5], phrase: { count: [2, 5], gap: [0.38, 0.5] }, sfx: 'forge.hammer' },
      { rate: 0.05, gain: [0.4, 0.7], pitch: [-1, 1], pan: [-0.3, 0.3], sfx: 'forge.bellows' },
    ],
  },
  {
    // the teahouse: quiet talk, cups set down, the kettle
    id: 'teahouse', gain: 0.6, tags: ['indoor', 'village'],
    beds: [...murmur(0.12, 520), { color: 'pink', gain: 0.04, filter: { type: 'bandpass', freq: 2000, q: 0.8 }, lfo: [{ target: 'gain', rate: 0.05, depth: 0.8 }] }],
    events: [
      voices(0.25, 0.4),
      { rate: 0.3, gain: [0.2, 0.5], pick: [0, 2, 4, 7, 9], pan: [-0.7, 0.7],
        sfx: { reverb: 0.2, layers: [{ kind: 'osc', wave: 'sine', freq: 1760, fm: { ratio: 2.32, index: 0.5, decay: 0.03 }, env: { a: 0.002, d: 0.12 }, gain: 0.3 }] } },
      { rate: 0.03, gain: [0.3, 0.5], pan: [-0.4, 0.4], sfx: 'tea.pour' },
    ],
  },
  {
    // the inn: livelier talk, mugs, a laugh, the hearth
    id: 'inn', gain: 0.6, tags: ['indoor', 'village'],
    beds: murmur(0.18, 620),
    events: [
      voices(0.5, 0.5),
      { rate: 0.35, gain: [0.25, 0.6], pitch: [-3, 3], pan: [-0.8, 0.8], sfx: { reverb: 0.15, layers: [{ kind: 'note', inst: { type: 'wood', decay: 0.12 }, note: 'D3', gain: 0.5 }] } },
      // a laugh: a short falling run of voice blips
      { rate: 0.05, gain: [0.3, 0.5], pitch: [-2, 4], pan: [-0.7, 0.7], phrase: { count: [4, 6], gap: [0.09, 0.11], step: [-1, 0] },
        sfx: { reverb: 0.3, layers: [{ kind: 'osc', wave: 'saw', freq: 330, filter: { type: 'bandpass', freq: 1000, q: 3 }, env: { a: 0.01, d: 0.06 }, gain: 0.3 }] } },
    ],
  },
  {
    // a festival crowd: many voices, footsteps, a stall bell
    id: 'festival', gain: 0.6, tags: ['village', 'festival'],
    beds: [...murmur(0.22, 650), { color: 'brown', gain: 0.1, filter: { type: 'lowpass', freq: 300 } }],
    events: [
      voices(1.2, 0.5),
      { rate: 0.08, gain: [0.3, 0.5], pan: [-0.8, 0.8], sfx: 'bell.hand' },
      { rate: 0.04, gain: [0.3, 0.6], pan: [-0.6, 0.6], sfx: 'festival.clap' },
    ],
  },
  // ------------------------------------------------------------------ the Hollow Stair, by biome
  {
    // root cellars: soft earth, close walls, roots creaking
    id: 'cave.earthy', gain: 0.65, reverb: 0.45, tags: ['cave'],
    beds: [rumble(0.16, 220), { color: 'pink', gain: 0.03, filter: { type: 'bandpass', freq: 700, q: 1 }, lfo: [{ target: 'gain', rate: 0.07, depth: 0.7 }] }],
    events: [
      drip(1100, 0.3, 0.4, 0.4),
      { rate: 0.12, gain: [0.2, 0.5], pitch: [-6, 6], pan: [-0.8, 0.8], sfx: { reverb: 0.3, layers: [{ kind: 'noise', color: 'brown', rate: 0.5, filter: { type: 'bandpass', freq: 900, q: 1 }, env: { a: 0.02, d: 0.25 }, gain: 0.4 }] } },
      { rate: 0.05, gain: [0.2, 0.45], pitch: [-4, 4], pan: [-0.8, 0.8], sfx: 'tree.creak' },
    ],
  },
  {
    // drip galleries: many drips, long wet echo, a trickle
    id: 'cave.wet', gain: 0.65, reverb: 0.7, tags: ['cave', 'water'],
    beds: [rumble(0.1, 200), { color: 'pink', gain: 0.07, filter: { type: 'bandpass', freq: 1200, q: 0.8 }, lfo: [{ target: 'gain', rate: 0.13, depth: 0.6 }] }],
    events: [drip(1350, 1.4, 0.55, 0.75), drip(800, 0.5, 0.4, 0.75)],
  },
  {
    // lantern vaults: dressed stone halls, big dry echo, a far tick of cooling metal
    id: 'cave.stone', gain: 0.65, reverb: 0.75, tags: ['cave'],
    beds: [rumble(0.12, 160), { color: 'pink', gain: 0.03, filter: { type: 'bandpass', freq: 400, q: 1.2 }, lfo: [{ target: 'gain', rate: 0.04, depth: 0.8 }] }],
    events: [
      drip(1500, 0.2, 0.35, 0.8),
      { rate: 0.1, gain: [0.15, 0.35], pitch: [-3, 3], pan: [-0.9, 0.9], sfx: { reverb: 0.8, layers: [{ kind: 'note', inst: { type: 'wood', decay: 0.1 }, note: 'A4', gain: 0.4 }] } },
      { rate: 0.03, gain: [0.1, 0.25], pan: [-0.7, 0.7], sfx: 'projectile.ring' },
    ],
  },
  {
    // mistglass seams: crystal faces chiming in a cold draught
    id: 'cave.crystal', gain: 0.6, reverb: 0.6, tags: ['cave'],
    beds: [
      rumble(0.08, 180),
      { color: 'pink', gain: 0.1, filter: { type: 'bandpass', freq: 500, q: 0.8 }, lfo: [{ target: 'freq', rate: 0.05, depth: 200 }, { target: 'gain', rate: 0.09, depth: 0.7 }] },
    ],
    events: [
      { rate: 0.4, gain: [0.1, 0.35], pick: [0, 2, 4, 7, 9, 12, 14], pan: [-0.9, 0.9], phrase: { count: [1, 3], gap: [0.12, 0.4], step: [-2, 2] },
        sfx: { reverb: 0.7, layers: [{ kind: 'osc', wave: 'sine', freq: 1174.7, fm: { ratio: 3.5, index: 0.7, decay: 0.2 }, env: { a: 0.003, d: 0.9 }, gain: 0.25 }] } },
      drip(1500, 0.25, 0.3, 0.7),
    ],
  },
  {
    // ember roots: a slow deep roar, crackling seams, hisses
    id: 'cave.ember', gain: 0.6, reverb: 0.4, tags: ['cave'],
    beds: [rumble(0.3, 260), { color: 'pink', gain: 0.05, filter: { type: 'bandpass', freq: 1600, q: 0.8 }, lfo: [{ target: 'gain', rate: 0.3, depth: 0.5 }] }],
    events: [
      { rate: 1.5, gain: [0.15, 0.5], pitch: [-8, 8], pan: [-0.8, 0.8], phrase: { count: [1, 4], gap: [0.01, 0.07] },
        sfx: { reverb: 0.1, layers: [{ kind: 'noise', color: 'pink', drive: 0.5, filter: { type: 'bandpass', freq: 2600, q: 1.5 }, env: { a: 0.0015, d: 0.01 }, gain: 0.45 }] } },
      { rate: 0.05, gain: [0.2, 0.45], pan: [-0.8, 0.8], sfx: 'hazard.steam' },
      { rate: 0.03, gain: [0.2, 0.4], pan: [-0.5, 0.5], sfx: 'hazard.rumble' },
    ],
  },
  {
    // the sleeping deep: a breathing hush, far soft tones (a dreaming heart)
    id: 'cave.deep', gain: 0.6, reverb: 0.8, tags: ['cave'],
    beds: [
      { color: 'brown', gain: 0.2, filter: { type: 'lowpass', freq: 180 }, width: 0.4, lfo: [{ target: 'gain', rate: 0.09, depth: 0.85 }] },
      { color: 'pink', gain: 0.04, filter: { type: 'bandpass', freq: 600, q: 1 }, lfo: [{ target: 'gain', rate: 0.09, depth: 0.9 }, { target: 'freq', rate: 0.03, depth: 150 }] },
    ],
    events: [
      { rate: 0.07, gain: [0.1, 0.3], pick: [0, 4, 7, 9], pan: [-0.8, 0.8],
        sfx: { reverb: 0.9, layers: [{ kind: 'note', inst: { type: 'pad', attack: 1, release: 2 }, note: 'D4', dur: 1.2, gain: 0.3 }] } },
      drip(900, 0.08, 0.25, 0.9),
    ],
  },
] satisfies AmbienceDef[]);
