import type { NpcDef } from '@/core/schema';
import { plan, s, P, WED, SUN, WET, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Stellan)
 * love:    a polished river stone or interesting mineral, plum wine, soft steamed buns (his teeth), roasted chestnuts
 * like:    any gem or mineral, rice wine, soup, persimmon, warm socks/wool
 * dislike: hard crackers and nuts in the shell (his teeth), cold drinks, anything "new-fangled" from the lowlands
 * hate:    broken pottery, concrete-like lowland mortar ("glue for cowards")
 */
export default {
  id: 'stellan',
  name: 'Stellan',
  fullName: 'Stellan Brandt',
  role: "Retired master mason; Ilka's grandfather",
  age: 'elder',
  birthday: { season: 'autumn', day: 26 },
  home: { map: 'int.brandt_house', spot: 'stellan.bed' },
  look: {
    body: 'elder',
    skin: 'skin3',
    hair: { style: 'bald crown, long grey fringe around the back; enormous bushy eyebrows', color: 'grey' },
    face: ['huge grey eyebrows that move when he talks', 'broken nose, healed crooked', 'a hand that trembles'],
    outfit: { top: 'old stone-grey mason\'s jacket covered in chalk tally marks', bottom: 'baggy earth-brown trousers, felt slippers he wears outdoors', colors: ['stone', 'clay', 'earth'] },
    accessories: ['clay-red knitted scarf', 'cane with a polished granite knob'],
    notes: 'Was once as broad as Ilka; now shrunken inside the same jacket, so the shoulders hang. Silhouette = cane + eyebrows. Idle animation: his right hand trembles (2-frame). Neutral portrait: holding forth, one eyebrow higher. Happy: eyebrows fully up.',
  },
  bio: 'Stellan Brandt laid half the stones in Kettlewick and will tell you about every one of them. Retired since his hands began to shake, he holds court from the bench by the weather-cock crane, judging passers-by the way he once judged walls: by their footings. He is proud of his granddaughter beyond his ability to say it to her face, so he says it to everyone else. He knows the terrace-builders\' inscriptions better than any book, for reasons he keeps to himself.',
  traits: ['opinionated', 'storyteller', 'proud', 'stubborn', 'funny', 'afraid of being a burden'],
  relations: { ilka: 'granddaughter', oriel: 'oldest friend', garrick: 'tall-tale rival', pim: 'best audience', dorian: 'ally with a secret', posy: 'old friend' },
  gifts: {
    love: ['cellar_quartz', 'bellstone', 'moonmilk_stone', 'fruit_wine', 'sweet_bean_buns', 'hot_toasted_nuts', 'relic_mason_mark_stone'],
    like: ['category:gem', 'category:mineral', 'rice_wine', 'tag:soup', 'persimmon', 'angora_yarn', 'tag:wool', 'leek_egg_buns', 'steamed_rice'],
    dislike: ['rice_crackers', 'sesame_brittle', 'wild_chestnut', 'pine_nut', 'goldfan_nut', 'tag:cold'],
    hate: ['cracked_teacup', 'tag:junk'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:30', 'int.brandt_house', 'hearth.chair', 'left', 'drink_tea'),
      s('9:00', 'kettlewick', 'square.bench.1', 'down', 'hold_court'),
      s('12:00', 'kettlewick', 'square.noodle_stool.2', 'up', 'eat'),
      s('13:00', 'kettlewick', 'carpenter.yard', 'left', 'watch'),
      s('15:00', 'kettlewick', 'square.bench.1', 'down', 'hold_court'),
      s('18:00', 'kettlewick', 'bridge.lower', 'down', 'stand'),
      s('19:00', 'int.brandt_house', 'stellan.seat', 'up', 'eat'),
      s('21:00', 'int.brandt_house', 'stellan.bed', 'down', 'sleep'),
    ]),
    // Wednesday he "helps" Dorian at the Archive by correcting his translations.
    plan('wednesday', { dayOfWeek: WED }, P.day, [
      s('6:30', 'int.brandt_house', 'hearth.chair', 'left', 'drink_tea'),
      s('9:00', 'kettlewick', 'square.bench.1', 'down', 'hold_court'),
      s('11:00', 'int.archive', 'reading.table', 'up', 'read'),
      s('14:00', 'kettlewick', 'archive.steps', 'down', 'sit'),
      s('16:00', 'kettlewick', 'square.bench.1', 'down', 'hold_court'),
      s('19:00', 'int.brandt_house', 'stellan.seat', 'up', 'eat'),
      s('21:00', 'int.brandt_house', 'stellan.bed', 'down', 'sleep'),
    ]),
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('7:00', 'int.brandt_house', 'hearth.chair', 'left', 'drink_tea'),
      s('10:00', 'kettlewick', 'square.bench.1', 'down', 'hold_court'),
      s('12:30', 'int.elder_hall', 'chess.seat.2', 'left', 'play_chess'),
      s('15:30', 'kettlewick', 'square.bench.1', 'down', 'hold_court'),
      s('18:00', 'int.brandt_house', 'stellan.seat', 'up', 'eat'),
      s('21:00', 'int.brandt_house', 'stellan.bed', 'down', 'sleep'),
    ]),
    plan('rain', WET, P.weather, [
      s('6:30', 'int.brandt_house', 'hearth.chair', 'left', 'drink_tea'),
      s('9:30', 'int.elder_hall', 'hall.bench', 'up', 'hold_court'),
      s('12:30', 'int.pantry', 'counter.front.3', 'up', 'chat'),
      s('14:00', 'int.carpenter', 'workbench', 'right', 'watch'),
      s('17:00', 'int.brandt_house', 'hearth.chair', 'left', 'nap'),
      s('19:00', 'int.brandt_house', 'stellan.seat', 'up', 'eat'),
      s('21:00', 'int.brandt_house', 'stellan.bed', 'down', 'sleep'),
    ]),
    // Snow: the forge is warm and Hale cannot throw him out.
    plan('snow', SNOW, P.weather, [
      s('7:00', 'int.brandt_house', 'hearth.chair', 'left', 'drink_tea'),
      s('10:00', 'int.smithy', 'hearth.bench.2', 'up', 'warm'),
      s('13:00', 'int.pantry', 'counter.front.3', 'up', 'chat'),
      s('14:30', 'int.brandt_house', 'hearth.chair', 'left', 'nap'),
      s('18:30', 'int.brandt_house', 'stellan.seat', 'up', 'eat'),
      s('20:30', 'int.brandt_house', 'stellan.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
