/**
 * Tree life (authority): overnight growth, fruit, tapper timing, stump regrowth, self-seeding and bamboo spread; and
 * planting seeds/saplings with `world.onItem` (needs a free tile and no tree in the 8 neighbours; fruit trees also
 * need the neighbours clear of solid things). Deciduous trees do not grow in winter.
 */
import type { Game } from '@/core/game';
import type { TreeDef } from '@/core/schema/farm';
import type { ItemDef } from '@/core/schema/item';
import type { IRng } from '@/core/services';
import type { Json } from '@/core/types';
import type { IMap, UseCtx, WorldObject } from '@/core/world';
import { isMature, isTree, matureStage, stageOf, tapDays, tapStore, tapTree, treeDefOf, TREE_BEHAVIOR } from './trees';
import { AROUND, NATURAL, emit, isTilled, isWild, num, regionOf, seasonOfDay, sfx, str } from './util';

/** Regions where mature wild trees drop seedlings now and then. */
const SEED_REGIONS = new Set(['forest', 'grove', 'pass', 'ruins']);
const STUMP_REGROW_DAYS = 14;

/** Object id to place for a tree: `tree.<id>` if defined, else the generic `tree`. */
export function treeObjectId(game: Game, treeId: string): string {
  const id = `tree.${treeId}`;
  return game.content.objects.has(id) ? id : 'tree';
}

/** Max trees a map can carry from self-seeding / spreading. */
const treeCap = (map: IMap): number => Math.max(8, Math.floor((map.width * map.height) / 30));

function crowded(game: Game, map: IMap, obj: WorldObject): boolean {
  for (const [dx, dy] of AROUND) {
    const o = map.objectAt(obj.tx + dx, obj.ty + dy);
    if (!o || o === obj || !isTree(game, o)) continue;
    const td = treeDefOf(game, o);
    if (o.state.stump || (td && stageOf(o, td) >= 2)) return true;
  }
  return false;
}

/** Free natural ground for a new seedling (not tilled, not a path, no object). */
export function seedlingSpot(game: Game, map: IMap, tx: number, ty: number): boolean {
  if (!map.inBounds(tx, ty) || map.objectAt(tx, ty) || !map.isFree(tx, ty)) return false;
  if (!NATURAL.has(map.terrainAt(tx, ty))) return false;
  if (isTilled(game, map, tx, ty)) return false;
  for (const [dx, dy] of AROUND) { const o = map.objectAt(tx + dx, ty + dy); if (o && isTree(game, o)) return false; }
  return true;
}

/** (authority) One night for every tree on a map. `day` = the morning's day index. */
export function treesOvernight(game: Game, map: IMap, day: number, rng: IRng): void {
  const season = seasonOfDay(day);
  const trees = map.objectsOf(TREE_BEHAVIOR);
  let count = trees.length;
  let sprouted = 0;
  const cap = treeCap(map);
  for (const obj of trees) {
    if (!map.object(obj.uid)) continue;
    const td = treeDefOf(game, obj);
    if (!td) continue;
    const patch: Record<string, Json | undefined> = {};
    if (obj.state.stump) {
      if (isWild(map) && day - num(obj.state.stumpDay, day) >= STUMP_REGROW_DAYS) {
        Object.assign(patch, { stump: undefined, stumpDay: undefined, stage: 1, days: 0, hp: undefined });
      }
      if (Object.keys(patch).length) map.patchObject(obj, patch);
      continue;
    }
    if (obj.state.hp !== undefined) patch.hp = undefined; // wounds heal overnight
    const m = matureStage(td);
    const stage = stageOf(obj, td);
    if (stage < m) {
      const dormant = season === 'winter' && !td.evergreen;
      if (!dormant && !(stage + 1 >= m - 1 && crowded(game, map, obj))) {
        const days = num(obj.state.days) + 1;
        if (days >= (td.stages[stage] ?? 1)) { patch.stage = stage + 1; patch.days = 0; } else patch.days = days;
      }
    } else {
      patch.stage = m;
      patch.age = num(obj.state.age) + 1;
      if (td.fruit) {
        const fruit = num(obj.state.fruit);
        if (td.fruit.seasons.includes(season)) { if (fruit < 3) patch.fruit = fruit + 1; }
        else if (fruit > 0) patch.fruit = 0;
      }
      const tapper = str(obj.state.tapped);
      const tapBy = str(obj.state.tapBy) || null;
      const stored = obj.state.tapReady ? Math.max(1, num(obj.state.tapN, 1)) : 0;
      if (tapper && td.tap && stored < tapStore(game, tapBy)) {
        const d = num(obj.state.tapDays) + 1;
        if (d >= tapDays(game, td, tapper, tapBy)) { patch.tapReady = true; patch.tapDays = 0; if (stored) patch.tapN = stored + 1; } else patch.tapDays = d;
      }
      if (count < cap && sprouted < 2) {
        const seeds = td.kind === 'wild' && SEED_REGIONS.has(regionOf(map)) && rng.chance(0.05);
        const spreads = td.kind === 'bamboo' && regionOf(map) === 'grove' && rng.chance(0.03);
        if (seeds || spreads) {
          const dist = spreads ? 1 : rng.int(1, 2);
          const dx = rng.int(-dist, dist), dy = rng.int(-dist, dist);
          if ((dx || dy) && seedlingSpot(game, map, obj.tx + dx, obj.ty + dy)) {
            if (map.placeObject(treeObjectId(game, td.id), obj.tx + dx, obj.ty + dy, { tree: td.id, stage: 0, days: 0, planted: day })) { count++; sprouted++; }
          }
        }
      }
    }
    if (Object.keys(patch).length) map.patchObject(obj, patch);
  }
}

