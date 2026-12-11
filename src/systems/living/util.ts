/**
 * Shared helpers of the `living` system: guarded sfx/fx, camera culling, quality scaling, deterministic hashes and
 * small maths. Nothing here holds state.
 */
import type { Game } from '@/core/game';
import type { EmitOpts, SfxOpts } from '@/core/services';
import type { ObjectDef } from '@/core/schema/world';
import { TILE, type Rect } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';

/** Play the first sfx id that exists (silently nothing when audio or every id is missing). */
export function sfx(game: Game, ids: string | readonly string[], opts?: SfxOpts): void {
  const g = game as Partial<Game>;
  if (!g.audio) return;
  const list = typeof ids === 'string' ? [ids] : ids;
  const reg = g.content?.sfx;
  const id = reg && reg.all().length ? list.find((i) => reg.has(i)) : list[0];
  if (!id) return;
  try { g.audio.sfx(id, opts); } catch { /* audio optional */ }
}

export function fx(game: Game, preset: string, x: number, y: number, opts?: EmitOpts): void {
  try { (game as Partial<Game>).fx?.emit(preset, x, y, opts); } catch { /* fx optional */ }
}

/** World px of an object's sprite anchor (bottom-centre of its footprint). */
export function anchorOf(o: WorldObject, def: ObjectDef): { x: number; y: number } {
  const [w, h] = def.size ?? [1, 1];
  return { x: (o.tx + w / 2) * TILE, y: (o.ty + h) * TILE };
}

/** Deterministic 0..1 hash of integers (identical on every client). */
export function hash01(a: number, b: number, c = 0): number {
  let h = (a * 374761393 + b * 668265263 + c * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Stable integer from a string (salts for hashes). */
export function strHash(s: string): number {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);

/** The camera's world rect (null without a camera). */
export function view(game: Game): Rect | null {
  try { return (game as Partial<Game>).camera?.bounds ?? null; } catch { return null; }
}

/** Is a world point inside the camera rect grown by `pad` px? (true without a camera: tests / headless). */
export function onScreen(game: Game, x: number, y: number, pad = 32): boolean {
  const b = view(game);
  if (!b) return true;
  return x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;
}

/** The local player's map + feet (null before a session / without players). */
export function localPos(game: Game): { mapId: string; x: number; y: number } | null {
  try {
    const e = game.player?.entity;
    if (!e || !e.mapId) return null;
    return { mapId: e.mapId, x: e.x, y: e.y };
  } catch { return null; }
}

/** The map the local player is viewing (null without a world / session). */
export function currentMap(game: Game): IMap | null {
  try {
    const p = localPos(game);
    if (!p) return null;
    return game.world.map(p.mapId);
  } catch { return null; }
}

/**
 * Cosmetic density 0.35..1: touch devices, `gfx.quality`/`fx.quality` = low and a renderer that dropped bloom scale
 * every local creature/emitter budget down.
 */
export function quality(game: Game): number {
  let q = 1;
  try { if (game.input?.mode === 'touch') q *= 0.6; } catch { /* */ }
  try {
    const s = game.settings;
    if (s?.get<string>('gfx.quality', 'auto') === 'low' || s?.get<string>('fx.quality', 'auto') === 'low') q *= 0.6;
  } catch { /* */ }
  return Math.max(0.35, q);
}

export function isOutdoor(map: IMap | null | undefined): boolean {
  if (!map) return false;
  return map.def.kind === 'outdoor' && map.def.sky !== false;
}

/** Minutes of the clock (360..1560) or NaN without a clock. */
export function minutes(game: Game): number {
  try { return game.clock.minutes; } catch { return NaN; }
}

export const tileOf = (px: number): number => Math.floor(px / TILE);
export const feet = (t: number): number => t * TILE + TILE - 2;
export const mid = (t: number): number => t * TILE + TILE / 2;

/** Is the weather wet (rain/storm) right now? */
export function wet(game: Game): boolean {
  try { const w = game.clock.weather; return w === 'rain' || w === 'storm'; } catch { return false; }
}

/** Distance in px between two points. */
export const dist = (ax: number, ay: number, bx: number, by: number): number => Math.hypot(ax - bx, ay - by);
