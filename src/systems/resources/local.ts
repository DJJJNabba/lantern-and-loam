/**
 * Per-game LOCAL scratch of the resources system: cosmetic animations (tree shakes and falls, birds) and the
 * authority's short timer queue (drops that land when a felled tree hits the ground). Nothing here is gameplay state:
 * losing it (reload, join) only skips an animation. Kept in a WeakMap keyed by the game, never at module level.
 */
import type { Game } from '@/core/game';

export interface Shake { mapId: string; uid: number; t: number; dur: number; dir: number; amp: number }
export interface Fall {
  mapId: string; x: number; y: number; sprite: string; frame: number; log: string;
  dir: 1 | -1; t: number; landed: boolean; leaves: string; scale: number;
}
export interface Bird {
  x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; state: 'peck' | 'hop' | 'fly';
  facing: 1 | -1; next: number; tone: number;
}
export interface Timer { at: number; fn: () => void }

export class Local {
  /** Object key -> active shake. */
  readonly shakes = new Map<string, Shake>();
  readonly falls: Fall[] = [];
  readonly birds: Bird[] = [];
  birdMap = '';
  birdClock = 0;
  /** Authority timers (seconds of simulated time). */
  readonly timers: Timer[] = [];
  simTime = 0;
  /** Per-player last "needs a better tool" toast time (game.now). */
  readonly hint = new Map<string, number>();
  /** Last seen feet position per player entity (critter flee speed). */
  readonly lastPos = new Map<number, { x: number; y: number; speed: number }>();
  critterClock = 0;
  /** (authority) Maps loaded since the last simulate step, waiting for their catch-up. */
  readonly mapQueue = new Set<string>();
  pollClock = 0;
  artDone = false;
  /** Debug: local animations paused. */
  frozen = false;
}

const LOCALS = new WeakMap<Game, Local>();
export function local(game: Game): Local {
  let l = LOCALS.get(game);
  if (!l) LOCALS.set(game, (l = new Local()));
  return l;
}

/** (authority) Run `fn` after `seconds` of simulated time. */
export function after(game: Game, seconds: number, fn: () => void): void {
  const l = local(game);
  l.timers.push({ at: l.simTime + seconds, fn });
}

export function runTimers(game: Game, dt: number): void {
  const l = local(game);
  l.simTime += dt;
  if (!l.timers.length) return;
  for (let i = l.timers.length - 1; i >= 0; i--) {
    const t = l.timers[i];
    if (t.at > l.simTime) continue;
    l.timers.splice(i, 1);
    try { t.fn(); } catch (e) { game.debug?.log('resources', 'timer threw', e); }
  }
}

/** Flush pending timers now (tests, day end): drops are never lost to a sleeping player. */
export function flushTimers(game: Game): void {
  const l = local(game);
  const list = l.timers.splice(0);
  for (const t of list) { try { t.fn(); } catch (e) { game.debug?.log('resources', 'timer threw', e); } }
}

export const objKey = (mapId: string, uid: number): string => `res:${mapId}:${uid}`;
