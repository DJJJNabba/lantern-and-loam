/**
 * Kettlewick dressing by district: lanterns along every street, gardens, yards, the Hundred Steps' mistblossom
 * avenue, the teahouse garden, Kettle Row's yards, the ruined mill, ducks' corner, Posy's tea plot and the woods
 * that frame the village. Owner: map-village. Deterministic (only `m.rng`).
 */
import { FIXED, WAYS, type Pt, type Rect, type Village } from './kit';
import { blob } from './ground';
import { STREETS } from './plan';
import type { Crossings } from '../../kettlewick';

const SHADE = ['decor.shrub.round', 'decor.shrub.flowering', 'decor.fern'];
const FLOWERS = ['decor.wildflowers.pink', 'decor.wildflowers.yellow', 'decor.wildflowers.white', 'decor.wildflowers.violet', 'decor.wildflowers.blue'];

/** Bridge posts at the four corners of a crossing (on the bank tiles just outside it). */
function bridgePosts(v: Village, r: Rect, type: string, ns: boolean): void {
  const c: Pt[] = ns
    ? [[r.x - 1, r.y], [r.x + r.w, r.y], [r.x - 1, r.y + r.h - 1], [r.x + r.w, r.y + r.h - 1]]
    : [[r.x, r.y - 1], [r.x, r.y + r.h], [r.x + r.w - 1, r.y - 1], [r.x + r.w - 1, r.y + r.h]];
  for (const [x, y] of c) if (!v.isWet(x, y)) v.lantern(type, x, y);
}

/** Lantern posts along every laid street (spacing by street kind). */
function streetLanterns(v: Village): void {
  for (const s of STREETS) {
    const every = s.t === 'path_cobble' ? 6 : s.t === 'dirt' ? 9 : 7;
    v.lanternsAlong(s.pts, every, s.w / 2 + 1, s.t === 'dirt' ? 'lantern.hanging_pole' : 'lantern.post');
  }
}

/** A fenced garden: optional soil bed with crop decor, a gate gap at `gate`. */
function garden(v: Village, area: Rect, crops: string[], fence: 'bamboo' | 'wood' | 'stone' | 'rope', gate?: Pt, soil = true): void {
  const { m } = v;
  if (soil) for (let y = area.y + 1; y < area.y + area.h - 1; y++) for (let x = area.x + 1; x < area.x + area.w - 1; x++) {
    if (!WAYS.has(m.get(x, y)) || m.get(x, y) === 'dirt') m.set(x, y, 'dirt');
  }
  const x1 = area.x + area.w - 1, y1 = area.y + area.h - 1;
  v.fence(fence, [[area.x, area.y], [x1, area.y], [x1, y1], [area.x, y1], [area.x, area.y]], gate ? [gate] : []);
  if (crops.length) v.plot(crops, { x: area.x + 1, y: area.y + 1, w: area.w - 2, h: area.h - 2 }, 1);
}

/** A loose stand of decor trees inside `area` on free, unlaid grass (never on reserved tiles or by doors). */
export function grove(v: Village, area: Rect, kinds: string[], n: number, spacing = 2): void {
  const { m } = v;
  const planted: Pt[] = [];
  for (let tries = 0; tries < n * 12 && planted.length < n; tries++) {
    const x = area.x + m.rng.int(0, area.w - 1), y = area.y + m.rng.int(0, area.h - 1);
    if (x < 0 || y < 0 || x >= m.width || y >= m.height) continue;
    const t = m.get(x, y);
    if (t !== 'grass' && t !== 'grass_lush') continue;
    if (!m.isFree(x, y) || v.inClear(x, y)) continue;
    if (planted.some(([px, py]) => Math.abs(px - x) < spacing && Math.abs(py - y) < spacing)) continue;
    // keep trunks off the tiles in front of buildings and away from water's edge
    if (v.buildings.some((b) => x >= b.tx - 1 && x <= b.tx + b.w && y >= b.ty - 1 && y <= b.ty + b.h + 1)) continue;
    if (v.isWet(x + 1, y) || v.isWet(x - 1, y) || v.isWet(x, y + 1)) continue;
    let way = false;
    for (let dy = -1; dy <= 1 && !way; dy++) for (let dx = -1; dx <= 1; dx++) if (WAYS.has(m.get(x + dx, y + dy))) { way = true; break; }
    if (way) continue;
    planted.push([x, y]);
    v.tree(m.rng.pick(kinds), x, y, m.rng.int(-3, 3));
  }
}

