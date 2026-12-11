/** Public entry of the world view. See README.md. */
export { WorldView, HIGHLIGHT, BEHIND_ALPHA, BUILDING_BEHIND_ALPHA, tileKey, type HighlightTarget, type ViewStats, type CharacterDrawOpts } from './view';
export { worldViewOf } from './provider';
export { Camera, clampAxis, FOLLOW_DY, LOOK_AHEAD } from './camera';
export { Transitioner, FADE } from './transition';
export { TerrainLayer } from './terrain-layer';
export { buildUnder, cellCorners, connectMask, dualLayers, gridFrame, hash2, interiorWallFrame, modeOf, TileMode, variantAt, wallFrame, wallRow, type GridMeta, type TerrainGrid, type TerrainLike, type WallMeta } from './autotile';
export { resolveTerrainArt, singleFrame, flatColor, atlasQuery, edgeSpriteId, type ArtQuery, type TerrainArt } from './terrain-art';
export { objectPlacement, objectLayer, isBehind, hides, stableSortBy, type Placement } from './sorting';
export { objectStandIn, characterStandIn } from './fallbacks';
export { pickObjectFrame, isLit, isOpen, stateAnim, treeFrame, hasLightLook, animIndex, STATE_LIT_BEHAVIORS, type FramePick, type SpriteInfo } from './object-frames';
export { deriveEdgeSprite, deriveEdgeSprites, bodyIndex, frameImage } from './water-edges';
export { entitySheet, emoteOf, HEAD_DY, type EmoteSlot } from './entity-draw';
export { BrushField, bendCurve, BEND_TIME, BEND_MAX } from './brush';
export { Emitters, slotTick } from './emitters';
export { LazySprites } from './soft/lazy-store';
export { SoftRenderer, type SoftLook } from './soft/soft-renderer';
