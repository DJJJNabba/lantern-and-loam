/**
 * Session control for the title screens: `kernelOf(game).session` (startNew / continue / join / host / quitToTitle),
 * with a fallback to `game.save.newGame/load` + `game.net.host/join` for kernels without a session controller.
 */
import type { Game } from '@/core/game';
import type { Json } from '@/core/types';
import { kernelOf, type Session } from '@/kernel';

export interface NewGameOpts { name: string; farm: string; look?: Json; seed?: number }

export const sessionOf = (game: Game): Session | undefined => (kernelOf(game) as { session?: Session } | undefined)?.session;

/** A session (solo/host/guest) is running or starting. */
export function sessionActive(game: Game): boolean {
  const s = sessionOf(game);
  if (s) return s.state !== 'title';
  return !!(game.save as unknown as { active?: boolean }).active;
}

export async function startNew(game: Game, opts: NewGameOpts): Promise<void> {
  const s = sessionOf(game);
  if (s) return s.startNew(opts);
  return game.save.newGame(opts);
}

export async function continueSlot(game: Game, slot: string): Promise<void> {
  const s = sessionOf(game);
  if (s) return s.continue(slot);
  return game.save.load(slot);
}

/** Open the running (solo) session to co-op guests. */
export async function hostRoom(game: Game, name?: string): Promise<{ room: string; url: string }> {
  const s = sessionOf(game);
  if (s) return s.host({ name });
  return game.net.host({ name });
}

export async function joinRoom(game: Game, room: string, name?: string): Promise<void> {
  const s = sessionOf(game);
  if (s) return s.join(room, { name });
  return game.net.join(room, { name });
}

/**
 * End the session and return to the title. With the kernel controller this resets state without a reload; without
 * it the page reloads (state would otherwise leak into the next session).
 */
export async function quitToTitle(game: Game, save = true): Promise<'reset' | 'reload'> {
  const s = sessionOf(game);
  if (s) { await s.quitToTitle({ save, reason: 'quit' }); return 'reset'; }
  try { game.net.leave(); } catch { /* not connected */ }
  const loc = (globalThis as { location?: Location }).location;
  if (loc) loc.href = loc.pathname;
  return 'reload';
}
