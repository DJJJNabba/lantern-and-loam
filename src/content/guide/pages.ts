/**
 * Handbook pages ("Ottilie's Almanac Notes", the Guide tab). One page per topic; each lists the hints of its topic
 * the player has met. `art` composes existing sprites into an illustration strip ('>' = arrow). Owner: onboarding.
 */
import type { GuidePageDef } from './_types';

export default [
  {
    kind: 'page', id: 'page.controls', topic: 'controls', title: 'Hands and Feet', order: 0, icon: 'ui.icon.info', always: true,
    body: [
      'Walk with {b}[move]{/b}. {b}[use]{/b} works the marked tile with whatever you hold; {b}[interact]{/b} talks, opens, reads and picks up.',
      '{b}[menu]{/b} opens the book: bag, journal, map, crafting and these notes. Pick a tool with {b}[hotbar]{/b}.',
    ],
  },
  {
    kind: 'page', id: 'page.farm', topic: 'farm', title: 'Your Farm', order: 1, icon: 'ui.icon.leaf',
    art: ['item.hoe_worn', '>', 'item.radish_seeds', '>', 'item.watering_can_worn', '>', 'item.radish'],
    body: [
      'Clear the lower field, till it, sow, and water every day you have no rain. Crops grow overnight.',
      'Ship what you can spare in the crate; it sells by morning. Tools cost energy, and food brings it back. Be in bed by two.',
    ],
  },
  {
    kind: 'page', id: 'page.water', topic: 'water', title: 'Water and Flumes', order: 2, icon: 'ui.icon.leaf',
    art: ['item.bamboo_flume', 'item.bamboo_flume', '>', 'item.drip_head', '>', 'item.rice_seeds'],
    body: [
      'Water runs downhill, and on the terraces bamboo carries it. A flume run joined to a spring, pond or well wets the soil beside it every dawn.',
      'A charged hoe swing beside water cuts a paddy. Rice and lotus want their feet wet.',
    ],
  },
  {
    kind: 'page', id: 'page.tea', topic: 'tea', title: 'Tea', order: 3, icon: 'ui.icon.leaf',
    art: ['item.tea_leaf', '>', 'obj.machine.withering_rack', '>', 'obj.machine.rolling_table', '>', 'obj.machine.oxidation_basket', '>', 'obj.machine.firing_pan'],
    body: [
      'Two leaves and a bud. Wither, roll, oxidise, fire: skip the basket for green, a little for oolong, long for black.',
      'Mist is kind to tea. Leaf picked on a misty morning is finer, and the upper terrace is mistiest of all.',
    ],
  },
  {
    kind: 'page', id: 'page.seasons', topic: 'seasons', title: 'Seasons and Mist', order: 4, icon: 'ui.icon.sun',
    art: ['ui.icon.season.spring', 'ui.icon.season.summer', 'ui.icon.season.autumn', 'ui.icon.season.winter', '>', 'ui.icon.weather.mist'],
    body: [
      'Mistbloom, Highsun, Lanternfall, Stillsnow: 28 days each. Seeds belong to seasons; crops caught by the turn wither.',
      'Rain waters for you. Mist feeds tea and mushrooms and opens the spirit paths. The wild has its own harvest: pick what you find, it grows back.',
    ],
  },
  {
    kind: 'page', id: 'page.village', topic: 'village', title: 'The Village', order: 5, icon: 'ui.icon.social',
    art: ['portrait.posy', 'portrait.odessa', 'portrait.hale'],
    body: [
      'Kettlewick is up the Switchback. Talk to people daily; gifts help, two a week each, and birthdays count double.',
      'Shops keep hours. The notice board pins requests; letters arrive in your mailbox. Hale upgrades tools in two days.',
    ],
  },
  {
    kind: 'page', id: 'page.lanterns', topic: 'lanterns', title: 'Lanterns and Wardens', order: 6, icon: 'ui.icon.lantern',
    art: ['ui.icon.lantern', '>', 'ui.icon.gift', '>', 'ui.icon.star'],
    body: [
      'Nine great lanterns stand dark. Each has an offering stone that asks for sets of things; complete them all and the lantern burns again.',
      'Every relit lantern wakes a Warden and mends part of the valley. Start with the Lantern of Loam, on your own farm.',
    ],
  },
  {
    kind: 'page', id: 'page.fishing', topic: 'fishing', title: 'Fishing', order: 7, icon: 'ui.icon.fish',
    art: ['item.fishing_rod_worn', '>', 'ui.icon.fish'],
    body: [
      'Hold to cast, let go to throw. When the float dips hard, strike at once.',
      'Then the tension line: reel while the fish rests, ease off when it surges. Too tight and the line snaps; too slack and it slips away.',
    ],
  },
  {
    kind: 'page', id: 'page.depths', topic: 'depths', title: 'The Hollow Stair', order: 8, icon: 'ui.icon.sword',
    art: ['item.pickaxe_worn', '>', 'ui.icon.lantern', '>', 'ui.icon.sword'],
    body: [
      'Below High Pasture the Stair runs sixty floors deep. Break rocks for ore and for the way down; light waypoints to return.',
      'Watch for tells and dodge-step aside. If you fall, you wake at the Lodge, a few finds lighter.',
    ],
  },
  {
    kind: 'page', id: 'page.animals', topic: 'animals', title: 'Animals', order: 9, icon: 'ui.icon.bond',
    art: ['ui.icon.hammer', '>', 'ui.icon.bond'],
    body: [
      'Ilka builds coops and barns; Bram at High Pasture sells the animals.',
      'Pet them daily, keep troughs full or let them graze on fair days, and shut them in at night. Content animals give finer goods.',
    ],
  },
  {
    kind: 'page', id: 'page.crafting', topic: 'crafting', title: 'Cooking and Crafting', order: 10, icon: 'ui.icon.craft',
    art: ['item.wood', 'item.stone', '>', 'ui.icon.craft', '>', 'ui.icon.hammer'],
    body: [
      'Hand recipes are in the Craft tab; the workbench makes bigger things and borrows from chests nearby.',
      'Machines turn harvests into goods while you sleep. Cook at a stove or campfire: meals restore more and some lend buffs.',
    ],
  },
  {
    kind: 'page', id: 'page.together', topic: 'together', title: 'Playing Together', order: 11, icon: 'ui.icon.players',
    art: ['ui.icon.players', '>', 'ui.icon.chat', 'ui.icon.emote'],
    body: [
      'Up to four can share a farm. Open your game from the Together tab and give friends the room code.',
      'Chimes, quests, lanterns and the farm are shared; bags, energy, skills and friendships are your own. The day ends when everyone sleeps.',
    ],
  },
] satisfies GuidePageDef[];
