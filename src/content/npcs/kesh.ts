import type { NpcDef } from '@/core/schema';
import { plan, s, P, MON, THU, FRI, SUN, WET, MIST, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Kesh)
 * love:    a legendary or rare lake fish, cedar or chestnut wood blocks for carving, grilled eel-like tarn fish, plum rice balls
 * like:    any fish, bait he hasn't tried, roasted tea, river stones, bamboo
 * dislike: very sweet things, loud gifts (chimes, bells), anything "from the lowlands" (it reminds him people leave)
 * hate:    lake trash / driftwood junk ("she gave you that to throw away"), salted fish from the cart (not his lake)
 */
export default {
  id: 'kesh',
  name: 'Kesh',
  fullName: 'Kesh Orlo',
  role: 'Ferryman and fisher of Mirror Tarn',
  age: 'adult',
  birthday: { season: 'summer', day: 17 },
  romanceable: true,
  home: { map: 'int.ferry_hut', spot: 'kesh.bed' },
  look: {
    body: 'average',
    skin: 'skin5',
    hair: { style: 'cropped close at the sides, longer on top, usually hidden under the hat', color: 'black-blue' },
    face: ['calm long eyes', 'thin silver hoop in one ear', 'a nick in the left eyebrow from a fishhook'],
    outfit: { top: 'sleeveless water-teal quilted jacket over an indigo undershirt', bottom: 'rolled indigo trousers, straw sandals', colors: ['water', 'indigo', 'straw'] },
    hat: 'very wide woven reed hat (straw), almost a parasol',
    accessories: ['string of painted fishing floats at the hip', 'small carving knife in a wooden sheath'],
    notes: 'Wiry and loose-limbed. Silhouette = the enormous flat reed hat (wider than his shoulders). Neutral portrait: looking slightly past the viewer, hat brim shading the eyes. Happy: a quick small smile and a tilt of the hat. Blush: pulls the hat brim down.',
  },
  bio: 'Kesh Orlo is a ferryman without a ferry. The Mirror Tarn ferry holed on a rock and sank at the dock the autumn he was four, the year the Stream lantern went out; his father raised it into the boat shed and it has never floated since. So Kesh fishes, mends nets that do not need mending and carves floats so fine that other fishers keep them on shelves instead of using them. He talks to the lake more than to people and calls her "she". His aunt Thessaly sells his catch in the village. In his hut is a shelf of two hundred little carved floats, each with a name on it, and he has never told anyone who they are.',
  traits: ['quiet', 'patient', 'loyal', 'melancholy', 'observant', 'stubborn about staying'],
  relations: { thessaly: 'aunt', sorrel: 'childhood friend', nessa: 'friend who wants him to leave', hale: 'silent fishing companion', garrick: 'believes his stories', berto: 'customer' },
  gifts: {
    love: ['hardwood', 'herons_share', 'glazed_eel_rice', 'cascade_jumper', 'reedmouth_pike', 'tarn_sleeper', 'lampjaw'],
    like: ['category:fish', 'tag:bait', 'tag:tackle', 'bamboo', 'roasted_rice', 'toasted_rice_tea', 'brewed_toasted_rice_tea', 'ferryman_hotpot', 'stick_grilled_fish', 'miso_rice_balls'],
    dislike: ['tag:cake', 'tag:jelly', 'candied_chestnuts', 'yard_wind_chime', 'furn_globe'],
    hate: ['tag:junk', 'hung_smelt'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'mirror_tarn', 'ferry.dock.end', 'up', 'fish'),
      s('9:30', 'int.fishmonger', 'ice.box', 'up', 'deliver'),
      s('10:30', 'mirror_tarn', 'boat.shed', 'up', 'mend'),
      s('13:00', 'mirror_tarn', 'ferry_hut.porch', 'down', 'eat'),
      s('14:00', 'mirror_tarn', 'shore.reeds', 'up', 'fish'),
      s('17:30', 'mirror_tarn', 'ferry.dock.end', 'up', 'carve'),
      s('20:00', 'int.ferry_hut', 'carving.bench', 'up', 'carve'),
      s('23:00', 'int.ferry_hut', 'kesh.bed', 'down', 'sleep'),
    ]),
    // Monday and Thursday he walks the catch to Steamrest for Berto, who talks the whole time.
    plan('inn_run', { dayOfWeek: [MON, THU] }, P.day, [
      s('6:00', 'mirror_tarn', 'ferry.dock.end', 'up', 'fish'),
      s('9:00', 'int.inn', 'kitchen.door', 'up', 'deliver'),
      s('10:30', 'steamrest', 'springs.edge', 'down', 'sit'),
      s('12:00', 'int.fishmonger', 'ice.box', 'up', 'deliver'),
      s('13:30', 'mirror_tarn', 'boat.shed', 'up', 'mend'),
      s('17:30', 'mirror_tarn', 'ferry.dock.end', 'up', 'carve'),
      s('20:00', 'int.ferry_hut', 'carving.bench', 'up', 'carve'),
      s('23:00', 'int.ferry_hut', 'kesh.bed', 'down', 'sleep'),
    ]),
    plan('friday', { dayOfWeek: FRI }, P.day, [
      s('6:00', 'mirror_tarn', 'ferry.dock.end', 'up', 'fish'),
      s('12:00', 'mirror_tarn', 'ferry_hut.porch', 'down', 'eat'),
      s('13:00', 'mirror_tarn', 'waterfall.pool', 'up', 'fish'),
      s('16:30', 'int.fishmonger', 'ice.box', 'up', 'deliver'),
      s('18:00', 'mirror_tarn', 'ferry.dock.end', 'up', 'carve'),
      s('20:00', 'int.ferry_hut', 'float.shelf', 'up', 'carve'),
      s('23:00', 'int.ferry_hut', 'kesh.bed', 'down', 'sleep'),
    ]),
    // Sunday supper at his aunt's. He leaves before the second helping becomes a lecture.
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('6:00', 'mirror_tarn', 'ferry.dock.end', 'up', 'fish'),
      s('10:00', 'mirror_tarn', 'boat.shed', 'up', 'mend'),
      s('14:00', 'mirror_tarn', 'waterfall.pool', 'up', 'swim'),
      s('16:30', 'kettlewick', 'fishmonger.stall', 'down', 'chat'),
      s('18:00', 'int.fishmonger', 'guest.seat', 'up', 'eat'),
      s('20:00', 'kettlewick', 'bridge.lower', 'down', 'stand'),
      s('22:00', 'int.ferry_hut', 'kesh.bed', 'down', 'sleep'),
    ]),
    plan('rain', WET, P.weather, [
      s('6:00', 'mirror_tarn', 'shore.reeds', 'up', 'fish'),
      s('9:00', 'int.ferry_hut', 'carving.bench', 'up', 'carve'),
      s('12:00', 'int.ferry_hut', 'stove', 'up', 'cook'),
      s('13:00', 'mirror_tarn', 'boat.shed', 'up', 'mend'),
      s('17:00', 'int.ferry_hut', 'float.shelf', 'up', 'carve'),
      s('22:30', 'int.ferry_hut', 'kesh.bed', 'down', 'sleep'),
    ]),
    // Mist: he takes the cracked boat a few strokes out along the shallows and just sits in it.
    plan('mist', MIST, P.weather, [
      s('6:00', 'mirror_tarn', 'ferry.dock.end', 'up', 'stand'),
      s('8:00', 'mirror_tarn', 'shore.reeds', 'up', 'fish'),
      s('11:00', 'int.fishmonger', 'ice.box', 'up', 'deliver'),
      s('13:00', 'mirror_tarn', 'ferry_hut.porch', 'down', 'carve'),
      s('17:00', 'mirror_tarn', 'ferry.dock.end', 'up', 'stand'),
      s('20:00', 'int.ferry_hut', 'float.shelf', 'up', 'carve'),
      s('23:00', 'int.ferry_hut', 'kesh.bed', 'down', 'sleep'),
    ]),
    // Winter: the tarn shallows freeze; he fishes through the ice.
    plan('winter', { season: 'winter' }, P.season, [
      s('7:00', 'mirror_tarn', 'ice.hole', 'up', 'fish'),
      s('11:00', 'int.fishmonger', 'ice.box', 'up', 'deliver'),
      s('12:30', 'int.ferry_hut', 'stove', 'up', 'eat'),
      s('13:30', 'mirror_tarn', 'ice.hole', 'up', 'fish'),
      s('16:30', 'int.ferry_hut', 'carving.bench', 'up', 'carve'),
      s('22:00', 'int.ferry_hut', 'kesh.bed', 'down', 'sleep'),
    ]),
    plan('snow', SNOW, P.weather, [
      s('7:00', 'int.ferry_hut', 'stove', 'up', 'tend'),
      s('9:00', 'mirror_tarn', 'ice.hole', 'up', 'fish'),
      s('12:00', 'int.ferry_hut', 'carving.bench', 'up', 'carve'),
      s('16:00', 'int.ferry_hut', 'float.shelf', 'up', 'carve'),
      s('21:30', 'int.ferry_hut', 'kesh.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
