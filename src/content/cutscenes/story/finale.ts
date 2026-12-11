/**
 * Act VI (owner: scenes-c): the night before the ninth lantern, and THE FINALE on Cloudgate Pass.
 * Canon: lore.md §10.6 + §4.2 Hush; story.md §9; staging spots README_wilds_b.md "Finale staging" (`finale.1..28`
 * inner/outer arcs facing the lantern, `warden.<key>` arc behind it, `hush.sleep` the snowbank, `cloud_sea`).
 *
 * The finale replaces the generic Moon awakening: it triggers when the player stands on the saddle with the Moon
 * rite complete (the Firstflame set on the Kindling Stone through the offering) and lights the lantern itself through
 * the rites committer `rite.relight`. If the Moon was lit some other way (a co-op partner, the generic awakening),
 * the same scene starts at Hush's waking. Budget ~4.5 min; every beat is skippable; outcomes commit on skip.
 */
import type { SceneDef } from '@/systems/cutscenes/types';
import { ACCENT, all, NINE, REFRAIN, say, SPOT, T, VERSES, type Step } from './_lib';

/** The answering lanterns, in the order they flare down the mountain (story.md §9.4), on the eastern cloud sea. */
const ANSWER: [string, number, number][] = [
  ['herd', 51, 17], ['hearth', 53, 22], ['stone', 50, 27], ['stream', 52, 32], ['grove', 49, 37], ['craft', 53, 41], ['leaf', 50, 46], ['loam', 52, 51],
];

const eve: SceneDef = {
  id: 'story.night_before',
  when: { map: 'int.farmhouse', time: [1080, 1560], cond: all({ custom: { id: 'story.moon_eve' } }, { notFlag: 'story.night_before' }), delay: 1, priority: 15 },
  steps: [
    { do: 'actor', id: 'me', player: true },
    { do: 'together', steps: [
      { do: 'atmosphere', preset: 'night', s: 2 },
      { do: 'music', id: 'letter', fade: 2.5 },
      { do: 'move', actor: 'me', to: T(8, 6), pace: 'slow', facing: 'down', find: true },
      { do: 'camera', pan: T(8, 6), s: 1.6 },
    ] },
    { do: 'light', id: 'ff', at: T(10, 5, 0, -6), color: [1, 0.75, 0.45], radius: 44, intensity: 0.9, flicker: 0.12, s: 1.5 },
    { do: 'wait', s: 1.2 },
    { do: 'sfx', id: ['door.open', 'ui.page'] },
    { do: 'actor', id: 'posy', npc: 'posy', at: SPOT('entry'), facing: 'up', alpha: 0 },
    { do: 'actor', id: 'posy', alpha: 1, s: 0.6 },
    { do: 'move', actor: 'posy', to: T(8, 7, 0, 4), pace: 'slow', facing: 'up' },
    { do: 'face', actor: 'me', toward: 'posy' },
    say('posy', ["I saw your lamp from the Switchback. Couldn't sleep either. Old women don't, much."]),
    say('posy', ['She went up every Long Night for fifty-three years. Came down every time looking ten years younger and complaining about her knees.',
      '{e:sad}The last time, Hollis carried her down. She never said she was sorry she went. Only that she was sorry she stopped.']),
    say('posy', ["Go at dusk. That's when she went. And don't look so surprised if you've company on the path.",
      "{e:happy}Sleep, if you can. If you can't, lie down and look as if you are."]),
    { do: 'move', actor: 'posy', to: SPOT('entry'), pace: 'slow', wait: false },
    { do: 'actor', id: 'posy', alpha: 0, s: 1.6 },
    { do: 'face', actor: 'me', dir: 'right' },
    { do: 'story.vo', lines: ['It was never a thing one person could carry,', 'which is the whole point of it.'], hand: 'ottilie' },
    { do: 'atmosphere', clear: true, s: 2, wait: true },
    { do: 'flag', flag: 'story.night_before' },
  ],
};

const lit = (rite: string, tx: number, ty: number): Step => ({
  do: 'seq', steps: [
    { do: 'fx', preset: 'sparkle', at: T(tx, ty, 0, -4), count: 6 },
    { do: 'light', id: `far.${rite}`, at: T(tx, ty, 0, -4), color: ACCENT[rite], radius: 16, intensity: 1, flicker: 0.1, s: 0.9 },
  ],
});

