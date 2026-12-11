/**
 * Odessa Quince — friendship scenes at 3, 6, 9 bonds (arc premises 4 "Stocktake", 6 "The Lamp Under the Door",
 * 8 "Tam's Letter"; her 10, "Paid in Kind", is the Ledger storyline's pay-off in story-ledger.ts).
 * Voice: brisk lists, counts aloud, "Right.", kindness disguised as policy.
 */
import {
  DOW, all, bond, cast, choose, close, emote, face, fx, h, hearts, light, look, me, open, pose, S, say, scene, sfx, T,
  together, wait, walk,
} from './_kit';

const LAMP: [number, number, number] = [1, 0.8, 0.5];

export default [
  scene({
    id: 'village.odessa.h3', kind: 'bond', npc: 'odessa', bonds: 3, title: 'Stocktake (On Account)',
    when: { map: 'int.pantry', time: [h(15, 30), h(18)], cond: all(hearts('odessa', 3), { dayOfWeek: DOW.sun }) },
    steps: [
      ...open({ cam: T(15, 7), actors: [cast('odessa', S('storeroom', 0, 10), 'up'), me(S('entry'), 'up')] }),
      say('odessa', 'neutral', "Right. You're here, you've got hands. Stocktake. Sunday's the only day the shelves hold still."),
      walk('me', S('storeroom', -20, 14), 'walk'), face('me', 'up'),
      say('odessa', 'neutral', "Rice, nine sacks. Salt, four crocks. Lamp oil, eleven— twelve— who put a jar behind a jar?"),
      pose('odessa', 'use', 0.8), sfx('ui.page', S('storeroom'), 0.5), pose('me', 'use', 0.8), sfx('item.place', S('storeroom', -20), 0.5),
      say('odessa', 'neutral', "Call them out. I write. Policy is the one with the pencil doesn't lift."),
      ...choose('odessa', 'neutral', "Next shelf. What's on it?", ["Six jars of plum preserve.", "A ledger. Labelled ON ACCOUNT."], [
        [say('odessa', 'neutral', "Six. Good. Down from seven. Pim. I know it was Pim."), emote('me', 'idea', 1), say('odessa', 'neutral', "...And yes. That one too. The ledger.")],
        [emote('odessa', 'exclaim', 0.8)],
      ]),
      say('odessa', 'neutral', "On account. Half the village. Bread, oil, nails, the odd birthday cake.", "Immaculate, that ledger. Every grain. It's very red."),
      face('odessa', 'right'),
      say('odessa', 'neutral', "People pay when they can. Or they don't. Either way they eat.", "That's not policy. Don't tell anyone it isn't policy."),
      ...choose('odessa', 'neutral', "Right. Back to the salt.", ["Your secret's safe.", "Is my name in it?"], [
        [say('odessa', 'happy', "I haven't got secrets. I've got stock."), bond('odessa', 40)],
        [say('odessa', 'happy', "You? You've never once asked for credit. Everyone else has.", "{e:neutral}Suspicious, frankly. Count the salt."), bond('odessa', 40)],
      ]),
      sfx('item.place', S('storeroom', -20), 0.5),
      ...close(),
    ],
  }),

  scene({
    id: 'village.odessa.h6', kind: 'bond', npc: 'odessa', bonds: 6, title: 'The Lamp Under the Door',
    when: { map: 'int.quince_house', time: [h(22, 45), h(26)], cond: hearts('odessa', 6) },
    steps: [
      ...open({
        cam: T(11, 8),
        look: 'night',
        actors: [cast('odessa', S('ledger.desk', 0, 12), 'up', { anim: 'sit' }), me(S('entry'), 'up'), cast('pim', S('pim.bed'), 'down', { anim: 'sleep' })],
      }),
      light('lamp', S('ledger.desk', 6, -4), 44, LAMP, { flicker: 0.08 }),
      fx('zzz', S('ledger.desk', 0, -10), { count: 2 }),
      wait(1.2),
      walk('me', S('ledger.desk', 14, 18), 'slow'), face('me', 'left'),
      emote('me', 'question', 1),
      wait(0.6),
      emote('odessa', 'exclaim', 0.8),
      say('odessa', 'surprised', "Wh— the door. I left the lamp under the— right. Right."),
      face('odessa', 'right'),
      say('odessa', 'neutral', "Fell asleep on the red column. Again. It's soft, the red column. All those sums nobody's paying."),
      wait(1.2),
      say('odessa', 'sad', "{player}.", "I'm so tired."),
      ...choose('odessa', 'sad', "Don't— don't say anything clever. I couldn't stand clever.", ["Go to bed. I'll put the lamp out.", "(Sit with her a while.)"], [
        [say('odessa', 'neutral', "...Policy is the last one up puts out the lamp.", "{e:happy}Thank you. Policy is also you say nothing to Maribel."), bond('odessa', 60)],
        [walk('me', S('ledger.desk', 16, 4), 'slow'), pose('me', 'sit'), wait(2), say('odessa', 'sad', "...Thirty years I've counted other people's bread. Nobody counts mine."), say('odessa', 'happy', "That's enough feelings. Tea. Then bed. Both of us."), bond('odessa', 60)],
      ]),
      say('odessa', 'neutral', "Pim's snoring. Like his father. Twenty years of that through a wall, and I miss it every barge season."),
      wait(1),
      { do: 'light', id: 'lamp', intensity: 0.15, s: 1.4 },
      ...close(1.2),
    ],
  }),

  scene({
    id: 'village.odessa.h9', kind: 'bond', npc: 'odessa', bonds: 9, title: "Tam's Letter",
    when: { map: 'int.pantry', time: [h(14), h(16)], cond: all(hearts('odessa', 9), { not: { dayOfWeek: DOW.sun } }) },
    steps: [
      ...open({
        cam: T(13, 9),
        actors: [cast('odessa', S('post.counter', 0, -8), 'down'), cast('nessa', S('mail.bag'), 'up'), me(S('entry'), 'up')],
      }),
      say('nessa', 'happy', "Post! Barge mail. Smells of river. Not my business. It's from Tam, though. Very much Tam's handwriting. Gotta go."),
      walk('nessa', S('entry', 0, 10), 'brisk', { wait: false }), wait(0.8), { do: 'actor', id: 'nessa', alpha: 0, s: 0.6 },
      walk('me', S('post.counter', 0, 18), 'walk'), face('me', 'up'),
      sfx('mail.open', S('post.counter')), wait(1),
      say('odessa', 'neutral', "Right. Tam. He writes like he rows. In a hurry and slightly to the left."),
      say('odessa', 'neutral', "\"Dessa. The barge is sold. The company's done. I'm forty-nine and I know rivers and nothing else.\""),
      say('odessa', 'neutral', "\"If there's work up there — any work — I'd come home. For good. Not just the Long Night. Tell me if there's work.\""),
      wait(1.4),
      emote('odessa', 'happy', 1.2),
      say('odessa', 'happy', "Ha!", "Ha. Ha ha. For good. He'd come home for good."),
      walk('odessa', S('post.counter', -8, -18), 'slow'), pose('odessa', 'sit'), fx('dust', S('post.counter', -8, -16), { count: 4 }),
      sfx('build.stone', S('post.counter'), 0.4),
      wait(1.4),
      say('odessa', 'sad', "I'm sitting on the floor. Behind the post counter. Don't look.", "Twenty years of 'every Long Night'. Twenty years of checking the board for a late barge."),
      ...choose('odessa', 'neutral', "Is there work? On this mountain? For a bargeman?", ["Kesh's ferry will need hands.", "We'll find him something. All of us."], [
        [say('odessa', 'surprised', "The ferry. The ferry! Rivers, lakes, it's all wet.", "{e:happy}Right. Right. I'm writing back. Tonight. In a hurry. Slightly to the left."), bond('odessa', 60)],
        [say('odessa', 'happy', "All of us. Policy.", "That's a real policy. I've just made it. It's the first one I've meant."), bond('odessa', 60)],
      ]),
      ...close(1.4),
    ],
  }),
];
