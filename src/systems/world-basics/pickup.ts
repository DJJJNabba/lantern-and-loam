/**
 * Picking up player-placeable objects whose interact does something else (benches, lamps, signs, stations):
 * hitting them with any tool returns them to the bag (`remove: 'hand'` + `item` only). Plain `remove: 'hand'`
 * objects without a behaviour are picked up by the players provider's interact fallback.
 */
import type { UseCtx, WorldObject } from '@/core/world';
import { anchorOf, fx, sfx } from './util';

/** (authority) Behaviour `onUse` helper. Returns true when the object was picked up (or refused with a message). */
export function toolPickup(o: WorldObject, ctx: UseCtx): boolean {
  if (!ctx.tool || ctx.tool === 'watering_can' || ctx.tool === 'fishing_rod') return false;
  const game = ctx.game;
  const def = game.world.objectDef(o.type);
  if (def.remove !== 'hand' || !def.item) return false;
  // The players service owns the pickup rules (ARCHITECTURE §12: protected fixtures, in use, containers, bag room).
  if (game.systems.has('players')) {
    const players = game.systems.get('players') as unknown as {
      pickUpObject?(m: typeof ctx.map, o: WorldObject, p: typeof ctx.player): boolean;
    };
    // Refusals throw ActionErrors (codes protected / in_use / full / confirm_spill) the client shows or confirms.
    if (players.pickUpObject) return players.pickUpObject(ctx.map, o, ctx.player);
  }
  const m = ctx.map as typeof ctx.map & { canPlayerRemove?(o: WorldObject, p?: unknown): boolean };
  if (typeof m.canPlayerRemove === 'function' && !m.canPlayerRemove(o, ctx.player)) { ctx.player.notify('That belongs here. Best leave it be.'); return true; }
  const items = o.state.items;
  if (Array.isArray(items) && items.some((s) => s !== null)) { ctx.player.notify('Empty it first.'); return true; }
  const sit = o.state.sit;
  if (sit && typeof sit === 'object' && Object.keys(sit).length) { ctx.player.notify('Someone is sitting there.'); return true; }
  if (ctx.player.inventory.room({ id: def.item, qty: 1 }) < 1) { ctx.player.notify('Your bag is full.', { kind: 'bad' }); return true; }
  const a = anchorOf(o, def);
  ctx.map.removeObject(o, ctx.player);
  ctx.player.give(def.item, 1, { source: 'pickup' });
  sfx(game, ['item.pickup'], { x: a.x, y: a.y - 4, mapId: ctx.map.id, vary: 0.06 });
  fx(game, 'dust', a.x, a.y - 2, { count: 5, mapId: ctx.map.id });
  return true;
}
