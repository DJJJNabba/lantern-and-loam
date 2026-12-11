/** Kitchen and campfire recipes (kind 'cook'). Owner: craftdata. Rows: ./_data/kitchen.ts. */
import type { RecipeDef } from '@/core/schema';
import { DISH_ROWS, INGREDIENT_ROWS } from './_data/kitchen';
import { foodRecipes } from './_data/lib';

export default [...INGREDIENT_ROWS, ...DISH_ROWS].flatMap((r) => foodRecipes(r, 'cook')) satisfies RecipeDef[];
