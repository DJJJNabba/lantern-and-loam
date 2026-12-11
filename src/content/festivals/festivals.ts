/**
 * The eight festivals (GDD §11 table; flavour in docs/design/lore.md §8.2). Owner: storydata.
 * Design notes for the festival system (day schedule, activity rules and scoring, who stands where, special
 * dialogue topics, rewards): docs/design/story.md §6. Activity ids below are the contract with that system.
 * Venues: kettlewick carries `festival.*` zones (src/content/maps/README_kettlewick.md); `paddies` and `steamrest`
 * are wild maps still being built — the festival system should place its props there by spot name.
 */
import type { FestivalDef } from '@/core/schema';

const h = (hh: number, mm = 0) => hh * 60 + mm;

export default [
  {
    id: 'first_flush',
    name: 'First Flush',
    season: 'spring', day: 13,
    hours: [h(9), h(15)],
    map: 'kettlewick',
    description: 'The day the builders picked the first tea of spring and left the first bud for Pekoe. At dawn Madam Ysolde sets a single bud on a saucer at the Ninefold Ring. Then an hour of picking among potted bushes in the square - flags only, a bud and one leaf - and the blind tasting: nine unmarked cups, name the cultivar and the grade. Green ribbons on every lantern post, tea in everything, Posy heckling from a chair. "A flag on every stem!"',
    activities: ['flag_picking', 'blind_tasting', 'fastest_flag', 'nose_guess'],
    shop: 'festival_first_flush',
  },
  {
    id: 'mistblossom_viewing',
    name: 'Mistblossom Viewing',
    season: 'spring', day: 26,
    hours: [h(10), h(16)],
    map: 'kettlewick',
    description: 'Blankets on the Hundred Steps under the first blossom of the high trees, to "see the mountain breathe pink". Everyone draws a name from Sister Yew\'s bowl and gives that person a small gift they meant to give all winter. At noon the whole village falls quiet and watches the petals come down. Catch nine before they land and make a wish. "She\'s breathing pink."',
    activities: ['gift_exchange', 'petal_catch', 'blossom_silence', 'picnic'],
    shop: 'festival_mistblossom_viewing',
  },
  {
    id: 'paddy_splash',
    name: 'Paddy Splash',
    season: 'summer', day: 11,
    hours: [h(9), h(15)],
    map: 'paddies',
    description: 'Once every family came down to Reed\'s Commons to plant the shared paddies together; then the Reeds and the Larks began racing, around the year 900, and never stopped. A planting race judged for speed and straight rows, then duck herding through the gates with a bamboo pole, then mud. Anselm makes a speech about ducks. Oriel judges and is splashed, on purpose, every year. "Feet in, back bent, rows straight!"',
    activities: ['planting_race', 'duck_herding', 'mud_tug', 'frog_catch'],
    shop: 'festival_paddy_splash',
  },
  {
    id: 'firefly_vigil',
    name: 'Firefly Vigil',
    season: 'summer', day: 27,
    hours: [h(20), h(24)],
    map: 'kettlewick',
    description: 'Every lantern in the village is hooded in indigo, and people walk slowly along the Kettle in twos and threes, counting fireflies under their breath. The builders believed fireflies were the mountain showing that the summer\'s dead were near and well. At midnight on Oldbridge everyone says their number; whoever is closest to Linnet\'s count from the school roof is lucky for a year. "How many?" "Enough."',
    activities: ['vigil_walk', 'firefly_count', 'name_saying'],
    shop: 'festival_firefly_vigil',
  },
  {
    id: 'harvest_table',
    name: 'Harvest Table',
    season: 'autumn', day: 14,
    hours: [h(11), h(17)],
    map: 'kettlewick',
    description: 'Long tables down the square and a dish from every household. The reeve and Berto judge, kindly - every dish gets a comment, never a score - and the last judge is Oben\'s empty bowl. One dish goes into the Village Book. Rice sheaves on the lantern posts, persimmons drying on strings, the Ninefold Ring wreathed in maple. Chestnuts roasted on a hot iron until they pop. "For Oben, first." "Sit, there\'s room."',
    activities: ['potluck', 'table_setting', 'chestnut_roast'],
    shop: 'festival_harvest_table',
  },
  {
    id: 'lanternfall',
    name: 'Lanternfall',
    season: 'autumn', day: 28,
    hours: [h(16), h(23)],
    map: 'kettlewick',
    description: 'The festival that names the season. In the afternoon Lune teaches lantern-making on the bridge; every household writes on its paper what it wants to let go of and what it hopes. At dusk the reeve reads the year\'s Ledger aloud, and on the bell everyone launches their lanterns from Lantern Bridge at once, to carry down the mountain and tell the lowlands we\'re still here. "Carry it down."',
    activities: ['lantern_making', 'ledger_reading', 'lantern_float', 'whose_lantern'],
    shop: 'festival_lanternfall',
  },
  {
    id: 'steam_snow_fair',
    name: 'Steam & Snow Fair',
    season: 'winter', day: 12,
    hours: [h(10), h(16)],
    map: 'steamrest',
    description: 'Builder families came up to the hot springs in midwinter to wash, dye cloth and trade; under the Finches it became a fair. Snow sculpture (the theme is always, somehow, Wardens), ice fishing through the tarn with Thessaly at the scales, eggs raced in the pools, a snowball war the schoolchildren always win. Cold and brave while the springs are cold; joyful once they steam. "Steam and snow!" "In you go."',
    activities: ['snow_sculpture', 'ice_fishing', 'egg_race', 'snowball_war', 'spring_soak', 'sweet_potato'],
    shop: 'festival_steam_snow_fair',
  },
  {
    id: 'long_night_kindling',
    name: 'Long Night Kindling',
    season: 'winter', day: 28,
    hours: [h(17), h(24)],
    map: 'kettlewick',
    description: 'The longest night, kept since the First Kindling. At dusk Sister Yew lights the brazier at the shrine; the village carries flame down the Hundred Steps and lights every lamp it owns, door by door, in silence, until the last one, when everyone says "light kept" together. The reeve speaks the names of the year\'s dead. Then neighbours each say one thing they are glad of from the year. Children fall asleep in laps. "Nine for the nine."',
    activities: ['kindling_round', 'names', 'reflections'],
    shop: 'festival_long_night_kindling',
  },
] satisfies FestivalDef[];
