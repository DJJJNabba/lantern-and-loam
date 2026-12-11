/**
 * `mirror_tarn` — Mirror Tarn, the still mountain lake (owner: map-wilds-a). 96×72, region 'lake'.
 *
 * Layout (north up): the tarn fills the middle — `water_lake` shallows shading to `tarn_deep` wherever the water is
 * 7+ tiles from land. Near shore = the west and south arcs: the Kettlewick road comes in from the W, the Commons road
 * leaves S. Along the shore: the Bellbrook falls from the NW cliff into its plunge pool (a ledge runs BEHIND the fall
 * to a hidden nook), a rocky point (W), the reedy shallow bay (SW), Orlo Dock with Kesh's ferry hut, pier and the
 * open boat shed where the cracked ferry is moored (S), the Lip — the granite sill where the Hushwater leaves as the
 * Long Pour — with the Stream Lantern on a spit at the end of a stepping-stone causeway, and a footbridge over the
 * outflow to the river-mouth meadow (SE). A cliff spur splits the north shore: beyond it the FAR SHORE (NE: wild
 * orchard, a Hollen step-house ruin, a ruined boathouse) and Heron Isle are reached only by the ferry.
 * README: src/content/maps/README_wilds_a.md
 */
import type { MapDef } from '@/core/schema/world';
import type { Dir } from '@/core/types';
import { blobPoly, layoutBuilder, Mask, noiseField, trailMask, type Pt } from './_lib/wilds_a/grid';
import { forest, nodes, pickWeighted, thicket, tree, understory } from './_lib/wilds_a/flora';
import { building, exit, greatLantern, keptSpot, must, sign } from './_lib/wilds_a/poi';
import { dressShore, isWaterId, lake, shoreBand, stream } from './_lib/wilds_a/water';

const ID = 'mirror_tarn';
const W = 96, H = 72;
const FERRY_LOCKED = 'The Orlo ferry sank at this dock in 1180 and has never been right since: Kesh keeps her patched and '
  + 'moored, but the tarn\'s strange current turns her back every time. (The Stream Lantern is dark.)';

