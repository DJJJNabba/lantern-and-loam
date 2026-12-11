/**
 * `cedarhush` — Cedarhush, the old cedar forest west of the farm (owner: map-wilds-a). 88×80, region 'forest'.
 *
 * Layout (north up): the Long Pour falls through a cleft in the north cliff into Fernbowl; the forest stream runs
 * south-west across the whole wood (log bridge on the main trail, stepping-stone ford at the bend). The main trail
 * comes in from the farm (E) to a crossroads; trails lead N up the cliff stairs to the Hollow Stair, S to
 * Whisperstalk, W to the Woodcutters' Clearing; spurs to the owl tree, Fernbowl and the ring of eldest cedars round
 * the Listening Cedar and the Grove Lantern (NW). Hollis's cabin sits in a sunny clearing (NE). Two spirit paths
 * (mist-veiled) run from the lantern ring and from below the woodlot into the deep west wood, to the glade way.
 * README: src/content/maps/README_wilds_a.md
 */
import type { MapDef } from '@/core/schema/world';
import type { Dir } from '@/core/types';
import { blobPoly, layoutBuilder, Mask, noiseField, trailMask, type Pt } from './_lib/wilds_a/grid';
import { forest, nodes, pickWeighted, thicket, tree, understory } from './_lib/wilds_a/flora';
import { building, exit, greatLantern, keptSpot, must, sign } from './_lib/wilds_a/poi';
import { spiritPaths } from './_lib/wilds_a/spirit';
import { dressShore, stream } from './_lib/wilds_a/water';

const ID = 'cedarhush';
const W = 88, H = 80;

