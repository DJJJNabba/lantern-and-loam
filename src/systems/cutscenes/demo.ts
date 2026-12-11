/**
 * Three demonstration scenes on `dev.rite` (debug builds): they exercise the whole vocabulary and are the worked
 * examples for heart-event writers. Play with the console: `cutscene dev.walk` / `dev.choice` / `dev.apparition`.
 */
import type { SceneDef } from './types';

/** A walk-and-talk: Lune comes up the west path and walks the player to the lantern. Trigger: zone `path_west`. */
export const DEV_WALK: SceneDef = {
  id: 'dev.walk',
  when: { map: 'dev.rite', zone: 'path_west', once: true },
  steps: [
    { do: 'actor', id: 'me', player: true },
    { do: 'actor', id: 'lune', npc: 'lune', at: { spot: 'west', dx: -24 }, facing: 'right' },
    { do: 'camera', follow: 'me' },
    { do: 'together', steps: [
      { do: 'move', actor: 'lune', to: { actor: 'me', dx: -18 }, pace: 'brisk' },
      { do: 'face', actor: 'me', dir: 'left' },
    ] },
    { do: 'emote', actor: 'lune', emote: 'happy', s: 1.2, wait: true },
    { do: 'say', npc: 'lune', emotion: 'happy', text: ["You're the new one at the Ninth Step. Walk with me a bit?", 'I do this round every dusk. The big ones I only look at.'] },
    { do: 'camera', follow: 'lune' },
    { do: 'together', steps: [
      { do: 'move', actor: 'lune', path: [{ tx: 8, ty: 15 }, { tx: 12, ty: 13 }, { spot: 'lantern', dx: -10 }], pace: 'walk', facing: 'up' },
      [{ do: 'wait', s: 0.4 }, { do: 'move', actor: 'me', path: [{ tx: 8, ty: 16 }, { tx: 12, ty: 14 }, { spot: 'lantern', dx: 10 }], pace: 'walk', facing: 'up' }],
    ] },
    { do: 'camera', pan: { object: 'rite_lantern' }, s: 1.4 },
    { do: 'say', npc: 'lune', text: 'Your grandmother touched this one every evening. Lit or not.' },
    { do: 'face', actor: 'lune', toward: 'me' },
    { do: 'say', npc: 'lune', emotion: 'neutral', text: 'The stone beside it takes what it asks for. Bring it things, and see.' },
    { do: 'emote', actor: 'me', emote: 'idea', s: 1.4, wait: true },
    { do: 'flag', flag: 'dev.walk.seen' },
    { do: 'move', actor: 'lune', to: { tx: 30, ty: 15 }, pace: 'walk', wait: false },
    { do: 'wait', s: 1.2 },
    { do: 'actor', id: 'lune', alpha: 0, s: 0.8 },
  ],
};

/** A choice that branches, sets a flag, gives different things and changes friendship. No trigger. */
export const DEV_CHOICE: SceneDef = {
  id: 'dev.choice',
  steps: [
    { do: 'actor', id: 'me', player: true },
    { do: 'actor', id: 'lune', npc: 'lune', at: { actor: 'me', dx: 22 }, facing: 'left' },
    { do: 'camera', pan: { actor: 'me', dx: 11 }, s: 0.8 },
    { do: 'say', npc: 'lune', text: 'Listen. Do you hear it? Under the wind.', choices: ['A hum, low down.', "Only the wind."], set: 'heard', default: 0 },
    { do: 'branch', var: 'heard', eq: 0, then: 'heard', else: 'deaf' },
    { do: 'label', name: 'heard' },
    { do: 'emote', actor: 'lune', emote: 'exclaim', s: 1, wait: true },
    { do: 'say', npc: 'lune', emotion: 'surprised', text: "Then it's started. Here - a wick for when it does." },
    { do: 'give', item: 'tea_leaf', qty: 1 },
    { do: 'friendship', npc: 'lune', points: 60 },
    { do: 'flag', flag: 'dev.choice.heard' },
    { do: 'goto', label: 'done' },
    { do: 'label', name: 'deaf' },
    { do: 'emote', actor: 'lune', emote: 'sad', s: 1, wait: true },
    { do: 'say', npc: 'lune', text: 'Mm. Give it time. Most people only hear it once it stops.' },
    { do: 'friendship', npc: 'lune', points: 20 },
    { do: 'label', name: 'done' },
    { do: 'actor', id: 'lune', alpha: 0, s: 0.6 },
  ],
};

/** A spirit apparition at night in the field: dusk look, a faint Warden, motes, a whisper. Trigger: zone `field`, 21:00+. */
export const DEV_APPARITION: SceneDef = {
  id: 'dev.apparition',
  when: { map: 'dev.rite', zone: 'field', time: [1260, 1560], once: true },
  steps: [
    { do: 'actor', id: 'me', player: true },
    { do: 'together', steps: [
      { do: 'atmosphere', preset: 'hush', s: 2.5 },
      { do: 'music', id: null, fade: 2 },
      { do: 'camera', pan: { spot: 'apparition', dx: -10 }, s: 2 },
    ] },
    { do: 'fx', preset: 'mist_puff', at: { spot: 'apparition', dx: -26 }, repeat: 3, every: 0.4 },
    { do: 'actor', id: 'spirit', sheet: 'warden.brumble', at: { spot: 'apparition', dx: -30, dy: -6 }, alpha: 0.55, s: 2.5, lit: false, shadow: 'none', light: { radius: 90, color: [1, 0.8, 0.45], intensity: 0.7, dy: -24 } },
    { do: 'together', steps: [
      { do: 'fx', preset: 'spirit', at: { spot: 'apparition', dx: -30, dy: -22 }, repeat: 6, every: 0.35 },
      [{ do: 'face', actor: 'me', toward: 'spirit' }, { do: 'emote', actor: 'me', emote: 'question', s: 1.6, wait: true }],
    ] },
    { do: 'whisper', text: ['Not yet.', 'Soon.'] },
    { do: 'together', steps: [
      { do: 'actor', id: 'spirit', alpha: 0, z: 6, s: 2.2 },
      { do: 'atmosphere', clear: true, s: 2.5, wait: true },
    ] },
    { do: 'flag', flag: 'dev.apparition.seen' },
  ],
};

export const DEV_SCENES: SceneDef[] = [DEV_WALK, DEV_CHOICE, DEV_APPARITION];
