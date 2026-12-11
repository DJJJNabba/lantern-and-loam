/**
 * Storyline 5 — Mist Sister (cast.md Part II). Keyed to hob_is_missing → undelivered_letter_read; the rest of the
 * revelation lives in Sable's friendship scenes (sable.ts: the bridge, the letter read aloud, the unmasking) and
 * Nessa's 9 (the letter handed over). The coda walks the Long Night lantern round with Corra beside Lune.
 * Flags set here: none.
 */
import {
  MIST, all, anyOf, bond, by, cast, choose, close, emote, face, fx, h, leave, light, look, me, near, open, pan, pose, prop,
  quest, S, say, scene, sfx, stroll, T, together, wait, walk,
} from './_kit';

const GLOW: [number, number, number] = [0.55, 0.85, 1];
const FLAME: [number, number, number] = [1, 0.75, 0.45];

export default [
  scene({
    id: 'village.story.mist.hob', talks: ['sable'], kind: 'story', title: 'Hob Is Missing (the masked figure)', serves: 'hob_is_missing: Follow the mist / Speak to the masked figure',
    when: { map: 'cedarhush', time: [h(6), h(18)], cond: all(MIST, quest('hob_is_missing'), near('spirit_path.start', 3)) },
    steps: [
      ...open({
        cam: S('spirit_path.start', 0, 6),
        look: 'hush',
        music: null,
        actors: [
          cast('sable', S('spirit_path.start', -4, 0), 'down'), prop('hob', 'wild.cat', S('spirit_path.start', 10, 8), { anim: 'sit' }),
          me(S('spirit_path.start', 30, 50), 'up'),
        ],
      }),
      light('eyes', by('sable', 0, -26), 14, GLOW, { intensity: 0.7 }),
      fx('mist_puff', S('spirit_path.start', 0, 20), { repeat: 3, every: 0.6 }),
      walk('me', S('spirit_path.start', 24, 28), 'slow'), face('me', 'up'),
      emote('me', 'exclaim', 1),
      sfx('animal.cat', by('hob'), 0.7),
      say('sable', 'neutral', "Stop there. The stones are listening. They do not mind you. They mind running."),
      say('sable', 'neutral', "The cat followed the breath down from the Switchback. Cats are the only ones who walk in mist without being asked."),
      walk('hob', by('me', -8, 2), 30, { anim: 'walk.right', then: 'sit' }), sfx('animal.purr', by('me'), 0.6),
      say('sable', 'neutral', "He sat on the third stone all night and told the fox what he thought of it. The fox listened. Foxes are polite to cats."),
      say('sable', 'neutral', "There. Take him to the tea-woman. She will have her coat on. She will have put it on twice."),
      ...choose('sable', 'neutral', "Go.", ["Who are you?", "Thank you."], [
        [say('sable', 'neutral', "A reader. Of mist. Of water. Not of names. Names are not read here."), bond('sable', 20)],
        [say('sable', 'neutral', "Thanks are for the cat. He chose to be found."), bond('sable', 20)],
      ]),
      wait(0.8), pose('hob', 'stretch', 1.2),
      say('sable', 'neutral', "He does not like this one. He likes the ranger's bread. Everyone likes something dry on this mountain."),
      say('sable', 'neutral', "Do not tell her who carried him. Say: the mist gave him back."),
      fx('mist_puff', S('spirit_path.start', -4, 0), { repeat: 3, every: 0.4 }), leave('sable', 1.6),
      look(null, 2),
      ...close(),
    ],
  }),

  scene({
    id: 'village.story.mist.posy_knows', kind: 'story', title: 'I Know That Walk (Posy watches the road)', serves: 'after hob_is_missing (story.sable.met)',
    when: { map: 'terrace_road', time: [h(9), h(18)], cond: all(MIST, { flag: 'story.sable.met' }, near('wick_cottage.garden', 10)) },
    steps: [
      ...open({
        cam: S('wick_cottage.garden', -30, 10),
        look: 'hush',
        actors: [
          cast('posy', S('wick_cottage.door', 6, 8), 'down'), prop('hob', 'wild.cat', S('wick_cottage.door', -8, 12), { anim: 'sit' }),
          me(S('wick_cottage.door', 30, 20), 'left'),
          cast('sable', S('wick_cottage.garden.2', 40, 80), 'left', { alpha: 0.7 }),
        ],
      }),
      say('posy', 'neutral', "Sprout. Hush a minute. Look down the road. No, don't point. Just look."),
      pan(S('wick_cottage.garden.2', 0, 70), 1.6),
      walk('sable', S('wick_cottage.garden', -60, 80), 'slow'),
      say('posy', 'neutral', "Heel first. Like the road's asleep and she'd rather not wake it."),
      pan(S('wick_cottage.garden', -30, 10), 1.4),
      say('posy', 'sad', "I knew a girl who walked like that. Up these steps, every new moon, with oil for a lantern that wasn't hers yet."),
      wait(1.2),
      ...choose('posy', 'neutral', "You'll have met her, in the cedars. With Hob.", ["She said the mist gave him back.", "Who was the girl?"], [
        [say('posy', 'happy', "Did she. Did she now. ...That's a very polite lie. I taught somebody that lie once."), bond('posy', 30)],
        [say('posy', 'neutral', "Not my story, sprout. Hush. Some people need their faces a while longer."), bond('posy', 30)],
      ]),
      { do: 'actor', id: 'sable', alpha: 0, s: 1.6 },
      say('posy', 'neutral', "There. Gone. She'll never come within forty steps of my garden. She thinks I'd know her."),
      say('posy', 'happy', "I would. Put the kettle on. And leave a cup on the wall. Just one. She'll know who it's from."),
      sfx('animal.purr', by('hob'), 0.6),
      ...close(),
    ],
  }),

  scene({
    id: 'village.story.mist.yew_guessed', talks: ['yew'], kind: 'story', title: 'What Yew Guessed', serves: 'undelivered_letter_read: Ask Sister Yew what she has guessed',
    when: { map: 'int.shrine_hall', time: [h(12), h(21)], cond: anyOf(all(quest('undelivered_letter_read'), { not: { hasItem: { id: 'corra_letter' } } }), { flag: 'story.corra.letter' }) },
    steps: [
      ...open({ cam: T(11, 9), look: 'dusk', actors: [cast('yew', S('meditation.mat'), 'up', { anim: 'sit' }), me(S('entry'), 'up')] }),
      light('c1', S('altar', -16, -6), 28, FLAME, { flicker: 0.25 }), light('c2', S('altar', 16, -6), 28, FLAME, { flicker: 0.25 }),
      say('yew', 'neutral', "Come and sit. You have the face of someone carrying a question up a hundred steps."),
      walk('me', S('meditation.mat', 18, 4), 'slow'), face('me', 'left'), pose('me', 'sit'),
      wait(1),
      say('yew', 'neutral', "You want to know what I guessed. And when."),
      say('yew', 'neutral', "Eleven winters ago a masked woman sat down beside me on the steps in mist. She said nothing. Neither did I."),
      say('yew', 'neutral', "On the third morning she swept a leaf off the step with the side of her foot. Left foot. Twice, quick, like a cat burying something."),
      say('yew', 'sad', "Amsel Tarrow swept exactly like that. So did the girl she taught. I watched them both on these steps for years."),
      wait(1.2),
      ...choose('yew', 'neutral', "So. I guessed on the third morning. I have never said the name. Not even in here.", ["Why not?", "She's lucky to have had you."], [
        [say('yew', 'neutral', "Because she came up here to be nobody for a while. Somebody ought to let her."), bond('yew', 40)],
        [say('yew', 'happy', "Lucky. Hm. We sit. She reads. I listen to nothing. It suits us both."), bond('yew', 40)],
      ]),
      say('yew', 'neutral', "She will take the mask off when there is someone on the other side of it she can bear to see. Not before. Not for us."),
      say('yew', 'happy', "I suspect that person paints lanterns."),
      ...close(1.2),
    ],
  }),

  scene({
    id: 'village.story.mist.round', kind: 'story', title: 'Light Kept (Corra walks the round beside Lune)', serves: 'after the unmasking (story.corra.unmasked); Long Night coda',
    when: { map: 'kettlewick', time: [h(17, 30), h(21)], cond: all({ flag: 'story.corra.unmasked' }, { season: 'winter', day: 28 }, near('from.terrace_road', 10)) },
    steps: [
      ...open({
        cam: S('from.terrace_road', 0, -20),
        look: 'night',
        music: 'festival.winter',
        actors: [
          cast('lune', S('from.terrace_road', -16, -60), 'down'), cast('sable', S('from.terrace_road', 4, -64), 'down'),
          me(S('from.terrace_road', 20, -24), 'up'), cast('posy', S('from.terrace_road', -40, -20), 'right'),
        ],
      }),
      light('l1', by('lune', 4, -16), 40, FLAME, { flicker: 0.12 }), light('l2', by('sable', 4, -16), 40, FLAME, { flicker: 0.12 }),
      together(walk('lune', S('from.terrace_road', -10, -8), 'slow'), walk('sable', S('from.terrace_road', 10, -10), 'slow')),
      { do: 'light', id: 'l1', at: by('lune', 4, -16), s: 0.1 }, { do: 'light', id: 'l2', at: by('sable', 4, -16), s: 0.1 },
      say('lune', 'happy', "Last post, {player}. The Switchback head. Corra lit this one before I could walk."),
      { do: 'say', speaker: 'Corra', voice: 'voice.soft', emotion: 'happy', text: "You lit it at nine, with a stool. You set your sleeve on fire. Gently." },
      say('posy', 'happy', "Corra Tarrow. Took your time, girl. Took your sweet time."),
      { do: 'say', speaker: 'Corra', voice: 'voice.soft', emotion: 'sad', text: "...Granny Posy. I'm sorry I never came within forty steps of your garden." },
      say('posy', 'happy', "Forty-one, I counted. Come for tea Sunday. Bring your sister. Bring your appetite. Bring nothing else."),
      walk('lune', S('from.terrace_road', 0, -2), 'slow'), face('lune', 'down'),
      pose('lune', 'use', 1), sfx('lantern.light', S('from.terrace_road'), 0.9), light('post', S('from.terrace_road', 0, -18), 70, FLAME, { flicker: 0.1 }),
      fx('sparkle', S('from.terrace_road', 0, -24), { count: 8 }),
      wait(1.4),
      say('lune', 'neutral', "There. That's the round. Every post on the mountain."),
      ...choose('lune', 'neutral', "Corra says we should leave this one lit all year. I said that's a waste of oil.", ["Leave it lit.", "For whoever's still out there."], [
        [say('lune', 'happy', "Outvoted. Fine. Fine!"), bond('lune', 30)],
        [{ do: 'say', speaker: 'Corra', voice: 'voice.soft', emotion: 'happy', text: "Yes. For whoever's still out there. Someone kept one lit for me." }, bond('sable', 40)],
      ]),
      say('posy', 'happy', "Light kept."),
      say('lune', 'happy', "Light kept."),
      { do: 'say', speaker: 'Corra', voice: 'voice.soft', emotion: 'happy', text: "Light kept." },
      ...close(2),
    ],
  }),
];
