/**
 * Fennick "Fen" Lorre — friendship scenes at 3, 6, 9 bonds (arc premises 4 "Rarities", 6 "The Blue Door",
 * 8 "The Float"). Only on cart days (Tuesday, Saturday). Voice: sales patter, proverbs from places that may not
 * exist, consults Butter the yak on prices, deflects with a bargain.
 */
import {
  DOW, all, bond, cast, choose, close, emote, face, fx, h, hearts, leave, light, look, me, near, open, pan, pose, prop,
  S, say, scene, sfx, T, together, wait, walk, by,
} from './_kit';

const CART_DAYS = { dayOfWeek: [DOW.tue, DOW.sat] };
const FIRE: [number, number, number] = [1, 0.6, 0.3];

export default [
  scene({
    id: 'village.fen.h3', kind: 'bond', npc: 'fen', bonds: 3, title: 'Rarities',
    when: { map: 'terrace_road', time: [h(19), h(21)], cond: all(hearts('fen', 3), CART_DAYS, near('fen.camp', 8)) },
    steps: [
      ...open({
        cam: S('fen.camp', -10, 0),
        look: 'dusk',
        actors: [
          cast('fen', S('fen.camp', -18, 4), 'right', { anim: 'sit' }), prop('butter', 'wild.yak', S('fen.camp', 30, -14), { anim: 'idle.left' }),
          me(S('fen.camp', -56, 20), 'right'),
        ],
      }),
      light('fire', S('fen.camp', 0, -4), 60, FIRE, { flicker: 0.35 }), sfx('campfire.light', S('fen.camp'), 0.4),
      say('fen', 'happy', "A customer, after hours! Butter, look sharp. Sit, sit. Camp prices are half cart prices, plus the pleasure of my company."),
      walk('me', S('fen.camp', -34, 12), 'walk'), face('me', 'right'), pose('me', 'sit'),
      say('fen', 'neutral', "Have you tried the lowland spice? From the river markets of Far Brindle. Very rare. Smell that."),
      sfx('res.forage', S('fen.camp', -20), 0.5), wait(1),
      ...choose('fen', 'happy', "Exotic, isn't it?", ["That's Whisperstalk ginger.", "Smells like home."], [
        [emote('fen', 'exclaim', 1), say('fen', 'surprised', "...Shh! Butter can hear you."), bond('fen', 40)],
        [emote('fen', 'exclaim', 1), say('fen', 'sad', "...Does it. Hm. It would."), bond('fen', 50)],
      ]),
      wait(0.6),
      say('fen', 'happy', "Ha! Caught. Picked it myself, Tuesday last, behind the hermit's hut. Sorrel Vey saw me. We have an arrangement. It's called silence."),
      face('fen', 'up'), wait(1),
      say('fen', 'neutral', "People only pay for home when it's dressed as somewhere else.", "Mountain tea in a lowland tin, they'll pay double. Same leaf. Better story."),
      sfx('animal.cow', S('fen.camp', 30, -14), 0.4, 0.8), pose('butter', 'eat', 1.4),
      say('fen', 'happy', "Butter agrees. Butter always agrees when there's hay in it. Here. A pinch for your soup. Butter discount. Free."),
      ...close(),
    ],
  }),

  scene({
    id: 'village.fen.h6', kind: 'bond', npc: 'fen', bonds: 6, title: 'The Blue Door',
    when: { map: 'kettlewick', time: [h(21), h(22, 30)], cond: all(hearts('fen', 6), CART_DAYS, near('bridge.lower', 9)) },
    steps: [
      ...open({
        cam: S('bridge.lower', 0, -20),
        look: 'night',
        actors: [cast('fen', S('bridge.lower', 0, -40), 'up'), me(S('bridge.lower', 0, 10), 'up')],
      }),
      light('lamp', by('fen', 0, -10), 40, [1, 0.75, 0.45], { flicker: 0.1 }),
      walk('me', S('bridge.lower', 10, -24), 'slow'), face('me', 'left'),
      wait(1),
      say('fen', 'neutral', "Evening. Don't mind me. Taking the long way back to camp. Very long. Wrong direction, mostly."),
      pan(S('bridge.lower', -30, -70), 2),
      say('fen', 'neutral', "See that house. Past the mill. Door's gone grey. It was blue, once. Bright, ridiculous blue."),
      say('fen', 'sad', "I knew someone who lived there.", "A man who stopped. Lorres don't stop. He did. For a woman with a laugh like a dropped tray."),
      pan(S('bridge.lower', 0, -20), 1.6),
      ...choose('fen', 'sad', "That's all. That's the whole story.", ["Do you want to go in?", "Who was he?"], [
        [say('fen', 'neutral', "In? No. No. Never sleep two nights in the same valley.", "{e:sad}...Old road rule. Made it up myself, as it happens."), bond('fen', 50)],
        [say('fen', 'happy', "Ah! Now that's a question with a price on it. And it's late, and the shop's shut."), emote('fen', 'sad', 1.2), bond('fen', 40)],
      ]),
      wait(0.8),
      say('fen', 'neutral', "Goodnight. If anyone asks, I was looking at the stonework. Stellan says it's very fine stonework."),
      walk('fen', S('bridge.lower', 0, 40), 'walk', { wait: false }), wait(1.6), leave('fen', 1),
      ...close(),
    ],
  }),

  scene({
    id: 'village.fen.h9', kind: 'bond', npc: 'fen', bonds: 9, title: 'The Float',
    when: { map: 'int.ferry_hut', time: [h(18, 30), h(21, 30)], cond: all(hearts('fen', 9), hearts('kesh', 6), CART_DAYS) },
    steps: [
      ...open({
        cam: T(6, 6),
        look: 'dusk',
        actors: [cast('kesh', S('float.shelf', 8, 12), 'up'), cast('fen', S('stove', -14, 16), 'left'), me(S('entry'), 'up')],
      }),
      light('stove', S('stove', 0, -6), 50, [1, 0.6, 0.3], { flicker: 0.2 }),
      say('fen', 'happy', "There you are! Kesh asked me in for supper. Kesh has never asked anyone in for anything. I've brought salt. I'm nervous."),
      walk('me', T(6, 8), 'walk'), face('me', 'up'),
      pan(S('float.shelf'), 1.2),
      say('fen', 'neutral', "Look at that shelf. A float for every soul on the mountain. Carved. Named. Every one."),
      pose('kesh', 'use', 1), sfx('item.pickup', S('float.shelf')), wait(0.6),
      walk('kesh', S('stove', -30, 16), 'slow'), face('kesh', 'right'),
      say('kesh', 'neutral', "...Carved this one when I was twelve. Never knew who it was for. Name on it, though."),
      sfx('item.get', by('fen')), wait(0.8),
      say('fen', 'neutral', "Let's see. Probably mis-spelt. You were twelve.", "..."),
      wait(1.4),
      say('fen', 'sad', "\"Fennick Lorre.\""),
      pose('fen', 'sit'), fx('dust', by('fen', 0, -2), { count: 3 }),
      wait(2.4),
      say('kesh', 'neutral', "Old ferryman said a Lorre boy was born by the lower bridge. Under a roof. Only one ever.", "...Thought someone should have a float."),
      wait(1.6),
      ...choose('fen', 'sad', "...", ["(Sit on the floor beside Fen.)", "Welcome home, Fennick."], [
        [walk('me', by('fen', 16, 4), 'slow'), pose('me', 'sit'), wait(2.4), say('fen', 'sad', "Thank you. Don't talk. Kesh is good at this part. Kesh is a master."), bond('fen', 70)],
        [say('fen', 'sad', "Fen. It's Fen.", "{e:happy}...It's both. Posy says it's both. Posy's been saying it for twenty years."), bond('fen', 70)],
      ]),
      say('kesh', 'neutral', "Mm. Supper's burning."),
      ...close(1.6),
    ],
  }),
];
