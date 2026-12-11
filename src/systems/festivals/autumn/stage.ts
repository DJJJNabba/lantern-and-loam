/**
 * Staging helpers for the autumn/winter festival modules (owner: festivals-b): place props near a tile, stand a
 * villager at a festival-only spot near a tile, read an item / npc safely. Thin adapters over FestivalCtx.
 */
import type { Game } from '@/core/game';
import type { Dir, Json } from '@/core/types';
import type { FestivalCtx } from '../core/types';

/** Place an object at the first free tile near (tx, ty). Returns the uid or null. */
export function placeNear(ctx: FestivalCtx, type: string, tx: number, ty: number, r = 3, state?: Record<string, Json>, map?: string): number | null {
  const at = ctx.decor.place(type, tx, ty, state, map ? { map } : undefined);
  if (at !== null) return at;
  for (let k = 1; k <= r; k++) for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== k) continue;
    const uid = ctx.decor.place(type, tx + dx, ty + dy, state, map ? { map } : undefined);
    if (uid !== null) return uid;
  }
  return null;
}

/** A villager stands (or sits) at a festival-only spot on the first free tile near (tx, ty). */
export function stand(ctx: FestivalCtx, npc: string, tx: number, ty: number, facing: Dir = 'down', doing?: string, map?: string): void {
  if (!ctx.game.content.npcs.has(npc)) return;
  const name = `festb.${ctx.id}.${npc}`;
  const free = ctx.decor.free(tx, ty, 4, map) ?? { tx, ty };
  ctx.decor.spot(name, free.tx, free.ty, facing, map);
  ctx.crowd.place(npc, name, { facing, ...(doing ? { doing } : {}), ...(map ? { map } : {}) });
}

/** Stand a villager at an existing map spot if the venue has it, else near a fallback tile. */
export function standAt(ctx: FestivalCtx, npc: string, spot: string, fallback: [number, number], facing: Dir = 'down', doing?: string): void {
  if (!ctx.game.content.npcs.has(npc)) return;
  const has = !!ctx.map?.spot(spot);
  if (has) ctx.crowd.place(npc, spot, { facing, ...(doing ? { doing } : {}) });
  else stand(ctx, npc, fallback[0], fallback[1], facing, doing);
}

export const ALL_NPCS = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune', 'oriel', 'posy', 'hale', 'odessa', 'pim',
  'juno', 'fen', 'yew', 'berto', 'hollis', 'maren', 'linnet', 'garrick', 'sable', 'bram', 'nessa', 'anselm', 'thessaly', 'ysolde', 'stellan'] as const;

export function npcName(game: Game, id: string): string { return game.content.npcs.find(id)?.name ?? id; }

/** World px of a villager on the local map, if materialised. */
export function npcPos(game: Game, id: string): { x: number; y: number } | null {
  if (!game.systems.has('npc')) return null;
  try { const e = game.systems.get('npc').entity(id); return e ? { x: e.x, y: e.y } : null; } catch { return null; }
}

/** The local player's map id (null before a session). */
export function localMap(game: Game): string | null {
  try { return game.player?.mapId ?? null; } catch { return null; }
}

/** A small per-game (not per-module) scratch for client-only cosmetic state: never gameplay state. */
const scratch = new WeakMap<Game, Record<string, unknown>>();
export function local<T>(game: Game, key: string, init: () => T): T {
  let s = scratch.get(game);
  if (!s) { s = {}; scratch.set(game, s); }
  if (!(key in s)) s[key] = init();
  return s[key] as T;
}
export function resetLocal(game: Game, prefix: string): void {
  const s = scratch.get(game); if (!s) return;
  for (const k of Object.keys(s)) if (k.startsWith(prefix)) delete s[k];
}

/** Safe sfx (local unless a position is given). */
export function sfx(game: Game, id: string, at?: { x: number; y: number; mapId?: string }): void {
  try { game.audio?.sfx(id, at ? { x: at.x, y: at.y, ...(at.mapId ? { mapId: at.mapId } : {}) } : { local: true } as never); } catch { /* audio optional */ }
}

/** Read the festival store's active record on any client. */
export function activeData(game: Game, id: string): Readonly<Record<string, Json>> | null {
  if (!game.systems.has('festivals')) return null;
  try {
    type A = { id: string; data: Record<string, Json> } | null;
    const f = (game.systems as unknown as { get(id: string): unknown }).get('festivals') as { active: A | (() => A) };
    const a = typeof f.active === 'function' ? f.active() : f.active;
    return a && a.id === id ? a.data : null;
  } catch { return null; }
}

/**
 * `ctx.update` from inside an activity's `input` runs while the framework is itself updating the `festivals` store
 * (the run draft), and the nested write is lost. Defer it to a microtask: it still runs on the authority, before the
 * action's promise resolves for the caller. (Reported to festivals-a; harmless once the core supports nesting.)
 */
export function updateSoon(ctx: FestivalCtx, fn: (d: Record<string, Json>) => void): void {
  queueMicrotask(() => { try { ctx.update(fn); } catch (e) { ctx.game.debug.log('festivals', 'deferred update failed', e); } });
}
