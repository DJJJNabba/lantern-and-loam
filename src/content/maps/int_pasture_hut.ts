/**
 * `int.pasture_hut` — Bram Calloway's one-room hut on the High Pasture. Owner: map-interiors-b.
 * Cheese shelves and a press, bags of wool, a hearth in the corner, the livestock counter where he sells (zone
 * `shop.pasture`), his song book with a coiled fiddle string — and a hay bale, a feed trough and a sign by the door
 * that suggest a goat has been living indoors.
 */
import { AMBIENT, defineRoom, lore, note } from './_lib/interiors_b/room';

export default defineRoom({
  id: 'int.pasture_hut', name: 'Pasture Hut', region: 'pasture',
  host: 'high_pasture', hostSpot: 'door.pasture_hut',
  wall: 'wall_wood', floor: 'floor_wood', legend: { s: 'floor_stone' },
  //      0123456789012345
  plan: [
    '                ', // 0
    ' ############## ', // 1
    ' ############## ', // 2
    ' ############## ', // 3
    ' #..........ss# ', // 4
    ' #..........ss# ', // 5
    ' #..........ss# ', // 6
    ' #............# ', // 7
    ' #............# ', // 8
    ' #............# ', // 9
    ' #............# ', // 10
    ' ############## ', // 11
    '                ', // 12
  ],
  exit: { x: 6, y: 10 },
  wallPieces: [
    ['furn.window', 3, 3], ['furn.wall_shelf', 5, 3], ['furn.scroll_brush', 8, 3], ['furn.window', 10, 3],
  ],
  furn: [
    ['furn.bed', 2, 4],
    ['furn.bookshelf_small', 3, 4, lore('legend_tuft_and_the_lost_kid',
      'Bram\'s song book. One song for every villager, each titled with a name, none with the tune written down. "For '
      + 'Nessa (fast)." "For Pim (gentle — don\'t tell him)." "For the farmer (still working on the ending)." Coiled in '
      + 'the back, a spare fiddle string.')],
    ['machine.cheese_press', 4, 4], ['furn.shelf_jars', 5, 4], ['furn.crock', 7, 4], ['furn.sacks', 8, 4],
    ['furn.barrel', 10, 4], ['furn.hearth_pit', 12, 4],
    // the livestock counter
    ['furn.shop_counter', 8, 7], ['furn.shop_counter', 9, 7], ['furn.shop_counter', 10, 7],
    ['furn.lantern_hanging', 6, 6],
    // the goat's corner (the goat is not supposed to be in here)
    ['yard.hay_bale', 2, 8], ['yard.feed_trough', 2, 9], ['furn.rug_round', 3, 6],
    ['yard.sign', 4, 10, note('NO GOATS INSIDE.\n(Marigold. This means you.)\n(Marigold, PLEASE.)')],
    ['furn.basket', 11, 10], ['furn.lamp_paper', 13, 10], ['furn.stool', 13, 8],
  ],
  decor: [['animal.goat', 4, 9, { dx: 2 }]],
  spots: [
    ['cheese.shelf', 5, 5, 'up'],
    ['counter', 9, 6, 'down'],
    ['hearth', 12, 6, 'up'],
    ['bram.bed', 2, 5, 'down'],
  ],
  zones: [['shop.pasture', 8, 6, 3, 3, { shop: 'pasture', keeper: 'bram', spot: 'counter' }]],
  ambient: AMBIENT.hearth, ambience: ['fire'],
});
