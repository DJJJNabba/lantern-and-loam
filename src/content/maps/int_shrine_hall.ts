/**
 * The Shrine Hall (int.shrine_hall, in shrine_ruins) — Sister Yew's hall at the top of the Hundred Steps.
 * Owner: map-interiors-a.
 * Vermilion posts and dark timber, nine small alcoves in the north wall (one per Warden, in lantern order: Loam, Leaf,
 * Stream, Grove, Hearth, Stone, Herd, Craft, Moon) each with a candle and a token, the altar and offering table, the
 * small bell, the meditation mats, Yew's (terrible) chess board, and her screened living corner.
 * Alcove candle state: { warden: '<warden id>', alcove: n }.
 */
import type { MapDef } from '@/core/schema';
import { plan, room, TER } from './_lib/interiors_a/kit';

/** Warden of each alcove (lantern order) and the token on its shelf. */
const ALCOVES: [string, string][] = [
  ['brumble', 'plant_fern'], ['pekoe', 'plant_camellia'], ['sill', 'vase_round'], ['russet', 'bonsai_maple'],
  ['oben', 'crock'], ['dolm', 'vase_tall'], ['tuft', 'bonsai_pine'], ['vesper', 'lantern_table'], ['hush', 'spirit_lamp'],
];
const ALCOVE_X = (i: number): number => 3 + i * 2;

//             x: 01234567890123456789012
const ROWS = [
  '#######################',
  '#######################',
  '#######################',
  '###.#.#.#.#.#.#.#.#.###', // 3-4 the nine alcoves (x3..19 step 2), recessed behind the wall line
  '###.#.#.#.#.#.#.#.#.###',
  '#.....................#', // 5
  '#.....................#',
  '#.....................#',
  '#.....................#', // 8
  '#.......mmmmmmm.......#',
  '#.......mmmmmmm.......#',
  '#.......mmmmmmm.......#', // 11
  '#.....................#',
  '#.....................#', // 13
  '#######################',
];

export default {
  id: 'int.shrine_hall', name: 'The Shrine Hall', kind: 'indoor', region: 'ruins', width: 23, height: 15,
  ambient: [0.96, 0.86, 0.78], music: 'shrine', ambience: [],
  build(m) {
    plan(m, ROWS, TER.timber, TER.wood);
    const r = room(m);

    // ── the nine alcoves
    ALCOVES.forEach(([warden, token], i) => {
      const x = ALCOVE_X(i);
      r.put('candle_stand', x, 3, { warden, alcove: i + 1 });
      r.put(token, x, 4, { warden });
    });

    // ── altar and offering table
    r.put('low_table', 10, 6, { offering: true }); r.put('candelabra', 9, 6); r.put('candelabra', 12, 6);
    r.spot('altar', 11, 7, 'up');
    r.put('struct.bell_frame', 16, 7);
    r.put('pillar', 2, 6); r.put('pillar', 20, 6); r.put('pillar', 2, 11); r.put('pillar', 20, 11);
    r.put('lantern_hanging_red', 6, 7); r.put('lantern_hanging_red', 15, 10); r.put('lantern_hanging_red', 6, 11);
    r.put('lantern_hanging', 11, 12); r.put('rug_small', 10, 8);

    // ── meditation mats
    r.seat('meditation.mat', 'cushion_red', 11, 10, 'up'); r.put('cushion_indigo', 9, 10); r.put('cushion_gold', 13, 10);

    // ── Yew's chess board (she loses to everyone)
    r.put('side_table', 4, 9, { chess: true }); r.put('cushion_green', 3, 9); r.put('cushion_plum', 5, 9);
    r.put('bookshelf_small', 1, 8, { lore: 'legend_hush_first_kindling' });

    // ── living corner behind the screens
    r.put('folding_screen', 18, 11); r.put('bed', 21, 12); r.spot('yew.bed', 21, 13, 'down');
    r.put('lamp_paper', 21, 11); r.put('bookshelf_small', 18, 13, { lore: 'lullaby_mist_on_the_step' });
    r.put('vase_branches', 1, 13); r.put('umbrella_stand', 14, 13);

    r.exit(10, 13, { map: 'shrine_ruins', spot: 'door.shrine_hall' });
  },
} satisfies MapDef;
