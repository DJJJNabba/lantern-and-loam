/**
 * `dev.village` — the npc system's test square (owner: npc). A cobbled square with benches, a well, lanterns, a
 * garden, a pond and a narrow hedge lane (for passing/yielding), plus three door-warped interiors
 * (`dev.village.a|b|c`) each with a table, a bench and a bed. Named spots drive DEV_VILLAGE_SCHEDULES, which the
 * debug command `npc devday` applies as schedule overrides so you can watch villagers walk a day at high speed:
 *   ?map=dev.village&cmd=npc devday;speed 20
 *   npx vite-node tools/map-preview.ts -- dev.village --spots --out .scratch/npc/village.png
 */
import type { MapBuildCtx, MapBuilder } from '@/core/world';
import type { MapDef, ScheduleStop } from '@/core/schema';
import type { Dir } from '@/core/types';

const hasObject = (ctx: MapBuildCtx, id: string): boolean => !!ctx.game?.content?.objects?.has(id);

/** Object if its def exists (and fits), else cosmetic decor with the first sprite that exists. */
function thing(m: MapBuilder, ctx: MapBuildCtx, ids: string[], sprites: string[], tx: number, ty: number): boolean {
  for (const id of ids) if (hasObject(ctx, id) && m.object(id, tx, ty)) return true;
  const s = ctx.game?.sprites;
  const sp = sprites.find((x) => s?.has(x)) ?? sprites[sprites.length - 1];
  if (sp) m.decor(sp, tx, ty);
  return false;
}

/** A building: the real exterior if it exists, else a timber block; door warp + `door.<k>` spot in front. */
function house(m: MapBuilder, ctx: MapBuildCtx, key: 'a' | 'b' | 'c', building: string, x: number, y: number, door: [number, number]): void {
  if (!(hasObject(ctx, building) && m.object(building, x, y))) {
    m.rect('wall_wood', x, y, 6, 4);
    m.set(x + door[0], y + door[1], 'floor_wood');
  }
  const dx = x + door[0], dy = y + door[1] + 1;
  m.rect('path_stone', dx, dy, 1, 2);
  m.warp({ area: { x: dx, y: dy, w: 1, h: 1 }, to: { map: `dev.village.${key}`, spot: 'entry', facing: 'up' }, kind: 'door' });
  m.spot(`door.${key}`, dx, dy, 'down');
}

