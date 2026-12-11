/**
 * Village & valley building exteriors (ObjectDefs `build.<id>`). Art: src/art/buildings (village.art.ts,
 * structures.art.ts). Owner: art-buildings. Solid footprint; `props.door` = door tile [dx, dy] relative to the
 * footprint's top-left (the map places the door warp there); `props.interior` = suggested interior map id;
 * `props.litFrame` = sprite frame to show when lit (dusk..dawn). Sprite frame 0 = day; the `windows.lit` palette row
 * also lights the glass at dusk, so a building without a behaviour still glows. `light` = main lantern pool
 * (more light points in the sprite's meta.lights).
 */
import type { ObjectDef } from '@/core/schema';

export default [
  {
    id: 'build.pantry', name: "Quince Pantry", sprite: 'build.pantry', size: [6, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 3], interior: 'int.pantry', litFrame: 1, shop: 'pantry' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -20, dy: -26, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.teahouse', name: "Kettle & Crane", sprite: 'build.teahouse', size: [8, 5], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [3, 4], interior: 'int.teahouse', litFrame: 1, shop: 'teahouse' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -26, dy: -25, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.forge', name: "Hask Forge", sprite: 'build.forge', size: [6, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 3], interior: 'int.smithy', litFrame: 1, shop: 'forge' },
    light: { radius: 64, color: [1, 0.45, 0.2], dx: -34, dy: -13, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.carpentry', name: "Brandt Carpentry", sprite: 'build.carpentry', size: [6, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [1, 3], interior: 'int.carpenter', litFrame: 1, shop: 'carpentry' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: 0, dy: -26, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.inn', name: "Steamrest Inn", sprite: 'build.inn', size: [10, 5], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 4], interior: 'int.inn', litFrame: 1, shop: 'inn' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -52, dy: -25, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.apothecary', name: "Vey Apothecary", sprite: 'build.apothecary', size: [5, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 3], interior: 'int.apothecary', litFrame: 1, shop: 'apothecary' },
    light: { radius: 64, color: [0.75, 0.95, 0.45], dx: -14, dy: -26, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.archive', name: "The Archive", sprite: 'build.archive', size: [7, 5], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [3, 4], interior: 'int.archive', litFrame: 1 },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -14, dy: -25, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.school', name: "Kettlewick School", sprite: 'build.school', size: [6, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [3, 3], interior: 'int.school', litFrame: 1 },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: 16, dy: -26, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.fishmonger', name: "Orlo's Catch", sprite: 'build.fishmonger', size: [5, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [4, 3], interior: 'int.fishmonger', litFrame: 1, shop: 'fishmonger' },
    light: { radius: 64, color: [0.45, 0.85, 0.95], dx: 18, dy: -26, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.elder_hall', name: "Elder Hall", sprite: 'build.elder_hall', size: [8, 5], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [3, 4], interior: 'int.elder_hall', litFrame: 1 },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -11, dy: -26, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.shrine_hall', name: "Lantern Shrine Hall", sprite: 'build.shrine_hall', size: [7, 5], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [3, 4], interior: 'int.shrine_hall', litFrame: 1 },
    light: { radius: 64, color: [1, 0.42, 0.24], dx: -35, dy: -26, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.lodge', name: "Delvers' Lodge", sprite: 'build.lodge', size: [6, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 3], interior: 'int.lodge', litFrame: 1, shop: 'lodge' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -21, dy: -26, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.ranger_cabin', name: "Ranger's Cabin", sprite: 'build.ranger_cabin', size: [5, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 3], interior: 'int.ranger_cabin', litFrame: 1 },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -14, dy: -26, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.ferry_hut', name: "Ferry Hut", sprite: 'build.ferry_hut', size: [4, 3], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [1, 2], interior: 'int.ferry_hut', litFrame: 1 },
    light: { radius: 64, color: [0.45, 0.85, 0.95], dx: 3, dy: -24, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    // Nessa's rented loft over Oldbridge re-uses the ferry-hut exterior; its own def so the door, name, residents
    // (who must have been met) and chimney follow int.courier_loft, not Kesh's hut (fix-town).
    id: 'build.courier_loft', name: "Courier Loft", sprite: 'build.ferry_hut', size: [4, 3], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [1, 2], interior: 'int.courier_loft', litFrame: 1 },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: 3, dy: -24, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.pasture_hut', name: "Pasture Hut", sprite: 'build.pasture_hut', size: [4, 3], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [1, 2], interior: 'int.pasture_hut', litFrame: 1, shop: 'pasture' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: 3, dy: -22, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.house_a', name: "Hask House", sprite: 'build.house_a', size: [5, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 3], interior: 'int.hask_house', litFrame: 1 },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -15, dy: -25, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.house_b', name: "Quince House", sprite: 'build.house_b', size: [6, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 3], interior: 'int.quince_house', litFrame: 1 },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: 3, dy: -25, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.house_c', name: "Brandt House", sprite: 'build.house_c', size: [5, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [1, 3], interior: 'int.brandt_house', litFrame: 1 },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -30, dy: -26, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.house_d', name: "Thane House", sprite: 'build.house_d', size: [6, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 3], interior: 'int.thane_house', litFrame: 1 },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -14, dy: -25, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.house_e', name: "Wick Cottage", sprite: 'build.house_e', size: [4, 3], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [1, 2], interior: 'int.wick_cottage', litFrame: 1 },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: 2, dy: -24, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.house_f', name: "Lamp Loft", sprite: 'build.house_f', size: [4, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [1, 3], interior: 'int.lamp_loft', litFrame: 1 },
    light: { radius: 64, color: [1, 0.42, 0.24], dx: -26, dy: -25, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.house_g', name: "Maren's House", sprite: 'build.house_g', size: [5, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [3, 3], interior: 'int.maren_house', litFrame: 1 },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: 27, dy: -26, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.house_h', name: "Reed Farmstead", sprite: 'build.house_h', size: [6, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [3, 3], interior: 'int.reed_farmstead', litFrame: 1 },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -10, dy: -26, flicker: 0.25 },
    tags: ['building', 'village'],
  },
  {
    id: 'build.ropeway_station', name: "Ropeway Station", sprite: 'build.ropeway_station', size: [6, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [1, 3], litFrame: 1, broken: true },
    tags: ['building', 'village'],
  },
  {
    id: 'build.mine_mouth', name: "Hollow Stair", sprite: 'build.mine_mouth', size: [5, 4], solid: true, layer: 'object', shadow: 'cast',
    behavior: 'building', props: { door: [2, 3], litFrame: 1, warp: 'depths' },
    light: { radius: 64, color: [1, 0.64, 0.3], dx: -22, dy: -40, flicker: 0.25 },
    tags: ['building', 'village'],
  },
] satisfies ObjectDef[];
