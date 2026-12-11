/**
 * Village & valley structures (`struct.<id>`, sprite `obj.struct.<id>`). Art: src/art/buildings/structures.art.ts.
 * Owner: art-buildings. Lit things: frame 0 unlit, frame 1 lit (`props.litFrame`); behaviour 'light' lights them at
 * dusk. Connectables: `struct.bunting` (frame = mask) and `struct.lantern_string` (frame = mask, +16 when lit).
 */
import type { ObjectDef } from '@/core/schema';

export default [
  { id: 'struct.shrine_gate', name: "Shrine Gate", size: [3, 1], solid: true, behavior: 'light', props: { litFrame: 1 }, light: { radius: 56, color: [1, 0.42, 0.24], dx: 0, dy: -34, flicker: 0.2, on: 'dark' }, shadow: 'cast', tags: ['shrine'] },
  { id: 'struct.bell_frame', name: "Shrine Bell", size: [2, 1], solid: true, shadow: 'cast', tags: ['shrine'] },
  { id: 'struct.ribbon_tree', name: "Ribbon Tree", size: [2, 1], solid: true, shadow: 'cast', tags: ['shrine'] },
  { id: 'struct.bridge_post', name: "Bridge Lantern Post", solid: true, behavior: 'light', props: { litFrame: 1 }, light: { radius: 56, color: [1, 0.64, 0.3], dx: 0, dy: -26, flicker: 0.2, on: 'dark' }, shadow: 'cast', tags: ['bridge'] },
  { id: 'struct.bridge_post_wood', name: "Bridge Lantern Post", solid: true, behavior: 'light', props: { litFrame: 1 }, light: { radius: 52, color: [1, 0.64, 0.3], dx: 2, dy: -24, flicker: 0.2, on: 'dark' }, shadow: 'cast', tags: ['bridge'] },
  { id: 'struct.crane_pole', name: "Weather-cock Crane", size: [2, 1], solid: true, behavior: 'light', props: { litFrame: 1, forecast: true }, light: { radius: 72, color: [1, 0.64, 0.3], dx: 9, dy: -56, flicker: 0.2, on: 'dark' }, shadow: 'cast', tags: ['landmark'] },
  { id: 'struct.notice_board', name: "Notice Board", size: [2, 1], solid: true, behavior: 'notice_board', shadow: 'cast', tags: ['landmark'] },
  { id: 'struct.well', name: "Village Well", size: [2, 1], solid: true, props: { waterSource: true }, shadow: 'cast', tags: ['water_source'] },
  { id: 'struct.stall_produce', name: "Market Stall", size: [3, 2], solid: true, behavior: 'light', props: { litFrame: 1 }, light: { radius: 48, color: [1, 0.64, 0.3], dx: 0, dy: -24, flicker: 0.2, on: 'dark' }, shadow: 'cast', tags: ['market'] },
  { id: 'struct.stall_pottery', name: "Market Stall", size: [3, 2], solid: true, behavior: 'light', props: { litFrame: 1 }, light: { radius: 48, color: [1, 0.64, 0.3], dx: 0, dy: -24, flicker: 0.2, on: 'dark' }, shadow: 'cast', tags: ['market'] },
  { id: 'struct.stall_lanterns', name: "Lantern Stall", size: [3, 2], solid: true, behavior: 'light', props: { litFrame: 1 }, light: { radius: 48, color: [1, 0.64, 0.3], dx: 0, dy: -24, flicker: 0.2, on: 'dark' }, shadow: 'cast', tags: ['market'] },
  { id: 'struct.stall_tea', name: "Tea Stall", size: [3, 2], solid: true, behavior: 'light', props: { litFrame: 1 }, light: { radius: 48, color: [1, 0.64, 0.3], dx: 0, dy: -24, flicker: 0.2, on: 'dark' }, shadow: 'cast', tags: ['market'] },
  { id: 'struct.stall_festival', name: "Festival Stall", size: [3, 2], solid: true, behavior: 'light', props: { litFrame: 1 }, light: { radius: 56, color: [1, 0.64, 0.3], dx: 0, dy: -30, flicker: 0.2, on: 'dark' }, shadow: 'cast', tags: ['market', 'festival'] },
  { id: 'struct.fen_cart', name: "Fen's Cart", size: [4, 2], solid: true, behavior: 'light', props: { litFrame: 1, anim: 'idle', animLit: 'idle_lit', shop: 'fen_cart' }, light: { radius: 56, color: [1, 0.64, 0.3], dx: 14, dy: -36, flicker: 0.2, on: 'dark' }, shadow: 'cast', tags: ['merchant'] },
  { id: 'struct.bench_stone', name: "Stone Bench", size: [2, 1], solid: true, behavior: 'seat', shadow: 'cast', tags: ['seat'] },
  { id: 'struct.bench_wood', name: "Bench", size: [2, 1], solid: true, behavior: 'seat', shadow: 'cast', tags: ['seat'] },
  { id: 'struct.signpost', name: "Signpost", solid: true, behavior: 'sign', shadow: 'cast', tags: ['sign'] },
  { id: 'struct.marker_nine', name: "Nine-dot Stone", solid: true, behavior: 'sign', shadow: 'cast', tags: ['sign', 'hollen'] },
  { id: 'struct.waystone', name: "Waystone", solid: true, behavior: 'sign', props: { frameFromState: 'dots' }, shadow: 'cast', tags: ['sign', 'hollen'] },
  { id: 'struct.ruin_column', name: "Ruined Column", solid: true, shadow: 'cast', tags: ['ruin', 'hollen'] },
  { id: 'struct.ruin_column_broken', name: "Broken Column", solid: true, shadow: 'cast', tags: ['ruin', 'hollen'] },
  { id: 'struct.ruin_lantern', name: "Fallen Lantern", size: [2, 1], solid: true, shadow: 'cast', tags: ['ruin', 'hollen'] },
  { id: 'struct.ruin_stairs', name: "Mossy Stairs", size: [2, 1], solid: true, shadow: 'cast', tags: ['ruin', 'hollen'] },
  { id: 'struct.ruin_wall', name: "Carved Wall", size: [2, 1], solid: true, behavior: 'sign', shadow: 'cast', tags: ['ruin', 'hollen'] },
  { id: 'struct.ferry_boat', name: "Orlo Ferry", size: [3, 1], solid: true, behavior: 'light', props: { litFrame: 1 }, light: { radius: 48, color: [1, 0.64, 0.3], dx: 18, dy: -20, flicker: 0.2, on: 'dark' }, shadow: 'cast', tags: ['water', 'boat'] },
  { id: 'struct.ropeway_pylon', name: "Ropeway Pylon", solid: true, shadow: 'cast', tags: ['ropeway'] },
  { id: 'struct.spring_rocks', name: "Dye Rocks", size: [2, 1], solid: true, shadow: 'cast', tags: ['springs'] },
  { id: 'struct.bamboo_spout', name: "Bamboo Spout", solid: true, props: { anim: 'idle' }, shadow: 'cast', tags: ['springs', 'water'] },
  // festival connectables (decor; place in rows)
  { id: 'struct.bunting', name: 'Bunting', solid: true, connects: 'festival_bunting', shadow: 'none', tags: ['festival'] },
  { id: 'struct.lantern_string', name: 'Lantern String', solid: true, connects: 'festival_lanterns', behavior: 'light', props: { litFrameOffset: 16 }, light: { radius: 40, color: [1, 0.64, 0.3], dy: -24, flicker: 0.2, on: 'dark' }, shadow: 'none', tags: ['festival', 'lantern'] },
] satisfies ObjectDef[];
