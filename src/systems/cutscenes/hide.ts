/**
 * Local-only hiding of real entities while a cutscene shows a clone of them. Uses the world's LOCAL hidden flag
 * (`entity.local.hidden`, engine/world README "Interaction targeting, hidden entities"): the view skips the body,
 * lights, bubbles and target; collisions and this client's own interaction dispatch ignore it. `local.cutsceneHidden`
 * is set as well (older readers). Nothing here is replicated.
 */
import type { Game } from '@/core/game';
import type { Entity } from '@/core/world';

/** Hidden entity ids per game (a game can host one scene at a time). */
const hiddenByGame = new WeakMap<Game, Set<number>>();

function hiddenOf(game: Game): Set<number> {
  let m = hiddenByGame.get(game);
  if (!m) { m = new Set(); hiddenByGame.set(game, m); }
  return m;
}

export function isHidden(game: Game, e: Entity): boolean { return hiddenByGame.get(game)?.has(e.id) ?? false; }

export function hideEntity(game: Game, e: Entity | undefined | null): void {
  if (!e) return;
  const set = hiddenOf(game);
  if (set.has(e.id)) return;
  e.local.hidden = true;
  e.local.cutsceneHidden = true;
  set.add(e.id);
}

export function showAll(game: Game): void {
  const set = hiddenByGame.get(game);
  if (!set) return;
  const w = (game as Partial<Game>).world;
  for (const id of set) {
    const e = w?.entity(id);
    if (!e) continue;
    delete e.local.hidden;
    delete e.local.cutsceneHidden;
  }
  set.clear();
}
