/**
 * Placeable lanterns (ObjectDefs `lantern.<kind>`). Art: src/art/buildings/lanterns.art.ts (frame 0 unlit, frame 1
 * lit). Behaviour 'light' (lit at dusk; `props.litFrame`). Item id = object id with dots -> underscores
 * (src/content/items/lanterns.ts). Owner: art-buildings.
 */
import type { ObjectDef } from '@/core/schema';

export default [
  { id: 'lantern.paper_amber', name: "Amber Paper Lantern", item: 'lantern_paper_amber', remove: 'hand', behavior: 'light', props: { litFrame: 1 }, light: { radius: 56, color: [1, 0.64, 0.3], dy: -20, flicker: 0.2, on: 'dark' }, shadow: 'cast', prompt: 'Light', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern.paper_red', name: "Red Paper Lantern", item: 'lantern_paper_red', remove: 'hand', behavior: 'light', props: { litFrame: 1 }, light: { radius: 56, color: [1, 0.42, 0.24], dy: -20, flicker: 0.2, on: 'dark' }, shadow: 'cast', prompt: 'Light', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern.paper_blue', name: "Spirit-blue Lantern", item: 'lantern_paper_blue', remove: 'hand', behavior: 'light', props: { litFrame: 1 }, light: { radius: 56, color: [0.45, 0.85, 0.95], dy: -20, flicker: 0.2, on: 'dark' }, shadow: 'cast', prompt: 'Light', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern.paper_green', name: "Tea-green Lantern", item: 'lantern_paper_green', remove: 'hand', behavior: 'light', props: { litFrame: 1 }, light: { radius: 56, color: [0.75, 0.95, 0.45], dy: -20, flicker: 0.2, on: 'dark' }, shadow: 'cast', prompt: 'Light', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern.paper_pink', name: "Blossom Lantern", item: 'lantern_paper_pink', remove: 'hand', behavior: 'light', props: { litFrame: 1 }, light: { radius: 56, color: [1, 0.6, 0.6], dy: -20, flicker: 0.2, on: 'dark' }, shadow: 'cast', prompt: 'Light', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern.stone_small', name: "Small Stone Lantern", item: 'lantern_stone_small', remove: 'hand', behavior: 'light', props: { litFrame: 1 }, light: { radius: 48, color: [1, 0.64, 0.3], dy: -13, flicker: 0.2, on: 'dark' }, shadow: 'cast', prompt: 'Light', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern.stone_tall', name: "Tall Stone Lantern", item: 'lantern_stone_tall', remove: 'hand', behavior: 'light', props: { litFrame: 1 }, light: { radius: 72, color: [1, 0.64, 0.3], dy: -29, flicker: 0.2, on: 'dark' }, shadow: 'cast', prompt: 'Light', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern.post', name: "Lantern Post", item: 'lantern_post', remove: 'hand', behavior: 'light', props: { litFrame: 1 }, light: { radius: 72, color: [1, 0.64, 0.3], dy: -31, flicker: 0.2, on: 'dark' }, shadow: 'cast', prompt: 'Light', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern.hanging_pole', name: "Hanging Lantern Pole", item: 'lantern_hanging_pole', remove: 'hand', behavior: 'light', props: { litFrame: 1 }, light: { radius: 60, color: [1, 0.64, 0.3], dy: -22, flicker: 0.2, on: 'dark' }, shadow: 'cast', prompt: 'Light', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern.floor_lamp', name: "Paper Floor Lamp", item: 'lantern_floor_lamp', remove: 'hand', behavior: 'light', props: { litFrame: 1 }, light: { radius: 44, color: [1, 0.72, 0.4], dy: -12, flicker: 0.2, on: 'dark' }, shadow: 'cast', prompt: 'Light', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern.candle_cluster', name: "Candle Cluster", item: 'lantern_candle_cluster', remove: 'hand', behavior: 'light', props: { litFrame: 1 }, light: { radius: 32, color: [1, 0.66, 0.32], dy: -10, flicker: 0.2, on: 'dark' }, shadow: 'cast', prompt: 'Light', tags: ['lantern', 'light', 'decor'] },
  { id: 'lantern.floating', name: "Floating Lantern", item: 'lantern_floating', remove: 'hand', behavior: 'light', props: { litFrame: 1 }, light: { radius: 44, color: [1, 0.64, 0.3], dy: -7, flicker: 0.2, on: 'dark' }, shadow: 'none', prompt: 'Light', tags: ['lantern', 'light', 'decor', 'water'] },
  { id: 'lantern.string_post', name: "Lantern String Post", item: 'lantern_string_post', remove: 'hand', behavior: 'light', props: { litFrame: 1 }, light: { radius: 56, color: [1, 0.55, 0.4], dy: -24, flicker: 0.2, on: 'dark' }, shadow: 'cast', prompt: 'Light', tags: ['lantern', 'light', 'decor'] },
] satisfies ObjectDef[];
