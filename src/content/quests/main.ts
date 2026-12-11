/**
 * The main line after the starter chain (src/content/quests/starter.ts): the Nine Lanterns, act by act.
 * Owner: storydata. Story bible, act table, flags and graph: docs/design/story.md.
 *
 * Acts: I Arriving (starter + tea_chest) · II The First Light (Loam) · III The Village Wakes (lanterns 2-5,
 * Lanternfall) · IV The Deep Stair (Stone, floors 31-60, the Firstflame) · V The Long Night (eight lights, the
 * Keeping Words, Tilly's Cairn) · VI The Ninth Lantern on Cloudgate (Moon, epilogue).
 * The eight lantern quests are guidance only: the rites system owns the lanterns; each quest completes on `rite.<id>`.
 */
import type { QuestDef } from '@/core/schema';

const done = (id: string) => ({ quest: { id, state: 'done' as const } });

export default [
  // ------------------------------------------------------------------ Act I — Arriving
  {
    id: 'tea_chest',
    title: 'The Key in the Toad',
    kind: 'main',
    description: '"P.S. The key to the tea chest is in the toad." There is a stone toad squatting by the farmhouse door. Its jaw looks loose.',
    start: done('meet_posy'),
    objectives: [
      { type: 'reach', map: 'farm', spot: 'stone_toad', text: 'Look inside the stone toad by the door' },
      { type: 'reach', map: 'int.farmhouse', spot: 'tea_chest', text: "Open Ottilie's tea chest" },
    ],
    rewards: [{ type: 'mail', id: 'ottilie_tea_chest' }, { type: 'flag', flag: 'story.tea_chest' }, { type: 'friendship', npc: 'posy', points: 30 }],
    next: ['lark_ribbon_find'],
  },

  // ------------------------------------------------------------------ Act II — The First Light
  {
    id: 'the_eight_more',
    title: 'Nine for the Nine',
    kind: 'main',
    giver: 'oriel',
    description: 'Elder Oriel says there is a ring of nine small lanterns round the crane in the square, one for each great one, and that every one of them is cold. "Go and count them. Not aloud, after dark. Then ask Sister Yew what the Ledger says."',
    start: done('first_rite'),
    objectives: [
      { type: 'reach', map: 'kettlewick', spot: 'ninefold_ring', text: 'Visit the Ninefold Ring in the square' },
      { type: 'talk', npc: 'yew', text: 'Ask Sister Yew about the Lantern Ledger' },
    ],
    rewards: [{ type: 'flag', flag: 'story.ledger_read' }, { type: 'friendship', npc: 'yew', points: 100 }, { type: 'money', amount: 150 }],
    next: ['leaf_lantern', 'stream_lantern', 'grove_lantern', 'hearth_lantern', 'stone_lantern', 'herd_lantern', 'craft_lantern', 'halfway_up', 'eight_lights'],
  },
  {
    id: 'loam_relit',
    title: 'Sleep in the Ninth Furrow',
    kind: 'main',
    giver: 'posy',
    description: 'The Lantern of Loam wants a whole year of your farm: spring rows, summer rows, what the frost spares, the toad\'s bed under snow, and something grown with care. "Brumble\'s in no hurry," says Posy, "and neither is spring."',
    start: done('first_rite'),
    objectives: [{ type: 'flag', flag: 'rite.loam', text: 'Complete every offering and relight the Lantern of Loam' }],
    rewards: [{ type: 'mail', id: 'ottilie_duck_letter' }, { type: 'friendship', npc: 'posy', points: 150 }, { type: 'flag', flag: 'story.act2' }],
    next: ['yew_first_whisper'],
  },
  {
    id: 'yew_first_whisper',
    title: 'Twenty Years of Silence',
    kind: 'main',
    giver: 'yew',
    description: 'Lune says Sister Yew was on the shrine steps at dawn with her hands over her face. Nobody has asked her why. Someone should, gently.',
    objectives: [{ type: 'talk', npc: 'yew', text: 'Sit with Sister Yew' }],
    rewards: [{ type: 'friendship', npc: 'yew', points: 200 }, { type: 'flag', flag: 'story.yew_heard' }],
  },

  // ------------------------------------------------------------------ Act III — The Village Wakes
  {
    id: 'leaf_lantern',
    title: "Leave Pekoe's Leaf",
    kind: 'main',
    giver: 'posy',
    description: 'The Lantern of Leaf stands among the Mother Bushes on the Switchback. Posy kept it until her hip gave out in 1191 and has never forgiven herself. She will not say so. She will say your leaf is too coarse.',
    objectives: [{ type: 'flag', flag: 'rite.leaf', text: 'Relight the Lantern of Leaf' }],
    rewards: [{ type: 'friendship', npc: 'posy', points: 250 }, { type: 'friendship', npc: 'wren', points: 150 }, { type: 'friendship', npc: 'ysolde', points: 150 }],
  },
  {
    id: 'stream_lantern',
    title: 'Leave the Middle Open',
    kind: 'main',
    giver: 'kesh',
    description: 'The Lantern of Stream stands on the Lip of Mirror Tarn. Kesh slips his first fish of each season back without a word. "The Orlos kept it six hundred years," Thessaly says. "Then Corwin went down to Ostry. Nobody blames him. Kesh does."',
    objectives: [{ type: 'flag', flag: 'rite.stream', text: 'Relight the Lantern of Stream' }],
    rewards: [{ type: 'friendship', npc: 'kesh', points: 250 }, { type: 'friendship', npc: 'thessaly', points: 150 }],
  },
  {
    id: 'grove_lantern',
    title: 'The Long Way',
    kind: 'main',
    giver: 'hollis',
    description: 'The Lantern of Grove is half-eaten by the roots of the Listening Cedar. Someone keeps the carved fox\'s eyes clean. Hollis will not say it is her. "Take one of three," she says. "Walk slow."',
    objectives: [{ type: 'flag', flag: 'rite.grove', text: 'Relight the Lantern of Grove' }],
    rewards: [{ type: 'friendship', npc: 'hollis', points: 250 }, { type: 'friendship', npc: 'sorrel', points: 100 }],
  },
  {
    id: 'hearth_lantern',
    title: 'A Spare Bowl',
    kind: 'main',
    giver: 'berto',
    description: 'Steamrest went cold two winters after its lantern did. Berto keeps a spare bowl at every inn table anyway. "Oben never eats alone," he says, very grandly, and then, less grandly, "Nor do I, if I can help it."',
    objectives: [{ type: 'flag', flag: 'rite.hearth', text: 'Relight the Lantern of Hearth' }],
    rewards: [{ type: 'friendship', npc: 'berto', points: 250 }, { type: 'friendship', npc: 'maribel', points: 100 }],
  },
  {
    id: 'halfway_up',
    title: 'Halfway Up the Mountain',
    kind: 'main',
    description: 'Four lights would be more than the village has seen since Ottilie was young. Posy says there is a last almanac on the shelf that Tilly asked her not to open "until there\'s something worth reading it for".',
    objectives: [{ type: 'event', event: 'rite:relit', qty: 4, text: 'Relight four of the great lanterns' }],
    rewards: [{ type: 'mail', id: 'ottilie_almanac_last' }, { type: 'friendship', npc: 'posy', points: 100 }, { type: 'flag', flag: 'story.four_lights' }],
  },
  {
    id: 'lanternfall_y1',
    title: 'Carry It Down',
    kind: 'main',
    giver: 'oriel',
    description: 'On the last night of Lanternfall every household floats a paper lantern down the Kettle, and the reeve reads the year\'s Ledger aloud. Oriel has been rehearsing something that is not in the Ledger. He looks as though he has not slept.',
    start: { all: [{ year: 1 }, { season: 'autumn' }, { day: [21, 28] }, done('first_rite')] },
    objectives: [
      { type: 'event', event: 'festival:start', match: { festival: 'lanternfall' }, qty: 1, text: 'Be on Lantern Bridge for Lanternfall' },
      { type: 'talk', npc: 'oriel', text: 'Find Elder Oriel after the reading' },
    ],
    rewards: [{ type: 'flag', flag: 'story.oriel_confessed' }, { type: 'friendship', npc: 'oriel', points: 250 }, { type: 'friendship', npc: 'lune', points: 100 }],
  },

  // ------------------------------------------------------------------ Act IV — The Deep Stair
  {
    id: 'stone_lantern',
    title: "Dolm's Change",
    kind: 'main',
    giver: 'garrick',
    description: 'The Lantern of Stone is cut into the cliff by the Stair mouth. Garrick drops a pebble at the arch every morning and says it is for luck. "Take one, leave one," says the stone. Floors 31 and below stay shut until it burns.',
    objectives: [{ type: 'flag', flag: 'rite.stone', text: 'Relight the Lantern of Stone' }],
    rewards: [{ type: 'friendship', npc: 'garrick', points: 250 }, { type: 'friendship', npc: 'hale', points: 100 }],
    next: ['dolms_gates'],
  },
  {
    id: 'keepers_notes',
    title: 'Ask Him Nicely',
    kind: 'main',
    giver: 'garrick',
    description: 'In the Lantern Vaults, keepers learned wickcraft and carved each other\'s names. Garrick says your grandmother came down once, in \'50, "for reasons of her own", and left a copy of something on the keepers\' shelf.',
    start: { all: [done('first_rite'), { custom: { id: 'quests.deepest', args: 21 } }] },
    objectives: [{ type: 'talk', npc: 'garrick', text: 'Tell Garrick what you saw in the Lantern Vaults' }],
    rewards: [{ type: 'mail', id: 'ottilie_moon_notes' }, { type: 'friendship', npc: 'garrick', points: 100 }, { type: 'flag', flag: 'story.moon_notes' }],
  },
  {
    id: 'dolms_gates',
    title: "Through Dolm's Gates",
    kind: 'main',
    giver: 'garrick',
    description: 'The Gates at floor 31 have stood open for nobody since 1171. "Leave a stone," Garrick says. "Say thank you out loud. You\'ll feel a fool. Do it anyway."',
    objectives: [{ type: 'event', event: 'floor:reached', match: { floor: 31 }, qty: 1, text: 'Pass Dolm\'s Gates to floor 31' }],
    rewards: [{ type: 'money', amount: 500 }, { type: 'xp', skill: 'delving', amount: 100 }, { type: 'friendship', npc: 'garrick', points: 150 }],
    next: ['the_deep_door'],
  },
  {
    id: 'the_deep_door',
    title: 'The Deep Door',
    kind: 'main',
    description: 'Below the Mistglass Seams the rock turns warm and red, and at the bottom of the Ember Roots sits Old Kilnback, the sentry the Hollen set before the Deep Door. Garrick reached that door in 1158. It did not open for him.',
    objectives: [{ type: 'flag', flag: 'depths.boss.old_kilnback', text: 'Relieve Old Kilnback on floor 50' }],
    rewards: [{ type: 'money', amount: 1000 }, { type: 'xp', skill: 'combat', amount: 150 }],
    next: ['the_firstflame'],
  },
  {
    id: 'the_firstflame',
    title: 'Who Is It For?',
    kind: 'main',
    description: 'Floor 60 is the Wardens\' Bed: nine hollows round a plinth, and on the plinth a small flame burning on nothing. Something dreams in front of it. When it is calm, Dolm will ask you one question. Ottilie wrote down the answer.',
    objectives: [{ type: 'flag', flag: 'depths.dream_calmed', text: 'Calm the Delving Dream and light your lantern from the Firstflame' }],
    rewards: [{ type: 'item', id: 'firstflame', qty: 1 }, { type: 'flag', flag: 'story.firstflame' }],
    next: ['the_keeping_words'],
  },

  // ------------------------------------------------------------------ Act V — The Long Night
  {
    id: 'the_keeping_words',
    title: 'We Are Still Here',
    kind: 'main',
    giver: 'dorian',
    description: 'Round the plinth in the Wardens\' Bed runs a line of Hollen marks you copied by lantern light. Dorian reads knotmarks slowly. Sister Yew reads them by heart. One of them should hear it first.',
    objectives: [
      { type: 'talk', npc: 'dorian', text: 'Show Dorian the Keeping Words' },
      { type: 'talk', npc: 'yew', text: 'Tell Sister Yew what they mean' },
    ],
    rewards: [{ type: 'flag', flag: 'story.keeping_words' }, { type: 'friendship', npc: 'dorian', points: 200 }, { type: 'friendship', npc: 'yew', points: 200 }],
  },
  {
    id: 'long_night_y1',
    title: "I'll Say the Name",
    kind: 'main',
    giver: 'posy',
    description: 'On the longest night the village carries flame down the Hundred Steps and lights every lamp it owns. The reeve speaks the names of the year\'s dead. This year the first name is Ottilie Lark.',
    start: { all: [{ year: 1 }, { season: 'winter' }, { day: [21, 28] }, done('first_rite')] },
    objectives: [
      { type: 'event', event: 'festival:start', match: { festival: 'long_night_kindling' }, qty: 1, text: 'Carry a flame at the Long Night Kindling' },
      { type: 'talk', npc: 'posy', text: 'Sit with Posy by the Ninefold Ring' },
    ],
    rewards: [{ type: 'item', id: 'ottilie_straw_hat', qty: 1 }, { type: 'flag', flag: 'story.long_night_1' }, { type: 'friendship', npc: 'posy', points: 200 }],
  },
  {
    id: 'herd_lantern',
    title: 'Bells on the Leaders',
    kind: 'main',
    giver: 'bram',
    description: 'The Lantern of Herd stands on Shepherd\'s Knuckle above High Pasture, with a little wind-bell in its heart that has not rung since 1163. Bram hangs a bell on his lead goat anyway. "So something can count them," he says, and goes red.',
    objectives: [{ type: 'flag', flag: 'rite.herd', text: 'Relight the Lantern of Herd' }],
    rewards: [{ type: 'friendship', npc: 'bram', points: 250 }, { type: 'friendship', npc: 'anselm', points: 100 }],
  },
  {
    id: 'craft_lantern',
    title: "Vesper's Stroke",
    kind: 'main',
    giver: 'lune',
    description: 'The paper of the Moth\'s lantern in Whisperstalk was last renewed in 1188, the winter Amsel Tarrow died. Lune leaves one stroke unfinished on every lantern she paints. "So it can keep growing," she says. "That\'s the rule. I didn\'t make it."',
    objectives: [{ type: 'flag', flag: 'rite.craft', text: 'Relight the Lantern of Craft' }],
    rewards: [{ type: 'friendship', npc: 'lune', points: 250 }, { type: 'friendship', npc: 'oriel', points: 100 }],
  },
  {
    id: 'eight_lights',
    title: 'The Grey Thins',
    kind: 'main',
    giver: 'yew',
    description: 'With eight Wardens awake, the cold grey on the summit is pushed back far enough to climb. Sister Yew has been keeping moonpetal seed in a jar on the shrine altar since the year she took her vows, waiting for someone to need it.',
    objectives: [{ type: 'flag', flag: 'cloudgate.open', text: 'Relight eight of the great lanterns' }],
    rewards: [{ type: 'item', id: 'moonpetal_seeds', qty: 3 }, { type: 'flag', flag: 'story.act5' }, { type: 'friendship', npc: 'yew', points: 150 }],
    next: ['tillys_cairn'],
  },
  {
    id: 'tillys_cairn',
    title: 'Far Enough, Tilly',
    kind: 'main',
    giver: 'hollis',
    description: 'Hollis carried your grandmother down from the last switchback of Cloudgate in 1199. She built a cairn there afterwards. She would like you to see it before you go any higher, and she would like not to talk about it.',
    objectives: [
      { type: 'talk', npc: 'hollis', text: 'Ask Hollis about the last switchback' },
      { type: 'reach', map: 'cloudgate', spot: 'tilly_cairn', text: "Climb to Tilly's Cairn" },
    ],
    rewards: [{ type: 'item', id: 'moonpetal_seeds', qty: 2 }, { type: 'friendship', npc: 'hollis', points: 250 }, { type: 'flag', flag: 'story.cairn' }],
  },

  // ------------------------------------------------------------------ Act VI — The Ninth Lantern on Cloudgate
  {
    id: 'moon_lantern',
    title: 'Last to Sing, First to Wake',
    kind: 'main',
    description: 'The lowest step keeps the highest light. Set your lantern on the Kindling Stone, wipe the panes, fill to the second line, say the names, and then sit down and wait. You will feel foolish. Wait anyway.',
    start: { all: [done('tillys_cairn'), done('the_firstflame')] },
    objectives: [{ type: 'flag', flag: 'rite.moon', text: 'Relight the Lantern of Moon on Cloudgate' }],
    rewards: [{ type: 'flag', flag: 'story.finale' }, { type: 'friendship', npc: 'posy', points: 250 }],
    next: ['light_kept'],
  },
  {
    id: 'light_kept',
    title: 'Light Kept',
    kind: 'main',
    giver: 'posy',
    description: 'Every lantern on the mountain is lit and the mist is silver again. The square will be full. Posy will be at the Ring, touching the lanterns one by one, and she will not cry, and if she does it is the onions.',
    objectives: [
      { type: 'reach', map: 'kettlewick', spot: 'ninefold_ring', text: 'Go down to the Ninefold Ring' },
      { type: 'talk', npc: 'posy', text: 'Say "light kept" to Posy' },
      { type: 'talk', npc: 'oriel', text: 'Find Elder Oriel' },
    ],
    rewards: [{ type: 'flag', flag: 'story.epilogue' }, { type: 'mail', id: 'posy_they_came' }, { type: 'friendship', npc: 'oriel', points: 250 }],
  },
] satisfies QuestDef[];
