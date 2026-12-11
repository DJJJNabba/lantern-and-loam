/**
 * Morning bookkeeping per map (authority). The store remembers the last morning processed on each map:
 * - `advance(map)` (on 'day:start' for loaded maps, and when a map is loaded later): run every missed night (trees),
 *   then the morning pass once (expire + spawn forage, litter, cleared regrowth, storm strike).
 * - `resync(map)` (the clock jumped without a night, e.g. debug `season=`/`day=`): only refresh forage for the new date.
 * Every random choice uses `game.rng.stream('<what>:<map>:<day>')`, so a day's spawns are reproducible.
 */
import type { Game } from '@/core/game';
import type { IMap } from '@/core/world';
import { expireForage, spawnForage } from './forage';
import { treesOvernight } from './growth';
import { regrowCleared, regrowLitter, stormStrike } from './regrowth';
import { resStore } from './state';
import { seasonOfDay } from './util';

/** Most nights simulated when a map was away for long. */
export const MAX_CATCHUP = 28;

function morning(game: Game, map: IMap, today: number, opts: { first: boolean; regrow: boolean }): void {
  const season = game.clock.season ?? seasonOfDay(today);
  expireForage(game, map, today, season);
  if (opts.regrow) {
    regrowCleared(game, map, today);
    regrowLitter(game, map, season, game.rng.stream(`litter:${map.id}:${today}`));
    stormStrike(game, map, game.rng.stream(`storm:${map.id}:${today}`));
  }
  spawnForage(game, map, today, season, game.rng.stream(`forage:${map.id}:${today}`), { first: opts.first });
}

/** (authority) Bring a map up to today: missed nights, then the morning pass. */
export function advance(game: Game, map: IMap): void {
  const s = resStore(game);
  if (!s || !game.net.isAuthority) return;
  const today = game.clock.dayIndex;
  const last = s.value.days[map.id];
  if (last === today) return;
  const first = last === undefined || last > today;
  const nights = first ? 0 : Math.min(MAX_CATCHUP, today - last);
  for (let k = nights - 1; k >= 0; k--) {
    const day = today - k;
    treesOvernight(game, map, day, game.rng.stream(`night:${map.id}:${day}`));
  }
  s.patch(['days', map.id], today);
  morning(game, map, today, { first, regrow: nights > 0 });
}

/** (authority) Same day index changed without a night (debug jump): refresh forage only. */
export function resync(game: Game, map: IMap): void {
  const s = resStore(game);
  if (!s || !game.net.isAuthority) return;
  const today = game.clock.dayIndex;
  if (s.value.days[map.id] === today) return;
  if (s.value.days[map.id] === undefined) { advance(game, map); return; }
  s.patch(['days', map.id], today);
  morning(game, map, today, { first: false, regrow: false });
}
