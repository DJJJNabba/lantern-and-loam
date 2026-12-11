/**
 * Act I staging (owner: scenes-c): the arrival at dawn with Posy waiting at the farm gate, and Posy showing the dark
 * Lantern of Loam. Story bible: docs/design/story.md §2; lore.md §11.3/§11.4; farm spots README_farm.md.
 */
import { all, say, SPOT, T, type Step } from './_lib';
import type { SceneDef } from '@/systems/cutscenes/types';

/**
 * Mistbloom 1, Year 1: the letter has been read on the title screen; you come up the lane at dawn.
 * Final-wave cut (fix-coop, qa feel "47 s / 22 presses while the clock runs"): ~20 s, four short pages, the clock
 * HELD (solo), no long walks — a fade carries you from the gate to the door. Ends at 06:10 with full energy
 * (committer `story.opening`). Host only: a co-op guest gets the short welcome beat (`story.welcome`) instead.
 */
const arrival: SceneDef = {
  id: 'story.arrival',
  holdClock: true,
  when: { map: 'farm', cond: all({ year: 1 }, { season: 'spring' }, { day: 1 }, { time: [360, 600] }, { notFlag: 'story.arrived' }, { custom: { id: 'story.not_guest' } }), delay: 0.3, priority: 20 },
  steps: [
    { do: 'fade', to: 'black', s: 0.01 },
    { do: 'atmosphere', preset: 'dawn', s: 0.01 },
    { do: 'music', id: 'dawn', fade: 1.5 },
    { do: 'actor', id: 'me', player: true, at: SPOT('gate.path', -40, 0), facing: 'right' },
    { do: 'actor', id: 'posy', npc: 'posy', at: SPOT('gate.path', 26, 0), facing: 'left' },
    { do: 'camera', pan: SPOT('gate.path', 0, -10), s: 0 },
    { do: 'fade', to: 'clear', s: 1.2 },
    { do: 'together', steps: [
      { do: 'move', actor: 'me', to: SPOT('gate.path', -6, 0), pace: 'walk' },
      [{ do: 'wait', s: 0.4 }, { do: 'emote', actor: 'posy', emote: 'exclaim', s: 0.8, wait: true }],
    ] },
    say('posy', ["There you are. I've stood at this gate since the frost came off it, and I'm older than the gate."]),
    say('posy', ["{e:happy}You walk like her. Like you're arguing with the hill and winning on points.", "Here. The key. She wanted it put in your hand, not left under a pot like a turnip."]),
    { do: 'fade', to: 'black', s: 0.5 },
    { do: 'actor', id: 'me', at: SPOT('start'), facing: 'up', s: 0 },
    { do: 'actor', id: 'posy', at: SPOT('start', 22, 6), facing: 'left', s: 0 },
    { do: 'camera', pan: SPOT('start', 8, -12), s: 0 },
    { do: 'fade', to: 'clear', s: 0.6 },
    { do: 'face', actor: 'me', toward: 'posy' },
    say('posy', ["Kettle first, then the view: her orders. After your tea, come and find me. Wick cottage, halfway up the Switchback."]),
    { do: 'together', steps: [
      { do: 'move', actor: 'posy', to: SPOT('start', 90, 30), pace: 'walk', wait: false },
      { do: 'actor', id: 'posy', alpha: 0, s: 1.1 },
    ] },
    { do: 'face', actor: 'me', dir: 'down' },
    { do: 'flag', flag: 'story.arrived' },
    { do: 'call', id: 'story.opening' },
  ],
};

/** Walking near the dark Lantern of Loam for the first time: Posy comes up the stone path to tell you whose it was. */
const posyLantern: SceneDef = {
  id: 'story.posy_lantern',
  when: { map: 'farm', cond: all({ flag: 'lantern.loam.found' }, { notFlag: 'story.loam_shown' }, { time: [360, 1260] }), delay: 0.8, priority: 5 },
  steps: [
    { do: 'actor', id: 'me', player: true },
    { do: 'actor', id: 'posy', npc: 'posy', at: T(27, 48), facing: 'up', alpha: 0 },
    { do: 'camera', pan: T(27, 41), s: 1.6 },
    { do: 'together', steps: [
      { do: 'actor', id: 'posy', alpha: 1, s: 0.6 },
      { do: 'move', actor: 'posy', path: [T(27, 45), T(28, 42)], pace: 'slow', facing: 'up' },
    ] },
    { do: 'face', actor: 'me', toward: 'posy' },
    say('posy', ["Found it on your own. Good. I had half a speech ready and it was mostly complaints."]),
    { do: 'face', actor: 'posy', dir: 'up' },
    { do: 'camera', pan: SPOT('lantern_loam', 0, -26), s: 1.8 },
    say('posy', ["That's the Lantern of Loam. Brumble's. The toad's.", "Your grandmother kept it lit forty years and more. Fed it every new moon, wiped the panes with her sleeve, talked to it like a cow."]),
    say('posy', ["{e:sad}Dark since '96. At the end she couldn't carry two up the hill, so she chose the Moon, up on the Pass. And then she couldn't carry that either.", 'Stubborn as a gatepost. Wouldn\'t let anyone else carry anything.']),
    { do: 'camera', pan: T(27, 41), s: 1.2 },
    say('posy', ["The stone takes what the farm grows. A season at a time. Fill it, and see what wakes.", "{e:happy}Brumble's in no hurry, and neither is spring. Neither, I'd say, are you. Ha!"]),
    { do: 'emote', actor: 'me', emote: 'idea', s: 1.4, wait: true },
    { do: 'move', actor: 'posy', path: [T(27, 45), T(27, 49)], pace: 'slow', wait: false },
    { do: 'actor', id: 'posy', alpha: 0, s: 2.4 },
    { do: 'flag', flag: 'story.loam_shown' },
  ] as Step[],
};

export default [arrival, posyLantern];
