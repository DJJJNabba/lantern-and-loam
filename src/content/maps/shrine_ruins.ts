/**
 * `shrine_ruins` — the Lantern Shrine (owner: map-wilds-b). 72×64, region 'ruins'.
 *
 * The top of the Hundred Steps. A long stone stair climbs from the village (S) through two terrace walls and two
 * shrine gates, between stone lanterns and mistblossoms, to Sister Yew's courtyard: the Shrine Hall, the bell frame,
 * the ribbon tree, the kindling brazier, the ledger lectern, the chess table under a pine, the shrine plum.
 * Behind and west of it, the roofless Hall of Keeping of the terrace-builders (Keepers' Wall, Kindling panel, fallen
 * great lantern, dig spots); north of the courtyard the overgrown processional way runs to the Cloudgate path.
 *   exits: S (x34-36) → kettlewick · E (y30-32) → steamrest · N (x40-42) → cloudgate (`requires: 'cloudgate.open'`)
 * There is no great lantern here (lore.md: the Leaf lantern stands on the Switchback).
 * README: src/content/maps/README_wilds_b.md
 */
import type { MapDef } from '@/core/schema/world';
import { Mask, noiseField, trailMask, type Pt } from './_lib/wilds_b/grid';
import { forest, thicket, tree, understory } from './_lib/wilds_b/flora';
import { building, exit } from './_lib/wilds_b/poi';
import { Kit, R, band, sign, sprinkle } from './_lib/wilds_b/kit';

const ID = 'shrine_ruins';
const W = 72, H = 64;
const CLOUD_LOCKED = 'Above the last broken column the path climbs into cold cloud, thick as wet wool and silent. People have '
  + 'been lost on the summit path since 1199. (While fewer than eight great lanterns burn, the grey will not give way.)';

