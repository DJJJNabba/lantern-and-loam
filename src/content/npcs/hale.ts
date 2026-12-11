import type { NpcDef } from '@/core/schema';
import { plan, s, P, FRI, SUN, WET, SNOW, except } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Hale)
 * love:    iron bar, silver bar, a whole grilled trout, strong black tea, smoked anything
 * like:    copper/iron ore, coal-grade charcoal, rice wine, hard cheese, chestnuts
 * dislike: flowers, sweets, anything "decorative", hand-painted lanterns
 * hate:    wind chimes (he says), rusted scrap, pickled radish
 * Note: if given a chime Tobin made, he reacts as "love" — writers should script that special case.
 */
export default {
  id: 'hale',
  name: 'Hale',
  fullName: 'Hale Hask',
  role: 'Blacksmith of the Hask Forge',
  age: 'adult',
  birthday: { season: 'winter', day: 18 },
  home: { map: 'int.hask_house', spot: 'hale.bed' },
  shop: 'forge',
  look: {
    body: 'broad',
    skin: 'skin4',
    hair: { style: 'bald, shining scalp; grey-streaked beard braided into one short tail', color: 'grey' },
    face: ['heavy brow', 'burn scars speckling both forearms', 'beard braid tied with copper wire'],
    outfit: { top: 'thick leather apron over a sleeveless iron-grey shirt', bottom: 'charcoal trousers, iron-capped boots', colors: ['wood', 'iron', 'ember'] },
    accessories: ['ember-red neckerchief', 'short-handled forge hammer on his belt'],
    notes: 'Shorter than Tobin but wider. Silhouette = bald dome + braided beard tail + hammer at hip. Neutral portrait is a scowl that is really concentration; happy portrait is the same scowl with crinkled eyes. He is never drawn without soot on his forearms.',
  },
  bio: 'Hale Hask has kept the forge fire lit for thirty-one years without a single cold morning. He speaks in grunts, measures heat by the colour of the steel, and quotes prices in days rather than chimes. He calls bells toys and wind chimes noise, and he has never thrown one of his son\'s away. Once a winter he walks a sack of charcoal up to the shrine for the woman he used to be married to, and neither of them mentions it.',
  traits: ['gruff', 'reliable', 'proud', 'tender underneath', 'terse', 'perfectionist'],
  relations: { tobin: 'son', yew: 'former wife', garrick: 'old friend', ilka: 'stone-versus-iron feud', odessa: 'business', kesh: 'fishing companion' },
  gifts: {
    love: ['iron_bar', 'silver_bar', 'gold_bar', 'cedar_smoked_trout', 'stick_grilled_fish', 'black_tea', 'brewed_black_tea'],
    like: ['category:ore', 'copper_bar', 'coal', 'rice_wine', 'cheese', 'goat_cheese', 'sweet_chestnut', 'wild_chestnut', 'hot_toasted_nuts', 'hung_smelt'],
    dislike: ['category:flower', 'tag:sweet', 'tag:decor', 'tag:lantern'],
    hate: ['yard_wind_chime', 'pickles', 'tag:junk'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'int.smithy', 'forge.fire', 'up', 'tend'),
      s('8:00', 'int.smithy', 'counter', 'down', 'serve'),
      s('12:00', 'int.hask_house', 'hale.seat', 'up', 'eat'),
      s('12:45', 'int.smithy', 'counter', 'down', 'serve'),
      s('17:00', 'int.smithy', 'anvil', 'right', 'hammer'),
      s('19:00', 'hollow_stair', 'lodge.porch', 'right', 'sit'),
      s('21:30', 'int.hask_house', 'hale.bed', 'down', 'sleep'),
    ]),
    // Closed Friday: he fishes Mirror Tarn next to Kesh, and neither speaks for six hours.
    plan('friday', { dayOfWeek: FRI }, P.special, [
      s('6:00', 'int.hask_house', 'hale.seat', 'up', 'eat'),
      s('7:00', 'mirror_tarn', 'shore.reeds.3', 'up', 'fish'),
      s('13:00', 'mirror_tarn', 'ferry.dock', 'up', 'fish'),
      s('16:00', 'int.fishmonger', 'counter.front', 'up', 'shop'),
      s('17:00', 'int.hask_house', 'hale.seat', 'up', 'cook'),
      s('19:00', 'hollow_stair', 'lodge.porch', 'right', 'sit'),
      s('21:30', 'int.hask_house', 'hale.bed', 'down', 'sleep'),
    ]),
    plan('sunday', { dayOfWeek: SUN }, P.day, [
      s('6:30', 'int.smithy', 'forge.fire', 'up', 'tend'),
      s('9:00', 'int.smithy', 'counter', 'down', 'serve'),
      s('13:00', 'int.lodge', 'table.1', 'up', 'eat'),
      s('15:00', 'int.smithy', 'counter', 'down', 'serve'),
      s('17:30', 'kettlewick', 'square.bench.3', 'left', 'sit'),
      s('19:30', 'int.hask_house', 'hale.seat', 'up', 'eat'),
      s('21:00', 'int.hask_house', 'hale.bed', 'down', 'sleep'),
    ]),
    plan('rain', { ...WET, dayOfWeek: except(FRI) }, P.weather, [
      s('6:00', 'int.smithy', 'forge.fire', 'up', 'tend'),
      s('8:00', 'int.smithy', 'counter', 'down', 'serve'),
      s('12:00', 'int.smithy', 'quench.trough', 'up', 'eat'),
      s('13:00', 'int.smithy', 'counter', 'down', 'serve'),
      s('17:00', 'int.smithy', 'anvil', 'right', 'hammer'),
      s('20:00', 'int.hask_house', 'hale.seat', 'up', 'eat'),
      s('21:30', 'int.hask_house', 'hale.bed', 'down', 'sleep'),
    ]),
    // Snow: the forge is the warmest room in Kettlewick and he lets the old folk sit by it.
    plan('snow', { ...SNOW, dayOfWeek: except(FRI) }, P.weather, [
      s('6:00', 'int.smithy', 'forge.fire', 'up', 'tend'),
      s('8:00', 'int.smithy', 'counter', 'down', 'serve'),
      s('12:00', 'int.smithy', 'forge.fire', 'up', 'warm'),
      s('13:00', 'int.smithy', 'counter', 'down', 'serve'),
      s('17:00', 'int.smithy', 'anvil', 'right', 'hammer'),
      s('19:30', 'int.hask_house', 'hale.seat', 'up', 'eat'),
      s('21:00', 'int.hask_house', 'hale.bed', 'down', 'sleep'),
    ]),
    // The first snow week of winter he carries charcoal to the shrine.
    plan('winter_charcoal', { season: 'winter', day: [1, 7], dayOfWeek: SUN }, P.special, [
      s('6:30', 'int.smithy', 'forge.fire', 'up', 'tend'),
      s('8:00', 'terrace_road', 'shrine.roadside.2', 'up', 'rest'),
      s('10:00', 'shrine_ruins', 'courtyard.gate', 'up', 'deliver'),
      s('11:00', 'shrine_ruins', 'stone_table', 'left', 'sit'),
      s('13:00', 'int.smithy', 'counter', 'down', 'serve'),
      s('18:00', 'hollow_stair', 'lodge.porch', 'right', 'sit'),
      s('21:00', 'int.hask_house', 'hale.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
