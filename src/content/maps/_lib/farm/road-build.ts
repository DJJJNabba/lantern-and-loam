/**
 * Builder for `terrace_road` (the Switchback). Owner: map-farm.
 * Shelves (top → bottom) are separated by 3-row dry-stone walls at WALLS[i]; each wall has a 2-wide flight of steps at
 * the east (E) or west (Wst) end, so the road zig-zags. Road legs are 2 rows wide at ROAD_Y[i].
 */
import type { MapBuilder, MapBuildCtx } from '@/core/world';
import { R, contour, drift, flatten, grove, obj, slump, stairs, strew, tree, wallBand, wallFoot } from './kit';

const W = 40, H = 70, WH = 3;
/** Top row of each wall band (top → bottom) and the column of its stairs. */
const WALLS = [9, 21, 33, 45, 57];
const STAIR_X = [33, 13, 33, 13, 33];
/** Road leg rows per shelf (shelf 0 = top). */
const ROAD_Y = [6, 15, 27, 39, 51, 63];
const RIVER = 7;           // river centre column (5 wide)
const GROUND = ['grass', 'grass_lush'];
const TEA = ['crop.tea_kettlewick', 'crop.tea_broadleaf', 'crop.tea_red_terrace'];

export function buildTerraceRoad(m: MapBuilder, ctx: MapBuildCtx): void {
  // ---------------------------------------------------------------- terrain
  m.fill('grass');
  m.patches('grass_lush', R(0, 0, W, H), { scale: 6, threshold: 0.5 });
  m.rect('grass_lush', 0, 0, W, 20);
  const walls = WALLS.map((y, i) => {
    const ys = contour(m.rng, 0, W - 1, y, 1, 5, 10);
    flatten(ys, STAIR_X[i]! - 2, STAIR_X[i]! + 3, y);
    flatten(ys, 0, 11, y);
    if (i === 1) flatten(ys, 0, 32, y);      // Fen's stop above, the shrine below
    if (i === 2) flatten(ys, 14, W - 1, y);  // Posy's cottage and the Mother Bushes
    wallBand(m, 'terrace_wall', ys, 0, W - 1, WH);
    return ys;
  });
  // west bank: cliff where the bands cross it
  for (let y = 0; y < H; y++) for (let x = 0; x <= RIVER - 3; x++) if (m.get(x, y) === 'terrace_wall') m.set(x, y, 'cliff');
  // the Ladder Rapids: river down the west side, white steps where it drops through each band
  for (let y = 0; y < H; y++) {
    const c = RIVER + (Math.sin(y * 0.21) > 0.6 ? 1 : 0);
    m.rect('gravel', c - 3, y, 7, 1);
    m.rect('water', c - 2, y, 5, 1);
    for (const [i, wy] of WALLS.entries()) if (y >= walls[i]![c + 3]! && y < walls[i]![c + 3]! + WH) m.set(c + 3, y, 'terrace_wall');
    for (const wy of WALLS) if (y >= wy && y < wy + WH) m.set(c - 3, y, 'cliff');
  }

  // road legs + vertical turns; stairs cut through the walls
  const road = 'dirt';
  m.rect(road, 19, 0, 2, ROAD_Y[0]! + 2);                            // from the village gate
  for (let i = 0; i < 5; i++) {
    const y = ROAD_Y[i]!, sx = STAIR_X[i]!, prevX = i === 0 ? 19 : STAIR_X[i - 1]!;
    const x0 = Math.min(prevX, sx), x1 = Math.max(prevX, sx);
    m.rect(road, x0, y, x1 - x0 + 2, 2);
    m.rect(road, sx, y, 2, walls[i]![sx]! - y);                     // down to the wall
    stairs(m, sx, walls[i]!, WH);
    m.rect(road, sx, walls[i]![sx]! + WH, 2, ROAD_Y[i + 1]! - (walls[i]![sx]! + WH));
  }
  const by = ROAD_Y[5]!;
  m.rect(road, 1, by, STAIR_X[4]! + 1, 2);                         // last leg west to the bridge
  m.rect('bridge_wood', RIVER - 2, by, 6, 2);
  m.rect(road, 1, by, 3, H - by);                                  // down the west bank to the farm
  m.patches('path_stone', R(0, 0, W, H), { scale: 2, threshold: 0.62, on: [road] });   // old paving shows through
  for (const sx of [33, 13]) for (const y of ROAD_Y) m.rect('path_stone', sx, y, 2, 2);   // paved hairpins

  // collapsed walls: the one Ilka is mending (top, by bend 2) and the worst one (above the overlook)
  const ilkaRow = slump(m, walls[0]!, 25, 5, WH, 'gravel');
  const worstRow = slump(m, walls[3]!, 21, 7, WH, 'gravel');

  // ---------------------------------------------------------------- landmarks
  // top shelf: head post, ropeway station + pylons out over the drop, mist
  obj(m, ctx, 'lantern.post', 21, 1);
  obj(m, ctx, 'build.ropeway_station', 26, 1);
  obj(m, ctx, 'struct.ropeway_pylon', 36, 4);
  obj(m, ctx, 'struct.ropeway_pylon', 38, 1);
  obj(m, ctx, 'yard.crate_stack', 32, 3);
  obj(m, ctx, 'yard.barrel', 33, 4);
  obj(m, ctx, 'struct.waystone', 36, 7, { dots: 1, text: '«One bend down. The village is behind you.»' });
  // shelf 1: Ilka's repair (rubble + tools), waystone 2
  m.object('node.rock_mossy', 26, ilkaRow + 1, {}); m.object('node.rock_large', 28, ilkaRow + 1, {});
  obj(m, ctx, 'yard.cart', 30, 12);
  obj(m, ctx, 'struct.waystone', 36, 13, { dots: 2 });
  // Fen's stop (third bend): hitching rail, trough, chalk board; camp just below
  obj(m, ctx, 'fence.wood', 15, 18); obj(m, ctx, 'fence.wood', 16, 18);
  obj(m, ctx, 'yard.water_trough', 15, 19);
  obj(m, ctx, 'yard.sign', 23, 18, { text: 'CART DAYS: LEAFDAY & HEARTHDAY · No Haggling (Haggling Welcome)' });
  obj(m, ctx, 'yard.campfire', 27, 19);
  obj(m, ctx, 'yard.hay_bale', 29, 19);
  obj(m, ctx, 'struct.waystone', 12, 18, { dots: 3 });
  // the Tired Shrine (fourth bend): stone lantern, offering basin, bench, pebbles
  obj(m, ctx, 'lantern.stone_small', 16, 24);
  obj(m, ctx, 'yard.stone_basin', 17, 24);
  obj(m, ctx, 'struct.bench_wood', 19, 24, { text: 'Sit. The mountain will still be here.' });
  obj(m, ctx, 'struct.waystone', 12, 25, { dots: 4 });
  for (const [x, y] of [[15, 25], [17, 25], [18, 24]] as const) m.decor('decor.pebbles.b', x, y, { layer: 'detail' });
  obj(m, ctx, 'struct.waystone', 36, 31, { dots: 5 });
  // shelf 3 east: the Mother Bushes and the Leaf Lantern (sixth bend)
  obj(m, ctx, 'struct.lantern_leaf', 37, 37);
  obj(m, ctx, 'struct.offering_stone', 36, 38, { lantern: 'leaf' });
  obj(m, ctx, 'struct.waystone', 32, 37, { dots: 6 });
  for (let y = 36; y <= 43; y++) for (let x = 35; x <= 39; x++) {
    if (!m.isFree(x, y) || (x <= 37 && y === 39) || (x === 35 && y <= 40)) continue;
    if (m.rng.chance(0.8)) m.decor(m.rng.pick(['decor.shrub.round', 'crop.tea_kettlewick', 'crop.tea_kettlewick']), x, y, { frame: 4, dx: m.rng.int(-3, 3), sway: 0.5 });
  }
  // Posy's cottage + tea garden (halfway down)
  obj(m, ctx, 'build.house_e', 18, 36);
  for (const y of [36, 38]) for (let x = 23; x <= 30; x++) m.decor('crop.tea_kettlewick', x, y, { frame: 4, sway: 0.4 });
  obj(m, ctx, 'yard.flower_box', 22, 38);
  obj(m, ctx, 'yard.bird_bath', 17, 38);
  obj(m, ctx, 'struct.waystone', 12, 41, { dots: 7 });
  // shelf 4: the worst-collapsed wall, the overlook bench at the east edge
  m.object('node.boulder', 23, worstRow, {}); m.object('node.rock_mossy', 21, worstRow + 1, {}); m.object('node.rock_large', 26, worstRow + 1, {});
  obj(m, ctx, 'struct.waystone', 12, 49, { dots: 8 });
  obj(m, ctx, 'struct.bench_wood', 36, 55);
  obj(m, ctx, 'lantern.post', 38, 54);
  // bottom: the ninth waystone at the bridge
  obj(m, ctx, 'struct.waystone', 11, 61, { dots: 9, text: '«Nine bends down. Water goes first; follow it.»' });
  // lantern posts along the road
  for (const [x, y] of [[23, 5], [31, 17], [21, 26], [31, 29], [26, 41], [16, 53], [31, 50], [31, 62], [14, 65]] as const) obj(m, ctx, 'lantern.post', x, y);

  // ---------------------------------------------------------------- flora
  // wild tea on the uphill side of every leg (wall foot rows), birch and maple on the shelves, cedars on the bank
  for (let i = 0; i < 5; i++) {
    const ys = walls[i]!;
    for (let x = 12; x < W; x++) {
      const y = ys[x]! + WH;
      if (m.get(x, y) !== 'grass' && m.get(x, y) !== 'grass_lush') continue;
      if (!m.isFree(x, y) || !m.rng.chance(0.55)) continue;
      m.decor(m.rng.pick(TEA), x, y, { frame: 4, dx: m.rng.int(-2, 2), sway: 0.4 });
    }
  }
  const POI = [R(14, 23, 8, 3), R(14, 16, 17, 5), R(16, 35, 16, 5), R(34, 35, 6, 9), R(34, 53, 6, 3), R(24, 0, 12, 6), R(19, 0, 4, 3)];
  for (let i = 0; i < 6; i++) {
    const top = i === 0 ? 0 : WALLS[i - 1]! + WH + 1, bot = i === 5 ? H - 1 : WALLS[i]! - 1;
    grove(m, ctx, [['birch', 2], ['maple', 2], ['cedar', 1]], R(12, top, 27, bot - top), 3, GROUND, POI);
  }
  for (let y = 1; y < H - 1; y += m.rng.int(3, 5)) if (GROUND.includes(m.get(0, y))) tree(m, ctx, 'cedar', 0, y, true, -3);
  for (let y = 66; y < H; y += 2) tree(m, ctx, 'cedar', 4, y, true);
  m.scatter([['node.weeds', 4], ['node.twig', 2], ['node.rock_small', 2], ['node.brush', 2]], R(11, 0, 29, H), { density: 0.03, on: GROUND, spacing: 1 });

  // ---------------------------------------------------------------- decor
  const all = R(0, 0, W, H);
  strew(m, [['decor.tuft.a', 2], ['decor.tuft.b', 2], ['decor.tall_grass', 2], ['decor.fern', 1], ['decor.clover', 1]], all, 0.08, GROUND, { sway: 1 });
  strew(m, [['decor.pebbles.a', 1], ['decor.pebbles.c', 1]], all, 0.06, ['dirt', 'path_stone', 'gravel'], { layer: 'detail' });
  strew(m, [['decor.reeds', 2], ['decor.tall_grass', 1]], R(0, 0, 12, H), 0.2, ['gravel'], { sway: 1.6 });
  for (const ys of walls) wallFoot(m, ys, 11, W - 1, WH, 0.25, ['decor.fern', 'decor.moss_patch'], GROUND);
  const flowers = ['decor.wildflowers.pink', 'decor.wildflowers.yellow', 'decor.wildflowers.white', 'decor.wildflowers.blue', 'decor.dandelions'];
  for (const [cx, cy, rx, ry] of [[36, 52, 3, 3], [24, 66, 6, 2], [16, 43, 3, 1], [30, 55, 4, 1], [24, 31, 5, 1], [16, 9, 4, 2]] as const) drift(m, flowers, cx, cy, rx, ry, 0.5, GROUND);

  // ---------------------------------------------------------------- spots, warps, zones
  m.spot('from.farm', 2, H - 3, 'up');
  m.spot('default', 2, H - 3, 'up');
  m.warp({ area: R(1, H - 1, 3, 1), to: { map: 'farm', spot: 'from.terrace_road', facing: 'down' }, kind: 'walk' });
  m.spot('from.kettlewick', 19, 2, 'down');
  m.warp({ area: R(19, 0, 3, 1), to: { map: 'kettlewick', spot: 'from.terrace_road', facing: 'up' }, kind: 'walk' });
  m.spot('switchback.lantern', 21, 2, 'up');
  m.spot('ropeway_station', 27, 5, 'up');
  m.spot('ropeway.station', 28, 5, 'up');
  m.spot('ropeway.station.cart', 29, 5, 'down');
  m.spot('switchback.bend.1', 32, 7, 'down');
  m.spot('switchback.bend.2', 31, 14, 'up');
  m.spot('fen_stop', 17, 17, 'down');
  m.spot('fen.cart.pos', 18, 18);                     // top-left tile for struct.fen_cart (4×2) on cart days
  m.spot('fen.cart', 20, 20, 'up');
  m.spot('fen.cart.browse.1', 18, 17, 'down');
  m.spot('fen.cart.browse.2', 19, 17, 'down');
  m.spot('fen.cart.browse.3', 20, 17, 'down');
  m.spot('fen.camp', 27, 18, 'down');
  m.spot('shrine.roadside', 16, 25, 'up');
  m.spot('tired_shrine', 17, 25, 'up');
  m.spot('shrine.roadside.2', 15, 24, 'right');
  m.spot('lantern_leaf', 36, 39, 'up');
  m.spot('door.wick_cottage', 19, 39, 'down');
  m.spot('wick_cottage.door', 20, 39, 'up');
  m.warp({ area: R(19, 39, 1, 1), to: { map: 'int.wick_cottage', spot: 'entry' }, kind: 'door' });
  m.spot('wick_cottage.garden', 24, 37, 'down');
  m.spot('wick_cottage.garden.2', 29, 37, 'down');
  m.spot('switchback.wall', 24, worstRow + 3, 'up');
  m.spot('overlook', 36, 55, 'down');
  m.spot('waystone_9', 12, 62, 'left');
  m.zone('mist', R(0, 0, W, WALLS[1]!), { mist: 0.6 });
  m.zone('mist', R(0, WALLS[1]!, W, WALLS[2]! - WALLS[1]!), { mist: 0.25 });
  m.zone('stream', R(0, 0, 13, H), { ambience: { stream: 1, waterfall: 0.4 } });
}
