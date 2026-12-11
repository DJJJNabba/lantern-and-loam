/** The annual crops: spring, summer, autumn, winter, glasshouse-only and rare. Data rows live in ./_data. */
import type { CropDef } from '@/core/schema';
import { ANNUAL_ROWS, cropDef } from './_data';

export default ANNUAL_ROWS.map(cropDef) satisfies CropDef[];
