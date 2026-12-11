/**
 * The opening chain (main story) and a few early favours. Owner: quests agent. More quests: add files beside this.
 * Story flags used: `lantern.loam.found` (set by the quests system when a player walks near farm/lantern_loam).
 */
import type { QuestDef } from '@/core/schema';

export default [
  {
    id: 'grandmother_letter',
    title: "Grandmother's Letter",
    kind: 'main',
    description: 'Posy handed you the farm key and an envelope in Ottilie\'s square hand. It is waiting in the mailbox by the farmhouse door.',
    start: { year: 1 },
    objectives: [
      { type: 'event', event: 'mail:read', match: { mail: 'grandmother_letter' }, qty: 1, text: 'Read the letter in the mailbox' },
    ],
    rewards: [{ type: 'friendship', npc: 'posy', points: 50 }],
    // Two threads from the letter (integration, wave 4): the field and the neighbour run side by side, so a player who
    // clears and plants before visiting Posy is not ignored.
    next: ['meet_posy', 'first_radishes'],
  },
  {
    id: 'meet_posy',
    title: 'A Neighbour on the Switchback',
    kind: 'main',
    giver: 'posy',
    description: '"Posy knows everything I forgot to write down." Her crooked cottage sits halfway down the Switchback. She will want to look at you properly.',
    objectives: [
      { type: 'reach', map: 'int.wick_cottage', text: "Visit Posy's cottage" },
      { type: 'talk', npc: 'posy', text: 'Talk to Posy' },
    ],
    rewards: [{ type: 'friendship', npc: 'posy', points: 100 }, { type: 'mail', id: 'posy_welcome' }],
    next: ['village_intro', 'first_shipment'],
  },
  {
    id: 'first_radishes',
    title: 'The Lower Field',
    kind: 'main',
    giver: 'posy',
    description: '"The lower field is good. Start there." Pull the weeds, turn the soil and put radishes in. They come up fast, and fast is kind to beginners.',
    objectives: [
      { type: 'event', event: 'node:broken', qty: 5, text: 'Clear weeds and stones' },
      { type: 'event', event: 'crop:planted', match: { crop: 'radish' }, qty: 5, text: 'Plant radish seeds' },
      { type: 'event', event: 'crop:harvested', match: { crop: 'radish' }, qty: 3, text: 'Harvest your first radishes' },
    ],
    rewards: [{ type: 'money', amount: 100 }, { type: 'xp', skill: 'farming', amount: 25 }, { type: 'friendship', npc: 'posy', points: 50 }],
  },
  {
    id: 'first_shipment',
    title: 'Down the Mountain',
    kind: 'main',
    description: 'Whatever goes in the shipping crate by nightfall is sold by morning. Ottilie paid for her boots that way for sixty years.',
    objectives: [{ type: 'ship', qty: 1, text: 'Put something in the shipping crate' }],
    rewards: [{ type: 'money', amount: 60 }],
  },
  {
    id: 'village_intro',
    title: 'Faces in Kettlewick',
    kind: 'main',
    description: 'Up the Terrace Road, past the bridges, the village keeps its lanterns dark and its kettles hot. Go and be seen. People here like to know whose grandchild you are.',
    objectives: [
      { type: 'reach', map: 'kettlewick', text: 'Walk up to Kettlewick' },
      { type: 'event', event: 'npc:met', qty: 5, text: 'Introduce yourself to five villagers' },
    ],
    rewards: [{ type: 'money', amount: 150 }, { type: 'friendship', npc: 'oriel', points: 50 }],
    next: ['loam_lantern'],
  },
  {
    id: 'loam_lantern',
    title: 'The Dark Lantern',
    kind: 'main',
    giver: 'posy',
    description: '"You\'ll have heard the lanterns are dark. All nine, now." One of them stands on your own farm, cold since the winter Ottilie stopped climbing.',
    objectives: [{ type: 'flag', flag: 'lantern.loam.found', text: 'Find the Lantern of Loam on the farm' }],
    rewards: [{ type: 'flag', flag: 'story.loam_seen' }, { type: 'friendship', npc: 'posy', points: 50 }],
    next: ['first_rite'],
  },
  {
    id: 'first_rite',
    title: 'Someone Ought To',
    kind: 'main',
    giver: 'oriel',
    description: 'The offering stone under the Lantern of Loam asks for the farm\'s first harvests. Elder Oriel keeps the old words. He will pretend to be surprised you asked.',
    objectives: [
      { type: 'talk', npc: 'oriel', text: 'Ask Elder Oriel about the lanterns' },
      { type: 'event', event: 'rite:offered', match: { rite: 'loam' }, qty: 1, text: 'Make an offering at the Lantern of Loam' },
    ],
    rewards: [{ type: 'money', amount: 250 }, { type: 'friendship', npc: 'oriel', points: 100 }],
  },
  {
    id: 'odessa_leeks',
    title: 'Policy Is Policy',
    kind: 'side',
    giver: 'odessa',
    description: 'Odessa wants hollow leeks for the Pantry shelf. "Pim ate the last lot. I know it was Pim." They grow wild by paths and hedges in spring.',
    start: { quest: { id: 'village_intro', state: 'done' }, season: 'spring' },
    objectives: [{ type: 'deliver', item: 'hollow_leek', qty: 5, to: 'odessa' }],
    rewards: [{ type: 'money', amount: 150 }, { type: 'friendship', npc: 'odessa', points: 150 }],
  },
  {
    id: 'hale_cold_steel',
    title: 'Steel Likes Cold Mornings',
    kind: 'side',
    giver: 'hale',
    description: '"Copper. Five. Forge." That is the whole note. Copper turns up on the first floors of the Hollow Stair.',
    start: { all: [{ quest: { id: 'village_intro', state: 'done' } }, { custom: { id: 'quests.deepest', args: 1 } }] },
    objectives: [{ type: 'deliver', item: 'copper_ore', qty: 5, to: 'hale' }],
    rewards: [{ type: 'money', amount: 200 }, { type: 'friendship', npc: 'hale', points: 150 }],
  },
  {
    id: 'nessa_shortcut',
    title: "Nessa's Shortcut",
    kind: 'side',
    giver: 'nessa',
    description: 'Nessa has two notes that need hand delivery and only one pair of legs. One is for Odessa at the Pantry. One is for Posy, and it is "about you, probably".',
    start: { quest: { id: 'meet_posy', state: 'done' } },
    objectives: [
      { type: 'talk', npc: 'odessa', text: 'Hand Odessa her note' },
      { type: 'talk', npc: 'posy', text: 'Hand Posy her note' },
    ],
    rewards: [{ type: 'money', amount: 80 }, { type: 'friendship', npc: 'nessa', points: 150 }],
  },
  {
    id: 'posy_first_tea',
    title: 'Two Leaves and a Bud',
    kind: 'side',
    giver: 'posy',
    description: '"Two leaves and a bud. Not three. Three is greed." Grow the Kettlewick cuttings Posy tucked into her parcel, pick the first flush and bring her a handful to judge.',
    start: { quest: { id: 'first_radishes', state: 'done' } },
    objectives: [{ type: 'deliver', item: 'tea_leaf', qty: 5, to: 'posy', text: 'Bring Posy 5 Common Tea Leaves' }],
    rewards: [
      { type: 'friendship', npc: 'posy', points: 150 },
      { type: 'recipe', id: 'withering_rack' }, { type: 'recipe', id: 'rolling_table' },
      { type: 'recipe', id: 'oxidation_basket' }, { type: 'recipe', id: 'firing_pan' },
    ],
  },
] satisfies QuestDef[];
