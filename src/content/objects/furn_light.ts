/**
 * Interior light sources (owner: art-interiors). Sprites: src/art/interiors/light.art.ts — frame 0 unlit, anim `lit`
 * (frames 1..3) when on. Behaviour 'light': interact toggles state.on; the renderer light uses `light`.
 */
import type { ObjectDef } from '@/core/schema';
import { CANDLE, FIRE, LAMP, RED_LAMP, SPIRIT, furnObject, type FurnSpec } from './furn_lib';

const L = { behavior: 'light', prompt: 'Light' } as const;

export const LIGHTS: FurnSpec[] = [
  { id: 'furn.lamp_paper', name: 'Paper Floor Lamp', ...L, light: LAMP(64, -15), desc: 'A round paper lamp on three slender legs.', price: 120, tags: ['light'] },
  { id: 'furn.lamp_square', name: 'Square Paper Lamp', ...L, light: LAMP(64, -14), desc: 'A tall lattice lamp with four paper panes.', price: 140, tags: ['light'] },
  { id: 'furn.lantern_hanging', name: 'Hanging Lantern', ...L, layer: 'overhead', light: LAMP(72, -12), desc: 'A cream paper lantern on a long cord, marked with a leaf crest.', price: 100, tags: ['light'] },
  { id: 'furn.lantern_hanging_red', name: 'Red Hanging Lantern', ...L, layer: 'overhead', light: RED_LAMP(64, -12), desc: 'A red paper lantern with a gold tassel.', price: 100, tags: ['light'] },
  { id: 'furn.lantern_wall', name: 'Wall Lantern', ...L, tags: ['wall', 'light'], light: LAMP(56, -18, 0.8), desc: 'A small box lantern on an iron bracket.', price: 90 },
  { id: 'furn.candle_stand', name: 'Candle Stand', ...L, light: CANDLE(40, -20), desc: 'A single candle on a tall iron stand.', price: 50, tags: ['light'] },
  { id: 'furn.candelabra', name: 'Candelabra', ...L, light: CANDLE(52, -16), desc: 'Three candles on curved wooden arms.', price: 110, tags: ['light'] },
  { id: 'furn.lantern_table', name: 'Table Lantern', ...L, light: LAMP(44, -6, 0.8), desc: 'A little box lantern for a table or a windowsill.', price: 60, tags: ['light'] },
  { id: 'furn.spirit_lamp', name: 'Mistglass Lamp', ...L, light: SPIRIT(56, -11), desc: 'A globe of mistglass that glows a cool spirit blue.', price: 400, tags: ['light', 'spirit'] },
  { id: 'furn.hearth_pit', name: 'Sunken Hearth', size: [2, 2], ...L, prompt: 'Tend', light: FIRE(88, -14, 'always'), desc: 'A square fire pit sunk into the floor, a kettle hung over the coals on a pot-pole.', price: 500, tags: ['light', 'warmth'] },
];

export default LIGHTS.map(furnObject) satisfies ObjectDef[];
