/**
 * Hask Forge (int.smithy) — Hale's smithy. Owner: map-interiors-a.
 * West: the forge on a packed-earth floor with bellows, Hale's anvil, the quench trough and the warming benches where
 * half the village thaws out on snow days. South-west: Tobin's corner — his own anvil and a bell he is casting.
 * East: tool racks behind the shop counter, ore bins and coal by the door.
 */
import type { MapDef } from '@/core/schema';
import { plan, room, TER } from './_lib/interiors_a/kit';

//             x: 01234567890123456789
const ROWS = [
  '####################',
  '####################',
  '####################',
  '#eeeeeeeee.........#', // 3
  '#eeeeeeeee.........#',
  '#eeeeeeeee.........#',
  '#eeeeeeeee.........#',
  '#eeeeeeeee.........#', // 7
  '#eeeeeeeee.........#',
  '#eeeeeee...........#',
  '#eeeeeee...........#', // 10
  '#..................#',
  '####################',
];

export default {
  id: 'int.smithy', name: 'Hask Forge', kind: 'indoor', region: 'village', width: 20, height: 13,
  ambient: [0.94, 0.82, 0.7], music: 'shop', ambience: ['fire'],
  build(m) {
    plan(m, ROWS, TER.rock, TER.stone);
    const r = room(m);

    // ── the forge, bellows, quench trough
    r.put('forge', 3, 3);
    r.put('bellows', 2, 4); r.spot('forge.bellows', 2, 5, 'up');
    r.spot('forge.fire', 4, 5, 'up');
    r.put('crate_stack', 1, 3); r.put('barrel', 6, 3); r.put('sack', 7, 3);
    r.put('quench_trough', 6, 4); r.spot('quench.trough', 7, 5, 'up');
    r.wall('tool_rack', 8, 2); r.wallLantern(5, 2, 48);

    // ── Hale's anvil and the warming benches (snow days)
    r.put('anvil', 4, 7); r.spot('anvil', 3, 7, 'right');
    r.seat('hearth.bench.1', 'bench', 7, 7, 'up'); r.spot('hearth.bench.2', 8, 7, 'up');
    r.seat('hearth.bench.3', 'bench', 1, 6, 'right'); r.spot('hearth.bench.4', 2, 6, 'up');

    // ── Tobin's corner: his anvil, a bell in its frame, chimes waiting for clappers
    r.put('anvil', 2, 10); r.spot('anvil.2', 3, 10, 'left');
    r.put('struct.bell_frame', 5, 9); r.put('side_table', 1, 11); r.put('crock', 1, 9); r.put('candle_stand', 7, 9);

    // ── shop: tool racks behind the counter, Hale at the till
    r.put('tool_rack', 11, 3); r.put('tool_rack', 13, 3); r.put('shelf_jars', 15, 3); r.put('crate_stack', 18, 3);
    r.counter(11, 7, 5);
    r.spot('counter', 13, 6, 'down'); r.spot('counter.front', 13, 8, 'up');
    r.shop('forge', 11, 8, 5, 1);
    r.window(17, 2); r.wallLantern(10, 2, 56);
    r.put('lantern_hanging', 15, 5); r.put('lantern_hanging', 12, 10);

    // ── ore bins and coal by the door
    r.put('crate', 18, 8); r.put('crate_stack', 18, 9); r.put('sacks', 17, 11); r.put('barrel', 16, 11);
    r.put('rug_small', 13, 10);

    r.exit(9, 11, { map: 'kettlewick', spot: 'door.smithy' });
  },
} satisfies MapDef;
