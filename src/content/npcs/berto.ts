import type { NpcDef } from '@/core/schema';
import { plan, s, P, MON, WED, WET, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Berto)
 * love:    a superb-quality dish he has never cooked, a truffle-like rare mushroom (to "redeem" himself to Sorrel),
 *          plum wine, a playbill/script scroll, fresh cream
 * like:    any cooked dish, eggs, butter, cheese, spices, flowers for the dining tables
 * dislike: raw ore and stone ("this is an inn, not a quarry"), plain rice, bitter greens
 * hate:    cheap rice wine, criticism disguised as a gift (a cookbook), dried fish from Fen's cart
 */
export default {
  id: 'berto',
  name: 'Berto',
  fullName: 'Berto Finch',
  role: 'Innkeeper of the Steamrest Inn',
  age: 'adult',
  birthday: { season: 'spring', day: 22 },
  home: { map: 'int.inn', spot: 'berto.bed' },
  shop: 'inn',
  look: {
    body: 'broad',
    skin: 'skin2',
    hair: { style: 'dramatic swept-up pompadour going silver at the temples; big curled moustache', color: 'auburn' },
    face: ['ruddy cheeks', 'expressive eyebrows', 'curled moustache he twirls'],
    outfit: { top: 'plum waistcoat over a billowy paper-cream shirt, vermilion silk neckscarf', bottom: 'long white chef\'s apron, earth-brown trousers', colors: ['plum', 'vermilion', 'paper'] },
    accessories: ['big ladle he points with like a baton', 'pocket full of handwritten recipe cards'],
    notes: 'Round, barrel-chested, moves like he is on a stage (exaggerated walk: slight sway). Silhouette = pompadour + moustache + ladle raised. He gestures in every idle. Neutral portrait: mid-declamation. Sad portrait: genuinely tearful (he cries at every festival).',
  },
  bio: 'Berto Finch keeps the Steamrest Inn as if it were a theatre and every guest an audience. He serves dinner in three acts, names his soups after tragedies and has been rehearsing the same play about the terrace-builders for nine years. The bathhouse has been dry since the springs went cold and he sweeps its empty terrace every morning anyway. He tells everyone he once played the great lowland stages. He was an understudy, and he went on exactly once, and it was the best night of his life.',
  traits: ['theatrical', 'generous', 'sentimental', 'vain', 'brilliant cook', 'lonely'],
  relations: { thessaly: 'sparring flirtation', maribel: 'protégée and rival', sorrel: 'mushroom feud', kesh: 'fish supplier', garrick: 'best audience', ilka: 'fixes his roof' },
  gifts: {
    love: ['dewcap', 'rimecap', 'fruit_wine', 'cream_top_milk', 'obens_pot', 'mistblossom_dumplings', 'first_flush_rice'],
    like: ['category:cooked', 'tag:egg', 'butter', 'cheese', 'goat_cheese', 'saffron', 'ginger', 'category:flower', 'milk', 'spring_salt', 'hill_mead'],
    dislike: ['category:ore', 'stone', 'rice', 'steamed_rice', 'mustard_greens'],
    hate: ['rice_wine', 'hung_smelt', 'tag:junk'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'int.inn', 'kitchen.stove', 'up', 'cook'),
      s('8:00', 'int.inn', 'counter', 'down', 'serve'),
      s('11:30', 'int.inn', 'kitchen.stove', 'up', 'cook'),
      // one afternoon walk to Steamrest between lunch and supper (fix-town QT-S4: the counter had two long gaps):
      // sweep the dry bath terrace, then rehearse at the springs' edge
      s('14:30', 'steamrest', 'bathhouse.terrace', 'down', 'sweep'),
      s('15:15', 'steamrest', 'springs.edge', 'left', 'rehearse'),
      s('16:00', 'int.inn', 'kitchen.stove', 'up', 'cook'),
      s('19:00', 'int.inn', 'stage', 'down', 'perform'),
      s('21:00', 'int.inn', 'counter', 'down', 'serve'),
      s('23:30', 'int.inn', 'berto.bed', 'down', 'sleep'),
    ]),
    // Monday: market day in Kettlewick. He buys loudly and critiques Maribel's broth to her face.
    plan('monday', { dayOfWeek: MON }, P.day, [
      s('6:00', 'int.inn', 'kitchen.stove', 'up', 'cook'),
      s('8:00', 'int.inn', 'counter', 'down', 'serve'),
      s('10:00', 'kettlewick', 'fishmonger.stall.front', 'down', 'haggle'),
      s('10:40', 'int.pantry', 'counter.front', 'up', 'shop'),
      s('11:20', 'kettlewick', 'square.noodle_stool.4', 'up', 'critique'),
      s('12:00', 'int.inn', 'kitchen.stove', 'up', 'cook'),
      s('19:00', 'int.inn', 'stage', 'down', 'perform'),
      s('21:00', 'int.inn', 'counter', 'down', 'serve'),
      s('23:30', 'int.inn', 'berto.bed', 'down', 'sleep'),
    ]),
    // Wednesday Maribel comes to cook beside him; he teaches and pretends not to.
    plan('wednesday', { dayOfWeek: WED }, P.day, [
      s('6:00', 'int.inn', 'kitchen.stove', 'up', 'cook'),
      s('8:00', 'int.inn', 'counter', 'down', 'serve'),
      s('12:00', 'int.inn', 'kitchen.stove', 'up', 'teach'),
      s('16:00', 'steamrest', 'bathhouse.terrace', 'down', 'sweep'),
      s('16:30', 'steamrest', 'footbath.2', 'down', 'sit'),
      s('17:30', 'int.inn', 'kitchen.stove', 'up', 'cook'),
      s('19:00', 'int.inn', 'stage', 'down', 'perform'),
      s('23:30', 'int.inn', 'berto.bed', 'down', 'sleep'),
    ]),
    plan('rain', WET, P.weather, [
      s('6:00', 'int.inn', 'kitchen.stove', 'up', 'cook'),
      s('8:00', 'int.inn', 'counter', 'down', 'serve'),
      s('11:00', 'int.inn', 'dining.table.3', 'left', 'write'),
      s('12:00', 'int.inn', 'kitchen.stove', 'up', 'cook'),
      s('15:00', 'int.inn', 'stage', 'down', 'rehearse'),
      s('17:00', 'int.inn', 'kitchen.stove', 'up', 'cook'),
      s('19:00', 'int.inn', 'stage', 'down', 'perform'),
      s('21:00', 'int.inn', 'counter', 'down', 'serve'),
      s('23:30', 'int.inn', 'berto.bed', 'down', 'sleep'),
    ]),
    plan('snow', SNOW, P.weather, [
      s('6:30', 'steamrest', 'bathhouse.terrace', 'down', 'shovel'),
      s('8:00', 'int.inn', 'counter', 'down', 'serve'),
      s('11:00', 'int.inn', 'kitchen.stove', 'up', 'cook'),
      s('15:00', 'int.inn', 'dining.table.3', 'left', 'write'),
      s('17:00', 'int.inn', 'kitchen.stove', 'up', 'cook'),
      s('19:00', 'int.inn', 'stage', 'down', 'perform'),
      s('23:00', 'int.inn', 'berto.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
