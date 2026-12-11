/**
 * Vey Apothecary (int.apothecary) — Sorrel's shop, with Doc Maren's surgery in the back. Owner: map-interiors-a.
 * The drawer wall and remedy shelves behind the counter, herbs drying on poles overhead, Sorrel's mortar bench (also
 * her writing desk), customer shelves of remedies, Sorrel's little room up the side passage, and the surgery: Maren's
 * consulting desk and the cot.
 */
import type { MapDef } from '@/core/schema';
import { plan, room, TER } from './_lib/interiors_a/kit';

//             x: 01234567890123456789
const ROWS = [
  '####################',
  '####################',
  '####################',
  '#............#mmmmm#', // 3 Sorrel's room
  '#.............mmmmm#', // 4 door at x13
  '#............#mmmmm#',
  '#............#######', // 6 partition
  '#............#######',
  '#............#######',
  '#............#.....#', // 9 surgery
  '#..................#', // 10 door at x13
  '#............#.....#',
  '#............#.....#',
  '####################',
];

export default {
  id: 'int.apothecary', name: 'Vey Apothecary', kind: 'indoor', region: 'village', width: 20, height: 14,
  ambient: [0.92, 0.9, 0.8], music: 'shop', ambience: [],
  build(m) {
    plan(m, ROWS, TER.plaster, TER.wood);
    const r = room(m);

    // ── behind the counter: the drawer wall, remedies, the herbal
    r.put('apothecary_drawers', 1, 3); r.put('apothecary_drawers', 3, 3); r.put('shelf_remedies', 5, 3);
    r.put('bookshelf_small', 7, 3, { lore: 'herbal_of_the_green_step' });
    r.put('mortar_table', 1, 5); r.put('crock', 7, 5);
    r.counter(1, 6, 7);
    r.spot('counter', 4, 5, 'down'); r.spot('counter.front', 4, 7, 'up');
    r.shop('apothecary', 1, 7, 7, 1);
    r.wall('clock_wall', 6, 2); r.wallLantern(8, 2, 52);

    // ── customer shelves and the drying poles
    r.put('shelf_remedies', 9, 3); r.put('shelf_jars', 11, 3); r.spot('shelves', 10, 4, 'up');
    r.put('hanging_herbs', 9, 6); r.put('hanging_herbs', 11, 6); r.put('hanging_herbs', 9, 8);
    r.spot('drying.rack', 11, 7, 'up'); r.put('basket', 12, 8); r.put('sack', 12, 7);

    // ── Sorrel's mortar bench (her writing desk too)
    r.put('desk', 9, 10); r.put('mortar_table', 11, 10); r.seat('mortar.bench', 'stool', 9, 11, 'up');
    r.put('lantern_table', 12, 11);

    // ── front of shop
    r.put('rug_round', 2, 9); r.put('plant_fern', 1, 12); r.put('plant_camellia', 7, 12); r.put('bench', 1, 8);
    r.put('lantern_hanging', 3, 8); r.put('lantern_hanging', 10, 5); r.put('lantern_hanging_red', 7, 10);
    r.window(10, 2, 'window_wide');

    // ── Sorrel's room
    r.put('dresser', 14, 3); r.put('lamp_paper', 16, 3); r.put('bed', 18, 3); r.spot('sorrel.bed', 18, 4, 'down');
    r.put('plant_bamboo', 15, 5); r.window(17, 2); r.put('door_curtain', 13, 4);

    // ── the surgery (Doc Maren)
    r.put('shelf_remedies', 14, 9); r.put('desk', 16, 9); r.seat('surgery.desk', 'chair', 16, 10, 'up');
    r.put('bed', 18, 11); r.spot('surgery.cot', 17, 12, 'right'); r.put('candle_stand', 18, 9);
    r.put('folding_screen', 14, 12); r.wall('mirror_wall', 16, 8); r.wall('scroll_brush', 17, 8);
    r.put('door_curtain', 13, 10);

    r.exit(5, 12, { map: 'kettlewick', spot: 'door.apothecary' });
  },
} satisfies MapDef;