// ======================================================================== north: shrine steps, upper terrace, teahouse
export function dressNorth(v: Village, x: Crossings): void {
  const { m } = v;
  // the shrine gate at the top of the Hundred Steps, stone lanterns at its feet (N exit)
  v.deco('obj.struct.shrine_gate', 56, 2);
  v.lantern('lantern.stone_tall', 53, 2);
  v.lantern('lantern.stone_tall', 59, 2);
  // the nine posts of the Hundred Steps (Lune's round: shrine gate → nine posts → the Ring)
  for (const [px, py] of [[54, 5], [58, 8], [54, 14], [58, 16], [54, 19], [58, 21], [54, 26], [58, 31], [54, 31]] as const) v.lantern('lantern.post', px, py);
  v.lantern('lantern.stone_small', 54, 10);
  v.lantern('lantern.stone_small', 58, 10);
  // the mistblossom avenue (Mistblossom Viewing): both sides of the steps, shrine woods to the square wall
  for (const y of [4, 8, 15, 19]) { v.tree('mistblossom', 51, y); v.tree('mistblossom', 61, y); }
  v.tree('mistblossom', 48, 15); v.tree('mistblossom', 64, 15);

  // Archive: stone lanterns at its steps, birches behind, reading bench
  v.lantern('lantern.stone_small', 26, 21);
  v.lantern('lantern.stone_small', 34, 21);
  v.tree('birch', 25, 15); v.tree('birch', 35, 14);
  v.bench('stone', 35, 16);
  // Thane house: garden with flower boxes and a laundry line
  for (const [fx, fy] of [[39, 22], [46, 22]] as const) v.soft('yard.flower_box', fx, fy, FIXED);
  for (let i = 0; i < 3; i++) v.soft('struct.bunting', 47 + i, 19, FIXED);
  v.soft('yard.wood_pile', 46, 18, FIXED);
  v.tree('maple', 49, 17);
  m.rect('hedge', 46, 20, 4, 2);                               // the Thanes' clipped hedge
  // the Quince orchard behind the Pantry: three ancient trees (the oldest propped on a stone crutch)
  v.tree('hill_pear', 37, 27); v.tree('hill_pear', 41, 26); v.tree('hill_pear', 44, 28);
  v.deco('decor.pebbles.b', 41, 27);
  v.soft('yard.bee_skep_decor', 39, 25, FIXED);

  // the teahouse terrace: tall stone lanterns at the door, a view bench, drying racks, garden of tea bushes
  v.lantern('lantern.stone_tall', 64, 26);
  v.lantern('lantern.stone_tall', 68, 26);
  v.bench('wood', 72, 28);
  v.deco('obj.machine.withering_rack', 60, 27);
  v.deco('obj.machine.drying_rack', 61, 26);
  garden(v, { x: 70, y: 16, w: 5, h: 9 }, [], 'bamboo', [74, 22], false);
  for (let gy = 17; gy <= 23; gy += 2) for (let gx = 71; gx <= 73; gx++) v.crop(gy === 19 ? 'tea_shade_jade' : 'tea_silvertip', gx, gy);
  v.lantern('lantern.paper_green', 75, 20);
  // Lune's lamp loft: painted paper lanterns hung out to dry on poles beside her door
  v.lantern('lantern.hanging_pole', 64, 33);
  v.lantern('lantern.paper_red', 65, 35);
  v.lantern('lantern.paper_blue', 66, 33);
  v.lantern('lantern.paper_pink', 59, 33);
  // Oldbridge: Hollen stone posts with lanterns at all four corners
  bridgePosts(v, x.upper, 'struct.bridge_post', false);
  v.sign(x.upper.x - 2, x.upper.y + x.upper.h, 'OLDBRIDGE. A Hollen keystone, worn smooth: «Cross dry. Thank the stone.»', 'struct.marker_nine');
  // the courier loft: crates and a mail barrel by the door, reeds on the east bank below it
  v.soft('yard.crate_stack', 90, 21, FIXED); v.soft('yard.barrel', 85, 21, FIXED);
  v.soft('yard.bench', 89, 24, FIXED);
  for (const [rx, ry] of [[82, 27], [83, 29], [82, 30], [84, 28], [83, 26]] as const) v.deco(rx % 2 ? 'decor.cattails' : 'decor.reeds', rx, ry);
  v.tree('maple', 93, 22); v.tree('birch', 96, 26); v.tree('maple', 99, 18);
  // the east bank below the courier loft: a river-view bench under birches, a stone lantern at the stair head
  v.bench('wood', 80, 36);
  v.tree('birch', 79, 34); v.tree('birch', 84, 35); v.tree('mistblossom', 87, 37);
  v.lantern('lantern.stone_small', 90, 33);
  for (const [fx, fy] of [[82, 38], [85, 37], [78, 38]] as const) v.deco('decor.shrub.flowering', fx, fy);

  // the old Wick terraces west of the Archive: overgrown tea rows (Posy's family's, lore.md §6.2), contour rows
  // that bow a little with the slope, gaps where bushes died, tall grass creeping in
  for (const [y0, x0, x1] of [[12, 2, 24], [14, 1, 22], [16, 3, 20], [23, 2, 16], [25, 1, 17], [27, 2, 16], [29, 3, 17], [31, 2, 15]] as const) {
    for (let tx = x0; tx <= x1; tx++) {
      const ty = y0;
      if (m.get(tx, ty) !== 'grass' && m.get(tx, ty) !== 'grass_lush') continue;
      if (!m.rng.chance(0.84)) continue;
      if (m.rng.chance(0.8)) v.crop('tea_kettlewick', tx, ty, 0.45); else v.deco('decor.tall_grass', tx, ty);
    }
  }
  v.sign(17, 22, 'The Wick terraces. Pick only flags.');
  v.soft('struct.waystone', 4, 21, { ...FIXED, dots: 7, text: 'Seven dots: the Kettle Step. Up for the pasture, down for the square.' });
  v.deco('obj.machine.withering_rack', 19, 13);
  v.deco('obj.machine.withering_rack', 20, 25);
  v.tree('mistblossom', 22, 27);
  v.tree('goldfan', 24, 12);
  v.tree('plum', 9, 21, -4);
  v.bench('stone', 12, 21);                                     // view bench over the old rows
}

