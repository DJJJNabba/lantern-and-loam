import type { NpcDef } from '@/core/schema';
import { plan, s, P, SAT, SUN, SCHOOL_DAYS, WEEKEND, WET, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Pim)
 * love:    a live frog/beetle (bug-net catch), candied anything, a toy sword / carved stick, a cave relic "for his collection"
 * like:    sweets, buns, shiny stones, feathers, slingshot-grade pebbles, fireflies in a jar
 * dislike: vegetables (all), tea ("leaf water"), books, clothes
 * hate:    bitter melon-like gourds, soap, anything his mum would approve of
 */
export default {
  id: 'pim',
  name: 'Pim',
  fullName: 'Pim Quince',
  role: "Maribel's little brother; a menace",
  age: 'child',
  birthday: { season: 'spring', day: 10 },
  home: { map: 'int.quince_house', spot: 'pim.bed' },
  look: {
    body: 'child',
    skin: 'skin3',
    hair: { style: 'spiky uncombable mop sticking out in every direction', color: 'chestnut' },
    face: ['missing front tooth', 'scabbed nose', 'enormous grin'],
    outfit: { top: 'vermilion short jacket with one torn sleeve', bottom: 'patched earth-brown shorts, scuffed knees, odd socks', colors: ['vermilion', 'earth', 'straw'] },
    accessories: ['long crooked stick carried as a sword', 'a frog-shaped bulge in one pocket'],
    notes: 'Small and never still: idle animation bounces on his toes. Silhouette = spiky hair + the stick held up like a sword. Neutral portrait: scheming grin. Sad: lip out, glaring at his shoes. Surprised: hair even spikier.',
  },
  bio: 'Pim Quince is nine, fearless in daylight, and personally responsible for most of the village\'s missing ladles, loose goats and frogs in the teahouse. He wants to be a delver like Old Garrick, a smith like Tobin and a menace like nobody else. He is astonishingly gentle with animals. He gets loudest and worst-behaved around dusk, and nobody has noticed that he does not like going home in the dark while his mother is still at the counter.',
  traits: ['mischievous', 'brave by day', 'loud', 'gentle with animals', 'secretly scared of the dark', 'loyal'],
  relations: { maribel: 'big sister', odessa: 'mother', juno: 'best friend and nemesis', tobin: 'hero', garrick: 'hero', linnet: 'teacher', bram: 'lets him ride goats' },
  gifts: {
    love: ['tag:bug', 'mossback_newt', 'candied_chestnuts', 'sesame_brittle', 'berry_jelly', 'tag:relic', 'crock_seal'],
    like: ['tag:sweet', 'tag:bun', 'tag:feather', 'category:mineral', 'rice_cakes', 'tag:snack', 'firefly_parcels', 'mistblossom_dumplings', 'stone_egg'],
    dislike: ['tag:vegetable', 'category:tea', 'tag:tea_drink', 'tag:greens', 'bark_paper'],
    hate: ['bottle_gourd', 'bath_salts', 'tag:medicinal', 'wardwort'],
  },
  schedules: [
    plan('school', { dayOfWeek: SCHOOL_DAYS }, P.day, [
      s('7:00', 'int.quince_house', 'pim.seat', 'up', 'eat'),
      s('8:00', 'kettlewick', 'square.center', 'down', 'play'),
      s('9:00', 'int.school', 'desk.1', 'up', 'study'),
      s('14:00', 'kettlewick', 'school.tree', 'down', 'play'),
      s('15:30', 'kettlewick', 'forge.yard.fence', 'up', 'watch'),
      s('17:00', 'kettlewick', 'river.bank', 'down', 'catch_frogs'),
      s('18:30', 'int.pantry', 'storeroom.crates', 'up', 'hide'),
      s('19:30', 'int.quince_house', 'pim.seat', 'up', 'eat'),
      s('20:30', 'int.quince_house', 'pim.bed', 'down', 'sleep'),
    ]),
    plan('weekend', { dayOfWeek: WEEKEND }, P.base, [
      s('7:00', 'int.quince_house', 'pim.seat', 'up', 'eat'),
      s('8:30', 'kettlewick', 'square.center', 'down', 'play'),
      s('10:30', 'high_pasture', 'goat.fold', 'up', 'play'),
      s('13:00', 'hollow_stair', 'lodge.porch', 'left', 'listen'),
      s('15:30', 'kettlewick', 'school.tree', 'down', 'climb'),
      s('17:30', 'kettlewick', 'river.bank', 'down', 'catch_frogs'),
      s('19:00', 'int.quince_house', 'pim.seat', 'up', 'eat'),
      s('20:30', 'int.quince_house', 'pim.bed', 'down', 'sleep'),
    ]),
    // Saturday he is first at Fen's cart with exactly enough chimes for one sweet, and never quite enough.
    plan('saturday', { dayOfWeek: SAT }, P.day, [
      s('7:00', 'int.quince_house', 'pim.seat', 'up', 'eat'),
      s('8:30', 'terrace_road', 'fen.cart.browse.3', 'up', 'shop'),
      s('10:30', 'high_pasture', 'goat.fold', 'up', 'play'),
      s('13:00', 'hollow_stair', 'lodge.porch', 'left', 'listen'),
      s('15:30', 'kettlewick', 'school.tree', 'down', 'climb'),
      s('17:30', 'kettlewick', 'square.noodle_stool.2', 'up', 'eat'),
      s('19:00', 'int.quince_house', 'pim.seat', 'up', 'eat'),
      s('20:30', 'int.quince_house', 'pim.bed', 'down', 'sleep'),
    ]),
    plan('rain_school', { ...WET, dayOfWeek: SCHOOL_DAYS }, P.weatherDay, [
      s('7:00', 'int.quince_house', 'pim.seat', 'up', 'eat'),
      s('8:30', 'kettlewick', 'river.steps', 'down', 'splash'),
      s('9:00', 'int.school', 'desk.1', 'up', 'study'),
      s('14:00', 'kettlewick', 'river.steps', 'down', 'splash'),
      s('15:30', 'int.smithy', 'counter.front', 'left', 'watch'),
      s('17:30', 'int.pantry', 'storeroom.crates', 'up', 'hide'),
      s('19:00', 'int.quince_house', 'pim.seat', 'up', 'eat'),
      s('20:30', 'int.quince_house', 'pim.bed', 'down', 'sleep'),
    ]),
    plan('rain_weekend', { ...WET, dayOfWeek: WEEKEND }, P.weatherDay, [
      s('7:30', 'int.quince_house', 'pim.seat', 'up', 'eat'),
      s('9:00', 'kettlewick', 'river.steps', 'down', 'splash'),
      s('11:00', 'int.lodge', 'hearth.chair', 'left', 'listen'),
      s('14:00', 'int.thane_house', 'bug.shelf', 'up', 'play'),
      s('17:00', 'int.pantry', 'storeroom.crates', 'up', 'hide'),
      s('19:00', 'int.quince_house', 'pim.seat', 'up', 'eat'),
      s('20:30', 'int.quince_house', 'pim.bed', 'down', 'sleep'),
    ]),
    // Snow days: snowball war with Juno in the square, school or no school.
    plan('snow_school', { ...SNOW, dayOfWeek: SCHOOL_DAYS }, P.weatherDay, [
      s('7:00', 'int.quince_house', 'pim.seat', 'up', 'eat'),
      s('8:00', 'kettlewick', 'square.center', 'down', 'throw_snow'),
      s('9:00', 'int.school', 'desk.1', 'up', 'study'),
      s('14:00', 'kettlewick', 'square.center', 'down', 'throw_snow'),
      s('16:30', 'int.smithy', 'hearth.bench.1', 'up', 'warm'),
      s('18:00', 'int.quince_house', 'pim.seat', 'up', 'eat'),
      s('20:00', 'int.quince_house', 'pim.bed', 'down', 'sleep'),
    ]),
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('7:30', 'int.quince_house', 'pim.seat', 'up', 'eat'),
      s('9:00', 'kettlewick', 'carpenter.yard', 'down', 'play'),
      s('11:00', 'cedarhush', 'stream.bend', 'down', 'catch_frogs'),
      s('14:00', 'kettlewick', 'school.tree', 'down', 'climb'),
      s('16:00', 'kettlewick', 'square.center', 'down', 'play'),
      s('18:30', 'int.quince_house', 'pim.seat', 'up', 'eat'),
      s('20:30', 'int.quince_house', 'pim.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
