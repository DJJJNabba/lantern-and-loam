/**
 * The village calendar by post: Elder Oriel's seasonal almanac leaflets, festival invitations (two days ahead, year 1),
 * shop and service notices, and a few from Pim. Every `when` fires once per player, the first morning it holds.
 * Owner: storydata. Calendar table: docs/design/story.md §5.
 */
import type { MailDef } from '@/core/schema';

const p = (...paras: string[]): string => paras.join('\n\n');
const done = (id: string) => ({ quest: { id, state: 'done' as const } });

export default [
  // ---------------------------------------------------------------- almanac leaflets (Elder Oriel)
  {
    id: 'almanac_mistbloom',
    from: 'oriel',
    subject: 'Almanac: Mistbloom',
    when: { season: 'spring', day: [3, 28] },
    body: p(
      'THE KETTLEWICK ALMANAC - MISTBLOOM',
      'The mountain wakes from the bottom up. Your step thaws first; Cloudgate last.',
      'Mist every few days. Plant in the wet, pick in the mist, drink in the dry. Late frosts until about the eighteenth: keep tender things near a light.',
      'Fiddleheads in Cedarhush, leeks on the walls, bamboo shoots in Whisperstalk by mid-month. The Shrine Plum flowers first. Do not shake it.',
      'First Flush: the 13th, in the square. Mistblossom Viewing: the 26th, on the Hundred Steps.',
      'If the crane faces the Pass, bring your washing in.',
      '- O. Thane, Reeve',
    ),
  },
  {
    id: 'almanac_highsun',
    from: 'oriel',
    subject: 'Almanac: Highsun',
    when: { season: 'summer' },
    body: p(
      'THE KETTLEWICK ALMANAC - HIGHSUN',
      'Long, green and humid below; mild above. Storms come down off Cloudgate about three in the afternoon, crash for an hour, and clear. Your upper step stays misty in the mornings, which the tea likes.',
      'Paddies full; fireflies over the Flats in the last week. Herds go up to the High Shelf.',
      'Paddy Splash: the 11th, at Reed\'s Commons. Firefly Vigil: the 27th, along the Kettle after dark.',
      'A flume with one crack is a dry field.',
      '- O. Thane, Reeve',
    ),
  },
  {
    id: 'almanac_lanternfall',
    from: 'oriel',
    subject: 'Almanac: Lanternfall',
    when: { season: 'autumn' },
    body: p(
      'THE KETTLEWICK ALMANAC - LANTERNFALL',
      'Clear days, cold nights, the longest views of the year. On a still morning you can see Ostry\'s smoke from the Switchback.',
      'Rice turns gold. Persimmons, chestnuts, red maples on the Green Step. Mend walls, fill crocks, dry what will dry.',
      'Harvest Table: the 14th, in the square. Bring a dish. It will be judged kindly. Lanternfall: the 28th, on Lantern Bridge.',
      'Every field drinks from the one above and waters the one below.',
      '- O. Thane, Reeve',
    ),
  },
  {
    id: 'almanac_stillsnow',
    from: 'oriel',
    subject: 'Almanac: Stillsnow',
    when: { season: 'winter' },
    body: p(
      'THE KETTLEWICK ALMANAC - STILLSNOW',
      'Snow on every step. Short blue days. Lune starts her round at four. Ice on the tarn thick enough to fish through by the second week.',
      'Winter greens under straw. The Stair is warm below the cellars; delvers say winter is their season.',
      'Steam & Snow Fair: the 12th, at Steamrest. Long Night Kindling: the 28th, from the shrine down.',
      'Ice in the Hushwell, snow in the Kettle.',
      '- O. Thane, Reeve',
    ),
  },

  // ---------------------------------------------------------------- festival invitations (two days ahead)
  {
    id: 'invite_first_flush',
    from: 'ysolde',
    subject: 'First Flush',
    when: { season: 'spring', day: [11, 12] },
    body: 'The First Flush is held on the 13th, in the square, from nine.\n\nOne hour of picking. Flags only. A pair is not a flag. Then the blind tasting: nine cups.\n\nAt dawn the first bud goes to the Ring for Pekoe. You need not be present for that. It is better if you are.\n\n- Y. Crane, judge',
  },
  {
    id: 'invite_mistblossom_viewing',
    from: 'yew',
    subject: 'She is breathing pink',
    when: { season: 'spring', day: [24, 25] },
    body: 'The Mistblossom Viewing is on the 26th, on the Hundred Steps and the avenue, from ten.\n\nBring a blanket. Draw a name from my bowl, and bring that person something small. At noon we are quiet for a moment and watch the petals.\n\nNine petals caught before they land is a wish. Pim has never managed it. Do not tell him I said so.\n\n- Yew',
  },
  {
    id: 'invite_paddy_splash',
    from: 'anselm',
    subject: 'THE PADDY SPLASH',
    when: { season: 'summer', day: [9, 10] },
    body: 'RIVAL.\n\nThe Paddy Splash is on the 11th at Reed\'s Commons, from nine. Planting race (rows judged straight), then duck herding. Then mud.\n\nThe Reeds have won every year since your grandmother stopped entering. I mention this only as a fact.\n\nFeet in, back bent, rows straight. The ducks decide.\n\n- A. Reed (host, competitor, duck authority)',
  },
  {
    id: 'invite_firefly_vigil',
    from: 'linnet',
    subject: 'Walk soft',
    when: { season: 'summer', day: [25, 26] },
    body: 'The Firefly Vigil is on the night of the 27th, from eight.\n\nAll the lanterns are hooded. We walk along the Kettle in twos and threes, slowly, counting under our breath, and at midnight on Oldbridge everyone says their number. I count from the school roof; closest to mine is lucky for a year.\n\nIf you don\'t want to say your number, you say "enough". That\'s allowed.\n\n- Linnet Farrow',
  },
  {
    id: 'invite_harvest_table',
    from: 'berto',
    subject: 'You are summoned to the Table',
    when: { season: 'autumn', day: [12, 13] },
    body: 'THE HARVEST TABLE - the square - the 14th - from eleven.\n\nBring a dish! Any dish! The reeve and I judge, with great kindness, and the last judge is Oben\'s empty bowl, which has never yet complained.\n\nOne dish goes into the Village Book. It could be yours. It will probably be Posy\'s pickles. It is always Posy\'s pickles.\n\nWith anticipation bordering on the indecent,\nB. Finch',
  },
  {
    id: 'invite_lanternfall',
    from: 'lune',
    subject: 'Carry it down',
    when: { season: 'autumn', day: [26, 27] },
    body: 'Lanternfall is on the 28th. Lantern-making on the bridge from four - I\'ll show you how to fold the paper. At dusk the reeve reads the year, and then we all let go at once, on the bell.\n\nWrite on yours what you want to let go of, and what you hope. Nobody reads them. The river carries them down to tell the lowlands we\'re still here.\n\nOne stroke unfinished.\n\n- Lune',
  },
  {
    id: 'invite_steam_snow_fair',
    from: 'berto',
    subject: 'Steam and snow!',
    when: { season: 'winter', day: [10, 11] },
    body: 'THE STEAM & SNOW FAIR - Steamrest Springs - the 12th - from ten.\n\nSnow sculpture (this year\'s theme will be announced on the day, and it will be Wardens). Ice fishing on the tarn with Thessaly at the scales. Eggs cooked in the pools. A snowball war that the schoolchildren always win.\n\nWrap up. In you go.\n\n- B. Finch',
  },
  {
    id: 'invite_long_night_kindling',
    from: 'oriel',
    subject: 'The Long Night',
    when: { season: 'winter', day: [26, 27] },
    body: 'Dear {player},\n\nThe Long Night Kindling is on the 28th. At dusk Sister Yew lights the brazier at the shrine. We carry the flame down the Hundred Steps and light every lamp in Kettlewick, door by door, in silence, until the last one.\n\nThen I speak the names of this year\'s dead. This year the first will be your grandmother\'s. I wanted you to hear that from me first.\n\nNine for the nine.\n\nO. Thane, Reeve of Kettlewick',
  },

  // ---------------------------------------------------------------- shops and services
  {
    id: 'fen_cart_first',
    from: 'fen',
    subject: 'Rarities! From far away!',
    when: { all: [done('meet_posy'), { dayOfWeek: 1 }] },
    body: 'FENNICK LORRE - goods of distance and distinction - Tuesdays and Saturdays at the third bend, weather permitting, yak permitting.\n\nTuesday: delicacies. Saturday: oddments. Every day: haggling (welcome).\n\nYour grandmother never once paid my first price. I respected her enormously. I expect the same.\n\n- F. L. (and Butter)',
  },
  {
    id: 'inn_dish_of_the_day',
    from: 'berto',
    subject: 'The dish of the day',
    when: done('village_intro'),
    body: 'Welcome to the mountain! The Steamrest Inn feeds the hungry at all hours, eight till eleven.\n\nThe dish of the day changes with the day: noodles Monday, crayfish Tuesday, and so on through the week to pastries on Sunday, which are the best day.\n\nThere is a spare bowl at every table. If you arrive late you get it. It is lucky. I have checked.\n\n- B. Finch',
  },
  {
    id: 'lodge_tally',
    from: 'garrick',
    subject: 'Tally board',
    when: { custom: { id: 'quests.deepest', args: 1 } },
    body: 'Saw your name go past the arch.\n\nThe Lodge sells blades, hats, lamps, oil and food that keeps in a pocket. The better gear comes out as you go deeper. Fifth floor, tenth, and so on. That\'s not a rule, that\'s sense.\n\nTally board says DEEPEST: G. STONEHAND, 50. Write your name if you beat it. You won\'t.\n\n(You might.)\n\n- G.',
  },
  {
    id: 'forge_iron',
    from: 'hale',
    subject: 'Iron',
    when: { flag: 'depths.boss.brine_crock' },
    body: 'Heard you broke the crock on ten.\n\nForge has iron now. Ore and bars.\n\nIron tools next. Copper first. Don\'t skip.\n\n- H. Hask',
  },

  // ---------------------------------------------------------------- courtship
  {
    id: 'posy_bouquet',
    from: 'posy',
    subject: 'Flowers',
    when: {
      any: ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune'].map((npc) => ({ hearts: { npc, min: 8 } })),
    },
    body: p(
      'Sprout,',
      'I\'m old, not blind.',
      'On this mountain you don\'t ask. You bind flowers the way your family binds tea flags, and you hand them over with both hands. If they\'re taken with both hands, that\'s yes. If it\'s one hand, it\'s "not yet", and you are kind about it.',
      'I bound these myself from the garden. My knots are better than yours. Tilly\'s were better than mine. Don\'t tell anyone.',
      '- Posy',
    ),
    attachments: [{ type: 'item', id: 'bouquet', qty: 1 }],
  },

  // ---------------------------------------------------------------- Pim
  {
    id: 'pim_pond',
    from: 'pim',
    subject: 'IMPORTANT',
    when: { all: [done('village_intro'), { season: 'spring' }, { day: [15, 28] }] },
    body: 'DEAR FARMER.\n\nI AM NOT IN YOUR POND.\n\nIF THERE IS A FROG IN YOUR MAILBOX IT IS NOT FROM ME IT IS A WILD FROG THAT LIKES LETTERS.\n\nFROM\nNOT PIM',
  },
  {
    id: 'pim_ransom',
    from: 'pim',
    subject: 'WE HAVE YOUR SCARECROW',
    when: { all: [done('village_intro'), { season: 'summer' }, { day: [8, 28] }] },
    body: 'WE HAVE YOUR SCARECROW.\n\nWE DON\'T. BUT WE COULD.\n\nLEAVE ONE (1) SWEET BUN ON THE TIRED SHRINE OR WE WILL THINK ABOUT IT.\n\n(JUNO SAYS I HAVE TO SAY THIS IS A JOKE. IT IS A JOKE. THE BUN IS NOT A JOKE.)\n\nTHE GANG',
  },
  {
    // quest carrot_itis
    id: 'pim_vegetable',
    from: 'pim',
    subject: 'BETRAYAL',
    body: 'MARIBEL TOLD ME WHAT WAS IN THE PORRIDGE.\n\nRADISH. A WHOLE RADISH. I ATE A WHOLE RADISH AND I DID NOT EVEN KNOW.\n\nI AM NEVER TRUSTING PORRIDGE AGAIN.\n\nCAN YOU MAKE IT AGAIN THOUGH.\n\nPIM',
  },
] satisfies MailDef[];
