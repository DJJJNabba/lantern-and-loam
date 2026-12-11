/**
 * `dev.view` — world-view showcase (owner: worldview). 48x40, three terraces:
 *  - top: cedar windbreak, the farmhouse (door warp -> `dev.interior`), a clipped hedge, lanterns + a lantern string,
 *    a well and a hot spring in a gravel rim;
 *  - a 3-row dry-stone wall cut by 3-row stone stairs;
 *  - middle: a fenced field (open gate, flowing flumes, a closed flume gate, a drip head, a scarecrow), machines
 *    (working / done / idle), a pond with deep water, lily pads and reeds, a north-south plank bridge, a paddy,
 *    a campfire and a bench;
 *  - a 2-row terrace wall with stairs next to a 3-row cliff;
 *  - bottom: an orchard (fruit trees bearing, a young tree), a stream with an east-west bridge, nodes, yard props.
 * Every object is a real ObjectDef; things whose def is missing are skipped (cosmetic decor only for decor art).
 *   ?map=dev.view   npx vite-node tools/map-preview.ts -- dev.view --out .scratch/<you>/dev_view.png --spots
 */
import type { Json } from '@/core/types';
import type { MapBuildCtx, MapBuilder } from '@/core/world';
import type { MapDef } from '@/core/schema/world';

/** Place an object if its def exists (returns false otherwise or when blocked). */
function obj(m: MapBuilder, ctx: MapBuildCtx, id: string, tx: number, ty: number, state?: Record<string, Json>): boolean {
  if (!ctx.game?.content?.objects?.has(id)) return false;
  return m.object(id, tx, ty, state);
}

