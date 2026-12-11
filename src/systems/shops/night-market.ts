/**
 * The Night Market's stalls (boon of the Lantern of Craft, flag `lantern.craft`): on the market's own days (the
 * `night_market` ShopDef: open weekdays, i.e. not in `closed`) the authority puts a stall on every
 * `night_market.pitch.<n>` zone of Kettlewick each morning, marked `state.shop = 'night_market'` so a tap on it opens
 * the market (shops counter rules); on other days, or before the lantern burns, the pitches are cleared again.
 * World objects only (replicated + saved); idempotent, so a reload or a second morning pass changes nothing.
 */
import type { Game } from '@/core/game';
import type { IMap } from '@/core/world';

export const NIGHT_MARKET = 'night_market';
export const MARKET_MAP = 'kettlewick';
const STALLS = ['struct.stall_lanterns', 'struct.stall_tea', 'struct.stall_pottery', 'struct.stall_produce'];

/** Is today a Night Market day (flag lit and the ShopDef trades on this weekday)? */
export function marketDay(game: Game): boolean {
  const def = game.content.shops.find(NIGHT_MARKET);
  if (!def) return false;
  if (!game.flags.has('lantern.craft')) return false;
  return !(def.closed ?? []).includes(game.clock.dayOfWeek);
}

/** (authority) Put up / take down the stalls on Kettlewick's night-market pitches. Returns stalls standing. */
export function syncNightMarket(game: Game): number {
  if (!game.net.isAuthority || !game.world?.hasMap(MARKET_MAP)) return 0;
  let m: IMap;
  try { m = game.world.map(MARKET_MAP); } catch { return 0; }
  const want = marketDay(game);
  const pitches = m.zones.filter((z) => z.id.startsWith('night_market.pitch.'));
  let n = 0;
  pitches.forEach((z, i) => {
    const here = m.objectAt(z.area.x, z.area.y);
    const ours = here && here.state.shop === NIGHT_MARKET && here.state.nightStall === true;
    if (!want) { if (ours) m.removeObject(here!); return; }
    if (ours) { n++; return; }
    if (here) return;
    const type = STALLS[i % STALLS.length]!;
    if (!game.content.objects.has(type)) return;
    try { if (m.placeObject(type, z.area.x, z.area.y, { shop: NIGHT_MARKET, spot: 'counter', nightStall: true, fixed: true })) n++; } catch { /* blocked */ }
  });
  return n;
}
