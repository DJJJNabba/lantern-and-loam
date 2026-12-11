import type { NpcDef } from '@/core/schema';
import { plan, s, P, TUE, SAT, SUN, WET, SNOW, except } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Odessa)
 * love:    a well-made basket or storage chest, plum preserves, black tea with milk, a letter from Tam (quest item)
 * like:    anything she could sell (fine-quality produce), eggs, honey, soy sauce, beeswax, paper
 * dislike: clutter, novelty trinkets, things that need dusting, raw ore
 * hate:    anything spoiled ("that's a loss, not a gift"), counterfeit chimes, slugs
 */
export default {
  id: 'odessa',
  name: 'Odessa',
  fullName: 'Odessa Quince',
  role: 'Keeper of the Quince Pantry and the post counter',
  age: 'adult',
  birthday: { season: 'autumn', day: 10 },
  home: { map: 'int.quince_house', spot: 'odessa.bed' },
  shop: 'pantry',
  look: {
    body: 'average',
    skin: 'skin3',
    hair: { style: 'tight practical bun, chestnut going grey at the temples, a pencil through it', color: 'chestnut' },
    face: ['reading glasses on a chain', 'firm mouth', 'tired kind eyes'],
    outfit: { top: 'indigo shop coat with straw-brass buttons and paper-cream cuffs', bottom: 'long earth-brown skirt, sensible shoes', colors: ['indigo', 'straw', 'paper'] },
    accessories: ['ledger tucked under one arm', 'ring of storeroom keys at the waist'],
    notes: 'Medium height, brisk walk (slightly faster walk cycle). Silhouette = ledger under arm + glasses chain looping at the chest. Neutral portrait: glasses on, assessing. Happy: glasses pushed up into hair. Sad: glasses off, rubbing the bridge of her nose.',
  },
  bio: 'Odessa Quince runs the Quince Pantry, the village post counter, and very nearly everything else. She counts change aloud, keeps the shelves in alphabetical order and announces "policy" whenever she is about to do something kind. Her husband Tam works the lowland barges and comes home each Long Night; her daughter Maribel runs the noodle cart and her son Pim runs riot. Her ledgers are immaculate and deep in the red, because half the village has been buying on credit she has never once asked them to repay.',
  traits: ['brisk', 'kind', 'organised', 'proud', 'worried', 'secretly soft-hearted'],
  relations: { maribel: 'daughter', pim: 'son', thessaly: 'best friend', oriel: 'budget sparring partner', fen: 'haggling friend', nessa: 'post-counter colleague' },
  gifts: {
    love: ['chest', 'furn_basket', 'furn_step_chest', 'preserves', 'brewed_black_tea', 'tam_letter', 'persimmon_cake'],
    like: ['category:crop', 'tag:egg', 'tag:honey', 'soy_sauce', 'miso', 'bark_paper', 'tallow_candle', 'rice_flour', 'buckwheat_flour'],
    dislike: ['tag:decor', 'category:ore', 'furn_globe', 'furn_bonsai_maple'],
    hate: ['tag:junk', 'mimic_brine', 'stream_snail', 'paddy_snail'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'int.quince_house', 'ledger.desk', 'up', 'write'),
      s('7:30', 'int.pantry', 'storeroom', 'up', 'tidy'),
      s('9:00', 'int.pantry', 'counter', 'down', 'serve'),
      s('14:00', 'int.pantry', 'post.counter', 'down', 'sort_mail'),
      s('16:00', 'int.pantry', 'counter', 'down', 'serve'),
      s('17:30', 'kettlewick', 'square.board', 'up', 'read'),
      s('19:00', 'int.quince_house', 'odessa.seat', 'up', 'eat'),
      s('21:00', 'int.quince_house', 'ledger.desk', 'up', 'write'),
      s('23:00', 'int.quince_house', 'odessa.bed', 'down', 'sleep'),
    ]),
    // Fen's cart days: she is at the cart at seven to buy before anyone else can.
    plan('fen_days', { dayOfWeek: [TUE, SAT] }, P.day, [
      s('6:00', 'int.quince_house', 'ledger.desk', 'up', 'write'),
      s('8:00', 'terrace_road', 'fen.cart.browse.1', 'up', 'haggle'),
      s('9:00', 'int.pantry', 'counter', 'down', 'serve'),
      s('14:00', 'int.pantry', 'post.counter', 'down', 'sort_mail'),
      s('16:00', 'int.pantry', 'counter', 'down', 'serve'),
      s('19:00', 'int.quince_house', 'odessa.seat', 'up', 'eat'),
      s('21:00', 'int.quince_house', 'ledger.desk', 'up', 'write'),
      s('23:00', 'int.quince_house', 'odessa.bed', 'down', 'sleep'),
    ]),
    // Closed Sunday: budget argument with the reeve, then tea with Thessaly.
    plan('sunday', { dayOfWeek: SUN }, P.special, [
      s('7:00', 'int.quince_house', 'kitchen.counter', 'up', 'cook'),
      s('10:00', 'int.elder_hall', 'reeve.desk.front', 'up', 'argue'),
      s('12:00', 'kettlewick', 'square.bench.3', 'left', 'sit'),
      s('14:00', 'int.fishmonger', 'kitchen.table', 'left', 'drink_tea'),
      s('16:00', 'int.pantry', 'storeroom', 'up', 'count_stock'),
      s('19:00', 'int.quince_house', 'odessa.seat', 'up', 'eat'),
      s('22:30', 'int.quince_house', 'odessa.bed', 'down', 'sleep'),
    ]),
    plan('rain', { ...WET, dayOfWeek: except(SUN) }, P.weather, [
      s('6:00', 'int.quince_house', 'ledger.desk', 'up', 'write'),
      s('7:30', 'int.pantry', 'storeroom', 'up', 'tidy'),
      s('9:00', 'int.pantry', 'counter', 'down', 'serve'),
      s('14:00', 'int.pantry', 'post.counter', 'down', 'sort_mail'),
      s('16:00', 'int.pantry', 'counter', 'down', 'serve'),
      s('18:00', 'int.quince_house', 'odessa.seat', 'up', 'eat'),
      s('21:00', 'int.quince_house', 'ledger.desk', 'up', 'write'),
      s('23:00', 'int.quince_house', 'odessa.bed', 'down', 'sleep'),
    ]),
    plan('snow', { ...SNOW, dayOfWeek: except(SUN) }, P.weather, [
      s('6:30', 'int.quince_house', 'kitchen.counter', 'up', 'cook'),
      s('8:30', 'kettlewick', 'pantry.door', 'down', 'sweep'),
      s('9:00', 'int.pantry', 'counter', 'down', 'serve'),
      s('14:00', 'int.pantry', 'post.counter', 'down', 'sort_mail'),
      s('16:00', 'int.pantry', 'counter', 'down', 'serve'),
      s('18:00', 'int.quince_house', 'odessa.seat', 'up', 'eat'),
      s('22:30', 'int.quince_house', 'odessa.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
