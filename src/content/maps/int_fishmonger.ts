/**
 * Orlo's Catch (int.fishmonger) — Thessaly's fish shop. Owner: map-interiors-a.
 * Fish on ice along the counter, the big ice box, live tanks on the shop floor, the bait shelf and the wall of rods
 * and tackle, and Thessaly's back room: stove, kitchen table (Kesh's chair on Sundays) and her bed.
 */
import type { MapDef } from '@/core/schema';
import { plan, room, TER } from './_lib/interiors_a/kit';

//             x: 01234567890123456789
const ROWS = [
  '####################',
  '####################',
  '####################',
  '#ssssssssssss#wwwww#', // 3
  '#ssssssssssss#wwwww#',
  '#ssssssssssss#wwwww#',
  '#ssssssssssss#wwwww#', // 6
  '#ssssssssssss#wwwww#',
  '#ssssssssssss.wwwww#', // 8 door at x13
  '#ssssssssssss#wwwww#',
  '#ssssssssssss#wwwww#',
  '#ssssssssssss#wwwww#',
  '#ssssssssssss#wwwww#', // 12
  '####################',
];

export default {
  id: 'int.fishmonger', name: "Orlo's Catch", kind: 'indoor', region: 'village', width: 20, height: 14,
  ambient: [0.9, 0.93, 0.95], music: 'shop', ambience: ['stream'],
  build(m) {
    plan(m, ROWS, TER.timber, TER.stone);
    const r = room(m);

    // ── behind the counter: the ice box, bait, the almanac
    r.put('fish_ice', 1, 3); r.spot('ice.box', 1, 4, 'up');
    r.put('shelf_jars', 3, 3, { goods: 'bait' }); r.put('barrel', 5, 3);
    r.put('bookshelf_small', 6, 3, { lore: 'fishers_almanac_tarn' });
    r.put('fish_ice', 1, 6); r.counter(3, 6, 4); r.put('scales', 7, 5);
    r.spot('counter', 4, 5, 'down'); r.spot('counter.front', 4, 7, 'up');
    r.shop('fishmonger', 1, 7, 6, 1);
    r.window(3, 2, 'window_wide'); r.wallLantern(7, 2, 52);

    // ── the tackle wall and bait shelf (customer side)
    r.put('tool_rack', 8, 3, { goods: 'tackle' }); r.spot('tackle.wall', 9, 4, 'up');
    r.put('shelf_jars', 10, 3, { goods: 'bait' }); r.put('basket', 12, 3);
    r.wall('wall_shelf_long', 10, 2, 2);

    // ── live tanks, nets, floats
    r.put('quench_trough', 9, 8, { tank: true }); r.put('quench_trough', 9, 10, { tank: true });
    r.put('bath_bucket', 11, 8); r.put('barrel', 12, 10); r.put('crate', 1, 12); r.put('crate_stack', 1, 11);
    r.put('rug_runner', 3, 9); r.put('plant_fern', 12, 12);
    r.put('lantern_hanging', 4, 9); r.put('lantern_hanging', 10, 6); r.put('lantern_hanging', 7, 11);

    // ── Thessaly's back room
    r.put('stove', 14, 3); r.spot('kitchen.stove', 14, 4, 'up'); r.put('crock', 16, 3); r.wall('wall_shelf', 17, 2);
    r.put('low_table', 15, 6); r.seat('kitchen.table', 'chair', 14, 6, 'right'); r.seat('guest.seat', 'chair', 17, 6, 'left');
    r.put('bed', 18, 10); r.spot('thessaly.bed', 18, 11, 'down');
    r.put('dresser', 14, 12); r.put('lamp_paper', 17, 12); r.put('rug_small', 15, 10);
    r.window(16, 2); r.put('lantern_hanging', 16, 8); r.put('door_curtain', 13, 8);

    r.exit(5, 12, { map: 'kettlewick', spot: 'door.fishmonger' });
  },
} satisfies MapDef;
