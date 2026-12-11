/**
 * Shared helpers of the world-basics system: guarded sfx/fx, footprint maths, connect masks, deterministic hashes,
 * and the per-player UI signal (authority -> one client: open a sign, a station, a toast).
 */
import type { Game } from '@/core/game';
import type { SfxOpts, EmitOpts } from '@/core/services';
import type { ObjectDef } from '@/core/schema/world';
import { TILE, type Dir, type PlayerId } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';

/** Play the first sfx id that exists in content (silently nothing when audio or every id is missing). */
export function sfx(game: Game, ids: string | string[], opts?: SfxOpts): void {
  const g = game as Partial<Game>;
  if (!g.audio) return;
  const list = Array.isArray(ids) ? ids : [ids];
  const reg = g.content?.sfx;
  const id = reg && reg.all().length ? list.find((i) => reg.has(i)) : list[0];
  if (!id) return;
  try { g.audio.sfx(id, opts); } catch { /* audio optional */ }
}

export function fx(game: Game, preset: string, x: number, y: number, opts?: EmitOpts): void {
  try { (game as Partial<Game>).fx?.emit(preset, x, y, opts); } catch { /* fx optional */ }
}

export function pop(game: Game, key: string | number, amount = 0.6): void {
  try { (game as Partial<Game>).fx?.pop?.(key, amount); } catch { /* fx optional */ }
}

export function size(def: ObjectDef): [number, number] { return def.size ?? [1, 1]; }

/** World px of an object's sprite anchor (bottom-centre of its footprint). */
export function anchorOf(o: WorldObject, def: ObjectDef): { x: number; y: number } {
  const [w, h] = size(def);
  return { x: (o.tx + w / 2) * TILE, y: (o.ty + h) * TILE };
}

export function inFootprint(o: WorldObject, def: ObjectDef, tx: number, ty: number): boolean {
  const [w, h] = size(def);
  return tx >= o.tx && tx < o.tx + w && ty >= o.ty && ty < o.ty + h;
}

/** 4-bit neighbour mask (N1 E2 S4 W8) of objects sharing a `connects` group. */
export function connectMask(map: IMap, o: WorldObject, group: string | undefined, def: (t: string) => ObjectDef): number {
  if (!group) return 0;
  let m = 0;
  const at = (dx: number, dy: number): boolean => {
    const n = map.objectAt(o.tx + dx, o.ty + dy);
    return !!n && n.uid !== o.uid && def(n.type).connects === group;
  };
  if (at(0, -1)) m |= 1;
  if (at(1, 0)) m |= 2;
  if (at(0, 1)) m |= 4;
  if (at(-1, 0)) m |= 8;
  return m;
}

/** Deterministic 0..1 hash of integers (identical on every client). */
export function hash01(a: number, b: number, c = 0): number {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

/** Player-facing name of an object (def.name or a readable id). */
export function nameOf(def: ObjectDef): string {
  return def.name ?? def.id.split('.').pop()!.replace(/_/g, ' ');
}

/** Format minutes since midnight as "9:00 am". */
export function clockText(game: Game, minutes: number): string {
  try { return game.clock.format(minutes); } catch {
    const h = Math.floor(minutes / 60) % 24, m = minutes % 60;
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
  }
}

/** Messages the authority sends to ONE player's client. */
export type UiMsg =
  | { kind: 'sign'; player: PlayerId; map: string; uid: number }
  | { kind: 'station'; player: PlayerId; station: string; name: string }
  | { kind: 'lore'; player: PlayerId; lore: string; map: string; uid: number }
  | { kind: 'door'; player: PlayerId; map: string; uid: number };

export function localId(game: Game): PlayerId | null {
  try { return game.net.localId; } catch { return null; }
}

/** Absolute game minute (day index * 1440 + minutes) - for "open since" stamps. */
export function absMinutes(game: Game): number {
  return (game.clock.dayIndex ?? 0) * 1440 + game.clock.minutes;
}

/** True when something solid (avatar / NPC / animal) stands in the tile. Drops/critters do not count. */
export function tileOccupied(map: IMap, tx: number, ty: number, ignore?: number): boolean {
  const x0 = tx * TILE, y0 = ty * TILE, x1 = x0 + TILE, y1 = y0 + TILE;
  for (const e of map.entities) {
    if (e.id === ignore || e.kind === 'drop' || e.kind === 'critter' || e.kind === 'projectile') continue;
    if (e.x + e.w / 2 > x0 && e.x - e.w / 2 < x1 && e.y > y0 && e.y - e.h < y1) return true;
  }
  return false;
}
