/**
 * Old Garrick Stonehand — five friendship scenes (2, 4, 6, 8, 10 bonds). The last keeper of the Stone lantern: the
 * bear that grows with every telling, the mine mouth he will not step into, the helmet lamp lit all night, Wenna's
 * lantern on floor thirty, and the night he blows it out. Voice: storyteller, numbers grow, calls everyone "delver",
 * goes quiet when the Deep is mentioned seriously.
 */
import {
  DRY, WET, all, appear, bond, cast, choose, close, emote, face, fx, h, hearts, light, lightOff, look, me, near, open, pan, pose,
  prop, S, say, scene, sfx, T, together, wait, walk, by,
} from './_kit';

const LAMP: [number, number, number] = [1, 0.78, 0.42];

export default [
  scene({
    id: 'village.garrick.h2', kind: 'bond', npc: 'garrick', bonds: 2, title: 'Bigger Each Time',
    when: { map: 'hollow_stair', time: [h(12), h(14)], cond: all(hearts('garrick', 2), DRY, near('lodge.porch.chair', 8)) },
    steps: [
      ...open({
        cam: S('lodge.porch.chair', 48, 8),
        actors: [
          cast('garrick', S('lodge.porch.chair'), 'right', { anim: 'sit' }), cast('pim', S('lodge.porch.chair', 34, 22), 'left', { anim: 'sit' }),
          me(S('lodge.porch', 10, 20), 'left'),
        ],
      }),
      say('garrick', 'neutral', "Delver! Sit. You're just in time. I'm at the good part. The bear."),
      walk('me', S('lodge.porch.chair', 56, 24), 'walk'), face('me', 'left'), pose('me', 'sit'),
      say('garrick', 'neutral', "Floor nine. My lamp's out. I hear breathing. Big breathing. Breathing with opinions."),
      say('garrick', 'neutral', "I turn. Two cave bears. Shoulder to shoulder, like a pair of wardrobes."),
      emote('pim', 'exclaim', 0.8),
      say('pim', 'angry', "TWO? Last week it was ONE bear!"),
      wait(0.5),
      say('garrick', 'neutral', "Last week I was being modest. Modesty's a terrible habit in a storyteller.", "So. Two bears. I've got a pick, half a sandwich and a bad knee."),
      say('pim', 'surprised', "Which knee?"),
      say('garrick', 'neutral', "Both, by the end of it."),
      sfx('festival.clap', undefined, 0.4), pose('pim', 'cheer', 1.2),
      say('garrick', 'happy', "I threw the sandwich left. Bears went left. I went right. That's delving, boy. Know where your sandwich is."),
      wait(0.6), face('garrick', 'right'),
      ...choose('garrick', 'neutral', "You've a face on, delver. Doubts?", ["Hale says it was a raccoon.", "What happened to the sandwich?"], [
        [say('garrick', 'angry', "Hale Hask wasn't on floor nine.", "{e:neutral}...Hale Hask was on floor nine. It was a very large raccoon. Two of them."), bond('garrick', 30)],
        [say('garrick', 'happy', "Ha! Now THAT'S a delver's question.", "Never found out. I like to think the bears shared it."), bond('garrick', 40)],
      ]),
      emote('garrick', 'happy', 0.6),
      fx('sparkle', S('lodge.porch.chair', 2, -26), { count: 3 }),
      say('garrick', 'happy', "Next week it'll be three. Come back and check my arithmetic."),
      ...close(),
    ],
  }),

  scene({
    id: 'village.garrick.h4', kind: 'bond', npc: 'garrick', bonds: 4, title: 'The Edge (the Stone lantern)',
    when: { map: 'hollow_stair', time: [h(17, 15), h(18, 30)], cond: all(hearts('garrick', 4), near('mine.mouth.edge', 8)) },
    steps: [
      ...open({
        cam: S('mine.mouth.edge', 40, 0),
        look: 'dusk',
        actors: [cast('garrick', S('mine.mouth.edge'), 'up'), me(S('mine.mouth.edge', 60, 50), 'up')],
      }),
      sfx('mine.enter', S('mine.mouth'), 0.4),
      wait(1.6),
      walk('me', S('mine.mouth.edge', 30, 18), 'slow'), face('me', 'left'),
      say('garrick', 'neutral', "...Hear that? The mountain breathing out. Mist at the mouth means it's dreaming."),
      wait(0.8),
      say('garrick', 'neutral', "I come and stand here every evening. Right here. On this line of grit."),
      say('garrick', 'neutral', "Never past it. Eleven years. Funny thing for a delver to be good at. Standing still."),
      walk('garrick', S('lantern_stone', -8, 18), 'slow'), face('garrick', 'up'),
      together(walk('me', S('lantern_stone', -30, 22), 'slow'), pan(S('lantern_stone', -10, 0), 1.8)),
      face('me', 'right'),
      say('garrick', 'neutral', "This one was mine. The Stone lantern. Thirty years I lit her. Every night, coming up out of the dark."),
      pose('garrick', 'use', 1), sfx('build.stone', S('lantern_stone'), 0.5),
      say('garrick', 'sad', "Floor fourteen, the winter of seventy-one, my knee went. I was carrying a...", "...a stag. A hollow stag. Out of a crack. Long story."),
      say('garrick', 'sad', "Couldn't climb the steps to light her after. Couldn't. Wouldn't. Same word, at my age."),
      ...choose('garrick', 'sad', "Go on. You want to ask me something.", ["Will you go down again?", "It wasn't a stag, was it?"], [
        [say('garrick', 'neutral', "Down? I haven't been past the cellar since...", "{e:sad}Well. Ask me later. Ask me when I'm braver."), bond('garrick', 40)],
        [emote('garrick', 'exclaim', 1), say('garrick', 'surprised', "...", "{e:sad}Ask me later, delver. Ask me when I'm braver. I will be. Probably."), bond('garrick', 50)],
      ]),
      look(null, 2), face('garrick', 'right'),
      say('garrick', 'happy', "Now. Supper. Hale's coming up with fish, and if I'm not on the porch he'll think I fell in."),
      walk('garrick', S('mine.mouth.edge', -60, 60), 'slow', { wait: false }), wait(1.6),
      ...close(),
    ],
  }),

  scene({
    id: 'village.garrick.h6', kind: 'bond', npc: 'garrick', bonds: 6, title: 'Lamp Lit',
    when: { map: 'int.lodge', time: [h(23), h(26)], cond: hearts('garrick', 6) },
    steps: [
      ...open({
        cam: T(14, 8),
        look: 'night',
        actors: [
          cast('garrick', S('garrick.bed', -16, 0), 'left', { anim: 'sit' }), cast('hale', S('hearth.chair'), 'right', { anim: 'sleep' }),
          me(S('entry'), 'up'),
        ],
      }),
      light('helmet', S('garrick.bed', 4, -20), 52, LAMP, { flicker: 0.12 }),
      fx('zzz', S('hearth.chair', 0, -22), { count: 2 }),
      say('garrick', 'neutral', "Delver. Half past eleven. Either you've been down the Stair or you can't sleep either."),
      walk('me', T(16, 10), 'slow'), face('me', 'right'),
      say('garrick', 'neutral', "Mind the floorboard by the map. It squeaks. Hale's asleep in my good chair. He thinks I don't know why he stays."),
      emote('me', 'question', 1.2),
      say('garrick', 'sad', "Yes. That's my helmet lamp. On the bedpost. Lit.", "Every night. Eleven years. Can't sleep in the dark. Not since...", "{e:neutral}Well. You can't. That's all."),
      say('garrick', 'neutral', "Bravest delver the Stair ever saw. Frightened of his own bedroom. Put that in a song, they'd laugh you out of the inn."),
      ...choose('garrick', 'sad', "Don't tell Hale. He'd be kind about it. Can't bear kindness at midnight.", ["I won't tell him.", "I think he already knows."], [
        [say('garrick', 'happy', "Good. Good delver."), bond('garrick', 50)],
        [say('garrick', 'surprised', "Knows? Nonsense. He's asleep."), bond('garrick', 50)],
      ]),
      wait(0.8),
      say('hale', 'neutral', "Hrm.", "...Knew for years. Go to sleep, Garrick."),
      emote('garrick', 'exclaim', 1),
      together(face('garrick', 'left'), face('me', 'left')),
      wait(1),
      say('garrick', 'happy', "...Raccoon. That's what he is. A raccoon in a chair."),
      fx('zzz', S('hearth.chair', 0, -22), { count: 2 }),
      ...close(1.2),
    ],
  }),

  scene({
    id: 'village.garrick.h8', kind: 'bond', npc: 'garrick', bonds: 8, title: 'Wenna',
    when: { map: 'int.lodge', time: [h(18, 30), h(22)], cond: all(hearts('garrick', 8), WET) },
    steps: [
      ...open({
        cam: T(8, 6),
        actors: [cast('garrick', S('map.wall', 0, 16), 'up'), me(S('entry'), 'up')],
        music: 'heart',
      }),
      say('garrick', 'neutral', "Rain. The whole Lodge smells of wet delvers. Come here. Look at this."),
      walk('me', S('map.wall', 22, 18), 'walk'), face('me', 'up'),
      pan(S('map.wall', 0, -4), 1.4),
      say('garrick', 'neutral', "The Stair. Every floor I ever walked, inked by my own hand. Badly. See where the ink gets shaky?"),
      pose('garrick', 'use', 1),
      say('garrick', 'neutral', "Floor thirty. The Gates. Shut. They've been shut since before your grandmother's grandmother."),
      say('garrick', 'sad', "In ninety-three, Wenna and I went down to see if they'd open for us. Fool's errand. We were fools. Good ones."),
      say('garrick', 'sad', "They didn't open. So she said, leave them a light. Something to keep them company."),
      say('garrick', 'sad', "I set her lantern on the step. Hers, not mine. Mine was the one that got us home."),
      wait(1.2),
      say('garrick', 'sad', "She had the cough by Frostfall. Gone by the thaw.", "She was braver. I was faster. Faster came home."),
      face('garrick', 'right'),
      ...choose('garrick', 'sad', "There. Never told it straight before. Feels like dropping a pack.", ["Her lantern is still down there.", "Thank you for telling me."], [
        [say('garrick', 'neutral', "It is. On the step by the Gates. Floor thirty.", "{e:sad}I'm not asking. I'm not. ...I'd give a great deal to have it on my hearth."), bond('garrick', 60)],
        [say('garrick', 'happy', "Ha. Thank ME. You listened to the whole thing without checking my numbers."), bond('garrick', 60)],
      ]),
      pan(T(8, 6), 1.2),
      ...close(1.4),
    ],
  }),

  scene({
    id: 'village.garrick.h10', kind: 'bond', npc: 'garrick', bonds: 10, title: 'Lights Out', serves: 'after wennas_lantern_home (story.wenna)',
    when: { map: 'int.lodge', time: [h(20), h(26)], cond: all(hearts('garrick', 10), { flag: 'story.wenna' }) },
    steps: [
      ...open({
        cam: T(8, 7),
        look: 'night',
        actors: [
          cast('garrick', S('hearth.chair.2', 22, 6), 'left'), cast('hale', S('hearth.chair'), 'right', { anim: 'sit' }), me(T(9, 9), 'up'),
          prop('wenna', 'item.wenna_lantern', S('hearth.chair', -2, -10), { alpha: 0 }),
        ],
        music: 'heart',
      }),
      light('helmet', by('garrick', 0, -26), 48, LAMP, { flicker: 0.12 }),
      say('garrick', 'neutral', "Here. On the hearth. Where it's warm.", "She always said I put things in the wrong place. Not this time, Wenna."),
      pose('garrick', 'use', 1), appear('wenna', 0.8),
      light('wenna', S('hearth.chair', -2, -14), 40, [1, 0.7, 0.35], { flicker: 0.2 }), sfx('campfire.light', S('hearth.chair'), 0.5),
      wait(1.2),
      say('hale', 'neutral', "Hrm. Dented.", "...Good dents. Honest. Leave 'em."),
      say('garrick', 'neutral', "Thirty floors, delver. You went down thirty floors and brought a lantern home.", "In my day we'd have had a song about that by breakfast. Bram'll have one by Tuesday."),
      wait(0.8),
      say('garrick', 'sad', "Eleven years I've slept with my lamp lit. Waiting for someone to bring the dark back up with a light in it."),
      face('garrick', 'up'), wait(1),
      lightOff('helmet', 1.4), sfx('lantern.out', by('garrick', 0, -20)),
      wait(1.6),
      say('garrick', 'happy', "...There.", "Huh. Dark's just dark. Who knew."),
      emote('me', 'happy', 1.2),
      ...choose('garrick', 'happy', "Hale. You can go home. I'll sleep. I will.", ["(Look at Hale.)", "Goodnight, delver."], [
        [face('me', 'left'), say('hale', 'neutral', "Staying. In case of raccoons."), say('garrick', 'happy', "Ha! In case of raccoons!"), bond('garrick', 60)],
        [say('garrick', 'happy', "Goodnight, delver. Best delver on the mountain. Don't tell Pim. He thinks it's him."), say('hale', 'neutral', "Staying anyway. Raccoons."), bond('garrick', 60)],
      ]),
      walk('garrick', S('garrick.bed', -16, 0), 'slow'), face('garrick', 'left'), pose('garrick', 'sleep'),
      fx('zzz', S('garrick.bed', -10, -20), { count: 3 }),
      wait(1.2),
      ...close(1.6),
    ],
  }),
];