const climb: Step[] = [
  { do: 'fade', to: 'black', s: 0.9 },
  { do: 'atmosphere', preset: 'dusk', s: 0.01 },
  { do: 'music', id: null, fade: 1 },
  { do: 'ambience', layers: { wind: 0.7 }, fade: 1 },
  { do: 'actor', id: 'me', player: true, at: T(28, 31), facing: 'up' },
  { do: 'story.crowd', set: 'finale', from: 'south' },
  { do: 'camera', pan: T(28, 27), s: 0 },
  { do: 'fade', to: 'clear', s: 2.4 },
  { do: 'camera', follow: 'me' },
  { do: 'together', steps: [
    { do: 'move', actor: 'me', path: [T(28, 25), T(28, 21), T(28, 16), T(28, 12)], pace: 'slow', facing: 'up' },
    { do: 'story.crowd', set: 'finale', walk: true },
    [{ do: 'wait', s: 6 }, { do: 'atmosphere', preset: 'night', s: 10 }],
  ] },
  { do: 'camera', follow: null },
  { do: 'wait', s: 1.6 },
  { do: 'face', actor: 'me', dir: 'down' },
  { do: 'camera', pan: T(28, 15), s: 2.6 },
  { do: 'emote', actor: 'me', emote: 'exclaim', s: 1.2, wait: true },
  say('posy', ["{e:happy}You didn't think we'd let you carry it up alone? Tilly tried that for fifty years.", "We're done with that. Go on. We're right here."]),
  { do: 'together', steps: [
    { do: 'emote', actor: 'oriel', emote: 'happy', s: 1.4 },
    [{ do: 'wait', s: 0.4 }, { do: 'emote', actor: 'hollis', emote: 'love', s: 1.4 }],
    [{ do: 'wait', s: 0.8 }, { do: 'emote', actor: 'pim', emote: 'music', s: 1.4 }],
  ] },
];

const lighting: Step[] = [
  { do: 'face', actor: 'me', dir: 'up' },
  { do: 'camera', pan: T(28, 10), s: 2.2 },
  { do: 'say', text: ['(You set your lantern on the Kindling Stone. The Firstflame leans toward the dark heart above it.)', '(Say the names.)'],
    choices: ['"Ottilie Lark."', '(Say them under your breath.)'], default: 0, set: 'names' },
  { do: 'light', id: 'kindle', at: SPOT('kindling_stone', 8, -6), color: [1, 0.75, 0.45], radius: 34, intensity: 1, flicker: 0.12, s: 0.8 },
  { do: 'sfx', id: ['lantern.light', 'rite.kindle'] },
  { do: 'together', steps: [
    { do: 'ambience', layers: { 'night.hush': 0.4 }, fade: 3 },
    { do: 'atmosphere', set: { wind: 0, gust: 0 }, s: 3 },
    { do: 'wait', s: 3 },
  ] },
  // the heart catches by itself
  { do: 'sfx', id: ['rite.kindle', 'lantern.light'], at: T(28, 7, 0, -26) },
  { do: 'light', id: 'flame', at: T(28, 7, 0, -26), color: [1, 0.85, 0.6], radius: 8, intensity: 0.7, flicker: 0.3, s: 0.8 },
  { do: 'light', id: 'flame', radius: 30, intensity: 1, s: 1.6 },
  { do: 'rite.theatre', rite: 'moon', lit: true },
  { do: 'call', id: 'rite.relight', args: { rite: 'moon' } },
  { do: 'commit' },
  { do: 'light', id: 'flame', off: true, s: 0.6, wait: false },
  { do: 'music', id: 'finale', fade: 2 },
  // the light goes out through the cloud like a ring on water
  { do: 'together', steps: [
    { do: 'sfx', id: ['rite.bloom', 'chime.gust'] },
    { do: 'light', id: 'ring', at: T(28, 7, 0, -10), color: ACCENT.moon, radius: 520, intensity: 0.36, s: 4.5, ease: 'out' },
    { do: 'fx', preset: 'ripple', at: T(28, 9), repeat: 3, every: 0.8 },
    { do: 'fx', preset: 'spirit', at: T(28, 7), count: 16, speed: 2.2 },
    { do: 'camera', pan: T(30, 11), s: 4 },
  ] },
  { do: 'light', id: 'ring', off: true, s: 2.5, wait: false },
  // eight answer, far below, one under another
  { do: 'camera', pan: SPOT('cloud_sea', 40, 30), s: 2.8 },
  { do: 'together', steps: [
    { do: 'camera', pan: T(46, 48), s: 15 },
    ...ANSWER.map(([rite, tx, ty], i) => ({ do: 'seq', steps: [{ do: 'wait', s: 1.2 + i * 1.65 }, lit(rite, tx, ty)] })),
  ] },
  { do: 'wait', s: 1.2 },
  { do: 'card', title: 'Far below', text: 'In Kettlewick square the Ninefold Ring blazes, all nine at once, and the people still awake come out in their slippers to look up.', icon: 'ui.icon.lantern', s: 4 },
  { do: 'camera', pan: T(30, 10), s: 4.5 },
];

