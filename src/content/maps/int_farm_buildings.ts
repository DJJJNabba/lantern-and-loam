/**
 * Farm-building interior TEMPLATES (owner: map-farm). Instanced per building as `int.<id>:<key>`; the instantiating
 * system passes the outdoor tile in front of the door as params `{ map: 'farm', tx, ty }` (see `exitTarget` in
 * ./_lib/farm/rooms.ts). Without params the exit falls back to spot `door.<kind>` on `farm`.
 *
 * Animal homes name one spot per animal: `stall.1 … stall.<capacity>` (where that animal sleeps/stands), plus
 * `feed.<n>` / `water.<n>` in front of each trough. Tea shed / shed / silkhouse name machine or tray positions
 * `slot.<n>`. The glasshouse floor is tillable `dirt` beds (zone `glasshouse`).
 */
import type { MapDef } from '@/core/schema/world';
import type { MapBuilder, MapBuildCtx } from '@/core/world';
import { exitMat, exitTarget, put, room, wallPiece } from './_lib/farm/rooms';

type Build = (m: MapBuilder, ctx: MapBuildCtx) => void;
const tpl = (id: string, name: string, w: number, h: number, ambient: [number, number, number], build: Build): MapDef => ({
  id, name, kind: 'indoor', region: 'farm', width: w, height: h, template: true, ambient, build,
});
const P = (m: MapBuilder, ctx: MapBuildCtx) => (id: string, x: number, y: number) => put(m, ctx, id, x, y);
const lamp = (m: MapBuilder, x: number, y: number, r = 56): void => m.light(x, y, { radius: r, color: [1, 0.74, 0.45], on: 'always', flicker: 0.15, intensity: 0.6 });

/** Coop: nest boxes (hay) along the north wall, a stall spot in front of each, troughs on the east side. */
function coop(cap: 6 | 12): Build {
  return (m, ctx) => {
    const W = cap === 6 ? 12 : 16, H = cap === 6 ? 9 : 10;
    const p = P(m, ctx);
    m.fill('void');
    room(m, { x: 0, y: 0, w: W, h: H, wall: 'wall_wood', floor: 'floor_earth' });
    const perRow = cap === 6 ? 6 : 6, rows = cap === 6 ? 1 : 2;
    let n = 0;
    for (let r = 0; r < rows; r++) for (let i = 0; i < perRow; i++) {
      const x = 1 + i, y = 3 + r * 3;
      p('yard.hay_bale', x, y);
      m.spot(`stall.${++n}`, x, y + 1, 'up');
      m.spot(`nest.${n}`, x, y, 'down');
    }
    const tx = W - 4;
    p('yard.feed_trough', tx, 3); m.spot('feed.1', tx, 4, 'up');
    p('yard.water_trough', tx, 5); m.spot('water.1', tx, 6, 'up');
    if (cap === 12) { p('yard.feed_trough', tx + 1, 7); m.spot('feed.2', tx + 1, 8, 'up'); }
    wallPiece(m, ctx, 'furn.window', 3, 2); wallPiece(m, ctx, 'furn.window', W - 4, 2);
    p('furn.lantern_hanging', 4, H - 4);
    p('furn.sack', W - 2, 3);
    if (cap === 12) { p('furn.sacks', W - 3, H - 2); p('furn.crate', 1, H - 2); }
    exitMat(m, ctx, Math.floor(W / 2) - 1, H - 2, exitTarget(ctx, cap === 6 ? 'coop' : 'coop_large'));
    lamp(m, 4, H - 4);
  };
}

/** Barn: a trough per stall pair along the north wall, stalls in front; hay and water on the east side. */
function barn(cap: 6 | 12): Build {
  return (m, ctx) => {
    const W = cap === 6 ? 16 : 22, H = cap === 6 ? 10 : 12;
    const p = P(m, ctx);
    m.fill('void');
    room(m, { x: 0, y: 0, w: W, h: H, wall: 'wall_wood', floor: 'floor_earth' });
    m.rect('floor_wood', W - 5, 3, 4, H - 4);                       // the boarded feed store
    let n = 0;
    const troughs = cap / 2;
    for (let i = 0; i < troughs; i++) {
      const x = 1 + (i % 6) * 2, y = 3 + Math.floor(i / 6) * 4;
      p('yard.feed_trough', x, y);
      m.spot(`feed.${i + 1}`, x, y + 1, 'up');
      m.spot(`stall.${++n}`, x, y + 2, 'up');
      m.spot(`stall.${++n}`, x + 1, y + 2, 'up');
    }
    p('yard.water_trough', W - 5, 3); m.spot('water.1', W - 5, 4, 'up');
    if (cap === 12) { p('yard.water_trough', W - 5, 7); m.spot('water.2', W - 5, 8, 'up'); }
    p('yard.hay_bale', W - 2, 3); p('yard.hay_bale', W - 2, 4); p('yard.hay_bale', W - 3, 3);
    p('furn.tool_rack', W - 3, H - 3);
    p('furn.lantern_hanging', 6, H - 4);
    if (cap === 12) p('furn.lantern_hanging', 14, H - 4);
    wallPiece(m, ctx, 'furn.window_wide', 4, 2, 2); wallPiece(m, ctx, 'furn.window_wide', 9, 2, 2);
    exitMat(m, ctx, Math.floor(W / 2) - 1, H - 2, exitTarget(ctx, cap === 6 ? 'barn' : 'barn_large'));
    lamp(m, 6, H - 4, 64);
    if (cap === 12) lamp(m, 14, H - 4, 64);
  };
}

