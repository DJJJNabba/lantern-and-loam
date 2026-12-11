/**
 * "Firsts" celebration (owner of the feel: qa-feel; lives with farming because the first harvest is its moment).
 * Cosmetic only, and it follows replicated state (ARCHITECTURE §3 rule 6): it watches the LOCAL player's public
 * almanac records (`almanac.rec`, written by the almanac on the authority) and, the first time a counter leaves zero,
 * plays a small celebration on that player's own client: a cheer pose (replicated, so co-op partners see it), stars,
 * a floating line and a bright sting. Counters already above zero when the session starts never fire (loaded saves).
 */
import type { Game } from '@/core/game';
import type { Unsub } from '@/core/types';

interface Rec { c: Record<string, number>; deepest: number }
interface Moment { text: string; sfx: string; preset: string; color: [number, number, number, number] }

const MOMENTS: Record<string, Moment> = {
  crops: { text: 'First harvest!', sfx: 'toast.good', preset: 'stars', color: [0.75, 1, 0.55, 1] },
  sold: { text: 'First sale!', sfx: 'coin.medium', preset: 'coins', color: [1, 0.86, 0.38, 1] },
  fish: { text: 'First catch!', sfx: 'toast.good', preset: 'stars', color: [0.6, 0.9, 1, 1] },
  forage: { text: 'A gift from the hills!', sfx: 'toast.good', preset: 'sparkle', color: [0.9, 1, 0.7, 1] },
};

const subs = new WeakMap<object, Unsub>();

export function watchFirsts(game: Game): void {
  subs.get(game)?.();
  subs.delete(game);
  if (!game.systems.has('almanac')) return;
  let rec;
  try { rec = game.state.perPlayer<Rec>('almanac.rec', () => ({ c: {}, deepest: 0 }), { version: 1, public: true }); } catch { return; }
  let seen: Record<string, number> | null = null;
  const snapshot = (): Record<string, number> | null => { try { return { ...rec.local.value.c }; } catch { return null; } };
  const unsub = rec.onChange((pid, value) => {
    if (pid !== game.net.localId) return;
    const now = value.c ?? {};
    const before = seen;
    seen = { ...now };
    if (!before) return; // no baseline yet (snapshot arriving): never celebrate a loaded save
    for (const key of Object.keys(MOMENTS)) {
      if ((before[key] ?? 0) > 0 || !((now[key] ?? 0) > 0)) continue;
      celebrate(game, MOMENTS[key]);
    }
  });
  // baseline now (systems start after state is built) and again when the session is ready (guest snapshots)
  seen = snapshot();
  const offReady = game.events.on('game:ready', () => { seen = snapshot(); });
  subs.set(game, () => { unsub(); offReady(); });
}

/** Nothing covers the world: no modal screen, dialogue or cutscene (a sale counted overnight lands under the summary). */
function clear(game: Game): boolean {
  try {
    if (game.ui?.blocking || game.ui?.top) return false;
    if (game.systems.has('cutscenes') && game.systems.get('cutscenes').playing) return false;
  } catch { /* optional */ }
  return true;
}

function celebrate(game: Game, m: Moment, tries = 0): void {
  const p = game.player;
  const e = p?.entity;
  if (!e) return;
  // wait (up to ~90 s) until the world is visible again, so the moment is seen
  if (!clear(game) && tries < 360) { setTimeout(() => celebrate(game, m, tries + 1), 250); return; }
  // let the harvest pop / coin land first, then the moment
  setTimeout(() => {
    try {
      if (!clear(game)) { celebrate(game, m, tries + 1); return; }
      const fx = game.fx;
      fx?.emit(m.preset, e.x, e.y - 18, { local: true, mapId: e.mapId, count: 6 });
      fx?.text(m.text, e.x, e.y - 34, { local: true, mapId: e.mapId, color: m.color });
      game.audio?.sfx(m.sfx, { local: true, volume: 0.85 });
      if (game.systems.has('players')) game.systems.get('players').setPose(p, { anim: 'cheer', ms: 1100 });
      game.input?.vibrate?.(30);
    } catch { /* cosmetic */ }
  }, 380);
}
