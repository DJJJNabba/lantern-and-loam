import type { NpcDef } from '@/core/schema';
import { plan, s, P, THU, SUN, SCHOOL_DAYS, WEEKEND, WET, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Juno)
 * love:    any rare insect (bug-net catches: lantern moth, jewel beetle, snow cricket), a magnifying lens, a jar with a cork
 * like:    common insects, feathers, interesting leaves, mushrooms ("for observation, not eating"), honey, mulberries
 * dislike: dolls and "pretty" trinkets, gems ("rocks don't DO anything"), spicy food
 * hate:    dead pinned bugs ("that's not collecting, that's a graveyard"), insect repellent incense, being called "cute"
 */
export default {
  id: 'juno',
  name: 'Juno',
  fullName: 'Juniper "Juno" Thane',
  role: "Oriel's granddaughter; bug collector",
  age: 'child',
  birthday: { season: 'summer', day: 9 },
  home: { map: 'int.thane_house', spot: 'juno.bed' },
  look: {
    body: 'child',
    skin: 'skin5',
    hair: { style: 'one big round puff on top tied with a green cord', color: 'black-blue' },
    face: ['serious eyebrows', 'tongue poking out when concentrating', 'a plaster on one knee and one elbow'],
    outfit: { top: 'moss-green pinafore dress with six pockets over a paper-cream shirt', bottom: 'straw-yellow rain boots, worn in every weather', colors: ['moss', 'straw', 'paper'] },
    accessories: ['bug net taller than she is', 'magnifying lens on a cord', 'corked jar on her belt'],
    notes: 'Smallest character. Silhouette = the bug net held upright (taller than her) + the hair puff. Neutral portrait: lens held up to one eye, magnifying it hugely. Happy: lens lowered, big gap-toothed grin. Sad: hugging the jar.',
  },
  bio: 'Juniper Thane is ten and has catalogued two hundred and six insects, all of them alive and most of them returned. She lives with her grandfather the reeve while her mother surveys roads in the lowlands, "for one year", which has now been three. She speaks to adults like a visiting professor, calls them by their full names, and intends to discover a beetle nobody has ever named. Lately she keeps a moth in a jar by her bed that glows faintly at night, and she has told nobody, especially not Pim.',
  traits: ['serious', 'scientific', 'brave', 'literal', 'lonely', 'stubborn'],
  relations: { oriel: 'grandfather', pim: 'best friend and nemesis', sorrel: 'hero', dorian: 'her archivist', linnet: 'teacher', hollis: 'owl mentor' },
  gifts: {
    // rare critters (bug net: Pantry, 400). At least two catchable loves every season (fix-town QT-G1): spring
    // swallowtail/jewel beetle/mist moth, summer beetles, autumn mantis/cricket, winter springtail + hearth ladybird.
    love: ['mist_moth', 'cedar_horn_beetle', 'teaback_jewel_beetle', 'lacquer_stag', 'frost_springtail', 'prayerleaf_mantis', 'chime_cricket',
      'lantern_swallowtail', 'hearth_ladybird'],
    like: ['tag:bug', 'tag:feather', 'ember_leaf', 'goldfan_leaf', 'tag:mushroom', 'tag:honey', 'mulberry', 'tag:newt', 'hillbramble_berry', 'thimbleberry'],
    dislike: ['category:gem', 'category:mineral', 'tag:spicy', 'petal_garland'],
    hate: ['wick_dust', 'incense', 'lull_dust'],
  },
  schedules: [
    plan('school', { dayOfWeek: SCHOOL_DAYS }, P.day, [
      s('6:30', 'int.thane_house', 'bug.shelf', 'up', 'tend'),
      s('7:30', 'int.thane_house', 'juno.seat', 'up', 'eat'),
      s('8:15', 'kettlewick', 'apothecary.herb_garden', 'down', 'catch_bugs'),
      s('9:00', 'int.school', 'desk.2', 'up', 'study'),
      s('14:00', 'kettlewick', 'school.tree.2', 'up', 'catch_bugs'),
      s('15:30', 'kettlewick', 'apothecary.herb_garden', 'down', 'catch_bugs'),
      s('17:30', 'int.elder_hall', 'records.shelf', 'up', 'read'),
      s('19:00', 'int.thane_house', 'juno.seat', 'up', 'eat'),
      s('20:30', 'int.thane_house', 'juno.bed', 'down', 'sleep'),
    ]),
    // Thursday after school she takes her week's catch to the Archive "for the record".
    plan('thursday', { dayOfWeek: THU }, P.day + 1, [
      s('6:30', 'int.thane_house', 'bug.shelf', 'up', 'tend'),
      s('7:30', 'int.thane_house', 'juno.seat', 'up', 'eat'),
      s('9:00', 'int.school', 'desk.2', 'up', 'study'),
      s('14:00', 'int.archive', 'reading.table', 'left', 'catalogue'),
      s('16:30', 'kettlewick', 'archive.steps', 'down', 'catch_bugs'),
      s('18:00', 'kettlewick', 'river.bank.2', 'down', 'watch'),
      s('19:00', 'int.thane_house', 'juno.seat', 'up', 'eat'),
      s('20:30', 'int.thane_house', 'juno.bed', 'down', 'sleep'),
    ]),
    plan('weekend', { dayOfWeek: WEEKEND }, P.base, [
      s('6:30', 'int.thane_house', 'bug.shelf', 'up', 'tend'),
      s('8:00', 'cedarhush', 'owl_tree.2', 'up', 'watch'),
      s('10:30', 'cedarhush', 'mushroom_logs', 'down', 'catch_bugs'),
      s('13:00', 'whisperstalk', 'grove.path', 'up', 'catch_bugs'),
      s('16:00', 'kettlewick', 'school.tree.2', 'up', 'catch_bugs'),
      s('18:30', 'int.thane_house', 'juno.seat', 'up', 'eat'),
      s('20:30', 'int.thane_house', 'juno.bed', 'down', 'sleep'),
    ]),
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('7:00', 'int.thane_house', 'bug.shelf', 'up', 'tend'),
      s('9:00', 'int.elder_hall', 'hall.bench', 'up', 'read'),
      s('12:00', 'kettlewick', 'square.noodle_stool.3', 'up', 'eat'),
      s('13:00', 'cedarhush', 'owl_tree.2', 'up', 'watch'),
      s('16:30', 'kettlewick', 'apothecary.herb_garden', 'down', 'catch_bugs'),
      s('18:30', 'int.thane_house', 'juno.seat', 'up', 'eat'),
      s('20:30', 'int.thane_house', 'juno.bed', 'down', 'sleep'),
    ]),
    // Summer dusk: firefly counting on the river bank, notebook out.
    plan('summer_school', { season: 'summer', dayOfWeek: SCHOOL_DAYS }, P.seasonDay, [
      s('6:30', 'int.thane_house', 'bug.shelf', 'up', 'tend'),
      s('7:30', 'int.thane_house', 'juno.seat', 'up', 'eat'),
      s('9:00', 'int.school', 'desk.2', 'up', 'study'),
      s('14:00', 'kettlewick', 'school.tree.2', 'up', 'catch_bugs'),
      s('16:00', 'kettlewick', 'apothecary.herb_garden', 'down', 'catch_bugs'),
      s('18:00', 'int.thane_house', 'juno.seat', 'up', 'eat'),
      s('19:30', 'kettlewick', 'river.bank.east', 'down', 'count_fireflies'),
      s('21:00', 'int.thane_house', 'juno.bed', 'down', 'sleep'),
    ]),
    // Rain: snails! She is out in it in her boots, before and after school.
    plan('rain', WET, P.weather, [
      s('6:30', 'kettlewick', 'apothecary.herb_garden', 'down', 'catch_bugs'),
      s('8:00', 'int.thane_house', 'juno.seat', 'up', 'eat'),
      s('9:00', 'int.school', 'desk.2', 'up', 'study'),
      s('14:00', 'kettlewick', 'river.steps.2', 'down', 'catch_bugs'),
      s('16:30', 'int.archive', 'reading.table', 'left', 'catalogue'),
      s('18:30', 'int.thane_house', 'juno.seat', 'up', 'eat'),
      s('20:30', 'int.thane_house', 'juno.bed', 'down', 'sleep'),
    ]),
    plan('rain_weekend', { ...WET, dayOfWeek: WEEKEND }, P.weatherDay, [
      s('7:00', 'kettlewick', 'apothecary.herb_garden', 'down', 'catch_bugs'),
      s('9:00', 'int.thane_house', 'bug.shelf', 'up', 'tend'),
      s('11:00', 'int.archive', 'reading.table', 'left', 'catalogue'),
      s('14:00', 'int.thane_house', 'juno.seat', 'up', 'play'),
      s('17:00', 'int.thane_house', 'bug.shelf', 'up', 'tend'),
      s('18:30', 'int.thane_house', 'juno.seat', 'up', 'eat'),
      s('20:30', 'int.thane_house', 'juno.bed', 'down', 'sleep'),
    ]),
    plan('snow_school', { ...SNOW, dayOfWeek: SCHOOL_DAYS }, P.weatherDay, [
      s('7:00', 'int.thane_house', 'juno.seat', 'up', 'eat'),
      s('8:00', 'kettlewick', 'square.center.2', 'down', 'throw_snow'),
      s('9:00', 'int.school', 'desk.2', 'up', 'study'),
      s('14:00', 'kettlewick', 'square.center.2', 'down', 'throw_snow'),
      s('16:30', 'int.thane_house', 'bug.shelf', 'up', 'tend'),
      s('18:00', 'int.thane_house', 'juno.seat', 'up', 'eat'),
      s('20:00', 'int.thane_house', 'juno.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
