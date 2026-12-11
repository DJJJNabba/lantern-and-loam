/**
 * Built-in item handlers (registered through `world.onItem`, low priority so systems can override) and the 'bed'
 * object behaviour:
 *  - placeables (`ItemDef.places`): canPlace + no avatar in the footprint -> placeObject, consume one, sfx + dust.
 *  - edibles (`ItemDef.edible`): restore energy/health (quality scales), add buffs, consume one, sfx.
 */
import type { Game } from '@/core/game';
import type { SfxOpts } from '@/core/services';
import { TILE, type Json } from '@/core/types';
import type { UseCtx } from '@/core/world';
import { foodValue, type Player } from './player';
import type { PlayersService } from './service';

export const PLACE_PRIORITY = -10;
export const EAT_PRIORITY = -20;

/** Play the first sfx id that exists in content (silently nothing if none does). */
export function sfx(game: Game, ids: string | string[], opts?: SfxOpts): void {
  const g = game as Partial<Game>;
  if (!g.audio) return;
  const list = Array.isArray(ids) ? ids : [ids];
  const reg = game.content?.sfx;
  const id = reg && reg.all().length ? list.find((i) => reg.has(i)) : list[0];
  if (!id) return;
  try { g.audio.sfx(id, opts); } catch { /* audio optional */ }
}

export function emitFx(game: Game, preset: string, x: number, y: number, opts?: Parameters<Game['fx']['emit']>[3]): void {
  try { (game as Partial<Game>).fx?.emit(preset, x, y, opts); } catch { /* fx optional */ }
}

/** Is any avatar/creature standing in the footprint (placing a solid object there would trap it)? */
function occupied(ctx: UseCtx, tx: number, ty: number, w: number, h: number): boolean {
  const x0 = tx * TILE, y0 = ty * TILE, x1 = (tx + w) * TILE, y1 = (ty + h) * TILE;
  for (const e of ctx.map.entities) {
    if (e.kind === 'drop' || e.kind === 'critter' || e.kind === 'projectile') continue;
    if (e.x + e.w / 2 > x0 && e.x - e.w / 2 < x1 && e.y > y0 && e.y - e.h < y1) return true;
  }
  return false;
}

export function registerItemHandlers(svc: PlayersService): void {
  const game = svc.game;
  const w = game.world;
  if (!w) return;

  // ---- placeables
  w.onItem((def) => !!def.places, (ctx) => {
    const type = ctx.item?.places;
    if (!type) return false;
    const { tx, ty } = ctx;
    if (!ctx.map.canPlace(type, tx, ty)) return false;
    const def = w.objectDef(type);
    const [sw, sh] = def.size ?? [1, 1];
    if (def.solid !== false && occupied(ctx, tx, ty, sw, sh)) return false;
    const state: Record<string, Json> = ctx.stack?.meta ? { ...(ctx.stack.meta as Record<string, Json>) } : {};
    const obj = ctx.map.placeObject(type, tx, ty, state, ctx.player);
    if (!obj) return false;
    ctx.player.consumeHeld(1);
    ctx.player.count('items_placed', 1);
    const cx = (tx + sw / 2) * TILE, cy = (ty + sh) * TILE - 2;
    sfx(game, ['item.place', 'item.drop'], { x: cx, y: cy, mapId: ctx.map.id, vary: 0.06 });
    emitFx(game, 'dust', cx, cy, { count: 6, mapId: ctx.map.id });
    return true;
  }, PLACE_PRIORITY);

  // ---- food & drink
  w.onItem((def) => !!def.edible && !def.places, (ctx) => {
    const item = ctx.item;
    const ed = item?.edible;
    if (!item || !ed || !ctx.stack) return false;
    const p = ctx.player;
    const v = foodValue(ed, ctx.stack.quality);
    if (p.energy >= p.maxEnergy && p.health >= p.maxHealth && !ed.buffs?.length) {
      p.notify("You're not hungry right now.");
      return true;
    }
    p.consumeHeld(1);
    p.restore(v.energy, v.health);
    for (const b of ed.buffs ?? []) p.addBuff(b, `food:${item.id}`);
    p.count('items_eaten', 1);
    const e = p.entity;
    sfx(game, ed.drink ? ['item.drink', 'item.eat', 'water.bubbles'] : ['item.eat', 'item.pickup'], { x: e.x, y: e.y, mapId: ctx.map.id, vary: 0.08 });
    try { (game as Partial<Game>).fx?.text(`+${v.energy}`, e.x, e.y - 30, { color: [0.55, 0.9, 0.45, 1], mapId: ctx.map.id }); } catch { /* fx optional */ }
    const pl = svc.get(p.id) as Player | undefined;
    if (pl) bumpAct(pl, 'eat', item.id);
    return true;
  }, EAT_PRIORITY);

  // ---- beds
  if (!w.behaviors.get('bed')) {
    w.behaviors.register({
      id: 'bed',
      onInteract(obj, ctx) {
        svc.askBed(ctx.player.id, obj.uid, obj.mapId);
        return true;
      },
      prompt() { return 'Sleep'; },
    });
  }
}

/** Record an action on the public avatar (remote clients animate it). */
export function bumpAct(p: Player, kind: 'use' | 'interact' | 'eat' | 'place', item: string | null): void {
  const prev = p.avatarStore.value.act;
  p.avatarStore.patch(['act'], { kind, item, facing: p.entity.facing, seq: (prev?.seq ?? 0) + 1 });
}
