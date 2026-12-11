/**
 * Authority action handlers of the player service. Every handler uses `ctx.player` (never `game.player`).
 *   player.use      {tx, ty, px?, py?, facing?, charge?}   -> world.dispatchUse with the HELD stack; tool energy cost
 *   player.interact {tx, ty, px?, py?, facing?}            -> world.dispatchInteract, then hand pickup / door warps
 *   player.hotbar {slot}  player.sort {}  player.moveItem {from, to, source?, target?, qty?}
 *   player.drop {slot?, qty?}  player.trash {slot}  player.sleep {bed?, cancel?}
 *   player.pickup {tx, ty, spill?}                         -> pick an object up by hand (§12 rules, see pickup.ts)
 */
import { ActionError, type ActionCtx } from '@/core/net';
import type { Game } from '@/core/game';
import type { ToolKind } from '@/core/schema/item';
import { DIR_VEC, DIRS, TILE, type Dir } from '@/core/types';
import type { Entity, UseCtx } from '@/core/world';
import { bumpAct, sfx } from './items';
import { pickUpObject } from './pickup';
import type { Player } from './player';
import { REACH_PX, type InvRef, type PlayersService } from './service';
import { BACKPACK_SIZE, HOTBAR_SIZE } from './stores';

/**
 * `bx, by` = the acting client's own feet position when it sent the request: owner-moved avatars reach the host
 * ~100 ms late, so the reach check also accepts the client's position when it is plausibly close to the host's view.
 */
export interface UseArgs { tx: number; ty: number; px?: number; py?: number; facing?: Dir; charge?: number; bx?: number; by?: number }

/** How far (px) a client-reported position may be from the authority's copy of the avatar and still count. */
export const CLIENT_POS_SLACK = 40;
export interface MoveItemArgs { from: number; to: number; source?: InvRef; target?: InvRef; qty?: number }
export interface UseResult { handled: boolean }

export interface PlayerActions {
  use(a: UseArgs): Promise<UseResult>;
  interact(a: UseArgs): Promise<UseResult>;
  hotbar(a: { slot: number }): Promise<void>;
  sort(a?: Record<string, never>): Promise<void>;
  moveItem(a: MoveItemArgs): Promise<void>;
  drop(a: { slot?: number; qty?: number }): Promise<void>;
  trash(a: { slot: number }): Promise<void>;
  sleep(a: { bed?: number; cancel?: boolean }): Promise<{ asleep: boolean }>;
  /** Pick up the object on a tile by hand; `spill` confirms tipping out a non-empty container. */
  pickup(a: { tx: number; ty: number; spill?: boolean }): Promise<{ picked: boolean }>;
}

/** Distance from the avatar's body centre to the closest point of a tile. */
export function reachTo(e: Entity, tx: number, ty: number): number {
  const bx = e.x, by = e.y - 6;
  const cx = Math.max(tx * TILE, Math.min(tx * TILE + TILE, bx));
  const cy = Math.max(ty * TILE, Math.min(ty * TILE + TILE, by));
  return Math.hypot(bx - cx, by - cy);
}

export function toolKindOf(game: Game, id: string | null | undefined): ToolKind | null {
  const def = id ? game.content?.items?.find(id) : undefined;
  return def?.tool?.kind ?? (def?.weapon ? 'weapon' : null);
}

const int = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : d);

