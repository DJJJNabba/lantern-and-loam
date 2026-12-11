import type { NpcDef } from '@/core/schema';
import { plan, s, P, TUE, THU, SAT, SUN, WET, SNOW, except } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Thessaly)
 * love:    a fish of superb+ quality, pickled radish, smoked eel-like tarn fish, a fresh oyster-mushroom fry, sea salt from Fen
 * like:    any fish, bait, rice wine, ginger, crabs/shellfish from the paddies
 * dislike: flowers ("they die and smell, same as fish, but nobody pays for them"), delicate pastries
 * hate:    farmed koi offered as food (scandalous), anything Berto cooked
 */
export default {
  id: 'thessaly',
  name: 'Thessaly',
  fullName: 'Thessaly Orlo',
  role: "Fishmonger of Orlo's Catch",
  age: 'adult',
  birthday: { season: 'summer', day: 21 },
  home: { map: 'int.fishmonger', spot: 'thessaly.bed' },
  shop: 'fishmonger',
  look: {
    body: 'broad',
    skin: 'skin5',
    hair: { style: 'short grey crop under a headscarf, one stubborn curl over the forehead', color: 'grey' },
    face: ['round cheeks', 'loud laugh lines', 'little bone fish-hook earrings'],
    outfit: { top: 'sleeves rolled to the shoulder, deep-blue oilskin bib apron to the shins', bottom: 'heavy rubbered boots', colors: ['deep', 'water', 'paper'] },
    hat: 'headscarf printed with a fish-scale pattern (water ramp)',
    accessories: ['fillet knife on a lanyard', 'tally slate'],
    notes: 'Short, round and solid. Silhouette = headscarf knot on top + long apron + arms crossed (default idle has crossed arms). Neutral portrait: about to haggle. Happy: open-mouthed laugh. Angry: pointing the fillet knife — playful, not menacing.',
  },
  bio: 'Thessaly Orlo has sold fish on the river steps for thirty-five years and can tell you the lake, the hour and the mood of the fisher from one look at a gill. She is loud, haggles for sport, and tells fish jokes she considers holy. She half-raised her nephew Kesh and still sends him home from Sunday supper with three days of leftovers. Every month she writes to her brother in the lowlands, and every month she signs the letter with Kesh\'s name.',
  traits: ['brash', 'funny', 'protective', 'nosy', 'sentimental', 'shrewd'],
  relations: { kesh: 'nephew', berto: 'sparring flirtation', odessa: 'best friend', maribel: 'fish customer', anselm: 'sells her paddy crabs', fen: 'buys their sea salt' },
  gifts: {
    love: ['pickles', 'spring_salt', 'glazed_eel_rice', 'butter_boletes', 'thunderhead_eel', 'needle_eel', 'ember_kraut'],
    like: ['category:fish', 'tag:bait', 'rice_wine', 'ginger', 'bank_crab', 'stone_crayfish', 'crayfish_pot', 'chili_bank_crab', 'fish_stock'],
    dislike: ['category:flower', 'tag:pastry', 'tag:cake', 'petal_garland'],
    hate: ['koi_scale', 'miso_noodle_soup', 'dumpling_broth'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'kettlewick', 'river.bank', 'down', 'check_traps'),
      s('7:30', 'int.fishmonger', 'ice.box', 'up', 'tend'),
      s('8:00', 'kettlewick', 'fishmonger.stall', 'down', 'serve'),
      s('12:30', 'int.fishmonger', 'kitchen.table', 'up', 'eat'),
      s('13:00', 'int.fishmonger', 'counter', 'down', 'serve'),
      s('17:00', 'kettlewick', 'river.steps', 'down', 'wash'),
      s('18:30', 'int.quince_house', 'guest.seat', 'up', 'chat'),
      s('20:00', 'int.fishmonger', 'kitchen.table', 'up', 'write'),
      s('22:00', 'int.fishmonger', 'thessaly.bed', 'down', 'sleep'),
    ]),
    // Tuesday and Saturday nights she goes to the inn to tell Berto his fish stew is a crime.
    plan('inn_nights', { dayOfWeek: [TUE, SAT] }, P.day, [
      s('6:00', 'kettlewick', 'river.bank', 'down', 'check_traps'),
      s('8:00', 'kettlewick', 'fishmonger.stall', 'down', 'serve'),
      s('12:30', 'int.fishmonger', 'kitchen.table', 'up', 'eat'),
      s('13:00', 'int.fishmonger', 'counter', 'down', 'serve'),
      s('17:00', 'kettlewick', 'river.steps', 'down', 'wash'),
      s('18:30', 'int.inn', 'dining.table.1', 'left', 'argue'),
      s('22:30', 'int.fishmonger', 'thessaly.bed', 'down', 'sleep'),
    ]),
    // Closed Thursday: she digs bait at the paddies, then visits Kesh "to check he is eating".
    plan('thursday', { dayOfWeek: THU }, P.special, [
      s('6:30', 'int.fishmonger', 'kitchen.table', 'up', 'eat'),
      s('8:00', 'paddies', 'paddy.south', 'down', 'dig_bait'),
      s('11:00', 'paddies', 'farmstead.porch', 'up', 'chat'),
      s('13:00', 'mirror_tarn', 'ferry_hut.bench', 'down', 'chat'),
      s('16:00', 'mirror_tarn', 'shore.reeds', 'up', 'fish'),
      s('19:00', 'int.fishmonger', 'kitchen.table', 'up', 'write'),
      s('22:00', 'int.fishmonger', 'thessaly.bed', 'down', 'sleep'),
    ]),
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('6:30', 'kettlewick', 'river.bank', 'down', 'check_traps'),
      s('8:00', 'kettlewick', 'fishmonger.stall', 'down', 'serve'),
      s('13:00', 'int.fishmonger', 'counter', 'down', 'serve'),
      s('16:00', 'int.fishmonger', 'kitchen.stove', 'up', 'cook'),
      s('18:00', 'int.fishmonger', 'kitchen.table', 'down', 'eat'),
      s('20:30', 'int.fishmonger', 'kitchen.table', 'up', 'write'),
      s('22:00', 'int.fishmonger', 'thessaly.bed', 'down', 'sleep'),
    ]),
    // Wet days she sells from inside, door wide open, shouting prices at the rain.
    plan('rain', { ...WET, dayOfWeek: except(THU) }, P.weather, [
      s('6:00', 'kettlewick', 'river.bank', 'down', 'check_traps'),
      s('7:30', 'int.fishmonger', 'ice.box', 'up', 'tend'),
      s('8:00', 'int.fishmonger', 'counter', 'down', 'serve'),
      s('12:30', 'int.fishmonger', 'tackle.wall', 'up', 'tidy'),
      s('13:00', 'int.fishmonger', 'counter', 'down', 'serve'),
      s('17:00', 'int.fishmonger', 'kitchen.table', 'up', 'write'),
      s('22:00', 'int.fishmonger', 'thessaly.bed', 'down', 'sleep'),
    ]),
    plan('snow', { ...SNOW, dayOfWeek: except(THU) }, P.weather, [
      s('7:00', 'int.fishmonger', 'ice.box', 'up', 'tend'),
      s('8:30', 'int.fishmonger', 'counter', 'down', 'serve'),
      s('12:30', 'int.fishmonger', 'kitchen.table', 'up', 'eat'),
      s('13:00', 'int.fishmonger', 'counter', 'down', 'serve'),
      s('16:30', 'int.pantry', 'counter.front', 'up', 'chat'),
      s('18:00', 'int.fishmonger', 'kitchen.table', 'up', 'write'),
      s('21:30', 'int.fishmonger', 'thessaly.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