// ======================================================================== west bank: Quince lane, school, mill, ducks
export function dressWest(v: Village, _x: Crossings): void {
  const { m } = v;
  // Quince house: vegetable patch behind a wood fence, firewood, the lane well
  garden(v, { x: 11, y: 36, w: 7, h: 6 }, ['cabbage', 'scallion', 'radish', 'leek'], 'wood', [17, 39]);
  v.soft('yard.wood_pile', 31, 38, FIXED);
  v.soft('yard.barrel', 24, 40, FIXED);
  v.deco('obj.struct.well', 33, 39, { dx: 8 });                  // struct.well is tagged 'water' (see README GAPS)
  for (let i = 0; i < 3; i++) v.soft('struct.bunting', 26 + i, 35, FIXED);
  v.tree('persimmon', 22, 38);
  // the plum orchard on the west green (blossom in spring), hay for Bram's cart, a bamboo grove by the river
  for (const [px, py] of [[3, 37], [7, 38], [4, 42], [8, 43], [3, 46], [7, 47]] as const) v.tree('plum', px, py, (px * 3) % 5 - 2);
  v.soft('yard.hay_bale', 10, 44, FIXED);
  v.soft('yard.hay_bale', 11, 45, FIXED);
  for (const [bx, by] of [[1, 51], [3, 53], [2, 55], [5, 52]] as const) v.tree('bamboo', bx, by);
  // the washing green between the lane and the school: drying lines and a bench in the sun
  for (let i = 0; i < 4; i++) v.soft('struct.bunting', 26 + i, 48, FIXED);
  for (let i = 0; i < 3; i++) v.soft('struct.bunting', 27 + i, 51, FIXED);
  v.bench('wood', 25, 54);
  v.deco('obj.machine.drying_rack', 29, 46);
  v.tree('chestnut', 15, 49);
  v.tree('mistblossom', 18, 45);

  // school yard: bamboo fence, the big climbing tree with its root bench, a play nook
  m.rect('dirt', 32, 50, 11, 4);
  blob(m, 'gravel', 40, 52, 1.6, 1.1, ['dirt']);
  v.fence('bamboo', [[31, 49], [31, 54], [43, 54]], [[31, 51]]);
  v.tree('maple', 35, 52);
  v.deco('obj.yard.picnic_mat', 40, 52, { layer: 'detail' });
  v.deco('decor.pebbles.a', 38, 53, { layer: 'detail' });
  v.soft('yard.bird_bath', 42, 50, FIXED);

  // the ruined rice mill by Mill Bridge (lore.md §7.3), and the ducks' corner below it
  v.soft('struct.ruin_wall', 16, 57, FIXED);
  v.soft('struct.ruin_column_broken', 19, 56, FIXED);
  v.soft('struct.ruin_column', 15, 59, FIXED);
  v.deco('obj.node.log', 18, 59);
  m.ellipse('water_pond', 8, 59, 2.6, 1.6);
  for (const [dx, dy] of [[5, 58], [11, 60], [6, 61], [10, 57]] as const) v.deco('decor.reeds', dx, dy);
  v.deco('decor.lily_pads.flower', 8, 59, { layer: 'detail' });
  v.deco('decor.lily_pads', 9, 60, { layer: 'detail' });
  v.soft('yard.kennel', 12, 58, FIXED);                     // the duck house
  v.soft('yard.feed_trough', 9, 56, FIXED);
  v.sign(13, 56, 'Ducks have right of way. — A. Reed');
  // washing stones in the shallows below the square
  v.deco('decor.stepping_stones', 61, 53, { layer: 'detail' });
}

