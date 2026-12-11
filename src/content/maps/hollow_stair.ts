/**
 * `hollow_stair` — the Hollow Stair mouth on Stonebrow (owner: map-wilds-b). 56×52, region 'depths'.
 *
 * A quarry-like cirque: cliffs all round a bowl of gravel and tough grass, worked for a thousand years. The Stair
 * Mouth is cut into the north face (build.mine_mouth, door → `depths:1` spot `entry`), Dolm's niche (the Stone
 * Lantern) beside it, the Delvers' lantern rack on the other side. The Delvers' Lodge stands on the west shelf.
 * A plank tramway runs from the mouth to the spoil heaps (E/SE); a brook falls from the NW rim and is turned by the
 * rusted Hollen sluice into the Stair.
 *   exits: N (x27-29) → high_pasture · S (x27-29) → cedarhush
 * README: src/content/maps/README_wilds_b.md
 */
import type { MapDef } from '@/core/schema/world';
import { Mask, noiseField, trailMask, blobPoly, type Pt } from './_lib/wilds_b/grid';
import { tree } from './_lib/wilds_b/flora';
import { building, exit } from './_lib/wilds_b/poi';
import { stream } from './_lib/wilds_b/water';
import { Kit, R, greatLanternAt, sign, sprinkle, windGrass } from './_lib/wilds_b/kit';

const ID = 'hollow_stair';
const W = 56, H = 52;

