/**
 * Lantern 3 — Stream (Sill, the Grey Heron). River, lake and paddy fish. Owner: storydata.
 * Pacing: spring pond/river set by week 2–3, summer and autumn water sets, a skill-gated "rare water" set.
 * Earliest relight Lanternfall Y1; the ferry then opens the far shore and deep water for winter.
 */
import type { RiteDef } from '@/core/schema';

export default [
  {
    id: 'stream',
    name: 'Lantern of Stream',
    warden: 'Sill, the Grey Heron',
    location: { map: 'mirror_tarn', spot: 'lantern_stream' },
    description: 'A tall, narrow pillar of grey stone on the Lip of the tarn, its foot splayed like a heron\'s toes, its hat a folded wing. '
      + 'Carved on the offering stone: Leave the middle open. Return the first.',
    offerings: [
      {
        id: 'snowmelt', name: 'Snowmelt in the Kettle',
        items: [{ id: 'blushing_bitterling', qty: 1 }, { id: 'pebble_loach', qty: 2 }, { id: 'rush_barb', qty: 1 }],
        reward: { type: 'item', id: 'loam_worms', qty: 20 },
      },
      {
        id: 'long_days_on_the_water', name: 'Long Days on the Water',
        items: [{ id: 'ferrywake_bream', qty: 1 }, { id: 'glowgill_minnow', qty: 1 }, { id: 'bankhopper', qty: 1 }, { id: 'tarn_perch', qty: 2 }],
        need: 3,
        reward: { type: 'item', id: 'hopper_bait', qty: 10 },
      },
      {
        id: 'return_the_first', name: 'Return the First',
        items: [{ id: 'dusk_smelt', qty: 1 }, { id: 'lanternfin_char', qty: 1 }, { id: 'moonscale_carp', qty: 1 }],
        reward: { type: 'money', amount: 500 },
      },
      {
        id: 'ankle_deep', name: 'Ankle-Deep',
        items: [{ id: 'duckweed_loach', qty: 1 }, { id: 'gilt_crucian', qty: 1 }, { tag: 'trap_catch', qty: 3 }],
        reward: { type: 'item', id: 'fish_trap', qty: 2 },
      },
      {
        id: 'stand_like_sill', name: 'Stand Like Sill',
        items: [{ id: 'veilfin', qty: 1 }, { id: 'thunderhead_eel', qty: 1 }, { id: 'mossback_newt', qty: 1 }, { id: 'whiskerjaw', qty: 1 }],
        need: 2,
        reward: { type: 'item', id: 'heron_quill_float', qty: 1 },
      },
    ],
    rewards: [{ type: 'money', amount: 1500 }, { type: 'item', id: 'sinker_dough', qty: 10 }],
    boon: 'The tarn goes still enough to hold the sky. The slow wrong current that sank the ferry is gone; Kesh can mend her and row '
      + 'you to the far shore and Heron Isle.',
    flag: 'rite.stream',
  },
] satisfies RiteDef[];
