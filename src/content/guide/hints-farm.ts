/** Just-in-time hints: the farming loop, energy, water and flumes. Owner: onboarding. */
import type { HintDef } from './_types';

export default [
  // ------------------------------------------------------------------ clearing, tilling, planting
  {
    kind: 'hint', id: 'hint.clear', topic: 'farm', title: 'Clearing the field', priority: 55, anchor: 'target',
    text: 'Weeds want the sickle, twigs the axe, stones the pickaxe.',
    when: { near: 'behavior:node', radius: 2, map: 'farm' },
    doneEvent: 'node:broken',
  },
  {
    kind: 'hint', id: 'hint.till', topic: 'farm', title: 'Tilling', priority: 58, anchor: 'target',
    text: 'The hoe turns grass into soil. [use] on open ground.',
    when: { held: 'tool:hoe', use: 'Till', useOk: true, aim: 'tillable' },
    done: { aim: 'soil' },
  },
  {
    kind: 'hint', id: 'hint.hoe_first', topic: 'farm', title: 'Find your hoe', priority: 52, anchor: 'hotbar', hold: 1.5,
    text: { any: 'The hoe is first on your hotbar. Hold it to till.', touch: '[tap] the hoe, first on your hotbar, to till.' },
    when: { quest: 'first_radishes', not: { any: [{ held: 'tool:hoe' }, { event: 'crop:planted' }, { soil: 'empty' }] }, seen: 'hint.clear', playedAtLeast: 30, map: 'farm' },
    done: { held: 'tool:hoe' },
  },
  // ------------------------------------------------------------------ each tool, the first time it is in hand
  {
    kind: 'hint', id: 'hint.tool_axe', topic: 'farm', title: 'The axe', priority: 48, anchor: 'player', hold: 0.8,
    text: 'The axe: twigs, branches, stumps and, with patience, trees.',
    when: { held: 'tool:axe', seen: 'hint.move' },
    doneEvent: ['node:broken', 'tree:felled'],
  },
  {
    kind: 'hint', id: 'hint.tool_pickaxe', topic: 'farm', title: 'The pickaxe', priority: 48, anchor: 'player', hold: 0.8,
    text: 'The pickaxe breaks stones. Big boulders need a better one.',
    when: { held: 'tool:pickaxe', seen: 'hint.move' },
    doneEvent: 'node:broken',
  },
  {
    kind: 'hint', id: 'hint.tool_sickle', topic: 'farm', title: 'The sickle', priority: 48, anchor: 'player', hold: 0.8,
    text: 'The sickle cuts weeds and grass, and reaps some crops.',
    when: { held: 'tool:sickle', seen: 'hint.move' },
    doneEvent: ['node:broken', 'crop:harvested'],
  },
  {
    kind: 'hint', id: 'hint.tool_can', topic: 'farm', title: 'The kettle-can', priority: 47, anchor: 'player', hold: 0.8,
    text: 'The kettle-can waters soil. Fill it at the pond or the well.',
    when: { held: 'tool:watering_can', seen: 'hint.move', not: { any: [{ custom: 'drySown' }, { seen: 'hint.water' }] } },
  },
  {
    kind: 'hint', id: 'hint.plant', topic: 'farm', title: 'Planting', priority: 57, anchor: 'target',
    text: 'Hold the seeds and [use] on tilled soil. One seed a tile.',
    when: { has: 'seed', soil: 'empty' },
    doneEvent: 'crop:planted',
    done: { soil: 'planted' },
  },
  {
    kind: 'hint', id: 'hint.water', topic: 'farm', title: 'Watering', priority: 56, anchor: 'target',
    text: 'New seeds drink every day. [use] the kettle-can on them.',
    when: { custom: 'drySown', has: 'tool:watering_can' },
    done: { not: { custom: 'drySown' } },
  },
  {
    kind: 'hint', id: 'hint.refill', topic: 'farm', title: 'Refilling the can', priority: 54, anchor: 'player',
    text: 'The can is dry. [use] it on the pond, a stream or the well.',
    when: { custom: 'canEmpty' },
    done: { not: { custom: 'canEmpty' } },
  },
  {
    kind: 'hint', id: 'hint.grow', topic: 'farm', title: 'Growing', priority: 20, anchor: 'edge',
    text: 'Crops grow overnight. Radishes are ready in a few days.',
    when: { soil: 'planted', not: { custom: 'drySown' }, event: 'crop:planted', count: 3 },
  },
  {
    kind: 'hint', id: 'hint.harvest', topic: 'farm', title: 'Harvesting', priority: 50, anchor: 'target',
    text: 'Ripe! [interact] to pull it up.',
    when: { near: 'ripe', radius: 2 },
    doneEvent: 'crop:harvested',
  },
  {
    kind: 'hint', id: 'hint.ship', topic: 'farm', title: 'Shipping', priority: 45, anchor: 'target',
    text: '[interact] drops it in the crate. You are paid by morning.',
    when: { prompt: 'Ship*' },
    doneEvent: 'item:shipped',
  },
  {
    kind: 'hint', id: 'hint.crate', topic: 'farm', title: 'The shipping crate', priority: 22, anchor: 'edge',
    text: 'Anything in the shipping crate by night sells by morning.',
    when: { event: 'crop:harvested', map: 'farm' },
  },
  {
    kind: 'hint', id: 'hint.fertilizer', topic: 'farm', title: 'Fertilizer', priority: 30, anchor: 'player',
    text: 'Fertilizer goes on tilled soil before you sow. Better crops.',
    when: { held: 'category:fertilizer' },
  },
  {
    kind: 'hint', id: 'hint.scarechime', topic: 'farm', title: 'Crows', priority: 15, anchor: 'edge',
    text: 'Crows pick at fresh seed. A scare-chime keeps them off.',
    when: { event: 'crop:planted', dayAtLeast: 2, map: 'farm' },
  },
  {
    kind: 'hint', id: 'hint.evening', topic: 'farm', title: 'Evenings', priority: 40, anchor: 'clock',
    text: 'Evening. Bed before 2 at night, or you drop where you stand.',
    when: { after: 1200, map: 'kind:outdoor' },
  },
  {
    kind: 'hint', id: 'hint.midnight', topic: 'farm', title: 'Too late', priority: 60, anchor: 'clock',
    text: 'Past midnight! Get to bed soon.',
    when: { after: 1440, seen: 'hint.evening' },
  },
  {
    kind: 'hint', id: 'hint.bed', topic: 'farm', title: 'Sleeping', priority: 45, anchor: 'target',
    text: '[interact] to sleep. Crops grow and goods sell overnight.',
    when: { prompt: 'Sleep*' },
  },
  // ------------------------------------------------------------------ energy and food
  {
    kind: 'hint', id: 'hint.energy', topic: 'farm', title: 'Energy', priority: 62, anchor: 'energy',
    text: 'Tired hands. Every swing costs energy; food brings it back.',
    when: { energyBelow: 0.3 },
  },
  {
    kind: 'hint', id: 'hint.exhausted', topic: 'farm', title: 'Exhausted', priority: 70, anchor: 'energy',
    text: 'Nearly spent. Eat something, or head home to bed.',
    when: { energyBelow: 0.08, seen: 'hint.energy' },
  },
  {
    kind: 'hint', id: 'hint.eat', topic: 'crafting', title: 'Eating', priority: 35, anchor: 'player',
    text: 'Hold food and [use] to eat it. Cooked dishes do more.',
    when: { held: 'edible', energyBelow: 0.85 },
    doneEvent: 'item:eaten',
  },
  // ------------------------------------------------------------------ water and flumes
  {
    kind: 'hint', id: 'hint.flume', topic: 'water', title: 'Bamboo flumes', priority: 40, anchor: 'player',
    text: 'Lay flumes from water. Soil beside them is wet every dawn.',
    when: { has: 'bamboo_flume' },
  },
  {
    kind: 'hint', id: 'hint.flume_place', topic: 'water', title: 'A flume run', priority: 38, anchor: 'target',
    text: 'Start beside water; each piece must touch the last.',
    when: { held: 'bamboo_flume', seen: 'hint.flume' },
  },
  {
    kind: 'hint', id: 'hint.flume_dry', topic: 'water', title: 'A dry flume', priority: 36, anchor: 'target',
    text: 'A pale flume is dry: the run is broken or a gate is shut.',
    when: { custom: 'dryFlumeNear' },
  },
  {
    kind: 'hint', id: 'hint.paddy', topic: 'water', title: 'Paddies', priority: 42, anchor: 'target',
    text: 'Charge the hoe on soil beside water to cut a paddy for rice.',
    when: { held: 'tool:hoe', heldTier: 1, near: 'water', radius: 2, soil: 'tilled' },
  },
  {
    kind: 'hint', id: 'hint.paddy_seed', topic: 'water', title: 'Rice', priority: 32, anchor: 'player',
    text: 'Rice and lotus grow in flooded paddies, beside water.',
    when: { has: ['tag:paddy', 'rice_seeds'] },
  },
  {
    kind: 'hint', id: 'hint.drip', topic: 'water', title: 'Drip heads', priority: 28, anchor: 'player',
    text: 'A drip head on a flume waters the whole square around it.',
    when: { has: 'drip_head' },
  },
] satisfies HintDef[];
