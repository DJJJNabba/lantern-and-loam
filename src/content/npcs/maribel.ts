import type { NpcDef } from '@/core/schema';
import { plan, s, P, WED, SUN, WET, SNOW, except } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Maribel)
 * love:    a new ingredient she has never cooked (any rare forage or fish), wild garlic, superb pork-and-chive buns (yours!),
 *          fresh noodles made by someone else, a cookbook/recipe scroll
 * like:    any vegetable, eggs, mushrooms, chili, soy sauce, miso, ginger, scallion
 * dislike: plain rice ("I have a tonne"), gems and ores ("pretty, can't fry it"), bitter tea
 * hate:    instant-anything from Fen's cart, spoiled food, being handed someone's leftovers from her own stall
 */
export default {
  id: 'maribel',
  name: 'Maribel',
  fullName: 'Maribel Quince',
  role: 'Noodle-and-bun cook of the square',
  age: 'adult',
  birthday: { season: 'summer', day: 24 },
  romanceable: true,
  home: { map: 'int.quince_house', spot: 'maribel.bed' },
  look: {
    body: 'average',
    skin: 'skin3',
    hair: { style: 'wrapped up in a big knotted headscarf, one chestnut curl escaping over the brow', color: 'chestnut' },
    face: ['round cheeks', 'freckle on the upper lip', 'flour on the nose more often than not'],
    outfit: { top: 'paper-cream shirt with sleeves rolled, straw-yellow apron with broth stains', bottom: 'indigo trousers, clogs', colors: ['vermilion', 'straw', 'paper'] },
    hat: 'big vermilion headscarf tied in a bow on top',
    accessories: ['stack of three bamboo steamer baskets on one shoulder', 'long cooking chopsticks behind the ear'],
    notes: 'Soft and round, always moving. Silhouette = the big bow of the headscarf + the steamer stack on the shoulder. Neutral portrait is already a grin; sad portrait is rare and devastating (headscarf drooped). Blush: hides behind a steamer lid.',
  },
  bio: 'Maribel Quince runs the noodle cart under the weather-cock crane, and if you have eaten in Kettlewick, she knows your order and probably your business. She names people by what they eat ("Two Pork Buns says the bridge is leaking"), cooks faster than she talks, and talks very fast. She has been saving for six years for a real noodle house with a roof and four tables. Everyone tells her their secrets; she tells nobody hers, including the letter from the lowland cookery school folded in her apron pocket.',
  traits: ['sunny', 'chatty', 'hardworking', 'nosy', 'secretly anxious', 'generous'],
  relations: { odessa: 'mother', pim: 'little brother', wren: 'best friend', dorian: 'favourite person to tease', berto: 'cooking rival and mentor', nessa: 'gossip partner', thessaly: 'supplier' },
  gifts: {
    love: ['hollow_leek', 'buckwheat_noodles', 'rice_noodles', 'kettle_buns', 'dewcap', 'saffron', 'veilfin'],
    like: ['tag:vegetable', 'tag:egg', 'tag:mushroom', 'chili', 'chili_paste', 'soy_sauce', 'miso', 'ginger', 'scallion', 'spring_salt', 'bamboo_shoot', 'tofu'],
    dislike: ['rice', 'steamed_rice', 'category:gem', 'category:ore', 'category:mineral'],
    hate: ['tag:junk', 'mimic_brine'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'int.quince_house', 'kitchen.stove', 'up', 'cook'),
      s('9:30', 'kettlewick', 'square.noodle_stall', 'down', 'cook'),
      s('14:00', 'int.pantry', 'counter', 'down', 'serve'),
      s('16:00', 'kettlewick', 'square.noodle_stall', 'down', 'cook'),
      s('20:00', 'kettlewick', 'square.bench.3', 'left', 'gossip'),
      s('21:00', 'int.quince_house', 'maribel.seat', 'up', 'eat'),
      s('23:00', 'int.quince_house', 'maribel.bed', 'down', 'sleep'),
    ]),
    // Wednesday the cart is shut. She goes to the inn "to help" Berto, which is mostly stealing technique.
    plan('wednesday', { dayOfWeek: WED }, P.special, [
      s('7:00', 'int.quince_house', 'maribel.seat', 'up', 'eat'),
      s('9:00', 'int.fishmonger', 'counter.front', 'up', 'shop'),
      s('10:00', 'paddies', 'farmstead.porch', 'up', 'shop'),
      s('12:00', 'int.inn', 'kitchen.prep', 'up', 'cook'),
      s('16:00', 'steamrest', 'footbath', 'down', 'sit'),
      s('18:00', 'int.archive', 'desk.front', 'up', 'deliver'),
      s('19:30', 'kettlewick', 'bridge.middle.2', 'down', 'gossip'),
      s('22:00', 'int.quince_house', 'maribel.bed', 'down', 'sleep'),
    ]),
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('7:00', 'int.quince_house', 'kitchen.stove', 'up', 'cook'),
      s('10:00', 'kettlewick', 'square.noodle_stall', 'down', 'cook'),
      s('14:30', 'kettlewick', 'school.tree.3', 'down', 'play'),
      s('16:00', 'kettlewick', 'square.noodle_stall', 'down', 'cook'),
      s('20:00', 'int.quince_house', 'maribel.seat', 'up', 'eat'),
      s('22:30', 'int.quince_house', 'maribel.bed', 'down', 'sleep'),
    ]),
    // Rain: the cart rolls under the pantry awning. The queue gets wetter and longer.
    plan('rain', { ...WET, dayOfWeek: except(WED) }, P.weather, [
      s('6:00', 'int.quince_house', 'kitchen.stove', 'up', 'cook'),
      s('9:30', 'kettlewick', 'pantry.awning', 'down', 'cook'),
      s('14:00', 'int.pantry', 'counter', 'down', 'serve'),
      s('16:00', 'kettlewick', 'pantry.awning', 'down', 'cook'),
      s('20:00', 'int.quince_house', 'maribel.seat', 'up', 'eat'),
      s('22:30', 'int.quince_house', 'maribel.bed', 'down', 'sleep'),
    ]),
    // Snow: hot buns sell faster than she can steam them; she skips the pantry shift.
    plan('snow', { ...SNOW, dayOfWeek: except(WED) }, P.weather, [
      s('6:00', 'int.quince_house', 'kitchen.stove', 'up', 'cook'),
      s('9:00', 'kettlewick', 'square.noodle_stall', 'down', 'cook'),
      s('19:00', 'int.smithy', 'hearth.bench.3', 'up', 'warm'),
      s('20:00', 'int.quince_house', 'maribel.seat', 'up', 'eat'),
      s('22:30', 'int.quince_house', 'maribel.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
