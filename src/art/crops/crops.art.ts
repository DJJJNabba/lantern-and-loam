/**
 * Every `crop.<cropId>` sheet, one per CropDef row (frame layout from the row: see lib/sheet.ts and README.md).
 * Crops without a dedicated drawing get a generic leafy plant so new rows never show a missing-sprite placeholder.
 */
import type { SpriteSource } from '@/core/art';
import { ALL_CROP_ROWS } from '@/content/crops/_data';
import { cropSheet, type CropArt, type CropRowLike } from './lib/sheet';
import { ALL_DEFS } from './defs';
import { genericCrop } from './defs/generic';

const byId = new Map<string, CropArt>(ALL_DEFS.map((d) => [d.id, d]));

export default (ALL_CROP_ROWS as readonly CropRowLike[]).map((row) => cropSheet(byId.get(row.id) ?? genericCrop(row.id), row)) satisfies SpriteSource[];
