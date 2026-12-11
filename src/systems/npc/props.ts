/**
 * Villager props: world objects that belong to a villager's day and stand only while today's plan uses them —
 * Fen's cart (with Butter in its traces) on the Switchback on market days. (authority) After every plan
 * (day start, overrides, load) the npc system puts each prop up when the owner's plan for today has a stop at one of
 * its `stops`, and takes it down otherwise (offstage days, festival overrides, wet days when the cart is under the
 * ropeway roof). World objects only (replicated + saved); idempotent, so a reload or a second pass changes nothing.
 * The cart carries `state.shop` so a tap on it opens the shop through the shops counter rules (qa-town QT-S3).
 */
import type { Game } from '@/core/game';
import type { Json } from '@/core/types';
import type { ScheduleStop } from '@/core/schema';
import type { IMap, WorldObject } from '@/core/world';

export interface VillagerProp {
  /** Owner villager id. */
  npc: string;
  /** ObjectDef id placed. */
  type: string;
  map: string;
  /** Spot naming the object's top-left tile. */
  at: string;
  /** The prop stands while today's plan has a stop on `map` at one of these spots. */
  stops: string[];
  /** Extra object state (e.g. the shop it opens). */
  state?: Record<string, Json>;
}

export const VILLAGER_PROPS: readonly VillagerProp[] = [
  // Clear market days: the cart at its pitch above the campfire, Fen behind it at `fen.cart`, customers on the road
  // side (`fen.cart.browse.*`). Wet days use `ropeway.station.cart`: the cart is pulled under the station roof.
  { npc: 'fen', type: 'struct.fen_cart', map: 'terrace_road', at: 'fen.cart.pos', stops: ['fen.cart'], state: { shop: 'fen_cart', spot: 'fen.cart' } },
];

/** State key marking an object placed by this module (value = owner npc). */
export const PROP_KEY = 'villagerProp';

/** Pure: does a plan want this prop up today? */
export function wantsProp(prop: VillagerProp, stops: readonly ScheduleStop[] | undefined): boolean {
  return !!stops?.some((s) => s.map === prop.map && prop.stops.includes(s.spot));
}

/** (authority) Put up / take down every villager prop for today's plans. Returns the props standing. */
export function syncProps(game: Game, planOf: (npc: string) => readonly ScheduleStop[] | undefined): number {
  if (!game.net.isAuthority || !game.world) return 0;
  let up = 0;
  for (const p of VILLAGER_PROPS) {
    try { if (syncOne(game, p, wantsProp(p, planOf(p.npc)))) up++; } catch (e) { game.debug.log('npc', `prop ${p.type} failed`, e); }
  }
  return up;
}

function ours(o: WorldObject, p: VillagerProp): boolean {
  return o.type === p.type && o.state[PROP_KEY] === p.npc;
}

function syncOne(game: Game, p: VillagerProp, want: boolean): boolean {
  const w = game.world;
  if (!w.hasMap(p.map) || !game.content.objects.has(p.type)) return false;
  const m: IMap = w.map(p.map);
  const spot = m.spot(p.at);
  const mine = m.objectsOf(p.type).filter((o) => ours(o, p));
  const here = spot ? mine.find((o) => o.tx === spot.tx && o.ty === spot.ty) : undefined;
  for (const o of mine) if (!want || o !== here) m.removeObject(o);
  if (!want || !spot) return false;
  if (here) return true;
  clearLitter(game, m, p.type, spot.tx, spot.ty);
  const placed = m.placeObject(p.type, spot.tx, spot.ty, { ...(p.state ?? {}), [PROP_KEY]: p.npc, fixed: true });
  if (!placed) game.debug.log('npc', `prop ${p.type} blocked at ${p.map}/${p.at}`);
  return !!placed;
}

/** Weeds, twigs, pebbles and forage that grew on the pitch since the last market day make way (never fixtures or
 *  anything a player placed: those keep the cart away and it is logged). */
function clearLitter(game: Game, m: IMap, type: string, tx: number, ty: number): void {
  const [w, h] = (game.world.objectDef(type).size ?? [1, 1]) as [number, number];
  for (const o of m.objectsIn({ x: tx, y: ty, w, h })) {
    const beh = game.world.objectDef(o.type).behavior;
    if ((beh === 'node' || beh === 'forage') && o.state.fixed !== true && o.state.veil !== true && !o.state.placedBy && !o.state.owner) {
      try { m.removeObject(o); } catch { /* protected */ }
    }
  }
}