export default {
  id: ID,
  name: 'Lantern Shrine',
  kind: 'outdoor',
  region: 'ruins',
  width: W,
  height: H,
  ambience: ['birds', 'wind'],
  build(m) {
    const k = new Kit(m, ID);
    const { L, open } = k;
    m.spot('default', 35, 40, 'up');
    const n = noiseField(L, 7);

    // ------------------------------------------------------------------ ground and frame
    m.fill('grass');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (n(x, y) > 0.55) m.set(x, y, 'grass_lush');
    band(m, 'cliff', 0, W - 1, 0, 4);

    // ------------------------------------------------------------------ the Hundred Steps (top flights)
    band(m, 'terrace_wall', 4, 67, 56, 2);
    band(m, 'terrace_wall', 4, 67, 48, 2);
    m.rect('stairs_stone', 34, 46, 3, 18);
    for (const y of [52, 53, 59, 60]) m.rect('path_stone', 33, y, 5, 1);   // landings
    exit(m, ID, 'kettlewick', 'S', 34, 3);
    k.keep(31, 44, 9, 20);
    for (let y = 47; y <= 62; y += 3) { if (m.get(32, y) !== 'terrace_wall') k.lamp('lantern.stone_small', 32, y); if (m.get(38, y) !== 'terrace_wall') k.lamp('lantern.stone_small', 38, y); }
    for (const y of [51, 55, 58, 62]) for (const x of [29, 41]) if (tree(m, 'mistblossom', x, y)) k.trees.set(x, y);
    m.decor('obj.struct.shrine_gate', 35, 54);
    k.spot('shrine.steps', 35, 46, 'down', 0);
    k.spot('shrine.steps.2', 36, 46, 'down', 0);
    k.spot('shrine.steps.3', 34, 60, 'up', 0);

    // ------------------------------------------------------------------ the courtyard and the Shrine Hall
    m.rect('path_stone', 22, 25, 29, 20);
    m.patches('grass_lush', R(22, 25, 29, 20), { scale: 2.5, threshold: 0.7 });
    m.rect('path_stone', 33, 31, 5, 14);
    k.keep(21, 24, 31, 22);
    const door = building(m, 'build.shrine_hall', 32, 26, [3, 4], 'shrine_hall');   // door (35,30) → front (35,31)
    k.keep(31, 25, 9, 7);
    // the courtyard gate with its two lanterns, the shrine sign beside it
    m.decor('obj.struct.shrine_gate', 35, 44);
    k.lamp('lantern.stone_tall', 32, 44); k.lamp('lantern.stone_tall', 38, 44);
    sign(m, 'struct.signpost', 39, 45, 'LANTERN SHRINE · Sister Yew · Come In · Shoes Off on the Porch · Chess After Noon');
    k.spot('shrine_gate', 37, 45, 'up', 0);
    k.spot('courtyard.gate', 35, 43, 'up', 0);
    k.spot('courtyard', 33, 37, 'down');
    // bell, ribbon tree, brazier, lectern
    k.put('struct.bell_frame', 44, 33, undefined, 2, 1);
    k.spot('shrine.bell', 44, 34, 'up');
    k.put('struct.ribbon_tree', 25, 33, undefined, 2, 1);
    k.put('yard.stone_basin', 35, 38, { text: 'The Kindling Brazier: a stone bowl, black inside, lit once a year on the Long Night.' });
    k.spot('kindling_brazier', 36, 39, 'left');
    k.put('furn.reading_desk', 40, 32, { lore: 'lantern_ledger_last_pages', text: 'The Lantern Ledger, chained to its lectern under a little roof.' }, 2, 1);
    k.spot('ledger', 40, 33, 'up');
    sign(m, 'struct.signpost', 30, 43, 'The almanac board: a new page every season, in Sister Yew\'s hand.', 'almanac_mist_sayings');
    k.spot('almanac_board', 30, 44, 'up', 0);
    // the stone chess table under a pine
    k.put('furn.low_table', 25, 40, { fixed: true, text: 'A stone chess table. A game is half-played; nobody touches it.' }, 2, 1);
    k.spot('stone_table', 24, 40, 'right', 0);
    k.spot('stone_table.2', 27, 40, 'left', 0);
    if (tree(m, 'pine', 24, 38)) k.trees.set(24, 38);
    // the shrine plum, first in the village to blossom
    if (tree(m, 'plum', 28, 28)) k.trees.set(28, 28);
    k.spot('shrine_plum', 28, 29, 'up', 0);
    for (const [x, y] of [[23, 26], [48, 26], [23, 31], [49, 39]] as Pt[]) if (tree(m, 'mistblossom', x, y)) k.trees.set(x, y);
    for (const [x, y] of [[30, 32], [41, 36], [29, 36], [42, 41]] as Pt[]) k.lamp('lantern.stone_small', x, y);
    k.maybe('furn.bench', 46, 37, { fixed: true });

    // ------------------------------------------------------------------ the east path to Steamrest
    const east = trailMask(L, [[50, 33], [56, 32], [63, 31], [71, 31]], 2, 0.6);
    east.forEach((x, y) => m.set(x, y, 'path_stone'));
    open.union(east.grow(1));
    exit(m, ID, 'steamrest', 'E', 30, 3);
    k.keep(64, 28, 8, 7);

    // ------------------------------------------------------------------ the processional way and the Cloudgate path
    const way = trailMask(L, [[41, 25], [41, 16], [40, 8], [41, 0]], 3, 0.4);
    way.forEach((x, y) => m.set(x, y, n(x * 3, y * 3) > 0.55 ? 'grass_lush' : 'path_stone'));
    m.rect('stairs_stone', 40, 0, 3, 4);
    open.union(way.grow(1));
    for (let y = 6; y <= 22; y += 4) {
      k.maybe(y % 8 ? 'struct.ruin_column_broken' : 'struct.ruin_column', 37, y);
      k.maybe(y % 8 ? 'struct.ruin_column' : 'struct.ruin_column_broken', 45, y);
    }
    sign(m, 'struct.waystone', 38, 13, 'A waystone on the old processional way, nine dots cut deep: «Up to the First Step. Carry your light.»', undefined, { dots: 9 });
    k.spot('processional_way', 41, 12, 'up');
    m.warp({ area: R(40, 0, 3, 1), to: { map: 'cloudgate', spot: `from.${ID}` }, kind: 'walk', requires: 'cloudgate.open', lockedText: CLOUD_LOCKED });
    m.spot('from.cloudgate', 41, 2, 'down');
    m.zone('mist.summit_path', R(36, 0, 12, 10), { mist: 0.7 });

    // ------------------------------------------------------------------ the Ruined Hall of Keeping (NW)
    const hall = R(6, 7, 23, 16);
    m.rect('floor_stone', hall.x, hall.y, hall.w, hall.h);
    m.patches('grass_lush', hall, { scale: 2.5, threshold: 0.62 });
    m.patches('grass', hall, { scale: 2, threshold: 0.78 });
    band(m, 'wall_stone', 6, 28, 5, 2);                    // the back wall (the Keepers' Wall), still standing
    m.rect('wall_stone', 6, 7, 1, 10); m.rect('wall_stone', 28, 7, 1, 6);
    band(m, 'wall_stone', 6, 13, 21, 2); band(m, 'wall_stone', 21, 28, 21, 2);   // the south wall, its great door gone
    m.rect('wall_stone', 28, 17, 1, 4);                    // east wall: a breach at y13-16 to the processional way
    for (const [x, y] of [[9, 7], [22, 9], [26, 18], [7, 18]] as Pt[]) m.set(x, y, 'grass_lush');
    k.keep(5, 4, 25, 20);
    // the Keepers' Wall: carved panels along the foot of the back wall
    sign(m, 'struct.ruin_wall', 11, 7, 'The Keepers\' Wall: name after name cut into the stone, the newest at the bottom. «These kept the light. Say them.»', 'inscription_keepers_wall');
    sign(m, 'struct.ruin_wall', 15, 7, 'More names. Each has a small nine-dot beside it, one dot filled: the lantern that keeper kept.');
    sign(m, 'struct.ruin_wall', 19, 7, 'The last name on the wall is cut shallower than the rest: "Ottilie Lark — the Ninth — 1199".');
    k.spot('keepers_wall', 16, 8, 'up', 0);
    k.spot('inscription.wall', 12, 8, 'up', 0);
    k.spot('inscription.wall.2', 20, 8, 'up', 0);
    sign(m, 'struct.ruin_wall', 7, 12, 'A carved panel: the First Kindling, nine figures in a ring round a flame.', 'inscription_kindling_panel');
    k.spot('panel_kindling', 8, 13, 'up', 0);
    for (const y of [10, 14, 18]) { k.maybe(y === 14 ? 'struct.ruin_column_broken' : 'struct.ruin_column', 10, y); k.maybe(y === 10 ? 'struct.ruin_column_broken' : 'struct.ruin_column', 24, y); }
    k.put('struct.ruin_lantern', 20, 16, { text: 'A great lantern, toppled long ago, its mistglass heart gone.' }, 2, 1);
    sign(m, 'struct.marker_nine', 14, 18, 'An inscription stone. The nine-dot at its head is carved hollow, every dot empty.');
    sign(m, 'struct.marker_nine', 26, 11, 'An inscription stone, half-read under moss: «...and the mountain kept us, and we kept...»');
    k.spot('ruins.hall', 17, 13, 'down');
    for (const [x, y, item] of [[13, 15, 'relic_mason_mark_stone'], [22, 12, 'relic_offering_cup'], [9, 19, 'relic_wick_trimmer']] as [number, number, string][]) {
      k.maybe('forage.dig_spot', x, y, { item, relic: true });
    }
    const hallPath = trailMask(L, [[17, 22], [18, 25], [22, 30]], 1, 0.3);
    hallPath.forEach((x, y) => { if (m.get(x, y) === 'grass' || m.get(x, y) === 'grass_lush') m.set(x, y, 'path_stone'); });
    const hallEast = trailMask(L, [[28, 14], [34, 14], [40, 14]], 1, 0.3);
    hallEast.forEach((x, y) => { if (!m.get(x, y).startsWith('wall')) m.set(x, y, 'path_stone'); });
    open.union(hallPath.grow(1)).union(hallEast.grow(1));

    // ------------------------------------------------------------------ the woods
    const rim = new Mask(W, H);
    rim.rect(0, 4, 4, 60).rect(68, 4, 4, 26).rect(68, 33, 4, 31).rect(4, 58, 64, 6);
    rim.subtract(open);
    thicket(m, rim, (x, y) => (n(x * 2, y * 2) > 0.55 ? 'cedar' : 'pine'), { placed: k.trees, extra: 0.25 });
    const pick = (x: number, y: number): string => { const v = n(x * 3, y * 3); return v > 0.66 ? 'mistblossom' : v > 0.5 ? 'maple' : v > 0.35 ? 'cedar' : 'pine'; };
    forest(m, R(4, 4, 64, 54), { open, pick, density: (x, y) => (y > 44 ? 0.16 : (x > 47 || x < 6) ? 0.22 : y < 24 && x > 29 ? 0.12 : 0.05), placed: k.trees, spacing: 1 });
    understory(m, R(4, 4, 64, 54), { density: 0.8, flowers: true });
    m.scatterDecor('decor.moss_patch', hall, { density: 0.12, on: ['floor_stone'], layer: 'detail' });
    m.scatterDecor(['decor.fern', 'decor.tuft.a'], hall, { density: 0.08, on: ['grass_lush', 'grass'], sway: 0.6 });
    m.scatterDecor('decor.fallen_leaves', R(22, 25, 29, 20), { density: 0.03, on: ['path_stone'], layer: 'detail' });
    sprinkle(m, R(4, 4, 64, 54), open, 14, ['grass', 'grass_lush'], [['node.rock_mossy', 3], ['node.twig', 3], ['node.weeds', 2], ['node.stump', 1]]);

    // ------------------------------------------------------------------ zones
    m.zone('mist.ruins', R(4, 4, 30, 22), { mist: 0.4 });
    m.zone('ambience.chimes', R(20, 24, 33, 22), { ambience: { chimes: 0.5 } });
    m.zone('forage', R(4, 4, 64, 54));
    m.zone('regrow', R(4, 4, 64, 54));
    m.zone('hall_of_keeping', hall, { name: 'The Hall of Keeping' });
  },
} satisfies MapDef;
