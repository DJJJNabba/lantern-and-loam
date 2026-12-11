import type { NpcDef } from '@/core/schema';
import { plan, s, P, TUE, FRI, SUN, WET, MIST, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Yew)
 * love:    incense, a hand-carved chess piece, plain steamed buns, snow herbs, beeswax candles
 * like:    green tea, rice, mushrooms, pine nuts, river stones, any lantern
 * dislike: meat dishes, rice wine, perfume-strong flowers
 * hate:    anything taken from the shrine ruins (relics: "put it back"), gold, gambling tokens
 */
export default {
  id: 'yew',
  name: 'Yew',
  fullName: 'Sister Yew',
  role: 'Keeper of the Lantern Shrine',
  age: 'adult',
  birthday: { season: 'winter', day: 15 },
  home: { map: 'int.shrine_hall', spot: 'yew.bed' },
  look: {
    body: 'average',
    skin: 'skin4',
    hair: { style: 'shaved close, a soft silver stubble', color: 'grey' },
    face: ['calm heavy-lidded eyes', 'laugh lines', 'a small ink mark of nine dots on the left wrist'],
    outfit: { top: 'paper-cream wrap robe under a vermilion lacquer-red sleeveless over-vest', bottom: 'wide paper-cream trousers, straw sandals', colors: ['paper', 'vermilion', 'straw'] },
    accessories: ['heavy straw rope sash with one small bronze bell', 'string of nine wooden beads', 'long shrine broom'],
    notes: 'Tall and unhurried. Silhouette = the thick rope sash knotted at the hip plus the broom she carries everywhere. Neutral portrait is a faint smile with eyes half-closed; angry portrait does not exist in her nature — use "surprised" for her chess losses (eyes wide, one hand on head).',
  },
  bio: 'Sister Yew sweeps the Lantern Shrine at dawn, reads the sky for the village at seven, and loses at chess to anyone who will sit down with her. She left the forge and a small son twenty years ago to keep a shrine whose spirits had stopped answering, and she has kept it faithfully in that silence ever since. She is serene in almost everything, except the board, where she plays with reckless joy and no skill at all.',
  traits: ['serene', 'gently blunt', 'reckless at games', 'faithful', 'carries an old guilt', 'curious'],
  relations: { hale: 'former husband', tobin: 'son', oriel: 'chess opponent', sable: 'confidante', lune: 'friend', posy: 'friend' },
  gifts: {
    love: ['incense', 'cedar_balm', 'steamed_rice', 'frostcress', 'lantern_candle_cluster', 'tallow_candle', 'hushberry_cordial'],
    like: ['green_tea', 'brewed_green_tea', 'tag:rice', 'tag:mushroom', 'pine_nut', 'tag:lantern', 'mistblossom_petal', 'nine_dot_cutout', 'nine_dot_honey_cakes', 'hushberry'],
    dislike: ['kettle_buns', 'tag:wine', 'jasmine', 'tag:grilled'],
    hate: ['relic_offering_cup', 'gold_bar', 'gold_ore'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'shrine_ruins', 'courtyard', 'down', 'sweep'),
      s('6:40', 'kettlewick', 'square.crane', 'up', 'read_sky'),
      s('8:00', 'kettlewick', 'square.board', 'up', 'post_notice'),
      s('9:00', 'shrine_ruins', 'shrine.steps', 'down', 'sweep'),
      s('12:00', 'int.shrine_hall', 'meditation.mat', 'up', 'pray'),
      s('15:00', 'shrine_ruins', 'inscription.wall', 'up', 'tend'),
      s('18:30', 'int.shrine_hall', 'altar', 'up', 'light_candles'),
      s('21:00', 'int.shrine_hall', 'yew.bed', 'down', 'sleep'),
    ]),
    // Friday: chess with Tobin. Tuesday: chess with Oriel in the elder hall. She loses both.
    plan('friday', { dayOfWeek: FRI }, P.day, [
      s('6:00', 'shrine_ruins', 'courtyard', 'down', 'sweep'),
      s('6:40', 'kettlewick', 'square.crane', 'up', 'read_sky'),
      s('8:30', 'shrine_ruins', 'shrine.steps', 'down', 'sweep'),
      s('11:00', 'int.shrine_hall', 'meditation.mat', 'up', 'pray'),
      s('13:00', 'shrine_ruins', 'stone_table', 'down', 'play_chess'),
      s('16:30', 'shrine_ruins', 'shrine.bell', 'up', 'tend'),
      s('18:30', 'int.shrine_hall', 'altar', 'up', 'light_candles'),
      s('21:00', 'int.shrine_hall', 'yew.bed', 'down', 'sleep'),
    ]),
    plan('tuesday', { dayOfWeek: TUE }, P.day, [
      s('6:00', 'shrine_ruins', 'courtyard', 'down', 'sweep'),
      s('6:40', 'kettlewick', 'square.crane', 'up', 'read_sky'),
      s('8:00', 'int.elder_hall', 'chess.seat.2', 'left', 'play_chess'),
      s('11:00', 'kettlewick', 'square.noodle_stool.3', 'up', 'eat'),
      s('12:30', 'shrine_ruins', 'shrine.steps', 'down', 'sweep'),
      s('15:00', 'int.shrine_hall', 'meditation.mat', 'up', 'pray'),
      s('18:30', 'int.shrine_hall', 'altar', 'up', 'light_candles'),
      s('21:00', 'int.shrine_hall', 'yew.bed', 'down', 'sleep'),
    ]),
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('6:00', 'shrine_ruins', 'courtyard', 'down', 'sweep'),
      s('6:40', 'kettlewick', 'square.crane', 'up', 'read_sky'),
      s('8:00', 'terrace_road', 'shrine.roadside', 'up', 'tend'),
      s('10:00', 'shrine_ruins', 'shrine.steps', 'down', 'bless'),
      s('14:00', 'int.wick_cottage', 'tea.table', 'up', 'drink_tea'),
      s('17:00', 'int.shrine_hall', 'altar', 'up', 'light_candles'),
      s('21:00', 'int.shrine_hall', 'yew.bed', 'down', 'sleep'),
    ]),
    plan('rain', WET, P.weather, [
      s('6:00', 'int.shrine_hall', 'altar', 'up', 'pray'),
      s('6:40', 'kettlewick', 'square.crane', 'up', 'read_sky'),
      s('8:00', 'int.shrine_hall', 'meditation.mat', 'up', 'pray'),
      s('12:00', 'int.shrine_hall', 'altar', 'up', 'tend'),
      s('15:00', 'int.shrine_hall', 'meditation.mat', 'up', 'read'),
      s('18:30', 'int.shrine_hall', 'altar', 'up', 'light_candles'),
      s('21:00', 'int.shrine_hall', 'yew.bed', 'down', 'sleep'),
    ]),
    // Mist: she waits on the shrine steps, where Sable sometimes comes to sit beside her.
    plan('mist', MIST, P.weather, [
      s('6:00', 'shrine_ruins', 'courtyard', 'down', 'sweep'),
      s('6:40', 'kettlewick', 'square.crane', 'up', 'read_sky'),
      s('8:00', 'shrine_ruins', 'shrine.steps', 'down', 'sit'),
      s('12:00', 'shrine_ruins', 'inscription.wall', 'up', 'read'),
      s('15:00', 'shrine_ruins', 'shrine.steps', 'down', 'sit'),
      s('18:30', 'int.shrine_hall', 'altar', 'up', 'light_candles'),
      s('21:00', 'int.shrine_hall', 'yew.bed', 'down', 'sleep'),
    ]),
    plan('snow', SNOW, P.weather, [
      s('6:00', 'shrine_ruins', 'shrine.steps', 'down', 'sweep'),
      s('7:00', 'kettlewick', 'square.crane', 'up', 'read_sky'),
      s('8:30', 'int.smithy', 'hearth.bench.1', 'up', 'warm'),
      s('9:30', 'shrine_ruins', 'courtyard', 'down', 'sweep'),
      s('12:00', 'int.shrine_hall', 'meditation.mat', 'up', 'pray'),
      s('17:30', 'int.shrine_hall', 'altar', 'up', 'light_candles'),
      s('21:00', 'int.shrine_hall', 'yew.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
