import type { NpcDef } from '@/core/schema';
import { plan, s, P, WED, FRI, SUN, WET, SNOW, except } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Tobin)
 * love:    copper bar, a finished wind chime of any kind, spicy noodle soup, honey-glazed buns, a moonsteel scrap
 * like:    any ore or metal bar, beeswax, roasted chestnuts, grilled fish, goat cheese
 * dislike: delicate flowers ("I'll crush it"), plain white tea, paper goods
 * hate:    slag and stone rubble ("that's what I throw OUT"), pickled anything, silk
 */
export default {
  id: 'tobin',
  name: 'Tobin',
  fullName: 'Tobin Hask',
  role: "The smith's son, who would rather cast bells",
  age: 'adult',
  birthday: { season: 'summer', day: 2 },
  romanceable: true,
  home: { map: 'int.hask_house', spot: 'tobin.bed' },
  look: {
    body: 'broad',
    skin: 'skin4',
    hair: { style: 'short tight curls pushed back under a knotted scorched bandana', color: 'black-blue' },
    face: ['wide grin, gap between front teeth', 'soot smudge on one cheek', 'thick eyebrows'],
    outfit: { top: 'sleeveless ember-red undershirt under a burn-pocked leather apron', bottom: 'iron-grey work trousers, heavy boots', colors: ['wood', 'ember', 'iron'] },
    hat: 'knotted bandana (indigo, scorched)',
    accessories: ['three little brass bells tied to his apron strings', 'tongs in his back pocket'],
    notes: 'Tallest adult in the cast. Silhouette = huge shoulders and the little bells hanging off the apron strings (they swing in his walk cycle). Neutral portrait already half-smiling; happy portrait is a full laugh with eyes shut. Blush: he rubs the back of his neck (hand in frame).',
  },
  bio: 'Tobin Hask was born in the forge and expected to die in it, like his father and his father\'s father. He is very good with a hammer and better with a ladle of molten bronze, and every eave in Kettlewick rings with his chimes. He laughs louder than anyone on the mountain, mostly so that nobody notices when he goes quiet. The shrine bell has been cracked for twenty years and he has drawn its replacement a hundred times.',
  traits: ['loud', 'warm', 'musical', 'avoids hard conversations', 'generous', 'stubborn'],
  relations: { hale: 'father', yew: 'mother', pim: 'adoring shadow', lune: 'best friend', ilka: 'arm-wrestling rival', wren: 'old crush', garrick: 'ore supplier' },
  gifts: {
    love: ['copper_bar', 'yard_wind_chime', 'ember_noodles', 'honeycomb_pastries', 'moonsteel_bar', 'bellstone', 'bell_shard'],
    like: ['category:bar', 'category:ore', 'wild_honey', 'sweet_chestnut', 'hot_toasted_nuts', 'tag:grilled', 'goat_cheese', 'cheese', 'chili_paste', 'kettle_buns', 'coal'],
    dislike: ['category:flower', 'bark_paper', 'tag:tea.white', 'petal_garland'],
    hate: ['slag_bead', 'tag:pickle', 'tag:silk'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'int.hask_house', 'tobin.seat', 'up', 'eat'),
      s('7:30', 'int.smithy', 'forge.bellows', 'up', 'tend'),
      s('8:30', 'int.smithy', 'anvil.2', 'left', 'hammer'),
      s('12:00', 'kettlewick', 'square.noodle_stool.1', 'up', 'eat'),
      s('13:00', 'int.smithy', 'anvil.2', 'left', 'hammer'),
      s('17:00', 'kettlewick', 'forge.yard', 'down', 'cast'),
      s('19:00', 'kettlewick', 'chime.post', 'up', 'hang_chimes'),
      s('20:30', 'int.inn', 'dining.table.2', 'left', 'eat'),
      s('23:00', 'int.hask_house', 'tobin.bed', 'down', 'sleep'),
    ]),
    // Forge is closed on Friday: the casting pit all morning, then chess with his mother at the shrine after noon (she loses).
    plan('friday', { dayOfWeek: FRI }, P.day, [
      s('6:00', 'int.hask_house', 'tobin.workbench', 'up', 'carve'),
      s('8:30', 'kettlewick', 'forge.yard', 'down', 'cast'),
      s('12:30', 'shrine_ruins', 'shrine.bell', 'up', 'inspect'),
      s('13:00', 'shrine_ruins', 'stone_table.2', 'up', 'play_chess'),
      s('17:30', 'kettlewick', 'square.bench.2', 'down', 'chat'),
      s('19:00', 'kettlewick', 'chime.post', 'up', 'hang_chimes'),
      s('21:00', 'int.hask_house', 'tobin.workbench', 'up', 'carve'),
      s('23:30', 'int.hask_house', 'tobin.bed', 'down', 'sleep'),
    ]),
    // Wednesday nights he walks part of the lantern round with Lune.
    plan('wednesday', { dayOfWeek: WED }, P.day, [
      s('6:00', 'int.hask_house', 'tobin.seat', 'up', 'eat'),
      s('7:30', 'int.smithy', 'anvil.2', 'left', 'hammer'),
      s('12:00', 'int.hask_house', 'tobin.seat', 'up', 'eat'),
      s('13:00', 'int.smithy', 'anvil.2', 'left', 'hammer'),
      s('17:30', 'kettlewick', 'lamp_loft.door', 'down', 'wait'),
      s('19:00', 'kettlewick', 'bridge.middle', 'up', 'walk'),
      s('20:00', 'terrace_road', 'switchback.bend.1', 'down', 'stand'),
      s('22:00', 'int.hask_house', 'tobin.bed', 'down', 'sleep'),
    ]),
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('7:00', 'int.hask_house', 'tobin.seat', 'up', 'eat'),
      s('9:00', 'hollow_stair', 'lodge.porch', 'left', 'chat'),
      s('11:00', 'hollow_stair', 'mine.mouth.edge', 'up', 'inspect'), // qa-town: mine.mouth is the depths door warp tile
      s('14:00', 'kettlewick', 'forge.yard', 'down', 'cast'),
      s('18:00', 'kettlewick', 'square.center.2', 'down', 'play'),
      s('20:00', 'int.inn', 'dining.table.2', 'left', 'eat'),
      s('23:00', 'int.hask_house', 'tobin.bed', 'down', 'sleep'),
    ]),
    plan('rain', { ...WET, dayOfWeek: except(FRI) }, P.weather, [
      s('6:00', 'int.hask_house', 'tobin.seat', 'up', 'eat'),
      s('7:30', 'int.smithy', 'anvil.2', 'left', 'hammer'),
      s('12:00', 'int.pantry', 'shelves', 'up', 'shop'),
      s('13:00', 'int.smithy', 'quench.trough', 'up', 'work'),
      s('17:00', 'int.hask_house', 'tobin.workbench', 'up', 'carve'),
      s('20:00', 'int.hask_house', 'tobin.seat', 'up', 'eat'),
      s('22:30', 'int.hask_house', 'tobin.bed', 'down', 'sleep'),
    ]),
    // Snow: he clears the square with a shovel before work, unasked, every time.
    plan('snow', { ...SNOW, dayOfWeek: except(FRI) }, P.weather, [
      s('6:00', 'kettlewick', 'square.center', 'down', 'shovel'),
      s('8:00', 'int.smithy', 'forge.bellows', 'up', 'tend'),
      s('9:00', 'int.smithy', 'anvil.2', 'left', 'hammer'),
      s('13:00', 'int.smithy', 'forge.bellows', 'up', 'warm'),
      s('17:00', 'kettlewick', 'forge.yard', 'down', 'cast'),
      s('19:30', 'int.inn', 'dining.table.2', 'left', 'eat'),
      s('22:30', 'int.hask_house', 'tobin.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
