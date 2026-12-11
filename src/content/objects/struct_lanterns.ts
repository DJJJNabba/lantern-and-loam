/**
 * The Nine Great Lanterns, the offering stone and the Ninefold Ring witness lanterns (lore.md §4, §7.3).
 * Art: src/art/buildings/lanterns-great.art.ts (frame 0 = dark, frame 1 = lit). Owner: art-buildings.
 * `props.lantern` = lantern id (also the flag `lantern.<id>` the rites system sets); `light.on: 'always'` - the
 * behaviour should only emit it while `state.lit` (dark lanterns give no light).
 */
import type { ObjectDef } from '@/core/schema';

const great: ObjectDef[] = [
  { id: 'struct.lantern_loam', name: "Lantern of Loam", size: [2, 1], solid: true, behavior: 'rite_lantern', props: { lantern: 'loam', warden: 'brumble', flag: 'lantern.loam', litFrame: 1 }, light: { radius: 88, color: [1, 0.66, 0.32], dx: 0, dy: -20, flicker: 0.2, on: 'always' }, shadow: 'cast', prompt: 'Offer', tags: ['lantern', 'rite', 'great_lantern'] },
  { id: 'struct.lantern_leaf', name: "Lantern of Leaf", size: [1, 1], solid: true, behavior: 'rite_lantern', props: { lantern: 'leaf', warden: 'pekoe', flag: 'lantern.leaf', litFrame: 1 }, light: { radius: 88, color: [0.85, 1, 0.5], dx: 0, dy: -46, flicker: 0.2, on: 'always' }, shadow: 'cast', prompt: 'Offer', tags: ['lantern', 'rite', 'great_lantern'] },
  { id: 'struct.lantern_stream', name: "Lantern of Stream", size: [1, 1], solid: true, behavior: 'rite_lantern', props: { lantern: 'stream', warden: 'sill', flag: 'lantern.stream', litFrame: 1 }, light: { radius: 88, color: [0.5, 0.9, 1], dx: 0, dy: -47, flicker: 0.2, on: 'always' }, shadow: 'cast', prompt: 'Offer', tags: ['lantern', 'rite', 'great_lantern'] },
  { id: 'struct.lantern_grove', name: "Lantern of Grove", size: [2, 1], solid: true, behavior: 'rite_lantern', props: { lantern: 'grove', warden: 'russet', flag: 'lantern.grove', litFrame: 1 }, light: { radius: 88, color: [1, 0.48, 0.25], dx: 0, dy: -39, flicker: 0.2, on: 'always' }, shadow: 'cast', prompt: 'Offer', tags: ['lantern', 'rite', 'great_lantern'] },
  { id: 'struct.lantern_hearth', name: "Lantern of Hearth", size: [2, 1], solid: true, behavior: 'rite_lantern', props: { lantern: 'hearth', warden: 'oben', flag: 'lantern.hearth', litFrame: 1 }, light: { radius: 88, color: [1, 0.66, 0.32], dx: 0, dy: -17, flicker: 0.2, on: 'always' }, shadow: 'cast', prompt: 'Offer', tags: ['lantern', 'rite', 'great_lantern'] },
  { id: 'struct.lantern_stone', name: "Lantern of Stone", size: [3, 1], solid: true, behavior: 'rite_lantern', props: { lantern: 'stone', warden: 'dolm', flag: 'lantern.stone', litFrame: 1 }, light: { radius: 88, color: [0.5, 0.9, 1], dx: 0, dy: -25, flicker: 0.2, on: 'always' }, shadow: 'cast', prompt: 'Offer', tags: ['lantern', 'rite', 'great_lantern'] },
  { id: 'struct.lantern_herd', name: "Lantern of Herd", size: [1, 1], solid: true, behavior: 'rite_lantern', props: { lantern: 'herd', warden: 'tuft', flag: 'lantern.herd', litFrame: 1 }, light: { radius: 88, color: [0.5, 0.9, 1], dx: 0, dy: -45, flicker: 0.2, on: 'always' }, shadow: 'cast', prompt: 'Offer', tags: ['lantern', 'rite', 'great_lantern'] },
  { id: 'struct.lantern_craft', name: "Lantern of Craft", size: [3, 1], solid: true, behavior: 'rite_lantern', props: { lantern: 'craft', warden: 'vesper', flag: 'lantern.craft', litFrame: 1 }, light: { radius: 88, color: [1, 0.66, 0.32], dx: 0, dy: -40, flicker: 0.2, on: 'always' }, shadow: 'cast', prompt: 'Offer', tags: ['lantern', 'rite', 'great_lantern'] },
  { id: 'struct.lantern_moon', name: "Lantern of Moon", size: [3, 2], solid: true, behavior: 'rite_lantern', props: { lantern: 'moon', warden: 'hush', flag: 'lantern.moon', litFrame: 1 }, light: { radius: 120, color: [0.5, 0.9, 1], dx: 0, dy: -58, flicker: 0.2, on: 'always' }, shadow: 'cast', prompt: 'Offer', tags: ['lantern', 'rite', 'great_lantern'] },
];

