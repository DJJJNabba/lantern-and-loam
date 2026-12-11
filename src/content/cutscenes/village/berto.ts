/**
 * Berto Finch — friendship scenes at 3, 6, 9 bonds (arc premises 2 "Act One", 6 "The Mushroom Truce", 8
 * "Understudy"). Voice: declamatory, theatrical asides, plays he wrote himself; "my friend", "dear heart".
 */
import {
  WET, all, bond, cast, choose, close, emote, face, fx, h, hearts, leave, light, look, me, near, open, pose, S, say,
  scene, sfx, T, together, wait, walk,
} from './_kit';

export default [
  scene({
    id: 'village.berto.h3', kind: 'bond', npc: 'berto', bonds: 3, title: 'Act One',
    when: { map: 'int.inn', time: [h(19), h(21)], cond: hearts('berto', 3) },
    steps: [
      ...open({
        cam: T(5, 11),
        actors: [cast('berto', S('stage', 0, -4), 'down'), me(S('dining.table.2', 0, 6), 'left', { anim: 'sit' })],
        music: null,
      }),
      light('spot', S('stage', 0, -10), 46, [1, 0.85, 0.6], { intensity: 0.9 }),
      say('berto', 'neutral', "Ladies! Gentlemen! Ah. Gentleperson. Singular. My friend. Dear heart. The house is— intimate tonight."),
      say('berto', 'neutral', "No matter! An empty house is a house full of possibility! Tonight: The Steward of the Springs. A tragedy. With soup."),
      pose('berto', 'cheer', 1.2), sfx('festival.clap', undefined, 0.3, 0.6),
      say('berto', 'neutral', "\"O springs that sleep beneath the mountain's knee! Who keeps your steam when none remain to see?\""),
      walk('berto', S('stage', 16, -4), 'slow'), face('berto', 'down'),
      say('berto', 'sad', "\"I do! The humble steward, with his broom! I sweep the stone and wait for warmth to bloom!\""),
      fx('steam', S('stage', 8, -6), { count: 8 }), sfx('cook.steam', S('stage')),
      say('berto', 'neutral', "(That was the soup. Cue the soup. The soup is in the second act.)"),
      ...choose('berto', 'neutral', "\"Who hears the steward? Who? I ask the night!\"", ["(Applaud.)", "I do!"], [
        [sfx('festival.clap', undefined, 0.8), wait(0.6), sfx('festival.clap', undefined, 0.6), bond('berto', 40)],
        [emote('berto', 'exclaim', 1), say('berto', 'surprised', "An audience participates! The fourth wall trembles!"), bond('berto', 50)],
      ]),
      wait(0.6),
      say('berto', 'happy', "Thank you. Thank you."),
      pose('berto', 'use', 1.2), wait(0.4),
      say('berto', 'sad', "...No, truly. Thank you. I'd have done it to the chairs. I often do. The chairs are a hard crowd."),
      emote('berto', 'love', 1.4),
      ...close(),
    ],
  }),

  scene({
    id: 'village.berto.h6', kind: 'bond', npc: 'berto', bonds: 6, title: 'The Mushroom Truce',
    when: { map: 'int.inn', time: [h(11, 30), h(13, 30)], cond: all(hearts('berto', 6), { season: 'autumn' }) },
    steps: [
      ...open({
        cam: T(16, 6),
        actors: [cast('berto', S('kitchen.stove', 0, 14), 'up'), cast('sorrel', S('kitchen.prep', -10, 16), 'left'), me(S('counter', -8, 20), 'up')],
      }),
      sfx('cook.sizzle', S('kitchen.stove'), 0.8), fx('smoke', S('kitchen.stove', 0, -12), { count: 5 }),
      say('sorrel', 'angry', "Stop. Stop. You're murdering it."),
      say('berto', 'neutral', "I am giving it a dramatic death!"),
      say('sorrel', 'neutral', "You're giving it a slow one. Russet boletes want a hot dry pan and no butter until the end. Move."),
      face('berto', 'right'), walk('berto', S('kitchen.stove', -18, 18), 'walk'), face('berto', 'up'),
      walk('sorrel', S('kitchen.stove', 0, 14), 'walk'), face('sorrel', 'up'),
      pose('sorrel', 'use', 1.2), sfx('cook.sizzle', S('kitchen.stove')), wait(0.4), pose('sorrel', 'use', 1), sfx('cook.stir', S('kitchen.stove')),
      fx('steam', S('kitchen.stove', 0, -12), { count: 6 }),
      say('sorrel', 'neutral', "Now the butter. Now salt. Now nothing. Stop touching it."),
      walk('me', S('kitchen.stove', 16, 18), 'walk'), face('me', 'up'),
      sfx('item.eat', S('kitchen.stove'), 0.6), wait(0.8),
      emote('berto', 'sad', 1.2),
      say('berto', 'sad', "...Oh.", "Oh, it's— it tastes like the forest after rain. It tastes like an apology."),
      say('berto', 'sad', "Twenty years I've been cooking mushrooms wrong and calling it art."),
      ...choose('berto', 'sad', "{player}, I'm weeping into the pan. Is that allowed?", ["It's your kitchen.", "It needs a little salt anyway."], [
        [say('berto', 'happy', "It is! It IS my kitchen! And I'm weeping in it!"), bond('berto', 50)],
        [say('sorrel', 'happy', "Ha."), say('berto', 'happy', "She laughed! Did you hear? Write it down!"), bond('berto', 50)],
      ]),
      say('sorrel', 'neutral', "...Mm. Acceptable."),
      face('sorrel', 'left'), emote('sorrel', 'happy', 1),
      bond('sorrel', 20),
      ...close(),
    ],
  }),

  scene({
    id: 'village.berto.h9', kind: 'bond', npc: 'berto', bonds: 9, title: 'Understudy',
    when: { map: 'steamrest', time: [h(14, 15), h(16, 30)], cond: all(hearts('berto', 9), WET, near('springs.edge', 8)) },
    steps: [
      ...open({
        cam: S('springs.edge', 0, -8),
        actors: [cast('berto', S('springs.edge', -10, 0), 'up'), me(S('springs.edge', 30, 16), 'left')],
      }),
      say('berto', 'neutral', "\"O springs!\" No. \"O cold springs!\" No. Cold is too sad. \"O springs, temporarily lukewarm—\""),
      fx('leaves', S('springs.edge', -10, -10), { count: 6, color: [0.95, 0.92, 0.85] }), sfx('ui.page', S('springs.edge'), 0.8),
      emote('berto', 'exclaim', 0.8),
      say('berto', 'surprised', "My pages! The rain! Fetch them, dear heart, quick, before they're soup!"),
      walk('me', S('springs.edge', 6, 10), 'brisk'), pose('me', 'use', 0.6), sfx('item.pickup'),
      walk('me', S('springs.edge', -2, 6), 'walk'), face('me', 'left'),
      emote('me', 'question', 1.2),
      say('berto', 'neutral', "You've read them. Of course you have. They're wet, they're open, you have eyes."),
      say('berto', 'sad', "They're not lines. They're directions. \"Berto moves the ladder. Berto holds the moon on a stick.\""),
      wait(1),
      say('berto', 'sad', "I was never a famous actor, my friend. I was a stagehand. Twelve years in the dark at the side of the stage."),
      say('berto', 'neutral', "I went on once. The lead had the hiccups. I said nine lines and I fell over a bucket.", "{e:happy}Best night of my life."),
      ...choose('berto', 'sad', "Now you know. The great Berto Finch. Holder of the moon on a stick.", ["The moon still needs holding.", "I'd come and watch you fall over a bucket."], [
        [say('berto', 'sad', "...It does, doesn't it. Somebody has to hold it up or there's no night at all."), bond('berto', 60)],
        [say('berto', 'happy', "Ha! You would! You'd sit in the front row and laugh!"), bond('berto', 60)],
      ]),
      say('berto', 'neutral', "Don't tell Thessaly.", "...No. Tell her. Tell her. I'm tired of acting. Except on Thursdays."),
      ...close(1.2),
    ],
  }),
];
