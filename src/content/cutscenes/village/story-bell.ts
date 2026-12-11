/**
 * Storyline 2 — The Bell for the Shrine (cast.md Part II). Keyed to bell_first_cast → bell_old_moulds →
 * bell_casting (bell_out_loud is the courtable Tobin/Hale "Out Loud" scene, another writer's). The pay-off is the
 * new bell's first ring at the shrine on the Long Night, with Tobin, Hale and Yew. Flags set here: none.
 */
import {
  all, anyOf, appear, bond, by, cast, choose, close, emote, face, fx, h, light, lightOff, look, me, music, near, open,
  pan, pose, prop, quest, S, say, scene, sfx, shake, T, together, wait, walk,
} from './_kit';

const MOLTEN: [number, number, number] = [1, 0.55, 0.2];

export default [
  scene({
    id: 'village.story.bell.cracked', kind: 'story', title: 'Ninety-Two Seconds (the night pour)', serves: 'bell_first_cast',
    when: { map: 'kettlewick', time: [h(21), h(25)], cond: all(quest('bell_first_cast'), near('forge.yard', 10)) },
    steps: [
      ...open({
        cam: S('forge.yard', -20, 10),
        look: 'night',
        actors: [
          cast('tobin', S('forge.yard'), 'down'), me(S('forge.yard', 30, 30), 'left'),
          cast('hale', S('door.hask_house', 0, -4), 'right', { alpha: 0.85 }),
        ],
      }),
      light('pit', S('forge.yard', 0, 14), 64, MOLTEN, { flicker: 0.35 }),
      say('tobin', 'happy', "Shh! Shh. Come here, quick. You're just in time. Pour number— I've lost count. Pour number many."),
      walk('me', S('forge.yard', 18, 14), 'walk'), face('me', 'left'),
      pose('tobin', 'use', 1.4), sfx('forge.bellows', S('forge.yard'), 0.6), fx('sparks', S('forge.yard', 0, 10), { count: 10 }),
      sfx('cook.sizzle', S('forge.yard', 0, 14), 0.8),
      say('tobin', 'neutral', "Now we wait. Count with me. Out loud, it helps. One. Two."),
      wait(1.2),
      say('tobin', 'neutral', "...Eighty-nine. Ninety. Ninety-one."),
      wait(0.8),
      sfx('res.crack', S('forge.yard', 0, 14), 1, 0.6), shake(1.5, 0.3), fx('dust', S('forge.yard', 0, 12), { count: 8 }),
      { do: 'light', id: 'pit', intensity: 0.3, s: 0.8 },
      emote('tobin', 'sad', 1.6),
      say('tobin', 'sad', "Ninety-two. Every time. Every single time it cracks at ninety-two."),
      say('tobin', 'neutral', "The shrine bell cracked twenty years ago. I'm going to cast her a new one. In secret. So Dad doesn't—"),
      pan(S('door.hask_house', 0, -10), 1.4),
      say('hale', 'neutral', "(to himself) ...Pit's wet. Cools too fast at the lip. Hrm."),
      { do: 'actor', id: 'hale', alpha: 0, s: 1.2 }, sfx('door.close', S('door.hask_house'), 0.4),
      pan(S('forge.yard', -20, 10), 1.2),
      ...choose('tobin', 'neutral', "Did you hear something? Never mind. What do I need?", ["Copper. And something to wax the mould.", "Maybe ask your father."], [
        [say('tobin', 'happy', "Copper! And resin, for the mould. Nobody keeps bees up here any more. You're brilliant. Five bars. Three resin."), bond('tobin', 30)],
        [say('tobin', 'sad', "Dad? Dad calls bells toys. He'd melt it down for door hinges."), say('tobin', 'neutral', "...Copper and resin. Five bars, three resin. I'll try again."), bond('tobin', 30)],
      ]),
      ...close(),
    ],
  }),

  scene({
    id: 'village.story.bell.blessing', talks: ['oriel', 'ilka'], kind: 'story', title: "The Reeve's Blessing (honour the old bell)", serves: 'bell_old_moulds: reeve, Ilka, Garrick',
    when: { map: 'int.elder_hall', time: [h(9), h(16, 30)], cond: quest('bell_old_moulds') },
    steps: [
      ...open({
        cam: T(15, 6),
        actors: [
          cast('oriel', S('reeve.desk'), 'down'), cast('tobin', S('reeve.desk.front', -16, 4), 'up'), cast('ilka', S('reeve.desk.front', 18, 4), 'up'),
          me(S('entry'), 'up'),
        ],
        music: 'hall',
      }),
      say('tobin', 'happy', "There you are! Elder, this is my bellows-and-copper person. They're why there's going to be a bell."),
      walk('me', S('reeve.desk.front', 0, 18), 'walk'), face('me', 'up'),
      say('oriel', 'neutral', "A new bell for the shrine. I approve in principle. Principle is cheap. Here is my price."),
      say('oriel', 'neutral', "The old bell is not scrapped. Not melted. Not made into anything useful. It hangs beside the new one, cracked, and is honoured."),
      say('tobin', 'surprised', "Beside it? But it can't ring properly any more."),
      say('oriel', 'sad', "Neither can I, Tobin. We keep things on this mountain. That is the whole of the job."),
      sfx('ui.unfold', S('reeve.desk'), 0.8), pose('ilka', 'use', 1),
      say('ilka', 'neutral', "Which is why I drew a frame with two arms. Cedar. Pegged, no nails. One arm for the old, one for the new."),
      say('ilka', 'neutral', "Proper footings. Stellan's checked it. Twice. He wanted to check it a third time and I took his pencil."),
      say('oriel', 'happy', "Then you have my blessing. And my stamp."),
      pose('oriel', 'use', 0.6), sfx('item.place', S('reeve.desk'), 1, 0.7),
      say('tobin', 'neutral', "There's only one problem. Great-grandfather Hask's moulds. Lost in a card game. To the Lodge."),
      say('ilka', 'neutral', "Garrick says he's never seen them."),
      say('oriel', 'neutral', "Garrick says that about a great many things he is sitting on."),
      ...choose('oriel', 'neutral', "{player}. Would you visit the Lodge? Tactfully.", ["Tactfully.", "With a crowbar."], [
        [say('oriel', 'happy', "Good. Tact first. Then the cellar.")],
        [say('ilka', 'happy', "Ha! I'll lend you one."), say('oriel', 'neutral', "I didn't hear that. As reeve. As a man, take two.")],
      ]),
      ...close(),
    ],
  }),

  scene({
    id: 'village.story.bell.casting', kind: 'story', title: 'The Casting (father and son, in the snow)', serves: 'bell_casting',
    when: { map: 'kettlewick', time: [h(10), h(16)], cond: all(quest('bell_casting'), { season: 'winter' }, near('forge.yard', 11)) },
    steps: [
      ...open({
        cam: S('forge.yard', -10, 6),
        actors: [
          cast('hale', S('forge.yard', -18, 4), 'right'), cast('tobin', S('forge.yard', 18, 4), 'left'), me(S('forge.yard', 0, 30), 'up'),
          cast('pim', S('forge.yard.fence', -10, 0), 'up', { anim: 'sit' }), cast('stellan', S('forge.yard.fence', 20, 6), 'up'),
          cast('garrick', S('forge.yard.fence', 40, 4), 'up'), cast('ilka', S('forge.yard', -60, 20), 'right'), cast('yew', S('forge.yard', 70, -10), 'left'),
        ],
        music: null,
      }),
      fx('snow_puff', S('forge.yard', -30, -40), { count: 6 }),
      light('pit', S('forge.yard', 0, 12), 70, MOLTEN, { flicker: 0.4 }),
      say('pim', 'neutral', "(loudly) I'm not watching. Nobody's watching. We're all just standing here in the snow for no reason."),
      say('stellan', 'neutral', "Good footings on that mould. Very good footings."),
      say('hale', 'neutral', "Hrm. Bellows. You. Steady. Don't talk."),
      walk('me', S('forge.yard', -34, 14), 'walk'), face('me', 'right'),
      together(
        [pose('me', 'use', 0.7), sfx('forge.bellows', S('forge.yard'), 0.7), pose('me', 'use', 0.7), sfx('forge.bellows', S('forge.yard'), 0.7)],
        fx('sparks', S('forge.yard', 0, 8), { repeat: 3, every: 0.4, count: 8 }),
      ),
      say('tobin', 'neutral', "Dad. On three. Together."),
      say('hale', 'neutral', "Together. One."),
      say('tobin', 'happy', "Two—"),
      together(pose('hale', 'use', 1.4), pose('tobin', 'use', 1.4), sfx('cook.sizzle', S('forge.yard', 0, 12), 1), fx('ember', S('forge.yard', 0, 8), { count: 14 }), fx('steam', S('forge.yard', 0, 0), { count: 12 })),
      { do: 'light', id: 'pit', radius: 96, intensity: 1.3, s: 0.6 },
      wait(1),
      say('tobin', 'neutral', "Count with me. Everyone. Out loud."),
      say('pim', 'happy', "EIGHTY-NINE! NINETY! NINETY-ONE!"),
      wait(1.2),
      say('pim', 'surprised', "...NINETY-TWO!"),
      wait(1.6),
      say('tobin', 'surprised', "Ninety-three. Ninety-four. Dad. Dad, it's holding."),
      say('hale', 'neutral', "Pit was dry this time. Lip was warm. Hrm."),
      wait(0.8),
      say('hale', 'neutral', "Your great-grandfather's notes. Page nine. Read 'em twenty years. Didn't tell you. Should've."),
      emote('tobin', 'love', 1.6), sfx('festival.cheer', undefined, 0.6), pose('pim', 'cheer', 1.4),
      ...choose('tobin', 'happy', "{player}, you held the bellows steady the whole time!", ["Your father did the counting.", "Ninety-four. I heard it."], [
        [say('hale', 'neutral', "...Hrm."), bond('hale', 40), bond('tobin', 40)],
        [say('tobin', 'happy', "NINETY-FOUR!"), bond('tobin', 50)],
      ]),
      say('yew', 'happy', "It will ring at the Long Night. I'll be listening. I've had a great deal of practice."),
      ...close(1.4),
    ],
  }),

  scene({
    id: 'village.story.bell.first_ring', kind: 'story', title: "The Bell's First Ring (Long Night, pay-off)", serves: 'bell_casting: Hear the bell ring at the Long Night Kindling',
    when: {
      map: 'shrine_ruins', time: [h(16, 45), h(20)],
      cond: all({ season: 'winter', day: 28 }, anyOf({ flag: 'story.bell.cast' }, quest('bell_casting')), near('shrine.bell', 14)),
    },
    steps: [
      ...open({
        cam: S('shrine.bell', -16, -6),
        look: 'dusk',
        music: null,
        actors: [
          prop('newbell', 'obj.struct.bell_frame', S('shrine.bell', -30, 2)),
          cast('tobin', S('shrine.bell', -48, 18), 'right'), cast('hale', S('shrine.bell', -12, 18), 'left'), cast('yew', S('shrine.bell', -30, 34), 'up'),
          me(S('shrine.bell', -70, 40), 'right'),
          cast('oriel', S('courtyard', 20, 10), 'up'), cast('lune', S('courtyard', 40, 18), 'up'), cast('ilka', S('courtyard', 4, 22), 'up'),
          cast('garrick', S('courtyard', 56, 4), 'up'), cast('posy', S('courtyard', -10, 30), 'up'),
        ],
      }),
      fx('snow_puff', S('shrine.bell', 0, -50), { count: 6 }),
      light('brazier', S('kindling_brazier', 0, -8), 80, [1, 0.6, 0.3], { flicker: 0.3 }),
      say('yew', 'neutral', "The Long Night. The brazier is lit. The village is here, pretending it came for the brazier."),
      say('yew', 'neutral', "Two arms. The old bell, and the new one. The old one has rung its last. It has earned its rest."),
      say('tobin', 'neutral', "Mum. You ring it. It's yours."),
      say('yew', 'happy', "No. Both of you. Together. I want to hear what the two of you sound like."),
      face('tobin', 'right'), face('hale', 'left'),
      say('hale', 'neutral', "...Hrm. Rope. Boy, left hand. Mine's the right."),
      walk('me', S('shrine.bell', -60, 26), 'slow'), face('me', 'right'),
      wait(1),
      together(pose('tobin', 'use', 1.2), pose('hale', 'use', 1.2)),
      sfx('bell.shrine', S('shrine.bell', -30, 0), 1, 1),
      shake(0.8, 0.6),
      fx('sparkle', S('shrine.bell', -30, -30), { count: 10 }), fx('glow_motes', S('shrine.bell', -30, -20), { count: 8 }),
      { do: 'light', id: 'brazier', radius: 120, intensity: 1.3, s: 1.2 },
      wait(6.5),
      fx('notes', S('courtyard', 20, -10), { count: 4 }),
      emote('yew', 'sad', 2, false),
      say('yew', 'sad', "Oh.", "{e:happy}Oh, that's a good note. That's a very good note. It rang right down the steps."),
      say('posy', 'happy', "Every bell on this mountain will be jealous. Good. Bells should be jealous."),
      say('lune', 'happy', "At midnight I'll light the last post on the Switchback when it rings. I've been practising the timing on Tobin's chimes."),
      say('hale', 'neutral', "Good bell."),
      wait(0.6),
      say('hale', 'neutral', "...Good son."),
      emote('tobin', 'love', 2),
      ...choose('tobin', 'happy', "{player}! Did you hear? Did you HEAR him?", ["I heard both.", "(Ring it once more.)"], [
        [say('tobin', 'happy', "Both! Both notes!"), bond('tobin', 60), bond('hale', 40), bond('yew', 40)],
        [walk('me', S('shrine.bell', -46, 6), 'slow'), pose('me', 'use', 1), sfx('bell.shrine', S('shrine.bell', -30, 0), 0.7, 1.02), wait(3.5), say('yew', 'happy', "Light kept. That's what it says. Light kept."), bond('tobin', 60), bond('hale', 40), bond('yew', 40)],
      ]),
      ...close(2),
    ],
  }),
];
