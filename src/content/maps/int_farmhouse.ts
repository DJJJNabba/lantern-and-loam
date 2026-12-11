/**
 * Farmhouse interiors, one map per tier (owner: map-farm):
 *   int.farmhouse    tier 1  Ottilie's long room: bed alcove, sunken hearth on a mat square, tea chest, almanac shelf
 *   int.farmhouse_2  tier 2  + kitchen wing (stone floor, stove, table, herbs)
 *   int.farmhouse_3  tier 3  + cellar corner: stairs down + tea-ageing shelves
 *   int.farmhouse_4  tier 4  + the room under the eaves (loft), reached by stairs up
 * Every tier has spots `entry`, `bed` (beside Ottilie's bed) and a walk warp on the mat → farm `door.farmhouse`.
 */
import type { MapDef } from '@/core/schema/world';
import type { MapBuilder, MapBuildCtx } from '@/core/world';
import { exitMat, put, room, wallPiece } from './_lib/farm/rooms';

type Tier = 1 | 2 | 3 | 4;
const OUT = { map: 'farm', spot: 'door.farmhouse' } as const;

function buildHouse(m: MapBuilder, ctx: MapBuildCtx, tier: Tier): void {
  const W = tier === 1 ? 18 : 22;
  m.fill('void');
  room(m, { x: 0, y: 0, w: W, h: 11, wall: 'wall_wood', floor: 'floor_wood' });
  m.rect('floor_mat', 6, 5, 4, 4);                                   // the hearth square
  if (tier >= 2) m.rect('floor_stone', 17, 3, 4, 7);                 // kitchen wing
  if (tier >= 3) m.rect('floor_stone', 13, 7, 4, 3);                 // cool corner over the cellar

  exitMat(m, ctx, 8, 9, OUT);                                       // first: `entry` is the map's first spot
  const p = (id: string, x: number, y: number, s?: Record<string, never>) => put(m, ctx, `furn.${id}`, x, y, s);
  const wp = (id: string, x: number, w = 1) => wallPiece(m, ctx, `furn.${id}`, x, 2, w);

  // walls: windows for morning light, a crane scroll, the clock that runs five minutes fast
  wp('window', 4); wp('scroll_crane', 6);
  if (tier < 4) wp('window_wide', 9, 2); else wp('window_round', 8);
  wp('clock_wall', 14);
  // bed alcove (Ottilie's bed) behind a folding screen
  p('bed', 1, 3); p('side_table', 2, 3); p('lamp_paper', 3, 3);
  p('folding_screen', 1, 6); p('rug_round', 1, 7);
  // tea chest (locked; the key is in the stone toad) and the almanac shelf
  p('tea_chest', 4, 3);
  p('bookshelf', 12, 3);
  // the hearth: sunken fire pit on the mat square, cushions, the kettle
  p('hearth_pit', 7, 6);
  p('cushion_indigo', 6, 6); p('cushion_red', 9, 7); p('cushion_gold', 7, 5);
  p('kettle_brazier', 10, 4);
  // storage corner
  p('chest', 15, 3); p('crock', 16, 3); p('barrel', 16, 4); p('sack_rice', 16, 5);
  // the table
  p('low_table', 12, 6); p('cushion_green', 12, 7); p('cushion_plum', 13, 5);
  // by the door
  p('hat_stand', 6, 9); p('basket', 1, 9);
  if (tier < 3) { p('workbench', 14, 8); p('umbrella_stand', 11, 9); p('plant_fern', 16, 9); }
  else { p('workbench', 11, 8); p('plant_fern', 10, 9); }
  // overhead lanterns
  p('lantern_hanging', 4, 5); p('lantern_hanging', 11, 4);

  if (tier >= 2) {
    wp('window', 18); wp('wall_shelf', 20);
    p('stove', 18, 3); p('crock', 20, 3); p('barrel', 20, 4);
    p('hanging_herbs', 18, 4);
    p('inn_table', 18, 6); p('stool', 18, 7); p('stool', 19, 7); p('stool', 18, 5);
    p('sack_rice', 20, 8); p('crate_produce', 17, 9); p('noodle_pot', 20, 6);
    p('lantern_hanging_red', 19, 8);
    m.spot('kitchen', 18, 4, 'up');
  }
  if (tier >= 3) {
    put(m, ctx, 'machine.tea_cellar_shelf', 13, 7);
    put(m, ctx, 'machine.tea_cellar_shelf', 15, 7);
    p('stairs_down', 15, 9); p('crock', 13, 9); p('candle_stand', 14, 9);
    m.spot('cellar.stairs', 15, 8, 'down');
    m.spot('cellar.shelves', 14, 8, 'up');
  }
  if (tier >= 4) {
    // the room under the eaves: its own little box below, reached by the stairs up beside the bookshelf
    room(m, { x: 4, y: 11, w: 12, h: 7, wall: 'wall_wood', floor: 'floor_mat' });
    p('stairs_up', 9, 3);
    m.warp({ area: { x: 9, y: 3, w: 2, h: 1 }, to: { map: 'int.farmhouse_4', spot: 'loft', facing: 'down' }, kind: 'walk' });
    m.spot('stairs.landing', 9, 4, 'down');
    wallPiece(m, ctx, 'furn.window_round', 8, 13); wallPiece(m, ctx, 'furn.scroll_mountain', 11, 13);
    p('bed_double', 5, 14); p('wardrobe', 9, 14); p('toy_chest', 7, 16);
    p('stairs_down', 13, 14);
    m.warp({ area: { x: 13, y: 14, w: 2, h: 1 }, to: { map: 'int.farmhouse_4', spot: 'stairs.landing', facing: 'down' }, kind: 'walk' });
    p('lantern_hanging', 8, 15); p('plant_camellia', 14, 16); p('cradle', 11, 16);
    m.spot('loft', 13, 15, 'down');
    m.spot('loft.bed', 7, 14, 'left');
    m.light(9, 15, { radius: 48, color: [1, 0.78, 0.5], on: 'always', intensity: 0.5 });
  }

  m.spot('bed', 2, 4, 'left');
  m.spot('hearth', 8, 8, 'up');
  m.spot('tea_chest', 4, 4, 'up');
  m.spot('almanac', 12, 4, 'up');
  // light: daylight through the windows, the hearth's glow
  m.light(4, 4, { radius: 40, color: [1, 0.95, 0.85], on: 'always', intensity: 0.35 });
  m.light(9, 4, { radius: 48, color: [1, 0.95, 0.85], on: 'always', intensity: 0.35 });
  m.light(8, 7, { radius: 72, color: [1, 0.6, 0.3], on: 'always', flicker: 0.35, intensity: 0.8 });
}

const def = (id: string, name: string, tier: Tier): MapDef => ({
  id, name, kind: 'indoor', region: 'farm', width: tier === 1 ? 18 : 22, height: tier === 4 ? 18 : 11,
  ambient: [0.86, 0.78, 0.66], ambience: ['fire'],
  build: (m, ctx) => buildHouse(m, ctx, tier),
});

export default [
  def('int.farmhouse', 'Farmhouse', 1),
  def('int.farmhouse_2', 'Farmhouse', 2),
  def('int.farmhouse_3', 'Farmhouse', 3),
  def('int.farmhouse_4', 'Farmhouse', 4),
] satisfies MapDef[];
