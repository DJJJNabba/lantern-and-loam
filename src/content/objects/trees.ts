/**
 * Tree objects (behaviour 'tree', implemented by src/systems/resources). Owner: resources.
 * - `tree`: generic; the species comes from `state.tree`.
 * - `tree.<treeId>` for every TreeDef (wild, fruit, bamboo): `props.tree` = the species, so map builders can write
 *   `m.object('tree.cedar', x, y)` (mature by default) or `m.object('tree.maple', x, y, { stage: 2 })`.
 * State: { tree?, stage?, days?, fruit?, tapped?: 'tapper.wood' | 'tapper.brass', ... } - see the resources README.
 * The sprite is chosen by the behaviour's view (`tree.<id>` frame = stage); the trunk tile is the only solid tile.
 */
import type { ObjectDef, TreeDef } from '@/core/schema';
import wild from '../trees/wild';
import fruit from '../trees/fruit';

const base: Omit<ObjectDef, 'id'> = {
  name: 'Tree', behavior: 'tree', layer: 'object', solid: true, remove: 'axe', shadow: 'cast', seasonal: true,
  tags: ['tree'],
};

export default [
  { id: 'tree', ...base },
  ...([...wild, ...fruit] as TreeDef[]).map((t): ObjectDef => ({
    id: `tree.${t.id}`, ...base, name: t.name, sprite: t.sprite ?? `tree.${t.id}`, hp: t.hp, props: { tree: t.id },
    tags: ['tree', `tree.${t.kind}`],
  })),
] satisfies ObjectDef[];
