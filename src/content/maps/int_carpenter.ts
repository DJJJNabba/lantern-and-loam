/**
 * Brandt Carpentry (int.carpenter) — Ilka's workshop. Owner: map-interiors-a.
 * Lumber racks along the west wall, the main bench with a chair half-built beside it, the masons' manuals pinned
 * above, Ilka's drafting table behind the counter, and a stone-floored corner for cutting wall stone.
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
  '#................#',
  '#................#', // 7
  '#sssss...........#',
  '#sssss...........#',
  '#sssss...........#', // 10
  '##################',
];

export default {
  id: 'int.carpenter', name: 'Brandt Carpentry', kind: 'indoor', region: 'village', width: 18, height: 12,
  ambient: [0.93, 0.87, 0.77], music: 'shop', ambience: [],
  build(m) {
    plan(m, ROWS, TER.timber, TER.wood);
    const r = room(m);

    // ── lumber racks
    r.put('lumber_stack', 1, 3); r.put('lumber_stack', 1, 4); r.put('lumber_stack', 1, 6);
    r.spot('lumber.rack', 3, 4, 'left');

    // ── the main bench, a half-built chair, plans and manuals on the wall
    r.put('carpenter_bench', 5, 4); r.spot('workbench', 5, 5, 'up');
    r.put('chair', 8, 5, { built: 0.5 }); r.put('stool', 8, 4);
    r.put('bookshelf_small', 9, 3, { lore: 'masons_manual_walls' });
    r.put('bookshelf_small', 10, 3, { lore: 'masons_manual_flumes' });
    r.wall('scroll_brush', 4, 2); r.wall('scroll_mountain', 6, 2); r.wall('wall_shelf_long', 7, 2, 2);
    r.window(3, 2); r.wallLantern(9, 2, 52);

    // ── shop counter with Ilka's drafting table behind it
    r.put('desk', 12, 3); r.seat('drafting.table', 'stool', 12, 4, 'up');
    r.put('step_chest', 14, 3); r.put('lamp_paper', 16, 3);
    r.counter(11, 7, 5);
    r.spot('counter', 13, 6, 'down');
    r.shop('carpentry', 11, 8, 5, 1);
    r.window(13, 2, 'window_wide'); r.wall('clock_wall', 15, 2);

    // ── stone-cutting corner
    r.put('crate_stack', 1, 8); r.put('quench_trough', 1, 10); r.put('sack', 3, 10); r.put('crock', 4, 10);
    r.put('tool_rack', 3, 8, { tools: 'mason' });

    // ── warmth
    r.put('rug_woven', 7, 7); r.put('plant_fern', 16, 10); r.put('crate', 16, 9); r.put('barrel', 11, 10); r.put('lumber_stack', 13, 10);
    r.put('lantern_hanging', 6, 9); r.put('lantern_hanging', 14, 9);

    r.exit(7, 10, { map: 'kettlewick', spot: 'door.carpenter' });
  },
} satisfies MapDef;
