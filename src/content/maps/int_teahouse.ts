/**
 * The Kettle & Crane (int.teahouse) — Madam Ysolde's teahouse. Owner: map-interiors-a.
 *
 *   back rooms (north, through sliding doors): drying room · Ysolde's room + study · Wren's room + workbench
 *   window bay (north-east): raised reed mats, table 3 under the long window, the framed founding ledger
 *   hall: tea-chest wall and tasting counter with kettles on braziers (west) · sunken kettle hearth (centre) ·
 *         the display alcove with a scroll and the season's branch · reed-mat platforms with low tables (east) ·
 *         Ysolde's grading table by the counter.
 */
import type { MapDef } from '@/core/schema';
import { plan, room, TER } from './_lib/interiors_a/kit';

//          x: 0         1         2
//             012345678901234567890123
const ROWS = [
  '########################',
  '########################',
  '########################',
  '#.....#mmmmm#mmmm#mmmmm#', // 3 back rooms + bay
  '#.....#mmmmm#mmmm#mmmmm#',
  '#.....#mmmmm#mmmm#mmmmm#',
  '#.....#mmmmm#mmmm#mmmmm#',
  '####.####.####.###mmmmm#', // 7 partition (doors at x4, x9, x14)
  '####.####.####.###mmmmm#',
  '####.####.####.###mmmmm#',
  '#.................mmmmm#', // 10 hall
  '#.................mmmmm#',
  '#...........mmmmmmmmmmm#',
  '#...........mmmmmmmmmmm#',
  '#...........mmmmmmmmmmm#',
  '#...........mmmmmmmmmmm#',
  '#...........mmmmmmmmmmm#',
  '########################',
];

export default {
  id: 'int.teahouse', name: 'The Kettle & Crane', kind: 'indoor', region: 'village', width: 24, height: 18,
  ambient: [0.92, 0.85, 0.76], music: 'teahouse', ambience: ['fire'],
  build(m) {
    plan(m, ROWS, TER.plaster, TER.wood);
    const r = room(m);

    // ── drying room (Wren's withering racks: herbs and leaf trays hung overhead, chests below)
    r.put('tea_chest', 1, 3); r.put('tea_chest', 2, 3); r.put('sacks', 3, 3); r.put('basket', 5, 3);
    r.put('hanging_herbs', 1, 5); r.put('hanging_herbs', 4, 4);
    r.put('crate_stack', 5, 6); r.put('sack', 1, 6);
    r.window(2, 2); r.wallLantern(4, 2, 48);
    r.spot('drying.room', 2, 4, 'up');
    r.put('door_sliding', 4, 9);

    // ── Ysolde's room and study (the "Progress" drawer lives in this desk)
    r.put('bed', 7, 3); r.spot('ysolde.bed', 7, 4, 'down');
    r.put('lamp_paper', 8, 3);
    r.put('desk', 10, 3); r.seat('ysolde.study', 'cushion_plum', 10, 4, 'up');
    r.put('plant_camellia', 11, 6); r.put('rug_small', 7, 6);
    r.wall('scroll_crane', 9, 2); r.window(11, 2);
    r.put('door_sliding', 9, 9);

    // ── Wren's room: bed, the workbench where she re-blends rejected leaf, her notebook shelf
    r.put('workbench', 13, 3); r.put('lantern_table', 15, 3);
    r.put('bed', 16, 3); r.spot('wren.bed', 16, 4, 'down');
    r.put('cushion_green', 13, 4); r.put('bookshelf_small', 13, 6, { text: 'Wren\'s notebooks, every spine dated. One is labelled "Things She Said Were Adequate".' });
    r.wall('scroll_brush', 14, 2);
    r.put('door_sliding', 14, 9);

    // ── window bay over the Kettle: table 3, the framed founding ledger
    r.window(19, 2, 'window_wide'); r.window(22, 2, 'window_round');
    r.put('bonsai_pine', 18, 3); r.put('bookshelf_small', 22, 3, { lore: 'kettle_crane_ledger' });
    r.put('low_table', 19, 5); r.seat('table.3', 'cushion_indigo', 19, 6, 'up'); r.put('cushion_red', 21, 5);
    r.put('cushion_gold', 20, 4);
    r.put('lantern_hanging', 20, 8); r.put('plant_bamboo', 22, 8); r.put('tea_chest', 22, 10); r.put('tea_chest', 22, 11);
    r.put('cushion_green', 19, 9); r.put('side_table', 20, 9);

    // ── tea wall + tasting counter (keepers behind, guests in front)
    r.put('shelf_teaware', 1, 10); r.put('tea_chest', 3, 10); r.put('tea_chest', 5, 10); r.put('shelf_jars', 6, 10);
    r.put('kettle_brazier', 1, 11); r.put('kettle_brazier', 2, 11);
    r.counter(1, 12, 6, 'tasting_counter');
    r.spot('counter', 4, 11, 'down'); r.spot('counter.2', 5, 11, 'down');
    r.shop('teahouse', 1, 13, 6, 1);
    r.wall('scroll_lantern', 3, 9); r.wallLantern(7, 9, 56);

    // ── Ysolde's grading table (the nine-cup tray) by the counter
    r.put('tea_table', 3, 15); r.seat('tasting.table.head', 'cushion_red', 2, 15, 'right');
    r.seat('tasting.table', 'cushion_green', 5, 15, 'left');
    r.put('scales', 1, 15); r.put('plant_fern', 1, 16); r.put('umbrella_stand', 7, 16);

    // ── the sunken kettle hearth
    r.put('hearth_pit', 9, 11);
    r.seat('kettle.hearth', 'cushion_indigo', 8, 12, 'right'); r.seat('kettle.hearth.2', 'cushion_gold', 11, 12, 'left');
    r.put('cushion_plum', 10, 13);

    // ── display alcove: scroll, seasonal branch, pine, a candle — and the painted legend
    r.wall('scroll_mountain', 15, 9); r.put('vase_branches', 15, 10); r.put('candle_stand', 16, 10);
    r.put('bookshelf_small', 12, 10, { lore: 'legend_pekoe_and_the_bitter_bush' }); r.put('lamp_square', 17, 10);

    // ── reed-mat platforms: tables 1 and 2, a third for parties, paper screens
    r.put('low_table', 13, 13); r.seat('table.1', 'cushion_red', 13, 14, 'up'); r.put('cushion_gold', 14, 14);
    r.put('low_table', 17, 13); r.seat('table.2', 'cushion_indigo', 17, 14, 'up'); r.put('cushion_green', 18, 14);
    r.put('low_table', 20, 12); r.put('cushion_plum', 20, 13); r.put('cushion_red', 22, 12);
    r.put('folding_screen', 20, 15); r.put('bonsai_maple', 22, 16); r.put('vase_tall', 12, 16);
    r.put('lantern_hanging_red', 16, 12); r.put('lantern_hanging', 6, 14);

    r.exit(9, 16, { map: 'kettlewick', spot: 'door.teahouse' });
  },
} satisfies MapDef;
