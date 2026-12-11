/**
 * Act IV in the Hollow Stair (owner: scenes-c): Dolm's Gates on floor 30 (the Stone lantern burns), the Deep Door on
 * floor 50 (Old Kilnback relieved), and floor 60 — the Delving Dream calmed, the Wardens' Bed, Dolm's question and
 * the Firstflame taken up. Floor spots come from the generator (maps/_lib/depths README): `stairs`, `gates`, `door`,
 * `boss`, `votive.0..8`, `firstflame`, `hollow.<warden>`; landmarks `obj.depths.gate_dolm|deep_door|firstflame`.
 * Canon: lore.md §10.3-§10.5, story.md §2 Act IV.
 */
import type { SceneDef } from '@/systems/cutscenes/types';
import { all, SPOT, type Step } from './_lib';

const near = (spot: string, r: number) => ({ custom: { id: 'story.near', args: { spot, r } } });
const thump = (n: number): Step[] => [
  { do: 'camera', shake: 1.5 + n * 0.5, s: 0.3 }, { do: 'sfx', id: ['rite.thump', 'tool.pick'], pitch: 0.5 }, { do: 'wait', s: 0.7 },
];

const gates: SceneDef = {
  id: 'story.dolms_gates',
  when: { map: 'depths:30', cond: all({ flag: 'rite.stone' }, near('gates', 5)), delay: 0.3, priority: 10 },
  steps: [
    { do: 'actor', id: 'me', player: true },
    { do: 'object', id: 'gates', sheet: 'obj.depths.gate_dolm', at: SPOT('stairs', 0, 2), anim: 'closed', shadow: 'none' },
    { do: 'together', steps: [
      { do: 'camera', pan: SPOT('stairs'), s: 1.8, lift: 22 },
      { do: 'music', id: null, fade: 2 },
      { do: 'face', actor: 'me', dir: 'up' },
    ] },
    ...thump(0), ...thump(1), ...thump(2),
    { do: 'light', id: 'paw', at: SPOT('stairs', 0, -20), color: [0.75, 0.9, 1], radius: 70, intensity: 0.9, s: 1.6 },
    { do: 'actor', id: 'dolm', sheet: 'warden.dolm', at: SPOT('stairs', 44, 6), alpha: 0, lit: false, shadow: 'none', flip: true },
    { do: 'together', steps: [
      { do: 'actor', id: 'dolm', alpha: 0.55, s: 2 },
      { do: 'fx', preset: 'stone', at: SPOT('stairs', 44, 0), repeat: 3, every: 0.4 },
    ] },
    { do: 'story.whisper', text: ['A stone for a stone.'] },
    { do: 'say', text: ['Garrick said: leave a stone, and say thank you out loud. You will feel a fool. Do it anyway.'],
      choices: ['(Set a pebble down.) Thank you.', 'Thank you. ...I do feel a fool.'], default: 0, set: 'thanks' },
    { do: 'branch', var: 'thanks', eq: 0,
      then: [{ do: 'story.whisper', text: ['Counted.'] }],
      else: [{ do: 'story.whisper', text: ['Everyone does.', 'Good.'] }] },
    { do: 'together', steps: [
      { do: 'anim', actor: 'gates', anim: 'open', s: 1.4, then: 'opened' },
      { do: 'camera', shake: 2, s: 1.4 },
      { do: 'sfx', id: ['rite.thump', 'tool.pick.break'], pitch: 0.35 },
      { do: 'fx', preset: 'dust', at: SPOT('stairs'), repeat: 4, every: 0.3 },
      { do: 'music', id: 'depths_seams', fade: 4 },
    ] },
    { do: 'together', steps: [
      { do: 'actor', id: 'dolm', alpha: 0, s: 2.4 },
      { do: 'light', id: 'paw', off: true, s: 2.4 },
    ] },
    { do: 'card', title: "Dolm's Gates", text: 'Shut since 1171. Below them the Mistglass Seams, where the Hollen cut their lantern hearts.', s: 3.6 },
    { do: 'flag', flag: 'story.gates_opened' },
  ],
};

const deepDoor: SceneDef = {
  id: 'story.deep_door',
  when: { map: 'depths:50', cond: all({ flag: ['rite.stone', 'depths.boss.old_kilnback'] }, near('door', 5)), delay: 0.3, priority: 10 },
  steps: [
    { do: 'actor', id: 'me', player: true },
    { do: 'object', id: 'door', sheet: 'obj.depths.deep_door', at: SPOT('stairs', 0, 2), anim: 'closed', shadow: 'none' },
    { do: 'together', steps: [
      { do: 'camera', pan: SPOT('stairs'), s: 1.8, lift: 22 },
      { do: 'music', id: null, fade: 2.5 },
      { do: 'atmosphere', set: { vignette: 0.6, bloom: 0.7 }, s: 2 },
      { do: 'face', actor: 'me', dir: 'up' },
    ] },
    { do: 'say', speaker: 'The Deep Door', text: ['One round slab of white stone. No handle, no hinge. Carved at the height of a child\'s eyes:', '«For the one who woke me.»'] },
    { do: 'light', id: 'silver', at: SPOT('stairs', -40, -16), color: [0.75, 0.9, 1], radius: 40, intensity: 0.8, s: 1 },
    { do: 'light', id: 'silver', at: SPOT('stairs', 0, -16), radius: 70, intensity: 1, s: 2.2 },
    { do: 'anim', actor: 'door', anim: 'awake' },
    { do: 'sfx', id: ['rite.kindle', 'lantern.light'] },
    { do: 'wait', s: 1.4 },
    { do: 'story.whisper', text: ['You, then.'] },
    { do: 'together', steps: [
      { do: 'anim', actor: 'door', anim: 'open', s: 1.6, then: 'opened' },
      { do: 'sfx', id: ['rite.bloom', 'chime.gust'], pitch: 0.6 },
      { do: 'fx', preset: 'mist_puff', at: SPOT('stairs'), repeat: 3, every: 0.4 },
    ] },
    { do: 'story.whisper', text: ['Mind the warm, down there.', 'And mind the dreaming.'] },
    { do: 'light', id: 'silver', off: true, s: 2 },
    { do: 'card', title: 'The Deep Door', text: 'Sealed in 520. It did not open for Garrick in 1158, nor for your grandmother in \'50. It opens for you.', s: 3.6 },
    { do: 'atmosphere', clear: true, s: 1.5 },
    { do: 'flag', flag: 'story.deep_door' },
    { do: 'flag', flag: 'depths.deep_door' }, // the landmark object `depths.deep_door` opens on this flag
  ],
};

