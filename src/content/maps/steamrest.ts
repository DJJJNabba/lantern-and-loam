/**
 * `steamrest` — Steamrest Springs on the Warm Step (owner: map-wilds-b). 56×50, region 'springs'.
 *
 * The Steps of Pools: hot pools (`water_spring`, wade-able, steaming) on four rock terraces stepping DOWN from the
 * source cave (NE) to the road (SW), among maples and bamboo. Each terrace wall is a 2-row cliff band with stone
 * steps; bamboo spouts pour from each wall into the pool below. Top: the Kettle Stone with the Hearth Lantern beside
 * the source cave and pool one. Middle: the Egg Pool, the Dye Rocks, Oben's little shrine. Lower: the inn's boarded
 * bathhouse (a fenced pocket entered through its door only after the Hearth boon: zone `bathhouse`
 * {flag:'steamrest.bathhouse', pocket}) and its terrace; at the bottom pool nine and the public footbath.
 * Zone `springs` {flag:'rite.hearth'} marks every pool: systems keep them cold and still until the lantern burns.
 *   exit: W (x0, y40-42) → shrine_ruins
 * README: src/content/maps/README_wilds_b.md
 */
import type { MapDef } from '@/core/schema/world';
import { festivalSpots } from './_lib/festival_spots';
import { Mask, noiseField, trailMask, blobPoly, type Pt } from './_lib/wilds_b/grid';
import { forest, thicket, tree, understory } from './_lib/wilds_b/flora';
import { exit } from './_lib/wilds_b/poi';
import { Kit, R, band, fenceLine, flagGate, greatLanternAt, sign, sprinkle } from './_lib/wilds_b/kit';

const ID = 'steamrest';
const W = 56, H = 50;
const BATH_LOCKED = 'The bathhouse door is boarded across. A card nailed to it, in Berto\'s hand: "CLOSED UNTIL WARM". '
  + '(The springs went cold in 1176. The Hearth Lantern on the Kettle Stone is dark.)';

