/**
 * Brewed tea cups, special brews and herbal infusions (category 'cooked', tag 'brew', drinks). Owner: craftdata.
 * Data rows: src/content/recipes/_data/teapot.ts. Doc: docs/design/crafting.md §3.
 */
import type { ItemDef } from '@/core/schema';
import { BREW_ROWS } from '../recipes/_data/teapot';
import { foodItem } from '../recipes/_data/lib';

export default BREW_ROWS.map((r) => foodItem(r, 'brew')) satisfies ItemDef[];
