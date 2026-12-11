/** Helpers for the woods-* scenarios (resources system). Not a scenario ('_' prefix). */
import type { Game } from '@/core/game';
import type { ScenarioHelpers } from './_lib';

/** Select the first hotbar slot holding `itemId`. */
export async function holdItem(game: Game, itemId: string): Promise<boolean> {
  const p = game.player;
  const slot = p.inventory.slots.findIndex((s, i) => i < 12 && s?.id === itemId);
  if (slot < 0 || !game.systems.has('players')) return false;
  await game.systems.get('players').actions.hotbar({ slot });
  return true;
}

/** Swing the held tool through the real controller (wind-up, impact, action) `n` times. */
export async function swing(game: Game, h: ScenarioHelpers, n: number, gap = 0.42): Promise<void> {
  for (let i = 0; i < n; i++) {
    game.input.setVirtual('use', true);
    await h.wait(0.05);
    game.input.setVirtual('use', false);
    await h.wait(gap);
  }
}

/** Swing until `done()` (max `max` swings), stopping right after the deciding swing's impact. */
export async function swingUntil(game: Game, h: ScenarioHelpers, done: () => boolean, max = 20): Promise<number> {
  for (let i = 0; i < max; i++) {
    game.input.setVirtual('use', true);
    await h.wait(0.05);
    game.input.setVirtual('use', false);
    for (let k = 0; k < 20 && !done(); k++) await h.wait(0.02);
    if (done()) return i + 1;
    await h.wait(0.08);
  }
  return max;
}
