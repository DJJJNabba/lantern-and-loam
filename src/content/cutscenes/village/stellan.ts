/**
 * Stellan Brandt — friendship scenes at 3, 6, 9 bonds (arc premises 4 "Drains", 6 "The Tremor", and his last wall:
 * the confession of the recarved stone at the Mill Bridge parapet he laid last). Voice: pronouncements; judges
 * everything as a wall; names stones like people; long anecdotes that land somewhere moving.
 */
import {
  DRY, WET, all, bond, cast, choose, close, emote, face, fx, h, hearts, look, me, near, open, pan, pose, S, say, scene,
  sfx, T, together, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.stellan.h3', kind: 'bond', npc: 'stellan', bonds: 3, title: 'Drains',
    when: { map: 'kettlewick', time: [h(9), h(12)], cond: all(hearts('stellan', 3), WET, near('square.bench.1', 9)) },
    steps: [
      ...open({ cam: S('square.bench.1', 0, 10), actors: [cast('stellan', S('square.bench.1'), 'down', { anim: 'sit' }), me(S('square.bench.1', 20, 30), 'up')] }),
      say('stellan', 'neutral', "Ah. Good footings on this one. Out in the rain, though. Come. Walk with an old wall."),
      pose('stellan', 'idle'),
      together(walk('stellan', S('square.center.2', -10, 0), 'slow'), walk('me', S('square.center.2', 10, 4), 'slow')),
      face('stellan', 'down'), face('me', 'left'),
      fx('ripple', S('square.center.2', 0, 6), { count: 3 }),
      say('stellan', 'neutral', "Watch the water. See how it runs? Not pools. Runs. To that grate. Then that one. Then the river."),
      together(walk('stellan', S('square.board', 10, 30), 'slow'), walk('me', S('square.board', 26, 34), 'slow')),
      fx('ripple', S('square.board', 10, 36), { count: 3 }),
      say('stellan', 'neutral', "Laid these at twenty-two. Every grate. Every channel. Under the stones, where nobody looks."),
      say('stellan', 'happy', "Forty-one years. Not one puddle in this square. Not one."),
      ...choose('stellan', 'neutral', "Go on. Find me a puddle.", ["(Look hard for a puddle.)", "Does anyone know you laid them?"], [
        [walk('me', S('square.board', 40, 20), 'slow'), wait(1), emote('me', 'question', 1), say('stellan', 'happy', "Ha! None. You won't. I've been trying for forty-one years myself."), bond('stellan', 40)],
        [say('stellan', 'neutral', "Nobody. Doesn't matter. That's my name, that is. Under the stones."), bond('stellan', 50)],
      ]),
      say('stellan', 'neutral', "Forty-one years and not one puddle. That's my name. Nobody needs to know it. Now you do. Bench. My knees."),
      ...close(),
    ],
  }),

  scene({
    id: 'village.stellan.h6', kind: 'bond', npc: 'stellan', bonds: 6, title: 'The Tremor',
    when: { map: 'int.brandt_house', time: [h(18, 45), h(20, 30)], cond: hearts('stellan', 6) },
    steps: [
      ...open({
        cam: T(7, 8),
        look: 'dusk',
        actors: [cast('stellan', S('stellan.seat'), 'down', { anim: 'sit' }), cast('ilka', S('ilka.seat'), 'down', { anim: 'sit' }), me(S('entry'), 'up')],
      }),
      say('ilka', 'neutral', "Come in. Grandad's telling the chimney story again. Sit."),
      walk('me', S('hearth.chair', 0, 8), 'walk'), face('me', 'right'),
      say('stellan', 'neutral', "Your grandmother's chimney. Best flue I ever pulled. Good footings, that woman. Pass the—"),
      pose('stellan', 'use', 0.6), sfx('item.drop', S('stellan.seat'), 0.8), sfx('build.stone', S('stellan.seat'), 0.5), fx('splash_drops', S('stellan.seat', 0, 4), { count: 6 }),
      wait(1),
      emote('ilka', 'sad', 1),
      say('ilka', 'neutral', "I'll get a cloth. Don't move."),
      walk('ilka', T(14, 9), 'walk'), walk('ilka', S('entry', 20, 0), 'walk', { wait: false }), wait(1.2), { do: 'actor', id: 'ilka', alpha: 0, s: 0.6 },
      wait(0.6),
      say('stellan', 'sad', "Hands. Twelve years they've been at it. Shaking like a fence in wind."),
      say('stellan', 'sad', "She carries me up the stairs and calls it firewood. I let her. It's all I can carry, letting her."),
      face('stellan', 'left'),
      say('stellan', 'neutral', "Listen. She's turned down two big jobs this year. The bridge at the Tarn. The shrine wall. To stay home with me."),
      ...choose('stellan', 'neutral', "Promise me you won't let her give up her work for me.", ["I promise.", "She won't listen to me either."], [
        [say('stellan', 'happy', "Good. She'll listen to you. She never listens to me. Proud of her for it."), bond('stellan', 60)],
        [say('stellan', 'happy', "Ha! No. She won't. Try anyway. Stone gets worn down by water, not hammers."), bond('stellan', 60)],
      ]),
      { do: 'actor', id: 'ilka', alpha: 1, s: 0.5 }, walk('ilka', S('stellan.seat', 12, 8), 'walk'),
      say('ilka', 'neutral', "What are you two whispering about?"),
      say('stellan', 'happy', "Drains."),
      ...close(1.2),
    ],
  }),

  scene({
    id: 'village.stellan.h9', kind: 'bond', npc: 'stellan', bonds: 9, title: 'The Last Wall (the recarved stone)',
    when: { map: 'kettlewick', time: [h(17, 45), h(19)], cond: all(hearts('stellan', 9), DRY, near('bridge.lower', 8)) },
    steps: [
      ...open({ cam: S('bridge.lower', 0, -10), look: 'dusk', actors: [cast('stellan', S('bridge.lower', -10, -24), 'down'), me(S('bridge.lower', 14, -16), 'left')], music: 'heart' }),
      say('stellan', 'neutral', "Mill Bridge parapet. Last wall I ever laid. Look at that cap-stone. Third from the end."),
      pan(S('bridge.lower', 0, -40), 1.2),
      say('stellan', 'sad', "Crooked. Half a finger. That's where the hands started. Couldn't hold the line. Left it. Told nobody."),
      pan(S('bridge.lower', 0, -10), 1),
      wait(1),
      say('stellan', 'neutral', "Not the worst thing I've left, though. You want to hear the worst thing?"),
      ...choose('stellan', 'neutral', "Once I start I can't stop. Walls are like that.", ["Tell me.", "Only if you want to."], [
        [wait(0.2)],
        [say('stellan', 'happy', "Want to. Fifty years I've wanted to.")],
      ]),
      look('memory', 2.5),
      say('stellan', 'sad', "Rebuilding the shrine terrace. Twenty-nine. Strong as an ox, stupid as one. Levered a stone wrong. Old builders' stone. Inscribed."),
      say('stellan', 'sad', "Split clean in three. Nine hundred years and I split it before lunch."),
      say('stellan', 'neutral', "So I carved a new one. From memory. Every mark. Mostly right. That lowland lad's been studying it for a year."),
      look(null, 2),
      wait(1),
      say('stellan', 'sad', "Fifty years. You'd think a stone would be lighter."),
      ...choose('stellan', 'sad', "Well? Say it. Forger.", ["You saved what it said.", "Tell Dorian. He'd want the primary source."], [
        [say('stellan', 'sad', "...Saved what it said. Hm. Mostly."), say('stellan', 'happy', "Good footings, you. Better than mine."), bond('stellan', 70)],
        [say('stellan', 'surprised', "Primary source! Me!", "{e:happy}Ha. The lad'll footnote me. Garrick'll be livid. Worth it for that alone."), bond('stellan', 70)],
      ]),
      ...close(1.4),
    ],
  }),
];
