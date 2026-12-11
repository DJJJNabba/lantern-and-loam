/**
 * Bram Calloway — friendship scenes at 3, 6, 9 bonds (arc premises 4 "Who's Singing", 6 "Song for the Village",
 * 8 "Practice"). Voice: short, warm, plain; one gentle hesitation per box at most; songs never trip.
 */
import {
  DRY, WET, all, bond, by, cast, choose, close, emote, face, fx, h, hearts, leave, light, look, me, near, open, pan, pose,
  prop, S, say, scene, sfx, T, together, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.bram.h3', kind: 'bond', npc: 'bram', bonds: 3, title: "Who's Singing",
    when: { map: 'high_pasture', time: [h(19, 45), h(21, 30)], cond: all(hearts('bram', 3), DRY, near('pasture_hut.porch', 9)) },
    steps: [
      ...open({
        cam: S('pasture_hut.porch', 0, 10),
        look: 'dusk',
        actors: [
          cast('bram', S('pasture_hut.porch'), 'down', { anim: 'sit' }), me(S('pasture_hut.porch', -10, 70), 'up'),
          prop('g1', 'animal.goat', S('pasture_hut.porch', 40, 30), { anim: 'idle.left' }), prop('g2', 'animal.goat.v2', S('pasture_hut.porch', -40, 34), { anim: 'sleep' }),
        ],
      }),
      emote('bram', 'music', 2.4, false), fx('notes', S('pasture_hut.porch', 0, -26), { count: 3 }),
      { do: 'say', npc: 'bram', emotion: 'happy', voice: 'voice.warm', text: ["(sings) Down the long green, the evening comes slow, / forty bells answer the forty below—"] },
      walk('me', S('pasture_hut.porch', -6, 34), 'slow'), sfx('step.grass', by('me'), 0.6),
      emote('bram', 'exclaim', 0.8),
      say('bram', 'blush', "Oh. I— hello. You heard. That. Hm."),
      say('bram', 'neutral', "It's for the goats. They— they don't sleep without it. Marigold mostly."),
      ...choose('bram', 'blush', "You can— go. If you like.", ["Please go on.", "Can I sit? I'll be very quiet."], [
        [bond('bram', 40)],
        [walk('me', S('pasture_hut.porch', -26, 18), 'slow'), pose('me', 'sit'), bond('bram', 50)],
      ]),
      wait(0.8),
      pose('bram', 'idle'), face('bram', 'up'), wait(1),
      emote('bram', 'music', 3, false), fx('notes', S('pasture_hut.porch', 0, -26), { count: 4 }),
      { do: 'say', npc: 'bram', emotion: 'happy', voice: 'voice.warm', text: ["(sings, to the wall) ...and the lamps come up, one, two, three, nine, / and the mountain hums, and the goats are fine."] },
      sfx('animal.goat', S('pasture_hut.porch', 40, 30), 0.6),
      wait(1.4),
      say('bram', 'neutral', "...That's all of it. The goats like the end. It's about them."),
      say('bram', 'neutral', "Marigold's asleep. See? Ears down. She— she won't go down till the last line. She's very strict."),
      ...choose('bram', 'blush', "Was it— was it all right?", ["It was beautiful.", "The goats think so."], [
        [say('bram', 'blush', "...Oh. Thank you. Nobody— nobody's said. Except Nessa. She says 'not bad' and runs off."), bond('bram', 20)],
        [say('bram', 'happy', "They do. They're— they're my best crowd. Forty. All listening. None of them looking."), bond('bram', 20)],
      ], 0, 'again'),
      ...close(1.2),
    ],
  }),

  scene({
    id: 'village.bram.h6', kind: 'bond', npc: 'bram', bonds: 6, title: 'Song for the Village (the book)',
    when: { map: 'int.pasture_hut', time: [h(17, 45), h(20)], cond: all(hearts('bram', 6), WET) },
    steps: [
      ...open({ cam: T(9, 7), actors: [cast('bram', S('hearth', -14, 8), 'right', { anim: 'sit' }), me(S('entry'), 'up')] }),
      light('hearth', S('hearth', 0, -6), 56, [1, 0.6, 0.3], { flicker: 0.25 }),
      say('bram', 'neutral', "Wet. Come in. The— the kettle's on."),
      walk('me', S('hearth', -34, 14), 'walk'), face('me', 'right'), pose('me', 'sit'),
      wait(0.8), sfx('ui.page', S('hearth'), 0.5),
      say('bram', 'neutral', "This is— a book. Songs. One for each. Each person. In the village."),
      say('bram', 'neutral', "Odessa's is about keys. Stellan's is about a wall that won't fall down. Garrick's is long. Very long."),
      ...choose('bram', 'blush', "There's— there's one for you. Do you want—", ["Sing me mine.", "Sing me Posy's."], [
        [say('bram', 'blush', "I— can't. Not to you. To the goats, I can."), emote('me', 'sad', 1), bond('bram', 50)],
        [say('bram', 'happy', "Hers is short. She'd want it short."), { do: 'say', npc: 'bram', emotion: 'happy', voice: 'voice.warm', text: "(sings) Two cups on the table, one hat on the hook, / she'll tell you you're slouching without a look." }, bond('bram', 50)],
      ]),
      say('bram', 'sad', "I can't sing them. To them. Just— to the goats. And the cliff."),
      say('bram', 'neutral', "People look. All at once. My mouth— shuts. Like a gate."),
      wait(1),
      say('bram', 'happy', "But you're here. And I said all that. Without stopping. Much."),
      say('bram', 'neutral', "Maybe— maybe one day. One song. To one person. Outside. In the daylight."),
      ...close(1.2),
    ],
  }),

  scene({
    id: 'village.bram.h9', kind: 'bond', npc: 'bram', bonds: 9, title: 'Practice (eyes open)',
    when: { map: 'high_pasture', time: [h(15), h(16, 45)], cond: all(hearts('bram', 9), DRY, near('singing.rock', 9)) },
    steps: [
      ...open({
        cam: S('singing.rock', 56, 12),
        actors: [
          cast('bram', S('singing.rock'), 'right'), me(S('singing.rock', 64, 40), 'left'),
          cast('nessa', S('singing.rock', 46, 28), 'left'), cast('pim', S('singing.rock', 84, 30), 'left', { anim: 'sit' }), cast('juno', S('singing.rock', 100, 40), 'left', { anim: 'sit' }),
          prop('g1', 'animal.goat', S('singing.rock', 110, 6), { anim: 'eat' }),
        ],
      }),
      say('nessa', 'neutral', "Three thousand eight hundred steps up for this. You'd better be good, big man."),
      say('pim', 'happy', "He's GOOD. I've heard him. Through a wall."),
      say('bram', 'neutral', "I— you're all looking."),
      wait(1),
      ...choose('bram', 'sad', "All of you. At once.", ["Look at me, Bram. Just me.", "We'll turn around if you want."], [
        [face('bram', 'right'), wait(0.8)],
        [say('juno', 'neutral', "Turning around is not scientifically necessary."), wait(0.6)],
      ]),
      wait(0.8),
      emote('bram', 'music', 4, false), fx('notes', S('singing.rock', 0, -30), { count: 5 }), sfx('chime.gust', S('singing.rock'), 0.3),
      { do: 'say', npc: 'bram', emotion: 'happy', voice: 'voice.warm', text: ["(sings) The courier counts every step to the door, / and the boy with the frog wants a frog, and one more,", "and the girl with the lens finds a world in a leaf, / and the farmer came up, and that ended our grief."] },
      wait(0.8),
      say('pim', 'surprised', "...That was ME. The frog was ME."),
      say('juno', 'happy', "His eyes were open the whole time. I counted."),
      say('nessa', 'happy', "Right. That's going on my route. Every Friday. Don't argue."),
      say('bram', 'happy', "Thank you. That was— that was all of you. You were the song."),
      emote('bram', 'love', 1.6),
      bond('bram', 80),
      ...close(1.4),
    ],
  }),
];
