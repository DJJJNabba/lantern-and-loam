/**
 * `int.hask_house` — Hale Hask and his son Tobin. Owner: map-interiors-b.
 * Spare and sturdy: stone walls, two beds, two chairs, a forge-black stove. The north-east wall belongs to Tobin's
 * tuned wind chimes; his bench of little bell models sits under them, and in the corner hangs the bell he will not
 * finish. Hale's shelf hides a casting book he swears he never reads.
 */
import { AMBIENT, defineRoom, note } from './_lib/interiors_b/room';

const ON_BENCH = { layer: 'overhead', dy: -15 } as const;

export default defineRoom({
  id: 'int.hask_house', name: 'Hask House',
  host: 'kettlewick', hostSpot: 'door.hask_house',
  wall: 'wall_stone', floor: 'floor_wood', legend: { s: 'floor_stone' },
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
    ' #.........ssss.# ', // 8
    ' #.........ssss.# ', // 9
    ' #.........ssss.# ', // 10
    ' #..............# ', // 11
    ' ################ ', // 12
    '                  ', // 13
  ],
  exit: { x: 8, y: 11 },
  wallPieces: [['furn.window', 4, 3], ['furn.lantern_wall', 6, 3], ['furn.window', 10, 3], ['furn.clock_wall', 14, 3]],
  furn: [
    // Hale's side: bed, the shelf, his tools
    ['furn.bed', 2, 4],
    ['furn.bookshelf_small', 3, 4, note(
      'Almanacs, and an order book kept in days, not dates: "Hoe — Reed — 2 days." "Hinge — Pantry — 2 days (she\'ll '
      + 'pay)." Wrapped in oilcloth at the very back, an older book in a cramped hand: "BELLS — on the mould, the '
      + 'metal, and patience." The oilcloth has been folded and unfolded so often it has gone soft.')],
    ['furn.tool_rack', 4, 4], ['furn.stove', 7, 4], ['furn.barrel', 9, 4],
    // Tobin's wall of chimes, his tunes, his bed
    ['furn.cushion_red', 10, 4],
    ['yard.wind_chime', 11, 4], ['yard.wind_chime', 12, 4], ['yard.wind_chime', 13, 4],
    ['furn.bookshelf_small', 14, 4, note(
      'A stack of paper weighted down with a bell clapper: "TUNES — NOT FOR PLAYING." Each page is a row of numbers '
      + 'and tiny bell shapes. One has a name at the top, scratched out so hard the paper tore. Underneath, in Tobin\'s '
      + 'big letters: "Bell no. 91. Cracked. Good crack though."')],
    ['furn.bed', 15, 4], ['yard.wind_chime', 15, 7],
    // the table: two chairs, no more
    ['furn.chair', 6, 6], ['furn.chair', 7, 6], ['furn.inn_table', 6, 7], ['furn.lantern_hanging', 9, 7],
    // Tobin's bench of bell models and the bell he will not finish
    ['furn.workbench', 11, 8], ['furn.anvil', 13, 8], ['struct.bell_frame', 13, 10],
    // the door and the corner
    ['furn.crate', 2, 9], ['furn.sacks', 2, 11], ['furn.rug_small', 5, 9], ['furn.hat_stand', 7, 11],
    ['furn.candle_stand', 15, 11],
  ],
  decor: [
    ['item.charm_echo_bell', 11, 8, ON_BENCH], ['item.bell_shard', 12, 8, { ...ON_BENCH, dx: -2 }],
  ],
  spots: [
    ['hale.seat', 6, 6, 'down'],
    ['tobin.seat', 7, 6, 'down'],
    ['tobin.workbench', 11, 9, 'up'],
    ['hale.bed', 2, 5, 'down'],
    ['tobin.bed', 15, 5, 'down'],
  ],
  ambient: AMBIENT.day, ambience: ['chimes'],
});