export default {
  id: ID,
  name: 'Mirror Tarn',
  kind: 'outdoor',
  region: 'lake',
  width: W,
  height: H,
  ambience: ['wind', 'birds'],
  build(m) {
    const L = layoutBuilder(m, ID);   // fixed-seed rng for the layout (landmarks never move between worlds)
    m.spot('default', 41, 59, 'up');   // first spot (tools measure reachability from spots[0])
    const open = new Mask(W, H);
    const trees = new Mask(W, H);
    const S = (name: string, x: number, y: number, f?: Dir): void => keptSpot(m, open, name, x, y, f);
    const fine = noiseField(L, 4), wood = noiseField(L, 8);

    // ------------------------------------------------------------------ ground and the north cliff
    m.fill('grass');
    m.patches('grass_lush', { x: 0, y: 0, w: W, h: H }, { scale: 8, threshold: 0.5 });
    const foot: number[] = [];
    for (let x = 0; x < W; x++) { foot[x] = 5 + Math.floor(fine(x * 2, 1) * 3); m.rect('cliff', x, 0, 1, foot[x]!); }

    // ------------------------------------------------------------------ the tarn
    const water = new Mask(W, H).poly(blobPoly(L, 55, 31, 33, 21, {
      rough: 0.06, harmonics: 3,
      bumps: [
        { a: Math.PI, w: 0.1, k: -0.22 },          // the rocky point (W)
        { a: Math.PI * 0.72, w: 0.12, k: 0.1 },    // the shallow bay (SW)
        { a: Math.PI * 0.5, w: 0.1, k: -0.04 },    // flatter south shore at the dock
        { a: -Math.PI * 0.25, w: 0.18, k: -0.12 }, // the far shore bulges in (NE)
      ],
    }));
    water.rect(0, 0, W, 8, false);
    // shores: sand beaches, gravel on the rocky stretches
    shoreBandOf(water, 2).forEach((x, y) => { if (m.get(x, y) !== 'cliff') m.set(x, y, fine(x * 1.5, y * 1.5) > 0.55 ? 'gravel' : 'sand'); });
    lake(L, water, { shallow: 'water_lake', deep: 'tarn_deep', deepAt: 7, ragged: 1.6 });
    m.ellipse('grass_lush', 63, 62, 1, 1);

    // Heron Isle (rocky, one pine, a cairn) and the stepping stones from it to the far shore
    m.ellipse('gravel', 66, 22, 3.2, 2.3);
    m.ellipse('grass', 66, 22, 1.8, 1.2);
    trailMask(L, [[67, 22], [70, 21], [72, 19], [75, 17]], 1, 0).forEach((x, y) => { if (isWaterId(m.get(x, y))) m.set(x, y, 'path_stone'); });

    // the Bellbrook: waterfall (NW) -> plunge pool -> brook into the tarn
    for (let y = 0; y <= foot[24]!; y++) { m.set(24, y, 'water_lake'); m.set(25, y, 'water_lake'); }
    const pool = new Mask(W, H).poly(blobPoly(L, 25, 10, 3.6, 2.6, { rough: 0.15 }));
    new Mask(W, H).poly(blobPoly(L, 25, 10, 5.2, 3.8, { rough: 0.15 })).forEach((x, y) => { if (m.get(x, y) !== 'cliff' && !isWaterId(m.get(x, y))) m.set(x, y, 'gravel'); });
    pool.paint(m, 'water_lake');
    const brook = stream(L, [[27, 11], [31, 13], [35, 15], [38, 17]], 2, 0.4, 'water');
    open.union(pool.grow(2)).union(brook.grow(1));
    // the ledge behind the fall, and the hidden nook beyond it
    const ledgeY = foot[24]!;
    for (let x = 20; x <= 30; x++) { m.set(x, ledgeY, 'path_stone'); for (let y = ledgeY + 1; y < foot[x]!; y++) m.set(x, y, 'gravel'); }
    for (let y = ledgeY + 1; y < 9; y++) { m.set(24, y, 'water_lake'); m.set(25, y, 'water_lake'); }   // the curtain falls past the ledge
    m.rect('gravel', 29, ledgeY, 4, 3);
    open.rect(19, ledgeY - 1, 16, 4);

    // the cliff spur that cuts the north shore in two (the far shore is ferry-only)
    for (let y = 0; y < 26; y++) for (let x = 44; x <= 50; x++) if (!isWaterId(m.get(x, y))) m.set(x, y, 'cliff');
    for (let y = 0; y < H; y++) for (let x = 89; x < W; x++) if (!isWaterId(m.get(x, y))) m.set(x, y, 'cliff');   // east tarn wall
    for (let y = 0; y < H; y++) for (let x = 86; x < 89; x++) if (!isWaterId(m.get(x, y)) && fine(x, y * 0.7) > 0.45) m.set(x, y, 'cliff');

    // the Lip and the Long Pour (outflow, SE), the Stream Lantern spit and its causeway
    const outflow = stream(L, [[71, 49], [72, 56], [70, 63], [72, 72]], 3, 0.6, 'water');
    open.union(outflow.grow(1));
    for (let x = 66; x <= 76; x++) for (let y = 50; y <= 52; y++) if (outflow.has(x, y)) m.set(x, y, 'water');
    new Mask(W, H).poly(blobPoly(L, 62, 45.5, 3.1, 3.3, { rough: 0.18 })).paint(m, 'gravel');   // the spit: granite and shingle
    m.rect('gravel', 61, 43, 3, 6);
    for (let y = 49; y < 56; y++) if (isWaterId(m.get(62, y))) m.set(62, y, 'path_stone');   // the stepping-stone causeway
    open.rect(59, 43, 7, 13);

    // ------------------------------------------------------------------ the near shore: roads and paths
    const roadW = trailMask(L, [[0, 35], [8, 35], [13, 40], [18, 47], [26, 55], [33, 59], [40, 60]], 2, 0.6);
    const roadS = trailMask(L, [[40, 60], [41, 66], [41, 71]], 2, 0.4);
    const northPath = trailMask(L, [[8, 35], [10, 26], [15, 16], [19, 9], [20, ledgeY + 1]], 1, 0.6);
    const pointPath = trailMask(L, [[11, 31], [17, 30]], 1, 0.3);
    const shorePath = trailMask(L, [[40, 60], [47, 60], [54, 60], [59, 58], [62, 56], [67, 59], [80, 60], [84, 58]], 1, 0.5);
    for (const t of [roadW, roadS]) { t.forEach((x, y) => { if (!isWaterId(m.get(x, y))) m.set(x, y, 'dirt'); }); open.union(t.grow(1)); }
    for (const t of [northPath, pointPath, shorePath]) { t.forEach((x, y) => { if (!isWaterId(m.get(x, y)) && m.get(x, y) !== 'cliff') m.set(x, y, m.get(x, y) === 'sand' ? 'sand' : 'dirt'); }); open.union(t.grow(1)); }
    // the footbridge over the Long Pour
    shorePath.forEach((x, y) => { if (outflow.has(x, y)) { m.set(x, y, 'bridge_wood'); m.set(x, y - 1, 'bridge_wood'); } });

    // ------------------------------------------------------------------ Orlo Dock: ferry hut, pier, boat shed
    m.rect('dirt', 34, 54, 18, 6);
    m.patches('grass', { x: 34, y: 54, w: 18, h: 6 }, { scale: 2, threshold: 0.6 });
    const door = building(m, 'build.ferry_hut', 35, 55, [1, 2], 'ferry_hut');   // door (36,57) -> front (36,58)
    m.set(door[0], door[1], 'path_stone');
    open.rect(33, 53, 20, 9);
    S('ferry_hut.porch', door[0] + 1, door[1], 'down');
    S('ferry_hut.porch.2', door[0] - 1, door[1], 'down');
    must(m, 'struct.bench_wood', 39, 57);
    S('ferry_hut.bench', 39, 58, 'up');
    must(m, 'lantern.hanging_pole', 34, 57, { fixed: true });
    // the pier: 2 wide, out to the drop-off
    let wy = 60; while (wy > 20 && !isWaterId(m.get(44, wy))) wy--;
    const shoreY = wy + 1;
    let pierTop = wy; while (pierTop > 20 && m.get(44, pierTop - 1) !== 'tarn_deep' && shoreY - pierTop < 12) pierTop--;
    m.rect('path_plank', 44, pierTop, 2, shoreY - pierTop + 1);
    m.rect('path_plank', 42, pierTop, 2, 1);
    S('ferry.dock', 44, Math.round((pierTop + shoreY) / 2), 'up');
    S('ferry.dock.end', 44, pierTop, 'up');
    S('ice.hole', 42, pierTop, 'up');
    sign(m, 'struct.signpost', 43, 54, 'ORLO FERRY · Far Shore & Heron Isle · Closed (Sunk) · Ask Kesh Anyway', 'song_ferry_song');
    S('ferry_sign', 42, 55, 'up');
    must(m, 'lantern.post', 46, 54, { fixed: true });
    // the open boat shed (Kesh's float shed) with the cracked ferry moored at its slipway
    m.rect('floor_wood', 48, 53, 5, 3);
    m.rect('wall_wood', 47, 56, 7, 2);
    m.rect('wall_wood', 47, 53, 1, 3); m.rect('wall_wood', 53, 53, 1, 3);
    m.rect('path_plank', 49, 50, 3, 3);
    for (let x = 48; x <= 52; x++) for (let y = 48; y <= 50; y++) if (!isWaterId(m.get(x, y)) && m.get(x, y) !== 'path_plank') m.set(x, y, 'water_lake');
    m.rect('water_lake', 48, 48, 5, 2);
    must(m, 'struct.ferry_boat', 49, 49);
    m.warp({ area: { x: 49, y: 49, w: 3, h: 1 }, to: { map: ID, spot: 'ferry.far', facing: 'down' }, kind: 'door', requires: 'rite.stream', lockedText: FERRY_LOCKED });
    S('ferry.near', 50, 50, 'up');
    S('boat.shed', 50, 54, 'up');
    sign(m, 'struct.signpost', 52, 54, 'FLOATS · Not for sale · (Some for sale)', 'legend_old_lantern_eye');
    S('float_shed', 51, 55, 'right');
    m.object('yard.barrel', 48, 53); m.object('yard.crate_stack', 52, 53);

    // ------------------------------------------------------------------ the Stream Lantern on the Lip
    greatLantern(m, 'stream', 62, 44, 1, '«Leave the middle open. Return the first.»');   // stone (61,46), spot (61,47)
    sign(m, 'struct.marker_nine', 63, 47, '«Leave the middle open.» (cut into the granite sill where the tarn spills into the Long Pour)', 'legend_sill_and_the_middle');

    // ------------------------------------------------------------------ fishing spots along the varied banks
    S('waterfall.pool', 21, 11, 'right');
    S('waterfall.ledge', 22, ledgeY, 'down');
    S('fish.plunge_pool', 22, 13, 'right');
    // the rocky point
    m.ellipse('gravel', 19, 30, 3, 2.2);
    S('fish.rocky_point', 21, 30, 'right');
    // the reedy shallow bay
    S('shore.reeds', 24, 47, 'right');
    S('shore.reeds.2', 29, 51, 'up');
    S('shore.reeds.3', 41, 55, 'up');
    S('fish.shallow_bay', 26, 49, 'right');
    S('fish.river_mouth', 75, 56, 'left');
    S('lip', 65, 52, 'up');

    // ------------------------------------------------------------------ the far shore (ferry only) and Heron Isle
    const far = new Mask(W, H);
    for (let y = 0; y < 30; y++) for (let x = 51; x < 89; x++) if (!isWaterId(m.get(x, y)) && m.get(x, y) !== 'cliff') far.set(x, y);
    far.forEach((x, y) => { if (m.get(x, y) === 'grass' && wood(x, y) > 0.5) m.set(x, y, 'grass_lush'); });
    // the ferry landing: a short jetty with a mooring post; the post's water tile is the ferry home
    let jy = 8; while (jy < 40 && !(isWaterId(m.get(78, jy + 1)) && isWaterId(m.get(79, jy + 1)))) jy++;   // last land row
    m.rect('path_plank', 78, jy - 1, 2, 5);
    must(m, 'struct.bridge_post_wood', 79, jy + 3);
    S('ferry.far', 78, jy + 1, 'up');
    m.warp({ area: { x: 78, y: jy + 4, w: 2, h: 1 }, to: { map: ID, spot: 'ferry.near', facing: 'up' }, kind: 'door', requires: 'rite.stream', lockedText: FERRY_LOCKED });
    open.rect(76, jy - 2, 6, 8);
    // the step-house ruin with its hearthstone
    new Mask(W, H).poly(blobPoly(L, 84, 10.5, 3.2, 2.4, { rough: 0.25 })).forEach((x, y) => { if (!isWaterId(m.get(x, y)) && m.get(x, y) !== 'cliff') m.set(x, y, fine(x * 3, y * 3) > 0.4 ? 'floor_stone' : 'gravel'); });
    m.rect('wall_stone', 82, 7, 3, 2); m.rect('wall_stone', 81, 8, 1, 3);   // what still stands of the back and west walls
    must(m, 'struct.ruin_column_broken', 87, 12);
    sign(m, 'struct.ruin_wall', 83, 11, 'Hearthstone: «Nine slept here, warm.»');
    S('far_shore_ruin', 84, 12, 'up');
    open.rect(80, 6, 9, 9);
    // the ruined boathouse: rotten wall stubs and a broken slip
    m.rect('wall_wood', 70, 10, 1, 2); m.rect('wall_wood', 74, 10, 1, 2);
    m.rect('path_plank', 71, 11, 3, 2);
    must(m, 'struct.ruin_column', 70, 13);
    sign(m, 'struct.signpost', 75, 13, 'A board nailed to what is left of the boathouse: "ORLO · KEEP OFF THE SLIP · 1179"');
    open.rect(69, 9, 8, 7);
    S('far_shore.boathouse', 72, 14, 'up');
    // the wild orchard
    for (const [x, y, t] of [[58, 12, 'plum'], [61, 9, 'hill_pear'], [64, 13, 'plum'], [67, 9, 'hill_pear'], [57, 17, 'plum'], [62, 16, 'birch'], [85, 16, 'hill_pear']] as [number, number, string][]) {
      if (tree(m, t, x, y)) trees.set(x, y);
    }
    // Heron Isle
    if (tree(m, 'pine', 66, 21)) trees.set(66, 21);
    sign(m, 'struct.marker_nine', 65, 22, 'A cairn of nine flat stones: «We crossed. The water let us.»');
    S('isle_cairn', 67, 23, 'left');
    m.zone('far_shore', far.bbox(0), { flag: 'rite.stream' });
    m.zone('heron_isle', { x: 62, y: 19, w: 8, h: 6 }, { flag: 'rite.stream' });
    m.zone('forage.far_shore', far.bbox(0), { forage: true, rare: true });

    // ------------------------------------------------------------------ trees, thickets and borders
    const border = new Mask(W, H).rect(0, 0, 4, H).rect(0, H - 4, W, 4).subtract(open);
    thicket(m, border, () => pickWeighted(m, [['pine', 3], ['cedar', 3], ['birch', 2], ['maple', 1]]), { extra: 0.35, placed: trees });
    // shore-side spacing: trees keep 2 tiles back from the water (except the odd birch)
    const nearWater = shoreBand(m, 2);
    const keep = open.clone().union(nearWater);
    forest(m, { x: 4, y: 6, w: W - 4, h: H - 10 }, {
      open: keep, spacing: 1, placed: trees,
      pick: (x, y) => (y < 30 && x > 50 ? pickWeighted(m, [['plum', 1], ['hill_pear', 1], ['birch', 2], ['pine', 1]])
        : x < 20 ? pickWeighted(m, [['pine', 4], ['cedar', 2], ['birch', 2]])
          : pickWeighted(m, [['birch', 4], ['maple', 3], ['pine', 2], ['chestnut', 1]])),
      density: (x, y) => {
        const base = x < 12 || y > 61 ? 0.45 : 0.16;
        return Math.max(0.02, base + (wood(x, y) - 0.5) * 0.5);
      },
    });
    forest(m, { x: 4, y: 6, w: W - 4, h: H - 10 }, { open, spacing: 1, placed: trees, pick: () => 'birch', density: (x, y) => (nearWater.has(x, y) && !isWaterId(m.get(x, y)) ? 0.03 : 0), on: ['grass', 'grass_lush'] });

    // ------------------------------------------------------------------ shore life: reeds, clay, rocks, lilies
    const bank = shoreBand(m, 1);
    bank.forEach((x, y) => {
      if (open.has(x, y) && !nearReeds(x, y)) return;
      const t = m.get(x, y);
      if ((t === 'sand' || t === 'grass' || t === 'grass_lush') && m.rng.chance(nearReeds(x, y) ? 0.35 : 0.08)) m.object('node.reed_bed', x, y);
      else if (t === 'gravel' && m.rng.chance(0.06)) m.object(m.rng.chance(0.5) ? 'node.rock_small' : 'node.clay_deposit', x, y);
    });
    m.scatter(['node.rock_large', 'node.rock_mossy', 'node.rock_small'], { x: 15, y: 27, w: 8, h: 7 }, { density: 0.12, on: ['gravel'], spacing: 1, avoid: [{ x: 20, y: 29, w: 3, h: 3 }] });
    nodes(m, { x: 4, y: 6, w: W - 8, h: H - 10 }, open, 0.7, ['grass', 'grass_lush']);
    understory(m, { x: 0, y: 5, w: W, h: H - 5 }, { density: 0.7, flowers: true, on: ['grass', 'grass_lush'] });
    dressShore(m, { lilies: ['water_lake'], lilyChance: 0.05, reeds: 0.12 });
    dressShore(m, { lilies: ['water_lake'], lilyChance: 0.3, reeds: 0.3, area: { x: 18, y: 40, w: 16, h: 14 } });   // the bay
    m.scatterDecor(['decor.pebbles.a', 'decor.pebbles.b', 'decor.pebbles.c'], { x: 0, y: 0, w: W, h: H }, { density: 0.05, on: ['sand', 'gravel'], layer: 'detail' });

    // ------------------------------------------------------------------ exits, spots, zones, lights
    S('default', 41, 59, 'up');
    exit(m, ID, 'kettlewick', 'W', 34, 3);
    exit(m, ID, 'paddies', 'S', 40, 3);
    m.zone('fish.tarn', water.bbox(0), { fish: 'lake' });
    m.zone('fish.deep', { x: 30, y: 14, w: 50, h: 32 }, { fish: 'tarn_deep' });
    m.zone('ambience.falls', { x: 14, y: 3, w: 22, h: 16 }, { ambience: { waterfall: 1 }, mist: 0.3 });
    m.zone('ambience.outflow', { x: 62, y: 46, w: 18, h: 26 }, { ambience: { stream: 0.8 } });
    m.zone('ambience.reeds', { x: 16, y: 38, w: 30, h: 18 }, { ambience: { frogs: 0.6 } });
    m.zone('mist.tarn', { x: 20, y: 8, w: 68, h: 44 }, { mist: 0.25 });
    m.zone('forage', { x: 4, y: 8, w: 42, h: 62 }, { forage: true, shore: true });
    m.light(36, 58, { radius: 36, color: [1, 0.72, 0.4], flicker: 0.15, dy: -6, on: 'dark' });

    function nearReeds(x: number, y: number): boolean { return x >= 18 && x <= 34 && y >= 40 && y <= 54; }
    function shoreBandOf(w: Mask, r: number): Mask { return w.grow(r).subtract(w); }
  },
} satisfies MapDef;
