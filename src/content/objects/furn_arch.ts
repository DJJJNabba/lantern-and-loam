/**
 * Architecture pieces placed as objects in interiors (owner: art-interiors). Sprites: src/art/interiors/arch.art.ts.
 * Doors/stairs use behaviour 'door' (the map's warp carries the destination); state.open selects anim `open`.
 * Entry mats (tag 'exit') mark the tile of an exit warp — place them on the warp tile, inside the room.
 */
import type { ObjectDef } from '@/core/schema';
import { furnObject, type FurnSpec } from './furn_lib';

export const ARCH: FurnSpec[] = [
  { id: 'furn.door_wood', name: 'Wooden Door', behavior: 'door', prompt: 'Open', solid: false, item: false, desc: 'A plank door with iron studs.', price: 0, tags: ['door'] },
  { id: 'furn.door_sliding', name: 'Sliding Door', behavior: 'door', prompt: 'Open', solid: false, item: false, desc: 'A paper-lattice sliding door.', price: 0, tags: ['door'] },
  { id: 'furn.paper_screen', name: 'Sliding Screen', size: [2, 1], behavior: 'door', prompt: 'Slide', props: { partition: true }, desc: 'A two-leaf paper partition. Slide it open to join two rooms.', price: 240, tags: ['door'] },
  { id: 'furn.window', name: 'Lattice Window', tags: ['wall', 'window'], desc: 'A small lattice window full of soft daylight.', price: 100 },
  { id: 'furn.window_wide', name: 'Wide Window', size: [2, 1], tags: ['wall', 'window'], desc: 'A long lattice window.', price: 180 },
  { id: 'furn.window_round', name: 'Moon Window', tags: ['wall', 'window'], desc: 'A round paper window with a bamboo shadow.', price: 160 },
  { id: 'furn.stairs_up', name: 'Stairs Up', size: [2, 1], behavior: 'door', prompt: 'Climb', solid: false, item: false, desc: 'Wooden stairs to the floor above.', price: 0, tags: ['stairs'] },
  { id: 'furn.stairs_down', name: 'Stairs Down', size: [2, 1], layer: 'floor', behavior: 'door', prompt: 'Descend', item: false, desc: 'Steps down to the cellar.', price: 0, tags: ['stairs'] },
  { id: 'furn.pillar', name: 'Pillar', item: false, desc: 'A dark timber post on a stone footing.', price: 0, tags: ['structure'] },
  { id: 'furn.ceiling_beam', name: 'Ceiling Beam', layer: 'overhead', connects: 'ceiling_beam', item: false, desc: 'A beam crossing the room overhead.', price: 0, tags: ['structure'] },
  { id: 'furn.beam_shadow', name: 'Beam Shadow', layer: 'floor', item: false, desc: 'The soft shadow line of a ceiling beam across the floor.', price: 0, tags: ['structure'] },
  { id: 'furn.entry_mat', name: 'Entry Mat', size: [2, 1], layer: 'floor', item: false, desc: 'A woven straw mat by the door.', price: 0, tags: ['exit'] },
  { id: 'furn.entry_mat_small', name: 'Small Entry Mat', layer: 'floor', item: false, desc: 'A small straw mat by the door.', price: 0, tags: ['exit'] },
  { id: 'furn.door_curtain', name: 'Doorway Curtain', layer: 'overhead', desc: 'A split indigo curtain with a white crest, hung in a doorway.', price: 80 },
  { id: 'furn.door_curtain_red', name: 'Red Doorway Curtain', layer: 'overhead', desc: 'A split red curtain for a shop doorway.', price: 80 },
];

export default ARCH.map(furnObject) satisfies ObjectDef[];
