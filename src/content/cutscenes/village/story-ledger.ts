/**
 * Storyline 3 — The Ledger (cast.md Part II). Keyed to ledger_on_account → ledger_paid_in_kind; the pay-off is the
 * "paid in kind" evening at the Pantry door (Odessa's 10). Flags set here: none (the quests set story.ledger.*).
 */
import {
  DOW, all, bond, by, cast, choose, close, emote, face, fx, h, card, light, look, me, music, near, open, pan, pose, prop,
  quest, S, say, scene, sfx, stroll, T, together, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.story.ledger.budget', talks: ['oriel'], kind: 'story', title: 'The Budget (Oriel sees the red column)', serves: 'ledger_on_account: Speak to the reeve, carefully',
    when: { map: 'int.elder_hall', time: [h(9), h(16, 30)], cond: quest('ledger_on_account') },
    steps: [
      ...open({
        cam: T(16, 6),
        actors: [cast('oriel', S('reeve.desk'), 'down'), cast('odessa', S('reeve.desk.front', -10, 0), 'up'), me(S('entry'), 'up')],
        music: 'hall',
      }),
      say('odessa', 'neutral', "Lantern oil for the square, forty chimes. A new roof for the school, two hundred. Your hat, Elder, which you've put down as 'regalia', nine."),
      say('oriel', 'neutral', "The hat is regalia, Odessa."),
      say('odessa', 'neutral', "The hat is a hat. Right. Next page—"),
      sfx('ui.page', S('reeve.desk'), 0.7), fx('leaves', S('reeve.desk', 0, -6), { count: 3, color: [0.95, 0.92, 0.85] }),
      say('odessa', 'surprised', "That's not— that's my Pantry book, that's not the village book. Give it here."),
      walk('me', S('reeve.desk.front', 16, 16), 'walk'), face('me', 'up'),
      wait(0.8),
      say('oriel', 'neutral', "...On account. Thane, O. Brandt, S. Finch, B. Pike, N. Half the valley, Odessa."),
      say('odessa', 'neutral', "People pay when they can. Policy."),
      say('oriel', 'sad', "There is no such policy. I would know. I have read every policy we have, twice, in the rain."),
      say('odessa', 'neutral', "Then I've just made one. Give me my book, Oriel."),
      pose('oriel', 'use', 0.6), sfx('ui.page', S('reeve.desk')),
      walk('odessa', S('entry', 0, 10), 'brisk', { wait: false }), wait(1), { do: 'actor', id: 'odessa', alpha: 0, s: 0.5 },
      wait(0.6),
      say('oriel', 'sad', "My name is third from the top. Two winters of lamp oil. She never sent a bill."),
      ...choose('oriel', 'neutral', "If I raise it at council, half the village is shamed. If I don't, she sinks. Advise me, {player}.", ["Nobody pays in chimes up here. They pay in kind.", "Ask them. Quietly. One at a time."], [
        [say('oriel', 'happy', "In kind. Yes. Small favours are never paid back in chimes. The village pays later, unasked."), say('oriel', 'neutral', "Perhaps, for once, it could be asked. By someone who isn't me."), bond('oriel', 30)],
        [say('oriel', 'neutral', "Quietly. One at a time. Like a reeve should have done years ago."), bond('oriel', 30)],
      ]),
      ...close(),
    ],
  }),

  scene({
    id: 'village.story.ledger.rounds', talks: ['ilka', 'thessaly', 'berto'], kind: 'story', title: 'Paid in Kind (asking round)', serves: 'ledger_paid_in_kind: Ilka, Thessaly, Fen, Berto, Bram',
    when: { map: 'kettlewick', time: [h(10), h(17)], cond: all(quest('ledger_paid_in_kind'), near('notice_board', 9)) },
    steps: [
      ...open({
        cam: S('notice_board', 10, 14),
        actors: [
          cast('oriel', S('notice_board', 0, 14), 'up'), me(S('notice_board', 24, 26), 'up'),
          cast('thessaly', S('notice_board', -30, 34), 'up'), cast('berto', S('notice_board', -10, 40), 'up'), cast('ilka', S('notice_board', 40, 40), 'up'),
        ],
      }),
      pose('oriel', 'use', 1), sfx('item.place', S('notice_board'), 0.7),
      say('oriel', 'neutral', "There. Pinned. \"Paid in Kind. Bring what you can to the Pantry door, Sunday evening. No chimes accepted.\""),
      face('oriel', 'down'),
      say('thessaly', 'neutral', "No chimes? What's she going to do with no chimes?"),
      say('oriel', 'neutral', "Eat, Thessaly. Mend her roof. Have her bread carried. Be thanked."),
      say('thessaly', 'happy', "Hah! Then I'm down for the winter's fish. Every Friday. The good ones, not the liars."),
      say('berto', 'neutral', "And I shall cater! A feast in three acts! Act one: soup—"),
      say('thessaly', 'neutral', "Not the fish stew."),
      say('berto', 'sad', "...Act one: not the fish stew."),
      say('ilka', 'neutral', "Roof. Pantry's leaked over the flour since spring. Shingles, two days. Done."),
      card('Fen\'s cart, the Switchback', "Fen writes AT COST on a slate, then crosses out COST and writes FREE, then writes COST again. Butter eats the slate.", 4),
      card('High Pasture', "Bram, asked, says nothing for a long time, then: \"I— I'll sing. At the door. If nobody looks.\"", 4),
      ...choose('oriel', 'happy', "And you, {player}? Your own share?", ["Pickles. Three jars.", "Whatever she needs. I'll ask."], [
        [say('oriel', 'happy', "Pickles! The currency of kings. Odessa will pretend to be unmoved."), bond('odessa', 20)],
        [say('oriel', 'neutral', "She'll say she needs nothing. Bring pickles. She always needs pickles."), bond('odessa', 20)],
      ]),
      ...close(),
    ],
  }),

  scene({
    id: 'village.story.ledger.evening', kind: 'story', title: 'The Ledger Evening (pay-off; Odessa 10)', serves: 'after ledger_paid_in_kind (story.ledger.paid)',
    when: { map: 'kettlewick', time: [h(17), h(20, 30)], cond: all({ flag: 'story.ledger.paid' }, { dayOfWeek: DOW.sun }, near('pantry.door', 10)) },
    steps: [
      ...open({
        cam: S('pantry.door', 10, 20),
        look: 'dusk',
        music: null,
        actors: [
          cast('odessa', S('pantry.door', 0, 8), 'down'), me(S('pantry.door', 30, 30), 'left'),
          cast('maribel', S('pantry.awning.2', 20, 8), 'down'), cast('pim', S('pantry.door', -20, 18), 'down'),
          cast('ilka', S('pantry.door', -90, 50), 'right', { alpha: 0 }), cast('thessaly', S('pantry.door', 100, 60), 'left', { alpha: 0 }),
          cast('fen', S('pantry.door', 110, 30), 'left', { alpha: 0 }), prop('butter', 'wild.yak', S('pantry.door', 130, 36), { alpha: 0, anim: 'idle.left' }),
          cast('berto', S('pantry.door', -100, 30), 'right', { alpha: 0 }), cast('bram', S('pantry.door', 60, 90), 'up', { alpha: 0 }),
          cast('oriel', S('pantry.door', -60, 80), 'up', { alpha: 0 }), cast('nessa', S('pantry.door', 90, 80), 'up', { alpha: 0 }),
        ],
      }),
      light('lamp', S('pantry.door', 0, -10), 50, [1, 0.8, 0.5], { flicker: 0.1 }),
      say('odessa', 'neutral', "Right. It's Sunday. The sign says closed. Why is everyone in my family standing in the street?"),
      say('maribel', 'happy', "No reason, Mum. Fresh air. Very fresh."),
      { do: 'actor', id: 'ilka', alpha: 1, s: 0.4 }, walk('ilka', S('pantry.door', -30, 32), 'walk'), face('ilka', 'up'),
      say('ilka', 'neutral', "Roof's done. Did it Thursday while you were at the post counter. You'll have noticed the flour's dry."),
      sfx('build.hammer', S('pantry.door', 0, -30), 0.5),
      { do: 'actor', id: 'thessaly', alpha: 1, s: 0.4 }, walk('thessaly', S('pantry.door', 36, 34), 'walk'), face('thessaly', 'up'),
      say('thessaly', 'happy', "First crate of the winter. Ice on it. Every Friday till the thaw, Dessa. Don't argue, I've already argued with you in my head and won."),
      together({ do: 'actor', id: 'fen', alpha: 1, s: 0.4 }, { do: 'actor', id: 'butter', alpha: 1, s: 0.4 }),
      together(walk('fen', S('pantry.door', 60, 20), 'walk'), walk('butter', S('pantry.door', 82, 24), 40, { anim: 'walk.left', then: 'idle.left' })),
      say('fen', 'happy', "Rice, salt, lamp oil, two sacks of the good flour. At cost. Butter carried it. Butter's cost is a carrot."),
      { do: 'actor', id: 'berto', alpha: 1, s: 0.4 }, walk('berto', S('pantry.door', -56, 22), 'walk'),
      say('berto', 'happy', "Act one: soup! Not fish! I was very clear with myself!"),
      together({ do: 'actor', id: 'oriel', alpha: 1, s: 0.4 }, { do: 'actor', id: 'nessa', alpha: 1, s: 0.4 }),
      together(walk('oriel', S('pantry.door', -40, 50), 'walk'), walk('nessa', S('pantry.door', 56, 52), 'walk')),
      say('nessa', 'neutral', "Six months of post. Free. Don't tell the guild. There isn't a guild up here. That's the point."),
      say('oriel', 'neutral', "Two winters of lamp oil, Odessa. In kind. I've signed the village over to fix your step. Stellan is supervising. God help us all."),
      walk('me', S('pantry.door', 14, 22), 'slow'), face('me', 'up'),
      ...choose('odessa', 'surprised', "What— what is this. {player}. Is this you.", ["(Hand her the pickles.)", "It's everyone. I only knocked."], [
        [sfx('item.place', S('pantry.door', 6, 10), 0.8), say('odessa', 'neutral', "...Pickles. Three jars. Right.")],
        [say('odessa', 'neutral', "Knocked. You knocked on half the valley.")],
      ]),
      { do: 'actor', id: 'bram', alpha: 1, s: 0.6 }, walk('bram', S('pantry.door', 20, 60), 'slow'), face('bram', 'up'),
      emote('bram', 'music', 4, false), fx('notes', S('pantry.door', 20, 30), { count: 5 }), music('heart', 2),
      { do: 'say', npc: 'bram', emotion: 'happy', voice: 'voice.warm', text: "(sings, eyes shut) Keys on a ring and a pencil in grey, / she counted our bread so we'd last out the day— / now count us, Odessa, we're here at your door, / and the ledger's a book, and it's nothing much more." },
      wait(1.2),
      sfx('chest.close', S('pantry.door'), 0.6),
      say('odessa', 'sad', "Right.", "...Right."),
      walk('odessa', S('pantry.door', 0, 18), 'slow'), pose('odessa', 'sit'),
      say('odessa', 'happy', "I've closed it. The ledger. I'm not opening it again today. Policy."),
      say('pim', 'happy', "Mum's crying! Mum NEVER cries!"),
      say('maribel', 'happy', "Shh, Pim. Let her."),
      pose('pim', 'cheer', 1.2), sfx('festival.clap', undefined, 0.7), wait(0.4), sfx('festival.cheer', undefined, 0.5),
      bond('odessa', 80), bond('maribel', 30),
      ...close(2),
    ],
  }),
];
