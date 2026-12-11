/**
 * Dev sample maps (`dev.sample`, `dev.sample_room`): a two-step terraced field with a pond, a retaining wall with
 * stone steps, a small cottage, scattered nodes, two warps and named spots. Used by the world tests and as the first
 * map for the world view. Registered through src/content/maps/dev_sample.ts.
 */
import type { MapDef } from '@/core/schema/world';

export const sampleMap: MapDef = {
  id: 'dev.sample',
  name: 'Sample Terrace',
  kind: 'outdoor',
  region: 'farm',
  width: 40,
  height: 30,
  build(m) {
    m.fill('grass');
    // upper step: lush grass, a spring-fed paddy and a cottage
    m.rect('grass_lush', 0, 0, 40, 16);
    m.path('water', [[6, 0], [7, 3], [8, 5]], 1, 0);
    m.rect('paddy', 4, 6, 9, 6);
    m.ascii([
      'WWWWWWWW',
      'WWWWWWWW',
      'WWWWDWWW',
    ], { W: 'wall_wood', D: 'floor_wood' }, 24, 6);
    m.path('path_stone', [[28, 9], [28, 12], [19, 13], [19, 15]], 1, 0);

    // the retaining wall with a stair gap in the middle
    m.rect('terrace_wall', 0, 16, 40, 2);
    m.rect('stairs_stone', 18, 16, 2, 2);

    // lower step: dirt field, pond with a sandy rim, a winding path to the west gate
    m.rect('dirt', 3, 20, 12, 7);
    m.ellipse('sand', 29, 23, 5, 4);
    m.ellipse('water_pond', 29, 23, 4, 3);
    m.path('path_stone', [[19, 18], [19, 21], [10, 24], [0, 24]], 2, 0.8);
    m.patches('grass_lush', { x: 16, y: 25, w: 24, h: 5 }, { scale: 4, threshold: 0.55, on: ['grass'] });

    // objects
    m.object('node.boulder', 34, 19);
    m.object('yard.sign', 21, 19);
    m.object('lantern.post', 17, 18);
    m.scatter([['node.rock_small', 3], ['node.weeds', 5], 'node.stump'], { x: 1, y: 19, w: 38, h: 10 }, {
      density: 0.05, on: ['grass', 'grass_lush'], spacing: 1, avoid: [{ x: 16, y: 18, w: 6, h: 4 }],
    });
    m.scatter('node.weeds', { x: 0, y: 0, w: 40, h: 16 }, { density: 0.03, on: ['grass_lush'] });

    // decor (cosmetic only)
    m.scatterDecor(['decor.flower_white', 'decor.flower_yellow', 'decor.tuft'], { x: 0, y: 0, w: 40, h: 30 }, { density: 0.05, on: ['grass', 'grass_lush'], sway: 1 });
    m.scatterDecor('decor.pebble', { x: 0, y: 18, w: 40, h: 12 }, { density: 0.15, on: ['path_stone'], layer: 'detail' });

    // features
    m.light(17, 18, { radius: 56, color: [1, 0.78, 0.45], flicker: 0.3, dy: -18 });
    m.warp({ area: { x: 28, y: 8, w: 1, h: 1 }, to: { map: 'dev.sample_room', spot: 'entry', facing: 'up' }, kind: 'door' });
    m.warp({ area: { x: 0, y: 23, w: 1, h: 3 }, to: { map: 'dev.sample', spot: 'pond' }, kind: 'walk', requires: 'dev.gate_open', lockedText: 'The gate is tied shut.' });
    m.spot('default', 19, 20, 'down');
    m.spot('house_door', 28, 9, 'down');
    m.spot('stairs_top', 19, 15, 'down');
    m.spot('west_gate', 1, 24, 'right');
    m.spot('pond', 23, 23, 'right');
    m.zone('field_lower', { x: 3, y: 20, w: 12, h: 7 }, { tillable: true });
    m.zone('paddies', { x: 4, y: 6, w: 9, h: 6 });
  },
};

export const sampleRoom: MapDef = {
  id: 'dev.sample_room',
  name: 'Sample Cottage',
  kind: 'indoor',
  width: 12,
  height: 9,
  ambient: [0.85, 0.75, 0.6],
  build(m) {
    m.fill('floor_mat');
    m.rect('wall_plaster', 0, 0, 12, 2);
    m.rect('wall_wood', 0, 0, 1, 9);
    m.rect('wall_wood', 11, 0, 1, 9);
    m.ascii(['WWWWWDWWWWWW'], { W: 'wall_wood', D: 'floor_wood' }, 0, 8);
    m.object('furn.low_table', 5, 4);
    m.light(5, 3, { radius: 48, color: [1, 0.8, 0.55], on: 'always' });
    m.warp({ area: { x: 5, y: 8, w: 1, h: 1 }, to: { map: 'dev.sample', spot: 'house_door', facing: 'down' }, kind: 'door' });
    m.spot('entry', 5, 7, 'up');
    m.spot('default', 5, 6, 'down');
  },
};