export default {
  id: ID,
  name: 'Cedarhush',
  kind: 'outdoor',
  region: 'forest',
  width: W,
  height: H,
  ambience: ['birds', 'wind'],
  build(m) {
    const L = layoutBuilder(m, ID);   // fixed-seed rng for the layout (landmarks never move between worlds)
    m.spot('default', 34, 37, 'down');   // first spot (tools measure reachability from spots[0])
    const open = new Mask(W, H);     // tiles kept clear of trees and thickets
    const trees = new Mask(W, H);    // trunks placed (spacing holds between passes)
    const keep = new Mask(W, H);     // spot tiles and their neighbours: no nodes either
    const S = (name: string, x: number, y: number, f?: Dir): void => { keptSpot(m, open, name, x, y, f); keptSpot(m, keep, name, x, y, f); };
    const grove = noiseField(L, 11), fine = noiseField(L, 4);
    const dirt = (k: Mask): void => k.forEach((x, y) => { const t = m.get(x, y); if (t !== 'water' && t !== 'cliff') m.set(x, y, 'dirt'); });

    // ------------------------------------------------------------------ ground
    m.fill('grass');
    m.patches('grass_lush', { x: 0, y: 0, w: W, h: H }, { scale: 9, threshold: 0.42 });
    m.patches('dirt', { x: 0, y: 6, w: W, h: H - 6 }, { scale: 3, threshold: 0.76, on: ['grass', 'grass_lush'] });

    // ------------------------------------------------------------------ north cliff, the Long Pour, Fernbowl
    const foot: number[] = [];
    for (let x = 0; x < W; x++) { foot[x] = 4 + Math.floor(fine(x * 2, 3) * 3); m.rect('cliff', x, 0, 1, foot[x]!); }
    const bowl = new Mask(W, H).poly(blobPoly(L, 58, 10, 5.6, 3.7, { rough: 0.14 }));
    new Mask(W, H).poly(blobPoly(L, 58, 10, 7.6, 5.3, { rough: 0.2 })).forEach((x, y) => { if (m.get(x, y) !== 'cliff') m.set(x, y, fine(x, y) > 0.45 ? 'gravel' : 'grass_lush'); });
    bowl.paint(m, 'water');
    for (let y = 0; y <= foot[57]! + 1; y++) { m.set(57, y, 'water'); m.set(58, y, 'water'); }   // the Long Pour in its cleft
    open.union(bowl.grow(2));

    // ------------------------------------------------------------------ the forest stream
    const brook = stream(L, [[57, 12], [55, 19], [51, 27], [47, 34], [43, 41], [37, 48], [29, 54], [19, 59], [9, 62], [-2, 64]], 2, 1.1);
    open.union(brook.grow(1));

    // ------------------------------------------------------------------ trails and clearings
    const C: Pt = [34, 37];   // crossroads
    const mainE = trailMask(L, [[87, 44], [78, 44], [68, 42], [58, 41], [52, 40], [40, 40], [36, 38], C], 2, 0.6);
    const trailN = trailMask(L, [C, [33, 30], [29, 23], [31, 15], [30, 8], [30, 0]], 2, 0.8);
    const trailS = trailMask(L, [C, [36, 43], [38, 48], [38, 53], [37, 57], [41, 64], [42, 72], [42, 79]], 2, 0.7);
    const trailW = trailMask(L, [C, [28, 38], [22, 40]], 2, 0.5);
    const spurs = [
      trailMask(L, [[68, 42], [68, 36], [68, 29]], 1, 0),                 // cabin path
      trailMask(L, [[64, 29], [62, 22], [61, 17], [61, 14]], 1, 0.6),     // to Fernbowl
      trailMask(L, [[31, 25], [36, 24], [40, 23]], 1, 0.4),               // to the owl tree
      trailMask(L, [[29, 22], [25, 20], [21, 18]], 1, 0.5),               // to the lantern ring
      trailMask(L, [[19, 45], [21, 48]], 1, 0),                           // down to the mushroom logs
      trailMask(L, [[19, 45], [15, 46], [13, 46]], 1, 0.3),               // to the second spirit-path mouth
    ];
    // bramble-choked old paths (shortcuts once cleared)
    const oldN = trailMask(L, [[17, 35], [16, 30], [15, 25]], 1, 0.6);
    const oldSE = trailMask(L, [[40, 62], [48, 64], [55, 62], [60, 62]], 1, 0.8);

    const clearings = new Mask(W, H)
      .ellipse(68, 31, 9, 6.5)       // ranger's clearing (sunny)
      .ellipse(19, 40, 7, 5)         // woodcutters' clearing
      .ellipse(15, 18, 6.2, 5)       // ring of the eldest cedars
      .ellipse(42, 22, 4, 3)         // owl tree glade
      .ellipse(22, 49, 3.5, 2.5)     // damp hollow with the mushroom logs
      .ellipse(62, 62, 6, 4.5)       // old charcoal glade (behind the brambles)
      .ellipse(C[0], C[1], 3, 2.5);  // crossroads
    clearings.forEach((x, y) => { const t = m.get(x, y); if (t !== 'water' && t !== 'cliff') m.set(x, y, fine(x, y) > 0.5 ? 'grass_lush' : 'grass'); });
    m.ellipse('mud', 22, 49, 2.5, 1.5);
    m.patches('dirt', { x: 12, y: 35, w: 15, h: 11 }, { scale: 2.5, threshold: 0.55, on: ['grass', 'grass_lush'] });
    open.union(clearings);
    // shafts of light: small natural openings in the groves
    const shafts = new Mask(W, H);
    for (let y = 10; y < H - 6; y++) for (let x = 6; x < W - 6; x++) if (grove(x, y) > 0.72) shafts.set(x, y);
    shafts.forEach((x, y) => { const t = m.get(x, y); if (t === 'grass' || t === 'dirt') m.set(x, y, 'grass_lush'); });
    open.union(shafts);

    for (const t of [mainE, trailN, trailS, trailW, ...spurs]) { dirt(t); open.union(t.grow(1)); }
    for (const t of [oldN, oldSE]) { t.forEach((x, y) => { if (m.get(x, y) !== 'water') m.set(x, y, 'grass_lush'); }); open.union(t); }

    // log bridge where the main trail crosses the stream; stepping-stone ford at the bend on the south trail
    mainE.forEach((x, y) => { if (brook.has(x, y)) m.set(x, y, 'bridge_wood'); });
    trailS.forEach((x, y) => { if (brook.has(x, y)) m.set(x, y, 'water'); });
    let fordTop = -1, fordBot = -1;
    for (let y = 40; y < 58; y++) if (brook.has(38, y)) { if (fordTop < 0) fordTop = y; fordBot = y; }
    for (let y = fordTop; y <= fordBot; y++) m.set(38, y, 'path_stone');
    // the north exit climbs the cliff
    for (let x = 29; x <= 31; x++) m.rect('stairs_stone', x, 0, 1, Math.max(foot[x]!, 5));
    open.rect(28, 0, 5, 8);

    // ------------------------------------------------------------------ spirit paths (mist-veiled) and the glade way
    const gate: Pt = [5, 33];
    const sp = spiritPaths(L, [
      { id: 'spiritpath.a', pts: [[9, 23], [8, 26], [10, 29], [7, 31], gate], mouth: [10, 22] },
      { id: 'spiritpath.b', pts: [[11, 46], [9, 43], [7, 40], [6, 37], gate], mouth: [12, 46] },
    ], gate, () => pickWeighted(m, [['cedar', 6], ['pine', 1]]), trees);
    open.union(sp.reserved);
    // The glade way opens only once the Grove lantern burns again (with the veils: mist + `rite.grove`).
    m.warp({ area: { x: gate[0] - 1, y: gate[1] - 1, w: 3, h: 2 }, to: { map: 'spirit_glade', spot: 'from.cedarhush' }, kind: 'walk',
      requires: 'rite.grove', lockedText: 'The hollow is only moss and old mist. Something here is waiting for a light.' });
    m.zone('mist.glade_way', sp.reserved.bbox(2), { mist: 0.85 });
    m.decor('decor.mushroom_ring', gate[0], gate[1] + 1);
    S('spirit_path.start', 10, 22, 'down');
    S('spirit_path.start.2', 11, 21, 'left');
    sign(m, 'struct.marker_nine', 12, 22, '«Light in the mist. Keep going.»', 'rhyme_spirit_path_rules');
    S('spiritpath_head', 12, 23, 'up');
    S('spirit_path.end', 13, 46, 'left');
    S('from.spirit_glade', 14, 45, 'left');
    m.object('struct.ruin_column_broken', 13, 47);

    // ------------------------------------------------------------------ the ranger's cabin
    const door = building(m, 'build.ranger_cabin', 66, 24, [2, 3], 'ranger_cabin');   // door (68,27) -> front (68,28)
    m.set(door[0], door[1], 'path_stone');
    open.rect(63, 22, 12, 13);
    S('ranger_cabin.porch', door[0] + 1, door[1], 'down');
    S('ranger_cabin.porch.2', door[0] - 1, door[1], 'down');
    S('ranger_cabin.steps', 68, 32, 'up');
    sign(m, 'struct.signpost', 70, 33, 'CEDARHUSH · Take one of three · Fires on the stones only · Do not feed the owlets (H.M.)');
    S('ranger_sign', 70, 34, 'up');
    sign(m, 'struct.signpost', 64, 27, 'OWLET POST · H. Marrow, Ranger · Owl mail goes out at dusk · Knock on the hutch, not the owl');
    must(m, 'yard.tool_rack', 72, 27);              // the mushroom drying rack
    must(m, 'yard.wood_pile', 71, 27);
    must(m, 'yard.campfire', 72, 31);
    must(m, 'lantern.post', 70, 28, { fixed: true });

    // ------------------------------------------------------------------ the owl tree (great hollow tree, ladder)
    for (const [x, y] of [[43, 19], [44, 19], [43, 20], [44, 20]] as Pt[]) { tree(m, 'cedar', x, y); trees.set(x, y); }
    S('owl_tree', 43, 21, 'up');
    must(m, 'node.log', 39, 25);
    S('owl_tree.2', 40, 24, 'up');
    S('owl_tree.3', 37, 24, 'right');
    sign(m, 'struct.signpost', 46, 21, 'THE OWL TREE · Hollow since anyone remembers · The ladder is for the ranger · Owlets nest Mistbloom to Highsun');

    // ------------------------------------------------------------------ the eldest cedars and the Grove Lantern
    greatLantern(m, 'grove', 14, 16, 2, '«Leave two for the fox. Walk the misty way.»');   // stone (14,18), spot (14,19)
    open.rect(12, 16, 6, 5); keep.rect(12, 16, 6, 5);
    // the Listening Cedar: a hollow giant whose roots swallow the lantern's foot
    for (const [x, y] of [[13, 14], [14, 14], [15, 14], [16, 14], [13, 15], [16, 15]] as Pt[]) { tree(m, 'cedar', x, y); trees.set(x, y); }
    S('old_cedar', 12, 16, 'right');
    S('old_cedar.2', 17, 16, 'left');
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const x = Math.round(15 + Math.cos(a) * 7.8), y = Math.round(18 + Math.sin(a) * 6.4);
      if (open.has(x, y) || sp.reserved.has(x, y)) continue;   // gaps: the spur (E), spirit path (SW), old path (S)
      if (tree(m, 'cedar', x, y)) trees.set(x, y);
    }
    m.decor('decor.moss_patch', 14, 20, { layer: 'detail' }); m.decor('decor.moss_patch', 16, 19, { layer: 'detail' });

    // ------------------------------------------------------------------ the woodcutters' clearing
    S('woodlot', 19, 41, 'up');
    sign(m, 'struct.signpost', 20, 38, 'Carved on the chopping stump: "One tree in nine years. Ask the cabin."');
    S('chop_stump', 20, 39, 'up');
    for (const [x, y] of [[17, 38], [23, 41], [15, 42], [21, 43], [24, 38]] as Pt[]) m.object('node.stump', x, y);
    for (const [x, y] of [[14, 39], [18, 44], [25, 40], [16, 37]] as Pt[]) m.decor('tree.cedar.stump', x, y, { dy: -1 });
    m.object('yard.wood_pile', 22, 37);
    m.decor('tree.cedar.log', 13, 41, { dx: 8 });
    S('woodlot.edge', 27, 45, 'left');

    // ------------------------------------------------------------------ the mushroom logs (damp hollow)
    for (const [x, y] of [[19, 47], [21, 47], [23, 47]] as Pt[]) must(m, 'node.log', x, y, { inoculated: true });
    S('mushroom_logs', 22, 49, 'up');
    m.decor('decor.mushroom_ring', 25, 50);

    // ------------------------------------------------------------------ Fernbowl and the stream bend
    sign(m, 'struct.signpost', 64, 12, 'FERNBOWL · Deep. Cold. Do not swim. (Swimmers: you were warned.)');
    S('fernbowl', 63, 13, 'left');
    S('stream.bend', 38, fordTop - 1, 'down');
    let bx = 38, by = fordBot + 1;
    for (const [x, y] of [[37, fordBot + 1], [39, fordBot + 1], [37, fordBot + 2], [38, fordBot + 2]] as Pt[]) if (m.get(x, y) !== 'water') { bx = x; by = y; break; }
    S('stream.bend.2', bx, by, 'up');

    // ------------------------------------------------------------------ bramble-choked old ways, the charcoal glade
    for (const [x, y] of [[16, 31], [16, 29], [15, 27]] as Pt[]) m.object('node.bramble', x, y);
    for (const [x, y] of [[45, 64], [50, 64], [54, 62], [57, 62]] as Pt[]) m.object('node.bramble', x, y);
    oldSE.forEach((x, y) => { if (m.rng.chance(0.2)) m.object('node.bramble', x, y); });
    m.object('node.charred_stump', 64, 61);
    sign(m, 'struct.waystone', 60, 60, 'A worn dot-in-spiral on a mossy way-stone. Whatever path it marked has closed over.', undefined, { dots: 4 });
    for (const [x, y] of [[59, 65], [66, 64], [63, 66]] as Pt[]) if (tree(m, 'chestnut', x, y)) trees.set(x, y);

    // ------------------------------------------------------------------ borders: thick old wood (cliff to the north)
    const border = new Mask(W, H).rect(0, 0, 4, H).rect(W - 4, 0, 4, H).rect(0, H - 4, W, 4).subtract(open);
    thicket(m, border, () => pickWeighted(m, [['cedar', 7], ['pine', 2], ['maple', 1]]), { extra: 0.35, placed: trees });

    // ------------------------------------------------------------------ the forest itself
    const banks = brook.grow(3);
    const species = (x: number, y: number): string => {
      if (banks.has(x, y) && m.rng.chance(0.35)) return pickWeighted(m, [['birch', 3], ['maple', 2]]);
      if (x > 56 && y > 46) return pickWeighted(m, [['maple', 3], ['chestnut', 2], ['cedar', 4], ['birch', 1]]);
      return pickWeighted(m, [['cedar', 14], ['pine', 2], ['maple', 1], ['chestnut', 1]]);
    };
    const density = (x: number, y: number): number => {
      const deep = x < 30 ? 0.18 : x < 56 ? 0.08 : 0;          // the west is the deep wood
      return Math.max(0.05, Math.min(0.9, 0.22 + deep + (0.62 - grove(x, y)) * 0.9));
    };
    const knots = new Mask(W, H), nearOpen = open.grow(1);
    for (let y = 8; y < H - 4; y++) for (let x = 4; x < W - 4; x++) if (grove(x, y) < 0.28 && !nearOpen.has(x, y)) knots.set(x, y);
    thicket(m, knots, () => pickWeighted(m, [['cedar', 5], ['pine', 1]]), { open, extra: 0.15, placed: trees });
    forest(m, { x: 4, y: 5, w: W - 8, h: H - 9 }, { open, pick: species, density, spacing: 1, placed: trees });

    // ------------------------------------------------------------------ nodes and the understory
    const busy = sp.reserved.clone().union(trailN).union(trailS).union(mainE).union(trailW).union(keep);
    nodes(m, { x: 4, y: 6, w: W - 8, h: H - 10 }, busy, 1.2);
    nodes(m, { x: 12, y: 35, w: 15, h: 11 }, busy, 1.5);   // the woodlot's litter
    m.scatter(['node.rock_large', 'node.rock_mossy', 'node.rock_small'], { x: 50, y: 4, w: 16, h: 10 }, { density: 0.05, on: ['gravel', 'grass', 'grass_lush'], spacing: 1 });
    understory(m, { x: 0, y: 4, w: W, h: H - 4 }, { density: 1.25 });
    understory(m, { x: 0, y: 8, w: 32, h: 56 }, { density: 0.8 });          // ferns thicker in the deep wood
    m.scatterDecor(['decor.wildflowers.white', 'decor.wildflowers.yellow', 'decor.dandelions', 'decor.clover'], { x: 60, y: 24, w: 18, h: 14 }, { density: 0.08, on: ['grass', 'grass_lush'], sway: 1 });
    m.scatterDecor('decor.mushroom_ring', { x: 6, y: 10, w: 40, h: 50 }, { density: 0.002, on: ['grass_lush'] });
    shafts.forEach((x, y) => { if (m.isFree(x, y) && m.rng.chance(0.14)) m.decor(m.rng.pick(['decor.wildflowers.white', 'decor.wildflowers.violet', 'decor.tall_grass', 'decor.dandelions']), x, y, { sway: 1 }); });
    dressShore(m, { reeds: 0.08 });

    // ------------------------------------------------------------------ exits, spots, zones, lights
    m.spot('default', C[0], C[1], 'down');
    exit(m, ID, 'farm', 'E', 43, 3);
    exit(m, ID, 'hollow_stair', 'N', 29, 3);
    exit(m, ID, 'whisperstalk', 'S', 41, 3);
    m.spot('from.hollow_stair', 30, Math.max(foot[30]!, 5) + 1, 'down');

    m.zone('mist.deepwood', { x: 0, y: 8, w: 32, h: 56 }, { mist: 0.55 });
    m.zone('mist.fernbowl', { x: 50, y: 4, w: 16, h: 10 }, { mist: 0.35, ambience: { waterfall: 0.9 } });
    m.zone('ambience.stream', brook.bbox(3), { ambience: { stream: 0.7 } });
    m.zone('forage', { x: 4, y: 6, w: W - 8, h: H - 10 }, { forage: true });
    m.zone('woodlot', { x: 12, y: 35, w: 15, h: 11 }, { cutting: true });
    m.zone('fernbowl', bowl.bbox(1), { fish: 'river' });
    // the cabin's porch lamp glow; a faint glow-moss shimmer in the lantern ring and at the glade way
    m.light(68, 28, { radius: 40, color: [1, 0.72, 0.4], flicker: 0.15, dy: -6, on: 'dark' });
    m.light(15, 19, { radius: 34, color: [0.55, 0.9, 0.75], flicker: 0.05, on: 'dark' });
    m.light(gate[0], gate[1], { radius: 30, color: [0.6, 0.85, 1], flicker: 0.1, on: 'dark' });
  },
} satisfies MapDef;
