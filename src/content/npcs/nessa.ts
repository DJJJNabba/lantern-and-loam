import type { NpcDef } from '@/core/schema';
import { plan, s, P, MON, TUE, WED, THU, FRI, SAT, SUN, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Nessa)
 * love:    a map scroll or anything from "far away" (Fen's rarities), energy food for the road (rice balls, dried fruit),
 *          new boot laces / leather, a postcard-like painted lantern card from Lune
 * like:    snacks of any kind, tea in a flask, nuts, berries, rope, feathers
 * dislike: heavy things ("I carry enough"), flowers (they wilt in the satchel), anything that needs a vase
 * hate:    letters with no address (a long story), wet paper, slow food
 */
const round = (days: number[]) => ({ dayOfWeek: days });

export default {
  id: 'nessa',
  name: 'Nessa',
  fullName: 'Nessa Pike',
  role: 'Mountain courier',
  age: 'adult',
  birthday: { season: 'spring', day: 3 },
  home: { map: 'int.courier_loft', spot: 'nessa.bed' },
  look: {
    body: 'slim',
    skin: 'skin4',
    hair: { style: 'asymmetric: shaved short on the left, a long black sweep falling over the right eye', color: 'black-blue' },
    face: ['wind-chapped cheeks', 'sharp quick eyes', 'small scar on the knuckles'],
    outfit: { top: 'short indigo jacket with a vermilion courier\'s sash and a straw-brass post badge', bottom: 'earth-brown leggings, tall laced boots, wrapped calves', colors: ['indigo', 'vermilion', 'earth'] },
    accessories: ['oversized leather mail satchel stuffed to bursting', 'oilcloth rain cape rolled on the satchel strap'],
    notes: 'Lean, always mid-stride; use a faster walk cycle than anyone. Silhouette = the huge satchel bouncing on one hip + the hair sweep over one eye. Neutral portrait: impatient half-smile. Sad: looking off to the side, hair hiding her face. Happy: laughing with head back.',
  },
  bio: 'Nessa Pike carries every letter that comes up or goes down the Grandmother, and she knows exactly how many steps it is from the Pantry to every door: four thousand and twelve to the High Pasture, if Bram is not singing. She is twenty-two, fast, restless and certain she will leave for the lowland coast "next year", as she has said for four years. She is the only thread tying the mountain to the rest of the world and she is beginning to suspect it. In the bottom of her satchel is a letter addressed to your grandmother that arrived after she died, and Nessa has never known what to do with it.',
  traits: ['restless', 'fast-talking', 'reliable', 'wry', 'adventurous', 'secretly rooted'],
  relations: { lune: 'best friend', kesh: 'wants him to leave with her', odessa: 'boss at the post counter', fen: 'road rival', bram: 'favourite stop', maribel: 'gossip partner', ilka: 'builds her shelves she never uses' },
  gifts: {
    love: ['furn_globe', 'furn_scroll_mountain', 'miso_rice_balls', 'dried_fruit', 'rice_cakes', 'boots_straw_sandals', 'lantern_paper_green'],
    like: ['tag:snack', 'tag:tea_drink', 'tag:nut', 'tag:berry', 'tag:feather', 'tag:travel', 'rice_crackers', 'steamrest_eggs'],
    dislike: ['category:furniture', 'category:flower', 'furn_vase_tall'],
    hate: ['soggy_lantern_paper', 'tag:junk', 'tag:hotpot'],
  },
  schedules: [
    // North round: Switchback, your farm, High Pasture, the Lodge, Cedarhush.
    plan('north_round', round([MON, WED, FRI]), P.special, [
      s('6:00', 'int.pantry', 'mail.bag', 'right', 'sort_mail'),
      s('7:30', 'terrace_road', 'wick_cottage.door', 'up', 'deliver'),
      s('8:30', 'farm', 'mailbox', 'up', 'deliver'),
      s('10:00', 'high_pasture', 'pasture_hut.porch.2', 'left', 'deliver'),
      s('11:30', 'hollow_stair', 'lodge.door', 'up', 'deliver'),
      s('13:00', 'cedarhush', 'ranger_cabin.porch.2', 'up', 'deliver'),
      s('15:30', 'kettlewick', 'square.board', 'up', 'deliver'),
      s('17:30', 'int.courier_loft', 'map.wall', 'up', 'plan_route'),
      s('23:00', 'int.courier_loft', 'nessa.bed', 'down', 'sleep'),
    ]),
    // South round: Switchback, your farm, the paddies, the Tarn, Steamrest, the shrine.
    plan('south_round', round([TUE, THU]), P.special, [
      s('6:00', 'int.pantry', 'mail.bag', 'right', 'sort_mail'),
      s('7:30', 'terrace_road', 'wick_cottage.door', 'up', 'deliver'),
      s('8:30', 'farm', 'mailbox', 'up', 'deliver'),
      s('10:00', 'paddies', 'farmstead.gate', 'up', 'deliver'),
      s('11:30', 'mirror_tarn', 'ferry_hut.porch.2', 'down', 'deliver'),
      s('13:00', 'steamrest', 'inn.door', 'up', 'deliver'),
      s('14:30', 'shrine_ruins', 'shrine.steps.3', 'up', 'deliver'),
      s('17:00', 'kettlewick', 'bridge.middle.2', 'down', 'gossip'),
      s('23:00', 'int.courier_loft', 'nessa.bed', 'down', 'sleep'),
    ]),
    // Saturday: half round, then Lune comes over and they trade news until dusk.
    plan('saturday', round([SAT]), P.special, [
      s('6:00', 'int.pantry', 'mail.bag', 'right', 'sort_mail'),
      s('7:30', 'terrace_road', 'wick_cottage.door', 'up', 'deliver'),
      s('8:30', 'farm', 'mailbox', 'up', 'deliver'),
      s('10:00', 'paddies', 'farmstead.gate', 'up', 'deliver'),
      s('11:30', 'mirror_tarn', 'ferry_hut.porch.2', 'down', 'deliver'),
      s('14:00', 'int.courier_loft', 'window.2', 'up', 'chat'),
      s('18:00', 'kettlewick', 'square.noodle_stool.1', 'up', 'eat'),
      s('19:30', 'kettlewick', 'bridge.middle.2', 'down', 'gossip'),
      s('23:00', 'int.courier_loft', 'nessa.bed', 'down', 'sleep'),
    ]),
    // Sunday: no post. She runs somewhere high and looks at the lowlands.
    plan('sunday', round([SUN]), P.special, [
      s('6:00', 'terrace_road', 'overlook', 'down', 'look_out'),
      s('8:00', 'whisperstalk', 'grove.path', 'up', 'run'),
      s('10:30', 'high_pasture', 'singing.rock.2', 'down', 'sit'),
      s('13:00', 'kettlewick', 'square.noodle_stool.4', 'up', 'eat'),
      s('14:30', 'int.courier_loft', 'map.wall', 'up', 'plan_route'),
      s('18:00', 'kettlewick', 'river.steps.2', 'down', 'sit'),
      s('20:00', 'kettlewick', 'lamp_loft.roof.2', 'up', 'sit'),
      s('23:30', 'int.courier_loft', 'nessa.bed', 'down', 'sleep'),
    ]),
    // Deep snow: the north round stops at the Switchback; she makes up for it by fretting.
    plan('snow', { ...SNOW, dayOfWeek: [MON, TUE, WED, THU, FRI, SAT] }, P.special + 5, [
      s('6:30', 'int.pantry', 'mail.bag', 'right', 'sort_mail'),
      s('8:00', 'terrace_road', 'wick_cottage.door', 'up', 'deliver'),
      s('9:00', 'farm', 'mailbox', 'up', 'deliver'),
      s('11:00', 'kettlewick', 'square.board', 'up', 'deliver'),
      s('12:00', 'int.pantry', 'post.counter.2', 'right', 'sort_mail'),
      s('16:00', 'int.courier_loft', 'map.wall', 'up', 'plan_route'),
      s('22:30', 'int.courier_loft', 'nessa.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
