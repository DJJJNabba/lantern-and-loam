/**
 * Pure rite logic (no game services): which item fits which offering slot, set / rite completion, progress and
 * the slot an offered stack should go to. Unit-tested in rites.test.ts.
 */
import type { ItemDef } from '@/core/schema/item';
import type { OfferingDef, RiteDef } from '@/core/schema/story';
import type { ItemStack } from '@/core/types';

export type SlotReq = OfferingDef['items'][number];

export interface SlotFill { id: string; qty: number; quality: number; by: string }
export interface SetProgress { slots: Record<string, SlotFill>; done?: boolean }
export interface RiteProgress { sets: Record<string, SetProgress>; lit?: boolean; litDay?: number; litBy?: string }
export interface RitesState { rites: Record<string, RiteProgress> }

export const EMPTY: RiteProgress = { sets: {} };

/** Does this stack satisfy the slot requirement (id or tag, minimum quality)? */
export function matches(req: SlotReq, stack: Pick<ItemStack, 'id' | 'quality'>, def: ItemDef | undefined): boolean {
  if (req.id) { if (stack.id !== req.id) return false; }
  else if (req.tag) { if (!def?.tags?.includes(req.tag) && def?.category !== req.tag) return false; }
  else return false;
  return (stack.quality ?? 0) >= (req.quality ?? 0);
}

export const filledQty = (p: SetProgress | undefined, i: number): number => p?.slots[String(i)]?.qty ?? 0;
export const slotFull = (req: SlotReq, p: SetProgress | undefined, i: number): boolean => filledQty(p, i) >= Math.max(1, req.qty);

/** Slots needed to finish the set (`need` N of M, default all). */
export const needOf = (o: OfferingDef): number => Math.max(1, Math.min(o.items.length, o.need ?? o.items.length));
export const fullCount = (o: OfferingDef, p: SetProgress | undefined): number => o.items.reduce((n, r, i) => n + (slotFull(r, p, i) ? 1 : 0), 0);
export const setDone = (o: OfferingDef, p: SetProgress | undefined): boolean => !!p?.done || fullCount(o, p) >= needOf(o);
export const riteComplete = (r: RiteDef, p: RiteProgress | undefined): boolean => r.offerings.every((o) => setDone(o, p?.sets[o.id]));

export function progressOf(r: RiteDef, p: RiteProgress | undefined): { done: number; total: number } {
  return { done: r.offerings.filter((o) => setDone(o, p?.sets[o.id])).length, total: r.offerings.length };
}

/** Is slot i of set o open to new offerings? (Not full, and the set is not already finished.) */
export const slotOpen = (o: OfferingDef, p: SetProgress | undefined, i: number): boolean =>
  i >= 0 && i < o.items.length && !setDone(o, p) && !slotFull(o.items[i], p, i);

export interface SlotRef { offering: string; index: number }

/** First open slot of the rite (optionally of one set) that the stack can fill. */
export function findSlot(r: RiteDef, p: RiteProgress | undefined, stack: Pick<ItemStack, 'id' | 'quality'>, def: ItemDef | undefined, onlySet?: string): SlotRef | null {
  if (p?.lit) return null;
  for (const o of r.offerings) {
    if (onlySet && o.id !== onlySet) continue;
    const sp = p?.sets[o.id];
    for (let i = 0; i < o.items.length; i++) if (slotOpen(o, sp, i) && matches(o.items[i], stack, def)) return { offering: o.id, index: i };
  }
  return null;
}

/** Names of rites that still want this stack (for item tooltips: "Wanted for the Lantern of Loam"). */
export function wantedBy(rites: readonly RiteDef[], state: RitesState | undefined, stack: Pick<ItemStack, 'id' | 'quality'>, def: ItemDef | undefined): RiteDef[] {
  return rites.filter((r) => findSlot(r, state?.rites[r.id], { id: stack.id, quality: 3 }, def) !== null);
}

/** Human label of a slot requirement ("Fine Turnip ×3", "any mushroom"). */
export function slotLabel(req: SlotReq, itemName: (id: string) => string): string {
  const q = req.quality ? ['', 'Fine ', 'Superb ', 'Radiant '][req.quality] : '';
  const what = req.id ? itemName(req.id) : `any ${String(req.tag ?? '?').replace(/_/g, ' ')}`;
  return `${q}${what}${req.qty > 1 ? ` ×${req.qty}` : ''}`;
}
