/**
 * `int.wick_cottage` — Granny Posy Wick's crooked cottage halfway down the Switchback. Owner: map-interiors-b.
 * The cosiest room in the game: a sunken hearth with two chairs (hers, and Ottilie's, which nobody sits in), the
 * kettle always on beside the tea table, dried tea hanging over the stove, a window seat looking down the road, the
 * shrine shelf with the First Flush sketch, and the Leaf lantern keeper's tools she still oils.
 */
import { AMBIENT, defineRoom, note } from './_lib/interiors_b/room';

export default defineRoom({
  id: 'int.wick_cottage', name: 'Wick Cottage',
  host: 'terrace_road', hostSpot: 'door.wick_cottage',
  wall: 'wall_wood', floor: 'floor_wood', legend: { m: 'floor_mat' },
  //      0123456789012345
  plan: [
    '                ', // 0
    ' ############## ', // 1
    ' ############## ', // 2
    ' ############## ', // 3
    ' #............# ', // 4
    ' #............# ', // 5
    ' #...mmmm.....# ', // 6
    ' #...mmmm.....# ', // 7
    ' #...mmmm.....# ', // 8
    ' #...mmmm.....# ', // 9
    ' #............# ', // 10
    ' #............# ', // 11
    ' ############## ', // 12
    '                ', // 13
  ],
  exit: { x: 7, y: 11 },
  wallPieces: [
    ['furn.lantern_wall', 2, 3], ['furn.window', 3, 3], ['furn.scroll_lantern', 5, 3],
    ['furn.window_wide', 7, 3], ['furn.wall_shelf_long', 11, 3], ['furn.clock_wall', 13, 3],
  ],
  furn: [
    // bed corner and the shrine shelf
    ['furn.bed', 2, 4], ['furn.side_table', 3, 4],
    ['furn.bookshelf_small', 4, 4, note(
      'A little shrine shelf. In a frame of pressed bark, a pencil sketch: two girls, seventeen and fifteen, glaring '
      + 'at each other over one tea bush. Underneath, in a careful old hand: "First Flush, 1139. I won. — P." Squeezed '
      + 'in below, in different ink: "You did not. — T." Beside it a candle stub, a pebble from the Switchback, and a '
      + 'second cup, turned upside down so the dust can\'t get in.')],
    ['furn.candle_stand', 5, 4],
    // window seat looking down the Switchback, and the keeper's tools
    ['furn.cushion_green', 7, 4], ['furn.cushion_gold', 8, 4], ['furn.tool_rack', 9, 4],
    // kitchen: stove, dried tea overhead, the tea chest and the pickle crock
    ['furn.stove', 11, 4], ['furn.crock', 13, 4], ['furn.tea_chest', 13, 5],
    ['furn.hanging_herbs', 10, 6], ['furn.hanging_herbs', 2, 6],
    // the hearth: her chair, and Ottilie's
    ['furn.chair', 5, 6], ['furn.chair', 8, 6], ['furn.hearth_pit', 6, 7],
    ['furn.lantern_hanging', 9, 6],
    // tea corner: the kettle is always on
    ['furn.kettle_brazier', 13, 7], ['furn.cushion_indigo', 10, 8], ['furn.tea_table', 11, 8],
    ['furn.cushion_plum', 13, 8], ['furn.cushion_red', 11, 9],
    // knitting corner and the door
    ['furn.rug_round', 2, 8], ['furn.basket', 4, 10],
    ['furn.bookshelf_small', 2, 10, note(
      'A tea-stained notebook, "LEAF — P. WICK" scratched on the cover. "New moon: oil, a fresh wick, two leaves and a '
      + 'bud on the offering stone. NEVER three. The sixth bend bites — mind your feet, Posy." The last few entries '
      + 'are in another hand: "Fed her. Trimmed the wick. Your bushes say hello. — T." Then the pages stop.')],
    ['furn.plant_camellia', 2, 11], ['furn.hat_stand', 5, 11], ['furn.umbrella_stand', 10, 11],
    ['furn.lamp_paper', 13, 11], ['furn.vase_branches', 12, 11],
  ],
  spots: [
    ['posy.bed', 2, 5, 'down'],
    ['posy.chair', 5, 6, 'down'],
    ['window.seat', 7, 4, 'up'],
    ['kitchen.stove', 11, 5, 'up'],
    ['tea.table', 11, 9, 'up'],
    ['guest.seat', 13, 8, 'left'],
  ],
  ambient: AMBIENT.hearth, ambience: ['fire'],
});
