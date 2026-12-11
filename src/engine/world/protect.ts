/**
 * Protected map objects (ARCHITECTURE §12): fixtures placed by `MapDef.build` cannot be picked up, pushed or destroyed
 * by players unless harvestable by nature. Pure rules + the typed refusal thrown by `map.removeObject(obj, player)`.
 */
import { ActionError } from '@/core/net';
import type { Json } from '@/core/types';
import type { ObjectDef } from '@/core/schema/world';

/** Behaviours whose map-built objects players may still harvest / break (rocks, trees, forage, crops). */
export const HARVESTABLE_BEHAVIORS: ReadonlySet<string> = new Set(['node', 'tree', 'forage', 'crop']);

/** Refusal for removing a protected object on a player's behalf (an ActionError: the player sees the message). */
export class ProtectedError extends ActionError {
  readonly protected = true;
  constructor(message = 'That is fixed in place.') { super(message, 'protected'); }
}

/** True for a ProtectedError (also across module copies). */
export function isProtectedError(e: unknown): e is ProtectedError {
  return e instanceof ProtectedError || (e instanceof Error && (e as { code?: string }).code === 'protected');
}

/**
 * The rule: `state.fixed` / `state.protected` force protection; else map-built objects are protected unless their
 * behaviour is harvestable (or ObjectDef tag 'harvestable') or `state.loose` is set. Player-placed: never.
 */
export function isProtectedObject(o: { builtin?: boolean; state: Readonly<Record<string, Json>> }, def: ObjectDef): boolean {
  const s = o.state;
  if (s.fixed === true || s.protected === true) return true;
  if (!o.builtin) return false;
  if (s.loose === true) return false;
  if (def.behavior && HARVESTABLE_BEHAVIORS.has(def.behavior)) return false;
  if (def.tags?.includes('harvestable')) return false;
  return true;
}
