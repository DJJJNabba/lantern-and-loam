import type { NpcDef } from '@/core/schema';
import { plan, s, P, TUE, THU, SAT, SUN, WET, SNOW, except } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Ilka)
 * love:    a perfectly square-cut stone block, hardwood (chestnut/cedar planks), pork-and-chive buns, aged goat cheese
 * like:    stone, clay, iron nails, hearty soups, black tea, persimmon
 * dislike: anything flimsy or decorative-only, glass trinkets, white tea ("drinking hot water and good intentions")
 * hate:    rotten wood, moss she has to scrape off, crumbly cheap brick
 */
export default {
  id: 'ilka',
  name: 'Ilka',
  fullName: 'Ilka Brandt',
  role: 'Carpenter and terrace mason',
  age: 'adult',
  birthday: { season: 'spring', day: 19 },
  romanceable: true,
  home: { map: 'int.brandt_house', spot: 'ilka.bed' },
  shop: 'carpentry',
  look: {
    body: 'broad',
    skin: 'skin3',
    hair: { style: 'one thick braid down the back, tucked into the collar while working', color: 'straw' },
    face: ['sunburnt nose and cheeks', 'square jaw', 'a pale nick of a scar on the chin'],
    outfit: { top: 'rust clay-red work smock under a stiff leather mason\'s apron', bottom: 'stone-dust grey trousers, laced boots', colors: ['clay', 'stone', 'indigo'] },
    hat: 'rolled indigo headscarf',
    accessories: ['big wooden carpenter\'s square slung through her belt like a sword', 'chalk line reel'],
    notes: 'Strong, planted stance, feet apart. Silhouette = the L of the carpenter\'s square sticking out behind her hip. Neutral portrait: appraising squint. Happy: one-sided grin. Blush: she frowns hard and looks at a wall instead.',
  },
  bio: 'Ilka Brandt can tell a good wall from a bad one at a hundred paces and a good person from a bad one rather faster. She learned dry-stone work from her grandfather Stellan and carpentry from her own stubbornness, and now she builds every coop, bridge and terrace wall on the Grandmother. She says she does not care about pretty, but every wall she raises hides one stone carved with a tiny bird. One terrace wall on Ninth Step Farm has never fallen down, and she knows exactly why.',
  traits: ['practical', 'proud', 'blunt', 'loyal', 'secretly artistic', 'workaholic'],
  relations: { stellan: 'grandfather and teacher', hale: 'stone-versus-iron feud', tobin: 'arm-wrestling rival', anselm: 'freeloading client', nessa: 'friend she worries about', posy: 'respects' },
  gifts: {
    love: ['hardwood', 'goat_cheese', 'cheese', 'kettle_buns', 'leek_egg_buns', 'relic_mason_mark_stone', 'relic_step_keystone'],
    like: ['stone', 'clay', 'tag:soup', 'black_tea', 'brewed_black_tea', 'persimmon', 'iron_bar', 'copper_bar', 'relic_plumb_bob', 'relic_mortar_trowel'],
    dislike: ['tag:decor', 'tag:tea.white', 'petal_garland', 'flag_ribbon'],
    hate: ['moss', 'moss_tuft', 'driftwood'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'int.brandt_house', 'ilka.seat', 'up', 'cook'),
      s('7:30', 'kettlewick', 'carpenter.yard', 'left', 'saw'),
      s('9:00', 'int.carpenter', 'counter', 'down', 'serve'),
      s('12:00', 'kettlewick', 'square.bench.1', 'down', 'eat'),
      s('13:00', 'int.carpenter', 'counter', 'down', 'serve'),
      s('17:00', 'int.carpenter', 'drafting.table', 'up', 'draw'),
      s('19:00', 'int.brandt_house', 'ilka.seat', 'up', 'eat'),
      s('20:30', 'int.brandt_house', 'ilka.chair', 'left', 'read'),
      s('22:30', 'int.brandt_house', 'ilka.bed', 'down', 'sleep'),
    ]),
    // Tuesday and Thursday afternoons she inspects the old terrace walls along the Switchback.
    plan('walls', { dayOfWeek: [TUE, THU] }, P.day, [
      s('6:00', 'int.brandt_house', 'ilka.seat', 'up', 'cook'),
      s('7:30', 'int.carpenter', 'workbench', 'up', 'saw'),
      s('9:00', 'int.carpenter', 'counter', 'down', 'serve'),
      s('13:00', 'terrace_road', 'switchback.wall', 'left', 'inspect'),
      s('15:30', 'terrace_road', 'switchback.bend.2', 'up', 'hammer'),
      s('17:30', 'int.carpenter', 'drafting.table', 'up', 'draw'),
      s('19:00', 'int.brandt_house', 'ilka.seat', 'up', 'eat'),
      s('22:30', 'int.brandt_house', 'ilka.bed', 'down', 'sleep'),
    ]),
    plan('saturday', { dayOfWeek: SAT }, P.day, [
      s('6:00', 'int.brandt_house', 'ilka.seat', 'up', 'cook'),
      s('8:00', 'kettlewick', 'carpenter.yard', 'left', 'saw'),
      s('9:00', 'int.carpenter', 'counter', 'down', 'serve'),
      s('13:00', 'paddies', 'dyke.path.3', 'up', 'hammer'),
      s('16:00', 'int.carpenter', 'counter', 'down', 'serve'),
      s('18:00', 'int.inn', 'dining.table.4', 'right', 'arm_wrestle'),
      s('22:30', 'int.brandt_house', 'ilka.bed', 'down', 'sleep'),
    ]),
    // Closed Sunday — she "doesn't work" by rebuilding something somewhere else.
    plan('sunday', { dayOfWeek: SUN }, P.special, [
      s('7:00', 'int.brandt_house', 'ilka.seat', 'up', 'cook'),
      s('9:00', 'kettlewick', 'square.bench.1', 'down', 'sit'),
      s('10:00', 'kettlewick', 'bridge.lower', 'down', 'inspect'),
      s('13:00', 'shrine_ruins', 'ruins.hall', 'up', 'inspect'),
      s('16:00', 'int.brandt_house', 'ilka.chair', 'left', 'carve'),
      s('19:00', 'int.brandt_house', 'ilka.seat', 'up', 'eat'),
      s('22:00', 'int.brandt_house', 'ilka.bed', 'down', 'sleep'),
    ]),
    plan('rain', { ...WET, dayOfWeek: except(SUN) }, P.weather, [
      s('6:00', 'int.brandt_house', 'ilka.seat', 'up', 'cook'),
      s('7:30', 'int.carpenter', 'workbench', 'up', 'saw'),
      s('9:00', 'int.carpenter', 'counter', 'down', 'serve'),
      s('12:00', 'int.carpenter', 'lumber.rack', 'up', 'eat'),
      s('13:00', 'int.carpenter', 'counter', 'down', 'serve'),
      s('17:00', 'int.carpenter', 'workbench', 'up', 'carve'),
      s('19:30', 'int.brandt_house', 'ilka.seat', 'up', 'eat'),
      s('22:30', 'int.brandt_house', 'ilka.bed', 'down', 'sleep'),
    ]),
    plan('snow', { ...SNOW, dayOfWeek: except(SUN) }, P.weather, [
      s('6:30', 'int.brandt_house', 'ilka.seat', 'up', 'cook'),
      s('8:00', 'kettlewick', 'bridge.middle', 'down', 'shovel'),
      s('9:00', 'int.carpenter', 'counter', 'down', 'serve'),
      s('13:00', 'int.carpenter', 'workbench', 'up', 'saw'),
      s('14:00', 'int.carpenter', 'counter', 'down', 'serve'),
      s('17:00', 'int.brandt_house', 'ilka.chair', 'left', 'carve'),
      s('22:00', 'int.brandt_house', 'ilka.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
