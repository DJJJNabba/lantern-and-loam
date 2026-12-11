/**
 * Kitchen intermediates (noodles, tofu, dough, broths, pounded rice, ember paste). Owner: craftdata.
 * Data rows (item + recipe in one place): src/content/recipes/_data/kitchen.ts. Doc: docs/design/crafting.md §2.
 */
import type { ItemDef } from '@/core/schema';
import { INGREDIENT_ROWS } from '../recipes/_data/kitchen';
import { foodItem } from '../recipes/_data/lib';

export default INGREDIENT_ROWS.map((r) => foodItem(r, 'cook')) satisfies ItemDef[];
