/**
 * Ranger Hollis Marrow — friendship scenes at 3, 6, 9 bonds (arc premises 4 "Release", 6 "Two Houses",
 * 8 "Prints"). Voice: terse; nature facts as complete sentences; "Good." is a full reply.
 */
import {
  DOW, MIST, all, bond, by, cast, choose, close, emote, face, fx, h, hearts, leave, light, look, me, near, open, pan, pose,
  prop, S, say, scene, sfx, T, together, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.hollis.h3', kind: 'bond', npc: 'hollis', bonds: 3, title: 'Release',
    when: { map: 'cedarhush', time: [h(14, 45), h(16, 30)], cond: all(hearts('hollis', 3), { season: 'spring' }, near('owl_tree', 8)) },
    steps: [
      ...open({
        cam: S('owl_tree', -40, 0),
        actors: [cast('hollis', S('owl_tree', -60, 6), 'right'), me(S('owl_tree', -24, 8), 'left'), prop('owlet', 'wild.owlet', by('hollis', 6, -28), { anim: 'perch' })],
      }),
      say('hollis', 'neutral', "Here. Gauntlet. Left arm. Hold it out. Don't lock the elbow."),
      walk('me', S('owl_tree', -36, 8), 'slow'), face('me', 'left'),
      { do: 'actor', id: 'owlet', at: by('me', -4, -28), s: 0.8 }, sfx('res.flutter', by('me'), 0.5),
      say('hollis', 'neutral', "Fourth of the spring. Flew from the box this morning. Came back. Wants an audience."),
      wait(1.4), pose('owlet', 'turn', 1),
      say('hollis', 'neutral', "Raise the arm. Slow. She goes when she goes."),
      ...choose('hollis', 'neutral', "Ready?", ["(Raise the arm slowly.)", "(Hold very still.)"], [
        [pose('me', 'use', 0.8)],
        [wait(1.6)],
      ]),
      walk('owlet', S('owl_tree', -20, -60), 80, { anim: 'glide.left', then: 'perch' }), sfx('res.flutter', S('owl_tree'), 0.7), fx('feathers', by('me', 0, -24), { count: 3 }),
      wait(1.2),
      face('hollis', 'up'), wait(1),
      say('hollis', 'happy', "...Good."),
      face('hollis', 'left'),
      say('hollis', 'neutral', "Keep the gauntlet. Spare."),
      say('hollis', 'neutral', "Box by the cabin door. Three more in it. Tomorrow, three. Same time. If you want."),
      ...choose('hollis', 'neutral', "Want?", ["Tomorrow. Same time.", "Will she remember me?"], [
        [say('hollis', 'neutral', "Good. Don't be late. Owls aren't.")],
        [say('hollis', 'neutral', "No. She'll remember the arm. That's better."), say('hollis', 'happy', "Arm's the part that matters.")],
      ], 0, 'more'),
      emote('me', 'happy', 1.2),
      bond('hollis', 60),
      ...close(),
    ],
  }),

  scene({
    id: 'village.hollis.h6', kind: 'bond', npc: 'hollis', bonds: 6, title: 'Two Houses (Sunday dinner with Maren)',
    when: { map: 'int.ranger_cabin', time: [h(18, 30), h(21)], cond: all(hearts('hollis', 6), { dayOfWeek: DOW.sun }) },
    steps: [
      ...open({
        cam: T(10, 7),
        look: 'dusk',
        actors: [
          cast('maren', S('kitchen.counter', 0, 10), 'up'), cast('hollis', S('table', -10, 10), 'right', { anim: 'sit' }),
          me(S('entry'), 'up'),
        ],
      }),
      sfx('cook.stir', S('kitchen.counter'), 0.6),
      say('maren', 'neutral', "{player}. Come in. How did you sleep? Don't say fine. Sit. It's chestnut soup. Hollis chopped the chestnuts. Badly."),
      say('hollis', 'neutral', "Chopped them. Fine."),
      walk('me', S('table.2', 10, 10), 'walk'), face('me', 'left'), pose('me', 'sit'),
      walk('maren', S('table', 6, 10), 'walk'), face('maren', 'down'), pose('maren', 'sit'),
      sfx('item.eat', S('table'), 0.5), wait(1),
      say('maren', 'neutral', "The walk up was long tonight. The ankles are fifty. The rest of me is thirty-two and furious about it."),
      say('hollis', 'neutral', "Could stay the week."),
      say('maren', 'neutral', "Could come down to the village."),
      say('hollis', 'neutral', "Trees are up here."),
      say('maren', 'neutral', "Patients are down there. We've had this conversation for nineteen years. It's my favourite one."),
      ...choose('maren', 'happy', "What do you think, {player}? Settle it. Nobody ever settles it.", ["Build a room up here for Maren.", "Meet in the middle. Halfway house."], [
        [emote('hollis', 'idea', 1.2), say('hollis', 'neutral', "...Hm."), bond('hollis', 40)],
        [say('maren', 'happy', "The middle's a cliff, love."), say('hollis', 'happy', "Good cliff."), bond('hollis', 40)],
      ]),
      wait(0.8),
      pan(S('table', 0, 18), 1.2), wait(0.6),
      fx('hearts', S('table', -2, 6), { count: 2, scale: 0.6 }),
      wait(1.4),
      say('hollis', 'neutral', "...More soup."),
      say('maren', 'happy', "She means stay for pudding. She means a great many things with very few words."),
      bond('maren', 30),
      ...close(1.2),
    ],
  }),

  scene({
    id: 'village.hollis.h9', kind: 'bond', npc: 'hollis', bonds: 9, title: 'Prints',
    when: { map: 'cedarhush', time: [h(5, 45), h(7, 45)], cond: all(hearts('hollis', 9), MIST, near('spirit_path.start', 9)) },
    steps: [
      ...open({
        cam: S('spirit_path.start', 10, 10),
        look: 'hush',
        actors: [cast('hollis', S('spirit_path.start', 10, 24), 'up'), me(S('spirit_path.start', 34, 36), 'left')],
      }),
      say('hollis', 'neutral', "Morning. Quiet. Look down."),
      walk('me', S('spirit_path.start', 22, 26), 'slow'), face('me', 'up'),
      fx('spirit', S('spirit_path.start', 0, 20), { count: 2 }), wait(0.5), fx('spirit', S('spirit_path.start', -4, 8), { count: 2 }),
      wait(0.5), fx('spirit', S('spirit_path.start', -8, -4), { count: 2 }), wait(0.5), fx('spirit', S('spirit_path.start', -12, -16), { count: 3 }),
      say('hollis', 'neutral', "Fox. Small. Light on the left fore."),
      pan(S('spirit_path.start', -12, -20), 1.6),
      say('hollis', 'neutral', "Follow them. Count."),
      wait(1.2),
      walk('hollis', S('spirit_path.start', -6, 0), 'slow'), face('hollis', 'up'), pose('hollis', 'use', 1),
      say('hollis', 'neutral', "Press your hand in the last one. Go on."),
      walk('me', S('spirit_path.start', -2, 6), 'slow'), pose('me', 'use', 1), fx('glow_motes', S('spirit_path.start', -8, -6), { count: 3 }),
      say('hollis', 'neutral', "Warm. Always warm. In the mist. In winter."),
      say('hollis', 'neutral', "Eleven steps. Then nothing. No jump. No scuff. They stop in the air."),
      pan(S('spirit_path.start', 10, 10), 1.4),
      say('hollis', 'neutral', "Twenty years I've seen them. Every mist. Told Maren. Nobody else."),
      face('hollis', 'right'),
      say('hollis', 'neutral', "Telling you. You'll need to know."),
      ...choose('hollis', 'neutral', "Ask. One question. Then quiet.", ["Why me?", "Russet."], [
        [say('hollis', 'neutral', "You're the one waking them.")],
        [emote('hollis', 'exclaim', 1), say('hollis', 'neutral', "...Old name. Yes. You're the one waking him.")],
      ]),
      sfx('rite.fox', S('spirit_path.start', -20, -40), 0.3),
      wait(1.4),
      say('hollis', 'happy', "...Good."),
      bond('hollis', 70),
      ...close(1.2),
    ],
  }),
];
