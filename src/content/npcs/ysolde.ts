import type { NpcDef } from '@/core/schema';
import { plan, s, P, MON, SUN, WET, MIST, SNOW, except } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Ysolde)
 * love:    radiant-quality finished tea of any style, aged dark brick tea, white tea, a perfect plum blossom branch
 * like:    fine-quality tea, mistblossom, persimmon, silk, plain rice cakes, chrysanthemum
 * dislike: sweet blended teas ("flavour is a confession of weakness"), raw vegetables, anything still muddy
 * hate:    plain-quality tea offered as a gift ("you insult the leaf and me"), fish, sugar in any form
 */
export default {
  id: 'ysolde',
  name: 'Ysolde',
  fullName: 'Madam Ysolde Crane',
  role: 'Tea master, owner of the Kettle & Crane',
  age: 'elder',
  birthday: { season: 'winter', day: 22 },
  home: { map: 'int.teahouse', spot: 'ysolde.bed' },
  shop: 'teahouse',
  look: {
    body: 'elder',
    skin: 'skin1',
    hair: { style: 'tall smooth coil on the crown, crane-shaped pin through it', color: 'white' },
    face: ['fine high cheekbones', 'thin arched brows', 'one raised brow by default'],
    outfit: { top: 'plum high-collared long robe with indigo lining at the cuffs', bottom: 'robe to the floor', colors: ['plum', 'indigo', 'straw'] },
    accessories: ['silver tasting spoon on a fine chain', 'crane hairpin (straw/brass)'],
    notes: 'Very upright, a head taller than she has any right to be because of the hair coil. Long sleeves hide her hands until she pours. Neutral portrait: verdict face, one eyebrow up. Happy portrait is almost the same face with the corners of the mouth lifted by one pixel; sad portrait looks away out of frame.',
  },
  bio: 'Madam Ysolde has kept the Kettle & Crane for forty years and judged every cup in Kettlewick for longer. Her verdicts are single words and her standards are a mountain of their own. Nobody alive has seen her drink a cup she brewed for herself since your grandmother died. She keeps the teahouse spotless, the Monday shutters closed, and a crane seal in a lacquered box that she has not awarded in thirty years.',
  traits: ['exacting', 'formal', 'secretly sentimental', 'proud', 'grieving', 'drily funny'],
  relations: { wren: 'apprentice', posy: 'rival of fifty years', oriel: 'old friend', dorian: 'regular', maribel: 'disapproves of her broth' },
  gifts: {
    love: ['dark_brick_tea', 'brewed_dark_brick_tea', 'white_tea', 'brewed_white_tea', 'powdered_tea', 'furn_vase_branches', 'mistblossom_petal'],
    like: ['category:tea', 'tag:silk', 'persimmon', 'rice_cakes', 'chrysanthemum', 'mistblossom_dumplings', 'green_tea', 'oolong_tea', 'black_tea', 'furn_shelf_teaware'],
    dislike: ['tag:tea_blend', 'tag:tea_blend_drink', 'tag:vegetable', 'clay'],
    hate: ['category:fish', 'candied_chestnuts', 'sesame_brittle'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'int.teahouse', 'ysolde.study', 'up', 'write'),
      s('8:00', 'kettlewick', 'teahouse.garden.2', 'up', 'inspect'),
      s('9:00', 'int.teahouse', 'counter', 'down', 'serve'),
      s('12:30', 'int.teahouse', 'tasting.table.head', 'right', 'judge'),
      s('13:30', 'int.teahouse', 'counter', 'down', 'serve'),
      s('18:00', 'kettlewick', 'square.bench.4', 'down', 'sit'),
      s('19:30', 'int.teahouse', 'ysolde.study', 'up', 'write'),
      s('22:00', 'int.teahouse', 'ysolde.bed', 'down', 'sleep'),
    ]),
    // Closed Monday: she walks the Switchback to look at your grandmother's old terraces from the overlook.
    plan('monday', { dayOfWeek: MON }, P.special, [
      s('6:00', 'int.teahouse', 'ysolde.study', 'up', 'write'),
      s('9:30', 'terrace_road', 'overlook', 'down', 'stand'),
      s('11:30', 'terrace_road', 'shrine.roadside', 'up', 'pray'),
      s('13:00', 'int.elder_hall', 'hall.bench', 'up', 'chat'),
      s('15:00', 'int.teahouse', 'ysolde.study', 'up', 'read'),
      s('21:30', 'int.teahouse', 'ysolde.bed', 'down', 'sleep'),
    ]),
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('6:00', 'int.teahouse', 'ysolde.study', 'up', 'write'),
      s('9:00', 'int.teahouse', 'counter', 'down', 'serve'),
      s('12:00', 'int.teahouse', 'tasting.table.head', 'right', 'teach'),
      s('15:00', 'int.teahouse', 'counter', 'down', 'serve'),
      s('18:00', 'shrine_ruins', 'shrine.steps', 'up', 'pray'),
      s('20:00', 'int.teahouse', 'ysolde.bed', 'down', 'sleep'),
    ]),
    plan('rain', { ...WET, dayOfWeek: except(MON) }, P.weather, [
      s('6:00', 'int.teahouse', 'ysolde.study', 'up', 'write'),
      s('9:00', 'int.teahouse', 'counter', 'down', 'serve'),
      s('12:30', 'int.teahouse', 'table.3', 'left', 'drink_tea'),
      s('13:30', 'int.teahouse', 'counter', 'down', 'serve'),
      s('18:00', 'int.teahouse', 'tasting.table.head', 'right', 'judge'),
      s('20:00', 'int.teahouse', 'ysolde.study', 'up', 'read'),
      s('22:00', 'int.teahouse', 'ysolde.bed', 'down', 'sleep'),
    ]),
    // Mist: she stands in the garden at dawn and "listens to the leaf". Wren is not allowed to speak to her.
    plan('mist', { ...MIST, dayOfWeek: except(MON) }, P.weather, [
      s('6:00', 'kettlewick', 'teahouse.garden.2', 'up', 'stand'),
      s('8:30', 'int.teahouse', 'drying.room', 'up', 'inspect'),
      s('9:30', 'int.teahouse', 'counter', 'down', 'serve'),
      s('13:30', 'int.teahouse', 'tasting.table.head', 'right', 'judge'),
      s('15:00', 'int.teahouse', 'counter', 'down', 'serve'),
      s('18:30', 'int.teahouse', 'ysolde.study', 'up', 'write'),
      s('22:00', 'int.teahouse', 'ysolde.bed', 'down', 'sleep'),
    ]),
    plan('snow', { ...SNOW, dayOfWeek: except(MON) }, P.weather, [
      s('6:30', 'int.teahouse', 'kettle.hearth.2', 'left', 'tend'),
      s('9:00', 'int.teahouse', 'counter', 'down', 'serve'),
      s('13:00', 'int.teahouse', 'table.1', 'up', 'drink_tea'),
      s('14:00', 'int.teahouse', 'counter', 'down', 'serve'),
      s('18:00', 'int.teahouse', 'ysolde.study', 'up', 'write'),
      s('21:30', 'int.teahouse', 'ysolde.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