const ring: ObjectDef[] = [
  { id: 'struct.ring_loam', name: "Witness Lantern (Brumble)", solid: true, behavior: 'rite_witness', props: { lantern: 'loam', flag: 'lantern.loam', litFrame: 1 }, light: { radius: 40, color: [1, 0.66, 0.32], dx: 0, dy: -14, flicker: 0.2, on: 'always' }, shadow: 'cast', tags: ['lantern', 'ninefold_ring'] },
  { id: 'struct.ring_leaf', name: "Witness Lantern (Pekoe)", solid: true, behavior: 'rite_witness', props: { lantern: 'leaf', flag: 'lantern.leaf', litFrame: 1 }, light: { radius: 40, color: [0.85, 1, 0.5], dx: 0, dy: -14, flicker: 0.2, on: 'always' }, shadow: 'cast', tags: ['lantern', 'ninefold_ring'] },
  { id: 'struct.ring_stream', name: "Witness Lantern (Sill)", solid: true, behavior: 'rite_witness', props: { lantern: 'stream', flag: 'lantern.stream', litFrame: 1 }, light: { radius: 40, color: [0.5, 0.9, 1], dx: 0, dy: -14, flicker: 0.2, on: 'always' }, shadow: 'cast', tags: ['lantern', 'ninefold_ring'] },
  { id: 'struct.ring_grove', name: "Witness Lantern (Russet)", solid: true, behavior: 'rite_witness', props: { lantern: 'grove', flag: 'lantern.grove', litFrame: 1 }, light: { radius: 40, color: [1, 0.48, 0.25], dx: 0, dy: -14, flicker: 0.2, on: 'always' }, shadow: 'cast', tags: ['lantern', 'ninefold_ring'] },
  { id: 'struct.ring_hearth', name: "Witness Lantern (Oben)", solid: true, behavior: 'rite_witness', props: { lantern: 'hearth', flag: 'lantern.hearth', litFrame: 1 }, light: { radius: 40, color: [1, 0.66, 0.32], dx: 0, dy: -14, flicker: 0.2, on: 'always' }, shadow: 'cast', tags: ['lantern', 'ninefold_ring'] },
  { id: 'struct.ring_stone', name: "Witness Lantern (Dolm)", solid: true, behavior: 'rite_witness', props: { lantern: 'stone', flag: 'lantern.stone', litFrame: 1 }, light: { radius: 40, color: [0.5, 0.9, 1], dx: 0, dy: -14, flicker: 0.2, on: 'always' }, shadow: 'cast', tags: ['lantern', 'ninefold_ring'] },
  { id: 'struct.ring_herd', name: "Witness Lantern (Tuft)", solid: true, behavior: 'rite_witness', props: { lantern: 'herd', flag: 'lantern.herd', litFrame: 1 }, light: { radius: 40, color: [0.5, 0.9, 1], dx: 0, dy: -14, flicker: 0.2, on: 'always' }, shadow: 'cast', tags: ['lantern', 'ninefold_ring'] },
  { id: 'struct.ring_craft', name: "Witness Lantern (Vesper)", solid: true, behavior: 'rite_witness', props: { lantern: 'craft', flag: 'lantern.craft', litFrame: 1 }, light: { radius: 40, color: [1, 0.66, 0.32], dx: 0, dy: -14, flicker: 0.2, on: 'always' }, shadow: 'cast', tags: ['lantern', 'ninefold_ring'] },
  { id: 'struct.ring_moon', name: "Witness Lantern (Hush)", solid: true, behavior: 'rite_witness', props: { lantern: 'moon', flag: 'lantern.moon', litFrame: 1 }, light: { radius: 40, color: [0.5, 0.9, 1], dx: 0, dy: -14, flicker: 0.2, on: 'always' }, shadow: 'cast', tags: ['lantern', 'ninefold_ring'] },
];

export default [
  ...great,
  ...ring,
  // frame 1 = nine-dot glowing (rite complete); sprite `obj.struct.offering_stone_dots` frames 0..9 = number of lit dots
  { id: 'struct.offering_stone', name: 'Offering Stone', size: [2, 1], solid: true, behavior: 'rite_offering', props: { litFrame: 1, dotsSprite: 'obj.struct.offering_stone_dots' }, shadow: 'blob', prompt: 'Offer', tags: ['rite'] },
] satisfies ObjectDef[];