const village: MapDef = {
  id: 'dev.village',
  name: 'Test Square',
  kind: 'outdoor',
  region: 'village',
  width: 40,
  height: 28,
  build(m, ctx) {
    m.fill('grass');
    m.patches('grass_lush', { x: 0, y: 0, w: 40, h: 28 }, { scale: 5, threshold: 0.6, on: ['grass'] });
    // the square
    m.rect('path_cobble', 10, 9, 20, 10);
    m.path('path_stone', [[2, 14], [10, 14]], 2, 0);
    m.path('path_stone', [[30, 14], [39, 14]], 2, 0);
    m.path('path_stone', [[20, 19], [20, 27]], 2, 0);
    // garden (north-west), pond (south-east)
    m.rect('dirt', 2, 20, 7, 5);
    m.ellipse('sand', 33, 23, 5, 3);
    m.ellipse('water_pond', 33, 23, 4, 2);
    // narrow lane: hedges either side of a 1-tile path (east road), so passers must yield
    m.rect('hedge', 31, 13, 8, 1);
    m.rect('hedge', 31, 15, 8, 1);
    // buildings along the north edge, doors onto the square
    house(m, ctx, 'a', 'build.pantry', 3, 2, [2, 3]);
    house(m, ctx, 'b', 'build.forge', 17, 2, [2, 3]);
    house(m, ctx, 'c', 'build.carpentry', 31, 2, [1, 3]);
    m.rect('path_stone', 5, 7, 1, 2); m.rect('path_stone', 19, 7, 1, 2); m.rect('path_stone', 32, 7, 1, 4);
    // benches, well, lanterns, stall
    const bench = (x: number, y: number) => thing(m, ctx, ['struct.bench_wood', 'yard.bench', 'furn.bench'], ['obj.struct.bench_wood'], x, y);
    bench(13, 11); bench(25, 11); bench(13, 16); bench(25, 16);
    thing(m, ctx, ['struct.well', 'yard.well'], ['obj.struct.well'], 19, 13);
    for (const [x, y] of [[11, 9], [28, 9], [11, 18], [28, 18]] as const) {
      thing(m, ctx, ['lantern.post', 'struct.bridge_post'], ['obj.lantern.post', 'ref.lantern.stone'], x, y);
      m.light(x, y, { radius: 56, color: [1, 0.72, 0.4], flicker: 0.25, dy: -18 });
    }
    thing(m, ctx, ['struct.stall_tea', 'struct.stall_produce'], ['obj.struct.stall_tea'], 21, 17);
    thing(m, ctx, ['struct.notice_board'], ['obj.struct.notice_board'], 15, 9);
    // trees around the edge
    for (const [x, y] of [[1, 2], [1, 8], [9, 26], [14, 24], [27, 25], [38, 8], [38, 20], [24, 7], [12, 7]] as const) {
      thing(m, ctx, ['tree.maple', 'tree.cedar'], ['ref.tree.deciduous'], x, y);
    }
    m.scatterDecor(['decor.flower_white', 'decor.flower_yellow', 'decor.tuft'], { x: 0, y: 0, w: 40, h: 28 }, { density: 0.05, on: ['grass', 'grass_lush'], sway: 1 });
    m.scatterDecor('decor.pebble', { x: 10, y: 9, w: 20, h: 10 }, { density: 0.06, on: ['path_cobble'], layer: 'detail' });

    // spots (benches seat two: x / x.2 one tile apart, ON the bench tiles)
    const S = (n: string, x: number, y: number, f?: Dir) => m.spot(n, x, y, f);
    S('default', 20, 17, 'down'); S('start', 20, 17, 'down');
    S('square.center', 18, 16, 'down'); S('square.north', 20, 10, 'down'); S('square.south', 17, 18, 'up');
    S('bench.1', 13, 11, 'down'); S('bench.1.2', 14, 11, 'down');
    S('bench.2', 25, 11, 'down'); S('bench.2.2', 26, 11, 'down');
    S('bench.3', 13, 16, 'down'); S('bench.4', 25, 16, 'down');
    S('well', 19, 14, 'up'); S('well.2', 21, 13, 'left');
    S('stall', 22, 19, 'up'); S('notice', 15, 10, 'up');
    S('garden.1', 4, 21, 'down'); S('garden.2', 7, 23, 'down');
    S('pond', 28, 23, 'right'); S('pond.2', 33, 20, 'down');
    S('lane.west', 30, 14, 'right'); S('lane.east', 39, 14, 'left');
    S('road.west', 1, 14, 'right'); S('road.south', 20, 26, 'up');
    m.zone('pond', { x: 28, y: 20, w: 11, h: 7 }, { fish: 'pond' });
  },
};

/** One interior: 12x9, table, bench, bed; exit mat at the bottom back to the village door. */
function room(key: 'a' | 'b' | 'c', name: string, floor: string): MapDef {
  return {
    id: `dev.village.${key}`,
    name,
    kind: 'indoor',
    width: 12,
    height: 9,
    ambient: [0.85, 0.75, 0.6],
    build(m, ctx) {
      m.fill('void');
      m.rect(floor, 1, 2, 10, 6);
      m.rect('wall_plaster', 0, 0, 12, 2);
      m.rect('wall_wood', 0, 0, 1, 9);
      m.rect('wall_wood', 11, 0, 1, 9);
      m.ascii(['WWWWWDWWWWWW'], { W: 'wall_wood', D: floor }, 0, 8);
      thing(m, ctx, ['furn.low_table'], ['obj.furn.low_table'], 5, 4);
      thing(m, ctx, ['furn.bench'], ['obj.furn.bench'], 5, 5);
      thing(m, ctx, ['furn.bed'], ['obj.furn.bed'], 9, 2);
      thing(m, ctx, ['furn.desk'], ['obj.furn.desk'], 2, 2);
      thing(m, ctx, ['furn.stool'], ['obj.furn.stool'], 2, 3);
      m.light(5, 3, { radius: 56, color: [1, 0.8, 0.55], on: 'always' });
      m.warp({ area: { x: 5, y: 8, w: 1, h: 1 }, to: { map: 'dev.village', spot: `door.${key}`, facing: 'down' }, kind: 'walk' });
      m.spot('entry', 5, 7, 'up');
      m.spot('default', 5, 6, 'down');
      m.spot('table', 7, 4, 'left');
      m.spot('bench', 5, 5, 'up'); m.spot('bench.2', 6, 5, 'up');
      m.spot('bed', 9, 2, 'down');
      m.spot('desk', 2, 3, 'up');
      m.spot('hearth', 8, 6, 'up');
    },
  };
}

