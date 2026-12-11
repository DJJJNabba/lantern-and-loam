/**
 * Lantern & Loam art kit — public entry. Import everything from '@/art/kit'.
 * Pure TypeScript: runs in Node (preview tool, tests) and the browser (sprite store). See src/art/README.md.
 */
export { PixelCanvas, Mask, ink, rasterEllipse, rasterLine, rasterPolygon, type Ink, type Paint, type BlitOpts } from './canvas';
export { ascii, asciiRows, type Legend } from './ascii';
export * from './noise';
export {
  KEY_LIGHT, lightValue, quantize, rampInks, shadeFn, shadeBlob, shadeSphere, shadeRelief, shadeCylinder, shadeFlat,
  rimLight, ambientOcclusion, ditherBlend, shift, box3q, type ShadeOpts, type BoxOpts, type Vec3,
} from './shade';
export {
  noiseFill, grass, soil, leafShape, stamp, GRASS_TUFTS, stoneWall, cobbles, planks, woodGrain, roofTiles, thatch, leafCluster, canopy, waterSurface,
  fabric, paperFibre, scatter, type TexOpts, type StoneOpts, type PlankOpts, type RoofOpts, type LeafOpts, type CanopyOpts,
} from './texture';
export { outline, contactLine, glint, autoGlint, remap, remapFn, cleanup, colorsUsed, type OutlineOpts } from './passes';
export {
  sprite, sheet, asciiSprite, icon, tileset, dualInside, dualFrame, wallSet, connects, seasonId, bakeAll, checkId,
  type SpriteDef, type SheetDef, type AsciiSpriteDef, type DualTilesetDef, type EdgeProfile, type WallSetDef, type AnchorSpec,
} from './define';
export { bakeAtlas, missingSprite, MISSING_ID, MAX_PAGE, type BakeAtlasOpts } from './atlas';
export { rgbaImage, blitIndexed, fillRgba, darken, bloom, litColor, NIGHT, DUSK, type RgbaImage, type LightOpts, type PoolLight } from './rgba';
export { forEachLabelPixel, labelWidth, fitLabel, LABEL_ADVANCE, LABEL_LINE } from './font';
export { pal, ramp, shade, darkest, rampOf, nameOf, rgbOf, palette, rowIndex, hasColor, hasRamp } from '../palette';
