/** Tea-table recipes (kind 'brew', station 'tea_table'). Owner: craftdata. Rows: ./_data/teapot.ts. */
import type { RecipeDef } from '@/core/schema';
import { BREW_ROWS } from './_data/teapot';
import { foodRecipes } from './_data/lib';

export default BREW_ROWS.flatMap((r) => foodRecipes(r, 'brew')) satisfies RecipeDef[];
