/**
 * `dev.interior` — interior showcase (owner: worldview): a furnished teahouse-style room built with the interiors
 * rules (src/art/interiors/README.md): `void` surround, plaster walls (1 cap row + 2 face rows on the north wall,
 * 1-wide cap columns, a cap row on the south), wood + woven-mat floors, tall shelves on the first floor row, wall
 * pieces hung on the lower face row, a tasting-counter run (connects), lamps and hanging lanterns, rugs on the floor
 * layer, and an entry mat whose warp leads back to `dev.view` (`door.farmhouse`).
 *   ?map=dev.interior   npx vite-node tools/map-preview.ts -- dev.interior --out .scratch/<you>/int.png --spots
 */
import type { Json } from '@/core/types';
import type { MapDef } from '@/core/schema/world';

const W = 20, H = 14;
/** Room interior (walls included) sits 1 tile inside the void border. */
const RX = 1, RY = 1, RW = 18, RH = 12;

export default {
  id: 'dev.interior',
  name: 'Worldview Interior',
  kind: 'indoor',
  region: 'farm',
  width: W,
  height: H,
  ambient: [0.92, 0.9, 0.88],
  build(m, ctx) {
    const has = (id: string): boolean => !!ctx.game?.content?.objects?.has(id);
    const o = (id: string, x: number, y: number, s?: Record<string, Json>): boolean => has(`furn.${id}`) && m.object(`furn.${id}`, RX + x, RY + y, s);
    m.fill('void');
    // walls: 3 rows on the north (cap + 2 faces), 1-wide sides, 1 row south
    m.rect('wall_plaster', RX, RY, RW, RH);
    m.rect('floor_wood', RX + 1, RY + 3, RW - 2, RH - 4);
    m.rect('floor_mat', RX + 10, RY + 5, 7, 5);
    // a door opening in the north wall (1 wide, both face rows), a little alcove for the stairs
    m.rect('floor_wood', RX + 8, RY + 1, 1, 2);

    // tall pieces on the first floor row, against the north wall
    o('shelf_teaware', 1, 3); o('shelf_jars', 3, 3); o('tea_chest', 5, 3); o('tea_chest', 6, 3);
    o('plant_bamboo', 9, 3); o('vase_branches', 16, 3); o('clock_tall', 15, 3);
    o('door_sliding', 8, 2);
    // wall pieces: on the floor row directly below the wall face (the view hangs them on the lower face row)
    o('scroll_crane', 11, 3); o('window_wide', 12, 3); o('scroll_mountain', 14, 3); o('lantern_wall', 7, 3);
    // the tasting counter run with a kettle and scales behind it
    for (let x = 1; x <= 5; x++) o('tasting_counter', x, 6);
    o('kettle_brazier', 3, 4); o('scales', 5, 4);
    // tea room on the mats
    o('tea_table', 12, 7); o('cushion_red', 11, 7); o('cushion_indigo', 14, 7); o('cushion_green', 12, 8); o('cushion_gold', 13, 8);
    o('low_table', 12, 5); o('cushion_plum', 14, 5); o('lamp_paper', 16, 5);
    // lights and overhead
    o('lantern_hanging', 4, 8); o('lantern_hanging', 13, 6); o('lantern_hanging_red', 8, 6);
    for (let x = 2; x <= 9; x++) o('beam_shadow', x, 9);
    // the entry: mat (exit warp), plants, bench, umbrella stand
    o('plant_fern', 1, 9); o('bench', 2, 10); o('entry_mat', 7, 10); o('umbrella_stand', 6, 10);
    o('lamp_square', 9, 10); o('bonsai_pine', 16, 10); o('rug_runner', 15, 7);

    m.warp({ area: { x: RX + 7, y: RY + 10, w: 2, h: 1 }, to: { map: 'dev.view', spot: 'door.farmhouse' }, kind: 'walk' });
    m.spot('entry', RX + 7, RY + 9, 'up');
    m.spot('default', RX + 8, RY + 8, 'down');
    m.spot('counter', RX + 3, RY + 5, 'down');
  },
} satisfies MapDef;
