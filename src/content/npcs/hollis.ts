import type { NpcDef } from '@/core/schema';
import { plan, s, P, SAT, SUN, WET, MIST, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Hollis)
 * love:    smoked fish, a sharpened axe-head / whetstone, pine nuts, strong black tea, a fallen owl feather
 * like:    cedar wood and resin, forage greens, mushrooms, jerky-like dried goat meat, wool
 * dislike: anything shiny or gem-like ("for crows"), sweets, cut flowers
 * hate:    tree saplings dug up from the forest, fireworks/sparklers, anything that smells of lamp oil
 */
export default {
  id: 'hollis',
  name: 'Hollis',
  fullName: 'Ranger Hollis Marrow',
  role: 'Warden of Cedarhush',
  age: 'adult',
  birthday: { season: 'autumn', day: 17 },
  home: { map: 'int.ranger_cabin', spot: 'hollis.bed' },
  look: {
    body: 'broad',
    skin: 'skin4',
    hair: { style: 'cropped very short, grey-brown, flattened by a hat', color: 'grey' },
    face: ['old scar splitting the left eyebrow', 'weathered crow\'s feet', 'unsmiling mouth'],
    outfit: { top: 'cedar-green waxed oilcloth coat to the knee', bottom: 'bark-brown trousers, high laced boots', colors: ['cedar', 'earth', 'wood'] },
    hat: 'wide-brimmed oilcloth ranger hat (cedar)',
    accessories: ['thick leather gauntlet on the left forearm', 'hand axe at the hip', 'sometimes a grey owlet on the gauntlet'],
    notes: 'Tall and square. Silhouette = wide hat + the raised gauntlet arm. Draw an alternate idle with a tiny owlet (mist ramp) perched on the gauntlet. Neutral portrait: unreadable. Happy portrait: the smallest smile in the cast, eyes doing most of it.',
  },
  bio: 'Ranger Hollis Marrow has looked after Cedarhush for twenty years, since the autumn the Grove lantern went dark. She knows where every owl nests and which trees will fall in the next storm, and she can go a week saying nothing but "Good." She keeps a box of convalescent owlets by her hearth and releases them one by one in spring. She is married to Doc Maren, who lives in the village; they like it that way. In the winter of 1199 she carried Ottilie Lark down from Cloudgate. She has been seeing fox prints in the mist for years and has told only her wife.',
  traits: ['taciturn', 'protective', 'patient', 'wry', 'hates crowds', 'quietly romantic'],
  relations: { maren: 'wife', sorrel: 'forest partner', juno: 'owl apprentice', kesh: 'friend', garrick: 'teases', sable: 'leaves food out for' },
  gifts: {
    love: ['cedar_smoked_trout', 'hung_smelt', 'pine_nut', 'black_tea', 'brewed_black_tea', 'iron_bar', 'butter_tea'],
    like: ['hardwood', 'resin', 'cedar_balm', 'tag:greens', 'tag:mushroom', 'fiddlehead', 'tag:wool', 'cedar_cone', 'stick_grilled_fish', 'delvers_loaf', 'tag:feather'],
    dislike: ['category:gem', 'tag:sweet', 'category:flower', 'tag:decor'],
    hate: ['lamp_oil', 'bamboo_rhizome', 'coal'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'int.ranger_cabin', 'owl.box', 'up', 'tend'),
      s('7:00', 'cedarhush', 'owl_tree', 'up', 'inspect'),
      s('9:00', 'cedarhush', 'woodlot', 'left', 'chop'),
      s('12:00', 'cedarhush', 'ranger_cabin.porch', 'down', 'eat'),
      s('13:00', 'cedarhush', 'stream.bend', 'right', 'patrol'),
      s('16:00', 'cedarhush', 'old_cedar', 'up', 'inspect'),
      s('19:00', 'cedarhush', 'ranger_cabin.porch', 'down', 'carve'),
      s('21:00', 'int.ranger_cabin', 'hollis.bed', 'down', 'sleep'),
    ]),
    // Saturday: supplies in the village, a look at Fen's cart, and an hour sitting beside Maren pretending not to.
    plan('saturday', { dayOfWeek: SAT }, P.day, [
      s('6:00', 'int.ranger_cabin', 'owl.box', 'up', 'tend'),
      s('8:00', 'terrace_road', 'fen.cart.browse.2', 'up', 'shop'),
      s('10:00', 'int.pantry', 'shelves', 'up', 'shop'),
      s('11:00', 'int.smithy', 'counter.front', 'up', 'shop'),
      s('13:30', 'kettlewick', 'square.bench.2.b', 'down', 'sit'),
      s('15:00', 'cedarhush', 'owl_tree', 'up', 'inspect'),
      s('19:00', 'cedarhush', 'ranger_cabin.porch', 'down', 'carve'),
      s('21:00', 'int.ranger_cabin', 'hollis.bed', 'down', 'sleep'),
    ]),
    plan('sunday', { dayOfWeek: SUN }, P.weather + 5, [
      s('6:00', 'int.ranger_cabin', 'owl.box', 'up', 'tend'),
      s('8:00', 'cedarhush', 'owl_tree', 'up', 'inspect'),
      s('11:00', 'cedarhush', 'woodlot', 'left', 'chop'),
      s('14:00', 'int.ranger_cabin', 'hearth', 'up', 'tidy'),
      s('16:30', 'int.ranger_cabin', 'kitchen.counter', 'up', 'cook'),
      s('19:00', 'int.ranger_cabin', 'table', 'right', 'eat'),
      s('22:00', 'int.ranger_cabin', 'hollis.bed', 'down', 'sleep'),
    ]),
    // Spring: owlet season. She spends half the day up a ladder.
    plan('spring', { season: 'spring' }, P.season, [
      s('6:00', 'int.ranger_cabin', 'owl.box', 'up', 'tend'),
      s('7:00', 'cedarhush', 'owl_tree', 'up', 'climb'),
      s('11:00', 'cedarhush', 'ranger_cabin.porch', 'down', 'eat'),
      s('12:00', 'cedarhush', 'old_cedar', 'up', 'inspect'),
      s('15:00', 'cedarhush', 'owl_tree', 'up', 'release_owl'),
      s('18:30', 'cedarhush', 'ranger_cabin.porch', 'down', 'carve'),
      s('21:00', 'int.ranger_cabin', 'hollis.bed', 'down', 'sleep'),
    ]),
    plan('rain', WET, P.weather, [
      s('6:00', 'int.ranger_cabin', 'owl.box', 'up', 'tend'),
      s('7:30', 'cedarhush', 'stream.bend', 'right', 'patrol'),
      s('10:30', 'cedarhush', 'woodlot', 'left', 'inspect'),
      s('13:00', 'int.ranger_cabin', 'table', 'left', 'eat'),
      s('14:00', 'cedarhush', 'old_cedar', 'up', 'patrol'),
      s('17:00', 'int.ranger_cabin', 'hearth', 'up', 'carve'),
      s('21:00', 'int.ranger_cabin', 'hollis.bed', 'down', 'sleep'),
    ]),
    // Mist: she stands at the spirit path's mouth for an hour. She will not say why.
    plan('mist', MIST, P.weather, [
      s('6:00', 'cedarhush', 'spirit_path.start', 'up', 'stand'),
      s('7:30', 'int.ranger_cabin', 'owl.box', 'up', 'tend'),
      s('9:00', 'cedarhush', 'woodlot', 'left', 'chop'),
      s('12:00', 'cedarhush', 'ranger_cabin.porch', 'down', 'eat'),
      s('13:00', 'cedarhush', 'mushroom_logs', 'down', 'patrol'),
      s('17:00', 'cedarhush', 'spirit_path.start', 'up', 'leave_food'),
      s('19:00', 'int.ranger_cabin', 'hearth', 'up', 'carve'),
      s('21:00', 'int.ranger_cabin', 'hollis.bed', 'down', 'sleep'),
    ]),
    plan('snow', SNOW, P.weather, [
      s('6:30', 'int.ranger_cabin', 'owl.box', 'up', 'tend'),
      s('8:00', 'cedarhush', 'owl_tree', 'up', 'feed_birds'),
      s('10:00', 'cedarhush', 'woodlot', 'left', 'chop'),
      s('13:00', 'int.ranger_cabin', 'hearth', 'up', 'eat'),
      s('14:00', 'cedarhush', 'old_cedar', 'up', 'patrol'),
      s('16:30', 'int.ranger_cabin', 'hearth', 'up', 'carve'),
      s('21:00', 'int.ranger_cabin', 'hollis.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
