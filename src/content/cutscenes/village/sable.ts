/**
 * Sable — five friendship scenes, all in mist, in the Mist Sister storyline's order of revelation:
 *  2 the reading (a hint of Ottilie) · 4 bread for the fox · 6 the bridge ("always has") · 8 the letter read aloud
 *  (sets `story.corra.letter`) · 10 the unmasking before Lune in the Spirit Glade (sets `story.corra.unmasked`; this
 *  is also the storyline's pay-off). Voice: never "I" — "this one" — until the very last line of the last scene.
 */
import {
  MIST, all, anyOf, appear, bond, by, cast, choose, close, emote, face, flag, fx, h, hearts, leave, light, look, me, music,
  near, open, pan, pose, prop, quest, S, say, scene, sfx, stroll, together, wait, walk,
} from './_kit';

const GLOW: [number, number, number] = [0.55, 0.85, 1];
const LETTER_DELIVERED = { not: { hasItem: { id: 'corra_letter' } } };

export default [
  scene({
    id: 'village.sable.h2', kind: 'bond', npc: 'sable', bonds: 2, title: 'The Reading',
    when: { map: 'terrace_road', time: [h(11, 30), h(14)], cond: all(hearts('sable', 2), MIST, near('shrine.roadside.2', 7)) },
    steps: [
      ...open({
        cam: S('shrine.roadside.2', 16, 6),
        look: 'hush',
        actors: [cast('sable', S('shrine.roadside.2'), 'right', { anim: 'sit' }), me(S('shrine.roadside.2', 40, 20), 'left')],
      }),
      light('eyes', by('sable', 0, -26), 14, GLOW, { intensity: 0.5 }),
      fx('mist_puff', S('shrine.roadside.2', 20, 10), { repeat: 2, every: 0.7 }),
      sfx('spirit.mote', S('shrine.roadside.2'), 0.7, 0.6),
      say('sable', 'neutral', "One note. Listen to how far it goes before the mist eats it."),
      wait(1.6),
      say('sable', 'neutral', "The breath goes down. Thick on the low steps, thin above the fourth.", "Tomorrow the Ninth Step wakes in fog and clears by the second bell. Plant what is tender before noon."),
      ...choose('sable', 'neutral', "A reading is not sold. Pay in tea, a meal, or a true answer.", ["(Pour her tea from your flask.)", "A true answer, then. Ask."], [
        [
          walk('me', S('shrine.roadside.2', 18, 8), 'slow'), face('me', 'left'), sfx('tea.pour', S('shrine.roadside.2', 10)), wait(1.2),
          emote('sable', 'exclaim', 1.2),
          say('sable', 'surprised', "...Left hand on the lid. Steadying.", "{e:neutral}Your grandmother poured water the same way. Exactly so. This one had forgotten."),
          bond('sable', 50),
        ],
        [
          say('sable', 'neutral', "Do you sleep with the window open on the Ninth Step?"),
          ...choose('sable', 'neutral', "Answer without thinking. Thinking spoils it.", ["Yes.", "No."], [
            [say('sable', 'happy', "Good. The old keepers did. The mist likes to know who is home.")],
            [say('sable', 'neutral', "Open it. A crack. Brumble is a light sleeper and an old friend of that house.")],
          ], 0, 'win'),
          bond('sable', 40),
        ],
      ]),
      wait(0.8),
      say('sable', 'neutral', "One more thing is read, unasked. On the top step of the Ninth, an old bush. It turns its leaves to the mist. It is waiting to be picked by someone patient."),
      say('sable', 'neutral', "Go. The fog lifts at the second bell. This one will be gone by then."),
      fx('mist_puff', S('shrine.roadside.2', 0, 4), { repeat: 3, every: 0.4 }), leave('sable', 1.4),
      ...close(),
    ],
  }),

  scene({
    id: 'village.sable.h4', kind: 'bond', npc: 'sable', bonds: 4, title: 'Bread',
    when: { map: 'cedarhush', time: [h(7), h(9, 30)], cond: all(hearts('sable', 4), MIST, near('spirit_path.end', 8)) },
    steps: [
      ...open({
        cam: S('spirit_path.end', 0, -8),
        look: 'hush',
        actors: [
          cast('sable', S('spirit_path.end', 22, -10), 'left'), me(S('spirit_path.end', -30, 26), 'up'),
          prop('bread', 'item.kettle_buns', S('spirit_path.end', 0, 0)),
          prop('fox', 'wild.fox', S('spirit_path.end', -60, -40), { alpha: 0, anim: 'trot' }),
        ],
      }),
      light('eyes', by('sable', 0, -26), 14, GLOW, { intensity: 0.5 }),
      walk('me', S('spirit_path.end', -14, 14), 'slow'), face('me', 'up'),
      say('sable', 'neutral', "The ranger's bread. Hollis Marrow leaves it here every mist. Very dry bread."),
      emote('me', 'question', 1.2),
      say('sable', 'neutral', "This one does not eat it first. Wait. Be still."),
      wait(1),
      { do: 'actor', id: 'fox', alpha: 0.7, s: 1.2 },
      fx('spirit', S('spirit_path.end', -50, -36), { count: 4 }),
      walk('fox', S('spirit_path.end', -4, -2), 'slow', { anim: 'walk' }),
      pose('fox', 'eat', 1.6), sfx('rite.fox', S('spirit_path.end'), 0.35),
      wait(0.6),
      walk('fox', S('spirit_path.end', 40, -60), 'brisk', { anim: 'trot', wait: false }), leave('fox', 1.4),
      wait(1.2),
      say('sable', 'neutral', "Russet eats first. This one eats after.", "Order matters, in a bargain. The mountain has been bargaining for nine hundred years. It remembers who went first."),
      walk('sable', S('spirit_path.end', 6, -4), 'slow'), pose('sable', 'use', 0.8), leave('bread', 0.6),
      say('sable', 'happy', "...Dry. The ranger is a kind woman and a terrible baker. Do not tell her. She will bake more."),
      ...choose('sable', 'neutral', "You saw the fox. Most see a fox.", ["It wasn't a fox.", "I saw a fox."], [
        [say('sable', 'neutral', "No. And you said so out loud. Careful. The forest is listening for exactly that."), bond('sable', 50)],
        [say('sable', 'happy', "Good. Keep seeing a fox a while longer. It is easier on the knees."), bond('sable', 40)],
      ]),
      fx('mist_puff', S('spirit_path.end', 6, -6), { repeat: 3, every: 0.4 }), leave('sable', 1.4),
      ...close(),
    ],
  }),

  scene({
    id: 'village.sable.h6', kind: 'bond', npc: 'sable', bonds: 6, title: 'The Bridge ("always has")',
    when: { map: 'kettlewick', time: [h(18), h(19, 45)], cond: all(hearts('sable', 6), MIST, near('bridge.upper.end', 8)) },
    steps: [
      ...open({
        cam: S('bridge.upper', 0, 0),
        look: 'dusk',
        actors: [
          cast('sable', S('bridge.upper.end'), 'left'), me(S('bridge.upper.end', 6, 22), 'left'),
          cast('lune', S('lantern.post.2', -30, 10), 'right'),
        ],
      }),
      light('eyes', by('sable', 0, -26), 14, GLOW, { intensity: 0.6 }),
      fx('mist_puff', S('bridge.upper', 0, 10), { repeat: 2, every: 0.8 }),
      say('sable', 'neutral', "Stand here. Not closer. She looks this way on the third post."),
      walk('me', S('bridge.upper.end', -4, 14), 'slow'), face('me', 'left'),
      wait(1),
      say('sable', 'neutral', "Every mist evening, this one stands here. Six posts. She lights six. Then the mist takes the far end of the bridge, and this one goes."),
      walk('lune', S('lantern.post.2', 0, 12), 'walk'), face('lune', 'up'),
      pose('lune', 'use', 0.9), sfx('lantern.ignite', S('lantern.post.2')), light('post', S('lantern.post.2', 0, -20), 50, [1, 0.75, 0.45], { flicker: 0.1 }),
      wait(1),
      walk('lune', S('lantern.post.2', 24, 12), 'walk'), pose('lune', 'use', 0.8), sfx('lantern.ignite', S('lantern.post.2', 24)),
      wait(0.8),
      say('sable', 'neutral', "The lamplighter cuts her wicks too short on this post. They gutter by midnight."),
      sfx('ui.voice', S('lantern.post.2'), 0.4), emote('lune', 'music', 2, false),
      wait(1.6),
      say('sable', 'happy', "There. She hums when she lights the third one.", "{e:neutral}Always has."),
      fx('mist_puff', S('bridge.upper', 20, 10), { repeat: 2, every: 0.8 }), wait(1.4),
      wait(1.2),
      ...choose('sable', 'neutral', "...", ["Always?", "(Say nothing.)"], [
        [
          emote('sable', 'exclaim', 0.8),
          fx('mist_puff', S('bridge.upper.end', 0, 0), { repeat: 3, every: 0.3 }),
          walk('sable', S('bridge.upper.end', 60, 10), 'brisk', { wait: false }), leave('sable', 1),
          wait(1.2),
          face('lune', 'right'), emote('lune', 'question', 1.2),
          say('lune', 'neutral', "{player}? Who were you talking to? ...There's nobody there. Must be the mist."),
          bond('sable', 50),
        ],
        [
          wait(1.6),
          say('sable', 'neutral', "Thank you for not asking. That is the kindest question there is."),
          fx('mist_puff', S('bridge.upper.end', 0, 0), { repeat: 3, every: 0.3 }), leave('sable', 1.4),
          bond('sable', 60),
        ],
      ]),
      ...close(),
    ],
  }),

  scene({
    id: 'village.sable.h8', talks: ['yew'], kind: 'bond', npc: 'sable', bonds: 8, title: 'The Letter (read aloud; signed Corra)',
    serves: 'undelivered_letter_read: after the letter is given to Sable (sets story.corra.letter)',
    when: { map: 'shrine_ruins', time: [h(8), h(12)], cond: all(MIST, quest('undelivered_letter_read'), LETTER_DELIVERED, near('shrine.steps.2', 10)) },
    steps: [
      ...open({
        cam: S('shrine.steps.2', 0, -8),
        look: 'hush',
        actors: [
          cast('sable', S('shrine.steps.2'), 'down', { anim: 'sit' }), cast('yew', S('shrine.steps'), 'down', { anim: 'sit' }),
          me(S('shrine.steps.2', 10, 30), 'up'),
        ],
        music: 'letter',
      }),
      light('eyes', by('sable', 0, -26), 16, GLOW, { intensity: 0.7 }),
      say('sable', 'neutral', "This one cannot open it. The hands will not.", "Read it. Aloud. The sister may hear. She has heard worse from this step."),
      sfx('letter.unfold'), wait(1),
      say('sable', 'neutral', "\"Mistress Lark. I am the girl who ran from the Pass. I was frightened of the dark, and the cold, and most of all of being the one who failed.\""),
      say('sable', 'neutral', "\"So I failed by leaving, which is worse. I have been back since the winter Hollis carried you down. I keep watch on the last switchback. I never came to your door.\""),
      say('sable', 'neutral', "\"If you climb again, there will be a lamp on the switchback. I am sorry. — Corra.\""),
      { do: 'light', id: 'eyes', intensity: 0.15, s: 2.4 },
      wait(2),
      say('yew', 'neutral', "..."),
      wait(1.2),
      say('sable', 'sad', "She climbed no more. The lamp stayed lit anyway. Four winters.", "The letter came to an empty house. That is the right place for it."),
      ...choose('sable', 'sad', "There. Now it has been delivered. Twice.", ["She would have forgiven you.", "(Fold the letter and give it back.)"], [
        [say('sable', 'sad', "Perhaps. The dead are generous with what we put in their mouths.", "{e:neutral}...Thank you, all the same."), bond('sable', 60)],
        [walk('me', S('shrine.steps.2', 10, 12), 'slow'), pose('me', 'use', 0.6), sfx('ui.page'), say('sable', 'neutral', "Kept. Thank you. Not every letter needs answering. Some need keeping."), bond('sable', 60)],
      ]),
      say('yew', 'neutral', "We'll have tea, the three of us. Nobody needs to say any names."),
      flag('story.corra.letter'),
      ...close(1.6),
    ],
  }),

  scene({
    id: 'village.sable.h10', talks: ['lune', 'sable'], kind: 'bond', npc: 'sable', bonds: 10, title: 'Unmasked (Mist Sister pay-off)',
    serves: 'the_glade_lantern: "Stay while the mask comes off" (sets story.corra.unmasked)',
    when: {
      map: 'spirit_glade', time: [h(20, 30), h(26)],
      // shared with romance.lune.h10 (cast.md): whichever plays first unmasks; the other never fires
      cond: all(MIST, { flag: ['rite.grove', 'story.corra.letter'] }, { notFlag: 'story.corra.unmasked' }, anyOf(quest('the_glade_lantern'), all(hearts('sable', 10), hearts('lune', 8)))),
    },
    steps: [
      ...open({
        cam: S('meeting_stones', 6, 0),
        look: 'hush',
        music: null,
        actors: [
          cast('sable', S('meeting_stones', 44, -6), 'left', { anim: 'sit' }),
          cast('lune', S('meeting_stones', -40, 50), 'up'), me(S('meeting_stones', -20, 56), 'up'),
          prop('mask', 'item.reader_mask', S('meeting_stones', 30, 12), { alpha: 0 }),
        ],
      }),
      light('eyes', by('sable', 0, -26), 16, GLOW, { intensity: 0.8 }),
      light('lamp', by('lune', 6, -14), 46, [1, 0.75, 0.45], { flicker: 0.1 }),
      fx('glow_motes', S('glade_pool', 0, 0), { count: 6 }), fx('spirit', S('meeting_stones', 30, -16), { repeat: 3, every: 0.7 }),
      together(walk('lune', S('meeting_stones', -14, 4), 'slow'), [wait(0.4), walk('me', S('meeting_stones', -18, 24), 'slow')]),
      light('lamp', by('lune', 6, -14), 46, [1, 0.75, 0.45], { flicker: 0.1, s: 0.3 }),
      face('lune', 'right'), face('me', 'right'),
      say('lune', 'neutral', "I've seen you on the bridge. Every mist. At the far end, by the post I can never get to stay lit."),
      say('lune', 'neutral', "You know when I hum. You know my wicks are too short.", "{e:sad}Nobody knows that. One person knew that."),
      wait(1.6),
      say('sable', 'neutral', "The mist holds this one together. Masked. That is what the old reader taught. Unmasked, in mist, one comes apart."),
      ...choose('lune', 'sad', "Is that true?", ["(Look at Sable.)", "There's only one way to find out."], [
        [face('me', 'right'), wait(1.2)],
        [say('lune', 'neutral', "...Yes. That's the only way anyone ever finds out anything.")],
      ]),
      wait(0.8),
      pose('sable', 'idle'), walk('sable', S('meeting_stones', 22, 4), 'slow'), face('sable', 'left'),
      wait(1.4),
      pose('sable', 'use', 1.4),
      together({ do: 'fade', to: 'white', s: 0.5 }, sfx('mist.part', S('meeting_stones'), 0.9)),
      { do: 'light', id: 'eyes', intensity: 0, s: 1 }, appear('mask', 0.8), { do: 'actor', id: 'sable', sheet: 'char.sable.unmasked' },
      fx('mist_puff', S('meeting_stones', 22, 0), { repeat: 3, every: 0.4 }),
      wait(2.2),
      music('heart', 3),
      say('lune', 'sad', "..."),
      wait(1),
      say('lune', 'happy', "You're late.", "{e:sad}I kept the lantern lit. Every night. On the bridge. In case."),
      { do: 'say', speaker: 'Corra', portrait: 'portrait.sable.unmasked', voice: 'voice.soft', emotion: 'sad', text: ["...I know.", "I watched."] },
      wait(1.4),
      { do: 'say', speaker: 'Corra', portrait: 'portrait.sable.unmasked', voice: 'voice.soft', emotion: 'happy', text: "I. ...I. Nine years without that word. It sounds like a stone dropped in a well." },
      { do: 'say', speaker: 'Corra', portrait: 'portrait.sable.unmasked', voice: 'voice.soft', emotion: 'happy', text: "Nothing broke. The mist is only mist. I'm still here, Lune. I'm still me." },
      walk('lune', S('meeting_stones', 8, 4), 'brisk'), emote('lune', 'love', 2),
      fx('hearts', S('meeting_stones', 14, -20), { count: 4 }),
      wait(1.4),
      face('lune', 'down'),
      say('lune', 'happy', "{player}. Thank you for bringing me up the path. I'd have turned back at the third stone.", "Come home with us. Corra's cooking. Corra cannot cook."),
      { do: 'say', speaker: 'Corra', portrait: 'portrait.sable.unmasked', voice: 'voice.soft', emotion: 'happy', text: "Corra can boil rice. Corra has been living on very dry bread." },
      flag('story.corra.unmasked'), flag('romance.lune.h10'), bond('sable', 100), bond('lune', 80),
      ...close(2),
    ],
  }),
];