export function registerActions(svc: PlayersService): PlayerActions {
  const game = svc.game;
  const me = (ctx: ActionCtx): Player => {
    const p = svc.get(ctx.player.id);
    if (!p) throw new ActionError('Unknown player', 'no_player');
    return p;
  };

  const buildCtx = (p: Player, a: UseArgs, withHeld: boolean): UseCtx => {
    const w = game.world;
    if (!w) throw new ActionError('There is no world here.', 'no_world');
    if (p.asleep) throw new ActionError('You are asleep.', 'asleep');
    const tx = int(a?.tx, NaN), ty = int(a?.ty, NaN);
    if (!Number.isFinite(tx) || !Number.isFinite(ty)) throw new ActionError('Bad target.', 'bad_args');
    const e = p.entity;
    const map = w.map(e.mapId || p.mapId);
    if (!map.inBounds(tx, ty)) throw new ActionError('Bad target.', 'bad_args');
    let reach = reachTo(e, tx, ty);
    if (reach > REACH_PX && typeof a.bx === 'number' && typeof a.by === 'number' && Number.isFinite(a.bx) && Number.isFinite(a.by)
      && Math.hypot(a.bx - e.x, a.by - e.y) <= CLIENT_POS_SLACK) {
      reach = Math.min(reach, reachTo({ x: a.bx, y: a.by } as Entity, tx, ty));
    }
    if (reach > REACH_PX) throw new ActionError('That is too far away.', 'reach');
    const clampPx = (v: unknown, lo: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(lo + TILE - 0.01, v)) : lo + TILE / 2);
    const stack = withHeld ? p.held : null;
    const item = stack ? game.content?.items?.find(stack.id) ?? null : null;
    const tool = item?.tool?.kind ?? (item?.weapon ? 'weapon' : null);
    const facing = a.facing && DIRS.includes(a.facing) ? a.facing : e.facing;
    const charge = Math.max(0, Math.min(item?.tool?.charge ?? 0, int(a.charge, 0)));
    p.aim = { tx, ty };
    return {
      game, player: p, map, tx, ty, px: clampPx(a.px, tx * TILE), py: clampPx(a.py, ty * TILE), facing,
      stack: stack ? { id: stack.id, qty: stack.qty, ...(stack.quality ? { quality: stack.quality } : {}), ...(stack.meta ? { meta: stack.meta } : {}) } : null,
      item, tool, charge,
    };
  };

  const use = game.net.action<UseArgs, UseResult>('player.use', (ctx, a) => {
    const p = me(ctx);
    const u = buildCtx(p, a, true);
    const spec = u.item?.tool;
    if (u.tool && u.tool !== 'weapon' && p.energy <= 0) {
      p.notify('You are too tired to swing that. Rest a while.', { kind: 'bad' });
      throw new ActionError('You are too tired.', 'tired');
    }
    if (u.stack) bumpAct(p, 'use', u.stack.id);
    const handled = game.world.dispatchUse(u);
    if (spec?.energy && u.tool !== 'weapon') {
      const reduce = Math.max(0, p.stat(`${spec.kind}_energy`)) + Math.max(0, p.stat('energy_cost'));
      const cost = Math.max(0, spec.energy * (1 + u.charge) * skillMod(game, p, `energy.${spec.kind}`) - reduce);
      if (cost > 0) p.useEnergy(cost);
    }
    return { handled };
  });

  const interact = game.net.action<UseArgs, UseResult>('player.interact', (ctx, a) => {
    const p = me(ctx);
    const u = buildCtx(p, a, true);
    let handled = game.world.dispatchInteract(u);
    if (!handled) handled = pickupByHand(svc, p, u) || doorWarp(svc, p, u);
    if (handled) bumpAct(p, 'interact', u.stack?.id ?? null);
    return { handled };
  });

  const pickup = game.net.action<{ tx: number; ty: number; spill?: boolean }, { picked: boolean }>('player.pickup', (ctx, a) => {
    const p = me(ctx);
    const u = buildCtx(p, a, false);
    const obj = targetObject(u);
    if (!obj) return { picked: false };
    return { picked: pickUpObject(svc, u.map, obj, p, { spill: a?.spill === true }) };
  });

  const hotbar = game.net.action<{ slot: number }, void>('player.hotbar', (ctx, a) => {
    const slot = int(a?.slot, -1);
    if (slot < 0 || slot >= HOTBAR_SIZE) throw new ActionError('Bad slot.', 'bad_args');
    me(ctx).setHotbar(slot);
  });

  const sort = game.net.action<Record<string, never> | undefined, void>('player.sort', (ctx) => { me(ctx).inventory.sort(); });

  const moveItem = game.net.action<MoveItemArgs, void>('player.moveItem', (ctx, a) => {
    const p = me(ctx);
    const src = svc.resolveInventory(a?.source ?? 'self', p);
    const dst = svc.resolveInventory(a?.target ?? 'self', p);
    if (!src || !dst) throw new ActionError('That is out of reach.', 'reach');
    const from = int(a.from, -1), to = int(a.to, -1);
    if (from < 0 || from >= src.size || to < 0 || to >= dst.size) throw new ActionError('Bad slot.', 'bad_args');
    const qty = a.qty === undefined ? undefined : Math.max(1, int(a.qty, 1));
    src.move(from, to, dst === src ? undefined : dst, qty);
  });

  const drop = game.net.action<{ slot?: number; qty?: number }, void>('player.drop', (ctx, a) => {
    const p = me(ctx);
    const slot = a?.slot === undefined ? p.hotbar : int(a.slot, -1);
    if (slot < 0 || slot >= BACKPACK_SIZE) throw new ActionError('Bad slot.', 'bad_args');
    const st = p.inventory.get(slot);
    if (!st) return;
    const def = game.content?.items?.find(st.id);
    if (def?.category === 'key') throw new ActionError("You can't part with that.", 'keep');
    const qty = Math.max(1, Math.min(st.qty, a?.qty === undefined ? st.qty : int(a.qty, st.qty)));
    p.inventory.set(slot, st.qty - qty > 0 ? { ...st, qty: st.qty - qty } : null);
    const e = p.entity;
    const v = DIR_VEC[e.facing];
    svc.spawnDrop(e.mapId || p.mapId, e.x + v.x * 6, e.y + v.y * 4, { ...st, qty }, { from: p.id, vx: v.x * 36, vy: v.y * 24 });
    sfx(game, 'item.drop', { x: e.x, y: e.y, mapId: e.mapId });
  });

  const trash = game.net.action<{ slot: number }, void>('player.trash', (ctx, a) => {
    const p = me(ctx);
    const slot = int(a?.slot, -1);
    if (slot < 0 || slot >= BACKPACK_SIZE) throw new ActionError('Bad slot.', 'bad_args');
    const st = p.inventory.get(slot);
    if (!st) return;
    const def = game.content?.items?.find(st.id);
    if (def && (def.category === 'tool' || def.category === 'key')) throw new ActionError("You can't throw that away.", 'keep');
    p.inventory.set(slot, null);
  });

  const sleep = game.net.action<{ bed?: number; cancel?: boolean }, { asleep: boolean }>('player.sleep', (ctx, a) => {
    const p = me(ctx);
    if (a?.cancel) { svc.wake(p); return { asleep: p.asleep }; }
    if (p.asleep) return { asleep: true };
    const e = p.entity;
    let home = null;
    let at: { x: number; y: number } | null = null;
    if (a?.bed !== undefined && game.world) {
      const m = game.world.map(e.mapId || p.mapId);
      const bed = m.object(int(a.bed, -1));
      if (!bed || game.world.objectDef(bed.type).behavior !== 'bed') throw new ActionError('There is no bed there.', 'bad_args');
      const def = game.world.objectDef(bed.type);
      const [bw, bh] = def.size ?? [1, 1];
      const ptx = Math.floor(e.x / TILE), pty = Math.floor((e.y - 1) / TILE);
      const dx = Math.max(bed.tx - ptx, 0, ptx - (bed.tx + bw - 1)), dy = Math.max(bed.ty - pty, 0, pty - (bed.ty + bh - 1));
      if (Math.max(dx, dy) > 2) throw new ActionError('That is too far away.', 'reach');
      home = { map: m.id, tx: ptx, ty: pty, facing: e.facing };
      // lie IN the bed: body centred on the footprint, feet near its foot end
      at = { x: (bed.tx + bw / 2) * TILE, y: (bed.ty + bh) * TILE - Math.min(8, bh * 4) };
    }
    svc.sleep(p, home, at);
    sfx(game, 'day.sleep', { local: true });
    return { asleep: true };
  });

  return { use, interact, hotbar, sort, moveItem, drop, trash, sleep, pickup };
}

