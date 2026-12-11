/**
 * Picking objects back up (ARCHITECTURE §12), shared by the interact fallback, `player.pickup` and other systems'
 * tool pickups (world-basics): protected map fixtures are refused, an object another player is using (sitting on it,
 * sleeping in it, looking into it, `state.user`) is refused, and a non-empty container asks first: the action throws
 * `ActionError(code 'confirm_spill')`; the client asks the player and retries with `spill: true`, which pours the
 * contents out as drops (they magnet straight into the bag) before the object is picked up.
 */
import { ActionError } from '@/core/net';
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import { TILE, type ItemStack, type Json, type PlayerId } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';
import { sfx } from './items';
import { removable } from './prompts';
import type { PlayersService } from './service';

export type PickupRefusal = 'protected' | 'in_use' | 'not_empty' | 'full' | 'not_removable';
export interface PickupCheck { ok: boolean; code?: PickupRefusal; text?: string; items?: number; by?: PlayerId }

/** Code of the ActionError asking the client to confirm spilling a container's contents. */
export const CONFIRM_SPILL = 'confirm_spill';

function stacksIn(obj: WorldObject): ItemStack[] {
  const items = obj.state.items;
  if (!Array.isArray(items)) return [];
  return items.filter((s): s is ItemStack & Json => !!s && typeof s === 'object' && !Array.isArray(s) && typeof (s as { id?: unknown }).id === 'string') as unknown as ItemStack[];
}

/** Another player using the object right now (sitting / sleeping on it, a container they have open, `state.user`), or null. */
export function inUseBy(svc: PlayersService, map: IMap, obj: WorldObject, me: PlayerId): PlayerId | null {
  const game = svc.game;
  const sit = obj.state.sit;
  if (sit && typeof sit === 'object' && !Array.isArray(sit)) {
    for (const v of Object.values(sit)) if (typeof v === 'string' && v !== me) return v;
  }
  for (const k of ['user', 'usedBy', 'player'] as const) {
    const v = obj.state[k];
    if (typeof v === 'string' && v !== me && svc.known(v)) return v;
  }
  // containers open on someone's screen (menu.viewers: "<map>:<uid>" -> player ids)
  try {
    const hub = game.state as unknown as { get?(id: string): { value: Record<string, unknown> } | undefined };
    const viewers = hub.get?.('menu.viewers')?.value?.[`${map.id}:${obj.uid}`];
    if (Array.isArray(viewers)) for (const v of viewers) if (typeof v === 'string' && v !== me) return v;
  } catch { /* menu not installed */ }
  // posed avatars (bed, seat) inside the footprint
  const def = game.world.objectDef(obj.type);
  const [w, h] = def.size ?? [1, 1];
  const x0 = obj.tx * TILE, y0 = obj.ty * TILE, x1 = (obj.tx + w) * TILE, y1 = (obj.ty + h) * TILE;
  for (const p of svc.onMap(map.id)) {
    if (p.id === me) continue;
    const pose = svc.poseOf(p.id);
    if (!pose) continue;
    const e = svc.worldEntityOf(p.id);
    const px = pose.x ?? e?.x, py = pose.y ?? e?.y;
    if (px === undefined || py === undefined) continue;
    if (px >= x0 - 2 && px <= x1 + 2 && py >= y0 - 2 && py <= y1 + 6) return p.id;
  }
  return null;
}

/** Can `player` pick this object up by hand right now? */
export function checkPickup(svc: PlayersService, map: IMap, obj: WorldObject, player: IPlayer, opts: { spill?: boolean } = {}): PickupCheck {
  const game = svc.game;
  const def = game.world.objectDef(obj.type);
  if (def.remove !== 'hand' || !def.item) return { ok: false, code: 'not_removable', text: "That doesn't come up by hand." };
  const pl = svc.get(player.id);
  if (!pl || !removable(map, obj, pl)) return { ok: false, code: 'protected', text: 'That belongs here. Best leave it be.' };
  const by = inUseBy(svc, map, obj, player.id);
  if (by) {
    const name = svc.get(by)?.name || 'Someone';
    return { ok: false, code: 'in_use', by, text: `${name} is using that right now.` };
  }
  const items = stacksIn(obj);
  const n = items.reduce((a, s) => a + (Number(s.qty) || 0), 0);
  if (n > 0 && !opts.spill) {
    return { ok: false, code: 'not_empty', items: n, text: `The ${def.name ?? 'container'} still holds ${n} item${n === 1 ? '' : 's'}. Tip them out and pick it up?` };
  }
  if (player.inventory.room({ id: def.item, qty: 1 }) < 1) return { ok: false, code: 'full', text: 'Your bag is full.' };
  return { ok: true, items: n };
}

/**
 * (authority) Pick an object up into the player's bag, honouring every rule above. Throws ActionError with the
 * refusal (codes 'protected', 'in_use', 'full', CONFIRM_SPILL). Returns true when picked up.
 */
export function pickUpObject(svc: PlayersService, map: IMap, obj: WorldObject, player: IPlayer, opts: { spill?: boolean } = {}): boolean {
  const game = svc.game;
  const c = checkPickup(svc, map, obj, player, opts);
  if (!c.ok) {
    if (c.code === 'not_removable') return false;
    throw new ActionError(c.text ?? 'You cannot pick that up.', c.code === 'not_empty' ? CONFIRM_SPILL : c.code ?? 'refused');
  }
  const def = game.world.objectDef(obj.type);
  const [sw, sh] = def.size ?? [1, 1];
  const x = (obj.tx + sw / 2) * TILE, y = (obj.ty + sh) * TILE - 4;
  const spill = stacksIn(obj);
  map.removeObject(obj, player);
  for (const s of spill) svc.spawnDrop(map.id, x, y, { ...s }, { scatter: true });
  player.give(def.item!, 1, { source: 'pickup' });
  sfx(game, 'item.pickup', { x, y, mapId: map.id, vary: 0.06 });
  try { (game as Partial<Game>).fx?.emit('dust', x, y - 2, { count: 5, mapId: map.id }); } catch { /* fx optional */ }
  return true;
}
