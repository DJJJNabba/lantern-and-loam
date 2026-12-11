/**
 * Rod gear: bait and tackle live in the rod stack's `meta` (JSON):
 *   meta.bait   = { id, qty }                 one bait type, consumed one per cast
 *   meta.tackle = [{ id, uses }]              up to `rodSlots(def)` pieces; each wears out after TACKLE_USES catches
 * Helpers here are pure apart from reading the item registry passed in.
 */
import type { ItemDef } from '@/core/schema/item';
import type { IPlayer } from '@/core/player';
import type { ItemStack, Json } from '@/core/types';
import type { BaitEffect } from './tables';
import type { TackleSet } from './quality';

export const TACKLE_USES = 20;

export interface RodBait { id: string; qty: number }
export interface RodTackle { id: string; uses: number }
export interface RodGear { bait: RodBait | null; tackle: RodTackle[] }

export interface ItemLookup { find(id: string | null | undefined): ItemDef | undefined }

export const isRod = (def: ItemDef | undefined | null): boolean => def?.tool?.kind === 'fishing_rod';
export const isBait = (def: ItemDef | undefined | null): boolean => !!def && (def.category === 'bait' || !!def.effect?.id.startsWith('bait.'));
export const isTackle = (def: ItemDef | undefined | null): boolean => !!def && (!!def.tags?.includes('tackle') || !!def.effect?.id.startsWith('tackle.'));

/** Tackle slots: the rod's `capacity`, and at least one from copper upward (wilds.md §2.4). */
export function rodSlots(def: ItemDef | undefined): number {
  const t = def?.tool;
  if (!t || t.kind !== 'fishing_rod') return 0;
  return Math.max(t.capacity ?? 0, t.tier >= 1 ? 1 : 0);
}

export function readGear(stack: ItemStack | null | undefined): RodGear {
  const m = (stack?.meta ?? {}) as Record<string, Json>;
  const b = m.bait as { id?: unknown; qty?: unknown } | null | undefined;
  const bait = b && typeof b.id === 'string' && typeof b.qty === 'number' && b.qty > 0 ? { id: b.id, qty: Math.floor(b.qty) } : null;
  const tackle: RodTackle[] = [];
  if (Array.isArray(m.tackle)) {
    for (const t of m.tackle as { id?: unknown; uses?: unknown }[]) {
      if (t && typeof t.id === 'string') tackle.push({ id: t.id, uses: typeof t.uses === 'number' ? t.uses : TACKLE_USES });
    }
  }
  return { bait, tackle };
}

/** The rod stack with new gear (meta cleaned so an empty rod stacks/compares like a fresh one). */
export function withGear(stack: ItemStack, g: RodGear): ItemStack {
  const meta: Record<string, Json> = { ...(stack.meta ?? {}) };
  delete meta.bait; delete meta.tackle;
  if (g.bait && g.bait.qty > 0) meta.bait = { id: g.bait.id, qty: g.bait.qty };
  const tk = g.tackle.filter((t) => t.uses > 0).map((t) => ({ id: t.id, uses: t.uses }));
  if (tk.length) meta.tackle = tk;
  const out: ItemStack = { id: stack.id, qty: stack.qty };
  if (stack.quality) out.quality = stack.quality;
  if (Object.keys(meta).length) out.meta = meta;
  return out;
}

export function baitEffect(items: ItemLookup, g: RodGear): BaitEffect | null {
  if (!g.bait) return null;
  const e = items.find(g.bait.id)?.effect;
  return e?.id ? { id: e.id, value: e.value ?? 1 } : null;
}

export function tackleSet(items: ItemLookup, g: RodGear): TackleSet {
  const out: TackleSet = {};
  for (const t of g.tackle) {
    const e = items.find(t.id)?.effect;
    if (e?.id) out[e.id] = (out[e.id] ?? 0) + (e.value ?? 0);
  }
  return out;
}

/** Slot index of the rod a player fishes with: the held one, else the first rod in the backpack. */
export function rodSlotOf(p: IPlayer, items: ItemLookup): number {
  const held = p.inventory.get(p.hotbar);
  if (held && isRod(items.find(held.id))) return p.hotbar;
  for (let i = 0; i < p.inventory.size; i++) {
    const s = p.inventory.get(i);
    if (s && isRod(items.find(s.id))) return i;
  }
  return -1;
}

/** Wear every tackle piece by one catch (Fishing 8 halves wear: every other catch). Returns the new gear. */
export function wearTackle(g: RodGear, amount = 1): RodGear {
  return { bait: g.bait, tackle: g.tackle.map((t) => ({ id: t.id, uses: t.uses - amount })).filter((t) => t.uses > 0) };
}

export function rodTier(def: ItemDef | undefined): number { return def?.tool?.tier ?? 0; }
