/**
 * `int.brandt_house` — Ilka Brandt and her grandfather Stellan. Owner: map-interiors-b.
 * Joinery everywhere: turned posts at the bedroom door, a step chest and a dresser, a mat-floored hearth with two chairs facing each
 * other (his and hers). Stellan's game table sits under the wide window; his stone samples live in a glass case; the
 * camellia by the door was Britt's. Through the doorway, two beds and Ilka's sketchbook full of walls and tiny birds.
 */
import { AMBIENT, defineRoom, note } from './_lib/interiors_b/room';

export default defineRoom({
  id: 'int.brandt_house', name: 'Brandt House',
  host: 'kettlewick', hostSpot: 'door.brandt_house',
  wall: 'wall_wood', floor: 'floor_wood', legend: { m: 'floor_mat' },
  //      01234567890123456789
  plan: [
    '                    ', // 0
    ' ################## ', // 1
    ' ################## ', // 2
    ' ################## ', // 3
    ' #...........#....# ', // 4
    ' #...........#....# ', // 5
    ' #...........#....# ', // 6
    ' #.mmmm......#....# ', // 7
    ' #.mmmm......#....# ', // 8
    ' #.mmmm......#....# ', // 9
    ' #.mmmm...........# ', // 10  doorway into the bedroom
    ' #...........#....# ', // 11
    ' #...........#....# ', // 12
    ' ################## ', // 13
    '                    ', // 14
  ],
  exit: { x: 7, y: 12 },
  wallPieces: [
    ['furn.wall_shelf_long', 2, 3], ['furn.scroll_mountain', 7, 3], ['furn.window_wide', 10, 3],
    ['furn.lantern_wall', 12, 3], ['furn.window', 15, 3], ['furn.scroll_crane', 16, 3],
  ],
  furn: [
    // kitchen, the stone case, Stellan's game table under the window
    ['furn.stove', 2, 4], ['furn.crock', 4, 4], ['furn.display_case_filled', 5, 4],
    ['furn.bookshelf_small', 7, 4, note(
      'Stellan\'s stone samples, each tied with a paper label in a shaking hand. "Oldbridge keystone — chip — 1171. '
      + 'BEHAVE." "Hollow Stair granite. Good footing." "Drain cap, the square, 1163. Not one puddle." One label has '
      + 'been turned to face the wall. If you turn it round: "Shrine terrace. The one I\'m sorry for."')],
    ['furn.cushion_red', 9, 4], ['furn.low_table', 10, 4], ['furn.cushion_indigo', 12, 4],
    // turned posts either side of the bedroom doorway (Brandt joinery)
    ['furn.pillar', 12, 9], ['furn.pillar', 12, 11], ['furn.door_curtain', 13, 10],
    // the hearth: his chair, her chair
    ['furn.chair', 3, 7], ['furn.chair', 6, 7], ['furn.hearth_pit', 4, 8],
    // the table
    ['furn.chair', 9, 7], ['furn.chair', 10, 7], ['furn.inn_table', 9, 8], ['furn.lamp_square', 2, 10],
    // the door
    ['furn.plant_camellia', 2, 12], ['furn.hat_stand', 9, 12], ['furn.vase_branches', 12, 12],
    // bedroom
    ['furn.bed', 14, 4], ['furn.step_chest', 15, 4], ['furn.bed', 17, 4], ['furn.rug_runner', 15, 7],
    ['furn.bookshelf_small', 17, 8, note(
      'Ilka\'s sketchbook: walls in section, every stone numbered, loads written in the margins. "Switchback bend 2 — '
      + 'won\'t see winter. Will by spring." "Ninth Step, upper wall — kept. (For whoever comes.)" In the corner of '
      + 'every page, very small, the same bird.')],
    ['furn.lantern_hanging', 15, 11], ['furn.chest', 17, 12], ['furn.lamp_paper', 14, 12], ['furn.dresser', 15, 12],
  ],
  spots: [
    ['hearth.chair', 3, 7, 'down'],
    ['ilka.chair', 6, 7, 'down'],
    ['stellan.seat', 9, 7, 'down'],
    ['ilka.seat', 10, 7, 'down'],
    ['stellan.bed', 14, 5, 'down'],
    ['ilka.bed', 17, 5, 'down'],
  ],
  ambient: AMBIENT.hearth, ambience: ['fire'],
});
