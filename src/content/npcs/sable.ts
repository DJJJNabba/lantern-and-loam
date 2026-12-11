import type { NpcDef } from '@/core/schema';
import { plan, s, P, MIST, OFFSTAGE } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Sable)
 * love:    mistmote lichen, dewcap, a lit hand lantern, white tea from the upper terrace, anything Lune painted
 * like:    forage gathered in mist, rice cakes, snow herbs, river stones, incense, silence (giving nothing + 4 bonds of talk)
 * dislike: metal goods, cooked meat, loud colours
 * hate:    mirrors and polished things (she will not say why), relics taken from the Hollow Stair, being asked her name
 * Only giftable on mist days (she is offstage otherwise).
 */
export default {
  id: 'sable',
  name: 'Sable',
  fullName: 'Sable',
  role: 'Masked mist-reader',
  age: 'adult',
  birthday: { season: 'winter', day: 25 },
  home: { map: 'spirit_glade', spot: 'sable.hollow' },
  look: {
    body: 'slim',
    skin: 'skin2',
    hair: { style: 'hidden completely under a deep hood; a single silver-white strand escapes at the jaw', color: 'white' },
    face: ['full-face carved wooden mask, paper-white and mouthless, with nine small dots arched over the brow', 'two narrow eye slits that glow faintly spirit-blue in mist'],
    outfit: { top: 'layered mist-grey shawls over a long indigo under-robe', bottom: 'robe to the ankles, bare feet', colors: ['mist', 'indigo', 'spirit'] },
    hat: 'tall peaked hood (mist ramp)',
    accessories: ['string of tiny bells silenced with wax', 'a cord of mistglass slivers', 'one-holed reed flute'],
    notes: 'Tall and slim; she moves slowly and does not bob in her walk (a glide: reuse idle frames). Silhouette = tall peaked hood + mask + shawl trailing behind. The eye-slit glow is the ONLY emissive (spirit ramp) part. Portraits show only the mask: emotions read through tilt of the head and the eye-slit brightness. A late-story unmasked portrait is needed (Lune\'s face, six years older, sterner, same silver hair).',
  },
  bio: 'Nobody in Kettlewick knows where Sable lives or what is under the mask. She comes out of the mist on the grey mornings, gives her readings in the old set form ("The breath goes down. It is heavy on the Tarn."), speaks of the Wardens as if they were sleeping neighbours, and is gone when the sun burns through. She never says "I". Sister Yew sits with her on the shrine steps and does not ask questions. Ranger Hollis leaves bread at the mouth of the spirit path. On mist evenings she stands at the far end of the upper bridge and watches the lamplighter work.',
  traits: ['enigmatic', 'remorseful', 'gentle', 'watchful', 'formal', 'carries a vow'],
  relations: { lune: 'sister (secret)', yew: 'confidante', hollis: 'leaves her food', posy: 'avoids (would recognise her)', nessa: 'unknowing letter-keeper' },
  gifts: {
    love: ['mistmote_lichen', 'dewcap', 'veilbloom', 'white_tea', 'brewed_white_tea', 'lantern_paper_pink', 'lantern_paper_blue'],
    like: ['tag:weather.mist', 'rice_cakes', 'frostcress', 'hushberry', 'tag:spirit', 'incense', 'cedar_balm', 'mistblossom_petal', 'mist_sorrel'],
    dislike: ['category:bar', 'tag:metal', 'tag:grilled', 'lantern_paper_red'],
    hate: ['furn_mirror_wall', 'furn_mirror_stand', 'tag:relic'],
  },
  schedules: [
    // Not in the valley on clear days. See README: map 'offstage' = hidden, not simulated.
    plan('away', undefined, P.base, [
      s('6:00', OFFSTAGE, 'away', 'down', 'absent'),
    ]),
    // Mist days. The spirit paths only part once the Grove lantern burns (`rite.grove`, orchestrator decision): until
    // then Sable steps out of the glade at dawn (its exit is always open) and at nine fades into the mist at the path's
    // end instead of walking back through a veil nobody can pass.
    plan('mist', MIST, P.special, [
      s('6:00', 'spirit_glade', 'sable_seat', 'down', 'read_mist'),
      s('7:30', 'cedarhush', 'spirit_path.end', 'up', 'stand'),
      s('8:30', 'shrine_ruins', 'shrine.steps.2', 'down', 'sit'),
      s('11:30', 'terrace_road', 'shrine.roadside.2', 'up', 'read_mist'),
      s('14:00', 'mirror_tarn', 'waterfall.ledge', 'down', 'read_mist'),
      s('16:30', 'whisperstalk', 'hush_hole', 'down', 'sit'),
      s('18:00', 'kettlewick', 'bridge.upper.end', 'left', 'watch'),
      s('19:45', 'cedarhush', 'spirit_path.end', 'up', 'stand'),
      s('21:00', OFFSTAGE, 'away', 'down', 'absent'),
    ]),
    plan('mist_grove', { all: [MIST, { flag: 'rite.grove' }] }, P.special + 5, [
      s('6:00', 'spirit_glade', 'sable_seat', 'down', 'read_mist'),
      s('7:30', 'cedarhush', 'spirit_path.end', 'up', 'stand'),
      s('8:30', 'shrine_ruins', 'shrine.steps.2', 'down', 'sit'),
      s('11:30', 'terrace_road', 'shrine.roadside.2', 'up', 'read_mist'),
      s('14:00', 'mirror_tarn', 'waterfall.ledge', 'down', 'read_mist'),
      s('16:30', 'whisperstalk', 'hush_hole', 'down', 'sit'),
      s('18:00', 'kettlewick', 'bridge.upper.end', 'left', 'watch'),
      s('19:45', 'cedarhush', 'spirit_path.end', 'up', 'stand'),
      s('21:00', 'spirit_glade', 'sable.hollow', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
