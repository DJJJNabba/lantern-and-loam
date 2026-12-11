/**
 * `int.lamp_loft` — Lune Tarrow's attic studio over the old oil store. Owner: map-interiors-b.
 * She sleeps by day: a folding blackout screen beside the bed under the skylight. Half-painted paper lanterns dry
 * on a line across the room (lit, so the loft glows), finished ones stand on their poles, bundles of bamboo frames lean
 * by the door, paint pots crowd a shelf, and the oil cupboard holds the lamplighter's primer and her round song.
 * Her painting table carries the faces of everyone who left — and one she repaints every year.
 */
import { AMBIENT, defineRoom, lore, note } from './_lib/interiors_b/room';

export default defineRoom({
  id: 'int.lamp_loft', name: 'Lamp Loft',
  host: 'kettlewick', hostSpot: 'door.lamp_loft',
  wall: 'wall_wood', floor: 'floor_wood',
  //      012345678901234567
  plan: [
    '                  ', // 0
    ' ################ ', // 1
    ' ################ ', // 2
    ' ################ ', // 3
    ' #..............# ', // 4
    ' #..............# ', // 5
    ' #..............# ', // 6
    ' #..............# ', // 7
    ' #..............# ', // 8
    ' #..............# ', // 9
    ' #..............# ', // 10
    ' ################ ', // 11
    '                  ', // 12
  ],
  exit: { x: 8, y: 10 },
  wallPieces: [
    ['furn.window_round', 2, 3], ['furn.scroll_lantern', 5, 3], ['furn.window_wide', 8, 3], ['furn.window', 11, 3],
  ],
  furn: [
    // bed under the skylight, blackout screen
    ['furn.bed', 2, 4], ['furn.folding_screen', 3, 4],
    // paint pots and the painting table
    ['furn.shelf_jars', 5, 4],
    ['furn.reading_desk', 8, 4, note(
      'Lantern paper pinned flat to dry, a face on every sheet: a baker, a boy with a kite, the old keeper of the bridge '
      + 'lantern. In the corner of each, the same tiny moth. One sheet has been repainted so many times it has gone soft '
      + 'as cloth: a girl with long silver hair, looking back over her shoulder. Pencilled on the edge: "Corra. Was her '
      + 'nose like that? I think it was like that."')],
    ['furn.stool', 9, 5],
    // window seat over the square, and the oil cupboard
    ['furn.cushion_plum', 11, 4],
    ['furn.bookshelf_small', 12, 4, lore('lamplighters_primer',
      'The oil cupboard. Jars of tea-seed oil, twists of mistgrass wick, and a worn little book: a lamplighter\'s primer.')],
    ['furn.barrel', 13, 4], ['furn.barrel', 14, 4],
    ['furn.bookshelf_small', 15, 4, lore('song_lamplighters_round',
      'Pinned above the oil cupboard, a song sheet gone brown at the edges: the lamplighter\'s round.')],
    // the drying line: half-painted lanterns, lit
    ['furn.lantern_hanging', 4, 6], ['furn.lantern_hanging_red', 5, 6], ['furn.lantern_hanging', 6, 6],
    ['furn.lantern_hanging_red', 7, 6], ['furn.lantern_hanging', 10, 6], ['furn.lantern_hanging_red', 11, 6],
    ['furn.lantern_hanging', 12, 6],
    // finished lanterns on their poles, frames waiting
    ['furn.rug_round', 2, 7], ['lantern.paper_amber', 2, 9], ['lantern.paper_red', 3, 10],
    ['furn.lumber_stack', 5, 10],
    ['lantern.paper_pink', 15, 7], ['lantern.paper_blue', 14, 9], ['lantern.paper_green', 15, 10],
    ['furn.cushion_indigo', 12, 9],
    // the floor table where the frames get their paper
    ['furn.crock', 5, 8], ['furn.low_table', 6, 8], ['furn.cushion_gold', 7, 9],
  ],
  spots: [
    ['paint.table', 8, 5, 'up'],
    ['window.seat', 11, 4, 'up'],
    ['oil.store', 13, 5, 'up'],
    ['lune.bed', 2, 5, 'down'],
  ],
  ambient: AMBIENT.dusk,
});