const votives: Step[] = Array.from({ length: 9 }, (_, i) => ({
  do: 'seq', steps: [{ do: 'wait', s: i * 0.35 }, { do: 'light', id: `v${i}`, at: SPOT(`votive.${i}`), color: [0.7, 0.85, 1], radius: 16, intensity: 0.35, s: 0.8 }],
}));

const firstflame: SceneDef = {
  id: 'story.firstflame',
  when: { map: 'depths:60', cond: all({ flag: 'depths.dream_calmed' }, { notFlag: 'story.firstflame_scene' }), delay: 2.2, priority: 20 },
  steps: [
    { do: 'actor', id: 'me', player: true },
    { do: 'together', steps: [
      { do: 'atmosphere', preset: 'hush', set: { bloom: 0.45, fogDensity: 0.2 }, s: 3 },
      { do: 'music', id: null, fade: 3 },
      { do: 'camera', pan: SPOT('boss'), s: 2 },
    ] },
    // the Dream lies down and goes back to being a dream
    { do: 'actor', id: 'dream', sheet: 'monster.delving_dream', at: SPOT('boss'), anim: 'calm', alpha: 0.85, lit: false, shadow: 'none' },
    { do: 'wait', s: 1.4 },
    { do: 'together', steps: [
      { do: 'actor', id: 'dream', alpha: 0, z: 6, s: 4.5 },
      { do: 'fx', preset: 'spirit', at: SPOT('boss'), repeat: 8, every: 0.45 },
      ...votives,
    ] },
    { do: 'actor', id: 'dream', remove: true },
    { do: 'music', id: 'depths_deep', fade: 3 },
    { do: 'camera', pan: SPOT('firstflame', 0, -10), s: 3, wait: false },
    { do: 'move', actor: 'me', to: SPOT('firstflame', 0, 18), pace: 'slow', find: true, facing: 'up' },
    { do: 'story.hollows' },
    { do: 'wait', s: 1.6 },
    { do: 'card', title: "The Wardens' Bed", text: "Nine hollows round a plinth, each the shape of a sleeper. The owl's hollow has not a speck of dust in it. Nothing has ever slept there.", s: 4.5 },
    // Dolm rises from his own hollow
    { do: 'actor', id: 'dolm', sheet: 'warden.dolm', at: SPOT('firstflame', 44, 10), alpha: 0, lit: false, shadow: 'none', light: { radius: 70, color: [0.75, 0.9, 1], intensity: 0.4, dy: -24 } },
    { do: 'together', steps: [
      { do: 'actor', id: 'dolm', alpha: 0.9, s: 2 },
      { do: 'fx', preset: 'stone', at: SPOT('firstflame', 44, 6), repeat: 3, every: 0.4 },
      { do: 'music', id: 'warden', fade: 2 },
    ] },
    { do: 'face', actor: 'me', toward: 'dolm' },
    { do: 'label', name: 'ask' },
    { do: 'story.whisper', text: ['Who is it for?'] },
    { do: 'say', text: ['(The flame waits. So does the badger.)'], choices: ['Everyone.', 'My grandmother.', 'The village.', 'Me.'], default: 0, set: 'answer' },
    { do: 'branch', var: 'answer', eq: 3, then: [{ do: 'story.whisper', text: ['Again.'] }, { do: 'goto', label: 'ask' }] },
    { do: 'story.whisper', text: ['Good.', 'That is the old answer.'] },
    { do: 'face', actor: 'me', dir: 'up' },
    { do: 'light', id: 'ff', at: SPOT('firstflame', 0, -18), color: [1, 0.75, 0.45], radius: 44, intensity: 0.7, s: 1.2 },
    { do: 'together', steps: [
      { do: 'fx', preset: 'ember', at: SPOT('firstflame', 0, -10), repeat: 5, every: 0.3 },
      { do: 'sfx', id: ['rite.kindle', 'lantern.light'] },
      { do: 'light', id: 'mine', at: { actor: 'me', dy: -10 }, color: [1, 0.7, 0.4], radius: 40, intensity: 0.65, s: 2.2 },
    ] },
    { do: 'card', title: 'The Firstflame', text: 'Your lantern takes the flame from the stone bowl. It burns on nothing, and it is warm as a held cup.', s: 4 },
    { do: 'camera', pan: SPOT('firstflame', 0, 22), s: 1.6 },
    { do: 'card', title: 'The Keeping Words', text: 'Round the plinth runs a line of Hollen marks. You copy them out by lantern light. Dorian reads knotmarks slowly; Sister Yew reads them by heart.', s: 4.5 },
    { do: 'together', steps: [
      { do: 'actor', id: 'dolm', alpha: 0, s: 2.5 },
      { do: 'atmosphere', clear: true, s: 2.5, wait: true },
    ] },
    { do: 'flag', flag: 'story.firstflame_scene' },
  ],
};

export default [gates, deepDoor, firstflame];
