/**
 * Lore texts: carved Hollen inscriptions and painted signs. Hollen texts are shown as translated, with a short
 * translator's gloss (Dorian or Sister Yew) so each reads well in the lore popup.
 * Canon reference: docs/design/lore.md §2.4, §7, §10. Owner: lore.
 */
import type { LoreDef } from '@/core/schema';

const p = (...paras: string[]): string => paras.join('\n\n');

export default [
  {
    id: 'inscription_footstone',
    title: 'The Footstone',
    kind: 'inscription',
    author: 'Hollen, Year 0 (translated by Dorian Ashgrove)',
    text: p(
      'A single deep spiral, turning outward, cut so long ago that the edges are as soft as a river pebble. Beneath it, three knotmarks, nearly worn away:',
      '«Here the first hand held.»',
      'Gloss: "Held" is the same Hollen root as their name for themselves and for the mountain. It can mean "held the wall", "held on", or "was held". I suspect they meant all three. — D.A.',
      'Someone has wedged a fresh wildflower into the crack above the spiral. Someone always has.',
    ),
    found: 'Ninth Step Farm (farm), the big spiral boulder in the lowest wall by the gate.',
  },
  {
    id: 'inscription_kindling_panel',
    title: 'The Kindling Panel',
    kind: 'inscription',
    author: 'Hollen, carved c. Year 100 (translated by Sister Yew)',
    text: p(
      'A long stone panel, carved in nine scenes read left to right, then back.',
      'A toad on a frozen field; people kneeling. A monkey in a tea bush, holding a leaf out. A heron standing in a river with a gap left open in a fish-weir. A fox leading a line of people through trees. A bear at a hot pool, a bowl beside it. A badger at a door in a cliff. A serow on a rock, a bell around a goat\'s neck below it. A moth over a lantern being painted.',
      'The last scene is mostly empty stone: an owl, very large, wings open over a mountaintop, and under it, nine small lights in a line going down.',
      '«Nine for the nine. Last to sing, first to wake.»',
      'Gloss: children are told the owl wakes first in the morning. The keepers knew it meant something else. — Y.',
    ),
    found: 'Lantern Shrine (shrine_ruins), on the inner wall of the ruined Hall of Keeping.',
  },
  {
    id: 'inscription_keepers_wall',
    title: "The Keepers' Wall",
    kind: 'inscription',
    author: 'Many hands, Year 41 to 1199',
    text: p(
      '«These kept the light. Say them.»',
      'Below, column after column of names cut into the stone, the oldest in Hollen knotmarks — Teleh, Onnu, Maro, Ilun, Ruva — the newer in letters. The Orlos fill a column of their own. The Larks have a short line near the bottom: Benedek Lark, Wil Lark, Ottilie Lark.',
      'The last name in the Leaf column is Posy Wick, cut shallow, as if by a hand that hoped to come back and finish it.',
      'At the foot of the Moon column the stone has been smoothed flat, ready, and a small nine-dot has been scratched beside the empty space. None of the dots are filled.',
    ),
    found: 'Lantern Shrine (shrine_ruins), the long wall of the ruined Hall of Keeping.',
  },
  {
    id: 'inscription_keeping_words',
    title: 'The Keeping Words',
    kind: 'inscription',
    author: 'Hollen, around the plinth of the Firstflame',
    text: p(
      'The marks run around the plinth in a single spiral, turning outward. They are the clearest Hollen carving anywhere on the mountain, as if someone came back again and again to recut them.',
      '«We did not pay you. You did not serve us.',
      'We kept a light so you would know we were here.',
      'You kept the mountain so we would know you were here.',
      'That is all the bargain was. Company, in the dark.',
      'If the lights go out, do not think we left you. Think we are tired, or few, or far.',
      'Wait for us. Someone will come back up the stair.',
      'Someone always comes back.»',
    ),
    found: 'The Hollow Stair (depths), floor 60, the Wardens\' Bed: carved around the Firstflame\'s plinth.',
  },
  {
    id: 'inscription_counting_pools',
    title: 'The Counting Pools',
    kind: 'inscription',
    author: 'Hollen water-keepers, cut over six hundred years',
    text: p(
      'Nine stepped basins, each with a ladder of fine lines cut down its wall and, beside each line, a year-mark. Some lines are deep and old; some are scratched in haste.',
      'Over the first basin: «Water first. Then us.»',
      'Beside an unusually high line: «Year of Two Floods. The plain drowned. We took them in.»',
      'Beside an unusually low one: «The dry year. The fox found the old spring. We thanked him with nine of our best.»',
      'The last mark, lower than any other, has no year-mark beside it. Instead someone has scratched a small heron, standing on one leg, waiting.',
    ),
    found: 'The Hollow Stair (depths), Drip Galleries, floors 11–20; a set piece on one floor per visit.',
  },
  {
    id: 'inscription_vault_lantern',
    title: 'Vault Lantern Plaque',
    kind: 'inscription',
    author: 'Hollen wickwrights',
    text: p(
      'A small stone plaque set below a dead lantern in the Lantern Vaults, its knotmarks filled with old soot.',
      '«Light me when you pass. Leave me burning for the one behind you.',
      'You will not meet them. They will know you were here.»',
      'Below, scratched later in letters, in different hands: "Lit. — Garrick, 1150." "Lit. — B. Amberside, 1152." "Lit. — O.L., 1150, going down. Lit again coming up. The Deep Door would not open for me." "Lit. — G.S. again, 1171, last time."',
      'There is room for more names.',
    ),
    found: 'The Hollow Stair (depths), Lantern Vaults, floors 21–30, beside relightable lanterns.',
  },
  {
    id: 'inscription_mistglass_workshop',
    title: 'Workshop Wall in the Seams',
    kind: 'inscription',
    author: 'Hollen glass-cutters (translated by Dorian Ashgrove)',
    text: p(
      'Carved beside a workbench of solid rock, among chisel marks and abandoned sledges:',
      '«This is where the breath is born. Warm from below, cold from above, and between them, mist.',
      'Cut with the grain. Cut slowly. The glass remembers being breath.',
      'Every pane we cut is a window the Wardens can see through.',
      'Do not cut more than the lanterns need.»',
      'Gloss: the Hollen called this level "the Lungs". Having now stood in it, unable to see my own hand, I find I agree with them about everything. — D.A.',
    ),
    found: 'The Hollow Stair (depths), Mistglass Seams, floors 31–40.',
  },
  {
    id: 'inscription_bell_mould',
    title: 'Mark on a Bell Mould',
    kind: 'inscription',
    author: 'Hollen bell-founders',
    text: p(
      'A great clay mould, cracked, as tall as a child, stamped inside with a ring of nine dots and a single line of knotmarks:',
      '«For the serow\'s lantern. Ring when the wind is honest.',
      'Cast in the warm roots, carried up nine hundred steps, hung by the herd.',
      'If it is lost, cast another. The wind will not mind the difference. The serow will.»',
      'Scratched beside it, much later: "Tobin should see this." The handwriting is Ottilie Lark\'s.',
    ),
    found: 'The Hollow Stair (depths), Ember Roots, floors 41–50: in a ruined forge.',
  },
  {
    id: 'inscription_tired_shrine',
    title: 'The Tired Shrine',
    kind: 'inscription',
    author: 'Hollen bench-mark, with later additions',
    text: p(
      'A small roofed shrine at the fourth bend of the Switchback, with a bench of one flat stone. The Hollen bent-line mark is carved on its post: «Rest here.»',
      'Below it, on a board, in paint that has been touched up many times: "Sit. The mountain will still be here."',
      'Pebbles are heaped on the little altar, one for every climb someone wanted to go well. Wedged among them: a chime with a ribbon, a child\'s tooth in a twist of paper, a tea-tin lid with "for P. — get well, you stubborn thing — T." written inside it.',
    ),
    found: 'The Switchback (terrace_road), the roadside shrine at the fourth bend.',
  },
  {
    id: 'inscription_hushwell',
    title: 'The Hushwell Basin',
    kind: 'inscription',
    author: 'Hollen, Year 41',
    text: p(
      'The spring rises in a basin carved like a cupped hand, palm up, fingers slightly apart so the water spills between them and becomes a stream. Ice rims it even in Highsun.',
      '«Open hand. All water starts as a gift.',
      'What runs from here waters nine steps and the plain below.',
      'Drink. Then let it go.»',
      'The water is so cold it seems to ring in a cup. Climbers who reach it are said to be allowed one wish, provided the wish is for somebody downstream.',
    ),
    found: 'Cloudgate Pass (cloudgate), the spring just below the saddle.',
  },
  {
    id: 'inscription_amberside_doorpost',
    title: 'Amberside Doorpost',
    kind: 'inscription',
    author: 'The Amberside family, 1163',
    text: p(
      'The doorpost of the abandoned herders\' house is cut all over with nine-dots — dozens of them, one for every new moon, the state of the lanterns scratched by a keeper who checked every month. Filled dots, filled dots, filled dots.',
      'The last one, cut deep, has every dot filled but one: their own.',
      'Below it, low down where a child could reach, in uneven letters: "WE WILL COME BACK. — MIRI AMBERSIDE, 7."',
      'And below that, much fainter, the scratches of a goat that has been using the post to scratch its chin for about forty years.',
    ),
    found: 'High Pasture (high_pasture), the doorpost of Amberside House.',
  },
] satisfies LoreDef[];
