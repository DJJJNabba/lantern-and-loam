/**
 * Just-in-time hints: controls, the menu book, the tracker, saving. Owner: onboarding.
 * Text: at most two short lines; glyph tokens ([use] [interact] [menu] [move] [tap] ...) draw for the input mode.
 */
import type { HintDef } from './_types';

export default [
  {
    kind: 'hint', id: 'hint.move', topic: 'controls', title: 'Walking', priority: 95, hold: 1.2,
    text: {
      kbm: '[move] to walk about. The field is just below the house.',
      gamepad: '[move] to walk about. The field is just below the house.',
      touch: 'Drag the left side to walk, or [tap] where you want to go.',
    },
    when: { custom: 'notMoved', playedAtLeast: 0.5, map: 'kind:outdoor' },
    done: { custom: 'moved' },
  },
  {
    kind: 'hint', id: 'hint.mailbox', topic: 'controls', title: 'The mailbox', priority: 90, anchor: 'target',
    text: '[interact] Grandmother left you a letter.',
    when: { near: 'furn.mailbox', radius: 3, quest: 'grandmother_letter' },
    done: { not: { quest: 'grandmother_letter' } },
  },
  {
    kind: 'hint', id: 'hint.interact', topic: 'controls', title: 'Interacting', priority: 60, anchor: 'target',
    text: '[interact] talks, opens, reads and picks things up.',
    when: { prompt: '*', seen: 'hint.move', not: { near: 'furn.mailbox', radius: 3 } },
    doneEvent: ['npc:talked', 'forage:picked', 'ui:open'],
  },
  {
    kind: 'hint', id: 'hint.hotbar', topic: 'controls', title: 'Choosing a tool', priority: 70, anchor: 'hotbar', hold: 1.5,
    text: {
      kbm: '[hotbar] Number keys or the wheel pick what you hold.',
      gamepad: '[hotbar] Bumpers step through your tools.',
      touch: '[tap] a slot below to hold that tool or seed.',
    },
    when: { seen: 'hint.move', quest: 'first_radishes', playedAtLeast: 6 },
    done: { custom: 'hotbarChanged' },
  },
  {
    kind: 'hint', id: 'hint.use', topic: 'controls', title: 'Using tools', priority: 65, anchor: 'target',
    text: {
      kbm: '[use] works the marked tile. Point with the mouse or face it.',
      gamepad: '[use] works the marked tile in front of you.',
      touch: '[use] works the marked tile. Or [tap] a tile close by.',
    },
    when: { held: 'tool:any', useOk: true, seen: 'hint.move' },
    done: { custom: 'usedTool' },
  },
  {
    kind: 'hint', id: 'hint.marker', topic: 'controls', title: 'Where next', priority: 35, anchor: 'edge', hold: 1.5,
    text: 'The little lantern at the edge points to your next task.',
    when: { custom: 'markerOffscreen', playedAtLeast: 40 },
  },
  {
    kind: 'hint', id: 'hint.menu', topic: 'controls', title: 'The menu book', priority: 40, anchor: 'edge', hold: 2,
    text: '[menu] opens your bag, journal, map, crafting and this guide.',
    when: { playedAtLeast: 75, seen: 'hint.use' },
    doneEvent: 'ui:open',
  },
  {
    kind: 'hint', id: 'hint.journal', topic: 'controls', title: 'The journal', priority: 30, anchor: 'edge', hold: 2,
    text: { kbm: '[journal] lists every task. The tracker shows one.', gamepad: '[journal] lists every task. The tracker shows one.', touch: '[tap] the task note at the top left for your journal.' },
    when: { custom: 'severalQuests', playedAtLeast: 100 },
  },
  {
    kind: 'hint', id: 'hint.map', topic: 'controls', title: 'The map', priority: 30, anchor: 'edge', hold: 2,
    text: { kbm: '[map] The map shows the valley and where folk go.', gamepad: '[menu] The Map tab shows the valley and where folk go.', touch: '[menu] The Map tab shows the valley and where folk go.' },
    when: { map: ['terrace_road', 'kettlewick', 'cedarhush', 'paddies'] },
  },
  {
    kind: 'hint', id: 'hint.charge', topic: 'controls', title: 'Charging', priority: 45, anchor: 'target',
    text: 'Hold [use] to charge: a better tool works a wider patch.',
    when: { held: ['tool:hoe', 'tool:watering_can', 'tool:sickle'], heldTier: 1 },
  },
  {
    kind: 'hint', id: 'hint.pinch', topic: 'controls', title: 'Zoom', priority: 10, modes: ['touch'], anchor: 'edge',
    text: '[pinch] with two fingers to zoom the world in or out.',
    when: { playedAtLeast: 420, mode: 'touch' },
  },
  {
    kind: 'hint', id: 'hint.drag', topic: 'controls', title: 'Dragging to plant', priority: 25, modes: ['touch'], anchor: 'hotbar',
    text: '[drag] a seed from the hotbar onto soil to plant it there.',
    when: { mode: 'touch', has: 'seed', soil: 'empty', seen: 'hint.plant' },
  },
  {
    kind: 'hint', id: 'hint.longpress', topic: 'controls', title: 'Details', priority: 8, modes: ['touch'], anchor: 'edge',
    text: 'In menus, [hold] a stack to read about it or split it.',
    when: { mode: 'touch', playedAtLeast: 600, seen: 'hint.menu' },
  },
  {
    kind: 'hint', id: 'hint.save', topic: 'controls', title: 'Saving', priority: 50, anchor: 'edge',
    text: 'The farm saves itself every morning when you wake.',
    when: { event: 'day:start', dayAtLeast: 1 },
  },
] satisfies HintDef[];
