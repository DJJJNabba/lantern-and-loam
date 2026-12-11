/**
 * Doors of farm buildings. Map warps are static, so buildings Ilka adds at runtime have no warp: this system wraps the
 * `building` behaviour (registered by world-basics) and handles, before it:
 *  - objects with `state.bid` -> their interior instance `int.<template>:<bid>` (params = the tile in front of the door,
 *    so the interior's exit mat returns there);
 *  - farmhouse tiers -> `props.interior` (`int.farmhouse_2..4`), whatever the static farm warp says;
 *  - extra hooks from other systems (ranching: animal hatch, koi pond) on the building's other tiles.
 * Everything else falls through to world-basics' static door warp. Uses the world-basics door hook
 * (`addBuildingHook`) when present, else wraps the behaviour.
 */
import type { Game } from '@/core/game';
import type { Dir, PlayerId } from '@/core/types';
import type { IPlayer } from '@/core/player';
import type { ObjectBehavior, UseCtx, WorldObject } from '@/core/world';
import type { ObjectDef } from '@/core/schema/world';
import type { BuildingCore, HomeInfo } from './core';
import { FARMHOUSE_TIERS } from './data';

export interface BuildingHook {
  /** (authority) Interact on a building tile that is not its door. Return true if handled. */
  interact?(o: WorldObject, ctx: UseCtx, home: HomeInfo | undefined): boolean;
  /** (authority) Use an item/tool on any tile of the building. */
  use?(o: WorldObject, ctx: UseCtx, home: HomeInfo | undefined): boolean;
  /** (all clients) Prompt for a non-door tile. */
  prompt?(o: WorldObject, player: IPlayer, home: HomeInfo | undefined): string | null;
}

export interface TravelMsg { player: PlayerId; map: string; spot?: string; tx?: number; ty?: number; facing?: Dir }

function doorOf(o: WorldObject, def: ObjectDef): { tx: number; ty: number } | null {
  const d = def.props?.door;
  return Array.isArray(d) && typeof d[0] === 'number' && typeof d[1] === 'number' ? { tx: o.tx + d[0], ty: o.ty + d[1] } : null;
}

export function installDoors(game: Game, core: BuildingCore, hooks: BuildingHook[], sendTravel: (m: TravelMsg, to: { player: PlayerId }) => void): boolean {
  const w = (game as Partial<Game>).world;
  const b = w?.behaviors.get('building') as ObjectBehavior | undefined;
  if (!w || !b) return false;
  if ((b as { __buildingWrapped?: boolean }).__buildingWrapped) return true;
  const origInteract = b.onInteract?.bind(b);
  const origPrompt = b.prompt?.bind(b);
  const origUse = b.onUse?.bind(b);
  const homeOf = (o: WorldObject): HomeInfo | undefined => (typeof o.state.bid === 'string' ? core.home(o.state.bid) : undefined);

  /** Where a door leads, when this system handles it. */
  const target = (o: WorldObject, def: ObjectDef): { map: string; spot: string; bid?: string } | null => {
    const h = homeOf(o);
    if (h?.interior && h.uid === o.uid) return { map: h.interior, spot: 'entry', bid: h.bid };
    const bld = def.props?.building, int = def.props?.interior;
    if (typeof bld === 'string' && FARMHOUSE_TIERS[bld] && typeof int === 'string' && game.content.maps.has(int)) return { map: int, spot: 'entry' };
    return null;
  };

  // Our say over a building tile (null/false = fall through to world-basics' static door warp).
  const interact = (o: WorldObject, ctx: UseCtx): boolean => {
    const def = w.objectDef(o.type);
    const door = doorOf(o, def);
    const home = homeOf(o);
    if (door && ctx.tx === door.tx && ctx.ty === door.ty) {
      const t = target(o, def);
      if (t) {
        if (o.state.upgrading && t.bid) { ctx.player.notify('Ilka has the door off its hinges today. Mind the sawdust.'); return true; }
        if (t.bid) core.ensureInterior(t.bid);
        try { game.audio.sfx('door.open', { x: (door.tx + 0.5) * 16, y: door.ty * 16 + 12, mapId: ctx.map.id, vary: 0.05 }); } catch { /* no audio */ }
        sendTravel({ player: ctx.player.id, map: t.map, spot: t.spot, facing: 'up' }, { player: ctx.player.id });
        return true;
      }
      return false;
    }
    for (const h of hooks) if (h.interact?.(o, ctx, home)) return true;
    return false;
  };
  const use = (o: WorldObject, ctx: UseCtx): boolean => {
    const home = homeOf(o);
    for (const h of hooks) if (h.use?.(o, ctx, home)) return true;
    return false;
  };
  const prompt = (o: WorldObject, def: ObjectDef, player: IPlayer): string | null => {
    const t = player.target;
    const door = doorOf(o, def);
    if (t && door && t.tx === door.tx && t.ty === door.ty && target(o, def)) return 'Enter';
    if (!(t && door && t.tx === door.tx && t.ty === door.ty)) {
      const home = homeOf(o);
      for (const h of hooks) { const p = h.prompt?.(o, player, home); if (p) return p; }
    }
    return null;
  };

  // The world-basics door hook (preferred); else wrap its behaviour as before.
  const wb = game.systems.has('world-basics') ? game.systems.get('world-basics') as unknown as { addBuildingHook?(h: { interact?(o: WorldObject, c: UseCtx): boolean; use?(o: WorldObject, c: UseCtx): boolean; prompt?(o: WorldObject, d: ObjectDef, p: IPlayer): string | null }): unknown } : null;
  if (wb?.addBuildingHook) {
    wb.addBuildingHook({ interact, use, prompt });
    (b as { __buildingWrapped?: boolean }).__buildingWrapped = true;
    return true;
  }
  b.onInteract = (o, ctx) => interact(o, ctx) || (origInteract ? !!origInteract(o, ctx) : false);
  b.onUse = (o, ctx) => use(o, ctx) || (origUse ? !!origUse(o, ctx) : false);
  b.prompt = (o, def, g, player) => prompt(o, def, player) ?? (origPrompt ? origPrompt(o, def, g, player) : null);
  (b as { __buildingWrapped?: boolean }).__buildingWrapped = true;
  return true;
}
