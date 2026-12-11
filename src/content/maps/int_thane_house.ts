/**
 * `int.thane_house` — Elder Oriel Thane and his granddaughter Juno. Owner: map-interiors-b.
 * Dignified and book-lined: Oriel's records and his late wife Ama's garden books, the reeve's hat and coat on their
 * stand in his room, a study desk with a letter he cannot finish. Juno's end of the house has been annexed: insect jars,
 * cases, a catalogue, bug nets in a pot, a globe — and a jar by her bed that glows faintly blue.
 */
import { AMBIENT, defineRoom, note } from './_lib/interiors_b/room';

export default defineRoom({
  id: 'int.thane_house', name: 'Thane House',
  host: 'kettlewick', hostSpot: 'door.thane_house',
  wall: 'wall_plaster', floor: 'floor_wood', legend: { m: 'floor_mat' },
  //      0123456789012345678901
  plan: [
    '                      ', // 0
    ' #################### ', // 1
    ' #################### ', // 2
    ' #################### ', // 3
    ' #mmmmm#............# ', // 4
    ' #mmmmm#............# ', // 5
    ' #mmmmm#............# ', // 6
    ' #mmmmm#............# ', // 7
    ' #mmmmm#............# ', // 8
    ' #mmmmm#............# ', // 9
    ' #mmmmm#............# ', // 10
    ' #mmmmm.............# ', // 11  doorway into Oriel's room
    ' #mmmmm#............# ', // 12
    ' #mmmmm#............# ', // 13
    ' #################### ', // 14
    '                      ', // 15
  ],
  exit: { x: 12, y: 13 },
  wallPieces: [
    ['furn.window', 3, 3], ['furn.scroll_crane', 5, 3],
    ['furn.window', 12, 3], ['furn.window_round', 17, 3], ['furn.wall_shelf', 19, 3],
  ],
  furn: [
    // Oriel's room: bed, the reeve's hat and coat on their stand, a runner, the old step chest
    ['furn.bed', 2, 4], ['furn.side_table', 3, 4], ['furn.wardrobe', 4, 4], ['furn.hat_stand', 6, 4],
    ['furn.rug_runner', 4, 7], ['furn.candelabra', 6, 7], ['furn.mirror_stand', 2, 8],
    ['furn.step_chest', 2, 13], ['furn.bonsai_pine', 6, 13],
    // the book wall and the study desk
    ['furn.bookshelf', 8, 4, note(
      'The Elder Hall records, copied again in Oriel\'s own upright hand — "so that there are two of everything". '
      + 'A book of rite words in the old speech, with pronunciation pencilled over every line. A slim book of chess '
      + 'problems, every margin annotated; on one page, only: "Yew. WHY."')],
    ['furn.bookshelf', 10, 4, note(
      'Ama Thane\'s garden books, top two shelves, never moved: "Roses for Thin Soil", "The Patient Plum". The bottom '
      + 'shelf has been annexed. A card taped to it reads: "THE INSECTS OF KETTLEWICK, VOLS. 1–4, by J. THANE (aged '
      + '10). Please do not move. Volume 4 is alive."')],
    ['furn.reading_desk', 12, 4, note(
      'Oriel\'s study desk. A letter, begun three times. "My dear girl — Juno is well. Juno is taller. Juno asks—" '
      + 'Crossed out. Under the blotter, his own copy of the Hall minutes for the winter of 1188. One line is underlined '
      + 'so hard the nib went through the page.')],
    // Juno's end
    ['furn.shelf_jars', 14, 4],
    ['furn.bookshelf_small', 16, 4, note(
      'Juno\'s field catalogue, in capitals. "SPECIMEN 206: chime cricket. Alive. Returned." "SPECIMENS 41–81: snails. '
      + 'All Gerald (for efficiency)." A diagram titled "PIM QUINCE: NOT AN INSECT (PROOF)". A slip tucked in the back: '
      + '"Moth. Glows. Do NOT tell Grandpa."')],
    ['furn.display_case_filled', 17, 4], ['furn.bed', 19, 4], ['furn.spirit_lamp', 19, 6],
    ['furn.rug_round', 17, 8], ['furn.school_desk', 19, 9], ['furn.globe', 19, 10], ['furn.umbrella_stand', 19, 12],
    ['furn.basket', 16, 13], ['furn.display_case_filled', 16, 11], ['furn.cushion_green', 17, 6],
    ['furn.plant_bamboo', 8, 6], ['furn.door_curtain', 7, 11],
    // the table: two chairs, side by side
    ['furn.chair', 10, 7], ['furn.chair', 11, 7], ['furn.inn_table', 10, 8],
    ['furn.lantern_hanging', 13, 8], ['furn.lantern_hanging', 5, 10], ['furn.rug_large', 9, 10],
    ['furn.plant_camellia', 8, 13], ['furn.clock_tall', 14, 13], ['furn.vase_tall', 15, 13],
  ],
  spots: [
    ['study.desk', 12, 5, 'up'],
    ['bug.shelf', 14, 5, 'up'],
    ['oriel.seat', 10, 7, 'down'],
    ['juno.seat', 11, 7, 'down'],
    ['oriel.bed', 2, 5, 'down'],
    ['juno.bed', 19, 5, 'down'],
  ],
  ambient: AMBIENT.day,
});
