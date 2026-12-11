/**
 * Quince Pantry (int.pantry) — Odessa's general store and the village post counter. Owner: map-interiors-a.
 * Seed racks by season along the back wall, a long counter with the jar wall behind it, Maribel's noodle-and-bun
 * corner by the west wall, the post counter and mail sacks by the door, a storeroom of crates through the east arch,
 * and the (decorative) stairs up to the family rooms.
 */
import type { MapDef } from '@/core/schema';
import { plan, room, TER } from './_lib/interiors_a/kit';

const ROWS = [
  '######################',
  '######################',
  '######################',
  '#...............#eeee#',
  '#...............#eeee#',
  '#................eeee#',
  '#...............#eeee#',
  '#...............#eeee#',
  '#...............#eeee#',
  '#...............#eeee#',
  '#...............#eeee#',
  '#...............#eeee#',
  '#...............#eeee#',
  '######################',
];

export default {
  id: 'int.pantry', name: 'Quince Pantry', kind: 'indoor', region: 'village', width: 22, height: 14,
  ambient: [0.93, 0.87, 0.77], music: 'shop', ambience: [],
  build(m) {
    plan(m, ROWS, TER.plaster, TER.wood);
    const r = room(m);

    // ── back wall: jar wall behind the counter, seed racks by season on the customer side, stairs up
    r.put('shelf_jars', 1, 3); r.put('shelf_cloth', 3, 3); r.put('crock', 5, 3); r.put('scales', 6, 3);
    r.put('shelf_seeds', 8, 3, { season: 'spring' }); r.put('shelf_seeds', 10, 3, { season: 'summer' });
    r.put('shelf_seeds', 12, 3, { season: 'autumn' });
    r.put('stairs_up', 14, 3, { decorative: true, to: 'int.quince_house' });
    r.wall('scroll_brush', 2, 2); r.window(4, 2, 'window_wide'); r.wall('clock_wall', 7, 2);
    r.wallLantern(11, 2); r.window(15, 2);

    // ── the long counter (keeper side north); Odessa at the till
    r.counter(1, 6, 7);
    r.put('barrel', 2, 4); r.put('sack_rice', 1, 5);
    r.spot('counter', 4, 5, 'down');
    r.spot('counter.front', 4, 7, 'up'); r.spot('counter.front.2', 5, 7, 'up');
    r.shop('pantry', 2, 7, 6, 1);

    // ── Maribel's noodle-and-bun corner (west, by the counter's end)
    r.put('noodle_pot', 1, 7); r.put('bun_steamer', 1, 8); r.put('bun_steamer', 1, 9);
    r.spot('counter.front.3', 2, 7, 'left');
    r.put('low_table', 2, 11); r.put('cushion_red', 1, 11); r.put('cushion_gold', 4, 11); r.put('cushion_indigo', 2, 12);
    r.put('lantern_hanging_red', 2, 9);

    // ── browsing floor: winter rack (display table), produce, rug
    r.spot('shelves', 10, 4, 'up');
    r.put('display_table', 9, 6, { season: 'winter' }); r.put('basket', 11, 6); r.put('crate_produce', 12, 6);
    r.put('rug_large', 9, 9);
    r.put('lantern_hanging', 6, 9); r.put('lantern_hanging', 11, 5);
    r.put('plant_fern', 15, 6);

    // ── post counter by the door (keeper side south) and the mail sacks
    r.counter(13, 8, 3);
    r.spot('post.counter', 14, 9, 'up');
    r.put('desk', 14, 10); r.spot('post.counter.2', 13, 10, 'right');
    r.put('sacks', 14, 12); r.spot('mail.bag', 13, 12, 'right');
    r.put('lamp_square', 15, 11);

    // ── storeroom (east, through the arch at x16 y5)
    r.put('crate_stack', 17, 3); r.put('sacks', 18, 3); r.put('barrel', 20, 3);
    r.put('sack', 20, 4); r.put('crock', 20, 6); r.put('sack_rice', 20, 7);
    r.put('crate', 17, 8); r.put('crate_stack', 17, 9);
    r.put('crate_stack', 19, 10); r.put('crate', 20, 10); r.put('crate_produce', 19, 11);
    r.put('lantern_hanging', 18, 6);
    r.spot('storeroom', 18, 5, 'up');
    r.spot('storeroom.crates', 20, 11, 'left');
    r.wallLantern(19, 2, 48);

    r.exit(7, 12, { map: 'kettlewick', spot: 'door.pantry' });
  },
} satisfies MapDef;
