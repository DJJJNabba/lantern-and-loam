/**
 * `int.courier_loft` — Nessa Pike's rented loft over the bridge. Owner: map-interiors-b.
 * A route desk under a wall of hand-drawn maps and chalked strings, parcels stacked like a sorting room, six beautiful
 * shelves (built by Ilka) with nothing on them, a window seat for two (Lune's Saturdays), and by the door the packed bag
 * and the rain cape — always ready to leave.
 */
import { AMBIENT, defineRoom, note } from './_lib/interiors_b/room';

export default defineRoom({
  id: 'int.courier_loft', name: 'Courier Loft',
  host: 'kettlewick', hostSpot: 'door.courier_loft',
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
    ['furn.scroll_mountain', 4, 3], ['furn.scroll_mountain', 5, 3], ['furn.scroll_brush', 6, 3],
    ['furn.scroll_mountain', 7, 3],
    ['furn.scroll_mountain', 9, 3], ['furn.clock_wall', 10, 3], ['furn.window_wide', 12, 3], ['furn.wall_shelf', 14, 3],
  ],
  furn: [
    // parcels and the route desk under the map wall
    ['furn.shelf_cloth', 2, 4],
    ['furn.reading_desk', 5, 4, note(
      'Nessa\'s route desk. Maps of every path on the Grandmother, pinned and re-pinned, strings stretched pin to pin: red '
      + 'for the north round, blue for the south. Pencil everywhere. "Bram\'s: 4,012 steps (if he\'s not singing)." '
      + '"Switchback in mist — count Lune\'s lanterns." Under everything, a lowland map nobody pinned up: the coast, its '
      + 'edges gone soft with handling. A kite frame of split bamboo leans against the desk, half covered.')],
    ['furn.bookshelf_small', 8, 4, note(
      'Ilka\'s shelves — six of them, dovetailed, oiled, perfect. Five are empty. The sixth holds a compass and a '
      + 'satchel with a strap mended twice. Deep in the satchel, under the spare cape, one letter with its corners worn '
      + 'round from being carried. You can\'t read the address from here, and it isn\'t yours to look.')],
    // window seat for two
    ['furn.cushion_gold', 12, 4], ['furn.cushion_red', 13, 4], ['furn.bed', 15, 4],
    // sorting floor
    ['furn.stool', 6, 5], ['furn.crate_stack', 2, 7], ['furn.crate', 2, 8], ['furn.crate', 3, 7],
    ['furn.sacks', 2, 10], ['furn.rug_woven', 6, 7],
    // road food eaten standing up
    ['furn.low_table', 12, 8],
    ['furn.lantern_hanging', 11, 7], ['lantern.paper_pink', 14, 9], ['furn.lamp_paper', 15, 7],
    // by the door: the packed bag, the rain cape
    ['furn.hat_stand', 7, 10], ['furn.sack', 10, 10], ['furn.basket', 11, 10],
  ],
  decor: [['item.miso_rice_balls', 12, 8, { layer: 'overhead', dy: -6, dx: 6 }]],
  spots: [
    ['map.wall', 5, 5, 'up'],
    ['window', 12, 4, 'up'],
    ['window.2', 13, 4, 'up'],
    ['nessa.bed', 15, 5, 'down'],
  ],
  ambient: AMBIENT.day,
});
