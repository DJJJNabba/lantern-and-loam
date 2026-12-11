/**
 * `high_pasture` — High Pasture, the High Shelf (owner: map-wilds-b). 80×60, region 'pasture'.
 *
 * Windswept alpine meadow above the village: rolling grass and wildflower drifts, dry-stone folds, Bram's hut with a
 * goat on the roof, the young Hushwater (the Bellbrook) crossing over stones, and a cliff edge with the long view.
 *
 *   NW  the UPPER MEADOW (x3-34, y3-17): lost in cold cloud since 1166. Ringed by cliff; the only way in is the
 *       broken gate (x18-19, y18) — a walk warp that `requires: 'rite.herd'` (zone `upper_meadow` {flag}).
 *   N   Shepherd's Knuckle (x42-50, y5-12): a fist of rock, worn steps up its south face, the Herd Lantern on top
 *   NE  the wildflower slope above Bram's goat fold; Bram's hut (54,22) + bench + porch
 *   W   Amberside House ruin, the Amber Pool on the Bellbrook, the stargazing rock (the highest open point)
 *   SW  the singing rock, the Wind Pines on the cliff edge: the pasture ends in a drop over the lowland cloud
 *   SE  the cattle meadow (fenced)
 *   exits: E (x79, y28-30) → kettlewick · S (x40-42) → hollow_stair
 * README: src/content/maps/README_wilds_b.md
 */
import type { MapDef } from '@/core/schema/world';
import { Mask, noiseField, trailMask, type Pt } from './_lib/wilds_b/grid';
import { thicket, tree } from './_lib/wilds_b/flora';
import { building, exit } from './_lib/wilds_b/poi';
import { dressShore, isWaterId, stream } from './_lib/wilds_b/water';
import { Kit, R, band, fenceLine, flagGate, flowerDrift, greatLanternAt, sign, sprinkle, windGrass } from './_lib/wilds_b/kit';

const ID = 'high_pasture';
const W = 80, H = 60;
const CLOUD = 'Beyond the broken gate the cloud stands like a wall of wet wool, cold enough to ache. The goats will not '
  + 'go near it. (The upper meadow has been lost in cloud since 1166. The Herd Lantern on the Knuckle is dark.)';
const FLOWERS = ['decor.wildflowers.pink', 'decor.wildflowers.yellow', 'decor.wildflowers.white', 'decor.wildflowers.violet', 'decor.wildflowers.blue', 'decor.dandelions'];

