/**
 * Storyline 4 — The Ferry and the Floats (cast.md Part II). Keyed to ferry_oarlocks → ferry_keep_afloat →
 * ferry_far_shore (which starts on `rite.stream`). The pay-off is the ferry's first crossing: it ends by really
 * landing the player at the far-shore jetty (`travel`), from where the quest's "reach far_shore_ruin" is a short walk.
 * Flags set here: none (the quests set story.ferry.*).
 */
import {
  DOW, all, bond, by, cast, choose, close, emote, face, follow, fx, h, light, look, me, music, near, open, pan, pose,
  prop, quest, S, say, scene, sfx, T, together, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.story.ferry.moulds', talks: ['hale'], kind: 'story', title: 'Nobody Has the Moulds (oarlocks)', serves: 'ferry_oarlocks: Get Hale to admit he has the moulds',
    when: { map: 'int.smithy', time: [h(8), h(17)], cond: all(quest('ferry_oarlocks'), { not: { dayOfWeek: DOW.fri } }) },
    steps: [
      ...open({
        cam: T(9, 7),
        actors: [cast('hale', S('counter', -20, 0), 'down'), cast('tobin', S('anvil', 14, 4), 'right'), me(S('entry'), 'up')],
      }),
      say('tobin', 'happy', "You're here! Tell him. Kesh's skiff needs oarlocks, bronze, and I could cast them in an afternoon if—"),
      say('hale', 'neutral', "Nobody's got the moulds."),
      walk('me', S('counter', -20, 26), 'walk'), face('me', 'up'),
      say('tobin', 'neutral', "Grandad had the oarlock moulds. Everyone says so."),
      say('hale', 'neutral', "Nobody's got 'em. Gone. Lost. Long time."),
      pan(S('counter', -50, -16), 1.2),
      say('tobin', 'neutral', "Dad. Dad, there's a shelf behind you. With a box on it. That says OARLOCK MOULDS. In your writing."),
      pan(T(9, 7), 1),
      wait(1.4),
      say('hale', 'neutral', "...Hrm."),
      ...choose('hale', 'neutral', "Hrm.", ["Hale. The box.", "(Look at the box. Then at Hale. Then at the box.)"], [
        [wait(0.2)],
        [emote('me', 'question', 1.6)],
      ]),
      say('hale', 'neutral', "Fine. Got 'em. Didn't want the boy wasting bronze on a boat that sank twenty years back."),
      say('hale', 'sad', "...Old ferryman was my friend. Rook. Couldn't look at the moulds after."),
      face('hale', 'left'), pose('hale', 'use', 1), sfx('chest.open', S('counter', -40), 0.5),
      say('hale', 'neutral', "Four copper bars. Boy casts. I watch. Don't talk to me while I'm watching."),
      emote('tobin', 'happy', 1.4),
      bond('hale', 30), bond('tobin', 20),
      ...close(),
    ],
  }),

  scene({
    id: 'village.story.ferry.caulk', kind: 'story', title: 'Keep Her Afloat (the caulking)', serves: 'ferry_keep_afloat',
    when: { map: 'mirror_tarn', time: [h(9), h(17)], cond: all(quest('ferry_keep_afloat'), near('ferry.dock', 10)) },
    steps: [
      ...open({
        cam: S('ferry.dock', 0, 0),
        actors: [
          prop('skiff', 'obj.struct.ferry_boat', S('ferry.dock', -26, -10)),
          cast('ilka', S('ferry.dock', -10, 6), 'left'), cast('kesh', S('ferry.dock', 14, 4), 'left'),
          me(S('ferry.dock', 20, 30), 'up'), cast('thessaly', S('ferry_sign', 0, 10), 'up'),
        ],
        music: 'lake',
      }),
      pose('ilka', 'use', 0.8), sfx('build.hammer', S('ferry.dock', -20), 0.6), wait(0.3), pose('ilka', 'use', 0.8), sfx('build.hammer', S('ferry.dock', -20), 0.6),
      say('ilka', 'neutral', "Pine pitch. Hot. My grandad's way. Twelve seams, and every one's older than me."),
      say('thessaly', 'happy', "(from the bank) DON'T SINK IT, ILKA BRANDT. That's my nephew's only skiff and my nephew's only personality!"),
      say('kesh', 'neutral', "...Mm."),
      walk('me', S('ferry.dock', 2, 14), 'walk'), face('me', 'left'),
      say('ilka', 'neutral', "Hand me the resin. And don't stand on the plank with the knot. It's a liar."),
      pose('me', 'use', 0.6), sfx('item.place', S('ferry.dock'), 0.6),
      fx('smoke', S('ferry.dock', -26, -14), { count: 6 }), sfx('cook.sizzle', S('ferry.dock', -26), 0.5),
      wait(1),
      say('kesh', 'neutral', "Oarlocks fit. Bronze. Tobin's."),
      pose('kesh', 'use', 1), sfx('ferry.creak', S('ferry.dock', -26), 0.8), fx('ripple', S('ferry.dock', -26, 4), { count: 4 }),
      say('kesh', 'happy', "...She floats."),
      ...choose('kesh', 'neutral', "Nine words. That's all I've got today.", ["Those were good words.", "Thessaly's crying on the bank."], [
        [say('kesh', 'happy', "...Mm. Good ones."), bond('kesh', 30)],
        [say('thessaly', 'angry', "I am NOT. It's the pitch. It's in my eyes. I'm proud of the PITCH."), bond('thessaly', 30)],
      ]),
      say('ilka', 'neutral', "Seams'll hold ten years. Longer if he stops rowing into the reeds to look at herons."),
      say('thessaly', 'happy', "(from the bank) Supper's at mine! All of you! Even you, Ilka Brandt, and you can bring your pitch-smell!"),
      ...close(),
    ],
  }),

  scene({
    id: 'village.story.ferry.crossing', talks: ['thessaly'], kind: 'story', title: "The Ferry's First Crossing (pay-off, after the Stream lantern)", serves: 'ferry_far_shore: Cross to the far shore with Kesh',
    when: { map: 'mirror_tarn', time: [h(8), h(18)], cond: all({ flag: 'rite.stream' }, quest('ferry_far_shore'), near('ferry.dock', 10)) },
    steps: [
      ...open({
        cam: S('ferry.dock', 0, 0),
        actors: [
          prop('ferry', 'obj.struct.ferry_boat', S('ferry.dock.end', 0, -4)),
          cast('kesh', S('ferry.dock.end', -6, 2), 'up'), me(S('ferry.dock', 10, 16), 'up'),
          cast('thessaly', S('ferry.dock', -24, 26), 'up'), cast('nessa', S('ferry.dock', 30, 30), 'up'),
          cast('garrick', S('ferry.dock', -46, 40), 'up'), cast('berto', S('ferry.dock', 48, 44), 'up'),
        ],
        music: null,
      }),
      say('thessaly', 'happy', "Look at him. Clean shirt. He's put on a clean shirt. That's the same as a speech, from Kesh."),
      say('garrick', 'neutral', "Last time this ferry crossed, I was on it. Eleven seventy-nine. Rook rowed. Your grandmother sat in the front and sang."),
      say('berto', 'sad', "I've brought a handkerchief. For waving. Also for weeping. It's a large handkerchief."),
      say('nessa', 'neutral', "Far shore's not on my round. Two thousand strokes, Kesh says. I want it on my round."),
      walk('me', S('ferry.dock.end', 10, 6), 'walk'), face('me', 'up'),
      say('kesh', 'neutral', "...Get in."),
      walk('me', S('ferry.dock.end', 6, 2), 'slow'),
      sfx('ferry.creak', S('ferry.dock.end'), 0.9), fx('ripple', S('ferry.dock.end', 0, 6), { count: 5 }),
      music('lake', 2),
      sfx('bell.hand', S('ferry.dock.end'), 0.7),
      pan(S('ferry.dock.end', 0, -20), 1.2),
      together(
        walk('ferry', S('ferry.far', 0, -4), 38, { anim: 'idle' }),
        walk('kesh', S('ferry.far', -6, 3), 38, { anim: 'idle', facing: 'up' }),
        walk('me', S('ferry.far', 6, 2), 38, { anim: 'idle', facing: 'up' }),
        [follow('ferry'), wait(1.2), sfx('ferry.creak', S('ferry.near'), 0.7), wait(3), fx('ripple', S('lip', 0, 0), { count: 4 }), sfx('splash.small', S('lip'), 0.5), wait(4), sfx('bird.heron', S('isle_cairn'), 0.6)],
      ),
      sfx('ferry.creak', S('ferry.far'), 0.9), fx('splash', S('ferry.far', 0, 4), { count: 6 }),
      wait(1),
      say('kesh', 'neutral', "...Far shore."),
      say('kesh', 'happy', "Twenty-four years. I kept waiting for someone to come back across. Didn't think of going over myself."),
      ...choose('kesh', 'neutral', "Nine words left. Want 'em?", ["Yes.", "Save them for Thessaly."], [
        [say('kesh', 'happy', "Thank you. The lake breathes again. You did that."), bond('kesh', 50)],
        [say('kesh', 'happy', "...Mm. She'll want all nine. And then nine more."), bond('kesh', 50), bond('thessaly', 30)],
      ]),
      say('kesh', 'neutral', "Step-house is up the bank. Go on. I'll mind the boat."),
      { do: 'fade', to: 'black', s: 0.8 },
      { do: 'travel', map: 'mirror_tarn', spot: 'ferry.far', facing: 'up' },
      wait(0.3),
    ],
  }),
];
