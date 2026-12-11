import type { NpcDef } from '@/core/schema';
import { plan, s, P, FRI, SUN, WET, MIST, SNOW, except } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Bram)
 * love:    wildflower honey, a goat bell (Tobin's casting), wool of fine quality, fresh-baked bread, a song-sheet scroll
 * like:    goat cheese, milk, hay, apples/pears, wildflowers, roasted chestnuts
 * dislike: fish (smell sticks to the goats), crowds' food ("festival skewers"), anything loud
 * hate:    goat dishes (unspeakable), thorny weeds ("they get in the fleece"), fireworks
 */
export default {
  id: 'bram',
  name: 'Bram',
  fullName: 'Bram Calloway',
  role: 'Goatherd of High Pasture',
  age: 'adult',
  birthday: { season: 'summer', day: 14 },
  home: { map: 'int.pasture_hut', spot: 'bram.bed' },
  shop: 'pasture',
  look: {
    body: 'broad',
    skin: 'skin1',
    hair: { style: 'shaggy auburn hair and a big soft auburn beard', color: 'auburn' },
    face: ['ruddy wind-burnt cheeks', 'shy downcast eyes', 'beard with a stray bit of hay'],
    outfit: { top: 'thick paper-cream fleece vest over a plum shirt', bottom: 'earth-brown wool trousers, wrapped boots', colors: ['paper', 'plum', 'earth'] },
    hat: 'knitted indigo cap pulled low',
    accessories: ['tall shepherd\'s crook with a little bell hanging from the hook', 'wildflower tucked in the cap'],
    notes: 'The biggest body in the cast — broad and tall but rounded, gentle; hunches to seem smaller. Silhouette = crook + rounded shoulders + cap. Neutral portrait: eyes down and to the side. Happy portrait: eyes closed, mid-song, mouth open. Blush: hides behind the beard (chin tucked).',
  },
  bio: 'Bram Calloway keeps forty goats and nine shaggy cattle on the windy High Pasture and knows every one of them by name and temper. Words come slowly to him in company; he trips on them and gives up halfway. Songs never trip. He sings to his goats morning and evening in a voice that carries down to the village on a still day, and half of Kettlewick has wondered who it is. He sells livestock from his hut in the mornings and leaves the counter as soon as the last customer does.',
  traits: ['shy', 'gentle', 'musical', 'strong', 'patient', 'secretly ambitious'],
  relations: { anselm: 'neighbour and trade partner', pim: 'goat-riding pupil', nessa: 'daily visitor', linnet: 'stargazing guest', tobin: 'casts his goat bells', lune: 'listens to his songs from the roofs' },
  gifts: {
    love: ['honey', 'wild_honey', 'comb_honey', 'angora_wool', 'cloud_angora', 'delvers_loaf', 'charm_brass_chime'],
    like: ['goat_cheese', 'cheese', 'milk', 'goat_milk', 'hay', 'hill_pear', 'terrace_violet', 'skybell_lily', 'sweet_chestnut', 'wild_chestnut', 'butter_tea'],
    dislike: ['category:fish', 'mushroom_skewers', 'miso_tofu_skewers'],
    hate: ['thornhip', 'tag:junk'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'high_pasture', 'goat.fold', 'up', 'milk'),
      s('8:30', 'int.pasture_hut', 'counter', 'down', 'serve'),
      s('13:00', 'high_pasture', 'wildflower.slope', 'down', 'herd'),
      s('15:00', 'high_pasture', 'singing.rock', 'down', 'sing'),
      s('16:30', 'high_pasture', 'cattle.meadow', 'left', 'herd'),
      s('18:30', 'high_pasture', 'goat.fold', 'up', 'herd'),
      s('20:00', 'high_pasture', 'pasture_hut.porch', 'down', 'sing'),
      s('22:00', 'int.pasture_hut', 'bram.bed', 'down', 'sleep'),
    ]),
    // Friday the stargazers come up and he cooks for everybody, saying almost nothing, delighted.
    plan('friday', { dayOfWeek: FRI }, P.day, [
      s('6:00', 'high_pasture', 'goat.fold', 'up', 'milk'),
      s('8:30', 'int.pasture_hut', 'counter', 'down', 'serve'),
      s('13:00', 'high_pasture', 'wildflower.slope', 'down', 'herd'),
      s('16:00', 'high_pasture', 'goat.fold', 'up', 'herd'),
      s('17:00', 'int.pasture_hut', 'hearth', 'up', 'cook'),
      s('20:00', 'high_pasture', 'stargazing.rock.3', 'up', 'sing'),
      s('24:00', 'int.pasture_hut', 'bram.bed', 'down', 'sleep'),
    ]),
    // Closed Sunday: he walks down to Kettlewick and sits at the edge of things.
    plan('sunday', { dayOfWeek: SUN }, P.special, [
      s('6:00', 'high_pasture', 'goat.fold', 'up', 'milk'),
      s('9:00', 'high_pasture', 'wildflower.slope', 'down', 'herd'),
      s('13:00', 'kettlewick', 'river.bank.east', 'down', 'sit'),
      s('15:00', 'int.pantry', 'counter.front.2', 'up', 'shop'),
      s('16:00', 'high_pasture', 'cattle.meadow', 'left', 'herd'),
      s('18:30', 'high_pasture', 'goat.fold', 'up', 'herd'),
      s('20:00', 'high_pasture', 'pasture_hut.porch', 'down', 'sing'),
      s('22:00', 'int.pasture_hut', 'bram.bed', 'down', 'sleep'),
    ]),
    plan('rain', { ...WET, dayOfWeek: except(SUN) }, P.weather, [
      s('6:00', 'high_pasture', 'goat.fold', 'up', 'milk'),
      s('8:30', 'int.pasture_hut', 'counter', 'down', 'serve'),
      s('13:00', 'int.pasture_hut', 'cheese.shelf', 'up', 'tend'),
      s('16:00', 'high_pasture', 'goat.fold', 'up', 'herd'),
      s('18:00', 'int.pasture_hut', 'hearth', 'up', 'sing'),
      s('22:00', 'int.pasture_hut', 'bram.bed', 'down', 'sleep'),
    ]),
    // Mist: he counts the goats three times. Something walks the pasture edge on mist days and they know it.
    plan('mist', { ...MIST, dayOfWeek: except(SUN) }, P.weather, [
      s('6:00', 'high_pasture', 'goat.fold', 'up', 'count_goats'),
      s('8:30', 'int.pasture_hut', 'counter', 'down', 'serve'),
      s('13:00', 'high_pasture', 'goat.fold', 'up', 'count_goats'),
      s('15:00', 'high_pasture', 'singing.rock', 'down', 'sing'),
      s('17:00', 'high_pasture', 'goat.fold', 'up', 'count_goats'),
      s('19:00', 'high_pasture', 'pasture_hut.porch', 'down', 'sing'),
      s('22:00', 'int.pasture_hut', 'bram.bed', 'down', 'sleep'),
    ]),
    plan('snow', { ...SNOW, dayOfWeek: except(SUN) }, P.weather, [
      s('6:30', 'high_pasture', 'goat.fold', 'up', 'milk'),
      s('8:30', 'int.pasture_hut', 'counter', 'down', 'serve'),
      s('13:00', 'high_pasture', 'cattle.meadow', 'left', 'feed'),
      s('15:00', 'int.pasture_hut', 'cheese.shelf', 'up', 'tend'),
      s('17:00', 'int.pasture_hut', 'hearth', 'up', 'sing'),
      s('21:30', 'int.pasture_hut', 'bram.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
