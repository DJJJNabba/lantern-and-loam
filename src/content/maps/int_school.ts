/**
 * Kettlewick School (int.school) — Linnet's one-room school. Owner: map-interiors-a.
 * Nine desks facing the blackboard, the children's Warden drawings along the wall, Linnet's desk, the iron stove,
 * a reading nook with the village proverbs, and Linnet's sky globe and telescope corner at the east window.
 */
import type { MapDef } from '@/core/schema';
import { plan, room, TER } from './_lib/interiors_a/kit';

//             x: 012345678901234567
const ROWS = [
  '##################',
  '##################',
  '##################',
  '#................#', // 3
  '#................#',
  '#................#',
  '#................#', // 6
  '#................#',
  '#................#',
  '#................#', // 9
  '#................#',
  '#................#',
  '#................#', // 12
  '##################',
];

export default {
  id: 'int.school', name: 'Kettlewick School', kind: 'indoor', region: 'village', width: 18, height: 14,
  ambient: [0.95, 0.92, 0.84], music: 'school', ambience: [],
  build(m) {
    plan(m, ROWS, TER.plaster, TER.wood);
    const r = room(m);

    // ── blackboard, Linnet's desk, drawings of the Wardens
    r.wall('blackboard', 7, 2, 2); r.spot('blackboard', 8, 3, 'up');
    r.put('desk', 11, 4); r.seat('teacher.desk', 'chair', 11, 3, 'down'); r.put('vase_branches', 13, 3);
    r.wall('scroll_lantern', 2, 2); r.wall('scroll_crane', 3, 2); r.wall('scroll_brush', 4, 2); r.wall('scroll_mountain', 5, 2);
    r.wall('clock_wall', 10, 2); r.window(12, 2);

    // ── nine desks (rows 6, 8, 10), a stool behind each; desk 1 is Pim's, desk 2 Juno's
    const cols = [3, 6, 9];
    const rows = [6, 8, 10];
    for (const y of rows) {
      for (const x of cols) {
        r.put('school_desk', x, y);
        if (y === 8 && x === 3) r.seat('desk.1', 'stool', x, y + 1, 'up');
        else if (y === 8 && x === 6) r.seat('desk.2', 'stool', x, y + 1, 'up');
        else r.put('stool', x, y + 1);
      }
    }

    // ── the stove
    r.put('kettle_brazier', 1, 4); r.spot('stove', 2, 4, 'left'); r.put('basket', 1, 5);

    // ── Linnet's telescope corner by the east window (sky globe; a telescope sprite is still to come)
    r.window(15, 2); r.put('globe', 15, 3); r.put('cushion_indigo', 16, 3); r.put('bookshelf_small', 14, 3, { lore: 'rhyme_wardens_counting' });

    // ── reading nook
    r.put('rug_round', 13, 9); r.put('cushion_red', 13, 11); r.put('cushion_gold', 15, 9);
    r.put('bookshelf_small', 16, 8, { lore: 'almanac_village_proverbs' });
    r.put('bookshelf_small', 16, 9, { lore: 'history_of_the_ropeway' });
    r.put('lamp_paper', 16, 11); r.put('plant_fern', 16, 6);

    // ── coats and the door
    r.put('hat_stand', 1, 11); r.put('umbrella_stand', 1, 12); r.put('toy_chest', 12, 12);
    r.put('lantern_hanging', 4, 7); r.put('lantern_hanging', 10, 7); r.put('lantern_hanging', 12, 7); r.put('rug_large', 13, 5);
    r.exit(7, 12, { map: 'kettlewick', spot: 'door.school' });
  },
} satisfies MapDef;
