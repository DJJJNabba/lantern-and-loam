/**
 * Placement rules on top of the players provider's built-in placeable handler (`world.onItem`, priority -10):
 *  - refuse placing on warps, named spots (NPC paths, arrival points, doors) - a handler at priority -5 that
 *    answers "handled" with a message, so the built-in never runs for those tiles;
 *  - directional objects (`props.facings: true`, frames 0..3 = down, right, up, left) are placed facing the player
 *    (state `dir`) by this module;
 *  - a ghost preview of the held `places` item on the aimed tile (green when it fits, red when not), drawn for the
 *    local player through a world draw hook.
 */
import type { Game } from '@/core/game';
import type { ObjectDef } from '@/core/schema/world';
import type { IRenderer } from '@/core/render';
import { PAL_WHITE, type AtlasData, type Frame, type ISpriteStore } from '@/core/art';
import { TILE, type Dir, type Json } from '@/core/types';
import type { IMap, UseCtx } from '@/core/world';
import { OPPOSITE, fx, sfx, size } from './util';

export const REFUSE_PRIORITY = -5;
export const DIR_FRAME: Record<Dir, number> = { down: 0, right: 1, up: 2, left: 3 };

/** Why a footprint may not take a player-placed object (warps / spots), or null. */
export function placementRefusal(map: IMap, def: ObjectDef, tx: number, ty: number): string | null {
  const [w, h] = size(def);
  for (let x = tx; x < tx + w; x++) {
    for (let y = ty; y < ty + h; y++) {
      for (const wp of map.warps) {
        if (x >= wp.area.x && x < wp.area.x + wp.area.w && y >= wp.area.y && y < wp.area.y + wp.area.h) {
          return wp.kind === 'door' ? 'Keep the doorway clear.' : 'That would block the way through.';
        }
      }
      for (const s of map.spots) if (s.tx === x && s.ty === y) return s.name.startsWith('door.') ? 'Keep the doorway clear.' : 'Folk walk through here. Find another spot.';
    }
  }
  return null;
}

function occupied(map: IMap, tx: number, ty: number, w: number, h: number): boolean {
  const x0 = tx * TILE, y0 = ty * TILE, x1 = (tx + w) * TILE, y1 = (ty + h) * TILE;
  for (const e of map.entities) {
    if (e.kind === 'drop' || e.kind === 'critter' || e.kind === 'projectile') continue;
    if (e.x + e.w / 2 > x0 && e.x - e.w / 2 < x1 && e.y > y0 && e.y - e.h < y1) return true;
  }
  return false;
}

/** Full check used by the ghost (same rules as the authority). */
export function canPlaceHere(game: Game, map: IMap, type: string, tx: number, ty: number): boolean {
  const def = game.world.objectDef(type);
  const [w, h] = size(def);
  if (!map.canPlace(type, tx, ty)) return false;
  if (placementRefusal(map, def, tx, ty)) return false;
  if (def.solid !== false && def.layer !== 'floor' && occupied(map, tx, ty, w, h)) return false;
  return true;
}

export function registerPlacement(game: Game): void {
  const w = game.world;
  w.onItem((d) => !!d.places, (ctx: UseCtx) => {
    const type = ctx.item?.places;
    if (!type) return false;
    const def = w.objectDef(type);
    const why = placementRefusal(ctx.map, def, ctx.tx, ctx.ty);
    if (why) {
      ctx.player.notify(why);
      sfx(game, ['ui.error'], { local: true, volume: 0.4 });
      return true;
    }
    if (def.props?.facings !== true) return false;          // the built-in handler places it
    if (!ctx.map.canPlace(type, ctx.tx, ctx.ty)) return false;
    const [sw, sh] = size(def);
    if (def.solid !== false && occupied(ctx.map, ctx.tx, ctx.ty, sw, sh)) return false;
    const state: Record<string, Json> = ctx.stack?.meta ? { ...(ctx.stack.meta as Record<string, Json>) } : {};
    state.dir = OPPOSITE[ctx.player.facing];
    if (!ctx.map.placeObject(type, ctx.tx, ctx.ty, state, ctx.player)) return false;
    ctx.player.consumeHeld(1);
    const cx = (ctx.tx + sw / 2) * TILE, cy = (ctx.ty + sh) * TILE - 2;
    sfx(game, ['item.place', 'item.drop'], { x: cx, y: cy, mapId: ctx.map.id, vary: 0.06 });
    fx(game, 'dust', cx, cy, { count: 6, mapId: ctx.map.id });
    return true;
  }, REFUSE_PRIORITY);
}