export default {
  id: ID,
  name: 'High Pasture',
  kind: 'outdoor',
  region: 'pasture',
  width: W,
  height: H,
  ambience: ['wind', 'birds'],
  build(m) {
    const k = new Kit(m, ID);
    const { L, open } = k;
    m.spot('default', 52, 29, 'down');
    const roll = noiseField(L, 9), fine = noiseField(L, 3);
    const GRASS = ['grass', 'grass_lush'];

    // ------------------------------------------------------------------ ground and the rock frame
    m.fill('grass_lush');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (roll(x, y) < 0.42) m.set(x, y, 'grass');
    band(m, 'cliff', 0, W - 1, 0, 3);
    m.rect('cliff', 0, 0, 3, 50);
    m.rect('cliff', W - 3, 0, 3, H);
    // the long-view edge (SW): the shelf drops away; below it, lower slopes nobody can reach
    for (let x = 0; x <= 34; x++) band(m, 'cliff', x, x, 50 + (fine(x, 0) > 0.6 ? 1 : 0), 2);
    m.rect('grass', 0, 52, 35, 8);
    // the south rim: rough ground and woods toward the Stair
    m.rect('cliff', 35, 57, W - 35, 3);

    // ------------------------------------------------------------------ the Bellbrook and the Amber Pool
    const brook = stream(L, [[38, 0], [39, 8], [37, 17], [33, 26], [29, 34], [27, 42], [24, 50], [22, 59]], 2, 0.5, 'water');
    brook.grow(1).forEach((x, y) => { if (!brook.has(x, y) && m.get(x, y) !== 'cliff') m.set(x, y, 'gravel'); });
    m.ellipse('water_pond', 22, 37, 3.2, 2.2);
    m.ellipse('mud', 22, 37, 4.4, 3.2); m.ellipse('water_pond', 22, 37, 3.2, 2.2);
    open.union(brook.grow(1));

    // ------------------------------------------------------------------ the upper meadow (flag-gated pocket)
    const meadow = R(3, 3, 32, 15);
    band(m, 'cliff', 0, 36, 18, 2);
    m.rect('cliff', 35, 0, 2, 20);
    m.rect('grass_lush', 3, 3, 32, 15);
    // the broken gate: a gap in the cliff with a tumbled wooden gate wedged in it
    m.rect('gravel', 18, 17, 2, 4);
    k.put('fence.wood', 18, 18); k.put('fence.wood', 19, 18);
    flagGate(k, {
      outside: R(18, 19, 2, 1), inside: R(18, 17, 2, 1),
      inSpot: ['upper_meadow.gate', 19, 15, 'up'], outSpot: ['upper_meadow.out', 19, 21, 'down'],
      flag: 'rite.herd', lockedText: CLOUD,
    });
    k.spot('cloudwall', 21, 21, 'up');
    sign(m, 'struct.signpost', 17, 20, 'A gate sign, half buried: "UPPER MEADOW · Rested in Mistbloom · Bells on the Leaders". The cloud beyond it does not move in the wind.');
    k.spot('boon.herd', 18, 9, 'up');
    m.zone('upper_meadow', meadow, { flag: 'rite.herd', pocket: true, name: 'The Upper Meadow' });
    m.zone('mist.upper_meadow', R(0, 0, 37, 22), { mist: 0.9 });
    for (const [x, y] of [[8, 6], [27, 5], [31, 12], [6, 14]] as Pt[]) if (tree(m, 'pine', x, y)) k.trees.set(x, y);
    k.put('struct.ruin_column_broken', 11, 9);
    k.put('yard.water_trough', 24, 11, undefined, 2, 1);
    flowerDrift(m, 14, 8, 7, 4, ['decor.wildflowers.blue', 'decor.wildflowers.white', 'decor.wildflowers.violet'], 0.55, GRASS, 1.8);
    flowerDrift(m, 26, 14, 6, 3, ['decor.wildflowers.pink', 'decor.wildflowers.yellow'], 0.5, GRASS, 1.8);
    m.scatterDecor(['decor.snow_drift', 'decor.pebbles.a'], meadow, { density: 0.02, on: GRASS });

    // ------------------------------------------------------------------ paths
    const tracks: Pt[][] = [
      [[79, 29], [70, 28], [62, 27], [56, 26]],                    // from the village to Bram's door
      [[62, 27], [54, 30], [48, 33], [44, 40], [42, 48], [41, 59]],  // down to the Stair
      [[54, 30], [46, 18], [46, 13]],                              // up to the Knuckle steps
      [[48, 33], [38, 30], [31, 27], [26, 25]],                    // west over the brook to the stargazing rock
      [[31, 27], [20, 22], [19, 21]],                              // to the broken gate
      [[26, 25], [18, 31], [16, 33]],                              // Amberside House
      [[18, 31], [14, 38], [11, 40]],                              // the singing rock
    ];
    for (const t of tracks) {
      const tm = trailMask(L, t, 1, 0.4);
      tm.forEach((x, y) => {
        const g = m.get(x, y);
        if (isWaterId(g)) m.set(x, y, 'path_stone');   // stepping stones over the Bellbrook
        else if (g !== 'cliff' && g !== 'fence') m.set(x, y, fine(x, y) > 0.7 ? 'grass' : 'dirt');
      });
      open.union(tm.grow(1));
    }

    // ------------------------------------------------------------------ exits
    exit(m, ID, 'kettlewick', 'E', 28, 3);
    exit(m, ID, 'hollow_stair', 'S', 40, 3);
    m.rect('dirt', 76, 28, 4, 3); m.rect('dirt', 40, 55, 3, 5);
    k.keep(73, 26, 7, 7); k.keep(38, 52, 7, 8);
    sign(m, 'struct.signpost', 74, 26, 'HIGH PASTURE · B. Calloway · Close the Gate · Sing If You Like, They Prefer It');
    k.spot('pasture_sign', 74, 27, 'up');

    // ------------------------------------------------------------------ Shepherd's Knuckle and the Herd Lantern
    m.ellipse('cliff', 46, 8, 5.6, 4.8);
    m.rect('cliff', 42, 3, 9, 2);
    m.ellipse('gravel', 46, 7, 3.4, 2.5);
    m.ellipse('path_stone', 46, 7, 1.6, 1.2);
    m.rect('stairs_stone', 45, 10, 2, 3);
    greatLanternAt(k, 'herd', [46, 6], [45, 7], [45, 8], '«Bells on the leaders. Rest the high meadow.»');
    k.spot('knuckle.top', 47, 9, 'down', 0);
    m.decor('decor.pebbles.b', 48, 6, { layer: 'detail' });
    sign(m, 'struct.marker_nine', 49, 13, 'Hand-holds worn into the Knuckle, and a carved serow, ears up. Under it, a herders\' saying: «Tuft doesn\'t look down.»', 'legend_tuft_and_the_lost_kid');
    k.keep(40, 12, 12, 3);

    // ------------------------------------------------------------------ Bram's hut, bench and goat fold
    m.rect('dirt', 52, 24, 8, 3);
    const door = building(m, 'build.pasture_hut', 54, 22, [1, 2], 'pasture_hut');   // door (55,24) → front (55,25)
    k.keep(53, 21, 6, 6);
    k.spot('pasture_hut.porch', door[0] + 1, door[1], 'down');
    k.spot('pasture_hut.porch.2', door[0] - 1, door[1] + 1, 'up');
    k.put('struct.bench_wood', 58, 24, undefined, 2, 1);
    k.spot('pasture_hut.bench', 58, 25, 'up');
    k.lamp('lantern.hanging_pole', 53, 24);
    k.maybe('yard.wood_pile', 53, 22);
    k.maybe('yard.hay_bale', 59, 22); k.maybe('yard.hay_bale', 59, 21);
    // the goat fold: dry-stone walls, gate open (Bram's sign asks you to close it)
    m.rect('grass', 61, 18, 9, 7);
    fenceLine(m, 'fence.stone', 60, 17, 70, 17);
    fenceLine(m, 'fence.stone', 60, 25, 70, 25, [[64, 25], [65, 25]], '');
    k.put('gate.wood', 65, 25, { open: true });
    fenceLine(m, 'fence.stone', 60, 18, 60, 24);
    fenceLine(m, 'fence.stone', 70, 18, 70, 24);
    k.put('yard.water_trough', 66, 19, undefined, 2, 1);
    k.put('yard.feed_trough', 62, 19, undefined, 2, 1);
    k.spot('goat.fold', 64, 22, 'down');
    k.keep(61, 18, 9, 7);
    // the wildflower slope above the fold
    k.spot('wildflower.slope', 64, 14, 'down');
    flowerDrift(m, 64, 13, 10, 4, FLOWERS, 0.6, GRASS, 1.8);

    // ------------------------------------------------------------------ the cattle meadow
    fenceLine(m, 'fence.wood', 46, 35, 72, 35, [[56, 35], [57, 35]], '');
    fenceLine(m, 'fence.wood', 46, 48, 72, 48);
    fenceLine(m, 'fence.wood', 46, 36, 46, 47, [[46, 41]], '');
    fenceLine(m, 'fence.wood', 72, 36, 72, 47);
    k.put('yard.feed_trough', 62, 38, undefined, 2, 1);
    k.put('yard.water_trough', 66, 44, undefined, 2, 1);
    for (const [x, y] of [[50, 37], [51, 37], [50, 38]] as Pt[]) k.maybe('yard.hay_bale', x, y);
    k.spot('cattle.meadow', 58, 41, 'down');
    k.keep(47, 36, 25, 12);
    flowerDrift(m, 64, 42, 6, 4, ['decor.dandelions', 'decor.clover', 'decor.wildflowers.yellow'], 0.35, GRASS);

    // ------------------------------------------------------------------ the west: Amberside House, pool, rocks
    m.rect('floor_stone', 12, 26, 7, 5);
    band(m, 'wall_stone', 12, 18, 25, 2);
    m.rect('wall_stone', 12, 27, 1, 2);
    m.set(16, 30, 'grass_lush'); m.set(13, 29, 'grass_lush');
    sign(m, 'struct.ruin_wall', 14, 29, 'The doorpost of Amberside House: a nine-dot, every dot hollow, scratched in 1163. Low down, in a child\'s hand: "we will come back".', 'inscription_amberside_doorpost');
    k.put('struct.ruin_column_broken', 18, 29);
    k.spot('amberside_house', 15, 31, 'up');
    k.keep(11, 24, 9, 9);
    if (tree(m, 'mulberry', 10, 30)) k.trees.set(10, 30);
    // the stargazing rock: a flat slab at the highest open point
    m.ellipse('path_stone', 25, 24, 2.2, 1.3);
    k.spot('stargazing.rock', 25, 24, 'up');
    k.spot('stargazing.rock.2', 24, 24, 'up');
    k.spot('stargazing.rock.3', 26, 24, 'up');
    // the singing rock: a boulder facing the valley
    m.rect('cliff', 9, 41, 4, 2);
    k.spot('singing.rock', 11, 43, 'left');
    k.spot('singing.rock.2', 12, 45, 'up');
    // the Wind Pines on the cliff edge, bent flat, pointing down-mountain
    for (const [x, y] of [[6, 47], [10, 48], [14, 47]] as Pt[]) { m.set(x, y, 'grass'); if (tree(m, 'pine', x, y)) k.trees.set(x, y); }
    k.spot('wind_pines', 10, 46, 'down');
    k.keep(4, 45, 12, 4);
    // the lowland below the edge: pines poking up through the cloud (unreachable)
    for (let x = 1; x < 34; x += 3) if (tree(m, 'pine', x + L.rng.int(0, 1), 55 + L.rng.int(0, 3))) k.trees.set(x, 55);

    // ------------------------------------------------------------------ borders and outcrops
    const rim = new Mask(W, H);
    rim.rect(68, 3, 9, 12).rect(73, 3, 4, 50).rect(43, 50, 34, 7).rect(3, 20, 2, 30);
    rim.subtract(open);
    thicket(m, rim, (x, y) => (fine(x * 2, y * 2) > 0.55 ? 'birch' : 'pine'), { placed: k.trees, extra: 0.15 });
    // rocky outcrops: little cliff knolls scattered on the shelf
    for (const [x, y, w, h] of [[30, 45, 3, 2], [36, 22, 2, 2], [6, 33, 3, 2], [68, 51, 3, 2], [50, 14, 3, 2]] as [number, number, number, number][]) {
      let ok = true; for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (open.has(xx, yy)) ok = false;
      if (ok) m.rect('cliff', x, y, w, h);
    }

    // ------------------------------------------------------------------ dressing: wind, flowers, nodes
    windGrass(m, R(3, 20, 74, 37), GRASS, 1.2);
    for (let n = 0; n < 9; n++) {
      const cx = L.rng.int(6, 72), cy = L.rng.int(22, 54);
      flowerDrift(m, cx, cy, L.rng.int(3, 6), L.rng.int(2, 3), [L.rng.pick(FLOWERS), L.rng.pick(FLOWERS)], 0.45, GRASS, 1.8);
    }
    m.scatterDecor(['decor.pebbles.a', 'decor.pebbles.b', 'decor.pebbles.c'], R(0, 0, W, H), { density: 0.08, on: ['gravel'], layer: 'detail' });
    dressShore(m, { lilies: ['water_pond'], reeds: 0.12, lilyChance: 0.1 });
    sprinkle(m, R(4, 20, 70, 35), open, 26, GRASS, [['node.rock_mossy', 3], ['node.rock_small', 3], ['node.weeds', 3], ['node.brush', 2], ['node.rock_large', 1]]);
    for (let i = 0; i < 6; i++) { const x = L.rng.int(8, 70), y = L.rng.int(21, 54); if (!open.has(x, y) && !k.trees.has(x, y) && GRASS.includes(m.get(x, y)) && tree(m, 'pine', x, y)) k.trees.set(x, y); }

    // ------------------------------------------------------------------ zones
    m.zone('forage', R(3, 20, 72, 36));
    m.zone('regrow', R(3, 20, 72, 36));
    m.zone('pasture.goat_fold', R(61, 18, 9, 7), { pasture: 'goats' });
    m.zone('pasture.cattle_meadow', R(47, 36, 25, 12), { pasture: 'cattle' });
    m.zone('ambience.stream', R(18, 0, 26, H), { ambience: { stream: 0.6 } });
    m.zone('ambience.wind', R(0, 40, 36, 20), { ambience: { wind: 1 } });
    m.zone('mist.edge', R(0, 46, 36, 14), { mist: 0.5 });
    m.zone('amber_pool', R(18, 34, 9, 7), { fish: 'pond' });
  },
} satisfies MapDef;
