/**
 * `int.maren_house` — Doc Maren Solace's narrow house by the middle bridge. Owner: map-interiors-b.
 * Tidy and calm: a shelf of patient gifts with every one tagged, a reading chair by the window under a good lamp, the
 * novel she and Linnet keep rereading, a table for one (and a second chair for Sundays that never happen here), and a
 * spare cot made up with clean linen, just in case.
 */
import { AMBIENT, defineRoom, note } from './_lib/interiors_b/room';

export default defineRoom({
  id: 'int.maren_house', name: "Maren's House",
  host: 'kettlewick', hostSpot: 'door.maren_house',
  wall: 'wall_plaster', floor: 'floor_wood',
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
    ' #..........# ', // 10
    ' #..........# ', // 11
    ' ############ ', // 12
    '              ', // 13
  ],
  exit: { x: 6, y: 11 },
  wallPieces: [
    ['furn.window', 3, 3], ['furn.wall_shelf', 4, 3], ['furn.wall_shelf', 5, 3], ['furn.scroll_brush', 9, 3],
    ['furn.window', 10, 3],
  ],
  furn: [
    ['furn.stove', 2, 4], ['furn.crock', 4, 4], ['furn.bonsai_maple', 5, 4],
    // the wall of patient gifts
    ['furn.shelf_teaware', 6, 4],
    ['furn.bookshelf_small', 8, 4, note(
      'A shelf of thank-yous, each tagged in Maren\'s neat hand. "Clay frog — Pim Q., for not amputating his leg (it '
      + 'was a splinter)." "Honey — B. Calloway. Said nothing. Left it on the step." "Chime, lopsided — T. Hask, aged '
      + '12, four stitches." "Hat — G. Stonehand, \'for my mortal chill\'. He is not dying." "Cup — P. Wick. She made '
      + 'me sit down to drink from it."')],
    // the reading corner and the bed
    ['furn.lamp_square', 9, 4], ['furn.chair', 10, 4], ['furn.bed', 11, 4],
    // table
    ['furn.chair', 6, 7], ['furn.chair', 7, 7], ['furn.inn_table', 6, 8], ['furn.lantern_hanging', 9, 7],
    // the spare cot, made up
    ['furn.bed', 2, 8], ['furn.basket', 2, 10],
    ['furn.bookshelf_small', 11, 8, note(
      'One novel, read until the spine gave up: "The Long Road to Ostry". Two bookmarks, three chapters apart — '
      + 'one Maren\'s, one Linnet\'s. A third bookmark is a folded letter on lowland hospital paper. It offers a '
      + 'senior post. It has not been answered.')],
    ['furn.rug_small', 6, 9], ['furn.umbrella_stand', 5, 11], ['furn.hat_stand', 8, 11], ['furn.vase_round', 10, 11],
    ['furn.plant_fern', 11, 11],
  ],
  spots: [
    ['reading.chair', 10, 4, 'down'],
    ['maren.bed', 11, 5, 'down'],
    ['kitchen.table', 6, 7, 'down'],
  ],
  ambient: AMBIENT.day,
});
