/**
 * Ottilie's letters as reading beats (owner: scenes-c). The story system plays `story.letter.<mailId>` right after
 * the local player closes the letter (mail `ottilie_*`, story.md §5): the music turns to `letter`, the world goes soft
 * and one line of hers stays in the air in her hand. No `when` trigger: the mail read is the trigger.
 */
import type { SceneDef } from '@/systems/cutscenes/types';
import type { Step } from './_lib';

const beat = (mail: string, lines: string[], extra: Step[] = [], hand: 'ottilie' | 'posy' = 'ottilie'): SceneDef => ({
  id: `story.letter.${mail}`,
  letterbox: true,
  steps: [
    { do: 'actor', id: 'me', player: true },
    { do: 'music', id: 'letter', fade: 1.5 },
    { do: 'together', steps: [
      { do: 'atmosphere', preset: 'memory', s: 2.4 },
      { do: 'camera', pan: 'me', s: 1.4, lift: 20 },
    ] },
    ...extra,
    { do: 'story.vo', lines, hand },
    { do: 'wait', s: 0.6 },
    { do: 'atmosphere', clear: true, s: 2, wait: true },
  ],
});

export default [
  beat('ottilie_tea_chest', ["There's one bush left. It's tough.", "It'll have waited."]),
  beat('ottilie_duck_letter', ['Everything on this mountain listens,', 'if you talk to it long enough.', 'Come back in the dark and you\'ll find the door open.']),
  beat('ottilie_almanac_last', ['Walked to the Ring. Touched them all. Cold.', 'Said their names anyway.', 'I hope whoever comes looks up.', '~They came, Tilly.'], [
    { do: 'face', actor: 'me', dir: 'up' },
    { do: 'camera', pan: 'me', s: 2.2, lift: 70 },
  ]),
  beat('ottilie_moon_notes', ['Set your own lantern on the Kindling Stone.', 'Then sit down and wait.', 'You will feel foolish. Wait anyway.']),
  beat('ottilie_to_posy', ['You were always the better picker.', 'I was only ever the more stubborn.']),
];