// ======================================================================== south bank: Kettle Row, yards, the lower lanes
export function dressSouth(v: Village, x: Crossings): void {
  const { m } = v;
  bridgePosts(v, x.middle, 'struct.bridge_post_wood', true);
  bridgePosts(v, x.lower, 'struct.bridge_post_wood', true);

  // forge yard: wood fence, Tobin's casting pit, quench tub, coal; gate onto the street side
  v.fence('wood', [[41, 59], [41, 64], [46, 64]], [[46, 64]]);
  v.deco('obj.yard.campfire', 42, 61);
  v.soft('yard.stone_basin', 44, 60, FIXED);
  v.soft('yard.crate_stack', 42, 63, FIXED);
  v.soft('yard.wood_pile', 45, 63, FIXED);

  // Orlo's Catch: outdoor stall on the river steps, a plank jetty into the Kettle, nets and crates
  v.obj('struct.stall_pottery', 65, 56, FIXED);
  // the jetty: planks from the stall's bank out over the Kettle, ending in open water (never a fourth crossing)
  const jetty: number[] = [];
  for (let y = 55; y > 45 && jetty.filter((t) => v.isWet(68, t)).length < 3; y--) {
    if (!v.isWet(68, y) && jetty.some((t) => v.isWet(68, t))) break;
    jetty.push(y);
  }
  if (v.isWet(68, (jetty[jetty.length - 1] ?? 55) - 1)) {
    for (const y of jetty) if (v.isWet(68, y) || v.isWet(68, y - 1)) m.set(68, y, 'bridge_wood_ns');
  }
  v.soft('yard.barrel', 64, 59, FIXED);
  v.soft('yard.crate_stack', 68, 58, FIXED);

  // Hask house: firewood and a bench by the door; Maren's house: flower boxes and herbs
  v.soft('yard.wood_pile', 32, 66, FIXED);
  v.bench('wood', 37, 68);
  for (const [fx, fy] of [[70, 64], [76, 64]] as const) v.soft('yard.flower_box', fx, fy, FIXED);
  for (let i = 0; i < 3; i++) v.soft('struct.bunting', 76 + i, 60, FIXED);

  // a clipped hedge along the terrace edge above the south wall (Maren's and the Veys' back gardens)
  m.rect('hedge', 63, 68, 11, 2);
  // Vey herb garden: low dry-stone wall, beds of herbs and flowers
  garden(v, { x: 64, y: 62, w: 6, h: 6 }, ['perilla', 'ginger', 'chrysanthemum', 'jasmine', 'mustard_greens'], 'stone', [67, 62]);

  // Brandt carpentry timber yard: log stacks, wood piles, hand cart, tool rack
  v.fence('wood', [[86, 40], [94, 40], [94, 45]], []);
  for (const [lx, ly] of [[87, 42], [89, 42], [87, 44], [91, 42]] as const) v.deco('obj.node.log', lx, ly);
  v.soft('yard.wood_pile', 92, 41, FIXED); v.soft('yard.wood_pile', 93, 43, FIXED);
  v.soft('yard.cart', 86, 46, FIXED);
  v.soft('yard.tool_rack', 79, 44, FIXED);
  // Brandt house: Stellan's carved stones in a dry-stone garden
  v.soft('struct.marker_nine', 93, 52, { ...FIXED, text: 'A spiral with a notch: the Brandt mark.' });

  // the Wick family's lower tea plot on the lane to the farm road (Posy's cottage itself is on the Switchback)
  for (let ty = 72; ty <= 76; ty += 2) for (let tx = 31; tx <= 36; tx++) v.crop(ty === 74 ? 'tea_cloud_needle' : 'tea_kettlewick', tx, ty);
  v.deco('obj.machine.drying_rack', 24, 74);
  v.bench('wood', 29, 77);
  v.soft('struct.marker_nine', 26, 74, { ...FIXED, text: 'WICK · tea since the Year of Two Floods · Pick only flags' });
  v.tree('mistblossom', 27, 72);

  // lower commons below the south wall: vegetable plots, a persimmon orchard, the Switchback head post
  garden(v, { x: 56, y: 74, w: 9, h: 6 }, ['cabbage', 'daikon', 'leek', 'kale', 'radish'], 'rope', [60, 79]);
  garden(v, { x: 67, y: 74, w: 7, h: 6 }, ['mustard_greens', 'scallion', 'buckwheat', 'cabbage'], 'rope', [70, 79]);
  v.soft('yard.scarecrow_post', 72, 76, FIXED);
  for (const [px, py] of [[78, 75], [82, 77], [79, 80], [85, 74], [88, 79]] as const) v.tree('persimmon', px, py);
  v.lantern('lantern.stone_tall', 39, 81);
  v.lantern('lantern.post', 44, 81);
}

