/**
 * Recipes: the per-player `crafting` store (known recipes + times made), unlock evaluation, station/chest sources and
 * the authoritative `crafting.craft` action.
 */
import type { Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { PlayerStore } from '@/core/net';
import type { IInventory, IPlayer } from '@/core/player';
import type { Condition } from '@/core/schema/common';
import type { RecipeDef } from '@/core/schema/craft';
import type { ItemDef } from '@/core/schema/item';
import { TILE, type ItemStack, type PlayerId, type Quality } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';
import { objectInventory } from '@/engine/players';
import { itemName } from './logic';
import { planCraft, type Source } from './plan';

export interface CraftingState {
  /** Learned (non-default) recipe ids. */
  known: Record<string, true>;
  /** Times each recipe was made (first-time bonuses, almanac). */
  made: Record<string, number>;
}

export const STATIONS = ['workbench', 'kitchen', 'tea_table', 'campfire', 'hand'] as const;
export type StationId = (typeof STATIONS)[number] | string;

/** Reach (tiles, Chebyshev) to use a station; radius to pull from chests around the station. */
export const STATION_REACH = 3;
export const CHEST_RADIUS = 5;

export const pid = (p: IPlayer | PlayerId): PlayerId => (typeof p === 'string' ? p : p.id);

/** Can a recipe be made at the opened station? Kitchens also cook campfire food; workbenches also hand-craft. */
export function stationAccepts(open: string, recipe: Pick<RecipeDef, 'station' | 'kind'>): boolean {
  const need = recipe.station ?? 'hand';
  if (open === need) return true;
  if (open === 'kitchen' && need === 'campfire') return true;
  if (open === 'workbench' && need === 'hand' && recipe.kind === 'craft') return true;
  return false;
}

export const isDefault = (r: RecipeDef): boolean => !r.unlock || !!r.unlock.default
  || (!r.unlock.skill && !r.unlock.hearts && !r.unlock.shop && !r.unlock.quest && !r.unlock.flag);

/** Automatic unlock condition (null = only learnable by purchase / scroll / API). */
export function unlockCondition(r: RecipeDef): Condition | null {
  const u = r.unlock;
  if (!u || isDefault(r)) return null;
  const c: Condition = {};
  let any = false;
  if (u.skill) { c.skill = { id: u.skill.id, min: u.skill.level }; any = true; }
  if (u.hearts) { c.hearts = { npc: u.hearts.npc, min: u.hearts.min }; any = true; }
  if (u.flag) { c.flag = u.flag; any = true; }
  if (u.quest) { c.quest = { id: u.quest, state: 'done' }; any = true; }
  return any ? c : null;
}

const cap = (s: string) => s.replace(/[._]/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());

/** Player-facing unlock hint for a silhouette. */
export function unlockHint(game: Game, r: RecipeDef): string {
  const u = r.unlock ?? {};
  const parts: string[] = [];
  if (u.skill) parts.push(`Reach ${game.content.skills.find(u.skill.id)?.name ?? cap(u.skill.id)} level ${u.skill.level}`);
  if (u.hearts) parts.push(`${u.hearts.min} bond${u.hearts.min === 1 ? '' : 's'} with ${game.content.npcs.find(u.hearts.npc)?.name ?? cap(u.hearts.npc)}`);
  if (u.quest) parts.push(`Finish "${game.content.quests.find(u.quest)?.title ?? cap(u.quest)}"`);
  if (u.shop) parts.push(`Sold at ${game.content.shops.find(u.shop)?.name ?? cap(u.shop)}`);
  if (u.flag) parts.push(u.flag.startsWith('lantern.') ? `Relight the ${cap(u.flag.slice(8))} lantern` : 'Discovered along the way');
  return parts.join(', ') || 'Not yet known';
}

/** A recipe scroll item: id `recipe_<recipeId>`, or `effect.id === 'recipe'` with tag `recipe:<recipeId>`. */
export function scrollRecipe(game: Game, def: ItemDef | undefined): string | null {
  if (!def) return null;
  const tag = def.tags?.find((t) => t.startsWith('recipe:'));
  if (tag && game.content.recipes.has(tag.slice(7))) return tag.slice(7);
  if (def.id.startsWith('recipe_') && game.content.recipes.has(def.id.slice(7))) return def.id.slice(7);
  return null;
}

// ------------------------------------------------------------------------------------------------ sources

/** Station objects (`props.station`) on a map. */
export function stationObjects(game: Game, map: IMap, station: string): WorldObject[] {
  const out: WorldObject[] = [];
  for (const o of map.objectsIn({ x: 0, y: 0, w: map.width, h: map.height })) {
    if (game.world.objectDef(o.type).props?.station === station) out.push(o);
  }
  return out;
}

/** Chebyshev tile distance from a tile to an object's footprint. */
export function tileDist(game: Game, o: WorldObject, tx: number, ty: number): number {
  const [w, h] = game.world.objectDef(o.type).size ?? [1, 1];
  const dx = Math.max(o.tx - tx, 0, tx - (o.tx + w - 1));
  const dy = Math.max(o.ty - ty, 0, ty - (o.ty + h - 1));
  return Math.max(dx, dy);
}

export const playerTile = (p: IPlayer): { tx: number; ty: number } => ({ tx: Math.floor(p.entity.x / TILE), ty: Math.floor((p.entity.y - 1) / TILE) });

/** Nearest station object of a kind within reach of the player (or the given uid if valid). */
export function findStation(game: Game, p: IPlayer, station: string, uid?: number): WorldObject | null {
  if (!game.world) return null;
  let map: IMap;
  try { map = game.world.map(p.entity.mapId || p.mapId); } catch { return null; }
  const { tx, ty } = playerTile(p);
  if (uid !== undefined) {
    const o = map.object(uid);
    if (o && game.world.objectDef(o.type).props?.station === station && tileDist(game, o, tx, ty) <= STATION_REACH) return o;
  }
  let best: WorldObject | null = null, bd = Infinity;
  for (const o of map.objectsIn({ x: tx - STATION_REACH - 2, y: ty - STATION_REACH - 2, w: STATION_REACH * 2 + 5, h: STATION_REACH * 2 + 5 })) {
    if (game.world.objectDef(o.type).props?.station !== station) continue;
    const d = tileDist(game, o, tx, ty);
    if (d <= STATION_REACH && d < bd) { bd = d; best = o; }
  }
  return best;
}

/** Chests (objects holding `state.items`) within CHEST_RADIUS tiles of a station object, nearest first. */
export function chestsNear(game: Game, map: IMap, station: WorldObject): WorldObject[] {
  const r = CHEST_RADIUS;
  const list = map.objectsIn({ x: station.tx - r, y: station.ty - r, w: r * 2 + 3, h: r * 2 + 3 })
    .filter((o) => o.uid !== station.uid && Array.isArray(o.state.items) && (game.world.objectDef(o.type).behavior === 'chest' || typeof game.world.objectDef(o.type).props?.slots === 'number'))
    .filter((o) => tileDist(game, station, o.tx, o.ty) <= r);
  return list.sort((a, b) => tileDist(game, station, a.tx, a.ty) - tileDist(game, station, b.tx, b.ty));
}

/** Sources for crafting: the bag, then nearby chests (when at a station). Read-only views; fine on any client. */
export function gatherSources(game: Game, p: IPlayer, stationObj: WorldObject | null): { sources: Source[]; chests: WorldObject[] } {
  const sources: Source[] = [{ key: 'bag', label: 'bag', slots: p.inventory.slots }];
  const chests: WorldObject[] = [];
  if (stationObj && game.world) {
    const map = game.world.map(stationObj.mapId);
    for (const c of chestsNear(game, map, stationObj)) {
      chests.push(c);
      sources.push({ key: `chest:${c.uid}`, label: 'chest', slots: (c.state.items as (ItemStack | null)[]) ?? [] });
    }
  }
  return { sources, chests };
}

// ------------------------------------------------------------------------------------------------ the craft action

export interface CraftArgs { recipe: string; station: string; uid?: number; times?: number; picks?: Record<number, string> }
export interface CraftResult { ok: true; item: string; qty: number; quality: Quality; first: boolean; fromChests: number }

export function registerCraftAction(game: Game, store: PlayerStore<CraftingState>, knows: (p: IPlayer, r: string) => boolean) {
  return game.net.action<CraftArgs, CraftResult>('crafting.craft', (ctx, a) => {
    const p = ctx.player;
    const r = game.content.recipes.find(a?.recipe);
    if (!r) throw new ActionError('Unknown recipe.', 'bad_args');
    if (!knows(p, r.id)) throw new ActionError("You don't know that recipe yet.", 'unknown');
    const station = typeof a.station === 'string' ? a.station : 'hand';
    if (!stationAccepts(station, r)) throw new ActionError(`That can't be made here.`, 'station');
    let stationObj: WorldObject | null = null;
    if (station !== 'hand') {
      stationObj = findStation(game, p, station, typeof a.uid === 'number' ? a.uid : undefined);
      if (!stationObj && game.world) throw new ActionError('You need to be at the station.', 'reach');
    }
    const times = Math.max(1, Math.min(99, Math.floor(Number(a.times) || 1)));
    const picks: Record<number, string> = {};
    for (const [k, v] of Object.entries(a.picks ?? {})) if (typeof v === 'string') picks[Number(k)] = v;
    const { sources, chests } = gatherSources(game, p, stationObj);
    const plan = planCraft(r, times, sources, game.content.items, picks);
    if (!plan.ok) throw new ActionError('You are missing some ingredients.', 'missing');
    // Consume: aggregate per (source, slot), then write each inventory once per slot.
    const invs: (IInventory | null)[] = sources.map((s, i) => {
      if (i === 0) return p.inventory;
      const c = chests[i - 1];
      const map = game.world.map(c.mapId);
      const def = game.world.objectDef(c.type);
      return objectInventory(map, c.uid, def.props?.slots, game.content.items);
    });
    let fromChests = 0;
    for (const part of plan.parts) {
      for (const t of part.takes) {
        const inv = invs[t.src];
        if (!inv) throw new ActionError('That chest is gone.', 'missing');
        const s = inv.get(t.slot);
        if (!s || s.id !== t.id || s.qty < t.qty) throw new ActionError('Your ingredients moved.', 'missing');
        inv.set(t.slot, s.qty - t.qty > 0 ? { ...s, qty: s.qty - t.qty } : null);
        if (t.src > 0) fromChests += t.qty;
      }
    }
    const outDef = game.content.items.find(r.output.id);
    const qty = Math.max(1, r.output.qty ?? 1) * times;
    const quality: Quality = (r.kind === 'cook' || r.kind === 'brew' || outDef?.quality) ? plan.quality : 0;
    p.give(r.output.id, qty, { ...(quality ? { quality } : {}), source: 'craft' });
    const before = store.of(p).value.made[r.id] ?? 0;
    store.of(p).update((d) => { d.made[r.id] = before + times; });
    const first = before === 0;
    game.events.emit('item:crafted', { player: p.id, item: r.output.id, qty, recipe: r.id, kind: r.kind });
    if (r.kind === 'cook') {
      game.events.emit('skill:xp', { player: p.id, skill: 'farming', amount: (first ? 15 : 0) + 2 * times, source: 'cook' });
    } else if (r.kind === 'brew') {
      game.events.emit('skill:xp', { player: p.id, skill: 'teacraft', amount: (first ? 10 : 0) + 3 * times, source: 'brew' });
    } else if (first) {
      game.events.emit('skill:xp', { player: p.id, skill: 'farming', amount: 3, source: 'craft' });
    }
    // World-side juice at the crafter (mirrored to everyone on the map).
    const e = p.entity;
    if (e && game.fx) {
      game.fx.emit('sparkle', e.x, e.y - 18, { mapId: e.mapId, count: 4 });
      if (r.kind === 'cook' || station === 'campfire') game.fx.emit('steam', e.x, e.y - 12, { mapId: e.mapId });
    }
    if (first && r.kind !== 'craft') p.notify(`First time making ${itemName(game.content.items, { id: r.output.id })}!`, { kind: 'good', icon: `item.${r.output.id}` });
    return { ok: true, item: r.output.id, qty, quality, first, fromChests };
  });
}

/** Item names safe for messages. */
export const recipeName = (game: Game, r: RecipeDef): string => game.content.items.find(r.output.id)?.name ?? r.id;
