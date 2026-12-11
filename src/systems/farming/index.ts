/**
 * Farming system (id `farming`): soil, crops, paddies, bamboo-flume irrigation, scare-chimes, fertilizers.
 * See README.md. All gameplay state lives in the world: tile layer 'soil' and the state of `crop` objects, planted
 * mushroom logs and flumes. This file wires behaviours, handlers, events and the public `FarmingApi`.
 */
import type { FarmingApi } from '@/core/apis';
import { defineSystem, type Game } from '@/core/game';
import { DAYS_PER_SEASON } from '@/core/types';
import type { IMap } from '@/core/world';
import { cardLines, hoverCard } from './card';
import { chimeBehavior, springBehavior, updateChimes } from './chimes';
import { cropBehavior, cropInfo, crows, dewLuck, fertilizerHandler, growMap, logBehavior, seedHandler, soilNight } from './crops';
import { SoilPainter } from './draw';
import { Farm } from './farm';
import { watchFirsts } from './first-juice';
import { daysForStage } from './growth';
import { flumeBehavior, refreshMap, watchOp } from './irrigation';
import { canHandler, hoeHandler, sickleHandler, till } from './tools';
import { CROP_BEHAVIOR, SOIL_LAYER, type FarmPlayerState, type SoilInfo, type SoilTile } from './types';

export { cardLines };
export * from './growth';
export type { CropInfo, SoilInfo, SoilTile, FarmPlayerState } from './types';

/** Zones that pre-till soil when a map is first built: id `farming.soil` (or starting `soil`), props { watered?, fert? }. */
function applySoilZones(farm: Farm, map: IMap): void {
  for (const z of map.zones) {
    if (z.id !== 'farming.soil' && !z.id.startsWith('farming.soil')) continue;
    const watered = z.props?.watered === true;
    const fert = typeof z.props?.fert === 'string' ? z.props.fert : undefined;
    for (let y = z.area.y; y < z.area.y + z.area.h; y++) for (let x = z.area.x; x < z.area.x + z.area.w; x++) {
      if (!map.inBounds(x, y) || farm.isPaddy(map, x, y) || !farm.terrain(map, x, y)?.tillable) continue;
      const o = map.objectAt(x, y);
      if (o && !farm.cropObject(map, x, y)) continue;
      farm.setSoil(map, x, y, { tilled: true, watered, fert });
    }
  }
  // Builder-placed field crops always sit on soil.
  for (const o of map.objectsOf(CROP_BEHAVIOR)) {
    const def = farm.cropDef(o.state.crop);
    if (!def || def.kind === 'paddy' || farm.soil(map, o.tx, o.ty) || farm.isPaddy(map, o.tx, o.ty)) continue;
    farm.setSoil(map, o.tx, o.ty, { tilled: true });
  }
}

function eachMap(game: Game, fn: (m: IMap) => void): void {
  for (const m of game.world?.loaded() ?? []) {
    try { fn(m); } catch (e) { game.debug?.log('farming', `map ${m.id}:`, e); }
  }
}

