/**
 * Juniper "Juno" Thane — friendship scenes at 3, 6, 9 bonds (arc premises 2 "Gerald", 6 "The Jar", 8 "The Evidence").
 * Small expeditions. Voice: a visiting professor in rain boots; full names and honorifics; "the evidence suggests".
 */
import {
  DOW, WET, all, bond, cast, choose, close, emote, face, fx, h, hearts, leave, light, look, me, near, open, pan, pose,
  prop, S, say, scene, sfx, T, together, wait, walk, by,
} from './_kit';

export default [
  scene({
    id: 'village.juno.h3', kind: 'bond', npc: 'juno', bonds: 3, title: 'Gerald',
    when: { map: 'kettlewick', time: [h(6, 30), h(8, 40)], cond: all(hearts('juno', 3), WET, near('apothecary.herb_garden', 8)) },
    steps: [
      ...open({ cam: S('apothecary.herb_garden', 0, 4), actors: [cast('juno', S('apothecary.herb_garden'), 'down', { anim: 'sit' }), me(S('apothecary.herb_garden', 24, 20), 'left')] }),
      say('juno', 'neutral', "Good morning, {player}. Please don't step there. That's Gerald."),
      emote('me', 'question', 1),
      say('juno', 'neutral', "And that's Gerald. And under the mint, Gerald. Forty-one snails. All named Gerald.", "For efficiency."),
      walk('me', S('apothecary.herb_garden', 14, 8), 'slow'), face('me', 'left'), pose('me', 'sit'),
      say('juno', 'happy', "Look through the lens. Gently. Gerald is shy before breakfast."),
      sfx('splash.small', S('apothecary.herb_garden', 4, 4), 0.5), wait(0.8),
      say('juno', 'neutral', "A new one. Number forty-two. You found him, so you may name him."),
      ...choose('juno', 'neutral', "Choose carefully. It goes in the catalogue in ink.", ["Gerald.", "Professor Slime.", "Dawn."], [
        [say('juno', 'happy', "Gerald. Correct. You have a scientific mind."), bond('juno', 50)],
        [say('juno', 'neutral', "Professor Slime. Noted.", "{e:happy}...His full name is Professor Slime Gerald. Everyone's last name is Gerald."), bond('juno', 40)],
        [say('juno', 'neutral', "Dawn. That's lovely. It's going in as Dawn Gerald."), bond('juno', 40)],
      ]),
      cast('pim', S('apothecary.herb_garden', -60, 20), 'right'),
      walk('pim', S('apothecary.herb_garden', -24, 16), 'run'), sfx('splash.medium', S('apothecary.herb_garden', -24, 16)), fx('splash', S('apothecary.herb_garden', -24, 16), { count: 8 }),
      say('pim', 'happy', "PUDDLE DEPTH TEST! Knee deep! New record!"),
      say('juno', 'angry', "Pim Quince. You are standing in Gerald's lake."),
      say('pim', 'surprised', "...Sorry, Gerald."),
      ...close(),
    ],
  }),

  scene({
    id: 'village.juno.h6', kind: 'bond', npc: 'juno', bonds: 6, title: 'The Jar',
    when: { map: 'int.thane_house', time: [h(19, 45), h(20, 45)], cond: hearts('juno', 6) },
    steps: [
      ...open({
        cam: T(15, 6),
        look: 'night',
        actors: [cast('juno', S('bug.shelf', 0, 10), 'up'), me(S('entry'), 'up'), prop('moth', 'fx.weather.moth', S('bug.shelf', 0, -6), { alpha: 0.9, bob: 2, lit: false })],
      }),
      light('moth', S('bug.shelf', 0, -10), 30, [0.7, 0.95, 1], { flicker: 0.2, intensity: 0.8 }),
      say('juno', 'neutral', "Close the door. Quietly. Grandpa's downstairs reading about drains."),
      walk('me', S('bug.shelf', 18, 14), 'slow'), face('me', 'up'),
      say('juno', 'neutral', "Specimen two hundred and seven. Found by the bamboo, in mist. It glows.", "Moths do not glow, {player}. I have checked every book in the Archive. Master Dorian Ashgrove checked twice."),
      fx('glow_motes', S('bug.shelf', 0, -8), { count: 3 }), sfx('animal.moth', S('bug.shelf'), 0.5),
      say('juno', 'neutral', "The evidence suggests it is the child of Vesper. The Lantern Moth. The Warden."),
      face('juno', 'right'),
      say('juno', 'sad', "Please don't tell Grandpa.", "If it's a spirit, he'll want to do a rite. If it's a moth, he'll say let it go. Either way I lose it."),
      ...choose('juno', 'sad', "Will you tell him?", ["I won't tell.", "One day you might want to let it go yourself."], [
        [say('juno', 'happy', "Thank you. I'm writing that down as a promise. Witnessed by specimen two hundred and seven."), bond('juno', 60)],
        [say('juno', 'neutral', "...That's not a scientific statement.", "{e:sad}It's probably true, though. I'll review it."), bond('juno', 60)],
      ]),
      { do: 'say', speaker: 'Oriel (downstairs)', voice: 'voice.low', text: "Juno! Lamp out at half past!" },
      say('juno', 'happy', "Coming, Grandpa!", "{e:neutral}...It's twenty past. He's always early. It's his only flaw."),
      ...close(),
    ],
  }),

  scene({
    id: 'village.juno.h9', kind: 'bond', npc: 'juno', bonds: 9, title: 'The Evidence',
    when: { map: 'cedarhush', time: [h(7, 45), h(9, 30)], cond: all(hearts('juno', 9), { dayOfWeek: DOW.sat }, near('owl_tree.2', 9)) },
    steps: [
      ...open({
        cam: S('owl_tree', -40, 0),
        look: 'dawn',
        actors: [
          cast('hollis', S('owl_tree', -24, 6), 'right'), cast('juno', S('owl_tree', -48, 10), 'right'), me(S('owl_tree', -72, 14), 'right'),
          prop('owlet', 'wild.owlet', S('owl_tree', 0, -30), { anim: 'perch' }),
        ],
      }),
      sfx('bird.owl', S('owl_tree'), 0.6),
      say('hollis', 'neutral', "Still. Nest's up there. Two owlets. Mother's out."),
      wait(1.4),
      say('juno', 'neutral', "Ranger Hollis Marrow. Why do mother owls leave the nest?"),
      say('hollis', 'neutral', "To hunt. They come back."),
      wait(1),
      walk('hollis', S('owl_tree', -40, 60), 'slow', { wait: false }),
      say('hollis', 'neutral', "Checking the far box. Stay."),
      leave('hollis', 1.2),
      face('juno', 'right'),
      say('juno', 'neutral', "{player}. Can I ask you something unscientific."),
      say('juno', 'sad', "Do mothers always come back?"),
      ...choose('juno', 'sad', "You can say you don't know. That's allowed in science.", ["I don't know. But yours writes to you every month.", "Some take the long way round.", "Your grandpa came back for you. Every single day."], [
        [say('juno', 'neutral', "...Every month. Thirty-six letters. That's a lot of data.", "{e:happy}The evidence suggests she thinks about me. A lot."), bond('juno', 70)],
        [say('juno', 'neutral', "The long way round. Like Nessa's route when the bridge is out.", "{e:happy}It still gets there. It just gets there later."), bond('juno', 70)],
        [say('juno', 'surprised', "...He walks me to school by coincidence. Every day for three years.", "{e:happy}That's not a coincidence. That's a pattern."), bond('juno', 70)],
      ]),
      wait(0.6),
      sfx('bird.owl', S('owl_tree', -40, -40), 0.8), prop('mother', 'wild.owl', S('owl_tree', -80, -60), { anim: 'glide.right' }),
      walk('mother', S('owl_tree', -2, -32), 90, { anim: 'glide.right', then: 'perch' }),
      emote('juno', 'exclaim', 1),
      say('juno', 'happy', "She came back. Write it down. She came back."),
      wait(0.8), sfx('bird.owl', S('owl_tree'), 0.5, 1.4),
      say('juno', 'neutral', "Mother owl: one. Owlets: two. Returns: one. Sample size: small.", "{e:happy}I'm still counting it."),
      ...close(1.4),
    ],
  }),
];
