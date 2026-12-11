import type { NpcDef } from '@/core/schema';
import { plan, s, P, MON, WED, THU, SUN, WET, MIST, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Posy)
 * love:    Lark's Ribbon tea from your farm's upper step (any style), oolong, plum blossom, sweet bean buns, a cat toy for Hob
 * like:    any tea, flowers, persimmons, honey, soft rice cakes, yarn
 * dislike: anything from the Depths ("keep the mountain's insides inside"), very hot spice, gadgets
 * hate:    tea of plain quality from Ysolde's shop (rivalry, not taste), slugs, anything Pim has dared you to give her
 */
export default {
  id: 'posy',
  name: 'Posy',
  fullName: 'Granny Posy Wick',
  role: "Retired tea grower; your grandmother's best friend",
  age: 'elder',
  birthday: { season: 'spring', day: 25 },
  home: { map: 'int.wick_cottage', spot: 'posy.bed' },
  look: {
    body: 'elder',
    skin: 'skin2',
    hair: { style: 'soft white cloud of hair tied with a tea-green ribbon', color: 'white' },
    face: ['bright small eyes almost hidden by smile wrinkles', 'rosy cheeks', 'one tooth missing at the side'],
    outfit: { top: 'tea-green quilted jacket with patched elbows', bottom: 'faded indigo wrap skirt, wool socks, straw sandals', colors: ['tea', 'indigo', 'straw'] },
    hat: 'very wide straw hat with a band of dried flowers',
    accessories: ['walking stick cut from an old tea-bush branch', 'pocket full of sweets'],
    notes: 'Tiny — shortest adult. Silhouette = enormous hat on a tiny frame + crooked stick. Her ginger cat Hob follows her (separate small sprite). Neutral portrait: twinkly, about to boss you. Sad portrait: hat off, holding it to her chest.',
  },
  bio: 'Granny Posy Wick grew tea on the Grandmother\'s slopes for sixty years, most of them side by side with your grandmother Ottilie ("Tilly", to Posy alone), and she has opinions about every leaf on the mountain. She lives in a crooked cottage halfway down the Switchback with a ginger cat called Hob, and she will be your first visitor, your first teacher and your sternest critic. She invents proverbs on the spot and insists they are ancient. She was the last keeper of the Leaf lantern until her hip gave out in 1191, and has not forgiven herself. In a box she will not open yet, she keeps sixty years of Tilly\'s tea-tin lids and a promise.',
  traits: ['bossy', 'cheerful', 'shrewd', 'nostalgic', 'competitive', 'grieving quietly'],
  relations: { ysolde: 'rival of fifty years', oriel: 'old flame', pim: 'spoils him', wren: 'fond of her', stellan: 'old friend', yew: 'Sunday visitor', fen: 'knows their secret' },
  gifts: {
    love: ['oolong_tea', 'brewed_oolong_tea', 'plum_oolong', 'mistblossom_petal', 'sweet_bean_buns', 'chestnut_rice', 'tin_lids_box'],
    like: ['category:tea', 'tag:tea_leaf', 'category:flower', 'persimmon', 'tag:honey', 'rice_cakes', 'angora_yarn', 'cloud_yarn', 'firefly_parcels', 'mistblossom_dumplings', 'plum'],
    dislike: ['category:ore', 'category:mineral', 'category:artifact', 'tag:spicy'],
    hate: ['stream_snail', 'paddy_snail', 'mossback_newt', 'mimic_brine'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'terrace_road', 'wick_cottage.garden', 'left', 'tend'),
      s('8:30', 'int.wick_cottage', 'kitchen.stove', 'up', 'brew'),
      s('10:00', 'int.teahouse', 'table.1', 'up', 'drink_tea'),
      s('12:00', 'int.pantry', 'counter.front', 'up', 'shop'),
      s('13:00', 'int.wick_cottage', 'posy.chair', 'left', 'nap'),
      s('16:00', 'terrace_road', 'overlook', 'down', 'watch'),
      s('18:00', 'int.wick_cottage', 'kitchen.stove', 'up', 'cook'),
      s('20:30', 'int.wick_cottage', 'posy.bed', 'down', 'sleep'),
    ]),
    // Monday the teahouse is shut, so Wren comes to her instead. Posy pretends to mind.
    plan('monday', { dayOfWeek: MON }, P.day, [
      s('6:00', 'terrace_road', 'wick_cottage.garden', 'left', 'tend'),
      s('8:30', 'int.wick_cottage', 'posy.chair', 'left', 'knit'),
      s('12:00', 'int.wick_cottage', 'kitchen.stove', 'up', 'brew'),
      s('14:00', 'int.wick_cottage', 'posy.chair', 'left', 'nap'),
      s('16:00', 'terrace_road', 'overlook', 'down', 'watch'),
      s('18:00', 'int.wick_cottage', 'kitchen.stove', 'up', 'cook'),
      s('20:30', 'int.wick_cottage', 'posy.bed', 'down', 'sleep'),
    ]),
    // Wednesday she inspects your farm from the gate and leaves a note if she disapproves.
    plan('wednesday', { dayOfWeek: WED }, P.day, [
      s('6:00', 'terrace_road', 'wick_cottage.garden', 'left', 'tend'),
      s('9:00', 'farm', 'gate.path', 'up', 'inspect'),
      s('11:00', 'terrace_road', 'shrine.roadside', 'up', 'pray'),
      s('12:30', 'int.wick_cottage', 'posy.chair', 'left', 'nap'),
      s('16:00', 'terrace_road', 'overlook', 'down', 'watch'),
      s('18:00', 'int.wick_cottage', 'kitchen.stove', 'up', 'cook'),
      s('20:30', 'int.wick_cottage', 'posy.bed', 'down', 'sleep'),
    ]),
    plan('home_visits', { dayOfWeek: [THU, SUN] }, P.day, [
      s('6:30', 'terrace_road', 'wick_cottage.garden', 'left', 'tend'),
      s('9:00', 'int.wick_cottage', 'kitchen.stove', 'up', 'bake'),
      s('11:00', 'int.wick_cottage', 'posy.chair', 'left', 'chat'),
      s('17:00', 'terrace_road', 'overlook', 'down', 'watch'),
      s('18:30', 'int.wick_cottage', 'kitchen.stove', 'up', 'cook'),
      s('20:30', 'int.wick_cottage', 'posy.bed', 'down', 'sleep'),
    ]),
    // "Mist on the third step, money in the pot." She is out picking at first light.
    plan('mist', MIST, P.weather, [
      s('6:00', 'terrace_road', 'wick_cottage.garden', 'left', 'pick_tea'),
      s('10:00', 'int.wick_cottage', 'kitchen.stove', 'up', 'brew'),
      s('12:00', 'int.wick_cottage', 'posy.chair', 'left', 'nap'),
      s('15:00', 'terrace_road', 'wick_cottage.garden', 'left', 'tend'),
      s('17:30', 'int.wick_cottage', 'kitchen.stove', 'up', 'cook'),
      s('20:30', 'int.wick_cottage', 'posy.bed', 'down', 'sleep'),
    ]),
    plan('rain', WET, P.weather, [
      s('7:00', 'int.wick_cottage', 'kitchen.stove', 'up', 'brew'),
      s('9:00', 'int.wick_cottage', 'posy.chair', 'left', 'knit'),
      s('12:00', 'int.wick_cottage', 'kitchen.stove', 'up', 'cook'),
      s('13:00', 'int.wick_cottage', 'posy.chair', 'left', 'nap'),
      s('16:00', 'int.wick_cottage', 'window.seat', 'up', 'watch'),
      s('20:00', 'int.wick_cottage', 'posy.bed', 'down', 'sleep'),
    ]),
    plan('snow', SNOW, P.weather, [
      s('7:30', 'int.wick_cottage', 'kitchen.stove', 'up', 'brew'),
      s('9:00', 'int.wick_cottage', 'posy.chair', 'left', 'knit'),
      s('12:30', 'int.wick_cottage', 'kitchen.stove', 'up', 'cook'),
      s('14:00', 'int.wick_cottage', 'window.seat', 'up', 'watch'),
      s('19:30', 'int.wick_cottage', 'posy.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
