/**
 * `int.ferry_hut` — Kesh Orlo's ferry hut on Mirror Tarn. Owner: map-interiors-b.
 * Tiny and neat. Carved floats on every surface; the long shelf of two hundred named floats (the last one has no name
 * yet); a net loom; a small iron stove with a kettle; fishing rods in a pot; his carving bench; and the old ferry bell
 * on its pole in the corner, still polished.
 */
import { AMBIENT, defineRoom, note } from './_lib/interiors_b/room';

const ON_TOP = { layer: 'overhead', dy: -15 } as const;

export default defineRoom({
  id: 'int.ferry_hut', name: 'Ferry Hut', region: 'lake',
  host: 'mirror_tarn', hostSpot: 'door.ferry_hut',
  wall: 'wall_wood', floor: 'floor_wood',
  //      01234567890123
  plan: [
    '              ', // 0
    ' ############ ', // 1
    ' ############ ', // 2
    ' ############ ', // 3
    ' #..........# ', // 4
    ' #..........# ', // 5
    ' #..........# ', // 6
    ' #..........# ', // 7
    ' #..........# ', // 8
    ' #..........# ', // 9
    ' ############ ', // 10
    '              ', // 11
  ],
  exit: { x: 5, y: 9 },
  wallPieces: [['furn.window', 5, 3], ['furn.window_round', 8, 3], ['furn.lantern_wall', 10, 3]],
  furn: [
    ['furn.bed', 2, 4],
    ['furn.bookshelf', 3, 4, note(
      'A long shelf of little carved floats, two hundred of them, painted and named, one for everyone who left the '
      + 'mountain. "Tarrow (both)." "Corra." "Tam Q. — barges." "Brandt (Ilka\'s folks)." "Orlo — Da." Near the end, '
      + 'its paint still bright: "Ottilie." The very last float has no name at all.')],
    ['machine.loom', 6, 4], ['furn.kettle_brazier', 9, 4], ['furn.crock', 10, 4], ['furn.barrel', 11, 4],
    ['furn.side_table', 11, 6], ['furn.lantern_hanging', 8, 6],
    // the carving bench sits back from the door (fix-town: Kesh carving at 6,8 sat on the doorway, players squeezed past)
    ['furn.carpenter_bench', 8, 7], ['furn.stool', 8, 8],
    ['furn.umbrella_stand', 2, 8], ['furn.basket', 2, 9], ['yard.wind_chime', 11, 8], ['furn.rug_small', 8, 9],
  ],
  decor: [
    ['item.cork_float', 8, 7, ON_TOP], ['item.bell_float', 9, 7, ON_TOP], ['item.heron_quill_float', 11, 6, ON_TOP],
    ['item.cork_float', 10, 4, { ...ON_TOP, dy: -14 }], ['item.bell_float', 11, 4, { ...ON_TOP, dy: -17 }],
  ],
  spots: [
    ['float.shelf', 3, 5, 'up'],
    ['stove', 9, 5, 'up'],
    ['carving.bench', 8, 8, 'up'],
    ['kesh.bed', 2, 5, 'down'],
  ],
  ambient: AMBIENT.lake,
});