const hushWakes: Step[] = [
  { do: 'camera', pan: SPOT('hush.sleep', -10, 0), s: 1.6 },
  { do: 'music', id: null, fade: 1.5 },
  { do: 'together', steps: [
    { do: 'fx', preset: 'snow_puff', at: SPOT('hush.sleep'), repeat: 5, every: 0.3 },
    { do: 'camera', shake: 1, s: 1.4 },
    { do: 'actor', id: 'hush', sheet: 'warden.hush', at: SPOT('hush.sleep', 2, 10), alpha: 0, z: -8, scale: 0.92, lit: false, shadow: 'none', light: { radius: 110, color: ACCENT.moon, intensity: 0.6, dy: -30 } },
  ] },
  { do: 'actor', id: 'hush', alpha: 0.95, z: 0, scale: 1, s: 2.6, ease: 'out' },
  { do: 'wait', s: 1.4 },
  // the wings fill the sky; no sound at all
  { do: 'together', steps: [
    { do: 'actor', id: 'hush', scale: 1.45, z: 6, s: 1.4, ease: 'out' },
    { do: 'light', id: 'wings', at: SPOT('hush.sleep', 0, -30), color: ACCENT.moon, radius: 300, intensity: 0.45, s: 1.4 },
  ] },
  { do: 'wait', s: 1.2 },
  { do: 'together', steps: [
    { do: 'actor', id: 'hush', scale: 1, z: 0, s: 2 },
    { do: 'light', id: 'wings', off: true, s: 2 },
  ] },
];

const hushSpeaks: Step[] = [
  { do: 'camera', pan: T(30, 10), s: 1.4 },
  { do: 'face', actor: 'me', toward: 'hush' },
  { do: 'story.whisper', text: ['{player}.'], s: 2.4 },
  { do: 'wait', s: 0.8 },
  { do: 'story.whisper', text: ['Ottilie.'], s: 2.2 },
  { do: 'wait', s: 1.8 },
  { do: 'story.whisper', text: ["She said you'd come. She said it every Long Night.\nI heard."], s: 4.5 },
  // the grey lifts; every bell on the mountain rings once, far below
  { do: 'together', steps: [
    { do: 'atmosphere', set: { fogDensity: 0, saturation: 1.02, tint: [0.94, 0.99, 1.08], bloom: 0.7 }, s: 5 },
    { do: 'fx', preset: 'glow_motes', at: T(28, 12), repeat: 4, every: 0.8 },
    { do: 'seq', steps: [
      { do: 'sfx', id: ['bell.shrine', 'rite.bell'], volume: 0.6 }, { do: 'wait', s: 0.9 },
      { do: 'sfx', id: ['rite.bell', 'bell.hand'], volume: 0.45, pitch: 1.2 }, { do: 'wait', s: 0.7 },
      { do: 'sfx', id: ['chime.gust', 'rite.bell'], volume: 0.4 }, { do: 'wait', s: 0.8 },
      { do: 'sfx', id: ['bell.hand', 'rite.bell'], volume: 0.35, pitch: 0.8 },
    ] },
  ] },
  { do: 'music', id: 'finale', fade: 3 },
];

/** The eight arrive on their places behind the lantern as the village sings their verses. */
const song: Step[] = [
  // Hush lifts off the snowbank to its own place at the end of the arc, leaving room for the others
  { do: 'together', steps: [
    { do: 'actor', id: 'hush', at: SPOT('warden.hush', 0, 6), z: 4, s: 2.6, ease: 'inOut' },
    { do: 'fx', preset: 'snow_puff', at: SPOT('hush.sleep'), count: 8 },
    { do: 'camera', pan: T(28, 9), s: 2.6 },
  ] },
  { do: 'actor', id: 'hush', z: 0, s: 0.8 },
  ...NINE.filter((n) => n.rite !== 'moon').map((n, i): Step => ({
    do: 'together', steps: [
      { do: 'seq', steps: [
        { do: 'actor', id: `w.${n.key}`, sheet: `warden.${n.key}`, at: SPOT(`warden.${n.key}`, 0, 4), alpha: 0, scale: 0.8, lit: false, shadow: 'none', bob: n.key === 'vesper' ? 2 : 0, flip: i >= 4 },
        { do: 'together', steps: [
          { do: 'actor', id: `w.${n.key}`, alpha: 0.9, s: 1.4 },
          { do: 'fx', preset: 'spirit', at: SPOT(`warden.${n.key}`), count: 10 },
          { do: 'light', id: `wl.${n.key}`, at: SPOT(`warden.${n.key}`, 0, -20), color: ACCENT[n.rite], radius: 54, intensity: 0.55, s: 1.4 },
        ] },
      ] },
      { do: 'story.whisper', text: [VERSES[n.rite].join('\n')], s: 3.1, speaker: i === 0 ? 'the village sings' : undefined },
    ],
  })),
  { do: 'story.whisper', text: [VERSES.moon.join('\n')], s: 3.6 },
  { do: 'camera', pan: T(28, 13), s: 1.8 },
  { do: 'together', steps: [
    { do: 'story.wave' },
    { do: 'story.whisper', text: [REFRAIN.join('\n')], s: 5 },
  ] },
  { do: 'face', actor: 'posy', toward: T(28, 8) },
  say('posy', ['{e:sad}Light kept, Tilly.', '{e:happy}...Light kept.']),
];

