import type { NpcDef } from '@/core/schema';
import { plan, s, P, WED, WET, MIST, SNOW, except } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Sorrel)
 * love:    any rare mushroom (dewcap, cave mushrooms), mistmote lichen, a pressed-flower specimen, dried shiitake-like caps
 * like:    forage of any kind, ginger, bitter greens, black tea, pine resin, glass jars
 * dislike: perfumed things (she says "too loud" — really, she can't smell them and hates being caught out), sweets
 * hate:    cooked mushrooms that were cooked badly (anything Berto calls "mushroom surprise"), cut flowers that will die
 */
export default {
  id: 'sorrel',
  name: 'Sorrel',
  fullName: 'Sorrel Vey',
  role: 'Apothecary and forager',
  age: 'adult',
  birthday: { season: 'autumn', day: 7 },
  romanceable: true,
  home: { map: 'int.apothecary', spot: 'sorrel.bed' },
  shop: 'apothecary',
  look: {
    body: 'slim',
    skin: 'skin1',
    hair: { style: 'loose messy knot stabbed through with a twig, strands everywhere', color: 'auburn' },
    face: ['freckles over everything', 'long straight nose', 'faint permanent half-smirk'],
    outfit: { top: 'moss-green long coat with far too many pockets over a paper-cream shirt', bottom: 'earth-brown trousers tucked into tall boots', colors: ['moss', 'earth', 'paper'] },
    accessories: ['woven foraging basket worn on her back', 'small folding knife on a cord', 'hand lens'],
    notes: 'Tall and narrow; the basket on her back makes a distinctive hump in her silhouette and the coat tails flap in her walk. Neutral portrait: deadpan, eyes slightly narrowed. Happy portrait: a real grin she looks surprised to be wearing. Blush: she looks sharply away.',
  },
  bio: 'Sorrel Vey knows four hundred mushrooms by cap, gill and stem, and will tell you which ones taste of pepper, which of almonds and which of regret. She keeps the Vey Apothecary her mother founded, rents the back room to Doc Maren, and forages Cedarhush before dawn so she does not have to talk to anyone. She is drier than a pressed leaf and leaves remedies on doorsteps without a note. Lately she has started checking everything twice.',
  traits: ['dry wit', 'solitary', 'meticulous', 'secretly caring', 'proud', 'curious'],
  relations: { maren: 'mentor', hollis: 'forest partner', kesh: 'childhood friend', berto: 'mushroom feud', juno: 'apprentice-in-waiting', yew: 'customer' },
  gifts: {
    love: ['dewcap', 'mistmote_lichen', 'rimecap', 'russet_bolete', 'apricot_cap', 'dried_mushroom', 'veilbloom'],
    like: ['category:forage', 'tag:herb', 'tag:mushroom', 'ginger', 'black_tea', 'brewed_black_tea', 'resin', 'cedar_balm', 'mustard_greens', 'frostcress'],
    dislike: ['tag:incense', 'tag:sweet', 'tag:cake'],
    hate: ['mushroom_skewers', 'tag:flower', 'tag:junk'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'cedarhush', 'mushroom_logs', 'down', 'forage'),
      s('8:00', 'int.apothecary', 'mortar.bench', 'up', 'grind'), // 8:00 (qa-town): Cedarhush is ~45 min away even at a hurry
      s('9:00', 'int.apothecary', 'counter', 'down', 'serve'),
      s('12:30', 'kettlewick', 'apothecary.herb_garden', 'up', 'tend'),
      s('13:30', 'int.apothecary', 'counter', 'down', 'serve'),
      s('17:00', 'int.apothecary', 'drying.rack', 'up', 'tend'),
      s('19:00', 'kettlewick', 'river.bank', 'down', 'sit'),
      s('21:00', 'int.apothecary', 'mortar.bench', 'up', 'write'),
      s('23:30', 'int.apothecary', 'sorrel.bed', 'down', 'sleep'),
    ]),
    // Closed Wednesday: a long loop through Cedarhush and Whisperstalk with Hollis or alone.
    plan('wednesday', { dayOfWeek: WED }, P.special, [
      s('6:00', 'cedarhush', 'old_cedar.2', 'up', 'forage'),
      s('9:00', 'cedarhush', 'ranger_cabin.porch', 'left', 'chat'),
      s('10:00', 'whisperstalk', 'shoot.patch', 'down', 'forage'),
      s('13:00', 'whisperstalk', 'bamboo.clearing', 'down', 'eat'),
      s('15:00', 'cedarhush', 'stream.bend.2', 'left', 'forage'),
      s('18:00', 'int.apothecary', 'drying.rack', 'up', 'tend'),
      s('21:00', 'int.apothecary', 'mortar.bench', 'up', 'write'),
      s('23:30', 'int.apothecary', 'sorrel.bed', 'down', 'sleep'),
    ]),
    // Autumn: mushroom season. She closes at three and goes back out with a lantern.
    plan('autumn', { season: 'autumn', dayOfWeek: except(WED) }, P.season, [
      s('6:00', 'cedarhush', 'mushroom_logs', 'down', 'forage'),
      s('8:00', 'int.apothecary', 'mortar.bench', 'up', 'grind'), // 8:00 (qa-town): Cedarhush is ~45 min away even at a hurry
      s('9:00', 'int.apothecary', 'counter', 'down', 'serve'),
      s('15:00', 'cedarhush', 'old_cedar.2', 'up', 'forage'),
      s('18:30', 'cedarhush', 'stream.bend.2', 'left', 'forage'),
      s('20:00', 'int.apothecary', 'drying.rack', 'up', 'tend'),
      s('23:30', 'int.apothecary', 'sorrel.bed', 'down', 'sleep'),
    ]),
    // Rain: the forest is at its best. She forages first, opens late, and is unusually cheerful.
    plan('rain', { ...WET, dayOfWeek: except(WED) }, P.weather, [
      s('6:00', 'cedarhush', 'woodlot', 'down', 'forage'),
      // back in the shop for the 09:00 opening like every other day (fix-town QT-S4: the rain plan opened at 09:30)
      s('8:00', 'int.apothecary', 'mortar.bench', 'up', 'grind'),
      s('9:00', 'int.apothecary', 'counter', 'down', 'serve'),
      s('13:00', 'int.apothecary', 'mortar.bench', 'up', 'grind'),
      s('14:00', 'int.apothecary', 'counter', 'down', 'serve'),
      s('17:30', 'int.apothecary', 'drying.rack', 'up', 'tend'),
      s('20:30', 'int.apothecary', 'mortar.bench', 'up', 'write'),
      s('23:00', 'int.apothecary', 'sorrel.bed', 'down', 'sleep'),
    ]),
    // Mist: dewcap mornings. She lingers at the start of the spirit path and pretends she is not curious.
    plan('mist', { ...MIST, dayOfWeek: except(WED) }, P.weather, [
      s('6:00', 'cedarhush', 'spirit_path.start.2', 'up', 'forage'),
      s('8:15', 'int.apothecary', 'counter', 'down', 'serve'), // qa-town: leaves the spirit path in time to open at 9
      s('13:00', 'kettlewick', 'apothecary.herb_garden', 'up', 'tend'),
      s('14:00', 'int.apothecary', 'counter', 'down', 'serve'),
      s('17:00', 'cedarhush', 'mushroom_logs', 'down', 'forage'),
      s('19:30', 'int.apothecary', 'drying.rack', 'up', 'tend'),
      s('23:00', 'int.apothecary', 'sorrel.bed', 'down', 'sleep'),
    ]),
    plan('snow', { ...SNOW, dayOfWeek: except(WED) }, P.weather, [
      s('7:00', 'int.apothecary', 'mortar.bench', 'up', 'grind'),
      s('9:00', 'int.apothecary', 'counter', 'down', 'serve'),
      s('13:00', 'int.apothecary', 'shelves', 'up', 'tidy'),
      s('14:00', 'int.apothecary', 'counter', 'down', 'serve'),
      s('17:00', 'int.apothecary', 'drying.rack', 'up', 'tend'),
      s('20:00', 'int.apothecary', 'mortar.bench', 'up', 'write'),
      s('23:00', 'int.apothecary', 'sorrel.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