const s = (hm: string, map: string, spot: string, facing?: Dir, doing?: string): ScheduleStop => {
  const [h, mm] = hm.split(':').map(Number);
  return { time: h! * 60 + (mm ?? 0), map, spot, ...(facing ? { facing } : {}), ...(doing ? { doing } : {}) };
};
const V = 'dev.village', A = 'dev.village.a', B = 'dev.village.b', C = 'dev.village.c';

/** Test day plans for six villagers on the dev square (applied by `npc devday`). */
export const DEV_VILLAGE_SCHEDULES: Record<string, ScheduleStop[]> = {
  wren: [s('6:00', A, 'desk', 'up', 'write'), s('7:30', V, 'garden.1', 'down', 'pick_tea'), s('10:00', V, 'bench.1', 'down', 'sit'),
    s('12:00', B, 'table', 'left', 'drink_tea'), s('15:00', V, 'well', 'up', 'chat'), s('18:00', V, 'bench.2', 'down', 'sit'), s('21:00', A, 'bed', 'down', 'sleep')],
  tobin: [s('6:00', B, 'hearth', 'up', 'hammer'), s('9:00', V, 'pond.2', 'down', 'fish'), s('11:00', V, 'bench.1.2', 'down', 'eat'),
    s('13:00', B, 'hearth', 'up', 'hammer'), s('17:00', V, 'square.center', 'down', 'sing'), s('20:00', C, 'bench', 'up', 'sit'), s('22:00', B, 'bed', 'down', 'sleep')],
  maribel: [s('6:00', C, 'table', 'left', 'cook'), s('8:00', V, 'stall', 'up', 'serve'), s('14:00', V, 'bench.2.2', 'down', 'sit'),
    s('16:00', V, 'stall', 'up', 'serve'), s('20:00', A, 'bench', 'up', 'gossip'), s('22:00', C, 'bed', 'down', 'sleep')],
  pim: [s('6:00', C, 'bench.2', 'up', 'eat'), s('8:00', V, 'lane.west', 'right', 'play'), s('9:00', V, 'lane.east', 'left', 'play'),
    s('10:30', V, 'pond', 'right', 'catch_frogs'), s('13:00', V, 'square.north', 'down', 'play'), s('17:00', V, 'garden.2', 'down', 'catch_bugs'), s('19:30', C, 'bed', 'down', 'sleep')],
  juno: [s('6:00', A, 'bench.2', 'up', 'eat'), s('8:00', V, 'lane.east', 'left', 'catch_bugs'), s('9:00', V, 'lane.west', 'right', 'catch_bugs'),
    s('11:00', V, 'pond.2', 'down', 'watch'), s('14:00', V, 'bench.3', 'down', 'sit'), s('17:30', A, 'desk', 'up', 'read'), s('20:00', A, 'table', 'left', 'sleep')],
  stellan: [s('6:00', B, 'bench', 'up', 'sit'), s('8:30', V, 'bench.4', 'down', 'hold_court'), s('12:00', V, 'notice', 'up', 'read'),
    s('13:00', V, 'bench.4', 'down', 'sit'), s('18:00', V, 'square.south', 'up', 'tell_tales'), s('20:00', B, 'bench.2', 'up', 'sit'), s('21:30', B, 'table', 'left', 'sleep')],
};

export default [village, room('a', 'Test House A', 'floor_wood'), room('b', 'Test Forge B', 'floor_stone'), room('c', 'Test House C', 'floor_mat')] satisfies MapDef[];
