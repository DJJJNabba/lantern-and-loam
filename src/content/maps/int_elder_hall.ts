/**
 * Elder Hall (int.elder_hall) — the village meeting hall, Elder Oriel's seat. Owner: map-interiors-a.
 * The long council table with benches, the records shelves (the village copy of the Lantern Ledger), the rite
 * calendar and the painted map of the nine steps on the north wall, the bench along the wall, the chess table, and
 * Oriel's screened office nook.
 */
import type { MapDef } from '@/core/schema';
import { plan, room, TER } from './_lib/interiors_a/kit';

//             x: 0123456789012345678901
const ROWS = [
  '######################',
  '######################',
  '######################',
  '#....................#', // 3
  '#....................#',
  '#....................#',
  '#....................#', // 6
  '#....................#',
  '#....................#',
  '#....................#', // 9
  '#....................#',
  '#....................#',
  '#....................#', // 12
  '######################',
];

export default {
  id: 'int.elder_hall', name: 'Elder Hall', kind: 'indoor', region: 'village', width: 22, height: 14,
  ambient: [0.92, 0.87, 0.78], music: 'hall', ambience: [],
  build(m) {
    plan(m, ROWS, TER.timber, TER.wood);
    const r = room(m);

    // ── records: the low shelf (Juno's) and the high shelf with the Ledger copy
    r.put('bookshelf_small', 1, 3, { lore: 'almanac_village_proverbs' }); r.put('bookshelf_small', 2, 3, { lore: 'almanac_mist_sayings' });
    r.spot('records.shelf', 1, 4, 'up');
    r.put('bookshelf', 3, 3, { lore: 'lantern_ledger_last_pages' }); r.spot('records.shelf.2', 3, 4, 'up');

    // ── the north wall: rite calendar, the painted map of the nine steps, lanterns
    r.wall('scroll_lantern', 6, 2, 1); r.wall('scroll_mountain', 8, 2); r.wall('scroll_crane', 9, 2); r.wall('scroll_brush', 10, 2);
    r.wallLantern(7, 2, 56); r.wallLantern(11, 2, 56); r.window(5, 2);
    r.put('bench', 13, 3); r.spot('hall.bench', 13, 3, 'down'); r.put('vase_tall', 15, 3);
    r.window(14, 2);

    // ── the long council table
    r.row('inn_table', 6, 7, 3, 2);
    r.row('bench', 6, 6, 3, 2); r.row('bench', 6, 8, 3, 2);
    r.put('chair', 5, 7); r.put('chair', 12, 7);
    r.put('lantern_hanging', 7, 5); r.put('lantern_hanging', 10, 5); r.put('lantern_hanging', 8, 10);

    // ── Oriel's office nook (north-east, behind screens)
    r.put('clock_tall', 16, 3); r.put('desk', 18, 4); r.seat('reeve.desk', 'chair', 18, 3, 'down');
    r.spot('reeve.desk.front', 18, 5, 'up'); r.put('lamp_square', 17, 3);
    r.put('folding_screen', 15, 6); r.put('folding_screen', 19, 6); r.window(19, 2);

    // ── chess table
    r.put('side_table', 17, 10); r.seat('chess.seat.1', 'chair', 16, 10, 'right'); r.seat('chess.seat.2', 'chair', 18, 10, 'left');
    r.put('lantern_hanging_red', 17, 8);

    // ── warmth
    r.put('rug_large', 2, 9); r.put('plant_bamboo', 1, 12); r.put('plant_fern', 20, 12); r.put('umbrella_stand', 13, 12);
    r.put('hat_stand', 8, 12);
    r.exit(10, 12, { map: 'kettlewick', spot: 'door.elder_hall' });
  },
} satisfies MapDef;
