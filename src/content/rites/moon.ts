/**
 * Lantern 9 — Moon (Hush, the Snow Owl). One rare thing from every domain, the year's turning, and the Firstflame
 * from floor 60. Needs the other eight lit. Owner: storydata.
 * Pacing: moonpetal is a winter crop (seeds from Sister Yew when the eighth lantern burns, quests `eight_lights` and
 * `tillys_cairn`) and the Firstflame needs the Delving Dream calmed: the finale lands on a Stillsnow, ideally the
 * Long Night Kindling of year 1 (strong) or year 2 (typical).
 */
import type { RiteDef } from '@/core/schema';

export default [
  {
    id: 'moon',
    name: 'Lantern of Moon',
    warden: 'Hush, the Snow Owl',
    location: { map: 'cloudgate', spot: 'lantern_moon' },
    description: 'The tallest of the nine, nine-sided, of pale near-white granite on the saddle of the Pass. Its heart is one block of mistglass '
      + 'the size of a barrel; its hat flares like an owl\'s spread wings. Each of the nine plinth steps names a lantern. '
      + 'Carved on the Kindling Stone: Last to sing, first to wake.',
    offerings: [
      {
        id: 'the_kindling', name: 'The Kindling',
        items: [{ id: 'firstflame', qty: 1 }, { id: 'warden_eye', qty: 1 }, { id: 'lamp_oil', qty: 2 }],
      },
      {
        id: 'the_years_turning', name: "The Year's Turning",
        items: [{ id: 'mistblossom_petal', qty: 1 }, { id: 'skybell_lily', qty: 1 }, { id: 'ember_leaf', qty: 1 }, { id: 'hushberry', qty: 1 }],
        reward: { type: 'money', amount: 500 },
      },
      {
        id: 'the_low_steps_remember', name: 'The Low Steps Remember',
        items: [{ id: 'wardenroot', qty: 1 }, { tag: 'tea', qty: 1, quality: 3 }, { tag: 'legendary', qty: 1 }],
        reward: { type: 'money', amount: 1000 },
      },
      {
        id: 'the_middle_steps_remember', name: 'The Middle Steps Remember',
        items: [{ id: 'veilbloom', qty: 1 }, { id: 'long_night_soup', qty: 1 }, { id: 'dreamstone', qty: 1 }],
        reward: { type: 'money', amount: 1000 },
      },
      {
        id: 'the_high_steps_remember', name: 'The High Steps Remember',
        items: [{ tag: 'deluxe', qty: 1 }, { id: 'lantern_paper_blue', qty: 1 }, { id: 'moonpetal', qty: 1 }],
        reward: { type: 'money', amount: 1000 },
      },
    ],
    rewards: [{ type: 'money', amount: 5000 }, { type: 'mail', id: 'finale_light_kept' }],
    boon: 'The light goes out through the cloud like a ring on water, and eight lights answer it from the steps below. The grey lifts from the '
      + 'whole mountain; the mist turns silver and gentle again, and Cloudgate opens to the sky.',
    flag: 'rite.moon',
    requires: ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft'],
  },
] satisfies RiteDef[];
