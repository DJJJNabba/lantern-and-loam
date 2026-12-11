/** Perennial bushes: six tea cultivars, Posy's rooted Kettlewick cutting and three berry bushes (kind 'bush'). Rows: ./_data. */
import type { CropDef } from '@/core/schema';
import { BERRY_ROWS, POSY_TEA_ROWS, TEA_ROWS, cropDef } from './_data';

export default [...TEA_ROWS, ...POSY_TEA_ROWS, ...BERRY_ROWS].map(cropDef) satisfies CropDef[];
