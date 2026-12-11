/**
 * `int.ranger_cabin` — Ranger Hollis Marrow's log cabin in Cedarhush (Maren stays on Sundays). Owner: map-interiors-b.
 * Log walls, a stone-floored hearth with a wood pile, and beside it the recovering owlet's box (an old woven cradle
 * lined with moss). A shelf of pressed leaves and her one-line logbook, an axe on the rack, two chairs at the table,
 * and the spirit-path rules scratched on a board inside the door.
 */
import { AMBIENT, defineRoom, lore } from './_lib/interiors_b/room';

export default defineRoom({
  id: 'int.ranger_cabin', name: "Ranger's Cabin", region: 'forest',
  host: 'cedarhush', hostSpot: 'door.ranger_cabin',
  wall: 'wall_wood', floor: 'floor_wood', legend: { s: 'floor_stone' },
  //      012345678901234567
  plan: [
    '                  ', // 0
    ' ################ ', // 1
    ' ################ ', // 2
    ' ################ ', // 3
    ' #..............# ', // 4
    ' #..............# ', // 5
    ' #...ssss.......# ', // 6
    ' #...ssss.......# ', // 7
    ' #...ssss.......# ', // 8
    ' #...ssss.......# ', // 9
    ' #..............# ', // 10
    ' #..............# ', // 11
    ' ################ ', // 12
    '                  ', // 13
  ],
  exit: { x: 8, y: 11 },
  wallPieces: [
    ['furn.window', 3, 3], ['furn.lantern_wall', 9, 3], ['furn.window', 12, 3], ['furn.scroll_mountain', 15, 3],
  ],
  furn: [
    // the cabin bed (her side, Maren's side) and the logbook shelf
    ['furn.bed_double', 2, 4], ['furn.side_table', 4, 4],
    ['furn.bookshelf', 5, 4, lore('legend_russet_long_way',
      'Pressed-leaf books, one leaf from every tree in Cedarhush that ever dropped one, flattened and named: "Old '
      + 'cedar. 1184. First autumn." And Hollis\'s logbook, every entry one line long: "Six owlets. Four flew. Good."')],
    ['furn.tool_rack', 7, 4],
    // kitchen
    ['furn.stove', 10, 4], ['furn.shop_counter', 12, 4], ['furn.shop_counter', 13, 4], ['furn.barrel', 14, 4],
    ['furn.crock', 15, 4],
    // hearth, wood, and the owlet box
    ['yard.wood_pile', 5, 7], ['furn.hearth_pit', 6, 7], ['furn.cradle', 8, 6],
    // table
    ['furn.hanging_herbs', 2, 7], ['furn.crate', 15, 9], ['furn.chest', 15, 10], ['furn.chair', 11, 7], ['furn.chair', 12, 7], ['furn.inn_table', 11, 8],
    ['furn.lantern_hanging', 9, 9],
    // the door
    ['furn.plant_fern', 2, 11], ['furn.basket', 3, 11], ['furn.hat_stand', 7, 11],
    ['yard.sign', 10, 11, lore('rhyme_spirit_path_rules',
      'Scratched into a board inside the door, in a child\'s careful letters, the rules for the spirit path.')],
    ['furn.rug_woven', 12, 10],
  ],
  spots: [
    ['kitchen.counter', 12, 5, 'up'],
    ['owl.box', 8, 7, 'up'],
    ['hearth', 6, 9, 'up'],
    ['table', 11, 7, 'down'],
    ['table.2', 12, 7, 'down'],
    ['hollis.bed', 2, 5, 'down'],
    ['maren.guest_bed', 3, 5, 'down'],
  ],
  ambient: AMBIENT.forest, ambience: ['fire'],
});
