/**
 * Tool handlers registered with `world.onTool`: hoe (till / clear withered crops / dig up seeds / dig a paddy),
 * kettle-can (water an area, refill at water) and sickle (sweep-harvest). Charge levels use `CHARGE_AREAS`
 * (src/content/items/tools.ts): [across, along] tiles starting at the target and extending in the facing direction.
 */
import { CHARGE_AREAS as TOOL_CHARGE_AREAS } from '@/content/items/tools';
import type { PlayerStore } from '@/core/net';
import { DIR_VEC, TILE, type Dir } from '@/core/types';
import type { IMap, UseCtx } from '@/core/world';
import { harvest } from './crops';
import { N4, type Farm } from './farm';
import { stageIndex } from './growth';
import { FLUME_BEHAVIOR, LOG_BEHAVIOR, type FarmPlayerState } from './types';

export const CHARGE_AREAS: readonly [number, number][] = Array.isArray(TOOL_CHARGE_AREAS) && TOOL_CHARGE_AREAS.length
  ? TOOL_CHARGE_AREAS : [[1, 1], [1, 3], [1, 5], [3, 3], [3, 5]];

/** Tiles covered by a charged swing: `along` tiles forward from the target, `across` centred on it. */
export function areaTiles(tx: number, ty: number, facing: Dir, charge: number, minAcross = 1): { tx: number; ty: number }[] {
  const [a0, along] = CHARGE_AREAS[Math.max(0, Math.min(CHARGE_AREAS.length - 1, charge))] ?? [1, 1];
  const across = Math.max(a0, minAcross);
  const f = DIR_VEC[facing] ?? DIR_VEC.down;
  const side = { x: -f.y, y: f.x };
  const out: { tx: number; ty: number }[] = [];
  const half = Math.floor(across / 2);
  for (let i = 0; i < along; i++) for (let j = -half; j <= half; j++) {
    out.push({ tx: tx + f.x * i + side.x * j, ty: ty + f.y * i + side.y * j });
  }
  return out;
}

const cx = (tx: number): number => tx * TILE + TILE / 2;
const cy = (ty: number): number => ty * TILE + TILE / 2;
const facingAngle = (d: Dir): number => Math.atan2(DIR_VEC[d].y, DIR_VEC[d].x);

function sfx(farm: Farm, id: string, x: number, y: number, mapId: string, opts: Record<string, number> = {}): void {
  try { farm.game.audio?.sfx(id, { x, y, mapId, vary: 0.08, ...opts }); } catch { /* */ }
}
function fx(farm: Farm, preset: string, x: number, y: number, mapId: string, opts: Record<string, unknown> = {}): void {
  try { farm.game.fx?.emit(preset, x, y, { mapId, ...opts }); } catch { /* */ }
}
const raining = (farm: Farm, map: IMap): boolean => farm.outdoor(map) && ['rain', 'storm'].includes(farm.game.clock.weather);

/** (authority) Till one tile. Rain waters new soil at once. */
export function till(farm: Farm, map: IMap, tx: number, ty: number): boolean {
  if (!farm.canTill(map, tx, ty)) return false;
  farm.setSoil(map, tx, ty, { tilled: true, watered: raining(farm, map) });
  return true;
}

/** Tilled empty soil next to open water, a paddy or any flume can be dug into a paddy. */
export function canDigPaddy(farm: Farm, map: IMap, tx: number, ty: number): boolean {
  if (!farm.soil(map, tx, ty) || map.objectAt(tx, ty)) return false;
  for (const [dx, dy] of N4) {
    const nx = tx + dx, ny = ty + dy;
    if (farm.isOpenWater(map, nx, ny) || farm.isPaddy(map, nx, ny)) return true;
    const o = map.objectAt(nx, ny);
    if (o && farm.objDef(o.type).behavior === FLUME_BEHAVIOR) return true;
  }
  return false;
}

export function digPaddy(farm: Farm, map: IMap, tx: number, ty: number): boolean {
  if (!canDigPaddy(farm, map, tx, ty)) return false;
  farm.setSoil(map, tx, ty, undefined);
  map.setTerrain(tx, ty, 'paddy');
  return true;
}

/** Last paddy hint per player (game time, seconds) - authority-local cosmetic rate limit, never saved. */
const HINTS = new WeakMap<Farm, Map<string, number>>();
function paddyHint(farm: Farm, player: UseCtx['player'], canCharge: boolean): void {
  let m = HINTS.get(farm);
  if (!m) { m = new Map(); HINTS.set(farm, m); }
  const now = farm.game.now ?? 0;
  if (now - (m.get(player.id) ?? -999) < 20) return;
  m.set(player.id, now);
  player.notify(canCharge ? 'Wet ground. Hold the hoe to charge a swing and cut a paddy here.'
    : 'Wet ground. A better hoe, charged up, could cut a paddy here.', { kind: 'info' });
}

