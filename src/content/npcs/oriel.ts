import type { NpcDef } from '@/core/schema';
import { plan, s, P, TUE, SUN, SCHOOL_DAYS, WET, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Oriel)
 * love:    an old relic from the terrace-builders, aged dark brick tea, chestnut cakes, a lore text he hasn't read
 * like:    good tea, rice wine (one cup), plum preserves, ink and paper, candles
 * dislike: noise-makers (Tobin's chimes "at a respectful distance"), raw ore, fried food
 * hate:    anything taken from the lantern sites without leave, gambling tokens, cheap incense
 */
export default {
  id: 'oriel',
  name: 'Oriel',
  fullName: 'Elder Oriel Thane',
  role: 'Village reeve and keeper of rites',
  age: 'elder',
  birthday: { season: 'spring', day: 16 },
  home: { map: 'int.thane_house', spot: 'oriel.bed' },
  look: {
    body: 'elder',
    skin: 'skin5',
    hair: { style: 'close-cropped white hair, neat short white beard', color: 'white' },
    face: ['deep-set wry eyes', 'long lines beside the mouth', 'one eyebrow permanently a little raised'],
    outfit: { top: 'long indigo jacket with a vermilion knotted cord of office across the chest', bottom: 'plum ankle robe beneath, felt boots', colors: ['indigo', 'vermilion', 'plum'] },
    hat: 'flat broad-brimmed reeve\'s hat (indigo) worn on official days',
    accessories: ['tall staff with a tiny bronze bell at the top (Tobin made it)', 'reeve\'s seal on a cord'],
    notes: 'Tall and slightly stooped, moves slowly and deliberately. Silhouette = staff taller than him + broad flat hat. Neutral portrait: dignified, mouth about to say something dry. Happy: a slow full smile. Sad: looking down, hat brim shading his eyes.',
  },
  bio: 'Elder Oriel Thane has been reeve of Kettlewick for thirty-four years, long enough to have presided over both its best harvests and its darkest winters. He keeps the rites, the records and the peace, and he punctures his own dignity before anyone else can. He is raising his granddaughter Juno, who corrects his insect facts at dinner. He has never forgiven himself for the vote, sixteen years ago, that let the Craft lantern lapse when its old keeper died.',
  traits: ['dignified', 'wry', 'dutiful', 'guilt-ridden', 'patient', 'a little vain'],
  relations: { juno: 'granddaughter', posy: 'old flame', stellan: 'oldest friend', dorian: 'protégé', odessa: 'budget sparring partner', yew: 'chess opponent (he always wins)', ysolde: 'friend' },
  gifts: {
    love: ['tag:relic', 'dark_brick_tea', 'brewed_dark_brick_tea', 'chestnut_rice', 'candied_chestnuts', 'hill_mead', 'relic_bargain_tablet'],
    like: ['category:tea', 'tag:tea_drink', 'rice_wine', 'preserves', 'bark_paper', 'tallow_candle', 'lantern_candle_cluster', 'plum', 'tea_smoked_eggs'],
    dislike: ['yard_wind_chime', 'category:ore', 'tag:fritter', 'crisp_loaches'],
    hate: ['incense', 'relic_offering_cup', 'tag:junk'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'int.thane_house', 'study.desk', 'up', 'write'),
      s('7:30', 'int.thane_house', 'oriel.seat', 'up', 'eat'),
      s('8:30', 'int.elder_hall', 'reeve.desk', 'down', 'write'),
      s('12:00', 'kettlewick', 'square.bench.4', 'down', 'sit'),
      s('13:00', 'int.elder_hall', 'reeve.desk', 'down', 'write'),
      s('16:30', 'kettlewick', 'square.crane', 'up', 'inspect'),
      s('17:30', 'kettlewick', 'bridge.middle', 'down', 'walk'),
      s('19:00', 'int.thane_house', 'oriel.seat', 'up', 'eat'),
      s('21:30', 'int.thane_house', 'oriel.bed', 'down', 'sleep'),
    ]),
    // Weekdays he walks Juno to the school door first, as if by coincidence.
    plan('school_days', { dayOfWeek: SCHOOL_DAYS }, P.day, [
      s('6:00', 'int.thane_house', 'study.desk', 'up', 'write'),
      s('7:30', 'int.thane_house', 'oriel.seat', 'up', 'eat'),
      s('8:40', 'kettlewick', 'school.door', 'down', 'stand'),
      s('9:00', 'int.elder_hall', 'reeve.desk', 'down', 'write'),
      s('12:00', 'kettlewick', 'square.bench.4', 'down', 'sit'),
      s('13:00', 'int.elder_hall', 'reeve.desk', 'down', 'write'),
      s('16:30', 'kettlewick', 'square.crane', 'up', 'inspect'),
      s('19:00', 'int.thane_house', 'oriel.seat', 'up', 'eat'),
      s('21:30', 'int.thane_house', 'oriel.bed', 'down', 'sleep'),
    ]),
    // Tuesday chess with Sister Yew before work. He wins. He always wins.
    plan('tuesday', { dayOfWeek: TUE }, P.day + 1, [
      s('6:00', 'int.thane_house', 'study.desk', 'up', 'write'),
      s('7:30', 'int.elder_hall', 'chess.seat.1', 'right', 'play_chess'),
      s('11:00', 'int.elder_hall', 'reeve.desk', 'down', 'write'),
      s('12:30', 'kettlewick', 'square.bench.4', 'down', 'sit'),
      s('13:30', 'int.elder_hall', 'reeve.desk', 'down', 'write'),
      s('17:00', 'kettlewick', 'square.crane', 'up', 'inspect'),
      s('19:00', 'int.thane_house', 'oriel.seat', 'up', 'eat'),
      s('21:30', 'int.thane_house', 'oriel.bed', 'down', 'sleep'),
    ]),
    // Sunday: the budget with Odessa, chess with Stellan, then the shrine at dusk to "check on the rites".
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('7:00', 'int.thane_house', 'study.desk', 'up', 'write'),
      s('9:30', 'int.elder_hall', 'reeve.desk', 'down', 'write'),
      s('12:30', 'int.elder_hall', 'chess.seat.1', 'right', 'play_chess'),
      s('15:30', 'int.wick_cottage', 'guest.seat', 'left', 'drink_tea'),
      s('17:00', 'shrine_ruins', 'inscription.wall', 'up', 'read'),
      s('19:00', 'int.thane_house', 'oriel.seat', 'up', 'eat'),
      s('21:30', 'int.thane_house', 'oriel.bed', 'down', 'sleep'),
    ]),
    plan('rain', WET, P.weather, [
      s('6:00', 'int.thane_house', 'study.desk', 'up', 'write'),
      s('8:00', 'int.thane_house', 'oriel.seat', 'up', 'eat'),
      s('9:00', 'int.elder_hall', 'reeve.desk', 'down', 'write'),
      s('12:00', 'int.elder_hall', 'records.shelf.2', 'up', 'read'),
      s('14:00', 'int.elder_hall', 'reeve.desk', 'down', 'write'),
      s('18:00', 'int.thane_house', 'oriel.seat', 'up', 'eat'),
      s('21:30', 'int.thane_house', 'oriel.bed', 'down', 'sleep'),
    ]),
    plan('snow', SNOW, P.weather, [
      s('6:30', 'int.thane_house', 'study.desk', 'up', 'write'),
      s('8:30', 'int.thane_house', 'oriel.seat', 'up', 'eat'),
      s('9:30', 'int.elder_hall', 'reeve.desk', 'down', 'write'),
      s('13:00', 'int.smithy', 'hearth.bench.1', 'up', 'warm'),
      s('14:00', 'int.elder_hall', 'reeve.desk', 'down', 'write'),
      s('17:30', 'int.thane_house', 'oriel.seat', 'up', 'eat'),
      s('21:00', 'int.thane_house', 'oriel.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
