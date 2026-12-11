/**
 * System `resources`: the wild world you take from - resource nodes, trees (growth, chopping, felling, fruit, tappers,
 * planting), forage (daily spawns, picking), wild regrowth, catchable critters and decorative birds. See README.md.
 */
import { defineSystem, type Game } from '@/core/game';
import type { TreeDef } from '@/core/schema/farm';
import type { IMap } from '@/core/world';
import { TILE } from '@/core/types';
import { CRITTER_SPAWNS } from '@/content/items/wild_critters';
import { fxExt } from '@/engine/fx';
import { ensureArt } from './art';
import { drawBirds, updateBirds } from './birds';
import { CRITTER, critterKind, critterUpkeep, netHandler, spawnCritter, trackPlayers, validSpawns } from './critters';
import { advance, resync } from './daily';
import { drawTreeFx, updateTreeFx } from './fall';
import { expireForage, forageBehavior, spawnForage } from './forage';
import { plantHandler, saplingIndex, tapperFor, tapperHandler, treeObjectId, treesOvernight } from './growth';
import { flushTimers, local, runTimers } from './local';
import { nodeBehavior, sweep } from './nodes';
import { declareStore, resStore } from './state';
import { registerSfx } from './sfx';
import { veilOpen } from './util';
import { treeBehavior } from './trees';

export interface ResourcesApi {
  /** (authority) Bring a map up to today now (missed nights + morning pass). */
  advance(mapId: string): void;
  /** (authority) Force a forage spawn pass on a map (debug / scenario). Returns objects placed. */
  spawnForage(mapId: string, opts?: { clear?: boolean }): number;
  /** (authority) Run `nights` overnight tree steps on a map (debug). */
  grow(mapId: string, nights?: number): void;
  /** (authority) Plant a tree object (stage 0 = sprout .. stages.length = mature). */
  plant(mapId: string, tx: number, ty: number, tree: string, stage?: number): boolean;
  /** (authority) Spawn a catchable critter by item id near a point (debug / scenario). */
  critter(mapId: string, item: string, x: number, y: number): boolean;
  /** Debug: hold the local tree/bird animations still (screenshots mid-fall). */
  freezeFx(on: boolean): void;
  /** Tree def for a tree object. */
  treeOf(mapId: string, tx: number, ty: number): TreeDef | undefined;
}

declare module '@/core/game' {
  interface SystemApis { resources: ResourcesApi }
}

function loadedMaps(game: Game): IMap[] {
  try { return game.world?.loaded() ?? []; } catch { return []; }
}

