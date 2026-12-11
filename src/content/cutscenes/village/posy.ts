/**
 * Granny Posy Wick — five friendship scenes (2, 4, 6, 8, 10 bonds). She carries the lantern story's memory of
 * Ottilie ("Tilly"): the picking lesson, the two chairs, the steps seen from the overlook, the month they didn't
 * speak, and the box of tin lids. Voice: bossy, cheerful, short bursts, calls the player "sprout".
 */
import {
  DRY, MIST, WET, all, bond, cast, choose, close, emote, face, fx, give, h, hearts, look, me, near, open, pan, pose,
  prop, S, say, scene, sfx, T, together, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.posy.h2', kind: 'bond', npc: 'posy', bonds: 2, title: 'Two Leaves and a Bud',
    when: { map: 'terrace_road', time: [h(6), h(8, 30)], cond: all(hearts('posy', 2), DRY, near('wick_cottage.garden', 7)) },
    steps: [
      ...open({
        cam: S('wick_cottage.garden', 16, -8),
        actors: [cast('posy', S('wick_cottage.garden'), 'up'), me(S('wick_cottage.garden', 40, 4), 'left')],
      }),
      pose('posy', 'use', 0.9), fx('leaves', S('wick_cottage.garden', 0, -10), { count: 5 }), sfx('res.forage', S('wick_cottage.garden')),
      face('posy', 'right'),
      say('posy', 'neutral', "Sprout. You're late. The dew's half off already.", 'Come here. Hands out. No, the other way up.'),
      walk('me', S('wick_cottage.garden', 18, 2), 'walk'), face('me', 'up'),
      say('posy', 'neutral', 'Look at the tip. Two leaves, and the little curled one between. The bud.', 'Pinch with your nail. Don\'t pull. Pulling is for weeds and teeth.'),
      pose('me', 'use', 0.8), sfx('res.forage', S('wick_cottage.garden', 18)), fx('leaves', S('wick_cottage.garden', 18, -10), { count: 4 }),
      wait(0.4), face('posy', 'right'), emote('posy', 'exclaim', 0.9),
      sfx('ui.pop', S('wick_cottage.garden', 18), 0.8, 0.7),
      say('posy', 'angry', 'Three! That\'s three leaves. Three is greed, sprout.', 'The bush remembers who\'s greedy. It sulks for a week.'),
      ...choose('posy', 'neutral', 'Well? What do you say to the bush?', ['Sorry. Two and a bud.', 'The third one looked lonely.'], [
        [
          say('posy', 'happy', 'Better. Say it while you pick. Two and a bud, two and a bud.', 'Your hands learn it after your mouth does. Mouths are quicker. Worse, but quicker.'),
          bond('posy', 30),
        ],
        [
          emote('posy', 'question', 1),
          say('posy', 'surprised', 'Lonely!', '{e:happy}Ha! She said that. Your grandmother. Lonely, word for word, sixty years ago.', 'I slapped her hand too. She took it better than you.'),
          bond('posy', 45),
        ],
      ]),
      say('posy', 'happy', 'Here. For the slap.', 'Don\'t look at it like that. It\'s barely sticky. Eat it before Hob sees.'),
      give('candied_chestnuts', 1), sfx('item.get'),
      say('posy', 'neutral', 'Now a whole row. I\'ll count.', 'I\'m very good at counting other people\'s mistakes.'),
      face('posy', 'up'),
      together(
        [pose('posy', 'use', 0.9), wait(0.5), pose('posy', 'use', 0.9)],
        [wait(0.3), pose('me', 'use', 0.9), fx('leaves', S('wick_cottage.garden', 18, -10), { count: 3 }), wait(0.4), pose('me', 'use', 0.9)],
      ),
      sfx('res.forage', S('wick_cottage.garden', 8)),
      say('posy', 'happy', 'Two and a bud. Two and a bud. {e:neutral}...Two. And a bud. Good.'),
      ...close(),
    ],
  }),

  scene({
    id: 'village.posy.h4', kind: 'bond', npc: 'posy', bonds: 4, title: 'Two Cups (the two chairs)',
    when: { map: 'int.wick_cottage', time: [h(18), h(20, 30)], cond: all(hearts('posy', 4), WET) },
    steps: [
      ...open({
        cam: T(8, 7),
        actors: [
          cast('posy', S('kitchen.stove'), 'up'), me(S('entry'), 'up'),
          prop('hob', 'wild.cat', T(4, 9), { anim: 'sleep' }),
        ],
      }),
      sfx('kettle.boil', S('kitchen.stove'), 0.7),
      say('posy', 'neutral', 'Shoes off. You\'re dripping on my floor like a spaniel.', 'Sit by the fire. Kettle\'s nearly there.'),
      walk('me', T(9, 9), 'walk'), face('me', 'up'),
      sfx('tea.pour', S('kitchen.stove')), wait(1.2),
      pose('posy', 'carry'),
      walk('posy', [T(10, 7), T(9, 6)], 'slow', { anim: 'carrywalk', then: 'idle', facing: 'up' }),
      sfx('cook.lid', T(8, 6), 0.6), wait(0.4),
      walk('posy', T(6, 6), 'slow', { facing: 'left' }), sfx('cook.lid', T(5, 6), 0.6),
      walk('posy', S('posy.chair'), 'slow'), face('posy', 'down'), pose('posy', 'sit'),
      wait(1.2), face('posy', 'right'), wait(1),
      say('posy', 'sad', '...Ah. Look at that. Two cups.', 'A year, nearly. And my hands still pour for two.'),
      say('posy', 'sad', 'That\'s her chair. Hob won\'t sit in it. Cats know things. They just won\'t say.'),
      ...choose('posy', 'neutral', "Well, don't stand there like a coat stand.", ['I can sit on the floor.', 'Then I\'ll keep her seat warm.'], [
        [say('posy', 'angry', 'On the floor! In my house! Sit in the chair.', '{e:neutral}A chair wants sitting in. She\'d tell you the same. Louder.'), bond('posy', 30)],
        [say('posy', 'happy', 'Ha. Yes. Keep it warm. She ran cold.', 'Feet on the fender all winter, like a cat. Worse than the cat.'), bond('posy', 45)],
      ]),
      walk('me', T(9, 7), 'walk'), walk('me', T(8, 6), 'slow'), face('me', 'down'), pose('me', 'sit'),
      wait(0.8),
      say('posy', 'happy', 'You know how we met? The first time, we fought over a duck. That doesn\'t count.', 'The first time we properly met, it was a bush. Same bush, same morning. We were seven.'),
      say('posy', 'neutral', 'She said it was her family\'s bush. I said it was mine.', 'It was the Thanes\' bush. We both got a hiding. Then we picked it together, out of spite.'),
      say('posy', 'happy', 'Sixty years of tea, all because neither of us would let go of a twig.'),
      together(pose('hob', 'stretch', 1.2), sfx('animal.cat', T(4, 9), 0.6)),
      walk('hob', T(5, 7), 'slow'), sfx('animal.purr', T(5, 7), 0.6),
      say('posy', 'neutral', 'Drink up. It\'s getting cold, and so is she.', '{e:happy}...That\'s a joke. You\'re allowed to laugh at my jokes. She did. Eventually.'),
      emote('me', 'happy', 1.2),
      bond('posy', 20),
      ...close(1.2),
    ],
  }),

  scene({
    id: 'village.posy.h6', kind: 'bond', npc: 'posy', bonds: 6, title: 'The Overlook',
    when: { map: 'terrace_road', time: [h(16), h(18)], cond: all(hearts('posy', 6), DRY, near('overlook', 7)) },
    steps: [
      ...open({
        cam: S('overlook', -24, -8),
        actors: [cast('posy', S('overlook'), 'down', { anim: 'sit' }), me(S('overlook', -56, 6), 'right')],
      }),
      say('posy', 'neutral', 'Sit. Don\'t wave. I\'m inspecting.'),
      walk('me', S('overlook', -16, 0), 'walk'), face('me', 'down'), pose('me', 'sit'),
      wait(0.6),
      look('dusk', 6),
      pan(S('overlook', -40, 90), 3),
      say('posy', 'neutral', 'There. Ninth Step. The wide one at the bottom.', 'Sixty years ago that was all Broadleaf, end to end. Like a green rug somebody forgot to roll up.'),
      say('posy', 'neutral', 'Seventh step had the plums. Fifth was the paddy Hamm dug me for our wedding. He dug it crooked.', 'Third was where she kept the bees, till the bees went somewhere they liked better.'),
      say('posy', 'happy', 'And the top step. The Ribbon. One bush.', 'She talked to it more than she talked to me. It answered more often, too.'),
      pan(S('overlook', -24, -8), 2.5),
      say('posy', 'sad', 'After she went, I came up here every day and hated it.', 'All that green going grey. Like watching someone forget your name.'),
      wait(0.8), face('posy', 'left'),
      say('posy', 'happy', 'Now look at it. You\'ve made it look like hers.'),
      wait(1),
      say('posy', 'neutral', 'No. That\'s wrong. Don\'t let me get away with that.', '{e:happy}You\'ve made it look like yours. Better. She\'d be livid. She\'d be so pleased.'),
      ...choose('posy', 'neutral', "What? Say it. You've got a face on.", ['It\'s still hers.', 'It\'s ours now.'], [
        [say('posy', 'neutral', 'Hers, yours. It\'s the mountain\'s. We\'re only the ones holding the hoes.'), bond('posy', 40)],
        [say('posy', 'happy', 'Ours. Hm.', 'I\'ll allow it. I\'ll allow it, sprout.'), bond('posy', 50)],
      ]),
      face('posy', 'down'), wait(1.4),
      ...close(1.4),
    ],
  }),

  scene({
    id: 'village.posy.h8', kind: 'bond', npc: 'posy', bonds: 8, title: 'The Ribbon (the month they did not speak)',
    when: { map: 'farm', time: [h(6), h(9)], cond: all(hearts('posy', 8), MIST, { flag: 'story.ribbon_found' }, near('larks_ribbon', 8)) },
    steps: [
      ...open({
        cam: S('larks_ribbon', 0, 8),
        look: 'dawn',
        actors: [cast('posy', S('larks_ribbon', -18, 10), 'up'), me(S('larks_ribbon', 18, 10), 'up')],
        music: 'heart',
      }),
      fx('mist_puff', S('larks_ribbon', 0, 10), { repeat: 2, every: 0.6 }),
      pose('posy', 'use', 1.1), sfx('res.forage', S('larks_ribbon')),
      say('posy', 'neutral', 'Breath tea. Picked in the mist, before the sun gets a word in.', 'Sweeter. That one\'s true. I didn\'t make it up.'),
      pose('me', 'use', 0.9), fx('leaves', S('larks_ribbon', 10, -6), { count: 3 }),
      wait(0.8), pose('posy', 'use', 1.6), wait(0.6),
      say('posy', 'neutral', 'Hm. My hands are shaking. It\'s the cold.', 'It\'s the cold, sprout. Don\'t look at me like Maren.'),
      walk('posy', S('larks_ribbon', -30, 26), 'slow'), face('posy', 'down'), pose('posy', 'sit'),
      wait(1),
      say('posy', 'sad', 'Spring of \'99 she told me she was going up Cloudgate. Seventy-seven years old. For the Moon lantern.'),
      say('posy', 'sad', 'I said she\'d die on that pass. I said worse.', 'I said if she went, I wouldn\'t come to the funeral.'),
      say('posy', 'sad', 'We didn\'t speak for a month. Sixty years, and we threw away a month like peelings.'),
      say('posy', 'neutral', 'Then Hollis Marrow carried her down off the last switchback.', 'Next morning she knocked on my door with a tin of tea and said, "You were right."'),
      say('posy', 'sad', 'I\'d have given every leaf on this mountain to be wrong.'),
      ...choose('posy', 'sad', "Well. That's the whole of it. A month.", ['Would you have stopped her?', '(Sit down beside her.)'], [
        [say('posy', 'neutral', 'Stopped her? Nobody stopped Tilly.', '{e:happy}You walked beside her and carried the flask. That was the job. I was good at it.'), bond('posy', 50)],
        [
          walk('me', S('larks_ribbon', -14, 26), 'slow'), face('me', 'down'), pose('me', 'sit'), wait(1.2),
          say('posy', 'happy', '...Thank you, sprout. That\'ll do. That\'ll do nicely.'), bond('posy', 70),
        ],
      ]),
      wait(0.8),
      say('posy', 'neutral', 'Go on. Finish the bush. Two and a bud.', 'I\'ll sit. I\'m very good at sitting. I\'ve been practising for eighty years.'),
      together(
        walk('me', S('larks_ribbon', 14, 10), 'walk', { facing: 'up' }),
        fx('mist_puff', S('larks_ribbon', -20, 20), { repeat: 2, every: 0.8 }),
      ),
      pose('me', 'use', 0.9), sfx('res.forage', S('larks_ribbon')),
      ...close(1.4),
    ],
  }),

  scene({
    id: 'village.posy.h10', kind: 'bond', npc: 'posy', bonds: 10, title: 'The Lids', serves: 'after lark_ribbon_tin (story.posy_lids)',
    when: { map: 'int.wick_cottage', time: [h(9), h(20)], cond: all(hearts('posy', 10), { flag: 'story.posy_lids' }) },
    steps: [
      ...open({
        cam: T(9, 7),
        actors: [
          cast('posy', S('posy.chair'), 'down', { anim: 'sit' }), me(S('entry'), 'up'),
          prop('hob', 'wild.cat', T(6, 8), { anim: 'sit' }),
        ],
        music: 'letter',
      }),
      say('posy', 'happy', 'There you are. Sit. Bring the box. Yes, that box. You know which box.'),
      walk('me', T(9, 8), 'walk'), walk('me', T(9, 7), 'walk'), walk('me', T(8, 6), 'slow'), face('me', 'down'), pose('me', 'sit'),
      wait(0.6),
      say('posy', 'neutral', 'Open the top one. Spring of \'44. Read it to me. My eyes are fine. I just like hearing it.'),
      sfx('letter.unfold'), wait(0.8),
      say('posy', 'happy', '"P. This year\'s is bitter. So were you in March. Drink it anyway. T."', '{e:sad}Ha. She wrote that in a lid. Sixty years of that, sprout. Sixty lids of cheek.'),
      say('posy', 'neutral', 'She said I\'d know when to give them to you.', 'I knew a month ago.'),
      wait(1),
      say('posy', 'sad', 'I wanted one more month of being needed. That\'s the truth. Don\'t make a face.'),
      ...choose('posy', 'sad', 'There. Said it. Your turn.', ['I still need you.', 'Teach me to write a lid.'], [
        [say('posy', 'happy', 'Course you do. Who else would tell you you\'re slouching?', 'Still. It\'s your turn to boss. I\'ve decided. Boss me a little.'), bond('posy', 60)],
        [say('posy', 'happy', 'That\'s easy. Short, rude and true.', 'Next spring you send me a tin. I\'ll send you one back. And we start again. Lid one.'), bond('posy', 60)],
      ]),
      walk('hob', T(7, 6), 'slow'), sfx('animal.purr', T(7, 6), 0.6),
      say('posy', 'happy', 'Look at him. Sitting by her chair. Traitor.', '{e:neutral}Pour the tea, sprout. Two cups. And this time I mean it.'),
      walk('me', S('tea.table', -8, 0), 'walk'), face('me', 'up'), sfx('tea.pour', S('tea.table')), wait(1.4),
      emote('posy', 'love', 1.6),
      ...close(1.6),
    ],
  }),
];
