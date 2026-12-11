/**
 * Ambient vignettes — 15–30 s slices of village life that play when the player happens by. Repeatable at most once
 * a week each (`once: false` + the `scenes.rest` condition), low priority, no outcomes at all. The player is a
 * bystander: no clone, no choices; real villagers are swapped for local clones only while it plays.
 */
import type { Condition } from '@/core/schema';
import {
  DOW, DRY, WET, all, by, cast, emote, face, fx, h, light, near, open, pose, prop, rested, S, say, scene, sfx, stroll,
  together, wait, walk, type Step, type VillageScene,
} from './_kit';

/** Light framing for a vignette: a quick cut in, a short beat out. */
const cut = (cam: ReturnType<typeof S>, actors: Step[]): Step[] => [
  { do: 'fade', to: 'black', s: 0.3 }, ...actors, { do: 'camera', pan: cam, s: 0 }, { do: 'fade', to: 'clear', s: 0.5 },
];
const out: Step[] = [wait(0.6), { do: 'fade', to: 'black', s: 0.5 }];

function vignette(id: string, title: string, map: string, time: [number, number], spot: string, extra: Condition[], steps: Step[]): VillageScene {
  const full = `village.ambient.${id}`;
  return scene({
    id: full, kind: 'ambient', title,
    when: { map, time, once: false, priority: -10, cond: all(near(spot, 6), rested(full, 7), ...extra) },
    steps,
  });
}