export default defineSystem<FarmingApi>({
  id: 'farming',
  deps: ['players'],
  init(game) {
    const farm = new Farm(game);
    (game as unknown as { __farm?: Farm }).__farm = farm; // dev/test inspection only (caches, never state)
    const store = game.state.perPlayer<FarmPlayerState>('farming.player', () => ({ water: null }));
    const w = game.world;
    if (!w) { game.debug?.log('farming', 'no world: farming inert'); }

    if (w) {
      w.behaviors.register(cropBehavior(farm));
      w.behaviors.register(logBehavior(farm));
      w.behaviors.register(flumeBehavior(farm));
      w.behaviors.register(chimeBehavior(farm));
      w.behaviors.register(springBehavior());
      w.onTool('hoe', hoeHandler(farm), 5);
      w.onTool('watering_can', canHandler(farm, store), 5);
      w.onTool('sickle', sickleHandler(farm), 5);
      w.onItem((d) => !!d.plants && !!game.content.crops.find(d.plants), seedHandler(farm), 10);
      w.onItem((d) => d.category === 'fertilizer' && !!d.effect && ['quality', 'speed', 'retain', 'mist'].includes(d.effect.id), fertilizerHandler(farm), 10);
      const painter = new SoilPainter(farm);
      w.addDrawHook((map, r, vis) => painter.draw(map, r, vis), -50);
      w.onChange((op) => {
        watchOp(farm, op);
        // Cosmetic (every client): crops perk up when their soil gets water.
        if (op.op === 'tile' && op.layer === SOIL_LAYER && (op.value as SoilTile | undefined)?.watered && game.world.current?.id === op.map) {
          try { game.fx?.pop?.(farm.cropKey(op.map, op.tx, op.ty), 0.2); } catch { /* */ }
        }
      });
    }

    game.events.on('map:loaded', (e) => {
      if (!game.net.isAuthority) return;
      const map = game.world.map(e.mapId);
      if (!e.fromSave) applySoilZones(farm, map);
      farm.dirty.add(e.mapId);
    }, { authority: true });

    // Night: growth first (uses today's water), then soil dries / reverts. After the world's behaviour pass (-10).
    game.events.onAuthority('day:end', (e) => {
      const lastDay = e.date.day >= DAYS_PER_SEASON;
      const dayIndex = game.clock.dayIndex;
      eachMap(game, (m) => {
        growMap(farm, m, e.date.season, { dayIndex, lastDay });
        soilNight(farm, m, dayIndex);
      });
    }, -20);

    // Morning: rain waters every outdoor field, flumes water what they reach, crows and small luck.
    game.events.onAuthority('day:start', (e) => {
      const rain = e.weather === 'rain' || e.weather === 'storm';
      eachMap(game, (m) => {
        if (rain && farm.outdoor(m)) for (const { tx, ty } of [...m.tiles(SOIL_LAYER)]) farm.water(m, tx, ty);
        refreshMap(farm, m);
        crows(farm, m, e.dayIndex);
        dewLuck(farm, m, e.dayIndex);
      });
    });

    if (game.ui?.hud) {
      try { game.ui.hud.add(hoverCard(farm, game, store)); } catch (err) { game.debug?.log('farming', 'hud card failed', err); }
    }

    // ------------------------------------------------------------------ debug commands
    try {
      game.debug.command('farm', 'farm grow [n] | water | dry | ripe | till x y w h | net | info x y  (current map)', (args) => {
        const map = game.world.current;
        const [cmd, a, b, c, d] = args;
        switch (cmd) {
          case 'grow': api.growAll(map.id, Number(a ?? 1)); return `grew ${a ?? 1}`;
          case 'ripe': api.growAll(map.id, 60); return 'all ripe';
          case 'water': for (const { tx, ty } of [...map.tiles(SOIL_LAYER)]) farm.water(map, tx, ty); return 'watered';
          case 'dry': for (const { tx, ty } of [...map.tiles(SOIL_LAYER)]) { const s = farm.soil(map, tx, ty); if (s?.watered) farm.setSoil(map, tx, ty, { ...s, watered: false }); } return 'dried';
          case 'till': { let n = 0; for (let y = +b!; y < +b! + +(d ?? 1); y++) for (let x = +a!; x < +a! + +(c ?? 1); x++) if (till(farm, map, x, y)) n++; return `tilled ${n}`; }
          case 'net': refreshMap(farm, map); return `${map.objectsOf('flume').filter((o) => o.state.flowing).length} flowing`;
          case 'info': return api.soilInfo(map.id, +a!, +b!);
          default: return 'farm grow [n] | water | dry | ripe | till x y w h | net | info x y';
        }
      });
    } catch { /* debug optional */ }

    const api: FarmingApi = {
      water(mapId, tx, ty) { return farm.water(game.world.map(mapId), tx, ty); },
      isTilled(mapId, tx, ty) { return !!farm.soil(game.world.map(mapId), tx, ty); },
      isWatered(mapId, tx, ty) {
        const m = game.world.map(mapId);
        return !!farm.soil(m, tx, ty)?.watered || farm.flooded(m, tx, ty);
      },
      till(mapId, tx, ty) { return till(farm, game.world.map(mapId), tx, ty); },
      cropAt(mapId, tx, ty) {
        const m = game.world.map(mapId);
        const o = farm.cropObject(m, tx, ty);
        return o ? cropInfo(farm, m, o) : null;
      },
      soilInfo(mapId, tx, ty): SoilInfo | null {
        const m = game.world.map(mapId);
        const s = farm.soil(m, tx, ty);
        const paddy = farm.isPaddy(m, tx, ty);
        const o = farm.cropObject(m, tx, ty);
        if (!s && !paddy && !o) return null;
        return { tilled: !!s, watered: !!s?.watered, paddy, flooded: farm.flooded(m, tx, ty), fert: s?.fert ?? null, crop: o ? cropInfo(farm, m, o) : null };
      },
      pestProtection(mapId, tx, ty) { return farm.pest(game.world.map(mapId), tx, ty); },
      addPestProtector(fn) { farm.protectors.push(fn); return () => { const i = farm.protectors.indexOf(fn); if (i >= 0) farm.protectors.splice(i, 1); }; },
      isFlowing(mapId, tx, ty) { return farm.flowingAt(game.world.map(mapId), tx, ty); },
      isFlooded(mapId, tx, ty) { return farm.flooded(game.world.map(mapId), tx, ty); },
      recompute(mapId) { refreshMap(farm, game.world.map(mapId)); },
      growAll(mapId, nights = 1) {
        const m = game.world.map(mapId);
        for (let i = 0; i < Math.max(1, Math.min(200, nights)); i++) growMap(farm, m, game.clock.season, { dayIndex: game.clock.dayIndex * 1000 + i, lastDay: false, force: true });
      },
    };
    return api;
  },

  start(game) {
    watchFirsts(game); // cosmetic "First harvest!" beat on the local client (qa-feel)
    if (!game.net.isAuthority) return;
    const farm = (game as unknown as { __farm?: Farm }).__farm;
    if (farm) for (const m of game.world?.loaded() ?? []) farm.dirty.add(m.id);
  },

  simulate(_dt, game) {
    const farm = (game as unknown as { __farm?: Farm }).__farm;
    if (!farm || !farm.dirty.size) return;
    for (const id of [...farm.dirty]) {
      farm.dirty.delete(id);
      if (!game.world.loaded().some((m) => m.id === id)) continue;
      try { refreshMap(farm, game.world.map(id)); } catch (e) { game.debug?.log('farming', 'flume refresh failed', e); }
    }
  },

  update(_dt, game) {
    const farm = (game as unknown as { __farm?: Farm }).__farm;
    if (!farm || !game.world) return;
    try { updateChimes(farm, game); } catch { /* cosmetic */ }
  },
});

/** Growth days that show frame `k` of a crop (for map builders placing sample crops). */
export const stageDays = daysForStage;
