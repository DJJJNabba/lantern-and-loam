/**
 * Site validity for a farm building footprint (pure over the world model; used by the placement ghost on every client
 * and re-checked by the authority in `building.order` / `building.move`).
 */
import type { Game } from '@/core/game';
import type { BuildingDef } from '@/core/schema/farm';
import type { IMap, Zone } from '@/core/world';
import { doorOffset } from './data';

export interface SiteTile { tx: number; ty: number; ok: boolean; door?: boolean }
export interface SiteCheck { ok: boolean; reason: string | null; tiles: SiteTile[] }

const BAD_TERRAIN = /path|stair|bridge|road|paddy|mud|wall|cliff|plank|floor|^dirt$/;
const PEOPLE = new Set(['player', 'npc', 'animal']);

/** Maps you may build on: the farm, or any outdoor map that marks building plots (dev maps). */
export function isFarmMap(map: IMap): boolean {
  return map.id === 'farm' || (map.def.kind === 'outdoor' && map.zones.some((z) => z.id.startsWith('plot.')));
}

/** Zones of a locked (unrestored) terrace step covering the tile. */
function lockedZone(game: Game, map: IMap, tx: number, ty: number): Zone | undefined {
  return map.zonesAt(tx, ty).find((z) => {
    if (z.props?.locked !== true) return false;
    const f = z.props.flag;
    try { return !(typeof f === 'string' && game.flags.has(f)); } catch { return true; }
  });
}

function inWarp(map: IMap, tx: number, ty: number): boolean {
  return map.warps.some((w) => tx >= w.area.x && tx < w.area.x + w.area.w && ty >= w.area.y && ty < w.area.y + w.area.h);
}

/** Why one footprint tile cannot hold a building (null = fine). */
export function tileRefusal(game: Game, map: IMap, tx: number, ty: number, ignoreUid?: number): string | null {
  if (!map.inBounds(tx, ty) || tx < 1 || ty < 1 || tx >= map.width - 1 || ty >= map.height - 1) return 'Too close to the edge of the farm.';
  if (map.isWater(tx, ty)) return "You can't build on water.";
  const tid = map.terrainAt(tx, ty);
  let tdef;
  try { tdef = map.terrainDef?.(tx, ty) ?? game.world.terrainDef?.(tid); } catch { tdef = undefined; }
  if (tdef && (tdef.kind !== 'ground' || tdef.buildable === false || tdef.solid)) return 'The ground is not level there.';
  if (BAD_TERRAIN.test(tid)) return tid.includes('path') || tid.includes('road') || tid === 'dirt' ? 'Keep the paths clear.' : 'The ground is not level there.';
  if (lockedZone(game, map, tx, ty)) return 'That step is still choked with rubble.';
  if (inWarp(map, tx, ty)) return 'Keep the way through clear.';
  const o = map.objectAt(tx, ty);
  if (o && o.uid !== ignoreUid) {
    let name = o.type;
    try { name = game.world.objectDef(o.type).name ?? o.type; } catch { /* keep */ }
    if (o.type === 'crop' || o.type.startsWith('crop')) return 'There are crops growing there.';
    return `Clear the ${name.toLowerCase()} first.`;
  }
  if (map.getTile('soil', tx, ty) !== undefined) return 'The soil is tilled there.';
  return null;
}

/** Full check of a footprint + the tile in front of its door. */
export function checkSite(game: Game, map: IMap, def: BuildingDef, tx: number, ty: number, ignoreUid?: number): SiteCheck {
  const tiles: SiteTile[] = [];
  let reason: string | null = null;
  if (!isFarmMap(map)) return { ok: false, reason: 'Ilka only builds on the farm.', tiles };
  const [w, h] = def.size;
  for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) {
    const r = tileRefusal(game, map, x, y, ignoreUid);
    tiles.push({ tx: x, ty: y, ok: !r });
    if (r && !reason) reason = r;
  }
  const d = doorOffset(game, def);
  if (d) {
    const fx = tx + d[0], fy = ty + d[1] + 1;
    let ok = map.inBounds(fx, fy) && !map.isWater(fx, fy);
    if (ok) {
      const o = map.objectAt(fx, fy);
      const solidObj = !!o && o.uid !== ignoreUid && (map.objectSolid?.(o) ?? true);
      ok = !solidObj && !(map.isSolid(fx, fy) && !o);
    }
    tiles.push({ tx: fx, ty: fy, ok, door: true });
    if (!ok && !reason) reason = 'Keep the ground in front of the door clear.';
  }
  if (!reason) {
    for (const e of map.entities) {
      if (!PEOPLE.has(e.kind)) continue;
      const ex = Math.floor(e.x / 16), ey = Math.floor((e.y - 1) / 16);
      if (ex >= tx && ex < tx + w && ey >= ty && ey < ty + h) { reason = 'Someone is standing there.'; break; }
    }
  }
  return { ok: !reason, reason, tiles };
}

/** Building plots of a map (zones `plot.*`), best match for a building kind first. */
export function plotsFor(map: IMap, def: BuildingDef | null): Zone[] {
  const plots = map.zones.filter((z) => z.id.startsWith('plot.'));
  if (!def) return plots;
  const score = (z: Zone): number => {
    const use = String(z.props?.use ?? '');
    let s = use.includes(def.kind) || use.includes(def.id) ? 2 : 0;
    if (z.area.w >= def.size[0] + 1 && z.area.h >= def.size[1] + 1) s += 1;
    return -s;
  };
  return [...plots].sort((a, b) => score(a) - score(b));
}

/** A first valid top-left tile inside a plot, scanning from its centre (null if none fits). */
export function firstFit(game: Game, map: IMap, def: BuildingDef, zone: Zone): { tx: number; ty: number } | null {
  const [w, h] = def.size;
  const cx = zone.area.x + Math.floor((zone.area.w - w) / 2), cy = zone.area.y + Math.floor((zone.area.h - h) / 2);
  let best: { tx: number; ty: number; d: number } | null = null;
  for (let y = zone.area.y; y <= zone.area.y + zone.area.h - h; y++) for (let x = zone.area.x; x <= zone.area.x + zone.area.w - w; x++) {
    const d = Math.abs(x - cx) + Math.abs(y - cy);
    if (best && d >= best.d) continue;
    if (checkSite(game, map, def, x, y).ok) best = { tx: x, ty: y, d };
  }
  return best ? { tx: best.tx, ty: best.ty } : null;
}
