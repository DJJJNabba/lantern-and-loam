/** Public entry of the world model. See README.md. */
export { World, createWorld, COARSE_STEP, type WorldSave, type SpeedModifier } from './world';
export { WorldMap, WObj } from './map';
export { Builder, mapSeed } from './builder';
export { TerrainTable, terrainSolid } from './terrain';
export { encodeOp, decodeOp, cloneJson, stableJson } from './journal';
export { entToJson, entFromJson, TRANSIENT_KINDS, isHiddenEntity } from './entities';
export { ProtectedError, isProtectedError, isProtectedObject, HARVESTABLE_BEHAVIORS } from './protect';
export { NUDGE } from './collision';
export { Rand, hashString, valueNoise, fractalNoise } from './rng';
export { sampleMap, sampleRoom } from './sample-map';
import './events';
