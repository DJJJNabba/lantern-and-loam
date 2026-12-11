/**
 * Sister Yew — five friendship scenes (2, 4, 6, 8, 10 bonds). Keeper of the Lantern Shrine: the morning sky read
 * wrong by both of you, reckless chess, twenty years of silence, the charcoal and the cracked bell with Hale, and the
 * first whisper. Voice: calm, slow, gentle questions, then sudden bluntness; chess metaphors, all wrong. No angry face.
 */
import {
  DOW, all, anyOf, bond, cast, choose, leave, close, emote, face, fx, h, hearts, light, look, me, music, near, open, pan, pose,
  prop, S, say, scene, sfx, T, together, wait, walk, whisper,
} from './_kit';

const CANDLE: [number, number, number] = [1, 0.72, 0.4];

export default [
  scene({
    id: 'village.yew.h2', kind: 'bond', npc: 'yew', bonds: 2, title: 'The Reading',
    when: { map: 'kettlewick', time: [h(6, 40), h(8)], cond: all(hearts('yew', 2), near('square.crane', 7)) },
    steps: [
      ...open({ cam: S('square.crane', 0, -10), look: 'dawn', actors: [cast('yew', S('square.crane', -14, 6), 'up'), me(S('square.crane', 20, 10), 'up')] }),
      say('yew', 'neutral', "Good morning. You're up with the crane. Stand here. Look where it points."),
      walk('me', S('square.crane', 6, 8), 'slow'), face('me', 'up'),
      pan(S('square.crane', 0, -60), 2),
      say('yew', 'neutral', "The beak says east. The clouds are combed thin, like a horse's tail.", "Now you. What will the sky do today?"),
      ...choose('yew', 'neutral', "Say it plainly. The sky prefers that.", ["Rain by evening.", "Fine all day.", "Mist tomorrow."], [
        [say('yew', 'happy', "Rain. A bold reading. I said fine.")],
        [say('yew', 'happy', "Fine. Hm. I said rain.")],
        [say('yew', 'happy', "Tomorrow! You are reading further than I dare. I only said rain.")],
      ]),
      pan(S('square.crane', 0, -10), 1.4),
      say('yew', 'neutral', "One of us is wrong. Possibly both. I'll write mine on the board and we will see."),
      sfx('bird.song', S('square.crane', 40, -40), 0.6), wait(0.8),
      say('yew', 'happy', "Twenty years I've read this sky. Do you know how often I'm right?", "About as often as the crane. And the crane is a weather-cock."),
      emote('me', 'happy', 1), emote('yew', 'happy', 1),
      say('yew', 'happy', "Come back tomorrow and tell me how wrong I was. It's the best part of the job."),
      bond('yew', 40),
      ...close(),
    ],
  }),

  scene({
    id: 'village.yew.h4', kind: 'bond', npc: 'yew', bonds: 4, title: 'Reckless',
    when: { map: 'shrine_ruins', time: [h(13), h(16, 30)], cond: all(hearts('yew', 4), { dayOfWeek: DOW.fri }, near('stone_table', 8)) },
    steps: [
      ...open({
        cam: S('stone_table', 24, -4),
        actors: [cast('yew', S('stone_table'), 'right', { anim: 'sit' }), me(S('stone_table.2', 16, 10), 'left'), cast('tobin', S('stone_table', 30, -30), 'down')],
      }),
      say('tobin', 'happy', "Oh, good, you're here! She's beaten me nine times running. I'm going to go and cry in the forge. Take my seat!"),
      walk('tobin', S('courtyard.gate', 0, 0), 'brisk', { wait: false }),
      walk('me', S('stone_table.2'), 'walk'), face('me', 'left'), pose('me', 'sit'),
      leave('tobin', 1),
      say('yew', 'happy', "He lies. He beat me. Sit. White or black? Never mind, I've already moved."),
      sfx('item.place', S('stone_table', 14), 0.5), wait(0.6), sfx('item.place', S('stone_table', 14), 0.5),
      say('yew', 'neutral', "My queen goes to the middle of the board on move three. It's a sacrifice.", "Everyone tells me so. As if I hadn't noticed."),
      wait(0.8), sfx('item.place', S('stone_table', 14), 0.5), wait(0.4), sfx('item.place', S('stone_table', 14), 0.5),
      say('yew', 'neutral', "There goes the bishop. And the other one. And the... ah. The knight wanted that."),
      emote('yew', 'exclaim', 0.8),
      say('yew', 'surprised', "Oh! You've mated me. With a pawn. How beautiful. Look at it standing there, so pleased with itself."),
      ...choose('yew', 'happy', "Do you know why I play like that?", ["To lose gracefully?", "To find out what the pieces want."], [
        [say('yew', 'happy', "Gracefully! No. I lose like a bucket of plates down the stairs.", "{e:neutral}I play to find out what the pieces want. Today your pawn wanted to be a hero.")],
        [emote('yew', 'exclaim', 1), say('yew', 'surprised', "...Yes. Who told you? Oriel would never.", "{e:happy}Nobody wins, at the bottom of it. But you find out things."), bond('yew', 20)],
      ]),
      bond('yew', 40),
      ...close(),
    ],
  }),

  scene({
    id: 'village.yew.h6', kind: 'bond', npc: 'yew', bonds: 6, title: 'Silence',
    when: { map: 'int.shrine_hall', time: [h(18, 15), h(21)], cond: hearts('yew', 6) },
    steps: [
      ...open({ cam: T(11, 8), look: 'night', actors: [cast('yew', S('altar', 0, 14), 'up'), me(S('entry'), 'up')], music: null }),
      pose('yew', 'use', 0.8), sfx('lantern.ignite', S('altar', -16, 0), 0.6), light('c1', S('altar', -16, -6), 28, CANDLE, { flicker: 0.25 }),
      wait(0.6), pose('yew', 'use', 0.8), sfx('lantern.ignite', S('altar', 16, 0), 0.6), light('c2', S('altar', 16, -6), 28, CANDLE, { flicker: 0.25 }),
      say('yew', 'neutral', "Come in. Shoes there. Sit on the mat if you like. Don't pray. Nobody needs you to."),
      walk('me', S('meditation.mat'), 'slow'), face('me', 'up'), pose('me', 'sit'),
      wait(1.4),
      say('yew', 'neutral', "May I tell you something? I've never told it in here. It seemed rude to the room."),
      face('yew', 'down'),
      say('yew', 'sad', "Twenty years I have listened in this hall. Morning and evening. For the Wardens. For anything.", "I have heard nothing. Not a whisper. Not once."),
      say('yew', 'neutral', "I light the candles anyway. I sweep the steps. The leaves come back. I sweep again."),
      ...choose('yew', 'sad', "Is that faith, do you think? Or only habit?", ["Faith.", "Habit.", "Maybe they're the same thing."], [
        [say('yew', 'neutral', "You're kind. Faith is a large word to carry up a hundred steps.")],
        [say('yew', 'happy', "Ha. Honest. Habit has kept this roof on. I won't sneer at it.")],
        [emote('yew', 'idea', 1.2), say('yew', 'surprised', "...Oh. That's a better answer than I've managed in twenty years."), bond('yew', 30)],
      ]),
      say('yew', 'happy', "And yet I'm still here. That's the only miracle I can vouch for."),
      wait(1.6), fx('glow_motes', S('altar', 0, -10), { count: 4 }),
      bond('yew', 40),
      ...close(1.4),
    ],
  }),

  scene({
    id: 'village.yew.h8', kind: 'bond', npc: 'yew', bonds: 8, title: 'The Charcoal (Yew and Hale)',
    when: { map: 'shrine_ruins', time: [h(9, 30), h(12)], cond: all(hearts('yew', 8), { season: 'winter', day: [1, 7], dayOfWeek: DOW.sun }, near('courtyard.gate', 9)) },
    steps: [
      ...open({
        cam: S('courtyard.gate', 20, -30),
        actors: [
          cast('hale', S('courtyard.gate', 0, -16), 'up', { anim: 'carry' }), cast('yew', S('courtyard', 0, 0), 'down'),
          me(S('courtyard.gate', 34, -20), 'left'),
        ],
      }),
      walk('hale', S('courtyard', 0, 30), 'slow', { anim: 'carrywalk', then: 'idle', facing: 'up' }),
      sfx('build.stone', S('courtyard', 0, 30), 0.5), pose('hale', 'idle'),
      say('hale', 'neutral', "Charcoal. For the winter."),
      say('yew', 'neutral', "Thank you, Hale."),
      face('hale', 'down'), walk('hale', S('courtyard', 0, 46), 'slow'),
      wait(0.8),
      say('yew', 'neutral', "Hale.", "Stay. Just this once. Our friend from the farm is watching and I want a witness."),
      face('hale', 'up'), face('me', 'up'),
      say('hale', 'neutral', "...Hrm."),
      say('yew', 'neutral', "You've carried a sack up here every winter for twenty years and left before I could say anything."),
      say('hale', 'neutral', "Said thank you."),
      say('yew', 'sad', "I say thank you to the coal merchant. I meant to say: I'm sorry it was the bell and not you.", "I heard something up here. I couldn't hear it down there. It wasn't your fault. It wasn't anyone's."),
      wait(1.2),
      say('hale', 'neutral', "Hrm. ...Knew that.", "Took me ten years. Knew it, though. Boy's good. Better than both of us."),
      say('yew', 'happy', "He is."),
      walk('yew', S('shrine.bell', -14, 6), 'slow'), face('yew', 'right'),
      pan(S('shrine.bell', 0, -10), 1.6),
      pose('yew', 'use', 1),
      sfx('bell.shrine', S('shrine.bell'), 0.55, 0.82),
      fx('sparkle', S('shrine.bell', 0, -26), { count: 4 }), wait(2.6),
      say('yew', 'neutral', "Cracked. It still rings. Once. For you."),
      pan(S('courtyard', 0, 40), 1.4),
      say('hale', 'neutral', "...Hrm.", "Good note. For a cracked one."),
      emote('me', 'love', 1.4),
      bond('yew', 60), bond('hale', 30),
      ...close(1.6),
    ],
  }),

  scene({
    id: 'village.yew.h10', kind: 'bond', npc: 'yew', bonds: 10, title: 'First Whisper',
    when: {
      map: 'shrine_ruins', time: [h(6), h(12)],
      cond: all(hearts('yew', 10), anyOf(...['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft'].map((r) => ({ flag: `rite.${r}` }))), near('shrine.steps', 9)),
    },
    steps: [
      ...open({
        cam: S('shrine.steps', 0, -10),
        look: 'dawn',
        actors: [cast('yew', S('shrine.steps'), 'down', { anim: 'sit' }), me(S('shrine.steps', 0, 60), 'up')],
        music: null,
      }),
      walk('me', S('shrine.steps', 18, 20), 'slow'), face('me', 'left'),
      wait(1),
      emote('yew', 'sad', 1.2),
      say('yew', 'sad', "Don't mind me. I'm crying. I'm also laughing. I've decided to do both until lunch."),
      say('yew', 'neutral', "Last night I swept the steps the way I always do. Halfway down, the broom stopped. Not my hands. The broom."),
      look('hush', 2.5),
      fx('spirit', S('shrine.steps', 0, -24), { repeat: 4, every: 0.5 }),
      whisper('thank you'),
      look('dawn', 2),
      say('yew', 'happy', "Two words. Twenty years, and then two words.", "{e:neutral}It said thank you. Not to me."),
      face('yew', 'right'),
      say('yew', 'happy', "To you. And I find I don't mind at all. Isn't that strange? I thought I'd mind."),
      ...choose('yew', 'happy', "Sit with me. Don't pray. Just sit.", ["(Sit beside her.)", "You kept the shrine for it to come back to."], [
        [walk('me', S('shrine.steps', 16, 0), 'slow'), face('me', 'down'), pose('me', 'sit'), wait(1.4), say('yew', 'happy', "...There. That's the whole secret. Don't tell the novices."), bond('yew', 80)],
        [say('yew', 'surprised', "...I did, didn't I.", "{e:happy}Twenty years of sweeping, and it was the sweeping. The listening was the vow. Oh, that's funny."), bond('yew', 80)],
      ]),
      fx('glow_motes', S('shrine.steps', 0, -10), { count: 5 }),
      wait(1),
      say('yew', 'happy', "I'll tell Hale at the forge. He'll say 'hrm'. It'll be the most important 'hrm' of his life."),
      ...close(1.8),
    ],
  }),
];
