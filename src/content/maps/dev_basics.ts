/**
 * `dev.basics` + `dev.basics_house` — showcase of the world-basics behaviours (owner: world-basics agent).
 *   ?map=dev.basics&time=1900       lantern row lighting up at dusk, houses, signs, benches, a pen with a gate,
 *                                   the four crafting stations; door into `dev.basics_house` (lamps, hearth,
 *                                   bookshelf, cushions, a sliding partition) and a shop door into `dev.sample_room`.
 * Spots: default, lanterns, signs, benches, pen, stations, door.basics_house, door.apothecary, door.hask (outdoor);
 * entry, hearth (indoor).
 */
import type { MapDef } from '@/core/schema/world';

const LANTERNS = [
  'lantern.post', 'lantern.stone_tall', 'lantern.paper_amber', 'lantern.stone_small', 'lantern.hanging_pole',
  'lantern.paper_red', 'lantern.string_post', 'lantern.paper_blue', 'lantern.floor_lamp', 'lantern.paper_green',
  'lantern.candle_cluster', 'struct.bridge_post',
];

export const devBasics: MapDef = {
  id: 'dev.basics',
  name: 'Lamplight Lane',
  kind: 'outdoor',
  region: 'village',
  width: 40,
  height: 26,
  build(m) {
    m.fill('grass');
    m.patches('grass_lush', { x: 0, y: 0, w: 40, h: 26 }, { scale: 5, threshold: 0.6 });
    // the lane and the garden paths
    m.rect('path_stone', 0, 12, 40, 2);
    m.path('path_stone', [[5, 9], [5, 11]], 1, 0);
    m.path('path_stone', [[13, 9], [13, 11]], 1, 0);
    m.path('path_stone', [[20, 9], [20, 11]], 1, 0);
    m.rect('dirt', 2, 19, 15, 4);
    m.rect('gravel', 7, 15, 10, 2);

    // three buildings: a cottage (door -> dev.basics_house), a shop (hours), a villager's home (home hours)
    m.object('build.house_e', 4, 6);                       // 4x3, door [1,2] -> (5,8)
    m.warp({ area: { x: 5, y: 9, w: 1, h: 1 }, to: { map: 'dev.basics_house', spot: 'entry' }, kind: 'door' });
    m.spot('door.basics_house', 5, 9, 'down');
    m.object('build.apothecary', 11, 5);                   // 5x4, door [2,3] -> (13,8), shop 'apothecary'
    m.warp({ area: { x: 13, y: 9, w: 1, h: 1 }, to: { map: 'dev.sample_room', spot: 'entry' }, kind: 'door' });
    m.spot('door.apothecary', 13, 9, 'down');
    m.object('build.house_a', 18, 5);                      // 5x4, door [2,3] -> (20,8), a villager's home
    m.warp({ area: { x: 20, y: 9, w: 1, h: 1 }, to: { map: 'dev.basics_house', spot: 'entry' }, kind: 'door' });
    m.spot('door.hask', 20, 9, 'down');

    // the lantern row along the lane (lights up lamp by lamp at dusk)
    LANTERNS.forEach((id, i) => { m.object(id, 3 + i * 3, 11); });

    // signs: painted text, a writable yard sign, a lore stone, a waystone
    m.object('struct.signpost', 8, 15, { text: '{b}Lamplight Lane{/b}\nNorth: the cottage. East: the paddock. South: the work yard.' });
    m.object('yard.sign', 10, 15, { text: 'Fresh eggs tomorrow. Probably.' });
    m.object('struct.marker_nine', 12, 15, { lore: 'inscription_footstone' });
    m.object('struct.waystone', 14, 15, { dots: 4 });

    // benches (two seats each) and a picnic mat
    m.object('struct.bench_wood', 18, 15);
    m.object('yard.bench', 21, 15);
    m.object('struct.bench_stone', 24, 15);

    // a fenced paddock with a gate on its north side (auto-closes after an hour)
    const px = 28, py = 15, pw = 10, ph = 8;
    for (let x = px; x < px + pw; x++) {
      if (x === px + 4) m.object('gate.wood', x, py, { open: false, autoClose: 60 });
      else m.object('fence.wood', x, py);
      m.object('fence.wood', x, py + ph - 1);
    }
    for (let y = py + 1; y < py + ph - 1; y++) { m.object('fence.wood', px, y); m.object('fence.wood', px + pw - 1, y); }
    m.object('gate.bamboo', px + pw - 1, py + 3, { open: true });
    m.object('yard.hay_bale', px + 2, py + 3);
    m.object('yard.water_trough', px + 5, py + 5);

    // the work yard: the four crafting stations
    m.object('furn.workbench', 3, 20);
    m.object('furn.stove', 7, 20);
    m.object('furn.tea_table', 11, 20);
    m.object('yard.campfire', 15, 20);
    m.object('yard.wood_pile', 2, 22);
    m.object('yard.barrel', 16, 22);

    m.scatterDecor(['decor.flower_white', 'decor.flower_yellow', 'decor.tuft'], { x: 0, y: 0, w: 40, h: 26 }, { density: 0.05, on: ['grass', 'grass_lush'], sway: 1 });

    m.spot('default', 20, 13, 'down');
    m.spot('lanterns', 17, 13, 'up');
    m.spot('signs', 11, 16, 'up');
    m.spot('benches', 22, 17, 'up');
    m.spot('pen', 32, 14, 'down');
    m.spot('stations', 9, 21, 'up');
  },
};

export const devBasicsHouse: MapDef = {
  id: 'dev.basics_house',
  name: 'Lamplight Cottage',
  kind: 'indoor',
  width: 14,
  height: 11,
  ambient: [0.9, 0.8, 0.68],
  build(m) {
    m.fill('void');
    m.rect('wall_wood', 0, 0, 14, 11);
    m.rect('floor_wood', 1, 3, 12, 7);
    m.rect('floor_mat', 7, 5, 5, 4);
    m.set(6, 10, 'floor_wood');                            // the doorway in the south wall
    m.object('furn.entry_mat_small', 6, 9);

    m.object('furn.bookshelf', 1, 3);
    m.object('furn.lamp_paper', 3, 3);
    m.object('furn.stove', 10, 3);
    m.object('furn.candle_stand', 12, 3);
    m.object('furn.hearth_pit', 8, 6);
    m.object('furn.cushion_red', 7, 6);
    m.object('furn.cushion_indigo', 10, 7);
    m.object('furn.tea_table', 2, 6);
    m.object('furn.cushion_green', 2, 7);
    m.object('furn.cushion_gold', 3, 7);
    m.object('furn.lantern_hanging', 5, 6);
    m.object('furn.paper_screen', 11, 9);
    m.object('furn.bench', 1, 9);

    m.warp({ area: { x: 6, y: 10, w: 1, h: 1 }, to: { map: 'dev.basics', spot: 'door.basics_house' }, kind: 'walk' });
    m.spot('entry', 6, 9, 'up');
    m.spot('default', 6, 8, 'up');
    m.spot('hearth', 7, 8, 'up');
  },
};

export default [devBasics, devBasicsHouse] satisfies MapDef[];
