/**
 * Dorian's Archive (int.archive) — an old granary half turned into a museum. Owner: map-interiors-a.
 * North: the library (tall readable shelves, the reading table, the big window, crates from Ostry) with Dorian's cot
 * hidden behind a freestanding shelf. South: the museum hall — one EMPTY display case per relic, laid out by the six
 * ARCHIVE_SETS (docs/design/depths.md §3), each run headed by a label cabinet; Dorian's desk by the door is where
 * donations are made.
 *
 * Display case state: { set: '<archive set id>', relic: '<relic item id>', slot: 'relic.<n>' } (n = 1..30 in gallery
 * order). Label cabinets (furn.bookshelf_small): { set, label: true, text }.
 */
import type { MapDef } from '@/core/schema';
import relics, { ARCHIVE_SETS } from '@/content/items/depths_relics';
import { plan, room, TER } from './_lib/interiors_a/kit';

//             x: 012345678901234567890123
const ROWS = [
  '########################',
  '########################',
  '########################',
  '#......................#', // 3 library
  '#......................#',
  '#......................#',
  '#......................#',
  '#ssssssssssssssssssssss#', // 7 museum aisle
  '#ssssssssssssssssssssss#', // 8 cases
  '#ssssssssssssssssssssss#', // 9 cases
  '#ssssssssssssssssssssss#', // 10 aisle
  '#ssssssssssssssssssssss#', // 11 cases
  '#ssssssssssssssssssssss#', // 12 cases
  '#ssssssssssssssssssssss#', // 13 aisle
  '#ssssssssssssssssssssss#',
  '#ssssssssssssssssssssss#',
  '#ssssssssssssssssssssss#', // 16 door
  '########################',
];

/** Gallery runs: [set id, x of the label, y]. Cases follow the label to the east. */
const RUNS: [string, number, number][] = [
  ['lamplighters', 2, 8], ['tea_table', 13, 8],
  ['masons', 2, 9], ['waterworks', 13, 9],
  ['votives', 2, 11],
  ['reckonings', 2, 12],
];

export default {
  id: 'int.archive', name: 'The Archive', kind: 'indoor', region: 'village', width: 24, height: 18,
  ambient: [0.93, 0.9, 0.86], music: 'archive', ambience: [],
  build(m) {
    plan(m, ROWS, TER.plaster, TER.wood);
    const r = room(m);

    // ── library: tall shelves (readable), the window, the reading table
    r.put('bookshelf', 1, 3, { lore: 'survey_of_the_nine_steps' }); r.spot('shelves.1', 2, 4, 'up');
    r.put('bookshelf', 3, 3, { lore: 'lamplighters_primer' });
    r.put('bookshelf', 5, 3, { lore: 'legend_old_lantern_eye' });
    r.window(8, 2, 'window_wide'); r.spot('window', 8, 3, 'up');
    r.put('globe', 10, 3);
    r.put('inn_table', 12, 4); r.seat('reading.table', 'chair', 11, 4, 'right'); r.seat('reading.table.2', 'chair', 14, 4, 'left');
    r.put('lantern_table', 12, 3);
    r.put('reading_desk', 15, 3, { lore: 'inscription_keeping_words' });
    r.put('crate_stack', 17, 3); r.put('crate', 7, 6); r.put('crate_stack', 6, 6); r.put('sacks', 16, 6); r.put('rug_woven', 9, 5);
    r.wall('scroll_mountain', 11, 2); r.wallLantern(5, 2, 52); r.window(14, 2);

    // ── Dorian's cot, hidden behind a freestanding shelf
    r.put('bed', 22, 3); r.spot('dorian.cot', 22, 4, 'down');
    r.put('lantern_table', 19, 3); r.put('hat_stand', 21, 3);
    r.put('bookshelf', 19, 5, { lore: 'letter_amberside_child' }); r.put('bookshelf', 21, 5, { lore: 'song_kindling_song' });
    r.wall('clock_wall', 20, 2);

    // ── museum hall: empty cases by set
    let slot = 0;
    for (const [set, lx, y] of RUNS) {
      const info = ARCHIVE_SETS.find((s) => s.id === set);
      const ids = relics.filter((d) => d.tags?.includes(`archive.set.${set}`)).map((d) => d.id);
      r.put('bookshelf_small', lx, y, { set, label: true, text: info ? `${info.name}. ${info.blurb}` : set });
      ids.forEach((relic, i) => { slot++; r.put('display_case', lx + 1 + i * 2, y, { set, relic, slot: `relic.${slot}` }); });
    }
    r.spot('display.hall', 11, 10, 'up');
    r.put('lantern_hanging', 6, 10); r.put('lantern_hanging', 17, 10); r.put('lantern_hanging', 11, 7);
    r.put('lantern_hanging', 5, 13); r.put('lantern_hanging', 21, 13);

    // ── Dorian's desk (donations) by the door, buried in paper
    r.put('desk', 16, 14); r.seat('desk', 'chair', 16, 13, 'down'); r.spot('desk.front', 16, 15, 'up');
    r.put('crate_stack', 19, 14); r.put('crate', 18, 14); r.put('candelabra', 15, 14); r.put('sacks', 20, 16);
    r.put('rug_large', 4, 14); r.put('plant_bamboo', 1, 16); r.put('bench', 3, 16); r.put('plant_fern', 22, 16);

    r.exit(11, 16, { map: 'kettlewick', spot: 'door.archive' });
  },
} satisfies MapDef;
