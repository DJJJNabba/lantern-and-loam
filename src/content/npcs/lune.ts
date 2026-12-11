import type { NpcDef } from '@/core/schema';
import { plan, s, P, SAT, SUN, WET, MIST, SNOW } from './_util';

/*
 * GIFT TASTES (item ids pending — see docs/design/cast.md §Lune)
 * love:    lamp oil / beeswax of fine quality, pigments (any mineral used for paint: cinnabar, azurite-like gems), a
 *          crafted lantern of a colour she hasn't got, glowing forage (mistmote lichen, firefly jar), moon cakes
 * like:    paper, silk, night-blooming flowers, sweet tea, chestnuts, moths' favourite flowers
 * dislike: anything that must be eaten at breakfast (she sleeps through it), loud food (crackers), salt fish
 * hate:    broken lantern glass, soot-black slag, being woken (gifts given before 14:00 count one taste lower)
 */
export default {
  id: 'lune',
  name: 'Lune',
  fullName: 'Lune Tarrow',
  role: 'Lamplighter and lantern painter',
  age: 'adult',
  birthday: { season: 'winter', day: 2 },
  romanceable: true,
  home: { map: 'int.lamp_loft', spot: 'lune.bed' },
  look: {
    body: 'average',
    skin: 'skin2',
    hair: { style: 'long loose waves past the shoulders, prematurely silver-white', color: 'white' },
    face: ['sleepy half-lidded eyes', 'paint smudge on the jaw (changes colour daily)', 'faint dark circles'],
    outfit: { top: 'long hooded indigo coat with amber-painted moths and lanterns along the hem', bottom: 'plum leggings, soft felt boots', colors: ['indigo', 'amber', 'plum'] },
    hat: 'deep indigo hood, usually down by day, up at night',
    accessories: ['lighting pole taller than her with a hook and a tiny live flame (amber, emissive)', 'oil can on a strap'],
    notes: 'Average build, drifting walk. Silhouette = the long lighting pole + the hood. The pole\'s flame uses the emissive amber ramp so she is a moving light at dusk. The painted moths on her hem should read even at 24x32 (2-3 amber pixels). Neutral portrait: dreamy, looking slightly up. Sad: hood up, eyes down.',
  },
  bio: 'Lune Tarrow wakes at two in the afternoon, paints lantern paper until the light goes amber, and then walks her round, lighting every lantern in Kettlewick one by one while the village has its supper. She talks to the lanterns, names their flames and can tell you which wick will gutter tonight. She paints faces on the paper of the people who have left the mountain so that their light still walks the streets. Her parents went down to the lowlands years ago; her older sister went somewhere further, and Lune has kept the Switchback head post lit every single night since, in case she ever comes back.',
  traits: ['dreamy', 'nocturnal', 'meticulous with fire', 'gentle', 'lonely', 'quietly brave'],
  relations: { tobin: 'best friend', nessa: 'close friend', linnet: 'night-sky friend', yew: 'friend', sable: 'unknown sister', posy: 'knew her sister' },
  gifts: {
    love: ['lamp_oil', 'ochre_nodule', 'prism_dust', 'lantern_paper_blue', 'mistmote_lichen', 'ember_firefly', 'nine_dot_honey_cakes'],
    like: ['bark_paper', 'tag:silk', 'tag:lantern', 'jasmine', 'glimmerfern', 'glimmerfern_night_tea', 'brewed_jasmine_green_tea', 'wild_chestnut', 'sweet_chestnut', 'tallow_candle', 'wick_dust'],
    dislike: ['tag:breakfast', 'rice_crackers', 'sesame_brittle', 'hung_smelt'],
    hate: ['slag_bead', 'soggy_lantern_paper', 'gloom_essence'],
  },
  schedules: [
    plan('default', undefined, P.base, [
      s('6:00', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
      s('14:00', 'int.lamp_loft', 'paint.table', 'up', 'paint'),
      s('18:00', 'int.lamp_loft', 'oil.store', 'up', 'fill_oil'),
      s('18:45', 'kettlewick', 'lantern.post.1', 'up', 'light_lanterns'),
      s('19:10', 'kettlewick', 'lantern.post.2', 'up', 'light_lanterns'),
      s('19:35', 'kettlewick', 'lantern.post.3', 'up', 'light_lanterns'),
      s('20:00', 'terrace_road', 'switchback.lantern', 'down', 'light_lanterns'),
      s('21:30', 'kettlewick', 'lamp_loft.roof', 'up', 'sit'),
      s('25:30', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
    ]),
    // Summer dusk comes late: her round starts after eight.
    plan('summer', { season: 'summer' }, P.season, [
      s('6:00', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
      s('14:30', 'int.lamp_loft', 'paint.table', 'up', 'paint'),
      s('18:30', 'kettlewick', 'river.bank.east', 'down', 'watch'),
      s('19:30', 'kettlewick', 'lantern.post.1', 'up', 'light_lanterns'),
      s('19:55', 'kettlewick', 'lantern.post.2', 'up', 'light_lanterns'),
      s('20:20', 'kettlewick', 'lantern.post.3', 'up', 'light_lanterns'),
      s('20:45', 'terrace_road', 'switchback.lantern', 'down', 'light_lanterns'),
      s('22:00', 'kettlewick', 'lamp_loft.roof', 'up', 'sit'),
      s('25:30', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
    ]),
    // Winter dusk comes early; she starts before five and spends the night painting by the window.
    plan('winter', { season: 'winter' }, P.season, [
      s('6:00', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
      s('13:00', 'int.lamp_loft', 'paint.table', 'up', 'paint'),
      s('16:30', 'int.lamp_loft', 'oil.store', 'up', 'fill_oil'),
      s('17:00', 'kettlewick', 'lantern.post.1', 'up', 'light_lanterns'),
      s('17:25', 'kettlewick', 'lantern.post.2', 'up', 'light_lanterns'),
      s('17:50', 'kettlewick', 'lantern.post.3', 'up', 'light_lanterns'),
      s('18:15', 'terrace_road', 'switchback.lantern', 'down', 'light_lanterns'),
      s('19:30', 'int.lamp_loft', 'window.seat', 'up', 'paint'),
      s('25:00', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
    ]),
    // Saturday afternoons with Nessa, swapping news from the road for news from the roofs.
    plan('saturday', { dayOfWeek: SAT, season: ['spring', 'autumn'] }, P.day, [
      s('6:00', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
      s('14:00', 'int.courier_loft', 'window', 'up', 'chat'),
      s('17:00', 'int.lamp_loft', 'oil.store', 'up', 'fill_oil'),
      s('18:45', 'kettlewick', 'lantern.post.1', 'up', 'light_lanterns'),
      s('19:10', 'kettlewick', 'lantern.post.2', 'up', 'light_lanterns'),
      s('19:35', 'kettlewick', 'lantern.post.3', 'up', 'light_lanterns'),
      s('20:00', 'terrace_road', 'switchback.lantern', 'down', 'light_lanterns'),
      s('21:30', 'kettlewick', 'bridge.middle', 'down', 'sit'),
      s('25:30', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
    ]),
    // Sunday: Sister Yew blesses her oil at the shrine, and she paints the inscription wall at sunset.
    plan('sunday', { dayOfWeek: SUN, season: ['spring', 'autumn'] }, P.day, [
      s('6:00', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
      s('14:00', 'shrine_ruins', 'shrine.steps.2', 'up', 'chat'),
      s('16:00', 'shrine_ruins', 'ruins.hall', 'up', 'paint'),
      s('18:45', 'kettlewick', 'lantern.post.1', 'up', 'light_lanterns'),
      s('19:10', 'kettlewick', 'lantern.post.2', 'up', 'light_lanterns'),
      s('19:35', 'kettlewick', 'lantern.post.3', 'up', 'light_lanterns'),
      s('20:00', 'terrace_road', 'switchback.lantern', 'down', 'light_lanterns'),
      s('21:30', 'kettlewick', 'lamp_loft.roof', 'up', 'sit'),
      s('25:30', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
    ]),
    // Mist: lanterns matter most. She starts early and lingers on the upper bridge, staring into the fog.
    plan('mist', MIST, P.weather, [
      s('6:00', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
      s('13:30', 'int.lamp_loft', 'paint.table', 'up', 'paint'),
      s('17:00', 'kettlewick', 'lantern.post.1', 'up', 'light_lanterns'),
      s('17:30', 'kettlewick', 'lantern.post.2', 'up', 'light_lanterns'),
      s('18:00', 'kettlewick', 'lantern.post.3', 'up', 'light_lanterns'),
      s('18:30', 'terrace_road', 'switchback.lantern', 'down', 'light_lanterns'),
      s('20:00', 'kettlewick', 'bridge.upper.2', 'up', 'watch'),
      s('23:00', 'kettlewick', 'lamp_loft.roof', 'up', 'sit'),
      s('25:30', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
    ]),
    plan('rain', WET, P.weather, [
      s('6:00', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
      s('14:00', 'int.lamp_loft', 'paint.table', 'up', 'paint'),
      s('18:00', 'kettlewick', 'lantern.post.1', 'up', 'light_lanterns'),
      s('18:25', 'kettlewick', 'lantern.post.2', 'up', 'light_lanterns'),
      s('18:50', 'kettlewick', 'lantern.post.3', 'up', 'light_lanterns'),
      s('19:15', 'terrace_road', 'switchback.lantern', 'down', 'light_lanterns'),
      s('20:30', 'int.lamp_loft', 'window.seat', 'up', 'paint'),
      s('25:00', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
    ]),
    plan('snow', SNOW, P.weather, [
      s('6:00', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
      s('13:00', 'int.lamp_loft', 'paint.table', 'up', 'paint'),
      s('16:30', 'kettlewick', 'lantern.post.1', 'up', 'light_lanterns'),
      s('17:00', 'kettlewick', 'lantern.post.2', 'up', 'light_lanterns'),
      s('17:30', 'kettlewick', 'lantern.post.3', 'up', 'light_lanterns'),
      s('18:00', 'terrace_road', 'switchback.lantern', 'down', 'light_lanterns'),
      s('19:30', 'int.lamp_loft', 'window.seat', 'up', 'paint'),
      s('25:00', 'int.lamp_loft', 'lune.bed', 'down', 'sleep'),
    ]),
  ],
} satisfies NpcDef;