export function hoeHandler(farm: Farm) {
  return (ctx: UseCtx): boolean => {
    const { map, player } = ctx;
    let did = 0, paddy = false, hint = false;
    const tiles = areaTiles(ctx.tx, ctx.ty, ctx.facing, ctx.charge);
    for (const t of tiles) {
      if (!map.inBounds(t.tx, t.ty)) continue;
      const o = farm.cropObject(map, t.tx, t.ty);
      if (o) {
        if (farm.objDef(o.type).behavior === LOG_BEHAVIOR) continue;
        const s = farm.cropState(o);
        const def = farm.cropDef(s.crop);
        if (s.dead || !def) { map.removeObject(o, player); did++; continue; }
        if (!s.picked && (s.n ?? 0) === 0 && stageIndex(def, s.days) === 0) {
          map.removeObject(o, player);
          player.give(def.seed, 1, { source: 'dig' });
          did++;
        }
        continue;
      }
      if (till(farm, map, t.tx, t.ty)) { did++; continue; }
      // Paddies are cut only by a CHARGED swing on tilled soil beside water / a paddy / a flume (ARCHITECTURE §12)
      if (ctx.charge >= 1 && digPaddy(farm, map, t.tx, t.ty)) { did++; paddy = true; continue; }
      if (ctx.charge === 0 && !hint && canDigPaddy(farm, map, t.tx, t.ty)) hint = true;
      if (farm.soil(map, t.tx, t.ty) && tiles.length === 1) did++; // a swing into soft soil still lands
    }
    if (hint) paddyHint(farm, player, (ctx.item?.tool?.charge ?? 0) > 0);
    if (!did) return false;
    const x = cx(ctx.tx), y = cy(ctx.ty) + 3;
    fx(farm, paddy ? 'splash' : 'dirt', x, y, map.id, { count: Math.min(14, 6 + did * 2) });
    sfx(farm, paddy ? 'paddy.flood' : /grass|turf|meadow/.test(map.terrainAt(ctx.tx, ctx.ty)) ? 'tool.hoe.grass' : 'tool.hoe', x, y, map.id);
    if (!paddy) sfx(farm, 'tool.till', x, y, map.id, { volume: 0.7 });
    for (const t of tiles.slice(0, 6)) { try { farm.game.fx?.pop?.(`soil:${map.id}:${t.tx},${t.ty}`, 0.6); } catch { /* */ } }
    if (paddy) player.notify('You cut a paddy. Water from the pond or a flume will flood it.', { kind: 'info' });
    return true;
  };
}

/** Kettle-can capacity of the held item (tool.capacity), default 40. */
const capacityOf = (ctx: UseCtx): number => Math.max(1, ctx.item?.tool?.capacity ?? 40);

function isRefillTarget(farm: Farm, map: IMap, tx: number, ty: number): boolean {
  if (farm.isOpenWater(map, tx, ty) || farm.isPaddy(map, tx, ty)) return true;
  const o = map.objectAt(tx, ty);
  return !!o && farm.isWaterSourceObject(o);
}

export function canHandler(farm: Farm, store: PlayerStore<FarmPlayerState>) {
  return (ctx: UseCtx): boolean => {
    const { map, player } = ctx;
    const cap = capacityOf(ctx);
    const st = store.of(player.id);
    const left = Math.min(cap, st.value.water ?? cap);
    const x = cx(ctx.tx), y = cy(ctx.ty);
    if (isRefillTarget(farm, map, ctx.tx, ctx.ty)) {
      if (left < cap) st.patch(['water'], null);
      fx(farm, 'splash', x, y, map.id, { count: 10 });
      sfx(farm, 'tool.water.refill', x, y, map.id, { volume: 0.9 });
      if (left < cap) player.notify('Kettle-can filled.', { kind: 'info' });
      return true;
    }
    const tiles = areaTiles(ctx.tx, ctx.ty, ctx.facing, ctx.charge).filter((t) => farm.soil(map, t.tx, t.ty));
    if (!tiles.length) return false;
    if (left <= 0) {
      player.notify('Your kettle-can is empty. Refill it at the pond or a well.', { kind: 'bad' });
      sfx(farm, 'tool.water.empty', x, y, map.id);
      fx(farm, 'dust', x, y, map.id, { count: 3 });
      return true;
    }
    let used = 0, poured = 0;
    for (const t of tiles) {
      if (used >= left) break;
      // soil that is already wet (rain, a flume, an earlier pass) takes no water from the can (qa-year Y-07)
      if (!farm.soil(map, t.tx, t.ty)?.watered) { farm.water(map, t.tx, t.ty); used++; }
      poured++;
      if (poured <= 6) fx(farm, 'water', cx(t.tx), cy(t.ty), map.id, { angle: facingAngle(ctx.facing), count: 6 });
      try { farm.game.fx?.pop?.(farm.cropKey(map.id, t.tx, t.ty), 0.25); } catch { /* */ }
    }
    st.patch(['water'], left - used >= cap ? null : left - used);
    sfx(farm, 'tool.water', x, y, map.id);
    return true;
  };
}

export function sickleHandler(farm: Farm) {
  return (ctx: UseCtx): boolean => {
    const { map, player } = ctx;
    let did = 0;
    for (const t of areaTiles(ctx.tx, ctx.ty, ctx.facing, ctx.charge, 3)) {
      const o = farm.cropObject(map, t.tx, t.ty);
      if (!o) continue;
      const s = farm.cropState(o);
      const def = farm.cropDef(s.crop);
      if (s.dead) {
        if (farm.objDef(o.type).behavior === LOG_BEHAVIOR) map.patchObject(o, { crop: undefined, dead: undefined, days: undefined });
        else map.removeObject(o, player);
        did++;
        continue;
      }
      if (def?.harvest === 'sickle' && harvest(farm, map, o, player, 'sickle')) did++;
    }
    if (!did) return false;
    sfx(farm, 'tool.sickle', cx(ctx.tx), cy(ctx.ty), map.id);
    return true;
  };
}
