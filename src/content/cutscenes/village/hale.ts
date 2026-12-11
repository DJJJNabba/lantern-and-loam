/**
 * Hale Hask — friendship scenes at 3, 6, 9 bonds (arc premises 2 "Temperature", 6 "The Charcoal", 10 "The Key").
 * Voice: grunts, one-word sentences, prices in days, "Hrm." Talks to metal more kindly than to people.
 */
import {
  DOW, all, bond, cast, choose, close, emote, face, fx, give, h, hearts, leave, light, look, me, near, open, pan, pose,
  S, say, scene, sfx, T, together, wait, walk,
} from './_kit';

const EMBER: [number, number, number] = [1, 0.5, 0.25];

export default [
  scene({
    id: 'village.hale.h3', kind: 'bond', npc: 'hale', bonds: 3, title: 'Temperature',
    when: { map: 'int.smithy', time: [h(8), h(17)], cond: all(hearts('hale', 3), { not: { dayOfWeek: DOW.fri } }) },
    steps: [
      ...open({ cam: T(6, 7), actors: [cast('hale', S('anvil', 0, -4), 'up'), me(S('entry'), 'up')] }),
      light('fire', S('forge.fire', 0, -8), 70, EMBER, { flicker: 0.3 }),
      say('hale', 'neutral', "Hrm. Stand there. Not there. There. Out of the sparks."),
      walk('me', S('hearth.bench.1', 6, 14), 'walk'), face('me', 'left'),
      together(
        [pose('hale', 'use', 0.5), sfx('forge.hammer', S('anvil')), fx('sparks', S('anvil', 0, -12), { count: 6 }), pose('hale', 'use', 0.5), sfx('forge.hammer', S('anvil')), fx('sparks', S('anvil', 0, -12), { count: 6 })],
        [wait(0.5), sfx('forge.bellows', S('forge.bellows'), 0.5)],
      ),
      say('hale', 'neutral', "Watch the colour. Not the hammer. Everyone watches the hammer."),
      pose('hale', 'use', 0.5), sfx('forge.hammer', S('anvil')), fx('sparks', S('anvil', 0, -12), { count: 8 }),
      walk('hale', S('quench.trough', -10, 14), 'brisk'), face('hale', 'up'),
      pose('hale', 'use', 0.8), sfx('forge.quench', S('quench.trough')), fx('steam', S('quench.trough', 0, -10), { count: 10 }),
      wait(1.2), face('hale', 'right'),
      ...choose('hale', 'neutral', "What colour was it. When it went in.", ["Cherry red.", "Straw yellow.", "White, nearly."], [
        [wait(1), emote('hale', 'happy', 1), say('hale', 'happy', "...Hrm."), bond('hale', 50)],
        [say('hale', 'neutral', "Straw's for tempering. After. Not before.", "Again. Watch."),
          pose('hale', 'use', 0.8), sfx('forge.quench', S('quench.trough')), fx('steam', S('quench.trough', 0, -10), { count: 10 }),
          say('hale', 'neutral', "Cherry. Dark cherry. Like a plum gone soft. ...Hrm. You'll get it."), bond('hale', 30)],
        [say('hale', 'angry', "White's ruined. White's burnt. White's my son's first knife.", "{e:neutral}Cherry. Watch next time."), bond('hale', 30)],
      ]),
      say('hale', 'neutral', "Two days for an axe. Don't rush it. Rushed steel's brittle. Same as people."),
      walk('hale', S('anvil', 0, -4), 'walk'), face('hale', 'up'),
      pose('hale', 'use', 0.5), sfx('forge.hammer', S('anvil')), fx('sparks', S('anvil', 0, -12), { count: 6 }), wait(0.4),
      say('hale', 'neutral', "Boy got it wrong four years running. Said orange. Said yellow. Said 'hot'.", "{e:happy}...Got it at twelve. Cried. Don't tell him I told you."),
      ...close(),
    ],
  }),

  scene({
    id: 'village.hale.h6', kind: 'bond', npc: 'hale', bonds: 6, title: 'The Charcoal (the wedding bell)',
    when: { map: 'shrine_ruins', time: [h(8), h(9, 30)], cond: all(hearts('hale', 6), { season: 'winter', day: [1, 7], dayOfWeek: DOW.sun }, near('stone_table', 12)) },
    steps: [
      ...open({
        cam: S('stone_table', 16, -6),
        look: 'dawn',
        actors: [cast('hale', S('stone_table'), 'right', { anim: 'sit' }), me(S('stone_table.2', 30, 20), 'left')],
      }),
      fx('snow_puff', S('stone_table', 20, -30), { count: 4 }),
      say('hale', 'neutral', "Hrm. Morning. Charcoal. For the shrine. Every winter."),
      walk('me', S('stone_table.2'), 'walk'), face('me', 'left'), pose('me', 'sit'),
      say('hale', 'neutral', "Sit an hour. Then go down. She comes out at ten. I'm gone by ten."),
      wait(1.2),
      say('hale', 'neutral', "That bell on her sash. Little bronze one. Seen it?"),
      say('hale', 'neutral', "Mine. Made it the winter we married. First bell I ever cast. Hated every minute.", "Bells are toys. She loved it. Wore it to bed."),
      wait(1),
      say('hale', 'sad', "She came up here one day to pray and came down different. Said she heard something.", "I listened at the forge twenty years. Heard hammers."),
      ...choose('hale', 'neutral', "Hrm. You've a question. Ask it.", ["Do you blame her?", "Do you still hate bells?"], [
        [say('hale', 'neutral', "Blame.", "{e:sad}She heard something up here I never could. Couldn't hold that against her. Tried. Couldn't."), bond('hale', 50)],
        [say('hale', 'neutral', "Yes.", "{e:happy}...Keep the boy's chimes in a box under my bed. Labelled. Don't tell him. Hrm."), bond('hale', 50)],
      ]),
      pose('hale', 'idle'), face('hale', 'down'),
      say('hale', 'neutral', "Nine. Going. You stay if you want. She'll give you tea. She gives everyone tea."),
      walk('hale', S('courtyard.gate', 0, 30), 'walk', { wait: false }), wait(1.4), leave('hale', 1),
      ...close(),
    ],
  }),

  scene({
    id: 'village.hale.h9', kind: 'bond', npc: 'hale', bonds: 9, title: 'The Key', serves: 'after bell_casting (story.bell.cast)',
    when: { map: 'int.smithy', time: [h(6), h(8, 30)], cond: all(hearts('hale', 9), { flag: 'story.bell.cast' }) },
    steps: [
      ...open({
        cam: T(7, 7),
        look: 'dawn',
        actors: [cast('hale', S('anvil', 10, 0), 'down'), cast('tobin', S('anvil.2', 20, 0), 'up'), me(S('entry'), 'up')],
        music: 'heart',
      }),
      say('tobin', 'happy', "You came! He won't say why he wanted us here at dawn. He just keeps saying 'hrm' at the anvil."),
      walk('me', T(8, 8), 'walk'), face('me', 'left'),
      say('hale', 'neutral', "Boy."),
      face('tobin', 'up'),
      pose('hale', 'use', 0.6), sfx('item.get.key', S('anvil'), 0.8),
      say('hale', 'neutral', "Forge key. Yours.", "Make what you like with it. Bells. Chimes. Spoons. Don't care. ...Do care. Make bells."),
      emote('tobin', 'exclaim', 1),
      say('tobin', 'surprised', "Dad. I— this is— DAD."),
      say('hale', 'neutral', "Don't hug me. ...Hrm. Fine."),
      walk('tobin', S('anvil', 10, 10), 'brisk'), emote('tobin', 'love', 1.6), sfx('festival.clap', undefined, 0.3),
      wait(0.8),
      face('hale', 'right'), walk('hale', T(7, 8), 'walk'),
      say('hale', 'neutral', "You. Made this. Not for sale. Didn't make it to be sold."),
      give('charm_echo_bell', 1), sfx('item.get.rare'),
      say('hale', 'happy', "A bell. Small. Yes, I know. Don't say it."),
      ...choose('hale', 'neutral', "Well?", ["I thought you hated bells.", "Thank you, Hale."], [
        [say('hale', 'happy', "Do. Hate 'em. Hrm.", "Hate that one least."), bond('hale', 60)],
        [say('hale', 'neutral', "Hrm."), emote('hale', 'happy', 1.4), bond('hale', 60)],
      ]),
      say('hale', 'neutral', "Forge stays cold today. Going fishing. Kesh won't talk. Good."),
      walk('hale', S('entry', 0, 10), 'walk', { wait: false }), wait(1),
      say('tobin', 'happy', "He's never let it go cold. Not once in my whole life. Not even on my birthday!"),
      leave('hale', 1),
      ...close(1.4),
    ],
  }),
];
