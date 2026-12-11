/**
 * Base terrain set. Owned by the world agent. See ./README.md for the table, conventions and art notes.
 * Priority: higher terrains overlap lower ones at dual-grid borders (water < soils < grass < paths < floors < walls).
 */
import type { TerrainDef } from '@/core/schema';

export default [
  // --- nothing
  { id: 'void', name: 'Void', kind: 'void', solid: true, priority: 0, autotile: 'single', buildable: false },

  // --- water (impassable unless stated; `water` = fish table)
  { id: 'deep_water', name: 'Deep Water', kind: 'water', priority: 1, autotile: 'water', water: 'lake', footstep: 'water' },
  { id: 'water', name: 'River', kind: 'water', priority: 2, autotile: 'water', water: 'river', footstep: 'water' },
  { id: 'water_lake', name: 'Lake', kind: 'water', priority: 2, autotile: 'water', water: 'lake', footstep: 'water' },
  { id: 'water_pond', name: 'Pond', kind: 'water', priority: 2, autotile: 'water', water: 'pond', footstep: 'water' },
  { id: 'water_spring', name: 'Hot Spring', kind: 'water', solid: false, speed: 0.6, priority: 3, autotile: 'water', water: 'spring', footstep: 'water', buildable: false },
  { id: 'cave_water', name: 'Cave Pool', kind: 'water', priority: 2, autotile: 'water', water: 'cave', footstep: 'water' },

  // --- soils and ground
  { id: 'paddy', name: 'Paddy', kind: 'ground', tillable: true, speed: 0.75, priority: 6, autotile: 'dual', water: 'paddy', footstep: 'water', seasonal: true, buildable: false },
  { id: 'mud', name: 'Mud', kind: 'ground', speed: 0.8, priority: 8, autotile: 'dual', footstep: 'dirt' },
  { id: 'dirt', name: 'Dirt', kind: 'ground', tillable: true, priority: 10, autotile: 'dual', footstep: 'dirt' },
  { id: 'cave_floor', name: 'Cave Floor', kind: 'ground', priority: 10, autotile: 'dual', footstep: 'stone' },
  { id: 'sand', name: 'Sand', kind: 'ground', speed: 0.92, priority: 12, autotile: 'dual', footstep: 'sand' },
  { id: 'gravel', name: 'Gravel', kind: 'ground', priority: 14, autotile: 'dual', footstep: 'stone' },
  { id: 'grass', name: 'Grass', kind: 'ground', tillable: true, priority: 20, autotile: 'dual', footstep: 'grass', seasonal: true },
  { id: 'grass_lush', name: 'Lush Grass', kind: 'ground', tillable: true, priority: 22, autotile: 'dual', footstep: 'grass', seasonal: true },
  { id: 'snow', name: 'Snow', kind: 'ground', speed: 0.88, priority: 24, autotile: 'dual', footstep: 'snow' },

  // --- paths (laid over ground)
  { id: 'path_stone', name: 'Flagstone Path', kind: 'ground', priority: 30, autotile: 'dual', footstep: 'stone' },
  { id: 'path_cobble', name: 'Cobbled Path', kind: 'ground', priority: 31, autotile: 'dual', footstep: 'stone' },
  { id: 'path_plank', name: 'Plank Walk', kind: 'ground', priority: 32, autotile: 'dual', footstep: 'wood' },

  // --- crossings
  { id: 'bridge_wood', name: 'Wooden Bridge', kind: 'ground', priority: 40, autotile: 'single', footstep: 'wood', buildable: false },
  { id: 'stairs_stone', name: 'Stone Steps', kind: 'ground', priority: 40, autotile: 'single', footstep: 'stone', buildable: false },

  // --- interior floors
  { id: 'floor_wood', name: 'Wood Floor', kind: 'floor', priority: 34, autotile: 'single', footstep: 'wood' },
  { id: 'floor_mat', name: 'Woven Mat Floor', kind: 'floor', priority: 35, autotile: 'single', footstep: 'mat' },
  { id: 'floor_stone', name: 'Stone Floor', kind: 'floor', priority: 36, autotile: 'single', footstep: 'stone' },
  { id: 'floor_earth', name: 'Packed Earth Floor', kind: 'floor', priority: 33, autotile: 'single', footstep: 'dirt' },

  // --- raised / impassable faces
  { id: 'hedge', name: 'Hedge', kind: 'wall', priority: 45, autotile: 'wall', footstep: 'grass', seasonal: true },
  { id: 'terrace_wall', name: 'Dry-stone Terrace Wall', kind: 'wall', priority: 50, autotile: 'wall', footstep: 'stone' },
  { id: 'cliff', name: 'Cliff', kind: 'wall', priority: 52, autotile: 'wall', footstep: 'stone' },
  { id: 'cave_wall', name: 'Cave Wall', kind: 'wall', priority: 52, autotile: 'wall', footstep: 'stone' },
  { id: 'wall_plaster', name: 'Plaster Wall', kind: 'wall', priority: 54, autotile: 'wall', footstep: 'stone' },
  { id: 'wall_wood', name: 'Timber Wall', kind: 'wall', priority: 54, autotile: 'wall', footstep: 'wood' },
  { id: 'wall_stone', name: 'Stone Wall', kind: 'wall', priority: 54, autotile: 'wall', footstep: 'stone' },
] satisfies TerrainDef[];
