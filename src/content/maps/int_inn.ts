/**
 * Steamrest Inn (int.inn) — Berto's common room. Owner: map-interiors-a.
 * Open kitchen across the back with the pass counter (Berto serves and takes orders there), the sunken hearth and the
 * guest stairs in the north-west, four dining tables (4 = the arm-wrestling table), the little stage corner by the
 * door, Berto's screened bed nook, and the sliding door towards the (closed) bathhouse.
 */
import type { MapDef } from '@/core/schema';
import { plan, room, TER } from './_lib/interiors_a/kit';

//             x: 012345678901234567890123
const ROWS = [
  '########################',
  '########################',
  '##########.###########.#', // 2: openings for the bath door (x10) and the kitchen back door (x22)
  '#......................#', // 3
  '#......................#',
  '#......................#',
  '#......................#', // 6 pass counter
  '#......................#',
  '#......................#',
  '#......................#', // 9
  '#......................#',
  '#......................#',
  '#......................#', // 12
  '#......................#',
  '#......................#', // 14
  '########################',
];

export default {
  id: 'int.inn', name: 'Steamrest Inn', kind: 'indoor', region: 'village', width: 24, height: 16,
  ambient: [0.92, 0.84, 0.72], music: 'inn', ambience: ['fire'],
  build(m) {
    plan(m, ROWS, TER.timber, TER.wood);
    m.rect(TER.stone, 13, 3, 10, 3); // kitchen flags
    const r = room(m);

    // ── doors in the north wall
    r.put('door_sliding', 10, 2, { decorative: true, to: 'bathhouse' }); r.spot('bath.door', 10, 3, 'up');
    r.put('door_wood', 22, 2, { decorative: true }); r.spot('kitchen.door', 22, 3, 'up');

    // ── open kitchen and the pass
    r.put('barrel', 13, 3); r.put('stove', 14, 3); r.put('noodle_pot', 16, 3); r.put('bun_steamer', 17, 3);
    r.put('display_table', 19, 3); r.put('crock', 21, 3);
    r.spot('kitchen.stove', 14, 4, 'up'); r.spot('kitchen.prep', 19, 4, 'up');
    r.put('hanging_herbs', 16, 5); r.wall('wall_shelf_long', 19, 2, 2); r.wallLantern(15, 2, 56);
    r.counter(13, 6, 8);
    r.spot('counter', 17, 5, 'down');
    r.shop('inn', 13, 7, 8, 1);

    // ── hearth corner and guest stairs
    r.put('hearth_pit', 2, 4); r.put('bookshelf_small', 1, 3, { lore: 'legend_oben_spare_bowl' });
    r.put('bench', 2, 7); r.put('cushion_red', 4, 5); r.put('cushion_indigo', 1, 5);
    r.put('stairs_up', 6, 3, { decorative: true, to: 'guest_rooms' });
    r.window(3, 2, 'window_round'); r.window(8, 2, 'window_wide'); r.wall('scroll_lantern', 12, 2);
    r.wallLantern(5, 2, 52);

    // ── dining tables
    r.put('inn_table', 2, 10); r.seat('dining.table.1', 'chair', 1, 10, 'right'); r.put('stool', 4, 10);
    r.put('inn_table', 7, 10); r.seat('dining.table.2', 'chair', 6, 10, 'right'); r.put('stool', 9, 10);
    r.put('inn_table', 11, 9); r.seat('dining.table.3', 'chair', 13, 9, 'left'); r.put('stool', 10, 9);
    r.put('inn_table', 16, 10); r.seat('dining.table.4', 'chair', 15, 10, 'right'); r.put('chair', 18, 10);
    r.put('lantern_hanging', 3, 8); r.put('lantern_hanging', 8, 8); r.put('lantern_hanging_red', 12, 11);
    r.put('lantern_hanging', 17, 8);

    // ── the stage corner by the door
    r.put('folding_screen', 1, 11); r.put('rug_large', 1, 12); r.spot('stage', 2, 12, 'down');
    r.put('candelabra', 4, 12); r.put('lantern_hanging_red', 4, 13);

    // ── Berto's screened bed nook
    r.put('folding_screen', 19, 12); r.put('bed', 22, 12); r.spot('berto.bed', 22, 13, 'down');
    r.put('lamp_paper', 21, 12); r.put('dresser', 21, 14); r.put('hat_stand', 20, 14);

    r.put('rug_woven', 9, 7); r.put('plant_bamboo', 9, 14); r.put('umbrella_stand', 14, 14); r.put('rug_runner', 11, 11);
    r.exit(11, 14, { map: 'kettlewick', spot: 'door.inn' });
  },
} satisfies MapDef;
