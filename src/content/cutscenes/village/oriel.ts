/**
 * Elder Oriel Thane — five friendship scenes (2, 4, 6, 8, 10 bonds). The reeve's memory: the permit for the keeper
 * of the Ninth Step, Tuesday chess with Yew, the 1188 vote, the letter from Juno's mother, and the old words on
 * Lantern Bridge. Voice: measured and formal, then he punctures himself; lowers his voice instead of raising it.
 */
import {
  DOW, WET, all, bond, by, cast, choose, close, emote, face, flag, fx, h, hearts, light, look, me, music, near, open, pan,
  pose, S, say, scene, sfx, T, together, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.oriel.h2', kind: 'bond', npc: 'oriel', bonds: 2, title: 'The Permit',
    when: { map: 'int.elder_hall', time: [h(9), h(16, 30)], cond: all(hearts('oriel', 2), { not: { dayOfWeek: DOW.sun } }) },
    steps: [
      ...open({ cam: T(15, 6), actors: [cast('oriel', S('reeve.desk'), 'down'), me(S('entry'), 'up')] }),
      say('oriel', 'neutral', "Ah. {player}. Come in. You have arrived at the most important moment of my week.", "I am about to use the large stamp."),
      walk('me', [T(10, 7), S('reeve.desk.front', 0, 6)], 'walk'), face('me', 'up'),
      say('oriel', 'neutral', "A permit. Drafted this morning, in my best hand, which is also my only hand.", "\"The bearer may cultivate the Ninth Step of the Ninefold Terraces in the manner of the old keepers.\""),
      say('oriel', 'neutral', "Nobody has asked for one of these in a hundred years. The form still exists.", "That, {player}, is governance. We keep the forms, in case the people come back."),
      pose('oriel', 'use', 0.6), sfx('item.place', S('reeve.desk'), 1, 0.7), wait(0.3),
      pose('oriel', 'use', 0.6), sfx('item.place', S('reeve.desk'), 1, 0.6), wait(0.6),
      say('oriel', 'neutral', "There. Stamped twice. Once for the village, once because I enjoy it."),
      pose('oriel', 'use', 1.4), sfx('ui.page', S('reeve.desk'), 0.7), wait(0.6),
      emote('me', 'question', 1.2),
      say('oriel', 'happy', "Hm? Oh. A small addition in the margin. Not strictly regulation.", "\"...and to be happy there.\""),
      ...choose('oriel', 'neutral', "As reeve, I must disapprove of marginalia. As a man, I stand by it.", ["Is that legally binding?", "Thank you, Elder."], [
        [say('oriel', 'happy', "Entirely. I checked. Nothing in the charter forbids happiness.", "Odessa will find a way to charge for it. Give her a week."), bond('oriel', 40)],
        [say('oriel', 'happy', "Thank the stamp. It did the heavy work.", "{e:neutral}Your grandmother never asked for a permit. She simply did it, and let me catch up."), bond('oriel', 40)],
      ]),
      ...close(),
    ],
  }),

  scene({
    id: 'village.oriel.h4', kind: 'bond', npc: 'oriel', bonds: 4, title: 'Chess Lesson',
    when: { map: 'int.elder_hall', time: [h(7, 30), h(11)], cond: all(hearts('oriel', 4), { dayOfWeek: DOW.tue }) },
    steps: [
      ...open({
        cam: T(17, 9),
        actors: [
          cast('yew', S('chess.seat.1'), 'right', { anim: 'sit' }), cast('oriel', S('chess.seat.2'), 'left', { anim: 'sit' }),
          me(T(17, 12), 'up'),
        ],
      }),
      sfx('item.place', T(17, 10), 0.5), wait(0.6),
      say('yew', 'happy', "Knight to the river. And my queen to the middle of everything.", "There. Let us see what she wants."),
      wait(0.8), sfx('item.place', T(17, 10), 0.5), wait(0.4),
      say('oriel', 'neutral', "She wants to be taken, Sister. As she does every Tuesday.", "Rook. Check. And, I'm afraid, the rest of it."),
      emote('yew', 'exclaim', 1),
      say('yew', 'surprised', "Oh!", "{e:happy}Two hundred and twelve. What a beautiful way to lose. Good morning, {player}."),
      pose('yew', 'idle'), walk('yew', [T(15, 11), S('entry')], 'walk'), together(face('oriel', 'down'), face('me', 'right')),
      walk('yew', S('entry', 0, 16), 'walk'),
      say('oriel', 'neutral', "Sit. The chair is warm, which is the only advantage she ever leaves me."),
      walk('me', S('chess.seat.1'), 'walk'), face('me', 'right'), pose('me', 'sit'),
      say('oriel', 'neutral', "Look. Move three. She gave away her bishop to see what my knight would do.", "It would do what it always does. Take the bishop. I have never once been surprised by my knight."),
      ...choose('oriel', 'neutral', "So. Why does she lose?", ["Because she plays recklessly.", "Because she plays to find out."], [
        [say('oriel', 'neutral', "That is what I told myself for twenty years.", "{e:sad}It is the wrong answer. I was pleased with it for a long time.")],
        [emote('oriel', 'idea', 1), say('oriel', 'surprised', "...Yes. Precisely that. You've been talking to her."), bond('oriel', 30)],
      ]),
      say('oriel', 'neutral', "She plays to see what happens. I play not to lose.", "{e:happy}Guess which of us is happier. Then guess which of us is reeve."),
      bond('oriel', 40),
      ...close(),
    ],
  }),

  scene({
    id: 'village.oriel.h6', kind: 'bond', npc: 'oriel', bonds: 6, title: 'The Old Vote (1188)',
    when: { map: 'int.elder_hall', time: [h(14), h(17)], cond: all(hearts('oriel', 6), WET) },
    steps: [
      ...open({ cam: T(6, 6), actors: [cast('oriel', S('records.shelf.2'), 'up'), me(S('entry'), 'up')] }),
      pose('oriel', 'use', 1), sfx('ui.page', S('records.shelf.2'), 0.6),
      say('oriel', 'neutral', "Rain. Good. Nobody comes to the Hall in the rain except people who want something read.", "Today that is me. Close the door, would you."),
      walk('me', [T(4, 9), T(4, 6)], 'walk'), face('me', 'left'),
      say('oriel', 'neutral', "The winter of eleven eighty-eight. You will hear about it. I would rather you heard it here."),
      look('memory', 2.5),
      face('oriel', 'down'),
      say('oriel', 'sad', "The harvest failed. The road closed in the first week of Frostfall. Amsel Tarrow died in the second.", "She kept the Craft lantern. Fifty years. Oil and paper, every new moon."),
      say('oriel', 'sad', "Her grand-niece was seventeen and ready to take it on. Corra. Clever hands. Too serious by half."),
      say('oriel', 'sad', "The council could buy oil and paper for the lantern, or grain for forty families. Three voted one way. Three the other.", "I was the seventh vote."),
      wait(1.4),
      say('oriel', 'neutral', "We ate. Everyone lived. I told Corra, next year.", "{e:sad}There was no next year. The lantern went cold and the girl went to Ostry."),
      look(null, 2),
      ...choose('oriel', 'sad', "I fed forty families that winter. I'd do it again.", ["Then you chose right.", "And you never forgave yourself."], [
        [say('oriel', 'neutral', "Perhaps. Right is a large word for a small vote.", "I chose bread. The mountain chose quiet. Both of us have been keeping the books since."), bond('oriel', 40)],
        [say('oriel', 'sad', "No. Both, you see. I'd do it again, and I'll never forgive myself.", "{e:neutral}Both. At once. That is the whole of being reeve, {player}. Nobody tells you."), bond('oriel', 60)],
      ]),
      walk('oriel', T(3, 6), 'slow'), face('oriel', 'right'),
      say('oriel', 'neutral', "Your grandmother was the only one who never said I was right, and never said I was wrong.", "She brought me a cup of tea every winter after. Never a word. I miss that tea."),
      flag('oriel.told_1188'),
      ...close(1.2),
    ],
  }),

  scene({
    id: 'village.oriel.h8', kind: 'bond', npc: 'oriel', bonds: 8, title: "Juno's Letter",
    when: { map: 'int.thane_house', time: [h(19, 30), h(22)], cond: hearts('oriel', 8) },
    steps: [
      ...open({
        cam: T(14, 7),
        look: 'night',
        actors: [cast('juno', S('juno.bed'), 'down', { anim: 'sleep' }), cast('oriel', S('study.desk'), 'down', { anim: 'sit' }), me(S('entry'), 'up')],
      }),
      fx('zzz', S('juno.bed', 0, -18), { count: 2 }),
      say('oriel', 'neutral', "Quietly. She sleeps like a beetle under a leaf, but she hears everything.", "Come. Sit. I've had a letter."),
      walk('me', T(12, 7), 'slow'), face('me', 'up'),
      sfx('letter.unfold'), wait(0.8),
      say('oriel', 'sad', "From Sela. Juno's mother. The road survey is extended. Another year. Perhaps two.", "\"Tell her I'm sorry. Tell her the stars are different here. Tell her soon.\""),
      say('oriel', 'sad', "Soon. I have said soon to that child for three years.", "Every time I say it, she writes it down. She's keeping a record. Of course she is."),
      wait(1), face('oriel', 'right'), pan(S('juno.bed'), 1.6), wait(1.2), pan(T(14, 7), 1.4), face('oriel', 'down'),
      say('oriel', 'neutral', "I'm done with soon. I'd like to tell her the truth. I don't know how to do it gently.", "You're good with her. Help me."),
      ...choose('oriel', 'neutral', "How would you begin?", ["Tell her the truth tomorrow. Together.", "Let her read the letter herself.", "Start with: your mother loves you."], [
        [say('oriel', 'happy', "Together. At breakfast, with jam, which is a bribe and I don't care.", "Thank you. I'll need a second. Reeves always need a second."), bond('oriel', 60)],
        [say('oriel', 'neutral', "...Yes. She'd want the evidence. She'd want it in Sela's own hand.", "{e:sad}And I'd want to stop reading it aloud in my head. Yes."), bond('oriel', 60)],
        [say('oriel', 'sad', "That first. Before the year, before the road.", "{e:happy}You're right. She can take a fact. She can't take a fact on its own."), bond('oriel', 60)],
      ]),
      wait(0.6), sfx('animal.moth', S('juno.bed', 0, -10), 0.4),
      say('juno', 'neutral', "...Grandpa. Is that a letter.", "{e:sad}Is it soon."),
      together(face('oriel', 'right'), face('me', 'right')),
      wait(1.2),
      say('oriel', 'sad', "Go to sleep, little scientist. We'll look at the evidence in the morning. All of it. I promise.", "{e:neutral}...No more soon."),
      ...close(1.6),
    ],
  }),

  scene({
    id: 'village.oriel.h10', kind: 'bond', npc: 'oriel', bonds: 10, title: 'The Words (Lanternfall)',
    when: { map: 'kettlewick', time: [h(21, 30), h(25)], cond: all(hearts('oriel', 10), { season: 'autumn', day: 28 }, { flag: 'story.act2' }, near('bridge.middle', 9)) },
    steps: [
      ...open({
        cam: S('bridge.middle', 0, 8),
        look: 'night',
        music: 'festival.night',
        actors: [cast('oriel', S('bridge.middle'), 'down'), me(S('bridge.middle', 0, 22), 'up'), cast('posy', S('bridge.middle.2', 22, 20), 'left'), cast('juno', S('bridge.middle.2', -20, 22), 'right')],
      }),
      fx('firefly_glow', S('bridge.middle', -40, 30), { count: 6 }), fx('firefly_glow', S('bridge.middle', 40, 40), { count: 6 }),
      say('oriel', 'neutral', "The crowd has gone home to argue about whose lantern went furthest. Good. I wanted the bridge."),
      say('oriel', 'neutral', "Every Lanternfall the reeve says the old words over a lit lantern. Since the last one went out, I have had nothing to say them over."),
      light('cord', by('oriel', 0, -14), 20, [1, 0.45, 0.35], { intensity: 0.6 }),
      say('oriel', 'neutral', "This is the reeve's cord. Knotted once for every keeper who ever held a lantern on this mountain.", "Hold it. Both hands. It is heavier than it looks. That is the point."),
      walk('me', S('bridge.middle', 0, 12), 'slow'), sfx('item.get'), wait(0.6),
      face('oriel', 'down'),
      say('oriel', 'neutral', "Stone under. Water over. Flame between.", "We are still here. We have not gone. Keep us, and we will keep you."),
      sfx('lantern.float', S('bridge.middle', 0, 40)), fx('spirit_glow', S('bridge.middle', 0, 40), { count: 10 }),
      wait(1.6),
      say('posy', 'happy', "You said it right for once, Oriel Thane. Fifty years and you finally said it right."),
      say('oriel', 'happy', "I have always said it right, Posy. Nobody has ever been here to hear it."),
      wait(0.8),
      ...choose('oriel', 'neutral', "Now give me the cord. ...Or don't.", ["(Hand it back.)", "(Keep holding it.)"], [
        [say('oriel', 'happy', "Thank you. I'll keep it warm a little longer.", "{e:neutral}The keeper of the Ninth Step should hold it one day. Not yet. Soon. ...A real soon, this time."), bond('oriel', 80)],
        [emote('oriel', 'happy', 1.4), say('oriel', 'happy', "Ha. Good. The keeper of the Ninth Step should hold it.", "I was only ever keeping it warm."), bond('oriel', 80)],
      ]),
      say('juno', 'happy', "Grandpa. The evidence suggests that was a good speech."),
      emote('oriel', 'love', 1.6),
      ...close(1.6),
    ],
  }),
];