const truth: Step[] = [
  { do: 'camera', pan: T(30, 10), s: 1.6 },
  { do: 'story.whisper', text: ['It was never a bargain.\nOnly company.'], s: 3.2 },
  { do: 'story.whisper', text: ['We slept because we thought\neveryone had gone.'], s: 3.4 },
  { do: 'story.whisper', text: ['You are still here.'], s: 2.6 },
  { do: 'story.whisper', text: ['So are we.'], s: 2.6 },
];

const lastLetter: Step[] = [
  { do: 'camera', pan: 'me', s: 2, lift: 30 },
  { do: 'story.vo', lines: ["The Wardens aren't angry. They're waiting.", "There's a difference, and it matters.", 'I hope whoever comes looks up.', '~They came, Tilly.'], hand: 'ottilie' },
  { do: 'face', actor: 'me', dir: 'up' },
];

const dawn: Step[] = [
  { do: 'together', steps: [
    { do: 'camera', pan: T(30, 7), s: 6, lift: 40 },
    { do: 'atmosphere', preset: 'dawn', set: { ambient: [0.84, 0.7, 0.78], tint: [1.05, 0.94, 0.92], fogDensity: 0.08, fogColor: [0.86, 0.74, 0.8], bloom: 0.34, vignette: 0.34, saturation: 1.05 }, s: 7 },
    { do: 'light', id: 'sun', at: T(55, 4), color: [1, 0.78, 0.58], radius: 300, intensity: 0.28, s: 7 },
    { do: 'story.wave', dim: true },
    { do: 'actor', id: 'hush', alpha: 0.5, s: 6 },
    ...NINE.filter((n) => n.rite !== 'moon').flatMap((n): Step[] => [
      { do: 'actor', id: `w.${n.key}`, alpha: 0.45, s: 6 },
      { do: 'light', id: `wl.${n.key}`, off: true, s: 6 },
    ]),
    { do: 'fx', preset: 'glow_motes', at: T(28, 10), repeat: 5, every: 1 },
  ] },
  { do: 'wait', s: 2.5 },
  { do: 'fade', to: 'black', s: 2.6 },
  { do: 'story.card', title: 'Light Kept', text: 'Every lantern on the mountain burns. The mist is silver and gentle again, and the year turns on, the way years do.', s: 6 },
  { do: 'story.credits' },
  { do: 'rite.theatre', rite: 'moon', lit: null },
  { do: 'travel', map: 'int.farmhouse', spot: 'bed', facing: 'down' },
  // post-game flags, the "Lanterns Kept" page, and the long night ends: free play resumes next morning
  { do: 'call', id: 'story.finale_done' },
  { do: 'commit' },
];

const finale: SceneDef = {
  id: 'story.finale',
  when: {
    map: 'cloudgate', zone: 'finale', delay: 0.6, priority: 30,
    cond: all({ flag: 'cloudgate.open' }, { notFlag: 'story.postgame' }, { any: [{ custom: { id: 'story.moon_ready' } }, { flag: 'rite.moon' }] }),
  },
  steps: [
    { do: 'branch', flag: 'rite.moon', then: 'after' },
    ...climb,
    ...lighting,
    ...hushWakes,
    { do: 'goto', label: 'speak' },
    { do: 'label', name: 'after' },
    // the Moon already burns (lit some other way): Hush is awake on its snowbank, the village gathers around you
    { do: 'atmosphere', preset: 'night', s: 0.01 },
    { do: 'actor', id: 'me', player: true },
    { do: 'story.crowd', set: 'finale' },
    { do: 'rite.theatre', rite: 'moon', lit: true },
    { do: 'actor', id: 'hush', sheet: 'warden.hush', at: SPOT('hush.sleep', 2, 10), alpha: 0.95, lit: false, shadow: 'none', light: { radius: 110, color: ACCENT.moon, intensity: 0.6, dy: -30 } },
    { do: 'music', id: 'finale', fade: 2 },
    { do: 'label', name: 'speak' },
    ...hushSpeaks,
    ...song,
    ...truth,
    ...lastLetter,
    ...dawn,
  ],
};

export default [eve, finale];
