/** The resources system's shared store (saved + replicated). */
import type { Game } from '@/core/game';
import type { Store } from '@/core/net';

export interface Cleared { type: string; tx: number; ty: number; day: number }
export interface ResState {
  /** Map id -> day index of the last morning processed on that map (forage spawn, overnight growth). */
  days: Record<string, number>;
  /** Map id -> author-placed regrowing nodes that were cleared (they come back after a while). */
  cleared: Record<string, Cleared[]>;
}

const STORES = new WeakMap<Game, Store<ResState>>();

export function declareStore(game: Game): Store<ResState> {
  const s = game.state.shared<ResState>('resources', () => ({ days: {}, cleared: {} }), { version: 1 });
  STORES.set(game, s);
  return s;
}
export function resStore(game: Game): Store<ResState> | undefined { return STORES.get(game); }
