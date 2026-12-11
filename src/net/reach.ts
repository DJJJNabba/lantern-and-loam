/**
 * Authority reach checks shared by action handlers (QA-COOP-01/-06/-09): "is this player within N tiles of an
 * object / zone / spot / tile on a map?". Guests send intent, the host validates against the player's own
 * (replicated) position — never a client-supplied place.
 *
 *   import { near, requireNear } from '@/net/reach';
 *   requireNear(game, ctx.player, [{ map: 'int.pasture_hut', spot: 'counter' }, { map: 'int.pasture_hut', zone: 'shop.pasture' }], 4,
 *     'Step up to the pasture counter first.');
 *
 * Distances are measured in tiles from the player's feet tile to the nearest tile of the target's rect (Euclidean).
 * A player without a position on a world map (headless tests without a world) passes: there is nothing to check.
 *
 * Policy: the checks are ENFORCED in co-op sessions (host and guests alike: `enforced(game)`), and skipped in solo,
 * where nobody shares the wallet/world and the only client is the player's own (solo UI only offers these actions at
 * the right place anyway; headless solo tests and scripted scenarios call them directly).
 */
import type { Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { IPlayer } from '@/core/player';
import { TILE, type Rect } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';

/** One place on a map. Give exactly one of spot / zone / object / rect (tile units). */
export interface Place {
  map: string;
  spot?: string;
  zone?: string;
  /** Object type (or behaviour) id, or a predicate over the map's objects. */
  object?: string | ((o: WorldObject) => boolean);
  rect?: Rect;
}

/** The player's feet tile and map, or null when it has no position (fallback players). */
export function feetTile(p: IPlayer): { map: string; tx: number; ty: number } | null {
  try {
    const e = p.entity;
    if (!e || !Number.isFinite(e.x) || !Number.isFinite(e.y)) return null;
    return { map: e.mapId ?? p.mapId, tx: Math.floor(e.x / TILE), ty: Math.floor((e.y - 1) / TILE) };
  } catch { return null; }
}

/** Distance (tiles) from a tile to the nearest tile of a rect. */
export function rectDistance(tx: number, ty: number, r: Rect): number {
  const dx = Math.max(r.x - tx, 0, tx - (r.x + Math.max(1, r.w) - 1));
  const dy = Math.max(r.y - ty, 0, ty - (r.y + Math.max(1, r.h) - 1));
  return Math.hypot(dx, dy);
}

function mapOf(game: Game, id: string): IMap | null {
  try { return game.world?.hasMap(id) ? game.world.map(id) : null; } catch { return null; }
}

function objectSize(game: Game, type: string): { w: number; h: number } {
  try { const s = game.content.objects.find(type)?.size; if (s) return { w: s[0] ?? 1, h: s[1] ?? 1 }; } catch { /* unknown */ }
  return { w: 1, h: 1 };
}

/** Rects (tile units) a place resolves to on its map (empty when the map/spot/zone/object is unknown). */
export function placeRects(game: Game, place: Place): Rect[] {
  const m = mapOf(game, place.map);
  if (!m) return [];
  if (place.rect) return [place.rect];
  if (place.spot) { const s = m.spot(place.spot); return s ? [{ x: s.tx, y: s.ty, w: 1, h: 1 }] : []; }
  if (place.zone) return m.zones.filter((z) => z.id === place.zone).map((z) => z.area);
  if (place.object) {
    const objs = typeof place.object === 'string' ? m.objectsOf(place.object) : allObjects(m).filter(place.object);
    return objs.map((o) => { const s = objectSize(game, o.type); return { x: o.tx, y: o.ty, w: s.w, h: s.h }; });
  }
  return [];
}

function allObjects(m: IMap): WorldObject[] {
  try { return m.objectsIn({ x: 0, y: 0, w: 4096, h: 4096 }); } catch { return []; }
}

/** Distance in tiles from the player to the closest of the places on the player's map (Infinity if none there). */
export function distanceTo(game: Game, p: IPlayer, places: Place | Place[]): number {
  const at = feetTile(p);
  if (!at || !mapOf(game, at.map)) return 0; // no position / no world model (headless): nothing to check
  let best = Infinity;
  for (const pl of Array.isArray(places) ? places : [places]) {
    if (pl.map !== at.map) continue;
    for (const r of placeRects(game, pl)) best = Math.min(best, rectDistance(at.tx, at.ty, r));
  }
  return best;
}

/** Is the player on one of the places' maps and within `tiles` of it? Players without a position pass. */
export function near(game: Game, p: IPlayer, places: Place | Place[], tiles = 3): boolean {
  return distanceTo(game, p, places) <= tiles;
}

/** Are reach checks enforced right now? (co-op: yes, for every player; solo: no) */
export function enforced(game: Game): boolean {
  try { return game.net.mode !== 'solo'; } catch { return false; }
}

/** Throw a readable ActionError (code `reach`) unless `near(...)`. No-op when not `enforced` (solo). */
export function requireNear(game: Game, p: IPlayer, places: Place | Place[], tiles: number, message: string, code = 'reach'): void {
  if (enforced(game) && !near(game, p, places, tiles)) throw new ActionError(message, code);
}
