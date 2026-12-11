/**
 * Farm building exteriors: one ObjectDef `build.<buildingId>` per BuildingDef in src/content/buildings/farm.ts
 * (footprints copied from there), plus `build.glasshouse_ruined` (the farm map places it until the Loam boon swaps in
 * `build.glasshouse`). Art: src/art/buildings/farm.art.ts. Owner: art-buildings. Same props conventions as
 * build_village.ts.
 */
import type { ObjectDef } from '@/core/schema';

export default [
  {
    id: 'build.farmhouse', name: "Farmhouse", sprite: 'build.farmhouse', size: [7, 5], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [3, 4], interior: 'int.farmhouse', litFrame: 1, building: 'farmhouse' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -14, dy: -26, flicker: 0.25 },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.farmhouse_kitchen', name: "Farmhouse with Kitchen", sprite: 'build.farmhouse_kitchen', size: [7, 5], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 4], interior: 'int.farmhouse_2', litFrame: 1, building: 'farmhouse_kitchen' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -14, dy: -26, flicker: 0.25 },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.farmhouse_cellar', name: "Farmhouse with Cellar", sprite: 'build.farmhouse_cellar', size: [7, 5], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 4], interior: 'int.farmhouse_3', litFrame: 1, building: 'farmhouse_cellar' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -14, dy: -29, flicker: 0.25 },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.farmhouse_loft', name: "Farmhouse with Second Room", sprite: 'build.farmhouse_loft', size: [8, 5], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 4], interior: 'int.farmhouse_4', litFrame: 1, building: 'farmhouse_loft' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -38, dy: -28, flicker: 0.25 },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.coop', name: "Coop", sprite: 'build.coop', size: [6, 3], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [4, 2], interior: 'int.coop', litFrame: 1, building: 'coop' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: 6, dy: -24, flicker: 0.25 },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.coop_large', name: "Big Coop", sprite: 'build.coop_large', size: [6, 3], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [4, 2], interior: 'int.coop_large', litFrame: 1, building: 'coop_large' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: 6, dy: -23, flicker: 0.25 },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.barn', name: "Barn", sprite: 'build.barn', size: [7, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [3, 3], interior: 'int.barn', litFrame: 1, building: 'barn' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -26, dy: -28, flicker: 0.25 },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.barn_large', name: "Big Barn", sprite: 'build.barn_large', size: [7, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 3], interior: 'int.barn_large', litFrame: 1, building: 'barn_large' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -42, dy: -28, flicker: 0.25 },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.silkhouse', name: "Silkhouse", sprite: 'build.silkhouse', size: [5, 3], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 2], interior: 'int.silkhouse', litFrame: 1, building: 'silkhouse' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -24, dy: -22, flicker: 0.25 },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.hive_stand', name: "Hive Stand", sprite: 'build.hive_stand', size: [3, 2], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { litFrame: 1, building: 'hive_stand' },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.koi_pond', name: "Koi Pond", sprite: 'build.koi_pond', size: [5, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { litFrame: 1, building: 'koi_pond' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: 22, dy: -50, flicker: 0.25 },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.tea_shed', name: "Tea Shed", sprite: 'build.tea_shed', size: [6, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 3], interior: 'int.tea_shed', litFrame: 1, building: 'tea_shed' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: 24, dy: -26, flicker: 0.25 },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.storage_shed', name: "Storage Shed", sprite: 'build.storage_shed', size: [5, 3], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 2], interior: 'int.shed', litFrame: 1, building: 'storage_shed' },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.well', name: "Well", sprite: 'build.well', size: [3, 3], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { litFrame: 1, building: 'well', waterSource: true },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -16, dy: -33, flicker: 0.25 },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.glasshouse', name: "Glasshouse", sprite: 'build.glasshouse', size: [7, 6], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [3, 5], interior: 'int.glasshouse', litFrame: 1, building: 'glasshouse' },
    light: { radius: 64, color: [1, 0.7, 0.4], dx: 0, dy: -30, flicker: 0.25 },
    tags: ['building', 'farm'],
  },
  {
    id: 'build.glasshouse_ruined', name: "Old Glasshouse (ruined)", sprite: 'build.glasshouse_ruined', size: [7, 6], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { building: 'glasshouse', ruined: true },
    tags: ['building', 'farm'],
  },
] satisfies ObjectDef[];
