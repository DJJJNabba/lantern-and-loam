/** Just-in-time hints: crafting and the tea chain, fishing, the Hollow Stair, animals, playing together. Owner: onboarding. */
import type { HintDef } from './_types';

export default [
  // ------------------------------------------------------------------ crafting and machines
  {
    kind: 'hint', id: 'hint.craft', topic: 'crafting', title: 'Crafting', priority: 34, anchor: 'edge', hold: 1.5,
    text: 'Wood and stone in the bag? The Craft tab of [menu] makes things.',
    when: { has: ['wood', 'stone'], custom: 'enoughToCraft' },
  },
  {
    kind: 'hint', id: 'hint.place', topic: 'crafting', title: 'Placing things', priority: 33, anchor: 'target',
    text: '[use] sets it down. Pick it up again with [interact] or a tool.',
    when: { held: 'placeable', seen: 'hint.use' },
  },
  {
    kind: 'hint', id: 'hint.workbench', topic: 'crafting', title: 'The workbench', priority: 36, anchor: 'target',
    text: 'The workbench makes bigger things. Chests nearby lend wood.',
    when: { prompt: ['Craft', 'Craft*', 'Use workbench'], near: 'behavior:station' },
  },
  {
    kind: 'hint', id: 'hint.machine_load', topic: 'crafting', title: 'Machines', priority: 44, anchor: 'target',
    text: '[interact] to load it. Machines keep working while you are away.',
    when: { prompt: 'Add *', near: 'behavior:machine', radius: 2 },
    doneEvent: 'item:crafted',
  },
  {
    kind: 'hint', id: 'hint.machine_done', topic: 'crafting', title: 'Collecting', priority: 43, anchor: 'target',
    text: 'Finished! [interact] to collect. Hold more to reload at once.',
    when: { prompt: 'Collect*' },
  },
  {
    kind: 'hint', id: 'hint.cook', topic: 'crafting', title: 'Cooking', priority: 35, anchor: 'target',
    text: '[interact] to cook. Meals give more energy, and some give buffs.',
    when: { prompt: 'Cook*' },
  },
  // ------------------------------------------------------------------ the tea chain, one machine at a time
  {
    kind: 'hint', id: 'hint.tea_leaf', topic: 'tea', title: 'Fresh leaf', priority: 40, anchor: 'player',
    text: 'Fresh tea leaf! It wants withering first, then rolling.',
    when: { has: ['tea_leaf', 'tag:tea_leaf'] },
  },
  {
    kind: 'hint', id: 'hint.tea_wither', topic: 'tea', title: 'Withering', priority: 41, anchor: 'target',
    text: 'The rack wilts fresh leaf soft. Roll it next.',
    when: { near: 'machine.withering_rack', radius: 2 },
  },
  {
    kind: 'hint', id: 'hint.tea_roll', topic: 'tea', title: 'Rolling', priority: 41, anchor: 'target',
    text: 'Rolled leaf goes to the basket, or straight to the pan: green.',
    when: { near: 'machine.rolling_table', radius: 2 },
  },
  {
    kind: 'hint', id: 'hint.tea_oxidise', topic: 'tea', title: 'Oxidising', priority: 41, anchor: 'target',
    text: 'Time in the basket decides: a few hours oolong, longer black.',
    when: { near: 'machine.oxidation_basket', radius: 2 },
  },
  {
    kind: 'hint', id: 'hint.tea_fire', topic: 'tea', title: 'Firing', priority: 41, anchor: 'target',
    text: 'The pan fixes the leaf into finished tea. It burns a little wood.',
    when: { near: 'machine.firing_pan', radius: 2 },
  },
  {
    kind: 'hint', id: 'hint.tea_mist', topic: 'tea', title: 'Misty picking', priority: 30, anchor: 'clock',
    text: 'Leaf picked on a misty morning comes out finer.',
    when: { weather: 'mist', soil: 'ripe', map: 'farm' },
  },
  {
    kind: 'hint', id: 'hint.tea_brew', topic: 'tea', title: 'Brewing', priority: 30, anchor: 'player',
    text: 'Finished tea sells well, makes a fine gift, or brews into drinks.',
    when: { has: ['tag:tea', 'green_tea', 'black_tea', 'oolong_tea'] },
  },
  // ------------------------------------------------------------------ fishing
  {
    kind: 'hint', id: 'hint.rod', topic: 'fishing', title: 'Casting', priority: 50, anchor: 'target',
    text: 'Hold [use] to cast farther; let go to throw.',
    when: { held: 'tool:fishing_rod', near: 'water', radius: 4 },
  },
  {
    kind: 'hint', id: 'hint.bite', topic: 'fishing', title: 'A bite', priority: 99, anchor: 'player', duringFishing: true, ttl: 3,
    text: 'A bite! [use] now to hook it.',
    when: { fishing: 'bite' },
    done: { not: { fishing: 'bite' } },
  },
  {
    kind: 'hint', id: 'hint.tension', topic: 'fishing', title: 'The tension line', priority: 98, anchor: 'edge', duringFishing: true, ttl: 10,
    text: 'Hold [use] while it rests. Ease off when it surges!',
    when: { fishing: 'fight' },
    done: { not: { fishing: 'fight' } },
  },
  {
    kind: 'hint', id: 'hint.bait', topic: 'fishing', title: 'Bait', priority: 26, anchor: 'player',
    text: 'Use bait on your rod to tie it on. Fish bite sooner.',
    when: { has: 'category:bait', seen: 'hint.rod' },
  },
  // ------------------------------------------------------------------ the Hollow Stair
  {
    kind: 'hint', id: 'hint.depths', topic: 'depths', title: 'Going down', priority: 55, anchor: 'edge',
    text: 'Break rocks to find the stairs down. Some hide under stones.',
    when: { map: 'depths:*' },
  },
  {
    kind: 'hint', id: 'hint.waypoint', topic: 'depths', title: 'Waypoints', priority: 45, anchor: 'target',
    text: 'Light a waypoint to come back to this depth later.',
    when: { near: ['behavior:waypoint', 'behavior:waypoint_select'], radius: 3 },
  },
  {
    kind: 'hint', id: 'hint.dodge', topic: 'depths', title: 'Dodging', priority: 60, anchor: 'player',
    text: { any: 'Double-tap a direction to dodge-step. Watch for tells.', touch: 'The small button beside Use dodges. Watch for tells.' },
    when: { near: 'monster', radius: 5 },
  },
  {
    kind: 'hint', id: 'hint.hurt', topic: 'depths', title: 'Hurt', priority: 65, anchor: 'energy',
    text: 'Hurt. Eat to heal, or climb out: falling loses some finds.',
    when: { healthBelow: 0.45, map: 'depths:*' },
  },
  {
    kind: 'hint', id: 'hint.dark', topic: 'depths', title: 'Light', priority: 25, anchor: 'player',
    text: 'Deeper floors are darker. A lantern held or worn helps.',
    when: { map: 'depths:*', custom: 'deepFloor' },
  },
  {
    kind: 'hint', id: 'hint.stair_mouth', topic: 'depths', title: 'The Hollow Stair', priority: 30, anchor: 'player',
    text: 'The Stair goes down sixty floors. Garrick’s lodge sells gear.',
    when: { map: 'hollow_stair' },
  },
  // ------------------------------------------------------------------ animals and buildings
  {
    kind: 'hint', id: 'hint.animal', topic: 'animals', title: 'Animals', priority: 40, anchor: 'target',
    text: '[interact] to pet. Happy animals give better goods.',
    when: { near: 'animal', radius: 2 },
  },
  {
    kind: 'hint', id: 'hint.trough', topic: 'animals', title: 'Feeding', priority: 30, anchor: 'target',
    text: 'Fill the trough, or let them out to graze on fair days.',
    when: { near: ['behavior:feed_trough', 'behavior:water_trough'], radius: 2 },
  },
  {
    kind: 'hint', id: 'hint.carpenter', topic: 'animals', title: 'Buildings', priority: 22, anchor: 'edge',
    text: 'Ilka builds coops, barns and sheds. Find her carpentry in town.',
    when: { dayAtLeast: 4, quest: { id: 'village_intro', state: 'done' } },
  },
  // ------------------------------------------------------------------ playing together
  {
    kind: 'hint', id: 'hint.coop_join', topic: 'together', title: 'A friend arrives', priority: 80, anchor: 'edge',
    text: 'A friend has come! Chimes, quests and the farm are shared.',
    when: { coop: true },
  },
  {
    kind: 'hint', id: 'hint.emote', topic: 'together', title: 'Emotes', priority: 30, anchor: 'edge',
    text: { any: '[emote] to wave, cheer or call your friends over.', touch: 'The speech button by your controls sends emotes.' },
    when: { coop: true, seen: 'hint.coop_join', playedAtLeast: 60 },
  },
  {
    kind: 'hint', id: 'hint.coop_chest', topic: 'together', title: 'Shared chests', priority: 28, anchor: 'target',
    text: 'Chests are shared. Leave tools and seeds for each other.',
    when: { coop: true, near: 'behavior:chest', radius: 2 },
  },
  {
    kind: 'hint', id: 'hint.coop_sleep', topic: 'together', title: 'Sleeping together', priority: 45, anchor: 'clock',
    text: 'In co-op the day ends when everyone is in bed.',
    when: { coop: true, after: 1260 },
  },
] satisfies HintDef[];
