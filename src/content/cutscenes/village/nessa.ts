/**
 * Nessa Pike — friendship scenes at 3, 6, 9 bonds (arc premises 2 "The Race", 6 "Six Shelves", 8 "The Letter").
 * Her 9 scene stages the `undelivered_letter` quest beat in the courier loft (the item itself comes from that quest
 * when you talk to her afterwards). Voice: fast, clipped, step counts, always mid-departure: "Gotta go."
 */
import {
  DOW, all, bond, by, cast, choose, close, emote, face, fx, h, hearts, leave, light, look, me, near, open, pose, prop,
  quest, S, say, scene, sfx, T, together, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.nessa.h3', kind: 'bond', npc: 'nessa', bonds: 3, title: 'The Race (Nessa vs Fen and Butter)',
    when: { map: 'farm', time: [h(8, 10), h(9, 15)], cond: all(hearts('nessa', 3), { dayOfWeek: DOW.tue }, near('mailbox', 9)) },
    steps: [
      ...open({
        cam: S('mailbox', -30, 0),
        actors: [
          me(S('mailbox', 16, 14), 'left'),
          cast('nessa', S('mailbox', -160, -10), 'right'), cast('fen', S('mailbox', -170, 14), 'right'),
          prop('butter', 'wild.yak', S('mailbox', -150, 30), { anim: 'walk.right' }),
        ],
      }),
      sfx('step.dirt', S('mailbox', -100), 0.6),
      together(
        walk('nessa', S('mailbox', -14, -2), 'run'),
        walk('fen', S('mailbox', -40, 14), 'brisk'),
        walk('butter', S('mailbox', -10, 22), 78, { anim: 'walk.right', then: 'idle.right' }),
      ),
      pose('nessa', 'use', 0.4), sfx('mail.arrive', S('mailbox'), 0.8),
      say('nessa', 'happy', "MINE! Touched it! Post's in! Two thousand one hundred steps, Pantry to box!"),
      say('fen', 'angry', "Butter was first! Butter's nose was over the box! Nose counts!"),
      emote('butter', 'happy', 1, false), sfx('animal.cow', by('butter'), 0.5, 0.8),
      say('nessa', 'neutral', "Nose doesn't count. Hands count. It's a courier rule."),
      say('fen', 'neutral', "It's a rule you invented this morning."),
      ...choose('nessa', 'happy', "{player}, you saw. Who won?", ["Nessa, by a hand.", "Butter, by a nose.", "Fen, on style."], [
        [say('nessa', 'happy', "HA. Write it down. In ink. I want it on my wall."), bond('nessa', 50)],
        [say('fen', 'happy', "Justice! Butter, you magnificent creature."), say('nessa', 'angry', "Traitor. ...Fine. Rematch Saturday."), bond('nessa', 30)],
        [say('nessa', 'happy', "Ha! Fen hasn't won since spring. Style's all Fen's got."), say('fen', 'sad', "Style is a great deal, actually."), bond('nessa', 40)],
      ]),
      say('fen', 'happy', "As they say in Far Brindle: the race goes not to the swift, but to the one with the yak."),
      say('nessa', 'neutral', "Nobody says that in Far Brindle. There IS no Far Brindle."),
      say('fen', 'sad', "...There is in my heart."),
      say('nessa', 'neutral', "Letters. Seed catalogue. Something from Posy that's mostly advice. Gotta go."),
      walk('nessa', S('mailbox', 160, 0), 'run', { wait: false }), wait(1.2), leave('nessa', 0.8),
      ...close(),
    ],
  }),

  scene({
    id: 'village.nessa.h6', kind: 'bond', npc: 'nessa', bonds: 6, title: 'Six Shelves',
    when: { map: 'int.courier_loft', time: [h(17, 45), h(20)], cond: hearts('nessa', 6) },
    steps: [
      ...open({ cam: T(9, 6), look: 'dusk', actors: [cast('nessa', S('map.wall', 0, 16), 'up'), me(S('entry'), 'up')] }),
      say('nessa', 'neutral', "Door was open, so: come in. Mind the bag. Everyone trips on the bag."),
      walk('me', T(9, 7), 'walk'), face('me', 'left'),
      say('nessa', 'neutral', "Six shelves. Ilka built them. Beautiful shelves. Empty."),
      say('nessa', 'neutral', "If I put things on them, I'm staying. Bag's by the door. Been packed two years."),
      face('nessa', 'right'),
      say('nessa', 'sad', "Lowland guild wants me. Couriers on the coast road. Sea at the end of every route."),
      wait(1),
      sfx('item.pickup', S('map.wall')), pose('nessa', 'use', 0.6),
      say('nessa', 'neutral', "This is a stone. From the High Pasture. Bram's goat kicked it at me. Hit me in the shin."),
      walk('nessa', T(12, 5), 'slow'), face('nessa', 'up'), pose('nessa', 'use', 0.8), sfx('item.place', T(12, 5), 0.7),
      wait(1.4),
      face('nessa', 'down'),
      ...choose('nessa', 'sad', "Don't say anything.", ["(Say nothing.)", "It's a good stone."], [
        [wait(2), say('nessa', 'happy', "...Thanks."), bond('nessa', 60)],
        [say('nessa', 'angry', "I SAID don't say anything."), say('nessa', 'happy', "...It is, though. Isn't it. It's a good stone."), bond('nessa', 60)],
      ]),
      say('nessa', 'neutral', "One shelf. One stone. Doesn't mean anything. Gotta go. I live here. Gotta stay. Ugh."),
      ...close(),
    ],
  }),

  scene({
    id: 'village.nessa.h9', talks: ['nessa'], kind: 'bond', npc: 'nessa', bonds: 9, title: 'The Letter (undelivered)',
    serves: 'undelivered_letter: "Meet Nessa at the courier loft" (talk to her after the scene for the letter)',
    when: { map: 'int.courier_loft', time: [h(20, 30), h(23, 30)], cond: all(hearts('nessa', 6), quest('undelivered_letter')) },
    steps: [
      ...open({
        cam: T(10, 6),
        look: 'night',
        actors: [cast('nessa', S('window', -6, 14), 'up'), me(S('entry'), 'up'), prop('letter', 'item.corra_letter', S('window', -6, -4), { alpha: 0 })],
        music: 'letter',
      }),
      light('lamp', S('window', 0, -6), 40, [1, 0.8, 0.5], { flicker: 0.08 }),
      say('nessa', 'neutral', "You came. Good. Shut the door. Rain gets in sideways up here."),
      walk('me', T(10, 7), 'walk'), face('me', 'up'),
      say('nessa', 'neutral', "Bottom of my bag. Two years. Under the oilcloth, under the spare laces."),
      pose('nessa', 'use', 1), { do: 'actor', id: 'letter', alpha: 1, s: 0.6 }, sfx('letter.unfold', S('window'), 0.6),
      face('nessa', 'down'),
      say('nessa', 'neutral', "\"Mistress O. Lark. The Ninth Step.\" Came up on the barge the week after your gran went."),
      say('nessa', 'sad', "I walked it to her door. Nobody there. Walked it back. Did that eleven times. Then I stopped walking it."),
      say('nessa', 'neutral', "No sender. Hand's careful. Like someone wrote it at a desk with their whole body."),
      ...choose('nessa', 'neutral', "It's not mine to open. It's not yours either, I reckon. But it's yours to carry.", ["Who do you think wrote it?", "I'll make sure it gets where it's going."], [
        [say('nessa', 'neutral', "Someone who knew her on the high road. Ink smells of mist. Don't laugh. Paper keeps weather."), bond('nessa', 50)],
        [say('nessa', 'happy', "That's a courier's answer. You'd make a terrible courier. Too slow. Good answer though."), bond('nessa', 50)],
      ]),
      say('nessa', 'neutral', "I'm a courier. Two years I've carried it. Your gran's gone, so it's yours.", "{e:happy}Here. Hold your hand out properly. Delivered."),
      emote('nessa', 'happy', 1.2),
      ...close(1.4),
    ],
  }),
];
