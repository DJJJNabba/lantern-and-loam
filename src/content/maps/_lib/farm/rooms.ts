/**
 * Interior room helpers for the farmhouse tiers and farm-building templates. Owner: map-farm.
 * Wall rule (src/art/interiors/README.md): 1 cap row + 2 face rows on the north, 1-wide cap columns on the sides,
 * a cap row on the south; everything outside the room is `void`. Wall pieces (windows, scrolls, shelves) sit on the
 * lower face row (y = top + 2) and are placed with `wallPiece` (the builder refuses objects on solid terrain, so they
 * fall back to decor sprites drawn on the wall — non-interactive, which is fine for windows and scrolls).
 */
import type { MapBuilder, MapBuildCtx, Warp } from '@/core/world';
import type { Json } from '@/core/types';
import { hasObject } from './kit';

export interface RoomSpec { x: number; y: number; w: number; h: number; wall: string; floor: string }

/** Paint a room box at (x, y) of size w×h (walls included). Floor = x+1..x+w-2, y+3..y+h-2. */
export function room(m: MapBuilder, r: RoomSpec): void {
  m.rect(r.wall, r.x, r.y, r.w, r.h);
  m.rect(r.floor, r.x + 1, r.y + 3, r.w - 2, r.h - 4);
}

/** Furniture: object when defined, else nothing (missing defs must never break a room). */
export function put(m: MapBuilder, ctx: MapBuildCtx, id: string, tx: number, ty: number, state?: Record<string, Json>): boolean {
  if (!hasObject(ctx, id)) return false;
  return m.object(id, tx, ty, state);
}

/** A wall-mounted piece on the lower face row: real object if the def allows it, else its sprite as decor. */
export function wallPiece(m: MapBuilder, ctx: MapBuildCtx, id: string, tx: number, ty: number, w = 1): void {
  if (put(m, ctx, id, tx, ty)) return;
  m.decor(`obj.${id}`, tx, ty, { dx: (w - 1) * 8 });
}

/**
 * Exit mat + walk warp on the south floor row, `entry` spot just inside (facing up), `default` beside it.
 * `mat` = left tile of the 2-wide mat.
 */
export function exitMat(m: MapBuilder, ctx: MapBuildCtx, matX: number, matY: number, to: Warp['to']): void {
  put(m, ctx, 'furn.entry_mat', matX, matY);
  m.warp({ area: { x: matX, y: matY, w: 2, h: 1 }, to: { facing: 'down', ...to }, kind: 'walk' });
  m.spot('entry', matX, matY - 1, 'up');
  m.spot('default', matX, matY - 1, 'up');
}

/**
 * Where a farm-building template's exit leads. The instantiating system (building/farm-buildings) opens
 * `int.<template>:<key>` with params `{ map, tx, ty }` = the OUTDOOR tile in front of the building's door
 * (door tile from ObjectDef props.door + (0, 1)). Without params (dev tools, the glasshouse warp on `farm`), the exit
 * falls back to spot `door.<fallbackSpot>` on `farm`.
 */
export function exitTarget(ctx: MapBuildCtx, fallbackSpot: string): Warp['to'] {
  const p = ctx.params ?? {};
  const map = typeof p.map === 'string' ? p.map : 'farm';
  if (typeof p.tx === 'number' && typeof p.ty === 'number') return { map, tx: p.tx, ty: p.ty, facing: 'down' };
  if (typeof p.spot === 'string') return { map, spot: p.spot, facing: 'down' };
  return { map: 'farm', spot: `door.${fallbackSpot}`, facing: 'down' };
}
