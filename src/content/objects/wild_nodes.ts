/**
 * World objects for outdoor resource nodes (behavior 'node'; props.node = NodeDef id = this id).
 * Sprites default to `obj.<id>`. Owner: wilddata.
 */
import type { ObjectDef } from '@/core/schema';
import nodes from '../nodes/wild';

type Look = Pick<ObjectDef, 'size' | 'solid' | 'variants' | 'seasonal' | 'sway' | 'shadow' | 'tags'>;

const LOOK: Record<string, Look> = {
  'node.rock_small': { variants: 3, shadow: 'blob', tags: ['rock'] },
  'node.rock_large': { variants: 2, shadow: 'blob', tags: ['rock'] },
  'node.rock_mossy': { variants: 2, shadow: 'blob', seasonal: true, tags: ['rock'] },
  'node.boulder': { size: [2, 2], shadow: 'cast', tags: ['rock', 'obstacle'] },
  'node.clay_deposit': { variants: 2, shadow: 'none', tags: ['rock'] },
  'node.twig': { variants: 3, solid: false, shadow: 'none', tags: ['wood'] },
  'node.stump': { variants: 2, shadow: 'blob', tags: ['wood', 'obstacle'] },
  'node.log': { size: [2, 1], shadow: 'blob', seasonal: true, tags: ['wood', 'obstacle'] },
  'node.charred_stump': { shadow: 'blob', tags: ['wood'] },
  'node.bamboo_stand': { variants: 2, sway: 1.5, shadow: 'cast', tags: ['wood', 'bamboo'] },
  'node.weeds': { variants: 4, solid: false, sway: 1, seasonal: true, shadow: 'none', tags: ['brush'] },
  'node.brush': { variants: 3, sway: 1, seasonal: true, shadow: 'blob', tags: ['brush'] },
  'node.bramble': { variants: 2, sway: 0.5, seasonal: true, shadow: 'blob', tags: ['brush', 'obstacle'] },
  'node.reed_bed': { variants: 2, sway: 2, seasonal: true, shadow: 'none', tags: ['brush', 'shore'] },
};

export default nodes.map((n): ObjectDef => ({
  id: n.id,
  name: n.name,
  behavior: 'node',
  props: { node: n.id },
  layer: 'object',
  remove: n.tool,
  hp: n.hp,
  ...LOOK[n.id],
})) satisfies ObjectDef[];
