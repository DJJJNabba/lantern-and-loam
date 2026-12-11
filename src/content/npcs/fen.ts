import type { NpcDef } from '@/core/schema';
import { plan, s, P, TUE, SAT, WET, SNOW, OFFSTAGE } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Fen)
 * love:    anything only the mountain makes (first-flush tea, mistmote lichen, Kettlewick rice cakes), a bundle of hay for
 *          Butter (counts as love, the yak's), a map scroll, chestnut honey
 * like:    any artisan good, spices, salt, dried fruit, rope, coins of odd shape (rare relics)
 * dislike: fragile things ("cart roads break everything"), fresh fish, flowers that wilt
 * hate:    "a souvenir" from the lowlands, goat milk (Butter's rival species), being asked where they were born
 */
const visitDays = { dayOfWeek: [TUE, SAT] };

export default {
  id: 'fen',
  name: 'Fen',
  fullName: 'Fennick Lorre',
  role: 'Travelling merchant (with Butter the pack-yak)',
  age: 'adult',
  birthday: { season: 'autumn', day: 23 },
  home: { map: 'terrace_road', spot: 'fen.camp' },
  shop: 'fen_cart',
  look: {
    body: 'average',
    skin: 'skin3',
    hair: { style: 'one long braid, auburn shot with grey, wrapped in leather cord', color: 'auburn' },
    face: ['sun-creased smile', 'three earrings in one ear (straw-brass)', 'a road-dust tan line where the hat sits'],
    outfit: { top: 'long patchwork travelling coat, every patch a different cloth (plum, clay, indigo, straw)', bottom: 'earth-brown trousers, wrapped shins, battered boots', colors: ['plum', 'clay', 'indigo', 'straw'] },
    hat: 'wide floppy felt hat stuck with feathers and a tiny bell',
    accessories: ['tall pack-frame on the back hung with pots, lanterns and bundles (rises above the head)', 'merchant\'s abacus on a cord'],
    notes: 'Pronouns: they/them. Silhouette = the towering pack-frame — the tallest silhouette in the cast after Tobin. Butter the pack-yak is a separate animal sprite (shaggy, straw-cream with a clay-red saddle blanket) that idles next to the cart. Neutral portrait: salesperson grin. Sad: hat pulled down, looking off toward the village.',
  },
  bio: 'Fen Lorre walks the mountain roads with a yak named Butter and a cart that sells things nobody else has, twice a week, on the Switchback below the village. They talk in sales patter and proverbs from places that may not exist, consult Butter on every price, and never sleep two nights in the same valley. The Lorres are road people who never settle; Fen is vague about where they come from. Granny Posy and Old Garrick both know, and both have kept their mouths shut for twenty-eight years.',
  traits: ['charming', 'evasive', 'shrewd', 'warm', 'restless', 'homesick without admitting it'],
  relations: { odessa: 'haggling friend', nessa: 'fellow road-walker and rival', pim: 'best customer', posy: 'knows their secret', garrick: 'knows their secret', thessaly: 'sells her sea salt' },
  gifts: {
    love: ['tea_leaf_first_flush', 'mistmote_lichen', 'rice_cakes', 'hay', 'furn_scroll_mountain', 'chestnut_honey', 'veilbloom'],
    like: ['category:artisan', 'ginger', 'spring_salt', 'dried_fruit', 'pine_nut', 'amber_persimmon', 'red_cord_knot', 'incense', 'green_tea'],
    dislike: ['category:fish', 'category:flower', 'furn_vase_tall'],
    hate: ['goat_milk', 'rich_goat_milk', 'goat_cheese'],
  },
  schedules: [
    plan('away', undefined, P.base, [
      s('6:00', OFFSTAGE, 'away', 'down', 'absent'),
    ]),
    plan('visit', visitDays, P.special, [
      s('6:00', 'terrace_road', 'fen.camp', 'down', 'cook'),
      s('7:30', 'terrace_road', 'fen.cart', 'down', 'sell'),
      s('13:00', 'kettlewick', 'square.noodle_stool.1', 'up', 'eat'),
      s('14:00', 'int.pantry', 'counter.front', 'up', 'haggle'),
      s('15:00', 'terrace_road', 'fen.cart', 'down', 'sell'),
      s('18:30', 'terrace_road', 'fen.camp', 'down', 'cook'),
      s('21:00', 'terrace_road', 'overlook', 'down', 'sit'),
      s('22:30', 'terrace_road', 'fen.camp', 'down', 'sleep'),
    ]),
    // Rain: the cart is pulled under the roof of the broken ropeway station.
    plan('visit_rain', { ...visitDays, ...WET }, P.special + 5, [
      s('6:00', 'terrace_road', 'ropeway.station', 'down', 'cook'),
      s('7:30', 'terrace_road', 'ropeway.station.cart', 'down', 'sell'),
      s('13:00', 'int.pantry', 'counter.front', 'up', 'haggle'),
      s('14:30', 'terrace_road', 'ropeway.station.cart', 'down', 'sell'),
      s('18:30', 'int.wick_cottage', 'guest.seat', 'left', 'eat'),
      s('21:00', 'terrace_road', 'ropeway.station', 'down', 'sleep'),
    ]),
    plan('visit_snow', { ...visitDays, ...SNOW }, P.special + 5, [
      s('7:00', 'terrace_road', 'ropeway.station', 'down', 'cook'),
      s('8:30', 'terrace_road', 'ropeway.station.cart', 'down', 'sell'),
      s('12:30', 'int.smithy', 'hearth.bench.4', 'up', 'warm'),
      s('13:30', 'terrace_road', 'ropeway.station.cart', 'down', 'sell'),
      s('17:00', 'int.wick_cottage', 'guest.seat', 'left', 'eat'),
      s('20:30', 'terrace_road', 'ropeway.station', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