// ------------------------------------------------------------------------------------------------ planting

/** Item id -> TreeDef it plants. */
export function saplingIndex(game: Game): Map<string, TreeDef> {
  const m = new Map<string, TreeDef>();
  for (const t of game.content.trees.all()) if (t.sapling && !m.has(t.sapling)) m.set(t.sapling, t);
  return m;
}

/** Why a tree can't be planted here, or null. */
export function plantRefusal(game: Game, map: IMap, tx: number, ty: number, td: TreeDef): string | null {
  if (map.def.kind !== 'outdoor') return 'Trees need open sky.';
  if (!map.inBounds(tx, ty) || map.objectAt(tx, ty) || !map.isFree(tx, ty)) return 'There is no room there.';
  const terrain = map.terrainAt(tx, ty);
  if (!NATURAL.has(terrain) || terrain === 'sand') return 'It will not take root here.';
  if (isTilled(game, map, tx, ty)) return 'Not in tilled soil: plant it on open ground.';
  for (const [dx, dy] of AROUND) {
    const o = map.objectAt(tx + dx, ty + dy);
    if (!o) continue;
    if (isTree(game, o)) return 'Too close to another tree.';
    if (td.kind === 'fruit' && map.objectSolid?.(o)) return 'A fruit tree needs clear ground all around it.';
  }
  return null;
}

/** (authority) onItem handler: plant a seed/sapling on the target tile. Edible seeds fall through when refused. */
export function plantHandler(game: Game, index: () => Map<string, TreeDef>): (ctx: UseCtx) => boolean {
  return (ctx) => {
    const td = ctx.item ? index().get(ctx.item.id) : undefined;
    if (!td) return false;
    const why = plantRefusal(game, ctx.map, ctx.tx, ctx.ty, td);
    if (why) {
      if (ctx.item?.edible) return false;
      ctx.player.notify(why, { kind: 'info' });
      return true;
    }
    const obj = ctx.map.placeObject(treeObjectId(game, td.id), ctx.tx, ctx.ty, { tree: td.id, stage: 0, days: 0, planted: game.clock.dayIndex }, ctx.player);
    if (!obj) return false;
    ctx.player.consumeHeld(1);
    const x = ctx.tx * 16 + 8, y = ctx.ty * 16 + 14;
    emit(game, 'dirt', x, y, { mapId: ctx.map.id, count: 6 });
    sfx(game, 'seed.plant', { x, y, mapId: ctx.map.id });
    return true;
  };
}

/** Tapper object for an item (`places: 'tapper.*'`, or the conventional ids). */
export function tapperFor(def: ItemDef): string | null {
  if (def.places?.startsWith('tapper.')) return def.places;
  if (def.id === 'tapper') return 'tapper.wood';
  if (def.id === 'brass_tapper') return 'tapper.brass';
  return null;
}

/** (authority) onItem handler for tappers. */
export function tapperHandler(game: Game): (ctx: UseCtx) => boolean {
  return (ctx) => {
    const tapper = ctx.item ? tapperFor(ctx.item) : null;
    if (!tapper) return false;
    const why = tapTree(game, ctx.object ?? ctx.map.objectAt(ctx.tx, ctx.ty), tapper, ctx.player);
    if (why) ctx.player.notify(why, { kind: 'info' });
    return true;
  };
}

export { isMature };
