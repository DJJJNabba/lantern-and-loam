import type { NpcDef } from '@/core/schema';
import { plan, s, P, TUE, SUN, WET, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Garrick)
 * love:    a relic from below floor 30 (he goes quiet), moonsteel or embershard, strong rice wine, spicy stew, a lamp wick
 * like:    any ore, gem or mineral, smoked meat, hard cheese, tobacco-free "delver's herb" pouch, candles
 * dislike: vegetables, tea "with flowers in it", anything Doc Maren would recommend
 * hate:    an unlit/broken lantern (he flinches), mosslings' moss, cave fish ("they've no eyes, it's not right")
 */
export default {
  id: 'garrick',
  name: 'Garrick',
  fullName: 'Old Garrick Stonehand',
  role: "Retired delver; keeper of the Delvers' Lodge",
  age: 'elder',
  birthday: { season: 'winter', day: 6 },
  home: { map: 'int.lodge', spot: 'garrick.bed' },
  shop: 'lodge',
  look: {
    body: 'elder',
    skin: 'skin3',
    hair: { style: 'wild white hair under a helmet; long white beard tucked into his belt', color: 'white' },
    face: ['left eye milky-white', 'nose like a knuckle', 'deep laugh lines', 'beard tucked into belt'],
    outfit: { top: 'battered slate-grey delver\'s coat with copper buckles and patched elbows', bottom: 'heavy earth-brown trousers, iron-toed boots', colors: ['slate', 'copper', 'earth'] },
    hat: 'dented iron delver\'s helmet with a brass lamp on the front (unlit by day, lit at night)',
    accessories: ['short-hafted walking pick used as a cane', 'ring of old waypoint tokens on his belt'],
    notes: 'Broad but bent; was once enormous. Silhouette = the helmet lamp + the beard hooked into his belt + walking pick. His helmet lamp is lit (amber emissive) after dusk ALWAYS — he never lets it go dark. Neutral portrait: storytelling, one hand up. Sad: helmet off, looking at it.',
  },
  bio: 'Old Garrick Stonehand went down the Hollow Stair more times than anyone living, and he will tell you about every trip, with more floors and bigger monsters each time. He keeps the Delvers\' Lodge at the mine mouth, sells blades and charms to anyone foolish enough to follow, and dispenses advice nobody asked for. His tallest tale is of a badger the size of a house, deep in the mountain\'s heart, who looked at him and let him go. That one is true. He sleeps with his helmet lamp lit and has not been below the Lodge cellar in eleven years.',
  traits: ['storyteller', 'boastful', 'warm', 'brave once', 'afraid of the dark now', 'loyal'],
  relations: { hale: 'old friend', stellan: 'tall-tale rival', pim: 'devoted listener', dorian: 'tries to fact-check him', kesh: 'believes him', fen: 'knows their secret', maren: 'nagging healer' },
  gifts: {
    love: ['rice_wine', 'clear_rice_wine', 'ember_pot', 'embershard', 'moonsteel_bar', 'dream_lantern_wick', 'lamp_oil', 'relic_chime_string'],
    like: ['category:ore', 'category:bar', 'tag:cured', 'goat_cheese', 'cheese', 'tallow_candle', 'lantern_candle_cluster', 'delvers_loaf', 'ember_noodles', 'chili_paste', 'hot_toasted_nuts'],
    dislike: ['tag:vegetable', 'tag:infusion', 'chrysanthemum_white_tea', 'jasmine_green_tea', 'wardwort_salve'],
    hate: ['moss_tuft', 'tag:water.cave', 'soggy_lantern_paper'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:30', 'int.lodge', 'hearth.chair', 'left', 'drink_tea'),
      s('8:00', 'int.lodge', 'counter', 'down', 'serve'),
      s('12:00', 'hollow_stair', 'lodge.porch.chair', 'down', 'tell_tales'),
      s('14:00', 'int.lodge', 'counter', 'down', 'serve'),
      s('17:30', 'hollow_stair', 'mine.mouth.edge', 'up', 'stand'),
      s('18:30', 'hollow_stair', 'lodge.porch.chair', 'down', 'tell_tales'),
      s('21:30', 'int.lodge', 'map.wall', 'up', 'read'),
      s('23:00', 'int.lodge', 'garrick.bed', 'down', 'sleep'),
    ]),
    // Tuesday: Doc Maren's visit. He hides behind the counter until 11, then grumbles by the fire.
    plan('tuesday', { dayOfWeek: TUE }, P.day, [
      s('6:30', 'int.lodge', 'hearth.chair', 'left', 'drink_tea'),
      s('8:00', 'int.lodge', 'counter', 'down', 'serve'),
      s('11:00', 'int.lodge', 'hearth.chair', 'left', 'grumble'),
      s('13:00', 'int.lodge', 'counter', 'down', 'serve'),
      s('17:30', 'hollow_stair', 'mine.mouth.edge', 'up', 'stand'),
      s('18:30', 'hollow_stair', 'lodge.porch.chair', 'down', 'tell_tales'),
      s('23:00', 'int.lodge', 'garrick.bed', 'down', 'sleep'),
    ]),
    // Sunday: lunch with Hale, then down to the square to out-lie Stellan.
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('7:00', 'int.lodge', 'hearth.chair', 'left', 'drink_tea'),
      s('9:00', 'int.lodge', 'counter', 'down', 'serve'),
      s('13:00', 'int.lodge', 'table.2', 'right', 'eat'),
      s('15:30', 'kettlewick', 'square.bench.2', 'down', 'tell_tales'),
      s('18:00', 'kettlewick', 'square.noodle_stool.2', 'up', 'eat'),
      s('19:30', 'hollow_stair', 'lodge.porch.chair', 'down', 'tell_tales'),
      s('23:00', 'int.lodge', 'garrick.bed', 'down', 'sleep'),
    ]),
    plan('rain', WET, P.weather, [
      s('6:30', 'int.lodge', 'hearth.chair', 'left', 'drink_tea'),
      s('8:00', 'int.lodge', 'counter', 'down', 'serve'),
      s('12:00', 'int.lodge', 'table.1', 'down', 'eat'),
      s('13:00', 'int.lodge', 'counter', 'down', 'serve'),
      s('17:30', 'int.lodge', 'map.wall', 'up', 'read'),
      s('19:00', 'int.lodge', 'hearth.chair', 'left', 'tell_tales'),
      s('23:00', 'int.lodge', 'garrick.bed', 'down', 'sleep'),
    ]),
    plan('snow', SNOW, P.weather, [
      s('7:00', 'int.lodge', 'hearth.chair', 'left', 'drink_tea'),
      s('8:30', 'int.lodge', 'counter', 'down', 'serve'),
      s('12:00', 'int.lodge', 'hearth.chair', 'left', 'eat'),
      s('13:00', 'int.lodge', 'counter', 'down', 'serve'),
      s('17:00', 'int.lodge', 'hearth.chair', 'left', 'tell_tales'),
      s('22:30', 'int.lodge', 'garrick.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
