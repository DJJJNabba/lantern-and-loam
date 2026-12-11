import type { NpcDef } from '@/core/schema';
import { plan, s, P, THU, FRI, SAT, SUN, SCHOOL_DAYS, WET, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Linnet)
 * love:    a meteorite-like "star iron" mineral, a lore text about the sky, mistglass (for lenses), blueberry-like
 *          mountain berry tart, chalk (she always runs out)
 * like:    books and paper, flowers for the classroom, apples/pears, honey, gems "for the children to look at"
 * dislike: anything that must be kept cold, rice ("I married into rice"), bitter tea
 * hate:    things that frighten children (monster parts from the Depths), soot and smoke ("my lenses!")
 */
export default {
  id: 'linnet',
  name: 'Linnet',
  fullName: 'Linnet Farrow',
  role: 'Schoolteacher and amateur astronomer',
  age: 'adult',
  birthday: { season: 'summer', day: 6 },
  home: { map: 'int.reed_farmstead', spot: 'linnet.bed' },
  look: {
    body: 'slim',
    skin: 'skin1',
    hair: { style: 'short straw-blonde crop that sticks up at the crown, a stub of chalk behind one ear', color: 'straw' },
    face: ['freckles across the nose', 'wide bright eyes', 'chalk smudge on the cheek'],
    outfit: { top: 'sky-blue knitted cardigan over a paper-cream blouse', bottom: 'long indigo skirt dusted with chalk, lace-up boots', colors: ['sky', 'indigo', 'paper'] },
    accessories: ['leather star-chart tube slung across her back', 'brass pocket spyglass on a cord'],
    notes: 'Slim, quick, leans forward when interested (which is always). Silhouette = the long chart tube diagonal across her back. Neutral portrait: eager question face. Happy: hands clasped. Sad: looking at the two empty desks (off-frame glance).',
  },
  bio: 'Linnet Farrow teaches every subject at Kettlewick school to every pupil it has, which is two. She believes in children, in stars and in the idea that a village is only as old as its youngest reader. She married Anselm Reed and his ducks eight years ago and still walks the long dyke path to school each morning with a star chart under her arm. The lowland school board will close any school with fewer than five pupils by next Lanternfall, and she has been answering their letters very slowly.',
  traits: ['idealistic', 'enthusiastic', 'practical about money', 'curious', 'stubborn', 'easily moved'],
  relations: { anselm: 'husband', pim: 'pupil', juno: 'pupil', dorian: 'fellow scholar', lune: 'night-sky friend', maren: 'book-club friend', bram: 'stargazing host' },
  gifts: {
    love: ['mistglass', 'moonsteel_ore', 'berry_jelly', 'drip_calcite', 'cellar_quartz', 'furn_globe', 'thimbleberry'],
    like: ['bark_paper', 'category:flower', 'hill_pear', 'tag:honey', 'category:gem', 'tag:berry', 'persimmon', 'roasted_buckwheat_tea', 'furn_bookshelf_small'],
    dislike: ['tag:cold', 'tag:rice', 'dark_brick_tea'],
    hate: ['tag:monster_part', 'coal', 'slag_bead'],
  },
  schedules: [
    plan('school', { dayOfWeek: SCHOOL_DAYS }, P.day, [
      s('6:00', 'int.reed_farmstead', 'telescope.window', 'up', 'write'),
      s('7:00', 'int.reed_farmstead', 'linnet.seat', 'up', 'eat'),
      s('7:45', 'paddies', 'dyke.path.2', 'up', 'walk'),
      s('8:30', 'int.school', 'teacher.desk', 'down', 'teach'),
      s('14:00', 'kettlewick', 'school.yard', 'down', 'play'),
      s('15:00', 'int.school', 'teacher.desk', 'down', 'mark'),
      s('18:00', 'int.reed_farmstead', 'linnet.seat', 'up', 'eat'),
      s('21:00', 'paddies', 'farmstead.roof', 'up', 'stargaze'),
      s('23:30', 'int.reed_farmstead', 'linnet.bed', 'down', 'sleep'),
    ]),
    // Thursday evening is book club at her own table with Doc Maren.
    plan('thursday', { dayOfWeek: THU }, P.day + 1, [
      s('6:00', 'int.reed_farmstead', 'telescope.window', 'up', 'write'),
      s('7:00', 'int.reed_farmstead', 'linnet.seat', 'up', 'eat'),
      s('8:30', 'int.school', 'teacher.desk', 'down', 'teach'),
      s('14:00', 'kettlewick', 'school.yard', 'down', 'play'),
      s('15:00', 'int.school', 'teacher.desk', 'down', 'mark'),
      s('17:30', 'int.reed_farmstead', 'kitchen.counter', 'up', 'cook'),
      s('18:30', 'int.reed_farmstead', 'linnet.seat', 'down', 'read'),
      s('22:00', 'int.reed_farmstead', 'linnet.bed', 'down', 'sleep'),
    ]),
    // Friday nights at Bram's stargazing rock; Dorian comes, and so, eventually, does everyone.
    plan('friday', { dayOfWeek: FRI }, P.day + 1, [
      s('6:00', 'int.reed_farmstead', 'telescope.window', 'up', 'write'),
      s('7:00', 'int.reed_farmstead', 'linnet.seat', 'up', 'eat'),
      s('8:30', 'int.school', 'teacher.desk', 'down', 'teach'),
      s('14:00', 'kettlewick', 'school.yard', 'down', 'play'),
      s('15:00', 'int.school', 'teacher.desk', 'down', 'mark'),
      s('17:30', 'high_pasture', 'pasture_hut.bench', 'left', 'eat'),
      s('20:00', 'high_pasture', 'stargazing.rock', 'up', 'stargaze'),
      s('24:30', 'int.reed_farmstead', 'linnet.bed', 'down', 'sleep'),
    ]),
    plan('saturday', { dayOfWeek: SAT }, P.day, [
      s('7:00', 'int.reed_farmstead', 'linnet.seat', 'up', 'eat'),
      s('8:30', 'paddies', 'duck_pond.2', 'down', 'feed_ducks'),
      s('10:00', 'paddies', 'paddy.north', 'up', 'tend'),
      s('13:00', 'int.reed_farmstead', 'lesson.desk', 'up', 'write'),
      s('16:00', 'kettlewick', 'archive.steps', 'down', 'read'),
      s('18:30', 'int.reed_farmstead', 'kitchen.counter', 'up', 'cook'),
      s('21:00', 'paddies', 'farmstead.roof', 'up', 'stargaze'),
      s('23:30', 'int.reed_farmstead', 'linnet.bed', 'down', 'sleep'),
    ]),
    // Sunday afternoons she opens the schoolroom to anyone; mostly nobody comes, yet.
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('7:30', 'int.reed_farmstead', 'linnet.seat', 'up', 'eat'),
      s('9:00', 'paddies', 'duck_pond.2', 'down', 'feed_ducks'),
      s('11:00', 'int.school', 'blackboard', 'up', 'write'),
      s('14:00', 'int.school', 'teacher.desk', 'down', 'teach'),
      s('17:00', 'kettlewick', 'river.bank.east', 'down', 'walk'),
      s('18:30', 'int.reed_farmstead', 'linnet.seat', 'up', 'eat'),
      s('21:00', 'paddies', 'farmstead.roof', 'up', 'stargaze'),
      s('23:30', 'int.reed_farmstead', 'linnet.bed', 'down', 'sleep'),
    ]),
    // No stars: lesson plans and letters to the school board she does not send.
    plan('rain', { ...WET, dayOfWeek: SCHOOL_DAYS }, P.weatherDay, [
      s('6:30', 'int.reed_farmstead', 'linnet.seat', 'up', 'eat'),
      s('7:45', 'paddies', 'dyke.path.2', 'up', 'walk'),
      s('8:30', 'int.school', 'teacher.desk', 'down', 'teach'),
      s('14:00', 'int.school', 'stove', 'left', 'tend'),
      s('15:00', 'int.school', 'teacher.desk', 'down', 'mark'),
      s('18:00', 'int.reed_farmstead', 'linnet.seat', 'up', 'eat'),
      s('20:00', 'int.reed_farmstead', 'lesson.desk', 'up', 'write'),
      s('22:30', 'int.reed_farmstead', 'linnet.bed', 'down', 'sleep'),
    ]),
    plan('snow', { ...SNOW, dayOfWeek: SCHOOL_DAYS }, P.weatherDay, [
      s('6:30', 'int.reed_farmstead', 'linnet.seat', 'up', 'eat'),
      s('8:00', 'int.school', 'stove', 'left', 'tend'),
      s('8:45', 'int.school', 'teacher.desk', 'down', 'teach'),
      s('14:00', 'kettlewick', 'square.center.3', 'down', 'play'),
      s('15:30', 'int.school', 'teacher.desk', 'down', 'mark'),
      s('18:00', 'int.reed_farmstead', 'linnet.seat', 'up', 'eat'),
      s('21:00', 'int.reed_farmstead', 'telescope.window', 'up', 'stargaze'),
      s('23:00', 'int.reed_farmstead', 'linnet.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
