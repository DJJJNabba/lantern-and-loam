/**
 * Thessaly Orlo — friendship scenes at 3, 6, 9 bonds (arc premises 2 "Gills", 6 "Stew on Trial", 8 "Aunt's
 * Letters", her side). Voice: brash haggling, fish puns she considers sacred, "pet" or "minnow".
 */
import {
  DOW, all, bond, cast, choose, close, emote, face, fx, give, h, hearts, light, look, me, near, open, pose, prop, S, say,
  scene, sfx, T, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.thessaly.h3', kind: 'bond', npc: 'thessaly', bonds: 3, title: 'Gills',
    when: { map: 'kettlewick', time: [h(8), h(12, 30)], cond: all(hearts('thessaly', 3), { not: { dayOfWeek: DOW.thu } }, near('fishmonger.stall', 7)) },
    steps: [
      ...open({ cam: S('fishmonger.stall', 0, 10), actors: [cast('thessaly', S('fishmonger.stall'), 'down'), me(S('fishmonger.stall.front', 0, 10), 'up')] }),
      say('thessaly', 'happy', "Morning, minnow! Don't say you're just looking. Fish can tell. Come round this side. Lesson."),
      walk('me', S('fishmonger.stall', 18, 14), 'walk'), face('me', 'left'),
      pose('thessaly', 'use', 0.8), sfx('fish.splash', S('fishmonger.stall'), 0.6),
      say('thessaly', 'neutral', "Forty years on these steps, minnow. My father sold here. His mother sold here. The steps are worn in the shape of Orlos."),
      say('thessaly', 'neutral', "Gills red. Not pink, red. Eyes clear, like a good window. Smells of the lake, not the dock."),
      say('thessaly', 'neutral', "Press it. Springs back? Fresh as gossip. Stays in? It's been lying to you since Tuesday."),
      ...choose('thessaly', 'neutral', "Your turn. That one or that one?", ["The bright-eyed perch.", "The big one with dull eyes."], [
        [say('thessaly', 'happy', "Ha! Good. You'll do."), bond('thessaly', 50)],
        [say('thessaly', 'angry', "That one's a LIAR, pet. Look at his eyes. He's been to Ostry and back."), say('thessaly', 'happy', "Try again. ...The perch. Good. You'll do."), bond('thessaly', 40)],
      ]),
      say('thessaly', 'happy', "You'll do. Fish won't, mind. That one's lying. Have him for your tea, half price. He deserves it."),
      give('tarn_perch', 1),
      say('thessaly', 'neutral', "Now gut him on the steps, not in your kitchen. Herons know a farmer's kitchen. Herons have no shame."),
      sfx('bird.heron', S('fishmonger.stall', 60, -30), 0.4),
      ...close(),
    ],
  }),

  scene({
    id: 'village.thessaly.h6', kind: 'bond', npc: 'thessaly', bonds: 6, title: 'Stew on Trial',
    when: { map: 'int.inn', time: [h(18, 30), h(21, 30)], cond: all(hearts('thessaly', 6), { dayOfWeek: DOW.tue }) },
    steps: [
      ...open({
        cam: T(12, 9),
        actors: [
          cast('thessaly', S('dining.table.3', -14, 4), 'right', { anim: 'sit' }), cast('berto', S('dining.table.3', 18, -6), 'down'),
          me(S('dining.table.3', 2, 18), 'up'),
        ],
      }),
      say('thessaly', 'neutral', "Sit down, pet. You're the judge. I've decided. Berto's decided. Berto doesn't know he's decided."),
      say('berto', 'neutral', "The fish stew! Act three of my oeuvre! A tragedy of the deep!"),
      say('thessaly', 'neutral', "It's a crime is what it is. What's the difference between his stew and a crime? A crime has a motive."),
      sfx('item.eat', S('dining.table.3'), 0.7), wait(1.2),
      ...choose('thessaly', 'neutral', "Well? Verdict. Out loud. The accused is listening.", ["It's wonderful.", "It's a crime."], [
        [
          emote('berto', 'love', 1.2), say('berto', 'happy', "HA! Vindicated! Justice for the stew!"),
          say('thessaly', 'angry', "WONDERFUL? You've been got at! He's bribed you with bread rolls!"),
          say('thessaly', 'happy', "...Pass me a bowl. I need to find out what you're on about."),
        ],
        [
          emote('berto', 'sad', 1.2), say('berto', 'sad', "Et tu, dear heart? Et tu?"),
          say('thessaly', 'happy', "HA! Out of the mouths of farmers!"),
          say('thessaly', 'neutral', "...It's not THAT bad. The leek's alright. Sit down, Berto, I'll show you what to do with the eel."),
        ],
      ]),
      wait(0.6),
      say('berto', 'neutral', "Thessaly Orlo, you are a pompous, magnificent, impossible woman."),
      say('thessaly', 'happy', "Takes one to know one. Pour the wine. We're here till midnight. {player}, you can go. We've got arguing to do."),
      bond('thessaly', 60), bond('berto', 20),
      ...close(),
    ],
  }),

  scene({
    id: 'village.thessaly.h9', kind: 'bond', npc: 'thessaly', bonds: 9, title: "Aunt's Letters",
    when: { map: 'int.fishmonger', time: [h(19), h(22)], cond: hearts('thessaly', 9) },
    steps: [
      ...open({ cam: T(14, 7), look: 'night', actors: [cast('thessaly', S('kitchen.table'), 'up', { anim: 'sit' }), me(S('entry'), 'up')] }),
      light('lamp', S('kitchen.table', 0, -10), 40, [1, 0.8, 0.5], { flicker: 0.08 }),
      sfx('ui.page', S('kitchen.table'), 0.5),
      say('thessaly', 'neutral', "Shop's shut, minnow. Oh, it's you. Come in. Mind the eel bucket."),
      walk('me', S('kitchen.table', 18, 10), 'walk'), face('me', 'left'),
      say('thessaly', 'neutral', "Writing to my brother. Rook. In Ostry. Once a month. For ten years."),
      say('thessaly', 'sad', "Signing it Kesh."),
      wait(1.2),
      say('thessaly', 'sad', "The boy can't. Can't write it. Can barely say it. Sits on that dock like he's waiting for someone.", "And Rook needed to hear from his son. So. I'm his son. Once a month."),
      say('thessaly', 'neutral', "\"Dear Da. Caught a perch. Thought of you. Kesh.\" I'm very good at Kesh. Short. Like a knot."),
      ...choose('thessaly', 'sad', "Go on. Tell me I'm a liar. I am.", ["You're a good aunt.", "Kesh should know."], [
        [say('thessaly', 'sad', "Good aunt. Loud aunt. Lying aunt."), say('thessaly', 'neutral', "He needed to hear from his boy. The boy couldn't. I could. So I did."), bond('thessaly', 60)],
        [say('thessaly', 'neutral', "...He should. One day. When he can hold a pen without it shaking."), say('thessaly', 'happy', "I'll teach him. Then I'll write Rook myself. In my own name. Imagine that."), bond('thessaly', 70)],
      ]),
      say('thessaly', 'neutral', "Don't you dare tell the boy. Not yet. Now take this pie. It's three days of leftovers wearing a lid."),
      ...close(1.2),
    ],
  }),
];