/** The object an interaction on (tx, ty) reaches (wall pieces from the floor below when the world supports it). */
function targetObject(u: UseCtx) {
  const m = u.map as UseCtx['map'] & { targetObjectAt?(tx: number, ty: number): ReturnType<UseCtx['map']['objectAt']> };
  return m.targetObjectAt ? m.targetObjectAt(u.tx, u.ty) : m.objectAt(u.tx, u.ty);
}

/** Fallback: pick up `remove: 'hand'` objects into the backpack (refusals reach the client as ActionErrors). */
function pickupByHand(svc: PlayersService, p: Player, u: UseCtx): boolean {
  const obj = u.map.objectAt(u.tx, u.ty);
  if (!obj) return false;
  return pickUpObject(svc, u.map, obj, p);
}

/** Fallback: door warps on the target tile (requires flags). */
function doorWarp(svc: PlayersService, p: Player, u: UseCtx): boolean {
  const game = svc.game;
  const w = u.map.warps.find((wp) => wp.kind === 'door' && u.tx >= wp.area.x && u.tx < wp.area.x + wp.area.w && u.ty >= wp.area.y && u.ty < wp.area.y + wp.area.h);
  if (!w) return false;
  if (w.requires && !game.flags.has(w.requires)) { p.notify(w.lockedText ?? 'It is locked.'); return true; }
  sfx(game, 'door.open', { x: u.tx * TILE + 8, y: u.ty * TILE + 8, mapId: u.map.id });
  svc.sendTravel(p.id, { map: w.to.map, spot: w.to.spot, tx: w.to.tx, ty: w.to.ty, facing: w.to.facing }, 'door');
  return true;
}

/** `skills.modifier(p, key)` when the skills system exists (neutral 1 otherwise; never throws, never negative). */
function skillMod(game: Game, p: { id: string }, key: string): number {
  try {
    if (!game.systems.has('skills')) return 1;
    const v = (game.systems.get('skills') as { modifier?(p: unknown, k: string): number }).modifier?.(p, key);
    return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 1;
  } catch { return 1; }
}
