/**
 * Anselm Reed — friendship scenes at 3, 6, 9 bonds (arc premises 2 "Rivals", 6 "Captain", 8 "Never Won").
 * Voice: competitive banter, narrates his own work like a race commentator, rice puns, generous the moment you
 * struggle.
 */
import {
  WET, all, bond, by, cast, choose, close, emote, face, fx, h, hearts, leave, look, me, near, open, pan, pose, prop, S,
  say, scene, sfx, T, together, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.anselm.h3', kind: 'bond', npc: 'anselm', bonds: 3, title: 'Rivals (the scoreboard)',
    when: { map: 'paddies', time: [h(9, 45), h(11, 30)], cond: all(hearts('anselm', 3), { not: { weather: ['storm', 'snow'] } }, near('dyke.path', 9)) },
    steps: [
      ...open({
        cam: S('dyke.path', 0, 0),
        actors: [cast('anselm', S('dyke.path', -10, 0), 'right'), me(S('dyke.path', 30, 10), 'left'), prop('captain', 'animal.duck', S('dyke.path', -26, 10), { anim: 'idle.right' })],
      }),
      say('anselm', 'happy', "AND HERE COMES THE CHALLENGER. Up the dyke path. The crowd— the duck— goes wild."),
      sfx('animal.duck', by('captain'), 0.6),
      say('anselm', 'neutral', "Formal business. Rice business. Hold out your hand."),
      walk('me', S('dyke.path', 10, 2), 'walk'), face('me', 'left'),
      pose('anselm', 'use', 0.6), sfx('paddy.slosh', S('dyke.path'), 0.7), fx('dirt', S('dyke.path', 0, -6), { count: 5 }),
      say('anselm', 'happy', "There. Mud handshake. Binding. You are now officially my rival. Until one of us dies or retires to the lowlands."),
      say('anselm', 'neutral', "And THIS—", "{e:happy}is the scoreboard. Painted it last night. By lantern. Linnet says I've gone too far."),
      pan(S('dyke.path', -30, -20), 1.2), wait(1), pan(S('dyke.path', 0, 0), 1),
      ...choose('anselm', 'neutral', "Go on. Read the score.", ["I'm winning.", "That's a seven, not a one."], [
        [say('anselm', 'sad', "You ARE winning. Seven crops to my four. I counted twice. I'm devastated."), say('anselm', 'happy', "This is the best thing that's happened to me in years."), bond('anselm', 50)],
        [say('anselm', 'surprised', "It's a— oh. It's a seven. You're winning by MORE."), say('anselm', 'happy', "Ha! Marvellous! A real race!"), bond('anselm', 50)],
      ]),
      say('anselm', 'happy', "Next week. Same dyke. Bring numbers. Bring excuses. I'll bring the duck."),
      sfx('animal.duck', by('captain'), 0.6), walk('captain', by('anselm', 10, 8), 30, { anim: 'walk.right', then: 'idle.left' }),
      ...close(),
    ],
  }),

  scene({
    id: 'village.anselm.h6', kind: 'bond', npc: 'anselm', bonds: 6, title: 'Captain (the storm)',
    when: { map: 'paddies', time: [h(16, 30), h(19)], cond: all(hearts('anselm', 6), WET, near('duck_pond', 10)) },
    steps: [
      ...open({
        cam: S('duck_pond', 0, 4),
        actors: [cast('anselm', S('duck_pond', 10, 16), 'up'), me(S('duck_pond', 40, 30), 'left'), prop('captain', 'animal.duck', S('paddy.south', -40, -10), { anim: 'idle.left', alpha: 0.95 })],
      }),
      sfx('weather.thunder', undefined, 0.5), { do: 'camera', shake: 1, s: 0.4 },
      say('anselm', 'sad', "Ten. Ten ducks. There are eleven ducks. There have always been eleven ducks."),
      walk('me', S('duck_pond', 26, 18), 'brisk'), face('me', 'left'),
      say('anselm', 'sad', "Captain. Captain's gone. He's never gone. He follows me to the privy."),
      ...choose('anselm', 'sad', "{player}, where would a duck go in a storm?", ["Down the channel. Toward the south paddy.", "Somewhere he's never been allowed."], [
        [wait(0.2)],
        [say('anselm', 'surprised', "The— the south paddy. I never let him in the south paddy. He sulks at the gate.")],
      ]),
      together(walk('me', S('paddy.south', -20, -20), 'run'), walk('anselm', S('paddy.south', -10, -30), 'run')),
      pan(S('paddy.south', -40, -10), 1.2),
      sfx('animal.duck', by('captain'), 0.8), emote('captain', 'happy', 1, false),
      pose('me', 'use', 0.6), sfx('paddy.slosh', by('me')), fx('splash', by('captain'), { count: 6 }),
      walk('captain', by('anselm', 8, 6), 40, { anim: 'walk.right', then: 'idle.left' }),
      wait(0.6),
      emote('anselm', 'sad', 1.6),
      say('anselm', 'sad', "You stupid magnificent bird. You absolute captain."),
      wait(1),
      say('anselm', 'neutral', "...It's rain. On my face. It's raining. Don't look at me like that, it's RAIN."),
      ...choose('anselm', 'neutral', "Obviously it's rain.", ["Obviously.", "It's raining on mine too."], [
        [say('anselm', 'happy', "Good. Good rival. Rivals don't see rivals cry. It's in the rules. I wrote the rules."), bond('anselm', 60)],
        [say('anselm', 'happy', "...Ha. Yes. Very wet day. For both of us."), bond('anselm', 70)],
      ]),
      ...close(),
    ],
  }),

  scene({
    id: 'village.anselm.h9', kind: 'bond', npc: 'anselm', bonds: 9, title: 'Never Won',
    when: { map: 'int.reed_farmstead', time: [h(20, 45), h(23)], cond: hearts('anselm', 9) },
    steps: [
      ...open({
        cam: T(8, 7),
        look: 'night',
        actors: [cast('anselm', S('anselm.seat'), 'down', { anim: 'sit' }), cast('linnet', S('linnet.seat'), 'down', { anim: 'sit' }), me(S('guest.seat'), 'up', { anim: 'sit' })],
      }),
      sfx('item.drink', S('anselm.seat'), 0.5),
      say('anselm', 'neutral', "Can I tell you something, rival? Rival business. Not for the scoreboard."),
      say('anselm', 'sad', "Eight Paddy Splashes. Eight trophies on that shelf. And every one of them felt like beating a chair."),
      say('anselm', 'sad', "Your grandmother stopped entering in ninety-six. Nobody else ever tried. I've never beaten anyone who was trying."),
      wait(1),
      face('linnet', 'right'),
      say('linnet', 'neutral', "You won the dyke back from the flood of ninety-nine. With a shovel. Alone. In the dark."),
      say('linnet', 'neutral', "You won Captain back from a heron. You won Bram's first whole sentence. You won me with a speech about rice."),
      say('linnet', 'happy', "You won this house when it was falling down. You win every morning you go out and talk to the paddies."),
      wait(1.4),
      emote('anselm', 'sad', 1.4),
      ...choose('anselm', 'sad', "...", ["She's right.", "And next summer you'll beat me. Properly."], [
        [say('anselm', 'neutral', "...She usually is. It's very annoying. It's my favourite thing."), bond('anselm', 70)],
        [say('anselm', 'happy', "Properly. With you trying. Oh, I'll beat you. I'll beat you so hard you'll name a bridge after me."), say('linnet', 'happy', "Other way round, love."), bond('anselm', 70)],
      ]),
      say('anselm', 'happy', "Thanks, rival."),
      ...close(1.4),
    ],
  }),
];
