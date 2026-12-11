/**
 * `int.quince_house` — the Quince family home behind the Pantry (Odessa, Maribel, Pim). Owner: map-interiors-b.
 * A busy kitchen-and-everything room: Maribel's stove and recipe tins, a long table always mid-meal (with a fifth
 * chair kept for Tam), Odessa's ledger desk and its late lamp, umbrellas by the door ("policy"), Pim's bed in the corner
 * with his museum of contraband — and a mat-floored back room where Odessa and Maribel sleep.
 */
import { AMBIENT, defineRoom, note } from './_lib/interiors_b/room';

const FOOD = { layer: 'overhead', dy: -13 } as const;

export default defineRoom({
  id: 'int.quince_house', name: 'Quince House',
  host: 'kettlewick', hostSpot: 'door.quince_house',
  wall: 'wall_plaster', floor: 'floor_wood', legend: { m: 'floor_mat' },
  //      012345678901234567890123
  plan: [
    '                        ', // 0
    ' ###################### ', // 1
    ' ###################### ', // 2
    ' ###################### ', // 3
    ' #.............#mmmmmm# ', // 4
    ' #.............#mmmmmm# ', // 5
    ' #.............#mmmmmm# ', // 6
    ' #.............#mmmmmm# ', // 7
    ' #.............#mmmmmm# ', // 8
    ' #.............#mmmmmm# ', // 9
    ' #.............#mmmmmm# ', // 10
    ' #.............#mmmmmm# ', // 11
    ' #.............mmmmmmm# ', // 12  doorway into the back room
    ' #.............#mmmmmm# ', // 13
    ' #.............#mmmmmm# ', // 14
    ' ###################### ', // 15
    '                        ', // 16
  ],
  exit: { x: 8, y: 14 },
  wallPieces: [
    ['furn.wall_shelf_long', 2, 3], ['furn.scroll_brush', 5, 3], ['furn.wall_shelf', 6, 3], ['furn.window', 11, 3],
    ['furn.clock_wall', 13, 3], ['furn.lantern_wall', 14, 3],
    ['furn.window', 17, 3], ['furn.scroll_mountain', 19, 3], ['furn.window', 20, 3],
  ],
  furn: [
    // Maribel's kitchen run along the north wall
    ['furn.stove', 2, 4], ['furn.bun_steamer', 4, 4], ['furn.shop_counter', 5, 4], ['furn.shop_counter', 6, 4],
    ['furn.shelf_jars', 7, 4],
    ['furn.bookshelf_small', 9, 4, note(
      'Maribel\'s recipe tins, labelled in big loopy letters. KETTLE BUNS — "prove till it sighs." BROTH (Thessaly\'s '
      + 'ugly fish) — "skim, skim, skim, then leave it ALONE." SWITCHBACK NOODLES — "chilli: Tobin double, Plain Broth '
      + 'No Scallion none." At the back, one card crossed out and rewritten many times: "Quince Noodle House. A roof. '
      + 'Four tables. A sign. Soon."')],
    ['furn.sack_rice', 10, 4],
    // Odessa's ledger desk and the lamp she lights after everyone is in bed
    ['furn.reading_desk', 12, 4, note(
      'The Pantry ledger, open, a pencil in the spine. Tight, tidy columns. Down the right-hand side, page after page, '
      + 'the same two words: ON ACCOUNT. "Hask, H. — paid (on time)." "Reed, A. — on account." "Calloway — on account." '
      + '"Stonehand — on account (do not mention it to him)." At the foot of tonight\'s page, much smaller: '
      + '"Policy: they eat."')],
    ['furn.lantern_table', 14, 4],
    ['furn.hanging_herbs', 3, 6], ['furn.lantern_hanging', 5, 8], ['furn.lantern_hanging', 11, 7],
    // the table, mid-meal; the end chair is Tam's
    ['furn.chair', 7, 6], ['furn.chair', 8, 6], ['furn.chair', 10, 6],
    ['furn.inn_table', 7, 7], ['furn.inn_table', 9, 7],
    ['furn.stool', 8, 8], ['furn.stool', 9, 8], ['furn.stool', 10, 8],
    ['furn.rug_woven', 7, 10], ['furn.barrel', 2, 7], ['furn.crate_produce', 2, 8], ['furn.plant_bamboo', 14, 13],
    // Pim's corner
    ['furn.bookshelf_small', 2, 10, note(
      'A shelf with a sign: "PIMS MUSEM — NO GIRLS (EXEPT JUNO) (EXEPT NOT JUNO)." Exhibits: a slingshot (confiscated '
      + 'three times, recovered three times). A jar with holes punched in the lid, labelled GENERAL — empty; General is '
      + 'out. One goat tooth. Four feathers. A rock that is "probly a dragon egg". A drawing of Tobin lifting an anvil, '
      + 'with Pim standing on the anvil.')],
    ['furn.crock', 3, 10], ['furn.crate', 4, 10], ['furn.bed', 2, 11], ['furn.toy_chest', 3, 11],
    ['furn.rug_small', 3, 13], ['furn.plant_fern', 2, 14],
    // the door: umbrellas (policy), Odessa's coat, pantry overflow
    ['furn.umbrella_stand', 7, 14], ['furn.hat_stand', 10, 14], ['furn.crate_stack', 14, 9], ['furn.sacks', 13, 14],
    ['furn.chest', 14, 10],
    // back room: Odessa (by the door) and Maribel (by the window)
    ['furn.bed', 16, 4], ['furn.side_table', 17, 4], ['furn.wardrobe', 18, 4],
    ['furn.bookshelf_small', 20, 4, note(
      'Three cookbooks, all splashed with broth. A jar painted NOODLE HOUSE in red, and under it in pencil: "PIM: NO." '
      + 'It is lighter than it ought to be. Folded very small behind it, a pamphlet from a lowland cookery school, '
      + 'soft from being opened and closed.')],
    ['furn.bed', 21, 4], ['furn.mirror_stand', 21, 7], ['furn.rug_large', 17, 7],
    ['furn.door_curtain', 15, 12], ['furn.lantern_hanging_red', 18, 11],
    ['furn.chest', 16, 14], ['furn.folding_screen', 18, 14], ['furn.basket', 21, 11], ['furn.lamp_paper', 21, 14],
  ],
  decor: [
    ['item.kettle_buns', 7, 7, { ...FOOD, dx: 2 }], ['item.miso_noodle_soup', 8, 7, FOOD],
    ['item.pickles', 9, 7, { ...FOOD, dx: 4 }], ['item.brewed_black_tea', 10, 7, FOOD],
  ],
  spots: [
    ['kitchen.stove', 3, 5, 'up'],
    ['kitchen.counter', 5, 5, 'up'],
    ['ledger.desk', 12, 5, 'up'],
    ['odessa.seat', 7, 6, 'down'],
    ['maribel.seat', 8, 6, 'down'],
    ['pim.seat', 9, 8, 'up'],
    ['guest.seat', 10, 8, 'up'],
    ['pim.bed', 2, 12, 'down'],
    ['odessa.bed', 16, 5, 'down'],
    ['maribel.bed', 21, 5, 'down'],
  ],
  ambient: AMBIENT.hearth,
});
