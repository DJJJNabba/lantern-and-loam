/**
 * Behaviour `building`: village / farm exteriors.
 *  - Lit frame (`props.litFrame`) and the main lantern light by the shared dusk schedule (view-only).
 *  - Door: interact on the door tile (`props.door` = [dx, dy] from the footprint's top-left) finds the map's warp on
 *    the tile in front of the door (or on the door tile) and sends the acting player through with a door sfx and
 *    the `door` transition. Refusals: `requires` flags (`lockedText`), shop hours (`shops.isOpenNow`, else the
 *    ShopDef hours), NPC homes (open 08:00-20:00 once you have met a resident; lenient without the npc system),
 *    `props.broken`.
 *  - Chimney smoke / steam is emitted by the system's update (`smokeFor`).
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { ObjectDef } from '@/core/schema/world';
import type { IMap, ObjectBehavior, ObjectView, Warp, WorldObject } from '@/core/world';
import type { Runtime } from './runtime';
import { autoLit } from './schedule';
import { duskLevel, onSpec } from './light';
import { anchorOf, clockText, inFootprint, nameOf, sfx } from './util';

/** Homes are open to visitors between these minutes. */
export const HOME_OPEN = 8 * 60;
export const HOME_CLOSE = 20 * 60;

export function doorTile(o: WorldObject, def: ObjectDef): { tx: number; ty: number } | null {
  const d = def.props?.door;
  if (!Array.isArray(d) || typeof d[0] !== 'number' || typeof d[1] !== 'number') return null;
  return { tx: o.tx + d[0], ty: o.ty + d[1] };
}

const inArea = (w: Warp, tx: number, ty: number): boolean => tx >= w.area.x && tx < w.area.x + w.area.w && ty >= w.area.y && ty < w.area.y + w.area.h;

/** The warp serving a door: on the tile in front of it first, then on the door tile itself. */
export function warpAtDoor(map: IMap, tx: number, ty: number): Warp | undefined {
  return map.warps.find((w) => w.kind === 'door' && inArea(w, tx, ty + 1))
    ?? map.warps.find((w) => inArea(w, tx, ty))
    ?? map.warps.find((w) => w.kind === 'walk' && inArea(w, tx, ty + 1));
}

/** Is the tile the building's door? */
function aimsAtDoor(o: WorldObject, def: ObjectDef, tx: number, ty: number): boolean {
  const d = doorTile(o, def);
  return !!d && tx === d.tx && ty === d.ty && inFootprint(o, def, tx, ty);
}

export type Access = { ok: true } | { ok: false; text: string };

function shopOpen(game: Game, shop: string): { open: boolean; hours?: [number, number] } {
  const def = game.content?.shops?.find?.(shop);
  const hours = def?.hours;
  if (game.systems.has('shops')) {
    try { return { open: game.systems.get('shops').isOpenNow(shop), hours }; } catch { /* fall through */ }
  }
  if (!def || !hours) return { open: true };
  const m = game.clock.minutes;
  const closedDay = def.closed?.includes(game.clock.dayOfWeek) ?? false;
  return { open: !closedDay && m >= hours[0] && m < hours[1], hours };
}

/** Villagers who live in an interior map. */
export function residentsOf(game: Game, interior: string): string[] {
  try { return game.content.npcs.all().filter((n) => n.home?.map === interior).map((n) => n.id); } catch { return []; }
}

function hasMet(game: Game, player: IPlayer, npcs: string[]): boolean {
  if (!game.systems.has('npc')) return true;                 // lenient: no friendship data yet
  const api = game.systems.get('npc');
  return npcs.some((n) => {
    try { return api.status(player, n) !== 'stranger' || api.hearts(player, n) > 0; } catch { return true; }
  });
}

