/**
 * Behaviour `station`: workbench / kitchen stove / tea table (and campfires through `light` + `props.station`).
 * Interact (authority) tells the acting player's client to open `crafting.openStation(props.station)`; without the
 * crafting system the player gets a friendly toast instead.
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { ObjectBehavior } from '@/core/world';
import type { Runtime } from './runtime';
import { toolPickup } from './pickup';
import { nameOf } from './util';

/** (authority) Ask `player`'s client to open a crafting station. */
export function openStationFor(rt: Runtime, player: IPlayer, station: string, name: string): void {
  rt.sendUi({ kind: 'station', player: player.id, station, name }, { player: player.id });
}

/** (client) Open the station screen, or explain why not. */
export function openStationLocal(game: Game, station: string, name: string): void {
  if (game.systems.has('crafting')) {
    try { game.systems.get('crafting').openStation(station); return; } catch (e) { game.debug?.log('world-basics', 'openStation failed', e); }
  }
  try { game.ui?.toast(`The ${name.toLowerCase()} is ready, but you have no recipes to try here yet.`, { kind: 'info' }); } catch { /* no ui */ }
}

export function stationBehavior(rt: Runtime): ObjectBehavior {
  const game = rt.game;
  return {
    id: 'station',
    prompt(_o, def) { return def.prompt ?? 'Use'; },
    onInteract(o, ctx) {
      const def = game.world.objectDef(o.type);
      const station = typeof def.props?.station === 'string' ? def.props.station : 'workbench';
      openStationFor(rt, ctx.player, station, nameOf(def));
      return true;
    },
    onUse(o, ctx) { return toolPickup(o, ctx); },
  };
}
