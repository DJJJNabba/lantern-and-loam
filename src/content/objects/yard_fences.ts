/**
 * Yard fences, gates and placeable paths. Owner: art-farmobjects (art in src/art/farmobjects/).
 *
 * - Fences and gates share the connect group 'fence' (so a gate links any fence material). Sprite frame = mask.
 * - Gates: behaviour 'gate', state `{ open: boolean }`. Not solid while open. Sprite frame = mask (+16 when open).
 * - Paths: layer 'floor', not solid, connect group 'path'. Sprite frame = mask.
 * Placing item id = object id with dots → underscores (e.g. 'fence.bamboo' ← item 'fence_bamboo'): items/yard.ts.
 */
import type { ObjectDef } from '@/core/schema';

const item = (id: string): string => id.replace(/\./g, '_');

const fence = (id: string, name: string, remove: ObjectDef['remove'], hp: number): ObjectDef => ({
  id, name, item: item(id), layer: 'object', solid: true, connects: 'fence', remove, hp, shadow: 'none', tags: ['fence', 'yard'],
});

const gate = (id: string, name: string): ObjectDef => ({
  id, name, item: item(id), layer: 'object', solid: true, connects: 'fence', behavior: 'gate', remove: 'axe', hp: 2,
  props: { open: false }, prompt: 'Open/Close', shadow: 'none', tags: ['fence', 'gate', 'yard'],
});

const path = (id: string, name: string, remove: ObjectDef['remove']): ObjectDef => ({
  id, name, item: item(id), layer: 'floor', solid: false, connects: 'path', remove, hp: 1, shadow: 'none', tags: ['path', 'yard'],
});

export default [
  fence('fence.bamboo', 'Bamboo Fence', 'axe', 2),
  fence('fence.wood', 'Cedar Fence', 'axe', 3),
  fence('fence.stone', 'Dry-Stone Wall', 'pickaxe', 4),
  fence('fence.rope', 'Rope Fence', 'hand', 1),
  gate('gate.bamboo', 'Bamboo Gate'),
  gate('gate.wood', 'Cedar Gate'),
  path('path.stepping_stone', 'Stepping Stones', 'pickaxe'),
  path('path.gravel', 'Gravel Path', 'hand'),
  path('path.plank', 'Plank Walk', 'axe'),
  path('path.flagstone', 'Flagstone Path', 'pickaxe'),
  path('path.brick', 'Brick Path', 'pickaxe'),
] satisfies ObjectDef[];
