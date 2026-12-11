/**
 * Scare-chimes (crows keep off seeds within `props.radius` tiles; they sway and ring in wind gusts) and the farm
 * spring (a water source for flumes). Gust detection is local cosmetics on every client.
 */
import type { Game } from '@/core/game';
import { TILE } from '@/core/types';
import type { ObjectBehavior } from '@/core/world';
import type { Farm } from './farm';
import { CHIME_BEHAVIOR, SPRING_BEHAVIOR } from './types';

interface AtmoLike { state?: { wind?: number; gust?: number } | null }
/** Wind gust 0..1 from the atmosphere provider (published on globalThis.__atmosphere), 0 if absent. */
export function gustNow(game: Game): number {
  const a = (globalThis as { __atmosphere?: AtmoLike }).__atmosphere;
  const st = a?.state;
  if (!st) return 0;
  const g = Math.max(0, Math.min(1, (st.gust ?? 0) * 0.7 + (st.wind ?? 0) * 0.5));
  // A slow per-world-time wobble so light breezes still ring now and then.
  return Math.max(g, 0.5 + 0.5 * Math.sin((game.now || 0) * 0.37) > 0.985 ? 0.6 : 0);
}

export function chimeBehavior(farm: Farm): ObjectBehavior {
  return {
    id: CHIME_BEHAVIOR,
    view(o, _def, g) {
      const ring = farm.chimeRinging || gustNow(g) > 0.55;
      return { anim: ring ? 'ring' : 'idle' };
    },
  };
}

export function springBehavior(): ObjectBehavior {
  return { id: SPRING_BEHAVIOR, view: () => ({ anim: 'idle' }) };
}

/** Every frame (every client): ring nearby chimes once when a gust starts. */
export function updateChimes(farm: Farm, game: Game): void {
  const g = gustNow(game);
  const was = farm.chimeRinging;
  farm.chimeRinging = was ? g > 0.4 : g > 0.55;
  if (farm.chimeRinging && !was) {
    const p = game.player?.entity;
    const map = game.world?.current;
    if (!p || !map) return;
    let n = 0;
    for (const o of map.objectsOf(CHIME_BEHAVIOR)) {
      const x = o.tx * TILE + TILE / 2, y = o.ty * TILE + TILE / 2;
      if (Math.hypot(x - p.x, y - p.y) > TILE * 14 || n++ > 2) continue;
      try { game.audio?.sfx('scare.chime', { x, y, mapId: map.id, local: true, vary: 0.15, throttle: 400 }); } catch { /* */ }
    }
  }
}
