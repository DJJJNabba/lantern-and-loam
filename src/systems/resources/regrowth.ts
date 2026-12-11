/**
 * Wild regrowth (authority, once per real morning per outdoor map):
 * - Litter (weeds, fallen twigs, pebble piles) reappears on untended natural ground - never on tilled soil, paths or
 *   within 2 tiles of buildings, only inside `regrow*` zones when a map has them. Farm: 2-4 weeds (+2 in spring) and
 *   0-2 twigs/pebbles a day, cap 30; wild maps: 0-2 a day, cap by area. Winter: no new weeds.
 * - Author-placed reed beds, clay banks and bamboo stands come back 7 days after being cleared, mossy stones 14.
 *   Logs, stumps, boulders and brambles never regrow.
 * - A storm may split one mature wild tree into a lightning stump (10 % per wild map).
 */
import type { Game } from '@/core/game';
import type { IRng } from '@/core/services';
import type { Season } from '@/core/types';
import type { IMap } from '@/core/world';
import { resStore } from './state';
import { isMature, isTree, treeDefOf, TREE_BEHAVIOR } from './trees';
import { NATURAL, isOutdoor, isTilled, isWild, nearBuilding, regionOf } from './util';

export const REGROW_AFTER: Record<string, number> = {
  'node.reed_bed': 7, 'node.clay_deposit': 7, 'node.bamboo_stand': 7, 'node.rock_mossy': 14,
};
const LITTER = new Set(['node.weeds', 'node.twig', 'node.rock_small']);
const LITTER_TERRAIN = new Set(['grass', 'grass_lush', 'dirt']);

/** (authority) Remember a cleared regrowing node on a wild map. */
export function noteCleared(game: Game, map: IMap, type: string, tx: number, ty: number): void {
  if (!REGROW_AFTER[type] || !isWild(map)) return;
  const s = resStore(game);
  if (!s) return;
  s.update((d) => { (d.cleared[map.id] ??= []).push({ type, tx, ty, day: game.clock.dayIndex }); });
}

export const litterCap = (map: IMap): number => regionOf(map) === 'farm' ? 30 : Math.max(6, Math.min(40, Math.floor((map.width * map.height) / 90)));

function litterTile(game: Game, map: IMap, tx: number, ty: number, zones: IMap['zones']): boolean {
  if (!map.inBounds(tx, ty) || !LITTER_TERRAIN.has(map.terrainAt(tx, ty))) return false;
  if (zones.length && !zones.some((z) => tx >= z.area.x && tx < z.area.x + z.area.w && ty >= z.area.y && ty < z.area.y + z.area.h)) return false;
  if (map.objectAt(tx, ty) || !map.isFree(tx, ty) || isTilled(game, map, tx, ty)) return false;
  if (map.warps.some((w) => tx >= w.area.x - 2 && tx < w.area.x + w.area.w + 2 && ty >= w.area.y - 2 && ty < w.area.y + w.area.h + 2)) return false;
  return !nearBuilding(game, map, tx, ty, 2);
}

/** (authority) Daily litter. Returns the number of nodes placed. */
export function regrowLitter(game: Game, map: IMap, season: Season, rng: IRng): number {
  if (!isOutdoor(map)) return 0;
  const farm = regionOf(map) === 'farm';
  let have = 0;
  for (const o of map.objectsOf('node')) if (LITTER.has(o.type)) have++;
  const room = litterCap(map) - have;
  if (room <= 0) return 0;
  const winter = season === 'winter';
  let weeds = winter ? 0 : farm ? rng.int(2, 4) + (season === 'spring' ? 2 : 0) : (rng.chance(0.5) ? 1 : 0);
  let other = farm ? rng.int(0, 2) : (rng.chance(0.35) ? 1 : 0);
  const zones = map.zones.filter((z) => z.id.startsWith('regrow'));
  let placed = 0;
  let tries = 0;
  while ((weeds > 0 || other > 0) && placed < room && tries++ < 80) {
    const z = zones.length ? rng.pick(zones).area : { x: 1, y: 1, w: map.width - 2, h: map.height - 2 };
    const tx = z.x + rng.int(0, Math.max(0, z.w - 1)), ty = z.y + rng.int(0, Math.max(0, z.h - 1));
    if (!litterTile(game, map, tx, ty, zones)) continue;
    const type = weeds > 0 ? 'node.weeds' : rng.chance(0.5) ? 'node.twig' : 'node.rock_small';
    if (!game.content.objects.has(type)) { weeds = 0; other = 0; break; }
    if (map.placeObject(type, tx, ty, {})) { placed++; if (weeds > 0) weeds--; else other--; }
  }
  return placed;
}

/** (authority) Bring back cleared reed beds / clay / bamboo / mossy stones whose time has come. */
export function regrowCleared(game: Game, map: IMap, today: number): number {
  const s = resStore(game);
  const list = s?.value.cleared[map.id];
  if (!s || !list?.length) return 0;
  const keep: typeof list = [];
  let n = 0;
  for (const c of list) {
    if (today - c.day < (REGROW_AFTER[c.type] ?? 7)) { keep.push(c); continue; }
    if (!map.objectAt(c.tx, c.ty) && map.isFree(c.tx, c.ty) && map.placeObject(c.type, c.tx, c.ty, {})) n++;
    else if (today - c.day < 56) keep.push(c); // blocked: try again later, give up after 8 weeks
  }
  if (keep.length !== list.length) s.update((d) => { if (keep.length) d.cleared[map.id] = keep; else delete d.cleared[map.id]; });
  return n;
}

/** (authority) Storm morning: maybe split a mature wild tree into a lightning stump. */
export function stormStrike(game: Game, map: IMap, rng: IRng): boolean {
  if (!isWild(map) || game.clock.weather !== 'storm' || !rng.chance(0.1) || !game.content.objects.has('node.charred_stump')) return false;
  const trees = map.objectsOf(TREE_BEHAVIOR).filter((o) => {
    const td = treeDefOf(game, o);
    return isTree(game, o) && !!td && td.kind === 'wild' && isMature(o, td) && !o.state.tapped;
  });
  if (!trees.length) return false;
  const t = rng.pick(trees);
  const { tx, ty } = t;
  map.removeObject(t);
  return !!map.placeObject('node.charred_stump', tx, ty, {});
}

export { NATURAL };
