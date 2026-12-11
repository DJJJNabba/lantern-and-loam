/** Just-in-time hints: seasons, weather and mist, foraging, the village, lanterns. Owner: onboarding. */
import type { HintDef } from './_types';

export default [
  // ------------------------------------------------------------------ time, seasons, weather, wild things
  {
    kind: 'hint', id: 'hint.clock', topic: 'seasons', title: 'Days', priority: 25, anchor: 'clock', hold: 2,
    text: 'Days run from 6 in the morning to 2 at night. Use them well.',
    when: { playedAtLeast: 160, map: 'kind:outdoor' },
  },
  {
    kind: 'hint', id: 'hint.rain', topic: 'seasons', title: 'Rain', priority: 48, anchor: 'clock', hold: 1.5,
    text: 'Rain! It waters every outdoor crop for you today.',
    when: { weather: ['rain', 'storm'], map: 'kind:outdoor' },
  },
  {
    kind: 'hint', id: 'hint.mist', topic: 'seasons', title: 'Mist', priority: 48, anchor: 'clock', hold: 1.5,
    text: 'Mist: tea and mushrooms thrive, and spirit paths open.',
    when: { weather: 'mist', map: 'kind:outdoor' },
  },
  {
    kind: 'hint', id: 'hint.storm', topic: 'seasons', title: 'Storms', priority: 20, anchor: 'clock',
    text: 'Storms bring down branches. Good firewood tomorrow.',
    when: { weather: 'storm', map: 'kind:outdoor', seen: 'hint.rain' },
  },
  {
    kind: 'hint', id: 'hint.season_end', topic: 'seasons', title: 'Season’s end', priority: 44, anchor: 'clock',
    text: 'The season ends soon. Crops out of season wither.',
    when: { custom: 'seasonEnding', soil: 'planted' },
  },
  {
    kind: 'hint', id: 'hint.new_season', topic: 'seasons', title: 'A new season', priority: 46, anchor: 'clock',
    text: 'A new season. New seeds at the Pantry, new things in the wild.',
    when: { custom: 'newSeason' },
  },
  {
    kind: 'hint', id: 'hint.winter', topic: 'seasons', title: 'Stillsnow', priority: 30, anchor: 'clock',
    text: 'Little grows outdoors now. Forage, fish, delve and visit.',
    when: { season: 'winter', map: 'kind:outdoor' },
  },
  {
    kind: 'hint', id: 'hint.forage', topic: 'seasons', title: 'Foraging', priority: 40, anchor: 'target',
    text: 'Something wild! [interact] to pick it. More grows back.',
    when: { near: 'behavior:forage', radius: 2 },
    doneEvent: 'forage:picked',
  },
  {
    kind: 'hint', id: 'hint.tree', topic: 'seasons', title: 'Felling trees', priority: 35, anchor: 'target',
    text: 'Trees take a few axe swings. Stumps give extra wood.',
    when: { held: 'tool:axe', aim: 'behavior:tree' },
    doneEvent: 'tree:felled',
  },
  {
    kind: 'hint', id: 'hint.glade', topic: 'seasons', title: 'Spirit paths', priority: 34, anchor: 'player',
    text: 'The brambles here melt into wisps on misty days.',
    when: { near: 'node.bramble', radius: 3, map: 'cedarhush' },
  },
  // ------------------------------------------------------------------ the village
  {
    kind: 'hint', id: 'hint.talk', topic: 'village', title: 'Neighbours', priority: 50, anchor: 'target',
    text: '[interact] to say hello. A daily chat builds a friendship.',
    when: { near: 'npc', radius: 2 },
    doneEvent: 'npc:talked',
  },
  {
    kind: 'hint', id: 'hint.gift', topic: 'village', title: 'Gifts', priority: 30, anchor: 'target',
    text: 'Hold something and [interact] to give it. Two gifts a week.',
    when: { near: 'npc', radius: 2, custom: 'giftable', seen: 'hint.talk', dayAtLeast: 1 },
    doneEvent: 'npc:gifted',
  },
  {
    kind: 'hint', id: 'hint.birthday', topic: 'village', title: 'Birthdays', priority: 38, anchor: 'edge',
    text: 'Someone in the village has a birthday today. Gifts count extra.',
    when: { custom: 'birthdayToday', seen: 'hint.talk' },
  },
  {
    kind: 'hint', id: 'hint.bonds', topic: 'village', title: 'Bonds', priority: 36, anchor: 'edge',
    text: 'A new bond! Friendships show in the Social tab of [menu].',
    when: { event: 'npc:hearts' },
  },
  {
    kind: 'hint', id: 'hint.shop', topic: 'village', title: 'Shops', priority: 45, anchor: 'target',
    text: '[interact] at the counter to buy and sell. Shops keep hours.',
    when: { prompt: ['Shop', 'Shop*'] },
    doneEvent: 'ui:open',
  },
  {
    kind: 'hint', id: 'hint.closing', topic: 'village', title: 'Opening hours', priority: 26, anchor: 'clock',
    text: 'Most shops close around evening. Some rest on Sundays.',
    when: { map: 'kettlewick', after: 960 },
  },
  {
    kind: 'hint', id: 'hint.board', topic: 'village', title: 'The notice board', priority: 40, anchor: 'target',
    text: 'Requests are pinned here. [interact] to read and take one.',
    when: { near: 'behavior:notice_board', radius: 3 },
  },
  {
    kind: 'hint', id: 'hint.mail', topic: 'village', title: 'Letters', priority: 32, anchor: 'edge',
    text: 'Letters wait in the mailbox by your door. Some hold gifts.',
    when: { custom: 'unreadMail', dayAtLeast: 1 },
  },
  {
    kind: 'hint', id: 'hint.deliver', topic: 'village', title: 'Deliveries', priority: 42, anchor: 'target',
    text: 'They want what you hold: [interact] to hand it over.',
    when: { prompt: 'Hand over*' },
  },
  {
    kind: 'hint', id: 'hint.forge', topic: 'village', title: 'Tool upgrades', priority: 30, anchor: 'player',
    text: 'Hale upgrades tools with bars and chimes. It takes two days.',
    when: { has: ['copper_bar', 'iron_bar'] },
  },
  {
    kind: 'hint', id: 'hint.almanac', topic: 'village', title: 'The Almanac', priority: 18, anchor: 'edge',
    text: 'Everything you grow, catch and find goes in the Almanac.',
    when: { dayAtLeast: 2, any: [{ event: 'fish:caught' }, { event: 'crop:harvested' }, { event: 'forage:picked' }] },
  },
  {
    kind: 'hint', id: 'hint.archive', topic: 'village', title: 'The Archive', priority: 28, anchor: 'player',
    text: 'Relics and minerals? Dorian’s Archive will display them.',
    when: { has: ['category:relic', 'category:mineral', 'tag:relic'] },
  },
  // ------------------------------------------------------------------ lanterns and wardens
  {
    kind: 'hint', id: 'hint.lantern', topic: 'lanterns', title: 'The great lanterns', priority: 52, anchor: 'target',
    text: 'A dark lantern. Its stone asks for offerings: [interact].',
    when: { near: ['behavior:rite_offering', 'behavior:rite_lantern'], radius: 3 },
    doneEvent: 'ui:open',
  },
  {
    kind: 'hint', id: 'hint.offering', topic: 'lanterns', title: 'Offerings', priority: 34, anchor: 'edge',
    text: 'Offerings can be given bit by bit. Anyone can add to them.',
    when: { event: 'rite:offered' },
  },
  {
    kind: 'hint', id: 'hint.relit', topic: 'lanterns', title: 'A Warden wakes', priority: 40, anchor: 'edge',
    text: 'A lantern burns again, and its Warden has woken.',
    when: { event: 'rite:relit' },
  },
] satisfies HintDef[];
