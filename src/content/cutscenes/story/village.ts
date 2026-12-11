/**
 * The village wakes (owner: scenes-c): the Ninefold Ring in Kettlewick square at dusk after the FIRST relighting
 * (Elder Oriel's speech, villagers drifting in), one shorter reaction per later lantern (2-8) with a line from the
 * villager most tied to it, and the invitation when eight burn and the grey thins off Cloudgate.
 * Spots: README_kettlewick.md (ring lanterns `struct.ring_<rite>` round the crane at 52-59, 39-45).
 */
import type { SceneDef } from '@/systems/cutscenes/types';
import { all, NINE, RING_LINES, RING_WATCHERS, say, T, villager, type Step } from './_lib';

const SQUARE = { map: 'kettlewick', zone: 'festival.square', time: [1020, 1410] as [number, number] };
const anyLit = { any: NINE.filter((n) => n.rite !== 'moon').map((n) => ({ flag: `rite.${n.rite}` })) };

/** Watchers drift in from the lanes (staggered, not waited on). */
function drift(list: typeof RING_WATCHERS, stagger = 0.5): Step[] {
  return list.map((w, i) => ({
    do: 'seq', steps: [
      { do: 'wait', s: i * stagger },
      villager(w.npc, T(w.from[0], w.from[1]), w.facing, { alpha: 0 }),
      { do: 'together', steps: [
        { do: 'actor', id: w.npc, alpha: 1, s: 0.8 },
        { do: 'move', actor: w.npc, to: T(w.at[0], w.at[1]), pace: 'slow', facing: w.facing, find: true },
      ] },
    ],
  }));
}

const ringFirst: SceneDef = {
  id: 'story.ring.first',
  when: { ...SQUARE, cond: all(anyLit, { notFlag: 'story.ring_first' }), delay: 0.6, priority: 12 },
  steps: [
    { do: 'actor', id: 'me', player: true },
    { do: 'together', steps: [
      { do: 'atmosphere', preset: 'dusk', s: 3 },
      { do: 'music', id: null, fade: 2.5 },
      { do: 'camera', pan: T(56, 46), s: 2.4 },
      { do: 'move', actor: 'me', to: T(56, 47), pace: 'slow', facing: 'up', find: true },
    ] },
    { do: 'story.ring', rite: 'first', id: 'ring', flare: true },
    { do: 'wait', s: 1.2 },
    { do: 'music', id: 'dusk', fade: 3 },
    { do: 'together', steps: [
      ...drift(RING_WATCHERS, 0.55),
      [{ do: 'wait', s: 1.6 }, villager('oriel', T(48, 37), 'down', { alpha: 0 }), { do: 'actor', id: 'oriel', alpha: 1, s: 0.6 },
        { do: 'move', actor: 'oriel', path: [T(50, 40), T(57, 47)], pace: 'slow', facing: 'up', find: true }],
    ] },
    { do: 'face', actor: 'me', toward: 'oriel' },
    { do: 'face', actor: 'oriel', toward: 'ring' },
    say('oriel', ['Well. Would you look at that.']),
    say('oriel', ["Nine of these round the crane, and I've walked past them cold every evening for twenty years.", 'Touched them, some nights. Never told anyone why.']),
    { do: 'face', actor: 'oriel', toward: 'me' },
    say('oriel', ["{e:sad}Ottilie used to say the Wardens weren't angry. Only waiting.", 'I thought it was the sort of thing you tell children so they will go to bed.']),
    { do: 'face', actor: 'oriel', toward: 'ring' },
    { do: 'camera', pan: 'ring', s: 1.6, lift: 18 },
    { do: 'story.ring', rite: 'first', id: 'ring', flare: true },
    say('oriel', ["One. It's only one.", "{e:happy}...Somebody fetch Berto's kettle. I think we'll be standing here a while."]),
    { do: 'emote', actor: 'berto', emote: 'happy', s: 1.4 },
    say('berto', ['{e:happy}Already on the boil, Elder!']),
    { do: 'camera', pan: T(56, 45), s: 1.4 },
    { do: 'face', actor: 'posy', toward: 'ring' },
    say('posy', ['Light kept.']),
    { do: 'together', steps: [
      { do: 'emote', actor: 'wren', emote: 'happy', s: 1.6 },
      [{ do: 'wait', s: 0.3 }, { do: 'emote', actor: 'pim', emote: 'music', s: 1.6 }],
      [{ do: 'wait', s: 0.6 }, { do: 'emote', actor: 'yew', emote: 'love', s: 1.6 }],
      [{ do: 'wait', s: 0.9 }, { do: 'emote', actor: 'garrick', emote: 'happy', s: 1.6 }],
    ] },
    { do: 'say', speaker: 'The square', text: ['Light kept. ...Light kept.'] },
    say('lune', ["I'll put it on the round. First new lamp on the round since I was a girl."]),
    { do: 'wait', s: 1 },
    { do: 'atmosphere', clear: true, s: 2.5, wait: true },
    { do: 'flag', flag: 'story.ring_first' },
  ],
};

