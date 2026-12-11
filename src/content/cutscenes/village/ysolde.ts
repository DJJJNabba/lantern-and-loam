/**
 * Madam Ysolde Crane — friendship scenes at 3, 6, 9 bonds (arc premises 4 "The Overlook", 6 "Progress",
 * 8 "Two Cups"). Voice: exacting, formal, no contractions, single-word verdicts; "one" when she means herself.
 */
import {
  DOW, DRY, all, bond, cast, choose, close, emote, face, fx, h, hearts, light, look, me, near, open, pan, pose, S, say,
  scene, sfx, T, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.ysolde.h3', kind: 'bond', npc: 'ysolde', bonds: 3, title: 'The Overlook (the only tea she envied)',
    when: { map: 'terrace_road', time: [h(9, 15), h(11)], cond: all(hearts('ysolde', 3), DRY, { dayOfWeek: DOW.mon }, near('overlook', 7)) },
    steps: [
      ...open({ cam: S('overlook', -20, 10), actors: [cast('ysolde', S('overlook', -14, 6), 'down'), me(S('overlook', -60, 8), 'right')] }),
      wait(1.2),
      say('ysolde', 'neutral', "Good morning. You are on the Switchback on a Monday. One assumed one would be alone."),
      walk('me', S('overlook', -36, 8), 'slow'), face('me', 'right'),
      pan(S('overlook', -30, 90), 2.4),
      say('ysolde', 'neutral', "Your grandmother's terraces. One walks down to look at them every Monday. The teahouse is closed. One has nothing better to do."),
      say('ysolde', 'neutral', "Broadleaf on the low steps. Something greener above. She never told anyone what the top bush was. One asked for forty years."),
      pan(S('overlook', -20, 10), 1.6),
      ...choose('ysolde', 'neutral', "You are tending them. Adequately.", ["Only adequately?", "I'm learning from Posy."], [
        [say('ysolde', 'neutral', "Adequately is the second-highest word one has. The first one is reserved.")],
        [say('ysolde', 'angry', "Posy Wick steeps by eye.", "{e:neutral}Her eye is, one concedes, excellent. Her manners are another matter."), bond('ysolde', 10)],
      ]),
      wait(0.8),
      say('ysolde', 'sad', "Your grandmother's terraces were the only tea on this mountain one ever envied."),
      face('ysolde', 'left'),
      say('ysolde', 'neutral', "You will not repeat that to Posy Wick. Good morning."),
      bond('ysolde', 40),
      ...close(),
    ],
  }),

  scene({
    id: 'village.ysolde.h6', kind: 'bond', npc: 'ysolde', bonds: 6, title: 'Progress',
    when: { map: 'int.teahouse', time: [h(19, 45), h(22)], cond: hearts('ysolde', 6) },
    steps: [
      ...open({ cam: T(9, 6), look: 'night', actors: [cast('ysolde', S('ysolde.study', 0, 10), 'up'), me(S('entry'), 'up')] }),
      light('lamp', S('ysolde.study', 0, -6), 40, [1, 0.82, 0.55], { flicker: 0.06 }),
      say('ysolde', 'neutral', "We are closed. You are here. Evidently the door is not as firm as one believed. Come."),
      walk('me', [T(9, 9), S('ysolde.study', 18, 14)], 'walk'), face('me', 'up'),
      pose('ysolde', 'use', 1), sfx('chest.open', S('ysolde.study'), 0.4),
      say('ysolde', 'neutral', "You have seen the drawer. Do not pretend. It says Progress on it, in one's own hand."),
      say('ysolde', 'neutral', "Every cup Wren has failed. Two hundred and six notes. \"Water too hot.\" \"Leaf bruised.\" \"Breathed while pouring.\""),
      wait(1),
      say('ysolde', 'sad', "My master burned mine. Every note. In front of me. He said a student should not keep her failures."),
      say('ysolde', 'neutral', "I keep hers. That is the whole of my philosophy of teaching."),
      ...choose('ysolde', 'neutral', "You may ask one question. Then you may go.", ["Have you told Wren?", "Why keep them?"], [
        [say('ysolde', 'neutral', "No.", "{e:sad}...Not yet. One has said 'adequate' to her four times. One is working up to it."), bond('ysolde', 50)],
        [say('ysolde', 'neutral', "Because one day she will be a master, and some foolish girl will fail a cup in front of her.", "And Wren will open a drawer and know exactly what to say."), bond('ysolde', 50)],
      ]),
      ...close(),
    ],
  }),

  scene({
    id: 'village.ysolde.h9', kind: 'bond', npc: 'ysolde', bonds: 9, title: 'Two Cups ("There she is")',
    when: { map: 'int.teahouse', time: [h(14, 45), h(17)], cond: all(hearts('ysolde', 9), { dayOfWeek: DOW.mon }) },
    steps: [
      ...open({ cam: T(10, 13), actors: [cast('ysolde', S('kettle.hearth', 0, 10), 'up'), me(S('entry'), 'up')], music: 'teahouse' }),
      sfx('kettle.boil', S('kettle.hearth'), 0.6),
      say('ysolde', 'neutral', "Monday. Closed. Sit at table one. One is about to do something one has not done in a year."),
      walk('me', S('table.1', 0, 6), 'walk'), face('me', 'left'), pose('me', 'sit'),
      wait(0.8),
      pose('ysolde', 'use', 1.2), sfx('tea.pour', S('kettle.hearth')), wait(1.2), sfx('tea.pour', S('kettle.hearth'), 0.8),
      walk('ysolde', S('table.1', -16, 6), 'slow'), face('ysolde', 'right'), pose('ysolde', 'sit'),
      say('ysolde', 'neutral', "Two cups. One for you. One for myself."),
      say('ysolde', 'sad', "One has not brewed a cup for oneself since your grandmother died. Every cup tasted of the wrong year."),
      sfx('item.drink', S('table.1'), 0.5), wait(2),
      say('ysolde', 'happy', "...Ah.", "There she is."),
      wait(1.4),
      ...choose('ysolde', 'happy', "Do not ask what one means.", ["(Drink your tea.)", "I know who you mean."], [
        [sfx('item.drink', S('table.1', 10), 0.5), wait(1.4), say('ysolde', 'neutral', "Good. You drink in silence properly. Oriel Thane is the only other one."), bond('ysolde', 60)],
        [say('ysolde', 'sad', "...Yes. You would."), say('ysolde', 'neutral', "She was my friend, you know. Posy never knew. We pressed a brick of tea together, fifty years ago. It is in the cellar. Waiting."), bond('ysolde', 70)],
      ]),
      ...close(1.4),
    ],
  }),
];