// ======================================================================== woods, shrubs, flowers; lanterns along streets
/** Signposts at the junctions (texts in the village's voice; arrows are words, the font has no arrow glyphs). */
function signposts(v: Village): void {
  v.sign(53, 26, 'UP: the Hundred Steps, the Lantern Shrine, Steamrest Inn. WEST: the Archive, High Pasture. EAST: the Kettle & Crane. DOWN: the square.');
  v.sign(43, 44, 'WEST: Quince Lane, the school, Mill Bridge. EAST: the square.');
  v.sign(53, 60, "SOUTH: the Switchback to the Ninth Step. EAST: Orlo's Catch, Brandt Carpentry, Mirror Tarn. NORTH: Lantern Bridge.");
  v.sign(95, 49, 'NORTH: Oldbridge and the courier loft. EAST: Mirror Tarn. WEST: Kettle Row.');
  v.sign(26, 66, 'NORTH: Mill Bridge, the old mill, the ducks. SOUTH-EAST: the Switchback.');
  v.sign(44, 82, 'The Switchback. Ninth Step Farm is at the bottom. Mind the third bend.');
  v.sign(3, 17, 'High Pasture. Goats have right of way. So do the bells.');
  v.sign(100, 36, 'Mirror Tarn and the Orlo ferry.');
  v.sign(22, 31, 'UP: the Wick terraces and the pasture road. DOWN: Quince Lane.');
}

