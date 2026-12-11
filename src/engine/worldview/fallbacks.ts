/**
 * Stand-in sprites while real art is still arriving: an object/character whose own sprite is missing borrows a
 * reference sprite of the same kind (src/art/reference) instead of the magenta placeholder. Pure; shared with tools.
 */
import type { ObjectDef } from '@/core/schema/world';

/** Ordered rules: first match whose sprite exists wins. */
const OBJECT_RULES: { test: (id: string, tags: readonly string[]) => boolean; sprite: string }[] = [
  { test: (id) => /cedar|pine|fir|spruce/.test(id) && /tree/.test(id), sprite: 'ref.tree.cedar' },
  { test: (id, t) => id.startsWith('tree.') || t.includes('tree'), sprite: 'ref.tree.deciduous' },
  { test: (id, t) => t.includes('rock') || /rock|boulder|stone_node/.test(id), sprite: 'ref.rock.mossy' },
  { test: (id, t) => t.includes('brush') || /bush|shrub|bramble/.test(id), sprite: 'ref.bush.tea' },
  { test: (id) => /lantern\.paper|paper_lantern/.test(id), sprite: 'ref.lantern.paper' },
  { test: (id) => /lantern/.test(id), sprite: 'ref.lantern.stone' },
  { test: (id) => /^(build|house)\.|cottage|house/.test(id), sprite: 'ref.house.facade' },
];

/** Stand-in sprite for an object whose sprite is missing, or null. */
export function objectStandIn(def: Pick<ObjectDef, 'id' | 'tags'>, has: (id: string) => boolean): string | null {
  const tags = def.tags ?? [];
  for (const r of OBJECT_RULES) if (r.test(def.id, tags) && has(r.sprite)) return r.sprite;
  return null;
}

/** Stand-in for a missing character sheet (players, NPCs). */
export function characterStandIn(sprite: string, kind: string, has: (id: string) => boolean): string | null {
  if ((sprite.startsWith('char.') || kind === 'player' || kind === 'npc') && has('ref.char.player')) return 'ref.char.player';
  return null;
}
