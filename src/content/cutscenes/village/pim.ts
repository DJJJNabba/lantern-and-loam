/**
 * Pim Quince — friendship scenes at 3, 6, 9 bonds (arc premises 2 "The Dare", 6 "The Storeroom", 8 "Lantern of His
 * Own"). Playful and short; Oriel, Juno, Odessa and Garrick get pulled in. Voice: shouty, dares, invented facts;
 * quiet only with animals and with the dark.
 */
import {
  DOW, all, bond, cast, choose, pan, close, emote, face, fx, give, h, hearts, leave, light, look, me, near, open, pose, prop,
  S, say, scene, sfx, T, together, wait, walk, by,
} from './_kit';

export default [
  scene({
    id: 'village.pim.h3', kind: 'bond', npc: 'pim', bonds: 3, title: 'The Dare (the crane bell)',
    when: { map: 'kettlewick', time: [h(7, 50), h(8, 50)], cond: all(hearts('pim', 3), { dayOfWeek: [0, 1, 2, 3, 4] }, near('square.center', 9)) },
    steps: [
      ...open({
        cam: S('crane', 20, 10),
        actors: [cast('pim', S('square.center', -16, -8), 'left'), me(S('square.center', -40, 4), 'right')],
      }),
      say('pim', 'happy', "Oi! Farmer! Did you know if you ring the crane bell before school, school gets cancelled?", "It's the law. I read it. On a wall."),
      say('pim', 'neutral', "I DARE you. Double dare. Triple. That's the most dare there is."),
      ...choose('pim', 'happy', "Go on go on go on.", ["Fine. One ring.", "You ring it."], [
        [walk('me', S('crane', 10, 6), 'brisk'), face('me', 'left')],
        [say('pim', 'sad', "I CAN'T, I'm too short, that's the whole PROBLEM."), walk('me', S('crane', 10, 6), 'brisk'), face('me', 'left')],
      ]),
      pose('me', 'use', 0.6), sfx('bell.hand', S('crane'), 1, 0.8), fx('notes', S('crane', 0, -30), { count: 4 }),
      wait(0.6), pose('pim', 'cheer', 1.4), emote('pim', 'exclaim', 1, false),
      say('pim', 'surprised', "YOU DID IT! You actually— that's the best thing anyone's ever done!"),
      cast('oriel', S('school.door', 40, -40), 'up', { alpha: 0 }), cast('juno', S('school.door', 56, -40), 'up', { alpha: 0 }),
      together({ do: 'actor', id: 'oriel', alpha: 1, s: 0.4 }, { do: 'actor', id: 'juno', alpha: 1, s: 0.4 }),
      together(walk('oriel', S('square.center', -40, 30), 'walk'), walk('juno', S('square.center', -24, 34), 'walk'), pan(S('square.center', -40, 14), 2)),
      face('pim', 'down'), face('me', 'down'), face('oriel', 'up'), face('juno', 'up'),
      say('oriel', 'neutral', "As reeve, I must disapprove.", "{e:neutral}As a man, I also disapprove. It's my bell. I ring it on festival days. Only."),
      say('juno', 'neutral', "I have recorded this. Pim Quince, accessory. {player}, principal. Time: eight fourteen."),
      say('pim', 'angry', "Is school cancelled though."),
      say('oriel', 'happy', "School is very much not cancelled. Go. Both of you. ...Well rung, though. Good wrist."),
      walk('pim', S('school.door', 0, 0), 'run', { wait: false }), walk('juno', S('school.door', 8, 0), 'walk', { wait: false }),
      say('pim', 'happy', "WORTH IT!"),
      bond('pim', 60),
      ...close(),
    ],
  }),

  scene({
    id: 'village.pim.h6', kind: 'bond', npc: 'pim', bonds: 6, title: 'The Storeroom',
    when: { map: 'int.pantry', time: [h(18, 30), h(19, 45)], cond: all(hearts('pim', 6), { season: ['autumn', 'winter'] }) },
    steps: [
      ...open({
        cam: T(17, 9),
        look: 'night',
        actors: [cast('pim', S('storeroom.crates', -6, 0), 'left', { anim: 'sit' }), cast('odessa', S('counter'), 'down'), me(S('entry'), 'up')],
      }),
      sfx('ui.page', S('counter'), 0.4),
      say('odessa', 'neutral', "We're closed. Unless you need lamp oil, in which case we're closed but I'm here."),
      walk('me', [T(12, 10), S('storeroom.crates', -26, 0)], 'walk'), face('me', 'right'),
      emote('pim', 'exclaim', 0.8),
      say('pim', 'angry', "SHH. I'm not here. I'm a sack. Sacks don't talk."),
      ...choose('pim', 'neutral', "...What.", ["What are you doing back here?", "(Sit down next to the sack.)"], [
        [say('pim', 'angry', "Scouting. For rats. Big ones. It's a job.")],
        [walk('me', S('storeroom.crates', -18, 4), 'slow'), pose('me', 'sit'), wait(1.2)],
      ]),
      wait(0.8),
      say('pim', 'sad', "...It's dark out. The walk home. Past the mill. Mum's still doing the ledger.", "I'm not scared. I just don't like it. That's different. Shut up."),
      say('pim', 'sad', "If I wait here she finds me at half seven and we walk together. Don't tell her that's why."),
      ...choose('pim', 'sad', "You're going to tell her.", ["I'll walk you home.", "Want to borrow my lantern?"], [
        [say('pim', 'surprised', "...Now? With you?", "{e:happy}Okay. But I'm in front. No. You're in front. I'm next to. Hold on."), bond('pim', 60)],
        [say('pim', 'surprised', "A real one? That I hold?", "{e:happy}...You come too, though. In case it goes out."), bond('pim', 60)],
      ]),
      pose('pim', 'idle'), pose('me', 'idle'),
      walk('pim', S('storeroom.crates', -22, 12), 'walk'), walk('me', S('storeroom.crates', -34, 12), 'walk'),
      together(walk('me', [T(12, 10), S('entry', 6, 0)], 'walk'), walk('pim', [T(12, 11), S('entry', 18, 4)], 'walk')),
      face('odessa', 'right'),
      say('pim', 'happy', "MUM WE'RE WALKING HOME DID YOU KNOW FROGS CAN SEE IN THE DARK I'M HOLDING THEIR SLEEVE FOR THEM."),
      say('odessa', 'surprised', "...Right.", "{e:happy}Right. Policy is you hold on the whole way."),
      ...close(),
    ],
  }),

  scene({
    id: 'village.pim.h9', kind: 'bond', npc: 'pim', bonds: 9, title: 'Lantern of His Own',
    when: { map: 'hollow_stair', time: [h(12, 45), h(14, 30)], cond: all(hearts('pim', 9), { dayOfWeek: DOW.sat }, near('lodge.porch', 9)) },
    steps: [
      ...open({
        cam: S('lodge.porch', -20, 4),
        actors: [
          cast('garrick', S('lodge.porch.chair'), 'right', { anim: 'sit' }), cast('pim', S('lodge.porch', -40, 20), 'left'),
          cast('juno', S('lodge.porch', -18, 30), 'left'), me(S('lodge.porch', 6, 20), 'left'),
        ],
      }),
      say('garrick', 'neutral', "Pim Quince. Step up. Delvers' Lodge business. Very serious. Stop bouncing."),
      walk('pim', S('lodge.porch.chair', 20, 10), 'brisk'), face('pim', 'left'),
      say('garrick', 'neutral', "Every delver gets a lamp. First lamp. Can't buy it. Someone gives it to you.", "{player} brought me a wick. So. Here."),
      prop('lamp', 'item.keepers_lamp_cage', by('pim', 0, -30), { alpha: 0 }), { do: 'actor', id: 'lamp', alpha: 1, s: 0.5 },
      light('lamp', by('pim', 0, -18), 40, [1, 0.8, 0.45], { flicker: 0.15 }), sfx('lantern.light', by('pim'), 0.7),
      wait(1.2),
      say('pim', 'surprised', "..."),
      say('juno', 'neutral', "He's speechless. The evidence suggests that has never happened before. I'm writing it down."),
      say('pim', 'neutral', "Thank you, Master Garrick Stonehand. I'll keep it lit. I'll keep it lit forever."),
      face('pim', 'right'),
      say('pim', 'neutral', "From now on I walk Juno home. At dusk. She's scared."),
      say('juno', 'angry', "I'm not scared."),
      say('pim', 'happy', "She's scared. I'll protect her. It's my job now. I've got a lamp."),
      ...choose('pim', 'happy', "Right, {player}?", ["Right. Very scared.", "She doesn't look scared."], [
        [say('juno', 'neutral', "...Fine. I'm very scared. Walk me home, Pim Quince."), bond('pim', 70)],
        [say('pim', 'sad', "She's HIDING it."), say('juno', 'happy', "I'll allow him to walk me home. For his sake."), bond('pim', 70)],
      ]),
      say('garrick', 'happy', "Ha! That's a delver. Knows what the lamp's for. It's never for you."),
      emote('pim', 'love', 1.4),
      ...close(),
    ],
  }),
];
