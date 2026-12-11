/**
 * HUD layout slots (cosmetic, per game, per client): HUD elements publish the rect they drew this frame so others
 * can avoid it (the quest tracker publishes `quests.tracker`; the item feed on touch stacks under it).
 * Not gameplay state: nothing here is saved or replicated.
 */
import type { Game } from '@/core/game';
import type { Rect } from '@/core/types';

const SLOTS = new WeakMap<Game, Map<string, { rect: Rect; at: number }>>();

/** Publish (or clear with null) the rect an element occupies this frame. */
export function publishHudRect(game: Game, id: string, rect: Rect | null): void {
  let m = SLOTS.get(game);
  if (!m) { m = new Map(); SLOTS.set(game, m); }
  if (rect) m.set(id, { rect, at: game.now }); else m.delete(id);
}

/** The rect an element published within the last half second (stale = not drawn any more), or null. */
export function hudRect(game: Game, id: string): Rect | null {
  const e = SLOTS.get(game)?.get(id);
  return e && game.now - e.at < 0.5 ? e.rect : null;
}

/**
 * Safe-area insets in UI px (notch / home indicator on phones; all 0 on desktop), from the UI toolkit's `insets`.
 * HUD elements anchored to a screen edge add these so nothing sits under a notch (qa-mobile).
 */
export function hudInsets(game: Game): { top: number; right: number; bottom: number; left: number } {
  const ins = (game.ui as unknown as { insets?: { top: number; right: number; bottom: number; left: number } } | undefined)?.insets;
  return ins ?? NO_INSETS;
}
const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 } as const;
