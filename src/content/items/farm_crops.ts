/**
 * Seeds and produce for every farm crop, tea cultivar and berry bush (two items per crop row).
 * Generated from src/content/crops/_data so crop and item never drift apart. Owner: farmdata.
 */
import type { ItemDef } from '@/core/schema';
import { ALL_CROP_ROWS, cropItems } from '../crops/_data';

export default ALL_CROP_ROWS.flatMap(cropItems) satisfies ItemDef[];