export function dressWoods(v: Village): void {
  const { m } = v;
  signposts(v);
  streetLanterns(v);
  // shrine woods (north band) and the high north-east
  grove(v, { x: 0, y: 0, w: 50, h: 9 }, ['cedar', 'cedar', 'pine', 'maple'], 30, 3);
  grove(v, { x: 63, y: 0, w: 24, h: 11 }, ['cedar', 'pine', 'goldfan', 'cedar'], 14, 3);
  grove(v, { x: 90, y: 8, w: 14, h: 22 }, ['pine', 'maple', 'birch', 'cedar'], 12, 3);
  // west edge, south-east woods and the lower edge
  grove(v, { x: 0, y: 34, w: 10, h: 20 }, ['maple', 'chestnut', 'birch'], 4, 3);
  grove(v, { x: 94, y: 48, w: 10, h: 36 }, ['maple', 'chestnut', 'pine', 'goldfan'], 16, 3);
  grove(v, { x: 44, y: 73, w: 12, h: 11 }, ['chestnut', 'maple'], 5, 3);
  grove(v, { x: 0, y: 64, w: 20, h: 20 }, ['birch', 'maple', 'birch'], 8, 3);
  grove(v, { x: 76, y: 52, w: 18, h: 17 }, ['maple', 'birch', 'chestnut'], 9, 3);
  grove(v, { x: 76, y: 72, w: 28, h: 12 }, ['maple', 'chestnut', 'pine'], 8, 3);
  grove(v, { x: 26, y: 23, w: 30, h: 6 }, ['maple', 'birch'], 3, 4);
  for (const [bx, by] of [[86, 3], [92, 8], [37, 9]] as const) v.tree('bamboo', bx, by);

  // shrubs and flowers (avoid reserved tiles and laid ways; decor is cosmetic)
  const all = { x: 0, y: 0, w: m.width, h: m.height };
  m.scatterDecor(SHADE, all, { density: 0.018, on: ['grass_lush'] });
  m.scatterDecor(FLOWERS, all, { density: 0.03, on: ['grass', 'grass_lush'], sway: 1 });
  m.scatterDecor(['decor.tuft.a', 'decor.tuft.b', 'decor.tuft.c', 'decor.clover'], all, { density: 0.06, on: ['grass', 'grass_lush'], sway: 1 });
  m.scatterDecor(['decor.pebbles.a', 'decor.pebbles.b', 'decor.pebbles.c'], all, { density: 0.05, on: ['gravel', 'sand', 'path_stone'], layer: 'detail' });
  m.scatterDecor(['decor.reeds', 'decor.cattails'], all, { density: 0.12, on: ['sand', 'gravel'], sway: 1 });
  m.scatterDecor(['decor.moss_patch', 'decor.fallen_leaves', 'decor.twigs'], all, { density: 0.015, on: ['grass_lush', 'dirt'], layer: 'detail' });
}