export default {
  id: 'dev.view',
  name: 'Worldview Showcase',
  kind: 'outdoor',
  region: 'farm',
  width: 48,
  height: 40,
  build(m, ctx) {
    const o = (id: string, x: number, y: number, s?: Record<string, Json>): boolean => obj(m, ctx, id, x, y, s);
    // ---------------------------------------------------------------- ground
    m.fill('grass');
    m.rect('grass_lush', 0, 0, 48, 13);
    m.patches('grass_lush', { x: 0, y: 30, w: 48, h: 10 }, { scale: 5, threshold: 0.6, on: ['grass'] });
    // top terrace: yard in front of the farmhouse, hot spring in a gravel rim
    m.rect('dirt', 17, 10, 11, 3);
    m.ellipse('gravel', 40, 7, 6, 4);
    m.ellipse('water_spring', 40, 7, 4, 2);
    // middle terrace: field, pond (sand rim, deep centre), paddy
    m.rect('dirt', 4, 18, 10, 6);
    m.rect('mud', 5, 22, 3, 1);
    m.ellipse('sand', 34, 21, 8, 5);
    m.ellipse('water_pond', 34, 21, 7, 4);
    m.ellipse('deep_water', 35, 21, 3, 1);
    m.rect('paddy', 43, 17, 4, 4);
    // bottom: stream (north-south) through the meadow, gravel bar
    m.path('water', [[40, 30], [41, 34], [40, 39]], 2, 0.3);
    m.patches('gravel', { x: 36, y: 31, w: 4, h: 8 }, { scale: 3, threshold: 0.55, on: ['grass', 'grass_lush'] });
    // paths
    m.path('path_stone', [[22, 10], [22, 13]], 2, 0);
    m.path('path_stone', [[22, 16], [22, 19], [28, 20], [31, 21]], 2, 0.4);
    m.path('dirt', [[11, 31], [12, 34], [22, 35], [36, 35]], 2, 0.5);
    m.path('path_cobble', [[22, 36], [22, 39]], 2, 0);
    // walls and crossings last
    m.rect('hedge', 2, 8, 9, 2);
    m.rect('terrace_wall', 0, 13, 48, 3);
    m.rect('stairs_stone', 22, 13, 2, 3);
    m.rect('terrace_wall', 0, 28, 31, 2);
    m.rect('stairs_stone', 10, 28, 2, 2);
    m.rect('cliff', 31, 27, 17, 3);
    m.rect('bridge_wood_ns', 33, 16, 2, 11);
    m.rect('bridge_wood', 38, 34, 5, 2);

    // ---------------------------------------------------------------- top terrace
    for (const [x, y] of [[2, 3], [6, 2], [11, 4], [15, 2], [29, 3], [34, 2], [45, 3]] as const) o('tree.cedar', x, y);
    o('tree.pine', 13, 6);
    o('build.farmhouse', 19, 5);
    o('lantern.stone_tall', 17, 11); o('lantern.stone_tall', 27, 11);
    o('lantern.paper_red', 18, 9);
    for (let x = 28; x <= 31; x++) o('struct.lantern_string', x, 9);
    o('yard.well', 31, 11);
    o('struct.spring_rocks', 44, 9);
    o('yard.flower_box', 26, 9);
    o('yard.bench', 12, 11);

    // ---------------------------------------------------------------- middle terrace
    // fenced field with an open gate, flowing flumes, a closed flume gate and a drip head
    for (let x = 3; x <= 14; x++) { o('fence.wood', x, 17); if (x !== 8) o(x === 9 ? 'gate.wood' : 'fence.wood', x, 24, x === 9 ? { open: true } : undefined); }
    for (let y = 18; y <= 23; y++) { o('fence.wood', 3, y); o('fence.wood', 14, y); }
    o('gate.wood', 8, 24, { open: false });
    for (let x = 4; x <= 10; x++) o('farm.flume', x, 19, { flowing: true });
    o('farm.flume_gate', 11, 19, { open: false });
    o('farm.flume', 12, 19);
    o('farm.drip_head', 7, 20, { flowing: true });
    o('yard.scarecrow_post', 11, 22);
    // machines: working, done, idle
    o('machine.furnace', 16, 17, { input: { id: 'copper_ore', qty: 5 }, startedAt: 0, doneAt: 999999 });
    o('machine.preserves_pot', 17, 17, { input: { id: 'plum', qty: 1 }, ready: true });
    o('machine.pickling_crock', 18, 17);
    o('yard.compost_bin', 19, 17, { input: { id: 'weeds', qty: 1 } });
    o('yard.shipping_crate', 25, 17);
    // pond life
    o('node.reed_bed', 28, 19); o('node.reed_bed', 40, 23);
    // campfire and bench by the path
    o('yard.campfire', 27, 25);
    o('struct.bench_wood', 25, 25);
    o('yard.wind_chime', 30, 17);
    o('tree.maple', 44, 23); o('tree.birch', 2, 25);

    // ---------------------------------------------------------------- bottom meadow
    o('tree.persimmon', 4, 33, { fruit: 3 });
    o('tree.plum', 8, 36, { stage: 2 });
    o('tree.hill_pear', 15, 37, { fruit: 1 });
    o('tree.chestnut', 28, 36);
    o('tree.bamboo', 46, 37);
    o('node.boulder', 17, 31);
    for (const [x, y] of [[26, 31], [33, 38], [44, 31]] as const) o('node.rock_mossy', x, y);
    for (const [x, y] of [[13, 32], [24, 38], [31, 31]] as const) o('node.brush', x, y);
    o('node.bramble', 45, 33);
    o('node.log', 30, 33);
    o('yard.bird_bath', 19, 33);
    o('yard.trellis_arch', 21, 31);
    o('yard.picnic_mat', 24, 32);
    for (let x = 33; x <= 36; x++) o('fence.rope', x, 32);
    m.scatter([['node.weeds', 4], ['node.twig', 1], ['node.rock_small', 1]], { x: 0, y: 30, w: 36, h: 10 }, {
      density: 0.02, on: ['grass', 'grass_lush'], spacing: 1, avoid: [{ x: 8, y: 30, w: 30, h: 10 }],
    });

    // ---------------------------------------------------------------- decor
    const flowers = ['decor.wildflowers.pink', 'decor.wildflowers.yellow', 'decor.wildflowers.white', 'decor.wildflowers.violet', 'decor.wildflowers.blue', 'decor.dandelions'];
    m.scatterDecor(['decor.tuft.a', 'decor.tuft.b', 'decor.tuft.c', 'decor.tuft.a'], { x: 0, y: 0, w: 48, h: 40 }, { density: 0.05, on: ['grass', 'grass_lush'] });
    m.scatterDecor(flowers, { x: 0, y: 30, w: 48, h: 10 }, { density: 0.035, on: ['grass', 'grass_lush'] });
    m.scatterDecor(['decor.clover', 'decor.moss_patch'], { x: 0, y: 0, w: 48, h: 13 }, { density: 0.015, on: ['grass_lush'], layer: 'detail' });
    m.scatterDecor(['decor.pebbles.a', 'decor.pebbles.b', 'decor.pebbles.c'], { x: 0, y: 0, w: 48, h: 40 }, { density: 0.12, on: ['gravel'] });
    for (const [x, y] of [[5, 12], [9, 11], [15, 26], [19, 26], [3, 38], [42, 26]] as const) m.decor('decor.tall_grass', x, y);
    for (const [x, y] of [[27, 22], [41, 20], [29, 24]] as const) m.decor('decor.cattails', x, y);
    for (const [x, y] of [[30, 18], [39, 24]] as const) m.decor('decor.reeds', x, y);
    for (const [x, y, f] of [[31, 21, 0], [37, 19, 1], [38, 23, 0]] as const) m.decor(f ? 'decor.lily_pads.flower' : 'decor.lily_pads', x, y, { layer: 'detail' });
    m.decor('decor.mushroom_ring', 6, 31);
    m.decor('decor.fern', 1, 31); m.decor('decor.fern', 46, 30);
    m.decor('decor.shrub.round', 16, 11); m.decor('decor.shrub.flowering', 36, 11);
    m.decor('decor.stepping_stones', 41, 37, { layer: 'detail' });
    m.decor('decor.twigs', 12, 38, { layer: 'detail' });
    m.decor('decor.puddle', 6, 22, { layer: 'detail' });

    // ---------------------------------------------------------------- features
    m.light(22, 11, { radius: 40, color: [1, 0.74, 0.42], flicker: 0.2, dy: -6 }); // porch glow
    m.warp({ area: { x: 22, y: 10, w: 1, h: 1 }, to: { map: 'dev.interior', spot: 'entry' }, kind: 'door' });
    m.spot('door.farmhouse', 22, 10, 'down');
    m.spot('default', 22, 18, 'down');
    m.spot('porch', 22, 11, 'down');
    m.spot('behind', 22, 5, 'up'); // under the farmhouse eaves (silhouette check; the footprint is solid)
    m.spot('spring', 37, 10, 'up');
    m.spot('bridge', 33, 21, 'down');
    m.spot('field', 8, 21, 'down');
    m.spot('lower', 20, 35, 'up');
    m.spot('orchard', 7, 34, 'down');
    m.zone('pond', { x: 26, y: 16, w: 16, h: 10 }, { fish: 'pond' });
    m.zone('field', { x: 4, y: 18, w: 10, h: 6 }, { tillable: true });
    m.zone('spring', { x: 34, y: 3, w: 12, h: 8 }, { ambience: { stream: 0.4 } });
    m.zone('mist.meadow', { x: 0, y: 30, w: 16, h: 10 }, { mist: 0.6 });
  },
} satisfies MapDef;
