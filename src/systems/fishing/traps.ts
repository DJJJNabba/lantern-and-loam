/**
 * Bamboo fish traps — behaviour `fish_trap` (object `craft.fish_trap`, placed ON a water tile beside land).
 * state: { bait?: itemId, catch?: { id, quality } }. Each morning ('day:end' → onDayEnd) a trap without a catch rolls
 * TRAP_TABLE for its water: baited (or the Trapper perk) = always a catch, else 50 % catch / 50 % junk (wilds.md §2.3).
 * Use any bait on it to bait it; interact to empty it (+3 fishing xp). An empty, unbaited trap picks up by hand.
 */
import type { Game } from '@/core/game';
import type { ObjectBehavior, UseCtx, WorldObject } from '@/core/world';
import type { Json, Quality } from '@/core/types';
import { TILE } from '@/core/types';
import { isBait } from './gear';
import { rollTrap } from './tables';
import { trapQuality, TRAP_XP } from './quality';
import { waterAt, type Helpers } from './session';
import type { Stores } from './state';

export const TRAP_TYPE = 'craft.fish_trap';

interface TrapCatch { id: string; quality: number }
const catchOf = (o: WorldObject): TrapCatch | null => {
  const c = o.state.catch as { id?: unknown; quality?: unknown } | undefined;
  return c && typeof c.id === 'string' ? { id: c.id, quality: typeof c.quality === 'number' ? c.quality : 0 } : null;
};

/** Frame: 0 empty, 1 baited, 2 something inside. */
export function trapFrame(o: WorldObject): number { return catchOf(o) ? 2 : o.state.bait ? 1 : 0; }

/** A water tile with walkable land orthogonally next to it (traps sit at the bank). */
export function trapSpotOk(game: Game, ctx: Pick<UseCtx, 'map' | 'tx' | 'ty'>): boolean {
  const { map, tx, ty } = ctx;
  if (!waterAt(game, map, tx, ty)) return false;
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => map.inBounds(tx + dx, ty + dy) && !map.isWater(tx + dx, ty + dy) && map.isFree(tx + dx, ty + dy));
}

export function trapBehavior(game: Game, stores: Stores, h: Helpers): ObjectBehavior {
  const collect = (o: WorldObject, ctx: UseCtx, c: TrapCatch): boolean => {
    ctx.player.give(c.id, 1, { quality: c.quality as Quality, source: 'fish_trap' });
    ctx.map.patchObject(o, { catch: undefined });
    game.events.emit('skill:xp', { player: ctx.player.id, skill: 'fishing', amount: TRAP_XP, source: 'trap' });
    stores.records.of(ctx.player).update((d) => { d.traps = (d.traps ?? 0) + 1; });
    try { game.fx?.itemFly(c.id, o.tx * TILE + 8, o.ty * TILE + 6, ctx.player.id, { mapId: o.mapId }); } catch { /* optional */ }
    return true;
  };
  return {
    id: 'fish_trap',
    onUse(o, ctx) {
      if (!ctx.item || !isBait(ctx.item)) return false;
      const c0 = catchOf(o);
      if (c0) return collect(o, ctx, c0);
      if (o.state.bait) { ctx.player.notify('This trap is already baited.', { kind: 'info' }); return true; }
      ctx.map.patchObject(o, { bait: ctx.item.id });
      ctx.player.consumeHeld(1);
      return true;
    },
    onInteract(o, ctx) {
      const c = catchOf(o);
      if (!c) {
        if (o.state.bait) { ctx.player.notify('Baited. Check it tomorrow morning.', { kind: 'info' }); return true; }
        return false; // empty + unbaited: let the player pick it up by hand
      }
      return collect(o, ctx, c);
    },
    onDayEnd(o, g) {
      if (catchOf(o)) return;
      const map = g.world.map(o.mapId);
      const water = waterAt(g, map, o.tx, o.ty);
      if (!water) return;
      const owner = typeof o.state.owner === 'string' ? g.players.get(o.state.owner) : undefined;
      const trapper = owner ? h.mod(owner, 'trap.no_junk', h.perk(owner, 'fishing.5b') ? 1 : 0) > 0 : false;
      const rng = g.rng.stream(`trap:${o.mapId}:${o.uid}:${g.clock.dayIndex}`);
      const r = rollTrap(water, !!o.state.bait, rng, { trapper });
      const patch: Record<string, Json | undefined> = { bait: undefined };
      if (r) patch.catch = { id: r.id, quality: r.kind === 'trap' ? trapQuality(rng, owner ? h.level(owner) : 0) : 0 };
      map.patchObject(o, patch);
    },
    onPlace(o, g, by) {
      if (by) g.world.map(o.mapId).patchObject(o, { owner: by.id });
    },
    onRemove(o, g, by) {
      const c = catchOf(o);
      if (c && by) by.give(c.id, 1, { quality: c.quality as Quality, source: 'fish_trap' });
      if (typeof o.state.bait === 'string' && by) by.give(o.state.bait, 1, { source: 'fish_trap' });
    },
    view(o) { return { frame: trapFrame(o) }; },
    prompt(o) { return catchOf(o) ? 'Collect' : o.state.bait ? 'Check' : 'Pick up'; },
    onStateChange(o, prev, g) {
      const had = !!prev.catch, has = !!o.state.catch;
      const x = o.tx * TILE + 8, y = o.ty * TILE + 12;
      try {
        if (has && !had) g.fx?.emit('ripple', x, y, { local: true, mapId: o.mapId });
        if (!has && had) { g.fx?.emit('splash', x, y, { count: 6, local: true, mapId: o.mapId }); g.audio?.sfx('water.bubbles', { x, y, mapId: o.mapId, local: true, volume: 0.6 }); }
        if (o.state.bait && !prev.bait) g.fx?.emit('splash', x, y, { count: 3, local: true, mapId: o.mapId });
      } catch { /* optional */ }
    },
  };
}
