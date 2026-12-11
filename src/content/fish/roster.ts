/** FishDefs for every rod-catchable fish (48). Rows live in ./_roster.ts with their items. Owner: wilddata. */
import type { FishDef } from '@/core/schema';
import { FISH_ROSTER, fishDef } from './_roster';

export default FISH_ROSTER.map(fishDef) satisfies FishDef[];
