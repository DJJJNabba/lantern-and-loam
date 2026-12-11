/**
 * Placeable objects for crafted items that no other agent defines. Owner: craftdata.
 * - craft.fish_trap: behaviour 'fish_trap' (fishing system, ARCHITECTURE §11). Placed ON a water tile
 *   (`props.water`); each morning rolls TRAP_TABLE (src/content/fish/_tables.ts) for the water kind it sits in.
 *   Baited (any `bait` item used on it) = always a trap catch, else 50/50 catch or junk (wilds.md §2.3).
 *   state: { bait?: string, catch?: { id, quality } } — the fishing system owns the shape.
 */
import type { ObjectDef } from '@/core/schema';

export default [
  {
    id: 'craft.fish_trap', name: 'Bamboo Fish Trap', item: 'fish_trap', behavior: 'fish_trap', layer: 'object',
    solid: true, shadow: 'none', remove: 'hand', prompt: 'Check',
    props: { water: true, baitable: true }, tags: ['fish_trap', 'craftable', 'on_water'],
  },
] satisfies ObjectDef[];
