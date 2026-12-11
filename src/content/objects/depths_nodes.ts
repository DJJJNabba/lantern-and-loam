/**
 * ObjectDefs for every Depths NodeDef (same id, behaviour 'node'). The node behaviour looks up the NodeDef by
 * the object id (also given as props.node) for hp, tool tier and drops.
 * Owner: depthsdata.
 */
import type { ObjectDef } from '@/core/schema';
import nodes from '@/content/nodes/depths';

/** Visual tuning per node id: variant count, footprint, faint glow for luminous seams. */
const LOOK: Record<string, Partial<ObjectDef>> = {
  'depths.seam_mistglass': { light: { radius: 28, color: [0.7, 0.8, 0.95], intensity: 0.5, on: 'always' } },
  'depths.seam_ember': { light: { radius: 32, color: [1.0, 0.45, 0.2], intensity: 0.7, flicker: 0.3, on: 'always' } },
  'depths.vein_moonsteel': { light: { radius: 24, color: [0.6, 0.75, 1.0], intensity: 0.45, on: 'always' } },
  'depths.gem_deep': { light: { radius: 26, color: [0.75, 0.6, 1.0], intensity: 0.5, on: 'always' } },
  'depths.glowmoss_clump': { light: { radius: 22, color: [0.4, 0.95, 0.8], intensity: 0.4, on: 'always' }, sway: 0.5, shadow: 'none' },
  'depths.storage_jar': { variants: 3, prompt: 'Break' },
  'depths.supply_crate': { variants: 2, prompt: 'Break' },
};

export default nodes.map((n): ObjectDef => ({
  id: n.id,
  name: n.name,
  behavior: 'node',
  props: { node: n.id, weaponBreakable: n.id === 'depths.storage_jar' || n.id === 'depths.supply_crate' },
  remove: n.tool,
  hp: n.hp,
  solid: true,
  layer: 'object',
  shadow: 'blob',
  variants: n.id.startsWith('depths.rock_') ? 4 : 2,
  tags: ['depths', 'node', n.id.split('.')[1]!.split('_')[0]!],
  ...LOOK[n.id],
})) satisfies ObjectDef[];
