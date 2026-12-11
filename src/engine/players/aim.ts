/**
 * Targeting helpers (pure where possible): the predictable aim rule, charge-area previews, gamepad right-stick aim.
 *   aim priority: touch tap / drag target > gamepad right stick (8-way, adjacent) > mouse within 1.5 tiles (kbm)
 *                 > the tile in front of the avatar.
 */
import type { ToolKind } from '@/core/schema/item';
import { DIR_VEC, TILE, type Dir, type TilePos, type Vec2 } from '@/core/types';
import type { Entity } from '@/core/world';
import { CHARGE_AREAS as TOOL_CHARGE_AREAS } from '@/content/items/tools';
import { reachTo } from './actions';
import { REACH_PX } from './service';

/** Pointer aims at its tile when within this many px of the avatar's body (1.5 tiles). */
export const POINTER_AIM_PX = TILE * 1.5;

/** [across, along] per charge level (src/content/items/tools.ts; fallback per docs/design/depths.md §7). */
export const CHARGE_AREAS: readonly (readonly [number, number])[] = Array.isArray(TOOL_CHARGE_AREAS) && TOOL_CHARGE_AREAS.length
  ? TOOL_CHARGE_AREAS : [[1, 1], [1, 3], [1, 5], [3, 3], [3, 5]];

export function frontTile(e: Pick<Entity, 'x' | 'y' | 'facing'>): TilePos {
  const v = DIR_VEC[e.facing];
  return { tx: Math.floor(e.x / TILE) + v.x, ty: Math.floor((e.y - 1) / TILE) + v.y };
}

export function feetTile(e: Pick<Entity, 'x' | 'y'>): TilePos {
  return { tx: Math.floor(e.x / TILE), ty: Math.floor((e.y - 1) / TILE) };
}

/** The mouse's tile when it is within 1.5 tiles of the body AND within reach; else null. */
export function pointerTile(e: Entity, w: Vec2): TilePos | null {
  const bx = e.x, by = e.y - 6;
  if (Math.hypot(w.x - bx, w.y - by) > POINTER_AIM_PX + TILE / 2) return null;
  const t = { tx: Math.floor(w.x / TILE), ty: Math.floor(w.y / TILE) };
  return reachTo(e, t.tx, t.ty) <= REACH_PX - 2 ? t : null;
}

/** 8-way adjacent tile in the direction of a stick vector (null inside the dead zone). */
export function stickTile(e: Entity, v: Vec2, dead = 0.45): TilePos | null {
  const l = Math.hypot(v.x, v.y);
  if (l < dead) return null;
  const a = Math.atan2(v.y, v.x);
  const oct = Math.round(a / (Math.PI / 4));
  const dx = Math.round(Math.cos(oct * Math.PI / 4)), dy = Math.round(Math.sin(oct * Math.PI / 4));
  const f = feetTile(e);
  return { tx: f.tx + dx, ty: f.ty + dy };
}

/** The facing that points from the body at a tile (null when the tile is under the body). */
export function facingToward(e: Pick<Entity, 'x' | 'y'>, t: TilePos): Dir | null {
  const dx = t.tx * TILE + TILE / 2 - e.x, dy = t.ty * TILE + TILE / 2 - (e.y - 6);
  if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return null;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
}

/**
 * Tiles a charged swing covers. Hoe / kettle-can / sickle: CHARGE_AREAS[level] = [across, along] forward from the
 * target. Axe / pickaxe: level 1 = the target and the two tiles beside it, level 2 = 3x3.
 */
export function chargeArea(kind: ToolKind | null, t: TilePos, facing: Dir, level: number): TilePos[] {
  if (level <= 0 || !kind) return [t];
  let across: number, along: number;
  if (kind === 'axe' || kind === 'pickaxe') { across = 3; along = level >= 2 ? 3 : 1; }
  else if (kind === 'hoe' || kind === 'watering_can' || kind === 'sickle') {
    const a = CHARGE_AREAS[Math.max(0, Math.min(CHARGE_AREAS.length - 1, level))] ?? [1, 1];
    across = a[0]; along = a[1];
  } else return [t];
  const f = DIR_VEC[facing];
  const side = { x: -f.y, y: f.x };
  const half = Math.floor(across / 2);
  const out: TilePos[] = [];
  for (let i = 0; i < along; i++) for (let j = -half; j <= half; j++) out.push({ tx: t.tx + f.x * i + side.x * j, ty: t.ty + f.y * i + side.y * j });
  return out;
}