/** Tea shed: slatted, airy; 12 machine slots on a 4×3 grid, drying herbs and teaware along the walls. */
const teaShed: Build = (m, ctx) => {
  const W = 16, H = 11, p = P(m, ctx);
  m.fill('void');
  room(m, { x: 0, y: 0, w: W, h: H, wall: 'wall_wood', floor: 'floor_wood' });
  m.rect('floor_mat', 2, 4, 12, 5);
  let n = 0;
  for (const y of [4, 6, 8]) for (const x of [2, 5, 9, 12]) m.spot(`slot.${++n}`, x, y);
  wallPiece(m, ctx, 'furn.window_wide', 3, 2, 2); wallPiece(m, ctx, 'furn.window_wide', 11, 2, 2); wallPiece(m, ctx, 'furn.scroll_brush', 7, 2);
  p('furn.shelf_teaware', 1, 3); p('furn.tea_chest', 14, 3); p('furn.sacks', 9, 3);
  p('furn.hanging_herbs', 6, 5); p('furn.lantern_hanging', 8, 7);
  p('furn.basket', 1, 9); p('furn.tea_table', 12, 9);
  exitMat(m, ctx, 7, 9, exitTarget(ctx, 'tea_shed'));
  lamp(m, 8, 7, 64);
};

/** Silkhouse: dim paper-screened room; 8 moth trays (tables) in two rows, mulberry leaves in sacks. */
const silkhouse: Build = (m, ctx) => {
  const W = 14, H = 10, p = P(m, ctx);
  m.fill('void');
  room(m, { x: 0, y: 0, w: W, h: H, wall: 'wall_plaster', floor: 'floor_mat' });
  let n = 0;
  for (const y of [3, 6]) for (const x of [1, 4, 8, 11]) { p('furn.display_table', x, y); m.spot(`slot.${++n}`, x, y + 1, 'up'); m.spot(`stall.${n}`, x, y + 1, 'up'); }
  wallPiece(m, ctx, 'furn.window_round', 6, 2); wallPiece(m, ctx, 'furn.scroll_lantern', 3, 2);
  p('furn.sacks', 1, 8); p('furn.lantern_hanging', 7, 5); p('furn.plant_bamboo', 12, 8);
  exitMat(m, ctx, 6, 8, exitTarget(ctx, 'silkhouse'));
  lamp(m, 7, 5, 48);
};

/** Glasshouse: tillable dirt beds between flagstone aisles, a cistern for the watering can, potting bench. */
const glasshouse: Build = (m, ctx) => {
  const W = 20, H = 15, p = P(m, ctx);
  m.fill('void');
  room(m, { x: 0, y: 0, w: W, h: H, wall: 'wall_wood', floor: 'path_stone' });
  for (const [x, y, w, h] of [[2, 4, 7, 4], [11, 4, 7, 4], [2, 9, 7, 3], [11, 9, 7, 3]] as const) m.rect('dirt', x, y, w, h);
  m.rect('water_pond', 10, 3, 2, 1);                                 // the cistern under the spout
  p('farm.spring', 9, 3);
  p('furn.workbench', 1, 3); p('furn.plant_camellia', 18, 3); p('furn.plant_fern', 18, 12); p('furn.basket', 1, 13);
  wallPiece(m, ctx, 'furn.window_wide', 4, 2, 2); wallPiece(m, ctx, 'furn.window_wide', 14, 2, 2);
  m.zone('glasshouse', { x: 1, y: 3, w: W - 2, h: H - 4 }, { glasshouse: true });
  exitMat(m, ctx, 9, H - 2, exitTarget(ctx, 'glasshouse'));
  m.light(10, 7, { radius: 120, color: [1, 1, 0.9], on: 'always', intensity: 0.4 });
};

/** Storage shed: shelves, crates and room for chests (spots slot.1..8 along the walls). */
const shed: Build = (m, ctx) => {
  const W = 12, H = 9, p = P(m, ctx);
  m.fill('void');
  room(m, { x: 0, y: 0, w: W, h: H, wall: 'wall_wood', floor: 'floor_wood' });
  p('furn.shelf_jars', 1, 3); p('furn.tool_rack', 9, 3); p('furn.crate_stack', 1, 5); p('furn.barrel', 10, 5);
  let n = 0;
  for (const [x, y] of [[3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [1, 6], [10, 6], [2, 6]] as const) m.spot(`slot.${++n}`, x, y);
  wallPiece(m, ctx, 'furn.window', 5, 2);
  p('furn.lantern_hanging', 5, 5);
  exitMat(m, ctx, 5, 7, exitTarget(ctx, 'shed'));
  lamp(m, 5, 5);
};

const WARM: [number, number, number] = [0.78, 0.7, 0.6];
export default [
  tpl('int.coop', 'Coop', 12, 9, WARM, coop(6)),
  tpl('int.coop_large', 'Big Coop', 16, 10, WARM, coop(12)),
  tpl('int.barn', 'Barn', 16, 10, WARM, barn(6)),
  tpl('int.barn_large', 'Big Barn', 22, 12, WARM, barn(12)),
  tpl('int.tea_shed', 'Tea Shed', 16, 11, [0.86, 0.84, 0.74], teaShed),
  tpl('int.silkhouse', 'Silkhouse', 14, 10, [0.74, 0.72, 0.7], silkhouse),
  tpl('int.glasshouse', 'Glasshouse', 20, 15, [0.95, 0.98, 0.92], glasshouse),
  tpl('int.shed', 'Storage Shed', 12, 9, WARM, shed),
] satisfies MapDef[];