export default defineSystem<ResourcesApi>({
  id: 'resources',
  init(game) {
    declareStore(game);
    registerSfx(game);
    const w = game.world;
    const queue = local(game).mapQueue;
    let saplings: Map<string, TreeDef> | null = null;
    const index = () => (saplings ??= saplingIndex(game));
    if (w) {
      w.behaviors.register(nodeBehavior(game));
      w.behaviors.register(treeBehavior(game));
      w.behaviors.register(forageBehavior(game));
      w.behaviors.register({ id: 'tapper' });
      w.entityKinds.register(critterKind(game));
      w.onItem((def) => index().has(def.id), plantHandler(game, index), 5);
      w.onItem((def) => tapperFor(def) !== null, tapperHandler(game), 20);
      w.onTool('sickle', (ctx) => sweep(game, ctx));
      w.onTool('net', netHandler(game));
      // Veils are solid() by weather AND a flag: rebuild cached A* walk grids when that answer changes (QT-E1 hook,
      // engine `addWalkKey`; guarded - older worlds without it keep the weather-only key).
      const addWalkKey = (w as unknown as { addWalkKey?: (fn: (mapId: string) => string | number | boolean | null | undefined) => () => void }).addWalkKey;
      try { addWalkKey?.call(w, () => (veilOpen(game) ? 1 : 0)); } catch (e) { game.debug.log('resources', 'walk key failed', e); }
    }
    game.events.onAuthority('day:start', () => { for (const m of loadedMaps(game)) advance(game, m); });
    game.events.onAuthority('day:end', () => flushTimers(game));
    game.events.on('map:loaded', (e) => { queue.add(e.mapId); }, { authority: true });

    game.debug?.command('res', 'resources: res forage | res grow [nights] | res critter <item> | res plant <tree> [stage]', (args) => {
      const p = game.player, m = p?.mapId ?? '';
      const api = game.systems.get('resources');
      if (args[0] === 'forage') return api.spawnForage(m, { clear: true });
      if (args[0] === 'grow') { api.grow(m, Number(args[1] ?? 1) || 1); return 'grown'; }
      if (args[0] === 'critter') return api.critter(m, args[1] ?? 'lantern_swallowtail', p.entity.x + 20, p.entity.y);
      if (args[0] === 'plant') return api.plant(m, p.target.tx, p.target.ty, args[1] ?? 'maple', Number(args[2] ?? 0));
      return 'res forage | grow [n] | critter <item> | plant <tree> [stage]';
    });

    return {
      advance: (mapId) => advance(game, w.map(mapId)),
      spawnForage: (mapId, opts) => {
        const map = w.map(mapId);
        if (opts?.clear) for (const o of map.objectsOf('forage')) map.removeObject(o);
        else expireForage(game, map, game.clock.dayIndex, game.clock.season);
        return spawnForage(game, map, game.clock.dayIndex, game.clock.season, game.rng, { first: true });
      },
      grow: (mapId, nights = 1) => {
        const map = w.map(mapId);
        for (let i = 0; i < nights; i++) treesOvernight(game, map, game.clock.dayIndex + i + 1, game.rng);
      },
      plant: (mapId, tx, ty, tree, stage = 0) => {
        const td = game.content.trees.find(tree);
        if (!td) return false;
        const s = Math.max(0, Math.min(td.stages.length, stage));
        return !!w.map(mapId).placeObject(treeObjectId(game, tree), tx, ty, { tree, stage: s, days: 0, planted: game.clock.dayIndex });
      },
      critter: (mapId, item, x, y) => {
        const map = w.map(mapId);
        const rows = validSpawns(game, map);
        const row = rows.find((r) => r.item === item) ?? CRITTER_SPAWNS.find((r) => r.item === item);
        return !!(row && spawnCritter(game, map, row, x, y, true, !rows.includes(row)));
      },
      freezeFx: (on) => { local(game).frozen = on; },
      treeOf: (mapId, tx, ty) => {
        const o = w.map(mapId).objectAt(tx, ty);
        if (!o || w.objectDef(o.type).behavior !== 'tree') return undefined;
        const id = (o.state.tree as string | undefined) ?? (w.objectDef(o.type).props?.tree as string | undefined);
        return id ? game.content.trees.find(id) : undefined;
      },
    };

  },

  start(game) {
    for (const m of loadedMaps(game)) {
      const s = resStore(game);
      if (s && game.net.isAuthority && s.value.days[m.id] === undefined) advance(game, m);
    }
  },

  simulate(dt, game) {
    runTimers(game, dt);
    const l = local(game);
    for (const id of [...l.mapQueue]) {
      l.mapQueue.delete(id);
      if (loadedMaps(game).some((m) => m.id === id)) advance(game, game.world.map(id));
    }
    l.pollClock -= dt;
    if (l.pollClock <= 0) {
      l.pollClock = 1;
      const s = resStore(game);
      for (const m of loadedMaps(game)) if (s && s.value.days[m.id] !== game.clock.dayIndex) resync(game, m);
    }
    if (game.players && game.world) {
      trackPlayers(game, dt);
      l.critterClock -= dt;
      if (l.critterClock <= 0) { l.critterClock = 2; try { critterUpkeep(game); } catch (e) { game.debug?.log('resources', 'critters', e); } }
    }
  },

  update(dt, game) {
    if (!game.world || !game.renderer) return;
    ensureArt(game);
    if (local(game).frozen) return;
    let scale = 1;
    try { scale = fxExt(game)?.timeScale ?? 1; } catch { scale = 1; }
    updateTreeFx(game, dt * scale);
    try { updateBirds(game, dt); } catch (e) { game.debug?.log('resources', 'birds', e); }
  },

  draw(game) {
    if (!game.world || !game.renderer) return;
    try { drawTreeFx(game); drawBirds(game); } catch (e) { game.debug?.log('resources', 'draw', e); }
  },
});

export { CRITTER, TILE };
