/**
 * Hot springs (boon of the Hearth lantern): a zone with props `{ hot: true, restores: 'energy' | 'health' | 'both',
 * flag? }` restores a player wading in its water (standing on a water tile inside the zone) every 10 game minutes,
 * once its flag is set (Steamrest's `springs` zone needs `rite.hearth`; the bathhouse pocket opens on
 * `steamrest.bathhouse`). Authority, `time:tick`. Pure helpers are exported for tests.
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import { TILE } from '@/core/types';
import type { IMap, Zone } from '@/core/world';

/** Restored per 10 game minutes of soaking. */
export const SOAK_ENERGY = 12;
export const SOAK_HEALTH = 4;

/** The hot zone a player soaks in right now (flag satisfied, standing in its water), or null. */
export function soakZone(game: Game, map: IMap, x: number, y: number): Zone | null {
  const tx = Math.floor(x / TILE), ty = Math.floor((y - 1) / TILE);
  for (const z of map.zonesAt(tx, ty)) {
    const p = z.props ?? {};
    if (p.hot !== true || !p.restores) continue;
    if (typeof p.flag === 'string' && p.flag && !game.flags.has(p.flag)) continue;
    let wet = false;
    try { wet = map.isWater(tx, ty) || !!map.terrainDef?.(tx, ty)?.water; } catch { wet = false; }
    if (wet) return z;
  }
  return null;
}

/** (authority) Every 10 game minutes: soakers regain energy / health; a warm note the first time each soak. */
export function soakTick(game: Game, soaking: Set<string>): void {
  for (const p of game.players?.all() ?? []) {
    let z: Zone | null = null;
    try { const e = p.entity; if (e && !p.asleep) z = soakZone(game, game.world.map(e.mapId), e.x, e.y); } catch { z = null; }
    if (!z) { soaking.delete(p.id); continue; }
    restore(p, String(z.props?.restores));
    if (!soaking.has(p.id)) { soaking.add(p.id); p.notify('The hot water loosens every knot in your shoulders.', { kind: 'good', icon: 'ui.icon.energy' }); }
  }
}

function restore(p: IPlayer, what: string): void {
  const e = what === 'energy' || what === 'both' ? (p.energy < p.maxEnergy ? SOAK_ENERGY : 0) : 0;
  const h = what === 'health' || what === 'both' ? (p.health < p.maxHealth ? SOAK_HEALTH : 0) : 0;
  if (e || h) p.restore(e, h);
}
