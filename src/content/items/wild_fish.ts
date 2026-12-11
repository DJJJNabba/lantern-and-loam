/** Fish items (48), trap catches (8) and fishing junk (6). Derived from src/content/fish/_roster.ts and _tables.ts. Owner: wilddata. */
import type { ItemDef } from '@/core/schema';
import { FISH_ROSTER, fishItem } from '../fish/_roster';
import { JUNK_TABLE, TRAP_TABLE, catchItem } from '../fish/_tables';

export default [
  ...FISH_ROSTER.map(fishItem),
  ...TRAP_TABLE.map((r) => catchItem(r, 'trap')),
  ...JUNK_TABLE.map((r) => catchItem(r, 'junk')),
] satisfies ItemDef[];
