/**
 * Entity movement with AABB collision against solid tiles, solid objects and solid entities.
 * Axis-separated with sliding; when a pure axis move is blocked by a corner, the entity is nudged sideways (up to
 * NUDGE px) so it rounds the corner instead of snagging.
 */
import { TILE, type Vec2 } from '@/core/types';
import type { Entity } from '@/core/world';
import type { WorldMap } from './map';
import { isHiddenEntity } from './entities';

/** Max sideways correction in px when rounding a corner (about 40% of a tile). */
export const NUDGE = 7;
const EPS = 1e-4;

export interface MoveOpts { ignoreEntities?: boolean; flying?: boolean }

export function moveEntity(map: WorldMap | undefined, e: Entity, dx: number, dy: number, opts: MoveOpts = {}): Vec2 {
  const x0 = e.x, y0 = e.y;
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return { x: 0, y: 0 };
  if (!map) { e.x += dx; e.y += dy; return { x: dx, y: dy }; }
  const hw = e.w / 2, h = e.h;
  const maxX = map.width * TILE, maxY = map.height * TILE;

  // Solid entities we may collide with (ignoring any we already overlap, so stacked entities can separate).
  const others: Entity[] = [];
  if (!opts.ignoreEntities && !opts.flying && e.solid) {
    for (const o of map.near(e.x, e.y, 48 + Math.abs(dx) + Math.abs(dy) + e.w)) {
      if (o === e || !o.solid || isHiddenEntity(o)) continue;
      if (overlapsEntity(o, e.x - hw, e.y - h, e.x + hw, e.y)) continue;
      others.push(o);
    }
  }

  const tileBlocked = (x: number, y: number): boolean => {
    const l = x - hw, r = x + hw, t = y - h, b = y;
    if (l < 0 || t < 0 || r > maxX || b > maxY) return true;
    if (opts.flying) return false;
    const tx0 = Math.floor(l / TILE), tx1 = Math.floor((r - EPS) / TILE);
    const ty0 = Math.floor(t / TILE), ty1 = Math.floor((b - EPS) / TILE);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (map.isSolid(tx, ty)) return true;
    return false;
  };
  const stuck = tileBlocked(e.x, e.y);
  const blocked = (x: number, y: number): boolean => {
    if (stuck) {
      // Escape mode: only bounds + entities, so an entity trapped by a newly placed object can walk out.
      if (x - hw < 0 || y - h < 0 || x + hw > maxX || y > maxY) return true;
    } else if (tileBlocked(x, y)) return true;
    for (const o of others) if (overlapsEntity(o, x - hw, y - h, x + hw, y)) return true;
    return false;
  };

  /** Advance along one axis in ≤1px steps; returns true if it hit something. */
  const step = (axis: 'x' | 'y', d: number): boolean => {
    let rem = d;
    while (Math.abs(rem) > EPS) {
      const s = Math.max(-1, Math.min(1, rem));
      const nx = axis === 'x' ? e.x + s : e.x, ny = axis === 'y' ? e.y + s : e.y;
      if (!blocked(nx, ny)) { e.x = nx; e.y = ny; rem -= s; continue; }
      // binary-search the exact contact point inside this sub-step
      let lo = 0, hi = s;
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2;
        if (!blocked(axis === 'x' ? e.x + mid : e.x, axis === 'y' ? e.y + mid : e.y)) lo = mid; else hi = mid;
      }
      if (axis === 'x') e.x += lo; else e.y += lo;
      return true;
    }
    return false;
  };

  /** Corner rounding: blocked on `axis` with no input on the other one -> slide sideways toward the nearest opening. */
  const round = (axis: 'x' | 'y', d: number): void => {
    const s = Math.sign(d);
    const probe = (k: number): boolean => axis === 'x'
      ? !blocked(e.x + s, e.y + k) && !blocked(e.x, e.y + k)
      : !blocked(e.x + k, e.y + s) && !blocked(e.x + k, e.y);
    for (let k = 1; k <= NUDGE; k++) {
      const a = probe(k), b = probe(-k);
      if (a && b) return; // centred on a post: no preference, do not jitter
      if (a || b) {
        const amount = Math.min(Math.abs(d), k) * (a ? 1 : -1);
        step(axis === 'x' ? 'y' : 'x', amount);
        return;
      }
    }
  };

  if (dx !== 0 && step('x', dx) && dy === 0) round('x', dx);
  if (dy !== 0 && step('y', dy) && dx === 0) round('y', dy);
  map.rehash(e);
  return { x: e.x - x0, y: e.y - y0 };
}

function overlapsEntity(o: Entity, l: number, t: number, r: number, b: number): boolean {
  const ol = o.x - o.w / 2, or = o.x + o.w / 2, ot = o.y - o.h, ob = o.y;
  return l < or - EPS && r > ol + EPS && t < ob - EPS && b > ot + EPS;
}