const texels = new WeakMap<AtlasData, Frame | null>();
/** A 1x1 opaque white texel of the atlas (palette index PAL_WHITE), cached per atlas. */
function whiteTexel(sprites: ISpriteStore | undefined): Frame | null {
  const atlas = sprites?.atlas;
  if (!atlas) return null;
  if (texels.has(atlas)) return texels.get(atlas)!;
  let found: Frame | null = null;
  outer: for (let p = 0; p < atlas.pages.length; p++) {
    const img = atlas.pages[p];
    for (let i = 0; i < img.idx.length; i++) {
      if (img.idx[i] !== PAL_WHITE || (img.alpha && img.alpha[i] !== 255)) continue;
      found = { sprite: 'wb.texel', index: 0, page: p, x: i % img.w, y: Math.floor(i / img.w), w: 1, h: 1, ax: 0, ay: 0 };
      break outer;
    }
  }
  texels.set(atlas, found);
  return found;
}

const OK_TINT: [number, number, number] = [0.45, 1, 0.5];
const NO_TINT: [number, number, number] = [1, 0.3, 0.3];

/** Draw hook: ghost of the held placeable on the aimed tile (local player only). */
export function placementGhost(game: Game) {
  const cmd = { sprite: '', frame: 0, x: 0, y: 0, layer: 'sorted' as const, sortY: 0, alpha: 0.6, tint: OK_TINT, lit: false };
  return (map: IMap, r: IRenderer): void => {
    let p;
    try { p = game.player; } catch { return; }
    if (!p?.entity || p.entity.mapId !== map.id || p.locked || p.asleep) return;
    if ((game as Partial<Game>).ui?.blocking) return;
    const held = p.held;
    if (!held) return;
    const item = game.content?.items?.find(held.id);
    const type = item?.places;
    if (!type) return;
    const t = p.target;
    if (!t) return;
    const def = game.world.objectDef(type);
    const [w, h] = size(def);
    const ok = canPlaceHere(game, map, type, t.tx, t.ty);
    cmd.sprite = def.sprite ?? `obj.${def.id}`;
    cmd.frame = def.props?.facings === true ? DIR_FRAME[OPPOSITE[p.facing]] : 0;
    cmd.x = (t.tx + w / 2) * TILE;
    cmd.y = (t.ty + h) * TILE;
    cmd.sortY = cmd.y + 0.5;
    cmd.alpha = 0.5 + 0.12 * Math.sin(game.now * 5);
    cmd.tint = ok ? OK_TINT : NO_TINT;
    // footprint plate: soft fill + 1 px rim, green when it fits, red when it does not
    const f = whiteTexel((game as Partial<Game>).sprites);
    if (f) {
      const x0 = t.tx * TILE, y0 = t.ty * TILE, W = w * TILE, H = h * TILE;
      const tint = ok ? OK_TINT : NO_TINT;
      const a = 0.22 + 0.08 * Math.sin(game.now * 5);
      const bar = (x: number, y: number, bw: number, bh: number, alpha: number) =>
        r.sprite({ sprite: f, x, y, scaleX: bw, scaleY: bh, layer: 'detail', alpha, tint, lit: false });
      bar(x0, y0, W, H, a);
      bar(x0, y0, W, 1, 0.7); bar(x0, y0 + H - 1, W, 1, 0.7); bar(x0, y0 + 1, 1, H - 2, 0.7); bar(x0 + W - 1, y0 + 1, 1, H - 2, 0.7);
    }
    r.sprite(cmd);
  };
}
