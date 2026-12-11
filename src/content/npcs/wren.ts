import type { NpcDef } from '@/core/schema';
import { plan, s, P, MON, WED, SUN, WET, MIST, SNOW, except } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Wren)
 * love:    finished teas of fine+ quality (esp. first-flush green, white tea), a precise brass tea scale, candied plum
 * like:    fresh tea leaf, jasmine and chrysanthemum blossom, rice crackers, notebooks/paper, sunfruit
 * dislike: anything sticky or greasy (she has to wash her hands before work), loud toys/chimes, fish
 * hate:    "tea" made from boiled bamboo-leaf, burnt anything, moss-coffee from Fen's cart
 */
export default {
  id: 'wren',
  name: 'Wren',
  fullName: 'Wren Aldermoor',
  role: 'Tea apprentice at the Kettle & Crane',
  age: 'adult',
  birthday: { season: 'spring', day: 7 },
  romanceable: true,
  home: { map: 'int.teahouse', spot: 'wren.bed' },
  look: {
    body: 'slim',
    skin: 'skin2',
    hair: { style: 'blunt chin-length bob, heavy straight fringe', color: 'black-blue' },
    face: ['small straight brows', 'pencil tucked behind right ear', 'ink smudge on one finger'],
    outfit: { top: 'paper-cream high-necked shirt, sleeves bound back with vermilion cords', bottom: 'indigo ankle-length apron over indigo trousers', colors: ['indigo', 'paper', 'vermilion'] },
    accessories: ['tiny brass tea scoop hairpin', 'pocket notebook'],
    notes: 'Small, very straight posture. Silhouette = the long narrow apron reaching her ankles plus the neat bob. Ears go red (vermilion.3) when flustered: use for the blush portrait. Neutral portrait: eyes lowered to the left, mouth pressed flat.',
  },
  bio: 'Wren came up from the big lower-valley estates where her family have picked tea for generations, where leaf is cut by machine and sold by the cartload, and Mistress Lark taught her to pick properly in her last years. She came to learn the old mountain ways from Madam Ysolde. She measures water to the drop and steeping to the second, keeps a notebook of every cup she has ever made, and blushes when anyone watches her pour. She wants Ysolde\'s crane seal more than she will admit, and she has never once lost a tasting she knew she was in.',
  traits: ['precise', 'shy', 'competitive', 'dry under pressure', 'secretly romantic', 'hard on herself'],
  relations: { ysolde: 'mentor', maribel: 'best friend', posy: 'envied rival', tobin: 'old admirer', dorian: 'fellow lowlander', anselm: 'customer' },
  gifts: {
    love: ['green_tea', 'oolong_tea', 'white_tea', 'tea_leaf_first_flush', 'tea_bud', 'furn_scales', 'preserves'],
    like: ['tag:tea', 'tag:tea_leaf', 'jasmine', 'chrysanthemum', 'rice_crackers', 'bark_paper', 'sunfruit', 'roasted_rice', 'tea_smoked_eggs', 'rice_cakes'],
    dislike: ['category:fish', 'tag:fritter', 'tag:pastry', 'yard_wind_chime'],
    hate: ['cracked_teacup', 'coal', 'soggy_lantern_paper'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'int.teahouse', 'drying.room', 'up', 'tend'),
      s('7:30', 'kettlewick', 'teahouse.garden', 'up', 'pick_tea'),
      s('9:00', 'int.teahouse', 'tasting.table', 'left', 'brew'),
      s('13:00', 'int.teahouse', 'kettle.hearth', 'right', 'brew'),
      s('17:30', 'kettlewick', 'square.noodle_stool.3', 'up', 'eat'),
      s('19:00', 'kettlewick', 'bridge.upper', 'down', 'write'),
      s('21:00', 'int.teahouse', 'tasting.table', 'left', 'study'),
      s('23:00', 'int.teahouse', 'wren.bed', 'down', 'sleep'),
    ]),
    // Wednesday the noodle cart is shut, so she eats at her own table and complains about it.
    plan('wednesday', { dayOfWeek: WED }, P.day, [
      s('6:00', 'int.teahouse', 'drying.room', 'up', 'tend'),
      s('7:30', 'kettlewick', 'teahouse.garden', 'up', 'pick_tea'),
      s('9:00', 'int.teahouse', 'tasting.table', 'left', 'brew'),
      s('13:00', 'int.teahouse', 'kettle.hearth', 'right', 'brew'),
      s('17:30', 'int.teahouse', 'table.2', 'up', 'eat'),
      s('19:00', 'kettlewick', 'bridge.upper', 'down', 'write'),
      s('21:00', 'int.teahouse', 'tasting.table', 'left', 'study'),
      s('23:00', 'int.teahouse', 'wren.bed', 'down', 'sleep'),
    ]),
    // Monday the teahouse is closed: she practises with Posy's leaf whether Posy likes it or not.
    plan('monday', { dayOfWeek: MON }, P.day, [
      s('6:00', 'int.teahouse', 'drying.room', 'up', 'tend'),
      s('9:00', 'terrace_road', 'wick_cottage.garden.2', 'left', 'pick_tea'),
      s('12:00', 'int.wick_cottage', 'tea.table', 'up', 'drink_tea'),
      s('15:00', 'kettlewick', 'pantry.door', 'up', 'shop'),
      s('16:30', 'int.teahouse', 'tasting.table', 'left', 'study'),
      s('19:30', 'kettlewick', 'bridge.upper', 'down', 'write'),
      s('22:30', 'int.teahouse', 'wren.bed', 'down', 'sleep'),
    ]),
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('6:00', 'int.teahouse', 'drying.room', 'up', 'tend'),
      s('9:00', 'int.teahouse', 'counter.2', 'down', 'serve'),
      s('14:00', 'kettlewick', 'square.noodle_stool.3', 'up', 'chat'),
      s('16:00', 'int.teahouse', 'counter.2', 'down', 'serve'),
      s('19:00', 'kettlewick', 'river.steps', 'down', 'wash'),
      s('20:30', 'int.teahouse', 'tasting.table', 'left', 'study'),
      s('23:00', 'int.teahouse', 'wren.bed', 'down', 'sleep'),
    ]),
    plan('rain', { ...WET, dayOfWeek: except(MON) }, P.weather, [
      s('6:00', 'int.teahouse', 'drying.room', 'up', 'tend'),
      s('9:00', 'int.teahouse', 'counter.2', 'down', 'serve'),
      s('12:30', 'int.teahouse', 'table.2', 'up', 'write'),
      s('14:00', 'int.teahouse', 'tasting.table', 'left', 'brew'),
      s('18:00', 'int.teahouse', 'kettle.hearth', 'right', 'clean'),
      s('20:00', 'int.teahouse', 'table.2', 'up', 'read'),
      s('22:30', 'int.teahouse', 'wren.bed', 'down', 'sleep'),
    ]),
    // Mist mornings are for picking: she is out before dawn and stays out.
    plan('mist', MIST, P.weather, [
      s('6:00', 'kettlewick', 'teahouse.garden', 'up', 'pick_tea'),
      s('8:30', 'terrace_road', 'wick_cottage.garden.2', 'left', 'pick_tea'),
      s('10:30', 'int.teahouse', 'drying.room', 'up', 'tend'),
      s('13:00', 'int.teahouse', 'tasting.table', 'left', 'brew'),
      s('17:30', 'kettlewick', 'square.noodle_stool.3', 'up', 'eat'),
      s('19:00', 'kettlewick', 'bridge.upper', 'down', 'stand'),
      s('21:00', 'int.teahouse', 'wren.bed', 'down', 'sleep'),
    ]),
    plan('snow', { ...SNOW, dayOfWeek: except(MON) }, P.weather, [
      s('6:00', 'int.teahouse', 'kettle.hearth', 'right', 'tend'),
      s('9:00', 'int.teahouse', 'counter.2', 'down', 'serve'),
      s('13:00', 'int.teahouse', 'tasting.table', 'left', 'brew'),
      s('17:00', 'kettlewick', 'square.noodle_stool.3', 'up', 'eat'),
      s('18:00', 'int.teahouse', 'table.1', 'up', 'read'),
      s('22:00', 'int.teahouse', 'wren.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
