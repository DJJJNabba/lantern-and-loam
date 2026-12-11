/**
 * Storyline 1 — The School Count (cast.md Part II). Four set-pieces keyed to the quests in
 * src/content/quests/storylines.ts: school_letter → school_charter → school_pupils → school_inspector.
 * The quests' own objectives (talk / reach / deliver / festival:start) do the bookkeeping; these scenes stage the
 * moments. Flags set here: none (the quests set story.school.*).
 */
import {
  DOW, all, bond, by, cast, choose, close, emote, face, fx, h, light, look, me, music, near, open, pan, pose, prop, quest,
  S, say, scene, sfx, T, together, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.story.school.letter', talks: ['juno', 'linnet'], kind: 'story', title: 'Under Five (Juno finds the letter)', serves: 'school_letter: Hear Juno out / Ask Linnet',
    when: { map: 'int.school', time: [h(14), h(17, 30)], cond: all(quest('school_letter'), { dayOfWeek: [0, 1, 2, 3, 4] }) },
    steps: [
      ...open({
        cam: T(9, 6),
        actors: [
          cast('juno', S('teacher.desk', 0, 10), 'up'), cast('pim', S('teacher.desk', 18, 12), 'left'), me(S('entry'), 'up'),
          cast('linnet', S('entry', 0, 10), 'up', { alpha: 0 }),
        ],
        music: 'school',
      }),
      say('pim', 'happy', "Read it again. Do the voice."),
      sfx('letter.unfold', S('teacher.desk'), 0.6),
      say('juno', 'neutral', "\"The board regrets that any school of fewer than five pupils at Lanternfall shall be closed and its pupils sent to Ostry.\""),
      face('juno', 'down'),
      say('juno', 'neutral', "{player}. Good. A witness. I was looking for the chalk. The chalk was not in the drawer. This was."),
      walk('me', S('teacher.desk', -14, 20), 'walk'), face('me', 'up'),
      say('juno', 'sad', "There are two of us. Me and Pim. Pim doesn't count."),
      say('pim', 'angry', "I DO count!"),
      say('juno', 'neutral', "He does count. You know what I mean. Two is less than five by three. I checked it three ways."),
      say('pim', 'sad', "...Ostry's got no frogs. I asked Nessa. It's all roads."),
      { do: 'actor', id: 'linnet', alpha: 1, s: 0.5 },
      walk('linnet', S('teacher.desk', -30, 24), 'walk'),
      together(face('juno', 'down'), face('pim', 'down'), face('me', 'left')),
      say('linnet', 'surprised', "Oh. Oh no. You found it."),
      say('linnet', 'sad', "I was going to tell you. I was going to fix it first and then tell you. That was the plan."),
      ...choose('linnet', 'sad', "There's nobody else to count. I've counted the whole valley twice.", ["Then we change what counts.", "We'll find three more. I promise."], [
        [say('linnet', 'neutral', "Change what— oh. Oh, that's an Oriel sort of thought.", "{e:happy}I'll ask the reeve. He loves a definition."), bond('linnet', 30)],
        [say('linnet', 'happy', "Three more. By Lanternfall. All right. All right. Let's be marvellous about it."), bond('linnet', 30)],
      ]),
      say('juno', 'neutral', "I'm writing that down. As a promise. Witnessed by Pim Quince."),
      say('pim', 'happy', "I'm a witness! I'm a WITNESS!"),
      ...close(),
    ],
  }),

  scene({
    id: 'village.story.school.charter', talks: ['oriel', 'dorian'], kind: 'story', title: 'Any Person Who Would Learn (the charter)', serves: 'school_charter: Search the Archive / Help Dorian',
    when: { map: 'int.archive', time: [h(9), h(18)], cond: quest('school_charter') },
    steps: [
      ...open({
        cam: T(11, 7),
        actors: [
          cast('dorian', S('shelves.1', 10, 10), 'up'), cast('oriel', S('reading.table', 0, 12), 'up'), cast('juno', S('reading.table.2', 0, 12), 'up'),
          me(S('entry'), 'up'),
        ],
        music: 'archive',
      }),
      say('oriel', 'neutral', "Ah, {player}. We are mounting a search. I am supervising. Supervising is a reeve's most strenuous duty."),
      say('dorian', 'neutral', "The charter of the school. Eleven twenty-something. It's here. Everything's here. Nothing is where it should be."),
      walk('me', S('display.hall', 0, 0), 'walk'), face('me', 'up'),
      together(
        [pose('dorian', 'use', 0.8), sfx('ui.page', S('shelves.1'), 0.6), pose('dorian', 'use', 0.8)],
        [pose('juno', 'use', 0.8), sfx('ui.page', S('reading.table.2'), 0.6)],
      ),
      say('juno', 'neutral', "This one says \"Drains, Miscellaneous\". It is not about drains."),
      emote('dorian', 'exclaim', 0.8),
      walk('dorian', S('reading.table.2', -16, 12), 'brisk'), face('dorian', 'right'),
      say('dorian', 'surprised', "It's— oh, it's misfiled under drains. Who files a school under drains?"),
      say('oriel', 'neutral', "Stellan Brandt, in eleven ninety, when he was helping."),
      sfx('letter.unfold', S('reading.table.2')),
      say('dorian', 'neutral', "\"The school of Kettlewick shall teach any person of the village who would learn, of whatever age, without fee.\""),
      wait(1),
      say('oriel', 'happy', "Any person. Of whatever age.", "{e:neutral}The board's letter says pupils. It does not say what a pupil is. And here we have a definition, in a better hand than theirs."),
      ...choose('oriel', 'happy', "As reeve, I find this extremely satisfying.", ["So grown-ups can enrol.", "Juno found it."], [
        [say('oriel', 'happy', "Grown people. Old people. Goatherds. Delvers. Couriers. Anyone who would learn."), bond('oriel', 30)],
        [say('juno', 'happy', "I found it. Under drains. Write that in the footnote, Master Dorian Ashgrove."), say('dorian', 'happy', "Footnote one. Colleague Juniper Thane."), bond('juno', 30)],
      ]),
      say('juno', 'neutral', "We need three grown-ups who will sit at a desk on a Sunday without laughing. That is the hard part."),
      ...close(),
    ],
  }),

  scene({
    id: 'village.story.school.night_class', kind: 'story', title: 'Night Class (the first lesson)', serves: 'after school_pupils (story.school.pupils); Linnet 8',
    when: { map: 'int.school', time: [h(17), h(21)], cond: all({ flag: 'story.school.pupils' }, { dayOfWeek: DOW.sun }) },
    steps: [
      ...open({
        cam: T(8, 7),
        look: 'dusk',
        actors: [
          cast('linnet', S('blackboard', 0, 14), 'down'), cast('dorian', S('teacher.desk', 14, 8), 'down'),
          cast('bram', S('desk.1'), 'up', { anim: 'sit' }), cast('nessa', S('desk.2'), 'up', { anim: 'sit' }), cast('garrick', S('desk.2', 48, 0), 'up', { anim: 'sit' }),
          me(S('entry', 20, -6), 'up'),
          cast('pim', S('entry', -16, 0), 'up'), cast('juno', S('entry', -30, 0), 'up'),
        ],
        music: 'school',
      }),
      light('stove', S('stove', 0, -6), 50, [1, 0.6, 0.3], { flicker: 0.2 }),
      say('linnet', 'happy', "Good evening, class. That's you. You're the class. Isn't that marvellous?"),
      say('nessa', 'neutral', "Two thousand steps to sit down. Go on, then. Teach me the coast."),
      say('linnet', 'neutral', "Tonight: letters. Bram, you want to write your songs down. Nessa, you want maps. Garrick—"),
      say('garrick', 'neutral', "Garrick wants nothing. Garrick is here to keep an eye on the furniture."),
      pose('linnet', 'use', 1.2), sfx('ui.page', S('blackboard'), 0.6), fx('dust', S('blackboard', 0, -10), { count: 4 }),
      say('linnet', 'neutral', "A is for— anyone? A is for—"),
      say('bram', 'blush', "...Anselm. A— A is for Anselm."),
      say('pim', 'happy', "(whispering) A is for ANVIL."),
      say('juno', 'neutral', "(whispering) We are not enrolled in this class, Pim Quince. We are observers."),
      wait(1),
      pose('garrick', 'cheer', 1.2), emote('garrick', 'question', 1.4),
      say('linnet', 'surprised', "Garrick? You have your hand up."),
      say('garrick', 'sad', "...How do you write \"Wenna\"? I've— I've never seen it written. I'd like to see it written."),
      wait(1.4),
      say('linnet', 'sad', "...Of course. Of course. Excuse me. One moment. Dorian, the chalk—"),
      walk('linnet', S('entry', 40, 0), 'walk', { wait: false }), wait(0.8),
      { do: 'actor', id: 'linnet', alpha: 0, s: 0.5 },
      walk('dorian', S('blackboard', 0, 14), 'walk'), face('dorian', 'up'), pose('dorian', 'use', 1.6), sfx('ui.page', S('blackboard'), 0.5),
      say('dorian', 'neutral', "W. E. N. N. A."),
      wait(1.4),
      say('garrick', 'happy', "...Huh. Five letters. She'd have liked that. She liked things that were short and did their job."),
      ...choose('garrick', 'neutral', "What are you looking at, delver?", ["(Look away kindly.)", "It's a good name to learn first."], [
        [wait(1.2)],
        [say('garrick', 'happy', "It is. Best name there is. After 'lamp'.")],
      ]),
      { do: 'actor', id: 'linnet', alpha: 1, s: 0.5 }, walk('linnet', S('blackboard', 20, 18), 'walk'),
      say('linnet', 'happy', "Right. Sorry. Chalk dust. Where were we. Five pupils. Five. Of varied age."),
      ...close(1.4),
    ],
  }),

  scene({
    id: 'village.story.school.count', talks: ['linnet'], kind: 'story', title: 'The School Count read aloud (pay-off)', serves: 'school_inspector: Be in the square for Lanternfall',
    when: {
      map: 'kettlewick', time: [h(18, 45), h(21)],
      cond: all(quest('school_inspector'), { season: 'autumn', day: 28 }, near('bridge.middle.2', 12)),
      priority: -1,
    },
    steps: [
      ...open({
        cam: S('bridge.middle.2', 0, -10),
        look: 'dusk',
        music: 'festival.night',
        actors: [
          cast('oriel', S('bridge.middle.2'), 'up'), me(S('bridge.middle', -36, 0), 'right'),
          cast('linnet', S('bridge.middle', 30, -6), 'down'), cast('anselm', S('bridge.middle', 46, -2), 'down'),
          cast('pim', S('bridge.middle', -20, -16), 'down'), cast('juno', S('bridge.middle', -4, -18), 'down'),
          cast('bram', S('bridge.middle', 60, -24), 'down'), cast('nessa', S('bridge.middle', 70, -10), 'left'), cast('garrick', S('bridge.middle', -56, -14), 'right'),
          cast('dorian', S('bridge.middle', 16, -26), 'down'), cast('posy', S('bridge.middle', -52, 10), 'right'),
        ],
      }),
      fx('firefly_glow', S('bridge.middle', 0, 30), { count: 6 }),
      face('oriel', 'up'),
      say('oriel', 'neutral', "And last, before the lanterns: a letter from the lowland board. On the matter of Kettlewick school."),
      sfx('letter.unfold', S('bridge.middle.2'), 0.8),
      say('linnet', 'sad', "(Five. Five. I'm going to be sick.)"),
      say('oriel', 'neutral', "\"The board has received the school's count. One: Pim Quince, aged nine.\""),
      pose('pim', 'cheer', 0.8),
      say('oriel', 'neutral', "\"Two: Juniper Thane, aged ten. Three: Bram Calloway, aged thirty-eight. Four: Nessa Pike, aged twenty-two.\""),
      emote('bram', 'happy', 1.2, false),
      say('oriel', 'neutral', "\"Five: Garrick Stonehand, aged seventy-seven.\""),
      say('garrick', 'happy', "Seventy-seven and a half!"),
      say('oriel', 'neutral', "\"Five pupils, of varied age. The school shall remain open.\""),
      wait(0.6),
      together(
        sfx('festival.cheer', undefined, 0.9), fx('hearts', S('bridge.middle', 30, -20), { count: 4 }),
        pose('pim', 'cheer', 1.6), pose('juno', 'cheer', 1.6), pose('nessa', 'cheer', 1.4), pose('anselm', 'cheer', 1.6),
      ),
      sfx('festival.clap', undefined, 0.8), wait(0.4), sfx('festival.clap', undefined, 0.6),
      say('anselm', 'happy', "SHE'S DONE IT! FARROW TAKES THE YEAR! THE BRIDGE GOES WILD!"),
      walk('linnet', S('bridge.middle', 22, 6), 'slow'), pose('linnet', 'sit'),
      say('linnet', 'happy', "I'm sitting down. On the bridge. It's fine. It's marvellous. It's all completely marvellous."),
      say('posy', 'happy', "Ha! Seventy-seven-year-old schoolboy. Garrick Stonehand, I'll be checking your homework."),
      ...choose('linnet', 'happy', "{player}. You found them. All three.", ["They found themselves. I just knocked.", "Night class. Sunday. Bring blankets."], [
        [say('linnet', 'happy', "That's the most teacherly thing anyone's ever said to me."), bond('linnet', 60)],
        [say('linnet', 'happy', "On the roof! Under the Heron! Every pupil!"), say('nessa', 'neutral', "Four thousand steps to the roof and back. Worth it."), bond('linnet', 60)],
      ]),
      ...close(1.6),
    ],
  }),
];
