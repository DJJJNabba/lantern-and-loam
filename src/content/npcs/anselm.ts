import type { NpcDef } from '@/core/schema';
import { plan, s, P, MON, THU, SUN, WET, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Anselm)
 * love:    duck feed of fine quality / a duck-house decoration, superb rice (he'll sulk, then love it), rice wine,
 *          lotus root, a trophy-like crafted object
 * like:    any grain, eggs, pickles, fried fish, straw goods, persimmon
 * dislike: anything from a fancy shop ("Wren tea"), gems, very small portions
 * hate:    duck dishes of any kind (an outrage), slugs, dried-out seeds
 */
export default {
  id: 'anselm',
  name: 'Anselm',
  fullName: 'Anselm Reed',
  role: "Paddy farmer of Reed's Commons",
  age: 'adult',
  birthday: { season: 'autumn', day: 3 },
  home: { map: 'int.reed_farmstead', spot: 'anselm.bed' },
  look: {
    body: 'average',
    skin: 'skin3',
    hair: { style: 'brown hair in a stubby short ponytail, sweaty fringe', color: 'brown' },
    face: ['sunburnt neck and nose', 'big competitive grin', 'stubble'],
    outfit: { top: 'earth-brown sleeveless vest over a paper-cream shirt, sleeves rolled', bottom: 'bamboo-green trousers rolled to the knee, bare muddy feet', colors: ['earth', 'bamboo', 'paper'] },
    hat: 'wide flat conical straw hat (straw ramp)',
    accessories: ['a white duck named Captain who follows at his heel (separate sprite)', 'rice-planting cord tied at the waist'],
    notes: 'Average height, bouncy. Silhouette = flat wide straw hat + duck at his heel. Feet are bare and mud-brown to the ankle. Neutral portrait: cocky grin, thumb pointing at himself. Sad portrait: hat in hands. Surprised: hat blown back on its cord.',
  },
  bio: 'Anselm Reed farms the shared paddies of Reed\'s Commons with his wife Linnet, eleven ducks and an attitude. He has decided that you are his rival, which delights him, because it means he finally has somebody to beat. He commentates his own work like a race, names every duck after a famous captain of something, and will tell you about the Paddy Splash he nearly won. The Reeds have won every Paddy Splash since your grandmother stopped entering, and every win felt like beating an empty chair. Before you came, the paddies were slowly drying and he was too proud to say so.',
  traits: ['competitive', 'cheerful', 'boastful', 'devoted', 'insecure', 'hard-working'],
  relations: { linnet: 'wife', bram: 'neighbour and trade partner', ilka: 'owes her for repairs', odessa: 'buys his rice', thessaly: 'sells her paddy crabs', pim: 'duck-chasing nuisance' },
  gifts: {
    love: ['grain_mash', 'rice', 'rice_wine', 'sweet_rice_wine', 'black_rice', 'lotus_root', 'tag:trophy'],
    like: ['tag:grain', 'tag:egg', 'tag:pickle', 'tag:fritter', 'crisp_loaches', 'ribboned_straw_hat', 'rice_sheaf_bundle', 'persimmon', 'steamed_rice'],
    dislike: ['category:gem', 'white_tea', 'brewed_white_tea', 'rice_crackers'],
    hate: ['salted_duck_egg', 'paddy_snail', 'stream_snail'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'paddies', 'duck_pond', 'down', 'feed_ducks'),
      s('7:00', 'paddies', 'paddy.north', 'up', 'tend'),
      s('10:00', 'paddies', 'dyke.path', 'left', 'inspect'),
      s('12:00', 'paddies', 'farmstead.porch', 'down', 'eat'),
      s('13:00', 'paddies', 'paddy.south', 'up', 'tend'),
      s('17:00', 'paddies', 'duck_pond', 'down', 'herd_ducks'),
      s('18:30', 'int.reed_farmstead', 'kitchen.stove', 'up', 'cook'),
      s('21:00', 'paddies', 'farmstead.roof.2', 'up', 'stargaze'),
      s('23:00', 'int.reed_farmstead', 'anselm.bed', 'down', 'sleep'),
    ]),
    // Monday and Thursday he hauls rice up to the Pantry and brags in the square.
    plan('market', { dayOfWeek: [MON, THU] }, P.day, [
      s('6:00', 'paddies', 'duck_pond', 'down', 'feed_ducks'),
      s('7:00', 'paddies', 'paddy.north', 'up', 'tend'),
      s('11:00', 'int.pantry', 'counter.front.2', 'up', 'sell'),
      s('12:00', 'kettlewick', 'square.center', 'down', 'brag'),
      s('13:30', 'int.teahouse', 'table.2', 'up', 'drink_tea'),
      s('15:00', 'paddies', 'paddy.south', 'up', 'tend'),
      s('17:00', 'paddies', 'duck_pond', 'down', 'herd_ducks'),
      s('18:30', 'high_pasture', 'pasture_hut.porch.2', 'left', 'chat'),
      s('22:30', 'int.reed_farmstead', 'anselm.bed', 'down', 'sleep'),
    ]),
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('7:00', 'paddies', 'duck_pond', 'down', 'feed_ducks'),
      s('9:00', 'paddies', 'dyke.path', 'left', 'hammer'),
      s('12:00', 'paddies', 'farmstead.porch', 'down', 'eat'),
      s('14:00', 'mirror_tarn', 'shore.reeds.2', 'up', 'fish'),
      s('17:30', 'paddies', 'duck_pond', 'down', 'herd_ducks'),
      s('19:00', 'int.reed_farmstead', 'anselm.seat', 'up', 'eat'),
      s('22:30', 'int.reed_farmstead', 'anselm.bed', 'down', 'sleep'),
    ]),
    // Summer: planting and flooding. He is in the paddies from first light and talks to the rice.
    plan('summer', { season: 'summer' }, P.season, [
      s('6:00', 'paddies', 'paddy.north', 'up', 'plant'),
      s('9:00', 'paddies', 'duck_pond', 'down', 'feed_ducks'),
      s('10:00', 'paddies', 'paddy.south', 'up', 'plant'),
      s('13:00', 'paddies', 'farmstead.porch', 'down', 'eat'),
      s('14:00', 'paddies', 'dyke.path', 'left', 'tend'),
      s('18:00', 'paddies', 'duck_pond', 'down', 'herd_ducks'),
      s('19:30', 'int.reed_farmstead', 'anselm.seat', 'up', 'eat'),
      s('21:30', 'paddies', 'farmstead.roof.2', 'up', 'stargaze'),
      s('23:00', 'int.reed_farmstead', 'anselm.bed', 'down', 'sleep'),
    ]),
    // Winter: the paddies are fallow. He mends, brags, and loses at everything in the square.
    plan('winter', { season: 'winter' }, P.season, [
      s('7:00', 'paddies', 'duck_pond', 'down', 'feed_ducks'),
      s('8:30', 'int.reed_farmstead', 'anselm.seat', 'up', 'mend'),
      s('11:00', 'kettlewick', 'carpenter.yard.2', 'left', 'help'),
      s('13:00', 'kettlewick', 'square.center', 'down', 'brag'),
      s('15:00', 'paddies', 'duck_pond', 'down', 'herd_ducks'),
      s('17:30', 'int.reed_farmstead', 'kitchen.stove', 'up', 'cook'),
      s('22:00', 'int.reed_farmstead', 'anselm.bed', 'down', 'sleep'),
    ]),
    // Rain is good for paddies and better for ducks. He is out in it, delighted.
    plan('rain', WET, P.weather, [
      s('6:00', 'paddies', 'duck_pond', 'down', 'feed_ducks'),
      s('8:00', 'paddies', 'dyke.path', 'left', 'inspect'),
      s('11:00', 'paddies', 'paddy.south', 'up', 'tend'),
      s('13:00', 'int.reed_farmstead', 'anselm.seat', 'up', 'eat'),
      s('14:00', 'paddies', 'paddy.north', 'up', 'tend'),
      s('17:00', 'paddies', 'duck_pond', 'down', 'herd_ducks'),
      s('18:30', 'int.reed_farmstead', 'kitchen.stove', 'up', 'cook'),
      s('22:30', 'int.reed_farmstead', 'anselm.bed', 'down', 'sleep'),
    ]),
    plan('snow', SNOW, P.weather, [
      s('7:00', 'paddies', 'duck_pond', 'down', 'feed_ducks'),
      s('8:30', 'int.reed_farmstead', 'anselm.seat', 'up', 'mend'),
      s('12:00', 'int.reed_farmstead', 'kitchen.stove', 'up', 'cook'),
      s('14:00', 'paddies', 'duck_pond', 'down', 'herd_ducks'),
      s('16:00', 'int.reed_farmstead', 'anselm.seat', 'up', 'mend'),
      s('21:30', 'int.reed_farmstead', 'anselm.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
