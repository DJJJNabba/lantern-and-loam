// Extra terrains requested by the data agents (orchestrator-added). Art ids default to `terrain.<id>`.
import type { TerrainDef } from '@/core/schema';

export default [
  // Mirror Tarn's deep water has its own fish table.
  { id: 'tarn_deep', name: 'Tarn Deeps', kind: 'water', priority: 1, autotile: 'water', water: 'tarn_deep', footstep: 'water' },
  // North-south plank bridge (the base `bridge_wood` runs east-west).
  { id: 'bridge_wood_ns', name: 'Plank Bridge', kind: 'ground', priority: 30, autotile: 'single', sprite: 'terrain.bridge_wood.ns', footstep: 'wood', buildable: false },
  // Hollow Stair biomes (see docs/design/depths.md).
  { id: 'cave_floor_moss', name: 'Mossy Cave Floor', kind: 'ground', priority: 11, autotile: 'dual', footstep: 'stone' },
  { id: 'cave_wall_limestone', name: 'Limestone Wall', kind: 'wall', priority: 52, autotile: 'wall', footstep: 'stone' },
  { id: 'vault_floor', name: 'Vault Flagstones', kind: 'ground', priority: 12, autotile: 'dual', footstep: 'stone' },
  { id: 'vault_wall', name: 'Carved Vault Wall', kind: 'wall', priority: 52, autotile: 'wall', footstep: 'stone' },
  { id: 'cave_floor_crystal', name: 'Crystal Cave Floor', kind: 'ground', priority: 13, autotile: 'dual', footstep: 'stone' },
  { id: 'cave_wall_mistglass', name: 'Mistglass Wall', kind: 'wall', priority: 52, autotile: 'wall', footstep: 'stone' },
  { id: 'cave_floor_ember', name: 'Warm Deep Rock', kind: 'ground', priority: 14, autotile: 'dual', footstep: 'stone' },
  { id: 'cave_wall_basalt', name: 'Basalt Wall', kind: 'wall', priority: 52, autotile: 'wall', footstep: 'stone' },
  { id: 'cave_floor_moonmilk', name: 'Moonmilk Floor', kind: 'ground', priority: 15, autotile: 'dual', footstep: 'stone' },
  { id: 'cave_wall_heart', name: 'Heartrock Wall', kind: 'wall', priority: 52, autotile: 'wall', footstep: 'stone' },
] satisfies TerrainDef[];