export default {
  id: ID,
  name: 'Steamrest Springs',
  kind: 'outdoor',
  region: 'springs',
  width: W,
  height: H,
  ambience: ['stream', 'birds'],
  build(m) {
    const k = new Kit(m, ID);
    const { L, open } = k;
    m.spot('default', 30, 33, 'up');
    const n = noiseField(L, 6);
    const pools = new Mask(W, H);

    // ------------------------------------------------------------------ the slope: frame, terraces, steps
    m.fill('grass');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (n(x, y) > 0.55) m.set(x, y, 'grass_lush');
    band(m, 'cliff', 0, W - 1, 0, 4);
    m.rect('cliff', W - 4, 0, 4, H);
    band(m, 'cliff', 3, W - 5, 13, 2);
    band(m, 'cliff', 3, W - 5, 24, 2);
    band(m, 'cliff', 3, W - 5, 35, 2);
    for (const [x, y] of [[20, 13], [36, 13], [30, 24], [48, 24], [12, 35], [40, 35]] as Pt[]) m.rect('stairs_stone', x, y, 2, 2);
    // the source cave under the Kettle Stone
    m.rect('cliff', 46, 4, 5, 2);

    /** A hot pool with a rim of stones; returns its mask. */
    const pool = (cx: number, cy: number, rx: number, ry: number, rim = 'gravel'): Mask => {
      const p = new Mask(W, H).poly(blobPoly(L, cx, cy, rx, ry, { rough: 0.12 }));
      p.grow(1).forEach((x, y) => { if (!p.has(x, y) && m.get(x, y) !== 'cliff' && m.get(x, y) !== 'stairs_stone') m.set(x, y, rim); });
      p.forEach((x, y) => { if (m.get(x, y) !== 'cliff' && m.get(x, y) !== 'stairs_stone') { m.set(x, y, 'water_spring'); pools.set(x, y); } });
      open.union(p.grow(1));
      return p;
    };
    // terrace 1 (y4-12): pool one under the source, pool two
    pool(38, 8, 4.2, 2.6, 'path_stone');
    m.path('water_spring', [[44, 4], [43, 6], [41, 7]], 1);
    pool(26, 8, 3.6, 2.2);
    // terrace 2 (y15-23): pools three to five, the egg pool
    pool(43, 19, 3.6, 2.3);
    pool(32, 18, 3, 2);
    pool(20, 19, 3.6, 2.3, 'path_stone');
    const egg = pool(9, 18, 1.6, 1.3);
    // terrace 3 (y26-34): pools six and seven
    pool(44, 30, 3.4, 2.2);
    pool(34, 30, 2.8, 1.8, 'path_stone');
    // terrace 4 (y37-44): pools eight and nine (the lowest, merely warm)
    pool(42, 41, 4, 2.2, 'path_stone');
    const nine = pool(29, 41, 3.2, 1.8);
    // bamboo spouts on the pool tiles at the foot of each wall
    for (const [x, y] of [[38, 15], [26, 15], [20, 15], [44, 26], [34, 26], [42, 37], [30, 37]] as Pt[]) {
      for (let yy = y; yy < y + 3; yy++) if (pools.has(x, yy)) { k.maybe('struct.bamboo_spout', x, yy, { fixed: true }); break; }
    }

    // ------------------------------------------------------------------ the Kettle Stone and the Hearth Lantern
    m.rect('gravel', 46, 6, 5, 4);
    greatLanternAt(k, 'hearth', [47, 6], [47, 8], [47, 9], '«A spare bowl. A warm door.»', [2, 1]);
    k.spot('kettle_stone', 49, 9, 'up', 0);
    k.spot('boon.hearth', 38, 11, 'up', 0);
    sign(m, 'struct.marker_nine', 42, 4, 'The mouth of the source cave. Warm air breathes out of it — or used to. Mineral crust on the lip, white as salt.');

    // ------------------------------------------------------------------ terrace 2: the egg pool, dye rocks, Oben's shrine
    sign(m, 'struct.signpost', 11, 16, 'EGGS: 1 Chime. Honour System. (Oben is Watching.) — Net bags hang on hooks into the water.');
    k.spot('egg_pool', 11, 18, 'left', 0);
    for (const [x, y] of [[7, 16], [8, 21]] as Pt[]) k.maybe('fence.rope', x, y);   // the egg-net posts
    void egg;
    k.put('struct.spring_rocks', 36, 21, { text: 'The Dye Rocks: stained red, blue and yellow by centuries of dyeing.' }, 2, 1);
    k.spot('dye_rocks', 37, 22, 'up', 0);
    m.rect('gravel', 47, 16, 5, 4);
    sign(m, 'struct.marker_nine', 49, 16, 'A small shrine to Oben: a stone bear curled asleep, a chipped bowl set before it — always one spare.', 'legend_oben_spare_bowl');
    k.maybe('yard.bee_skep_decor', 48, 16); k.maybe('yard.bee_skep_decor', 50, 16);
    k.lamp('lantern.stone_small', 51, 18);
    k.spot('oben_shrine', 49, 17, 'up', 0);

    // ------------------------------------------------------------------ terrace 3: the boarded bathhouse and its terrace
    m.rect('path_plank', 7, 27, 15, 7);
    fenceLine(m, 'fence.bamboo', 6, 26, 22, 26);
    fenceLine(m, 'fence.bamboo', 6, 34, 22, 34);
    fenceLine(m, 'fence.bamboo', 6, 27, 6, 33);
    fenceLine(m, 'fence.bamboo', 22, 27, 22, 33);
    const bath = new Mask(W, H).poly(blobPoly(L, 13, 30, 3.4, 2, { rough: 0.06 }));
    bath.forEach((x, y) => { m.set(x, y, 'water_spring'); pools.set(x, y); });
    k.put('furn.folding_screen', 18, 27, { fixed: true }, 2, 1);
    k.maybe('furn.bath_bucket', 8, 27, { fixed: true }); k.maybe('furn.bath_bucket', 20, 32, { fixed: true });
    k.maybe('lantern.stone_small', 8, 33, { fixed: true });
    flagGate(k, {
      outside: R(23, 30, 1, 1), inside: R(21, 30, 1, 1),
      inSpot: ['bathhouse.inside', 19, 30, 'left'], outSpot: ['bathhouse_door', 24, 30, 'left'],
      flag: 'steamrest.bathhouse', lockedText: BATH_LOCKED,
    });
    m.zone('bathhouse', R(7, 27, 15, 7), { flag: 'steamrest.bathhouse', pocket: true, name: 'The Bathhouse' });
    // the terrace in front: a plank deck with benches, the inn's bath door
    m.rect('path_plank', 23, 27, 6, 7);
    k.spot('bathhouse.terrace', 26, 28, 'down');
    k.put('struct.bench_wood', 26, 32, undefined, 2, 1);
    sign(m, 'struct.signpost', 28, 27, "THE STEAMREST INN · B. Finch · Meals · Beds · Baths (Ask Again Later) — the inn's bath wing; the inn itself is down the springs road in Kettlewick.");
    k.spot('inn_sign', 28, 28, 'up', 0);
    k.spot('inn.door', 24, 32, 'left', 0);
    k.lamp('lantern.hanging_pole', 23, 33);

    // ------------------------------------------------------------------ terrace 4: pool nine, the footbath, the road in
    sign(m, 'struct.marker_nine', 26, 39, 'Pool nine, the lowest, merely warm. Cut on its rim: «Even the coolest of us was warm once.»');
    k.spot('pool_nine', 27, 40, 'right', 0);
    void nine;
    m.rect('path_stone', 13, 39, 9, 3);
    m.rect('water_spring', 14, 40, 7, 1);
    for (let x = 14; x <= 20; x++) pools.set(x, 40);
    k.put('struct.bench_wood', 14, 38, undefined, 2, 1);
    k.put('struct.bench_wood', 18, 38, undefined, 2, 1);
    k.spot('footbath', 15, 41, 'up', 0);
    k.spot('footbath.2', 17, 41, 'up', 0);
    k.spot('springs.edge', 37, 42, 'right', 0);
    exit(m, ID, 'shrine_ruins', 'W', 40, 3);
    const road = trailMask(L, [[0, 41], [6, 42], [12, 42], [22, 42], [34, 43], [38, 42]], 2, 0.3);
    const climbs: Pt[][] = [[[12, 37], [12, 33], [16, 25], [24, 25], [30, 26]], [[30, 23], [26, 21], [20, 16], [20, 15]], [[21, 12], [28, 11], [34, 11]],
      [[40, 37], [40, 34], [44, 33]], [[48, 26], [48, 22], [46, 15], [37, 15]], [[31, 26], [31, 33], [33, 35], [40, 35]], [[13, 23], [10, 23], [9, 21]]];
    for (const t of [road, ...climbs.map((c) => trailMask(L, c, 1, 0.3))]) {
      t.forEach((x, y) => { const g = m.get(x, y); if (g === 'grass' || g === 'grass_lush') m.set(x, y, 'path_stone'); });
      open.union(t.grow(1));
    }
    k.keep(0, 38, 8, 6);

    // ------------------------------------------------------------------ stone lanterns among the pools (the springs are lit at night)
    for (const [x, y] of [[33, 6], [22, 11], [39, 22], [16, 17], [30, 28], [47, 33], [36, 44], [24, 44], [10, 41]] as Pt[]) {
      if (m.isFree(x, y) && m.get(x, y) !== 'water_spring') k.maybe(y % 2 ? 'lantern.stone_small' : 'lantern.stone_tall', x, y, { fixed: true });
    }

    // ------------------------------------------------------------------ maples, bamboo, borders
    const rim = new Mask(W, H);
    rim.rect(0, 4, 3, 36).rect(0, 47, W - 4, 3).rect(3, 4, 2, 9).rect(0, 44, 3, 3);
    rim.subtract(open);
    thicket(m, rim, (x, y) => (n(x * 2, y * 2) > 0.5 ? 'bamboo' : 'maple'), { placed: k.trees, extra: 0.3 });
    forest(m, R(3, 4, W - 7, 40), {
      open: open.clone().union(pools.grow(1)), pick: (x, y) => (n(x * 3, y * 3) > 0.52 ? 'maple' : 'bamboo'),
      density: (x) => (x < 8 || x > 50 ? 0.25 : 0.07), placed: k.trees, spacing: 1,
    });
    understory(m, R(3, 4, W - 7, 40), { density: 0.7, flowers: false });
    m.scatterDecor(['decor.pebbles.a', 'decor.pebbles.b', 'decor.pebbles.c'], R(0, 0, W, H), { density: 0.12, on: ['gravel'], layer: 'detail' });
    m.scatterDecor('decor.fallen_leaves', R(0, 0, W, H), { density: 0.03, on: ['path_stone', 'grass'], layer: 'detail' });
    m.scatterDecor('decor.bamboo_shoots', R(0, 0, W, H), { density: 0.02, on: ['grass_lush'] });
    sprinkle(m, R(3, 4, W - 7, 40), open, 8, ['grass', 'grass_lush', 'gravel'], [['node.rock_mossy', 2], ['node.rock_small', 2], ['node.twig', 2], ['node.bamboo_stand', 1]]);

    // ------------------------------------------------------------------ zones
    m.zone('springs', pools.bbox(1), { flag: 'rite.hearth', hot: true, restores: 'energy' });
    m.zone('mist.steam', R(3, 4, W - 7, 41), { mist: 0.35 });
    m.zone('ambience.springs', R(3, 4, W - 7, 41), { ambience: { stream: 0.6 } });
    m.zone('forage', R(3, 4, W - 7, 40));
    m.zone('regrow', R(3, 4, W - 7, 40));
    festivalSpots(m, 'steamrest');
  },
} satisfies MapDef;
