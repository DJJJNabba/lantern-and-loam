import type { NpcDef } from '@/core/schema';
import { plan, s, P, MON, WED, FRI, SUN, WET, MIST, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Dorian)
 * love:    any terrace-builder relic, an undonated lore text, strong black tea with honey, Maribel's sesame buns, ink stone
 * like:    minerals and gems ("for the cases"), paper, candles, coffee-like roasted barley tea, rice crackers
 * dislike: anything alive and wriggling (bugs, fish, frogs — Juno's gifts are the exception), mud, goat cheese
 * hate:    raw/damp forage that sheds on his papers, slime from the Depths, anything that "smells like a cow"
 */
export default {
  id: 'dorian',
  name: 'Dorian',
  fullName: 'Dorian Ashgrove',
  role: 'Archivist from Ostry',
  age: 'adult',
  birthday: { season: 'autumn', day: 20 },
  romanceable: true,
  home: { map: 'int.archive', spot: 'dorian.cot' },
  look: {
    body: 'slim',
    skin: 'skin1',
    hair: { style: 'floppy, falls in his eyes, pushed back constantly', color: 'brown' },
    face: ['round wire spectacles', 'ink on the fingertips', 'long anxious face that lights up completely when he smiles'],
    outfit: { top: 'good lowland slate-grey long coat over a plum waistcoat and paper-cream shirt', bottom: 'slate trousers with permanently muddy hems, city shoes', colors: ['slate', 'plum', 'paper'] },
    accessories: ['enormous black-indigo umbrella, carried rain or shine', 'satchel bursting with folios'],
    notes: 'The lankiest figure in the cast: tall, narrow, slightly hunched as if apologising for his height. Silhouette = long coat + furled umbrella. Walk cycle: picks his feet up carefully (afraid of mud). Neutral portrait: polite worry. Happy: delighted, glasses glinting. Blush: glasses fogging (two paper-white lens pixels).',
  },
  bio: 'Dorian Ashgrove arrived from Ostry with eleven crates of books, one pair of sensible shoes and no idea how steep a mountain is. He keeps the village Archive, sleeps on a cot behind its shelves, and is the first scholar in a century to make real progress on the terrace-builders\' nine-dot script. He is afraid of cows, slopes, wet grass and Madam Ysolde, and he writes the most beautiful letters about the mountain he can barely walk on. The Records Office that sent him is expecting a report on whether the Archive\'s relics should be packed up and brought down to the city.',
  traits: ['brilliant', 'anxious', 'polite', 'verbose', 'earnest', 'secretly brave'],
  relations: { oriel: 'patron', maribel: 'feeds and teases him', wren: 'fellow lowlander', garrick: 'unreliable source', linnet: 'fellow scholar', juno: 'research assistant', stellan: 'corrects his translations' },
  gifts: {
    love: ['tag:relic', 'black_tea', 'brewed_black_tea', 'ginger_black_tea', 'sweet_bean_buns', 'relic_bargain_tablet', 'furn_scroll_brush'],
    like: ['category:mineral', 'category:gem', 'bark_paper', 'tallow_candle', 'lantern_candle_cluster', 'roasted_buckwheat_tea', 'rice_crackers', 'toasted_rice_tea'],
    dislike: ['tag:bug', 'tag:newt', 'goat_cheese', 'goat_milk', 'clay'],
    hate: ['glow_slime', 'mimic_brine', 'hay', 'milk', 'clump_of_pondweed'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('7:30', 'int.archive', 'desk', 'down', 'read'),
      s('10:00', 'int.archive', 'display.hall', 'up', 'tidy'),
      s('13:00', 'kettlewick', 'square.noodle_stool.3', 'up', 'eat'),
      s('14:00', 'int.archive', 'desk', 'down', 'write'),
      s('17:00', 'shrine_ruins', 'inscription.wall.2', 'up', 'copy_inscription'),
      s('19:00', 'kettlewick', 'archive.steps', 'down', 'read'),
      s('21:00', 'int.archive', 'desk', 'down', 'write'),
      s('24:30', 'int.archive', 'dorian.cot', 'down', 'sleep'),
    ]),
    // Monday the teahouse is closed, so he tries — and fails — to walk somewhere.
    plan('monday', { dayOfWeek: MON }, P.day, [
      s('8:00', 'int.archive', 'desk', 'down', 'read'),
      s('10:30', 'cedarhush', 'woodlot.edge', 'down', 'get_lost'),
      s('12:30', 'cedarhush', 'ranger_cabin.steps', 'left', 'rest'),
      s('14:00', 'int.archive', 'shelves.1', 'up', 'tidy'),
      s('17:00', 'int.archive', 'desk', 'down', 'write'),
      s('19:00', 'kettlewick', 'archive.steps', 'down', 'read'),
      s('24:00', 'int.archive', 'dorian.cot', 'down', 'sleep'),
    ]),
    plan('wednesday', { dayOfWeek: WED }, P.day, [
      s('7:30', 'int.archive', 'desk', 'down', 'read'),
      s('11:00', 'int.archive', 'reading.table.2', 'left', 'argue'),
      s('14:00', 'int.archive', 'desk', 'down', 'write'),
      s('17:00', 'shrine_ruins', 'inscription.wall.2', 'up', 'copy_inscription'),
      s('18:00', 'int.archive', 'desk', 'down', 'eat'),
      s('21:00', 'int.archive', 'desk', 'down', 'write'),
      s('24:30', 'int.archive', 'dorian.cot', 'down', 'sleep'),
    ]),
    // Friday nights: stargazing with Linnet at the High Pasture, wrapped in three scarves.
    plan('friday', { dayOfWeek: FRI }, P.day, [
      s('7:30', 'int.archive', 'desk', 'down', 'read'),
      s('10:00', 'int.archive', 'display.hall', 'up', 'tidy'),
      s('13:00', 'kettlewick', 'square.noodle_stool.3', 'up', 'eat'),
      s('14:00', 'int.archive', 'desk', 'down', 'write'),
      s('18:00', 'int.inn', 'dining.table.3', 'left', 'eat'),
      s('20:30', 'high_pasture', 'stargazing.rock.2', 'up', 'stargaze'),
      s('24:00', 'int.archive', 'dorian.cot', 'down', 'sleep'),
    ]),
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('9:00', 'int.archive', 'desk', 'down', 'read'),
      s('11:00', 'int.teahouse', 'table.3', 'down', 'drink_tea'),
      s('13:00', 'int.archive', 'display.hall', 'up', 'tidy'),
      s('16:00', 'kettlewick', 'square.bench.4', 'down', 'write'),
      s('19:00', 'kettlewick', 'archive.steps', 'down', 'read'),
      s('21:00', 'int.archive', 'desk', 'down', 'write'),
      s('24:00', 'int.archive', 'dorian.cot', 'down', 'sleep'),
    ]),
    plan('rain', WET, P.weather, [
      s('8:00', 'int.archive', 'desk', 'down', 'read'),
      s('11:00', 'int.archive', 'shelves.1', 'up', 'tidy'),
      s('13:00', 'kettlewick', 'pantry.awning.2', 'up', 'eat'),
      s('14:00', 'int.archive', 'desk', 'down', 'write'),
      s('18:00', 'int.archive', 'window', 'up', 'watch'),
      s('21:00', 'int.archive', 'desk', 'down', 'write'),
      s('24:00', 'int.archive', 'dorian.cot', 'down', 'sleep'),
    ]),
    // Mist: he will not leave the building. He has read about the spirit paths.
    plan('mist', MIST, P.weather, [
      s('8:00', 'int.archive', 'desk', 'down', 'read'),
      s('11:00', 'int.archive', 'display.hall', 'up', 'tidy'),
      s('13:00', 'int.archive', 'window', 'up', 'eat'),
      s('14:00', 'int.archive', 'desk', 'down', 'write'),
      s('19:00', 'int.archive', 'window', 'up', 'watch'),
      s('21:00', 'int.archive', 'desk', 'down', 'write'),
      s('24:00', 'int.archive', 'dorian.cot', 'down', 'sleep'),
    ]),
    plan('snow', SNOW, P.weather, [
      s('8:30', 'int.archive', 'desk', 'down', 'read'),
      s('12:00', 'int.smithy', 'hearth.bench.3', 'up', 'warm'),
      s('13:00', 'kettlewick', 'square.noodle_stool.3', 'up', 'eat'),
      s('14:00', 'int.archive', 'desk', 'down', 'write'),
      s('19:00', 'int.archive', 'window', 'up', 'watch'),
      s('23:30', 'int.archive', 'dorian.cot', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