/** (authority) May `player` go through this building's door right now? */
export function buildingAccess(game: Game, o: WorldObject, def: ObjectDef, player: IPlayer, warp: Warp | undefined): Access {
  const name = nameOf(def);
  const p = def.props ?? {};
  if (p.broken === true) return { ok: false, text: `${name} is shuttered. The ropes hang slack.` };
  if (!warp) return { ok: false, text: 'The door is shut fast.' };
  if (warp.requires && !game.flags.has(warp.requires)) return { ok: false, text: warp.lockedText ?? 'It is locked.' };
  if (typeof p.shop === 'string') {
    const s = shopOpen(game, p.shop);
    if (!s.open) {
      const h = s.hours ? ` Open ${clockText(game, s.hours[0])} – ${clockText(game, s.hours[1])}.` : '';
      return { ok: false, text: `${name} is closed.${h}` };
    }
    return { ok: true };
  }
  const interior = typeof p.interior === 'string' ? p.interior : warp.to.map;
  const residents = residentsOf(game, interior);
  if (residents.length && typeof p.building !== 'string') {
    const m = game.clock.minutes;
    if (m < HOME_OPEN || m >= HOME_CLOSE) return { ok: false, text: m < HOME_OPEN ? 'The house is still asleep. Better come back after 8:00 am.' : 'The lamps are low and the door is barred for the night.' };
    if (!hasMet(game, player, residents)) return { ok: false, text: 'You knock, but nobody answers a stranger. Perhaps you should meet whoever lives here first.' };
  }
  return { ok: true };
}

/** Building lit right now (windows / lit frame / lantern)? */
export function buildingLit(rt: Runtime, o: WorldObject): boolean {
  return autoLit(rt.env(o.mapId), rt.seed(o));
}

/** Should this building's chimney smoke right now? (someone home, cooking hours, open shop, farm house in use) */
export function smokes(rt: Runtime, o: WorldObject, def: ObjectDef): boolean {
  const game = rt.game;
  const m = game.clock.minutes;
  const p = def.props ?? {};
  const cooking = (m >= 6 * 60 && m < 9 * 60 + 30) || (m >= 17 * 60 && m < 22 * 60 + 30);
  if (typeof p.interior === 'string') {
    try { if (game.players.all().some((pl) => pl.mapId === p.interior)) return true; } catch { /* no players */ }
  }
  if (typeof p.shop === 'string') return shopOpen(game, p.shop).open || cooking;
  if (typeof p.building === 'string') return cooking;
  return cooking;
}

export function buildingBehavior(rt: Runtime): ObjectBehavior {
  const game = rt.game;
  return {
    id: 'building',
    view(o, def): ObjectView | null {
      const lit = buildingLit(rt, o);
      const v: ObjectView = {};
      const lf = def.props?.litFrame;
      v.frame = lit && typeof lf === 'number' && rt.frameCount(def) > lf ? lf : 0;
      v.light = lit && def.light ? onSpec(def.light, duskLevel(rt, o.mapId)) : null;
      return v;
    },
    prompt(o, def, _g, player) {
      for (const h of rt.buildingHooks) { try { const p = h.prompt?.(o, def, player); if (p) return p; } catch { /* bad hook */ } }
      const t = player.target;
      if (!t || !aimsAtDoor(o, def, t.tx, t.ty)) return null;
      const d = doorTile(o, def)!;
      return warpAtDoor(game.world.map(o.mapId), d.tx, d.ty) ? 'Enter' : null;
    },
    onUse(o, ctx) {
      for (const h of rt.buildingHooks) if (h.use?.(o, ctx)) return true;
      return false;
    },
    onInteract(o, ctx) {
      for (const h of rt.buildingHooks) if (h.interact?.(o, ctx)) return true;
      const def = game.world.objectDef(o.type);
      if (!aimsAtDoor(o, def, ctx.tx, ctx.ty)) return false;
      const d = doorTile(o, def)!;
      const warp = warpAtDoor(ctx.map, d.tx, d.ty);
      const a = buildingAccess(game, o, def, ctx.player, warp);
      const pos = anchorOf(o, def);
      if (!a.ok) {
        ctx.player.notify(a.text);
        sfx(game, ['door.locked', 'ui.error'], { x: d.tx * 16 + 8, y: d.ty * 16 + 12, mapId: ctx.map.id, volume: 0.5 });
        return true;
      }
      const w = warp!;
      sfx(game, ['door.open'], { x: pos.x, y: d.ty * 16 + 12, mapId: ctx.map.id, vary: 0.05 });
      rt.sendTravel({ player: ctx.player.id, map: w.to.map, spot: w.to.spot, tx: w.to.tx, ty: w.to.ty, facing: w.to.facing ?? 'up' }, { player: ctx.player.id });
      return true;
    },
  };
}
