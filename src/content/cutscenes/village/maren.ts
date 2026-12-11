/**
 * Doc Maren Solace — friendship scenes at 3, 6, 9 bonds (arc premises 4 "The Overlook", 8 "The Letter",
 * 10 "Partner"). Voice: calm, dry, clinical-but-kind; "How did you sleep?"; jokes and bad news in the same tone.
 */
import {
  DOW, DRY, WET, all, bond, cast, choose, close, emote, face, fx, h, hearts, look, me, near, open, pan, pose, S, say,
  scene, sfx, T, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.maren.h3', kind: 'bond', npc: 'maren', bonds: 3, title: 'The Overlook (eyes shut)',
    when: { map: 'terrace_road', time: [h(12, 45), h(14, 15)], cond: all(hearts('maren', 3), DRY, { dayOfWeek: DOW.thu }, near('overlook', 7)) },
    steps: [
      ...open({ cam: S('overlook', -20, -6), actors: [cast('maren', S('overlook'), 'down', { anim: 'sit' }), me(S('overlook', -50, 8), 'right')] }),
      wait(1),
      say('maren', 'neutral', "{player}. I can hear your boots. How did you sleep?"),
      walk('me', S('overlook', -16, 2), 'walk'), face('me', 'down'), pose('me', 'sit'),
      emote('me', 'question', 1.2),
      say('maren', 'neutral', "Yes, my eyes are shut. Yes, at the overlook. Yes, I'm aware of the irony."),
      say('maren', 'neutral', "I'm afraid of heights. I live on a mountain. I'm told this is called commitment."),
      wait(0.8),
      say('maren', 'happy', "So on Thursdays I come up here and look at the valley with my eyes shut.", "It's lovely in there. The river's exactly where I left it. Nobody has a twisted ankle."),
      ...choose('maren', 'neutral', "Try it. Doctor's orders.", ["(Close your eyes.)", "What can you see?"], [
        [look('memory', 2), wait(2.4), say('maren', 'happy', "There. Good. Breathe. That's the whole prescription."), look(null, 2), bond('maren', 50)],
        [say('maren', 'neutral', "A green valley. Smoke from Posy's chimney. Hollis on the ridge, pretending not to wave.", "{e:happy}She waves. I can't see it. I know her."), bond('maren', 50)],
      ]),
      say('maren', 'neutral', "Don't tell Garrick. He'll prescribe me a rope."),
      say('maren', 'neutral', "Hollis built this bench. Of course she did. Facing straight out over the drop.", "{e:happy}She says it's the best view on the mountain. I'll take her word for it."),
      ...close(),
    ],
  }),

  scene({
    id: 'village.maren.h6', kind: 'bond', npc: 'maren', bonds: 6, title: 'The Letter',
    when: { map: 'int.maren_house', time: [h(19, 30), h(22)], cond: all(hearts('maren', 6), WET) },
    steps: [
      ...open({ cam: T(8, 6), look: 'night', actors: [cast('maren', S('reading.chair'), 'down', { anim: 'sit' }), me(S('entry'), 'up')] }),
      sfx('ui.page', S('reading.chair'), 0.5),
      say('maren', 'neutral', "Come in out of that. Sit at the table. I want a second opinion and I don't trust doctors."),
      walk('me', S('kitchen.table', 10, 4), 'walk'), face('me', 'up'),
      say('maren', 'neutral', "The lowland hospital. Senior physician. A wing, a staff, a salary that would make Odessa sit down."),
      say('maren', 'sad', "They wrote a year ago. I haven't answered. That's not like me. I answer everything. I answer Garrick."),
      say('maren', 'neutral', "I haven't asked Hollis. She'd say 'go if you want'. I haven't asked Sorrel. She'd say nothing for a week.", "So. I'm asking you."),
      ...choose('maren', 'neutral', "What would you do?", ["Stay. The mountain needs you.", "Go. You've earned it.", "What do you want?"], [
        [wait(0.6)],
        [wait(0.6)],
        [say('maren', 'surprised', "...Nobody has asked me that in twenty-two years.")],
      ]),
      walk('maren', S('kitchen.table', -10, 4), 'walk'), face('maren', 'up'), pose('maren', 'use', 1.4), sfx('ui.page', S('kitchen.table')),
      wait(1),
      say('maren', 'neutral', "\"No, thank you.\""),
      wait(1),
      emote('maren', 'happy', 1.2),
      say('maren', 'happy', "Ha. That was easy. That was absurdly easy. A year of not writing three words."),
      say('maren', 'neutral', "Whatever you said, I'd have written that. I just needed somebody in the room while I found out."),
      bond('maren', 70),
      ...close(1.2),
    ],
  }),

  scene({
    id: 'village.maren.h9', kind: 'bond', npc: 'maren', bonds: 9, title: 'Partner (Vey & Solace)',
    when: { map: 'kettlewick', time: [h(17), h(19)], cond: all(hearts('maren', 9), hearts('sorrel', 8), DRY, near('door.apothecary', 7)) },
    steps: [
      ...open({
        cam: S('door.apothecary', 0, -20),
        look: 'dusk',
        actors: [cast('maren', S('door.apothecary', -14, 4), 'up'), cast('sorrel', S('door.apothecary', 22, 16), 'up'), me(S('door.apothecary', 6, 34), 'up')],
      }),
      pose('maren', 'use', 1.4), sfx('tool.brush', S('door.apothecary', -14), 0.5), wait(0.6), pose('maren', 'use', 1.2), sfx('tool.brush', S('door.apothecary', -14), 0.5),
      say('sorrel', 'neutral', "She won't tell me what she's painting. She's been up the ladder of her own mind since noon."),
      pose('maren', 'use', 1),
      walk('maren', S('door.apothecary', -6, 20), 'walk'), face('maren', 'up'),
      pan(S('door.apothecary', 0, -34), 1.4),
      say('maren', 'neutral', "There. Under the sign. Read it out, {player}. I want to hear how it sounds."),
      ...choose('maren', 'happy', "Go on.", ["\"Vey and Solace.\"", "\"Vey & Solace — Remedies & Surgery.\""], [
        [wait(0.4)],
        [say('maren', 'happy', "The ampersand took an hour. It's a very good ampersand.")],
      ]),
      wait(0.8),
      say('sorrel', 'surprised', "...That's your name second."),
      say('maren', 'neutral', "Alphabetical is for cowards."),
      say('sorrel', 'sad', "You were meant to retire and hand it to me. That was the plan."),
      say('maren', 'neutral', "I'm not handing you anything. I'm standing next to you. Partners. Same sign. Different ladders."),
      emote('sorrel', 'love', 1.6),
      say('sorrel', 'happy', "...Mm. Acceptable."),
      bond('maren', 70), bond('sorrel', 30),
      ...close(1.4),
    ],
  }),
];
