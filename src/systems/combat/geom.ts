/** Geometry helpers: angles, sectors, segments, line of sight and wall-only movement for fliers. */
import { TILE, type Dir } from '@/core/types';
import type { Entity, IMap } from '@/core/world';

export const DEG = Math.PI / 180;
export const FACING_ANGLE: Record<Dir, number> = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };

export function angDiff(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function dirOfAngle(a: number): Dir {
  const c = Math.cos(a), s = Math.sin(a);
  return Math.abs(c) >= Math.abs(s) ? (c >= 0 ? 'right' : 'left') : (s >= 0 ? 'down' : 'up');
}

/** Body centre of an entity (feet minus half its collider height). */
export function bodyOf(e: Pick<Entity, 'x' | 'y' | 'h'>): { x: number; y: number } {
  return { x: e.x, y: e.y - Math.max(4, e.h / 2) };
}
export function radiusOf(e: Pick<Entity, 'w' | 'h'>): number { return Math.max(4, Math.max(e.w, e.h) / 2); }

/** Circle (cx, cy, r) overlaps the sector at (ox, oy) facing `ang` with half-angle `half` and radius `reach`. */
export function sectorHits(ox: number, oy: number, ang: number, half: number, reach: number, cx: number, cy: number, r: number): boolean {
  const dx = cx - ox, dy = cy - oy;
  const d = Math.hypot(dx, dy);
  if (d > reach + r) return false;
  if (d <= r + 2) return true;
  const slack = Math.asin(Math.min(1, r / d));
  return Math.abs(angDiff(Math.atan2(dy, dx), ang)) <= half + slack;
}

export function circleHits(ax: number, ay: number, ar: number, bx: number, by: number, br: number): boolean {
  return Math.hypot(ax - bx, ay - by) <= ar + br;
}

/** Distance from point to segment. */
export function segDist(ax: number, ay: number, bx: number, by: number, px: number, py: number): number {
  const vx = bx - ax, vy = by - ay;
  const l2 = vx * vx + vy * vy;
  let t = l2 > 0 ? ((px - ax) * vx + (py - ay) * vy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(ax + vx * t - px, ay + vy * t - py);
}

/** True for wall / void terrain (what blocks swings, sight and fliers). */
export function isWallTile(map: IMap, tx: number, ty: number): boolean {
  if (!map.inBounds(tx, ty)) return true;
  const def = map.terrainDef?.(tx, ty);
  if (def) return def.kind === 'wall' || def.kind === 'void' || (def.solid === true && def.kind !== 'water');
  return map.isSolid(tx, ty) && !map.isWater(tx, ty);
}

/** Line of sight between two points: no wall tile on the segment (end tiles excluded). */
export function lineOfSight(map: IMap, ax: number, ay: number, bx: number, by: number): boolean {
  const d = Math.hypot(bx - ax, by - ay);
  const n = Math.max(1, Math.ceil(d / 4));
  const t0 = `${Math.floor(ax / TILE)},${Math.floor(ay / TILE)}`, t1 = `${Math.floor(bx / TILE)},${Math.floor(by / TILE)}`;
  for (let i = 1; i < n; i++) {
    const x = ax + ((bx - ax) * i) / n, y = ay + ((by - ay) * i) / n;
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    const k = `${tx},${ty}`;
    if (k === t0 || k === t1) continue;
    if (isWallTile(map, tx, ty)) return false;
  }
  return true;
}

/** Walkable for a ground monster: not solid, not water. */
export function isFreeTile(map: IMap, tx: number, ty: number): boolean {
  return map.inBounds(tx, ty) && !map.isSolid(tx, ty) && !map.isWater(tx, ty);
}

/**
 * A ground walker can go straight from a to b: no wall, solid object (rocks, jars) or water on the segment (end tiles
 * excluded). Steering uses this, not `lineOfSight`, so monsters path around rocks instead of pressing into them.
 */
export function clearWalk(map: IMap, ax: number, ay: number, bx: number, by: number): boolean {
  const d = Math.hypot(bx - ax, by - ay);
  const n = Math.max(1, Math.ceil(d / 4));
  const t0x = Math.floor(ax / TILE), t0y = Math.floor(ay / TILE), t1x = Math.floor(bx / TILE), t1y = Math.floor(by / TILE);
  for (let i = 1; i < n; i++) {
    const tx = Math.floor((ax + ((bx - ax) * i) / n) / TILE), ty = Math.floor((ay + ((by - ay) * i) / n) / TILE);
    if ((tx === t0x && ty === t0y) || (tx === t1x && ty === t1y)) continue;
    if (!isFreeTile(map, tx, ty)) return false;
  }
  return true;
}

/**
 * Movement for fliers: blocked only by walls/void and map bounds (water, rocks and hazards are flown over).
 * `ghost` ignores walls too (haunts drifting through stone). Returns the displacement.
 */
export function moveFlying(map: IMap, e: Entity, dx: number, dy: number, ghost = false): { x: number; y: number } {
  const x0 = e.x, y0 = e.y;
  const hw = e.w / 2;
  const maxX = map.width * TILE, maxY = map.height * TILE;
  const blocked = (x: number, y: number): boolean => {
    if (x - hw < 0 || x + hw > maxX || y - e.h < 0 || y > maxY) return true;
    if (ghost) return false;
    return isWallTile(map, Math.floor(x / TILE), Math.floor((y - 1) / TILE));
  };
  if (!blocked(e.x + dx, e.y)) e.x += dx;
  if (!blocked(e.x, e.y + dy)) e.y += dy;
  return { x: e.x - x0, y: e.y - y0 };
}