/** One reaction per later lantern: the same staging, a different voice. */
function reaction(rite: string): SceneDef {
  const r = RING_LINES[rite];
  const watchers = RING_WATCHERS.filter((w) => w.npc !== r.npc).slice(0, 4);
  return {
    id: `story.ring.${rite}`,
    when: { ...SQUARE, cond: all({ flag: [`rite.${rite}`, 'story.ring_first'] }, { notFlag: `story.first_light.${rite}` }), delay: 0.6, priority: 8 },
    steps: [
      { do: 'actor', id: 'me', player: true },
      { do: 'together', steps: [
        { do: 'atmosphere', preset: 'dusk', s: 2.5 },
        { do: 'camera', pan: T(56, 46), s: 2 },
        { do: 'move', actor: 'me', to: T(56, 47), pace: 'slow', facing: 'up', find: true },
        ...drift(watchers, 0.5),
        [{ do: 'wait', s: 0.8 }, villager(r.npc, T(62, 49), 'up', { alpha: 0 }), { do: 'actor', id: r.npc, alpha: 1, s: 0.6 },
          { do: 'move', actor: r.npc, to: T(58, 47), pace: 'slow', facing: 'up', find: true }],
      ] },
      { do: 'story.ring', rite, id: 'ring', flare: true },
      { do: 'camera', pan: 'ring', s: 1.4, lift: 18 },
      { do: 'face', actor: r.npc, toward: 'ring' },
      say(r.npc, r.lines, r.emotion),
      { do: 'together', steps: watchers.map((w, i) => [{ do: 'wait', s: i * 0.35 }, { do: 'emote', actor: w.npc, emote: i % 2 ? 'happy' : 'music', s: 1.5 }]) },
      { do: 'say', speaker: 'The square', text: ['Light kept.'] },
      { do: 'atmosphere', clear: true, s: 2, wait: true },
      { do: 'flag', flag: `story.ring_seen.${rite}` },
    ],
  };
}

/** Eight burn: the grey pulls back off the summit and Cloudgate shows against the dusk. */
const invitation: SceneDef = {
  id: 'story.invitation',
  when: { map: ['farm', 'kettlewick', 'terrace_road'], cond: all({ flag: 'cloudgate.open' }, { notFlag: 'rite.moon' }), time: [960, 1380], delay: 1, priority: 15 },
  steps: [
    { do: 'actor', id: 'me', player: true },
    { do: 'together', steps: [
      { do: 'atmosphere', preset: 'dusk', s: 3 },
      { do: 'music', id: 'pass', fade: 3 },
    ] },
    { do: 'face', actor: 'me', dir: 'up' },
    { do: 'emote', actor: 'me', emote: 'exclaim', s: 1.2, wait: true },
    { do: 'camera', pan: 'me', s: 3.5, lift: 110 },
    { do: 'fx', preset: 'mist_puff', at: { actor: 'me', dy: -110 }, repeat: 4, every: 0.5 },
    { do: 'card', title: 'The grey thins', text: 'For the first time in five winters the top of the mountain stands clear against the dusk. Cloudgate Pass can be climbed.', icon: 'ui.icon.lantern', s: 4.5 },
    say('yew', ["Eight. I watched the grey come off the summit from the shrine steps, like a sheet off a bed.", "Go up when you're ready. Go at dusk; that's when she went. And plant the moonpetal I gave you before the snow."]),
    { do: 'camera', pan: 'me', s: 2 },
    { do: 'atmosphere', clear: true, s: 2.5, wait: true },
    { do: 'flag', flag: 'story.invited' },
  ],
};

export default [ringFirst, ...NINE.filter((n) => n.rite !== 'moon').map((n) => reaction(n.rite)), invitation];
