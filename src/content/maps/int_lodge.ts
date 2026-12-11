/**
 * Delvers' Lodge (int.lodge, in hollow_stair) — Old Garrick's shop, bunkhouse and storyteller's hearth.
 * Owner: map-interiors-a.
 * The big hearth with Garrick's armchair and the visitors' chair, his hand-drawn map of the Hollow Stair and the tally
 * board of deepest floors on the north wall, gear and weapon racks behind the counter, two common tables, an empty
 * trophy shelf waiting for something worth keeping, and the bunks.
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
  id: 'int.lodge', name: "Delvers' Lodge", kind: 'indoor', region: 'pass', width: 22, height: 14,
  ambient: [0.92, 0.84, 0.74], music: 'lodge', ambience: ['fire'],
  build(m) {
    plan(m, ROWS, TER.rock, TER.wood);
    m.rect(TER.stone, 1, 3, 5, 4); // hearth flags
    const r = room(m);

    // ── the hearth: Garrick's armchair and the second chair; the story book
    r.put('hearth_pit', 2, 4);
    r.seat('hearth.chair', 'chair', 4, 5, 'left'); r.seat('hearth.chair.2', 'chair', 4, 4, 'left');
    r.put('bookshelf_small', 1, 3, { lore: 'legend_dolm_sealing' }); r.put('basket', 1, 6);
    r.wall('wall_shelf_long', 3, 2, 2); // the trophy shelf: empty at first
    r.put('side_table', 5, 3, { trophyShelf: true, trophies: [] });

    // ── the map of the Hollow Stair and the tally board
    r.wall('scroll_mountain', 7, 2); r.wall('scroll_mountain', 8, 2); r.spot('map.wall', 8, 3, 'up');
    r.wallLantern(6, 2, 52); r.wallLantern(13, 2, 52);
    r.wall('blackboard', 10, 2, 2); r.put('bookshelf_small', 12, 3, { lore: 'delvers_guild_rules' });

    // ── gear and weapon racks, the counter
    r.put('tool_rack', 14, 3, { goods: 'gear' }); r.put('tool_rack', 16, 3, { goods: 'weapons' });
    r.put('crate_stack', 18, 3); r.put('barrel', 19, 3);
    r.counter(14, 7, 5);
    r.spot('counter', 16, 6, 'down');
    r.shop('lodge', 14, 8, 5, 1);
    r.window(17, 2);

    // ── common tables
    r.put('inn_table', 5, 9); r.seat('table.1', 'chair', 4, 9, 'right'); r.put('stool', 7, 9);
    r.put('inn_table', 9, 9); r.seat('table.2', 'chair', 8, 9, 'right'); r.put('stool', 11, 9);
    r.put('lantern_hanging', 6, 7); r.put('lantern_hanging', 10, 7); r.put('lantern_hanging', 15, 10);

    // ── the bunks
    r.put('folding_screen', 17, 9); r.put('bed', 20, 10); r.spot('garrick.bed', 20, 11, 'down');
    r.put('bed', 18, 11); r.put('crate', 20, 12); r.put('lamp_square', 17, 12);
    r.spot('lodge_bed', 19, 12, 'left');   // depths defeat: wake beside the guest bunk (glue2)

    r.put('rug_woven', 4, 11); r.put('sacks', 1, 12); r.put('crate', 1, 11); r.put('umbrella_stand', 13, 12); r.put('rug_large', 6, 5); r.put('crate_stack', 19, 7);
    r.exit(10, 12, { map: 'hollow_stair', spot: 'door.lodge' });
  },
} satisfies MapDef;
