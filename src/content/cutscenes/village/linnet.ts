/**
 * Linnet Farrow — friendship scenes at 3, 6, 9 bonds (arc premises 4 "Two Desks", 6 "The Stone Chart", 10 "Five
 * Desks"; her 8, the first night class, is the School Count set-piece in story-school.ts). Voice: eager questions
 * as if in a lesson, "Isn't that marvellous?", explains things in stars.
 */
import {
  DRY, all, bond, cast, choose, close, emote, face, fx, h, hearts, look, me, near, open, pan, pose, S, say, scene, sfx,
  T, together, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.linnet.h3', kind: 'bond', npc: 'linnet', bonds: 3, title: 'Two Desks',
    when: { map: 'int.school', time: [h(14, 30), h(17, 30)], cond: all(hearts('linnet', 3), { dayOfWeek: [0, 1, 2, 3, 4] }) },
    steps: [
      ...open({ cam: T(8, 7), actors: [cast('linnet', S('teacher.desk', 0, 4), 'down', { anim: 'sit' }), me(S('entry'), 'up')], music: 'school' }),
      say('linnet', 'happy', "{player}! Quick question: can you add up to ten? Marvellous. You're hired. Unpaid."),
      walk('me', S('teacher.desk', -20, 14), 'walk'), face('me', 'up'),
      pose('linnet', 'use', 1), sfx('ui.page', S('teacher.desk'), 0.5),
      say('linnet', 'neutral', "Pim's arithmetic. Every answer is nine. When I asked why, he said nine is the bravest number."),
      pose('linnet', 'use', 1), sfx('ui.page', S('teacher.desk'), 0.5),
      say('linnet', 'neutral', "Juno's arithmetic. Correct. Annotated. She's corrected my question. In red."),
      pan(T(9, 9), 1.6),
      say('linnet', 'sad', "Five desks. Two names.", "I polish the other three every Friday. I'm not sure who for."),
      pan(T(8, 7), 1.2),
      face('linnet', 'right'),
      say('linnet', 'sad', "The board wrote in the spring. Any school under five pupils at Lanternfall closes.", "I've written back nine times. I haven't sent any of them."),
      ...choose('linnet', 'neutral', "Isn't that a marvellous problem? No. It's a terrible one.", ["We'll find three more.", "Who decides what a pupil is?"], [
        [say('linnet', 'happy', "We! You said we. I'm writing that on the board. Look. WE."), bond('linnet', 50)],
        [emote('linnet', 'idea', 1.2), say('linnet', 'surprised', "...Oh. Oh, that's a question.", "{e:happy}That's an Oriel question. I'm going to go and annoy the reeve with it."), bond('linnet', 50)],
      ]),
      ...close(),
    ],
  }),

  scene({
    id: 'village.linnet.h6', kind: 'bond', npc: 'linnet', bonds: 6, title: 'The Stone Chart',
    when: { map: 'shrine_ruins', time: [h(16, 45), h(19)], cond: all(hearts('linnet', 6), DRY, near('ruins.hall', 9)) },
    steps: [
      ...open({ cam: S('ruins.hall', 0, -6), look: 'dusk', actors: [cast('linnet', S('ruins.hall', -16, 6), 'up'), me(S('ruins.hall', 26, 26), 'left')] }),
      say('linnet', 'happy', "You came! Mind the moss. Come here. Kneel. Look at the floor."),
      walk('me', S('ruins.hall', 6, 8), 'walk'), face('me', 'up'),
      say('linnet', 'neutral', "Nine marks cut into the flagstones. Everyone thinks they're drainage. Dorian thinks they describe water."),
      look('night', 3),
      fx('stars', S('ruins.hall', -30, -20), { count: 3 }), wait(0.5), fx('stars', S('ruins.hall', 10, -40), { count: 3 }), wait(0.5), fx('stars', S('ruins.hall', 40, -10), { count: 3 }),
      say('linnet', 'neutral', "They're stars. The Heron. Its beak, its eye, the long leg.", "And every star sits exactly where a lantern stands. The Ninth Step. The Tarn. The Grove. Cloudgate at the top."),
      say('linnet', 'happy', "The builders put the lanterns where the stars were. Or the stars where the lanterns were. Isn't that marvellous?"),
      ...choose('linnet', 'neutral', "Or it's a pretty rock and I've lost a year. What do you think?", ["You're right.", "Even if it's a pretty rock, it was a good year."], [
        [say('linnet', 'happy', "I haven't told Dorian. I wanted to tell you first. He'll footnote me."), bond('linnet', 60)],
        [say('linnet', 'happy', "If I'm right, the builders put the lanterns where the stars were.", "If I'm wrong, I've spent a year on a pretty rock. I'd do it again."), bond('linnet', 60)],
      ]),
      say('linnet', 'neutral', "Look up. The Heron rises at ten in autumn. Right over the Pass. Right over the last lantern."),
      pan(S('ruins.hall', 0, -60), 2), wait(1.4), pan(S('ruins.hall', 0, -6), 1.6),
      ...choose('linnet', 'happy', "Shall I tell Dorian tomorrow?", ["Tell him tomorrow.", "Keep it one more night."], [
        [say('linnet', 'happy', "Tomorrow. He'll be insufferable. He'll be marvellous.")],
        [say('linnet', 'happy', "One more night. Just mine. And yours.")],
      ]),
      look(null, 2.5),
      ...close(),
    ],
  }),

  scene({
    id: 'village.linnet.h9', kind: 'bond', npc: 'linnet', bonds: 9, title: 'Five Desks', serves: 'after school_inspector (story.school.saved)',
    when: { map: 'int.school', time: [h(8), h(12)], cond: all(hearts('linnet', 9), { flag: 'story.school.saved' }) },
    steps: [
      ...open({
        cam: T(8, 7),
        actors: [
          cast('linnet', S('blackboard', 0, 16), 'down'), cast('anselm', S('blackboard', 30, 20), 'left'),
          cast('pim', S('desk.1'), 'up', { anim: 'sit' }), cast('juno', S('desk.2'), 'up', { anim: 'sit' }), me(S('entry'), 'up'),
        ],
        music: 'heart',
      }),
      say('anselm', 'happy', "AND HERE SHE IS, FOLKS. The teacher steps to the board. The crowd holds its breath."),
      say('pim', 'happy', "I'm the crowd!"),
      walk('me', T(9, 9), 'walk'), face('me', 'up'),
      sfx('letter.unfold'), wait(0.6),
      say('linnet', 'neutral', "The board's letter. It came on the morning barge. I've read it eleven times. I'll read it a twelfth."),
      say('linnet', 'neutral', "\"Kettlewick school having five pupils of varied age, the school shall remain open.\""),
      wait(0.6),
      say('anselm', 'happy', "SHE'S DONE IT! The lead is unassailable! Farrow takes the year! The paddies erupt!"),
      pose('pim', 'cheer', 1.2), pose('juno', 'cheer', 1.2), sfx('festival.cheer', undefined, 0.6),
      say('juno', 'neutral', "Technically one of the pupils is seventy-seven. The evidence suggests that's allowed."),
      face('linnet', 'right'),
      say('linnet', 'happy', "Let him narrate. He's been waiting all year. Haven't you, love."),
      ...choose('linnet', 'happy', "{player}. You found my pupils. What shall we learn first?", ["The Heron. Tonight. Everyone.", "Arithmetic. Pim's still on nine."], [
        [say('linnet', 'happy', "Night class on the roof! Marvellous! Bring blankets. Bring Garrick."), bond('linnet', 70)],
        [say('pim', 'angry', "NINE IS THE BRAVEST NUMBER."), say('linnet', 'happy', "It is, Pim. It's in the charter now."), bond('linnet', 70)],
      ]),
      ...close(1.4),
    ],
  }),
];