export default [
  vignette('stellan_court', 'Stellan holds court at the bench', 'kettlewick', [h(9), h(12)], 'square.bench.1', [DRY], [
    ...cut(S('square.bench.1', 0, 6), [cast('stellan', S('square.bench.1'), 'down', { anim: 'sit' }), cast('pim', S('square.bench.1', 26, 18), 'left')]),
    say('stellan', 'neutral', "...and that, boy, is why you never trust a wall that leans to the left. Leans to the left, lies to the left."),
    say('pim', 'neutral', "Can I hold your cane? Just hold it."),
    say('stellan', 'neutral', "You may admire it from a distance of one cane."),
    walk('pim', S('square.bench.1', 16, 14), 'slow'), emote('stellan', 'exclaim', 0.8),
    say('stellan', 'happy', "Ha! Closer than one cane. Good footings, that boy. Terrible morals."),
    ...out,
  ]),

  vignette('yew_chess', 'Yew loses to Tobin (Chess After Noon)', 'shrine_ruins', [h(13), h(16, 30)], 'stone_table', [{ dayOfWeek: DOW.fri }], [
    ...cut(S('stone_table', 14, 0), [cast('yew', S('stone_table'), 'right', { anim: 'sit' }), cast('tobin', S('stone_table.2'), 'left', { anim: 'sit' })]),
    sfx('item.place', S('stone_table', 14), 0.5), wait(0.6),
    say('yew', 'happy', "Queen to the middle. I want to see what she does there."),
    sfx('item.place', S('stone_table', 14), 0.5),
    say('tobin', 'happy', "She gets taken, Mum. She gets taken every Friday."),
    emote('yew', 'exclaim', 1),
    say('yew', 'surprised', "Oh! So she does.", "{e:happy}Again. Set them up. She'll do something different this time. She never does."),
    ...out,
  ]),

  vignette('berto_chairs', 'Berto rehearses a speech to empty chairs', 'int.inn', [h(9, 30), h(11, 30)], 'stage', [], [
    ...cut(S('stage', 30, -6), [cast('berto', S('stage', 0, -4), 'down')]),
    say('berto', 'neutral', "Friends! Neighbours! Chairs. You, in the second row, with the wobbly leg. Yes. You."),
    pose('berto', 'cheer', 1.2),
    say('berto', 'neutral', "\"When the springs run hot again, the steward lays down his broom—\" too sad. \"Lays down his broom, and picks up a towel!\""),
    sfx('festival.clap', undefined, 0.2), wait(0.4),
    say('berto', 'happy', "Thank you, chair. You're very kind. You've always been my favourite chair."),
    ...out,
  ]),

  vignette('noodle_bicker', 'Maribel and Odessa bicker over the noodles', 'kettlewick', [h(12), h(14)], 'square.noodle_stall', [DRY, { not: { dayOfWeek: DOW.sun } }], [
    ...cut(S('square.noodle_stall', 0, 18), [cast('maribel', S('square.noodle_stall'), 'down'), cast('odessa', S('square.noodle_stool.2'), 'up', { anim: 'sit' })]),
    sfx('cook.stir', S('square.noodle_stall'), 0.6), fx('steam', S('square.noodle_stall', 0, -10), { count: 5 }),
    say('odessa', 'neutral', "Too much salt. Right. Three pinches. I watched. Policy is two."),
    say('maribel', 'happy', "Your policy is two, Mum. My broth's policy is three and a little bit."),
    say('odessa', 'neutral', "Little bit isn't a measurement."),
    say('maribel', 'happy', "It is in noodles. Eat. You've had two bowls. You're glaring at the second one with love."),
    ...out,
  ]),

  vignette('nessa_pim_race', 'Nessa races Pim across the square', 'kettlewick', [h(15, 30), h(17, 30)], 'square.center', [DRY], [
    ...cut(S('square.center', -20, 0), [cast('nessa', S('square.center', -70, 0), 'right'), cast('pim', S('square.center', -60, 10), 'right')]),
    say('pim', 'happy', "To the crane and back! Ready! Steady! I'M ALREADY GOING!"),
    together(walk('pim', S('crane', 0, 10), 'run'), [wait(0.6), walk('nessa', S('crane', 10, 6), 'run')]),
    together(walk('pim', S('square.center', -60, 10), 'run'), walk('nessa', S('square.center', -64, 0), 'run')),
    say('nessa', 'happy', "Hundred and forty steps. You cheated and you still lost by four. That's talent."),
    say('pim', 'angry', "REMATCH."),
    say('nessa', 'neutral', "Rematch Saturday. I'll give you a head start of a hundred steps. You'll still lose. Gotta go."),
    ...out,
  ]),

  vignette('hollis_owlet', 'Hollis feeds an owlet', 'cedarhush', [h(6), h(7, 30)], 'ranger_cabin.porch', [DRY], [
    ...cut(S('ranger_cabin.porch', 0, 10), [cast('hollis', S('ranger_cabin.porch'), 'down'), prop('owlet', 'wild.owlet', S('ranger_cabin.porch', 14, -2), { anim: 'perch' })]),
    sfx('bird.owl', S('ranger_cabin.porch'), 0.4, 1.3),
    pose('hollis', 'use', 0.8), wait(0.6), pose('owlet', 'turn', 1),
    say('hollis', 'neutral', "Slow. Chew it. Nobody's taking it."),
    wait(1), pose('hollis', 'use', 0.8), fx('feathers', S('ranger_cabin.porch', 14, -6), { count: 2 }),
    say('hollis', 'happy', "...Good."),
    wait(0.8), pose('owlet', 'turn', 1), sfx('bird.owl', S('ranger_cabin.porch', 14, -2), 0.3, 1.5),
    say('hollis', 'neutral', "Two more weeks. Then the tree. Then you're on your own.", "...Not yet, though."),
    ...out,
  ]),

  vignette('bram_goats', 'Bram sings the goats in at dusk', 'high_pasture', [h(18, 15), h(19, 45)], 'goat.fold', [DRY], [
    ...cut(S('goat.fold', 0, 10), [
      cast('bram', S('goat.fold', -10, 16), 'up'),
      prop('g1', 'animal.goat', S('goat.fold', 30, -6), { anim: 'idle.left' }), prop('g2', 'animal.goat.v2', S('goat.fold', -30, -10), { anim: 'eat' }),
      prop('g3', 'animal.goat.v3', S('goat.fold', 50, 20), { anim: 'walk.left' }),
    ]),
    emote('bram', 'music', 3, false), fx('notes', S('goat.fold', -10, -14), { count: 4 }),
    { do: 'say', npc: 'bram', emotion: 'happy', voice: 'voice.warm', text: "(sings) Marigold, Thistle, the General, come— / the sky's gone to plum and the day's nearly done." },
    walk('g3', S('goat.fold', 14, 4), 24, { anim: 'walk.left', then: 'idle.left' }), sfx('animal.goat', S('goat.fold'), 0.5),
    { do: 'say', npc: 'bram', emotion: 'happy', voice: 'voice.warm', text: "(sings, softer) ...and the stars come out, and the bells go still, / and the forty sleep on the shoulder of the hill." },
    say('bram', 'happy', "...Thirty-nine. Forty. Good. All of you. Goodnight."),
    ...out,
  ]),

  vignette('porch_tales', 'Garrick tells, Hale corrects', 'hollow_stair', [h(18, 30), h(21, 30)], 'lodge.porch.chair', [DRY], [
    ...cut(S('lodge.porch.chair', 20, 6), [cast('garrick', S('lodge.porch.chair'), 'right', { anim: 'sit' }), cast('hale', S('lodge.porch.chair', 30, 14), 'left', { anim: 'sit' })]),
    light('helmet', S('lodge.porch.chair', 0, -24), 40, [1, 0.78, 0.42], { flicker: 0.12 }),
    say('garrick', 'neutral', "...so the mole, big as a cart, looks at me, and I look at it—"),
    say('hale', 'neutral', "Badger."),
    say('garrick', 'neutral', "—the BADGER, big as a cart—"),
    say('hale', 'neutral', "Wheelbarrow."),
    say('garrick', 'happy', "Hale Hask, you are a curse on the art of storytelling."),
    say('hale', 'happy', "Hrm."),
    ...out,
  ]),

  vignette('anselm_brags', 'Anselm brags about rice in the square', 'kettlewick', [h(12), h(13, 30)], 'square.center.3', [{ dayOfWeek: [DOW.mon, DOW.thu] }], [
    ...cut(S('square.center.3', 10, 0), [cast('anselm', S('square.center.3'), 'right'), cast('stellan', S('square.center.3', 30, -8), 'left')]),
    say('anselm', 'happy', "Nine sacks! Nine! Fattest grain on the mountain! The crowd goes wild!"),
    say('stellan', 'neutral', "Your dyke's got bad footings."),
    say('anselm', 'sad', "...Ilka fixed it."),
    say('stellan', 'happy', "Then it's got good footings. Nine sacks. Well done, lad."),
    pose('anselm', 'cheer', 1.2),
    ...out,
  ]),

  vignette('thessaly_rain', 'Thessaly shouts prices at the rain', 'kettlewick', [h(8), h(12, 30)], 'fishmonger.stall', [WET, { not: { dayOfWeek: DOW.thu } }], [
    ...cut(S('fishmonger.stall', 0, 10), [cast('thessaly', S('fishmonger.stall'), 'down')]),
    fx('splash', S('fishmonger.stall', 0, 20), { count: 4 }),
    say('thessaly', 'happy', "PERCH! Fresh as gossip! Two chimes! Rain-washed, no extra charge!"),
    wait(0.8),
    say('thessaly', 'happy', "You hear that, sky? Two chimes! Grey skies, silver fish! Best salesman I've got and you don't even take a cut!"),
    sfx('weather.thunder', undefined, 0.3), wait(0.6),
    say('thessaly', 'angry', "And YOU can stop that. Thunder scares the eels."),
    ...out,
  ]),

  vignette('snowball_war', 'Juno beats Pim at snowballs (on tactics)', 'kettlewick', [h(7, 45), h(8, 50)], 'square.center', [{ weather: 'snow' }, { dayOfWeek: [0, 1, 2, 3, 4] }], [
    ...cut(S('square.center', -20, 6), [cast('pim', S('square.center', -50, 10), 'right'), cast('juno', S('square.center', 10, 4), 'left')]),
    say('pim', 'happy', "CHAAARGE!"),
    walk('pim', S('square.center', -16, 8), 'run'),
    pose('juno', 'use', 0.5), fx('snow_puff', S('square.center', -16, -6), { count: 8 }), sfx('step.snow', S('square.center', -16), 1),
    pose('pim', 'hurt', 0.8),
    say('juno', 'neutral', "Flanking manoeuvre. I built the wall last night. The evidence suggests you never check the wall."),
    say('pim', 'sad', "...Best of fifty."),
    say('juno', 'happy', "Best of fifty is acceptable. I have forty-nine walls."),
    ...out,
  ]),

  vignette('teahouse_feud', 'Posy criticises; Ysolde does not rise to it', 'int.teahouse', [h(10), h(11, 30)], 'table.1', [{ not: { dayOfWeek: DOW.mon } }], [
    ...cut(S('table.1', -16, -6), [cast('posy', S('table.1'), 'left', { anim: 'sit' }), cast('ysolde', S('counter', 0, 8), 'right')]),
    sfx('item.drink', S('table.1'), 0.5),
    say('posy', 'neutral', "Bit bitter. Bit early. Bit lowland."),
    say('ysolde', 'neutral', "It is the same leaf you drank yesterday and praised."),
    say('posy', 'happy', "Yesterday I was in a good mood."),
    say('ysolde', 'neutral', "Then one will brew it worse tomorrow, Posy Wick, so that you may enjoy complaining properly."),
    emote('posy', 'happy', 1),
    ...out,
  ]),
];