export default {
  id: ID,
  name: 'Hollow Stair',
  kind: 'outdoor',
  region: 'depths',
  width: W,
  height: H,
  ambience: ['wind'],
  build(m) {
    const k = new Kit(m, ID);
    const { L, open } = k;
    m.spot('default', 28, 26, 'up');
    const n = noiseField(L, 11);

    // ------------------------------------------------------------------ the cirque: cliff everywhere, a bowl carved out
    m.fill('cliff');
    const bowl = new Mask(W, H).poly(blobPoly(L, 28, 28, 23, 19, { rough: 0.08, harmonics: 3 }));
    bowl.rect(5, 11, 46, 30);                      // the flat quarry floor
    bowl.rect(6, 11, 44, 1);
    bowl.forEach((x, y) => m.set(x, y, n(x, y) > 0.6 ? 'grass' : n(x, y) > 0.4 ? 'dirt' : 'gravel'));
    // the north face is dressed straight (y ≤ 10 stays rock) except the exit cut
    m.rect('cliff', 0, 0, W, 11);
    // exits: cuttings through the rim with steps
    m.rect('dirt', 27, 0, 3, 11); m.rect('stairs_stone', 27, 2, 3, 4);
    m.rect('dirt', 27, 44, 3, 8); m.rect('stairs_stone', 27, 46, 3, 3);
    exit(m, ID, 'high_pasture', 'N', 27, 3);
    exit(m, ID, 'cedarhush', 'S', 27, 3);
    k.keep(26, 0, 5, 13); k.keep(26, 40, 5, 12);

    // ------------------------------------------------------------------ the brook and the Hollen sluice
    m.rect('gravel', 12, 6, 16, 5);
    const brook = stream(L, [[14, 0], [15, 5], [19, 8], [24, 9], [30, 9], [32, 8]], 2, 0.3, 'water');
    open.union(brook.grow(1));
    m.set(27, 9, 'bridge_wood'); m.set(28, 9, 'bridge_wood'); m.set(29, 9, 'bridge_wood');
    m.set(27, 8, 'bridge_wood'); m.set(28, 8, 'bridge_wood'); m.set(29, 8, 'bridge_wood');
    sign(m, 'struct.marker_nine', 24, 11, 'A rusted Hollen gate, frozen half-open, turning the brook down into the Stair. Cut in the lintel: «Water first. Then us.»');
    k.spot('stair_sluice', 23, 11, 'right');

    // ------------------------------------------------------------------ the Stair Mouth, Dolm's niche, the lantern rack
    m.rect('gravel', 30, 7, 15, 5);
    m.rect('cliff', 30, 7, 4, 4);
    m.rect('cliff', 39, 7, 6, 2); m.rect('cliff', 43, 9, 2, 2);
    const mx = 34, my = 7;
    m.rect('dirt', mx, my, 5, 4);
    k.put('build.mine_mouth', mx, my, undefined, 5, 4);
    const front: Pt = [mx + 2, my + 4];
    m.warp({ area: R(front[0], front[1], 1, 1), to: { map: 'depths:1', spot: 'entry', facing: 'down' }, kind: 'door' });
    m.rect('path_stone', mx, my + 4, 5, 2);
    k.spot('mine.mouth', front[0], front[1], 'up', 0);
    k.spot('mine.mouth.edge', front[0], front[1] + 1, 'up', 0);
    k.spot('stair_arch', front[0] - 2, front[1] + 1, 'up', 0);
    k.spot('boon.stone', front[0], front[1] + 3, 'up');
    sign(m, 'struct.signpost', mx - 1, my + 5, 'Over the keystone of the arch, a carved spiral. Under it: «Go down slowly. Come up slower.»');
    // Dolm's niche: the Stone Lantern cut into the cliff east of the arch, three chosen stones at its foot
    greatLanternAt(k, 'stone', [40, 9], [40, 10], [41, 11], '«Take one, leave one.»', [3, 1]);
    m.decor('decor.pebbles.c', 43, 10, { layer: 'detail' });
    // the Delvers' lantern rack west of the arch (choose a waypoint floor)
    k.put('depths.lantern_rack', 31, 11, undefined, 2, 1);
    k.spot('lantern_rack', 31, 12, 'up', 0);
    k.lamp('lantern.stone_tall', 33, 11);
    k.lamp('lantern.stone_tall', 39, 12);
    k.keep(30, 6, 16, 9);

    // ------------------------------------------------------------------ the Delvers' Lodge (west shelf)
    m.rect('dirt', 6, 13, 14, 8);
    const door = building(m, 'build.lodge', 8, 14, [2, 3], 'lodge');   // door (10,17) → front (10,18)
    m.rect('path_plank', 6, 18, 11, 1);
    k.put('struct.bench_wood', 14, 18, undefined, 2, 1);
    k.spot('lodge.porch', 14, 19, 'up');
    k.put('furn.chair', 7, 18, { fixed: true, text: "Garrick's rocking chair. The seat is polished by forty years of tales." });
    k.spot('lodge.porch.chair', 8, 18, 'down', 0);
    k.spot('lodge.door', door[0] + 1, door[1] + 1, 'up');
    k.spot('lodge_bed', door[0], door[1] + 2, 'up');
    sign(m, 'struct.signpost', 17, 17, "DELVERS' LODGE · G. Stonehand · Gear · Beds · Tales (Free, Unasked)", 'delvers_guild_rules');
    k.spot('lodge_sign', 17, 18, 'up');
    k.put('yard.sign', 5, 18, { text: 'DEEPEST: G. STONEHAND — 50 (1158), AT THE DEEP DOOR · Write your name if you beat it (you won\'t)' });
    k.spot('tally_board', 5, 19, 'up');
    k.lamp('lantern.hanging_pole', 16, 18);
    k.maybe('yard.tool_rack', 15, 14); k.maybe('yard.wood_pile', 16, 14); k.maybe('yard.barrel', 7, 13);
    k.keep(5, 12, 15, 10);

    // ------------------------------------------------------------------ the tramway, carts, tool racks
    const tram: Pt[] = [];
    for (let y = 15; y <= 25; y++) tram.push([36, y]);
    for (let x = 37; x <= 45; x++) tram.push([x, 25]);
    for (let y = 26; y <= 31; y++) tram.push([45, y]);
    for (const [x, y] of tram) { m.set(x, y, 'gravel'); k.maybe('path.plank', x, y); }
    k.put('yard.cart', 37, 20, { text: 'An ore cart, iron-bound, its axle long since rusted.' }, 2, 1);
    k.put('yard.cart', 46, 29, undefined, 2, 1);
    k.maybe('yard.tool_rack', 33, 15); k.maybe('yard.crate_stack', 38, 15); k.maybe('yard.barrel', 39, 16);

    // ------------------------------------------------------------------ paths across the floor
    const paths: Pt[][] = [
      [[28, 10], [28, 18], [24, 21], [16, 20], [12, 19]],
      [[28, 18], [32, 15], [36, 13]],
      [[24, 21], [26, 32], [28, 40], [28, 44]],
    ];
    for (const p of paths) { const t = trailMask(L, p, 2, 0.4); t.forEach((x, y) => { if (m.get(x, y) !== 'cliff' && m.get(x, y) !== 'water' && m.get(x, y) !== 'bridge_wood' && m.get(x, y) !== 'path_stone') m.set(x, y, 'dirt'); }); open.union(t); }

    // ------------------------------------------------------------------ spoil heaps (stone and the odd gem)
    for (const [cx, cy, rx, ry] of [[46, 35, 4, 3], [40, 40, 3.5, 2.5], [12, 33, 4, 3], [48, 20, 3, 2.5]] as [number, number, number, number][]) {
      const heap = new Mask(W, H).poly(blobPoly(L, cx, cy, rx, ry, { rough: 0.2 }));
      heap.forEach((x, y) => { if (m.get(x, y) !== 'cliff') m.set(x, y, 'gravel'); });
      sprinkle(m, heap.bbox(0), open, Math.round(rx * ry * 2), ['gravel'], [['node.rock_small', 4], ['node.rock_large', 3], ['node.clay_deposit', 1], ['node.boulder', 1]]);
    }

    // a worked quarry bench in the east: a cut face two rows high with steps down
    for (let x = 34; x <= 52; x++) if (m.get(x, 33) !== 'cliff' && !open.has(x, 33)) m.rect('cliff', x, 32, 1, 2);
    m.rect('stairs_stone', 41, 32, 2, 2);
    // ------------------------------------------------------------------ trees on the rim shelves, dressing
    for (const [x, y, t] of [[7, 24, 'pine'], [9, 28, 'birch'], [8, 38, 'pine'], [20, 40, 'pine'], [36, 40, 'cedar'], [49, 26, 'pine'], [21, 13, 'birch'], [47, 14, 'pine'], [17, 36, 'cedar']] as [number, number, string][]) {
      if (!open.has(x, y) && tree(m, t, x, y)) k.trees.set(x, y);
    }
    windGrass(m, R(3, 11, 50, 35), ['grass'], 0.8);
    m.scatterDecor(['decor.pebbles.a', 'decor.pebbles.b', 'decor.pebbles.c'], R(0, 0, W, H), { density: 0.07, on: ['gravel', 'dirt'], layer: 'detail' });
    m.scatterDecor(['decor.moss_patch', 'decor.fern'], R(0, 0, W, H), { density: 0.04, on: ['grass'] });
    sprinkle(m, R(4, 12, 48, 32), open, 10, ['grass', 'dirt'], [['node.weeds', 3], ['node.rock_small', 3], ['node.twig', 1]]);

    // ------------------------------------------------------------------ zones
    m.zone('ambience.stair', R(28, 5, 18, 10), { ambience: { 'cave.drips': 0.8, wind: 0.3 } });
    m.zone('ambience.stream', R(10, 0, 24, 12), { ambience: { stream: 0.7 } });
    m.zone('mist.bowl', R(3, 11, 50, 34), { mist: 0.25 });
    m.zone('regrow', R(4, 12, 48, 32));
  },
} satisfies MapDef;
