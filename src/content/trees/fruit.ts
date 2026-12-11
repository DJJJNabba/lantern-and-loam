/**
 * The six orchard fruit trees. Mature after 28 days (4 × 7), then produce one fruit per day in their season
 * (up to 3 hang on the tree). Rows (names, prices, descriptions) live in src/content/items/farm_trees.ts.
 * Owner: farmdata.
 */
import type { TreeDef } from '@/core/schema';
import { FRUIT_TREES } from '../items/farm_trees';

export default FRUIT_TREES.map((t): TreeDef => ({
  id: t.id,
  name: t.name,
  kind: 'fruit',
  sapling: `${t.id}_sapling`,
  stages: [7, 7, 7, 7],
  hp: 12,
  drops: [
    { item: 'wood', qty: [8, 12] },
    { item: 'hardwood', qty: [1, 2], chance: 0.5 },
  ],
  fruit: { item: t.fruit.id, seasons: [t.season] },
  ...(t.shake
    ? { shake: [{ item: t.shake.item, qty: [1, 3], chance: t.shake.chance, when: { season: ['spring', 'summer', 'autumn'] } }] }
    : {}),
  evergreen: t.id === 'sunfruit',
})) satisfies TreeDef[];
