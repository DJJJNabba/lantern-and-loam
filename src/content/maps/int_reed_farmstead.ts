/**
 * `int.reed_farmstead` — Anselm Reed and Linnet Farrow, Reed's Commons. Owner: map-interiors-b.
 * A working farmhouse kitchen: stove and counter, rice sacks and straw sheaves, duck-egg baskets everywhere, mud
 * tracked over an earth floor by the door, and the prize-ribbon wall (eight wins, one empty nail). Linnet's corner is a
 * lesson desk and a globe; in their room a window seat with a little telescope and a shelf of hand-named stars.
 */
import { AMBIENT, defineRoom, note } from './_lib/interiors_b/room';

export default defineRoom({
  id: 'int.reed_farmstead', name: 'Reed Farmstead', region: 'paddies',
  host: 'paddies', hostSpot: 'door.reed_farmstead',
  wall: 'wall_wood', floor: 'floor_wood', legend: { e: 'floor_earth', m: 'floor_mat' },
  //      0123456789012345678901
  plan: [
    '                      ', // 0
    ' #################### ', // 1
    ' #################### ', // 2
    ' #################### ', // 3
    ' #............#mmmmm# ', // 4
    ' #............#mmmmm# ', // 5
    ' #............#mmmmm# ', // 6
    ' #............#mmmmm# ', // 7
    ' #............#mmmmm# ', // 8
    ' #............#mmmmm# ', // 9
    ' #.............mmmmm# ', // 10  doorway into the bedroom
    ' #............#mmmmm# ', // 11
    ' #...eeeeee...#mmmmm# ', // 12
    ' #...eeeeee...#mmmmm# ', // 13
    ' #################### ', // 14
    '                      ', // 15
  ],
  exit: { x: 7, y: 13 },
  wallPieces: [
    ['furn.wall_shelf_long', 2, 3], ['furn.window', 5, 3], ['furn.scroll_brush', 9, 3], ['furn.scroll_lantern', 10, 3],
    ['furn.clock_wall', 13, 3], ['furn.window', 16, 3], ['furn.window_round', 18, 3],
  ],
  furn: [
    // kitchen run: stove, counter, rice and straw
    ['furn.stove', 2, 4], ['furn.shop_counter', 4, 4], ['furn.shop_counter', 5, 4], ['furn.crock', 6, 4],
    ['furn.sack_rice', 7, 4], ['yard.hay_bale', 8, 4], ['furn.crate_produce', 9, 4],
    ['furn.bookshelf_small', 10, 4, note(
      'The ribbon wall. PADDY SPLASH — FIRST PRIZE: eight blue ribbons in a row, 1196 to 1203, every one labelled '
      + '"REED". A ninth nail beside them, empty, with a card in Anselm\'s writing: "RESERVED. For beating someone who '
      + 'was actually trying."')],
    // Linnet's lesson desk and globe
    ['furn.reading_desk', 11, 4, note(
      'Linnet\'s lesson plans. "Mon: fractions (use buns — Pim will listen)." "Tue: the Heron rises at ten. Homework '
      + 'is LOOKING UP." "Wed: insects (Juno to teach; I will take notes)." Under them, a letter to the school board, '
      + 'signed and never sent, and a sum worked over and over in the margin: 2 + ? = 5.')],
    ['furn.globe', 13, 4],
    // duck-egg baskets and straw
    ['yard.hay_bale', 2, 7], ['furn.basket', 2, 8], ['furn.basket', 2, 9], ['furn.lantern_hanging', 4, 7],
    // the table: his chair, her chair, the book-club stool
    ['furn.chair', 6, 7], ['furn.chair', 7, 7], ['furn.inn_table', 6, 8], ['furn.stool', 8, 8],
    ['furn.lantern_hanging', 10, 9],
    // mud by the door: hat, eggs, sacks
    ['furn.hat_stand', 5, 13], ['furn.basket', 10, 13], ['furn.sacks', 12, 13], ['furn.barrel', 13, 11],
    ['furn.bench', 2, 12], ['yard.hay_bale', 13, 6], ['furn.sack_rice', 13, 7], ['furn.rug_woven', 9, 10],
    // their room
    ['furn.bed_double', 15, 4], ['furn.lantern_table', 17, 4], ['furn.cushion_indigo', 18, 4],
    ['furn.bookshelf_small', 19, 4, note(
      'Star charts, half the stars named in Linnet\'s pencil: the Heron, the Kettle, the Long Bench ("for Stellan"). '
      + 'One chart is copied from a rubbing of carved stone. Nine of its stars are circled — very lightly, as if she '
      + 'isn\'t sure yet.')],
    ['furn.rug_round', 16, 7], ['furn.plant_fern', 19, 9], ['furn.lamp_paper', 15, 13], ['furn.chest', 19, 13],
    ['furn.dresser', 16, 13], ['furn.bonsai_maple', 19, 7], ['furn.door_curtain', 14, 10],
  ],
  spots: [
    ['kitchen.stove', 2, 5, 'up'],
    ['kitchen.counter', 4, 5, 'up'],
    ['lesson.desk', 11, 5, 'up'],
    ['anselm.seat', 6, 7, 'down'],
    ['linnet.seat', 7, 7, 'down'],
    ['guest.seat', 8, 8, 'left'],
    ['anselm.bed', 15, 5, 'down'],
    ['linnet.bed', 16, 5, 'down'],
    ['telescope.window', 18, 4, 'up'],
  ],
  ambient: AMBIENT.hearth, ambience: ['frogs'],
});
