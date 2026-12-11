/**
 * Favours: tool and skill tutorials disguised as errands, fishing dares (Kesh, Thessaly), delving errands (Garrick)
 * and the festival preparations that start a few days before each festival in year 1. Owner: storydata.
 */
import type { QuestDef } from '@/core/schema';

const done = (id: string) => ({ quest: { id, state: 'done' as const } });
const y1 = (season: 'spring' | 'summer' | 'autumn' | 'winter', from: number, to: number) =>
  ({ all: [done('village_intro'), { year: 1 }, { season }, { day: [from, to] as [number, number] }] });

export default [
  // ---------------------------------------------------------------- tutorials as favours
  {
    id: 'flume_lesson',
    title: 'Every Field Drinks from the One Above',
    kind: 'side',
    giver: 'ilka',
    description: 'Ilka has watched you carry water across the lower field twice now and cannot bear it. "Split bamboo, forked stakes. Water runs downhill. It is the one thing on this mountain you can rely on." Craft flumes at the workbench and lay them from the spring or the well.',
    start: done('first_radishes'),
    objectives: [{ type: 'craft', item: 'bamboo_flume', qty: 10, text: 'Craft 10 Bamboo Flumes' }],
    rewards: [{ type: 'money', amount: 150 }, { type: 'item', id: 'bamboo', qty: 20 }, { type: 'friendship', npc: 'ilka', points: 100 }],
  },
  {
    id: 'forage_lesson',
    title: 'Take One of Three',
    kind: 'side',
    giver: 'sorrel',
    description: 'Sorrel stops you on the path with a look at your basket. "You\'re picking everything. Don\'t. Take one of three and the wood gives back. Go and pick ten things properly and I\'ll give you something for the scratches."',
    start: done('first_radishes'),
    objectives: [
      { type: 'event', event: 'forage:picked', qty: 10, text: 'Gather 10 wild things' },
      { type: 'talk', npc: 'sorrel', text: 'Show Sorrel your basket' },
    ],
    rewards: [{ type: 'item', id: 'wardwort_salve', qty: 2 }, { type: 'xp', skill: 'foraging', amount: 30 }, { type: 'friendship', npc: 'sorrel', points: 100 }],
  },
  {
    id: 'storm_limb',
    title: 'Storm Limb',
    kind: 'side',
    giver: 'hollis',
    description: 'Wind has brought down branches across the stream path in Cedarhush, and Juno walks it on Saturdays. Hollis\'s note says only: "Axe. Path. Before Saturday. H." Branches and brush break to an axe or a sickle.',
    start: { all: [done('first_radishes'), { season: ['spring', 'summer'] }] },
    objectives: [
      { type: 'event', event: 'node:broken', match: { mapId: 'cedarhush' }, qty: 8, text: 'Clear 8 branches or brush in Cedarhush' },
      { type: 'talk', npc: 'hollis', text: 'Tell Hollis the path is clear' },
    ],
    rewards: [{ type: 'item', id: 'hardwood', qty: 5 }, { type: 'money', amount: 150 }, { type: 'xp', skill: 'foraging', amount: 30 }, { type: 'friendship', npc: 'hollis', points: 100 }],
  },
  {
    id: 'bug_net_lesson',
    title: 'For Science',
    kind: 'side',
    giver: 'juno',
    description: 'Juno needs a field assistant with longer arms. "You swing the net slowly, like this, and you say sorry. Then I look at it and we let it go." The Pantry sells nets.',
    start: { all: [done('village_intro'), { season: ['spring', 'summer', 'autumn'] }] },
    objectives: [{ type: 'event', event: 'critter:caught', qty: 3, text: 'Catch 3 critters with a bug net' }],
    rewards: [{ type: 'money', amount: 120 }, { type: 'recipe', id: 'hopper_bait' }, { type: 'friendship', npc: 'juno', points: 150 }],
  },

  // ---------------------------------------------------------------- fishing dares
  {
    id: 'kesh_first_cast',
    title: 'Stand Like Sill',
    kind: 'side',
    giver: 'kesh',
    description: 'Kesh watched you fish. He said nothing for a while. Then: "Ease off when it runs. Reel when it rests. Stand like Sill and the fish come to you." He would like to see three.',
    start: done('village_intro'),
    objectives: [{ type: 'catch', qty: 3, text: 'Catch 3 fish' }],
    rewards: [{ type: 'item', id: 'loam_worms', qty: 20 }, { type: 'item', id: 'cork_float', qty: 1 }, { type: 'xp', skill: 'fishing', amount: 25 }, { type: 'friendship', npc: 'kesh', points: 100 }],
  },
  {
    id: 'kesh_dare_char',
    title: 'Dawn and Dusk',
    kind: 'side',
    giver: 'kesh',
    description: 'A dare, in Kesh\'s way: he leaves two floats on your mailbox, one painted like a char and one like a trout. Lanternfin char bite at the edges of the day in Cedarhush\'s streams; copperbacks leap all day.',
    start: { all: [done('kesh_first_cast'), { season: ['spring', 'autumn'] }] },
    objectives: [
      { type: 'catch', fish: 'lanternfin_char', qty: 1, text: 'Catch a Lanternfin Char' },
      { type: 'catch', fish: 'copperback_trout', qty: 1, text: 'Catch a Copperback Trout' },
    ],
    rewards: [{ type: 'money', amount: 300 }, { type: 'item', id: 'bran_ball', qty: 10 }, { type: 'friendship', npc: 'kesh', points: 150 }],
  },
  {
    id: 'corwins_pike',
    title: "Corwin's Pike",
    kind: 'side',
    giver: 'kesh',
    description: 'A long dark pike broke Corwin Orlo\'s line nine times. Corwin was the last keeper of the Stream lantern; he lives in Ostry now with Kesh\'s aunt Dell. Kesh would like it caught, and painted by Lune, and the painting sent down the mountain. He will not write the letter. Someone will.',
    start: { all: [done('kesh_dare_char'), { season: ['autumn', 'winter'] }] },
    objectives: [
      { type: 'catch', fish: 'reedmouth_pike', qty: 1, text: 'Catch a Reedmouth Pike in Mirror Tarn' },
      { type: 'talk', npc: 'lune', text: 'Ask Lune to paint it' },
    ],
    rewards: [{ type: 'mail', id: 'corwin_reply' }, { type: 'friendship', npc: 'kesh', points: 250 }, { type: 'friendship', npc: 'lune', points: 100 }],
  },
  {
    id: 'thessaly_ugly_three',
    title: 'The Ugly Fish',
    kind: 'side',
    giver: 'thessaly',
    description: 'Thessaly is judging whether you can be trusted with a proper fish. "Anyone can catch a pretty one. Bring me three ugly ones. Mudcat, sculpin, an eel off the paddies at night. Ugly fish make the best broth. Ask Maribel."',
    start: { all: [done('kesh_first_cast'), { season: 'summer' }] },
    objectives: [
      { type: 'catch', fish: 'whiskered_mudcat', qty: 1, text: 'Catch a Whiskered Mudcat' },
      { type: 'catch', fish: 'bellstone_sculpin', qty: 1, text: 'Catch a Bellstone Sculpin' },
      { type: 'catch', fish: 'ricefield_eel', qty: 1, text: 'Catch a Ricefield Eel' },
      { type: 'talk', npc: 'thessaly', text: 'Tell Thessaly' },
    ],
    rewards: [{ type: 'money', amount: 400 }, { type: 'friendship', npc: 'thessaly', points: 200 }, { type: 'friendship', npc: 'maribel', points: 50 }],
  },
  {
    id: 'ice_fishing_practice',
    title: 'Through the Ice',
    kind: 'side',
    giver: 'thessaly',
    description: 'Thessaly runs the weigh-in at the Steam & Snow Fair and has never once let a relative win. "Practice. The whitefish are glass, the gudgeon are slow, the smelt only bite before noon. Kesh will deny he\'s giving you tips."',
    start: { all: [done('kesh_first_cast'), { season: 'winter' }, { day: [1, 11] }] },
    objectives: [
      { type: 'catch', fish: 'glassback_whitefish', qty: 1, text: 'Catch a Glassback Whitefish' },
      { type: 'catch', fish: 'frostlip_gudgeon', qty: 1, text: 'Catch a Frostlip Gudgeon' },
      { type: 'catch', fish: 'snowmelt_smelt', qty: 1, text: 'Catch a Snowmelt Smelt' },
    ],
    rewards: [{ type: 'item', id: 'split_sinker', qty: 3 }, { type: 'friendship', npc: 'thessaly', points: 150 }, { type: 'friendship', npc: 'kesh', points: 100 }],
  },

  // ---------------------------------------------------------------- delving errands
  {
    id: 'garrick_first_delve',
    title: 'Go Down Slowly',
    kind: 'side',
    giver: 'garrick',
    description: 'Old Garrick runs the Delvers\' Lodge alone. He will lend you a rusted blade, tell you three tall tales, and drop a pebble at the arch "for luck". Floor 5 has a lantern waypoint: get that far and you can come back to it.',
    start: done('village_intro'),
    objectives: [
      { type: 'talk', npc: 'garrick', text: 'Meet Garrick at the Lodge' },
      { type: 'event', event: 'floor:reached', match: { floor: 5 }, qty: 1, text: 'Reach the waypoint on floor 5' },
    ],
    rewards: [{ type: 'money', amount: 250 }, { type: 'item', id: 'miso_rice_balls', qty: 3 }, { type: 'xp', skill: 'delving', amount: 50 }, { type: 'friendship', npc: 'garrick', points: 100 }],
    next: ['garrick_brine_crock'],
  },
  {
    id: 'garrick_brine_crock',
    title: 'The Brine Crock',
    kind: 'side',
    giver: 'garrick',
    description: 'On floor 10 sits a storage crock that has been in the dark so long it thinks it is a sentry. "Not a monster," Garrick says. "A jar with a job. Relieve it. Mind the lid." Hale won\'t sell iron until somebody has.',
    objectives: [{ type: 'flag', flag: 'depths.boss.brine_crock', text: 'Relieve the Brine Crock on floor 10' }],
    rewards: [{ type: 'money', amount: 500 }, { type: 'item', id: 'delvers_loaf', qty: 3 }, { type: 'friendship', npc: 'garrick', points: 150 }],
  },
  {
    id: 'pim_first_floor',
    title: 'Scouting',
    kind: 'side',
    giver: 'odessa',
    description: 'Pim was not at school. Pim is not in the storeroom. Garrick says a small person with a stick "went past the arch like a ferret". Odessa is very calm. Odessa has not blinked in some time.',
    start: { all: [done('garrick_first_delve'), { season: ['summer', 'autumn'] }] },
    objectives: [
      { type: 'event', event: 'floor:reached', match: { floor: 1 }, qty: 1, text: 'Go down to floor 1 after Pim' },
      { type: 'talk', npc: 'pim', text: 'Walk Pim home' },
      { type: 'talk', npc: 'odessa', text: 'Return Pim to Odessa' },
    ],
    rewards: [{ type: 'money', amount: 200 }, { type: 'flag', flag: 'story.pim_lantern' }, { type: 'friendship', npc: 'odessa', points: 200 }, { type: 'friendship', npc: 'pim', points: 200 }],
  },

  // ---------------------------------------------------------------- after the lanterns
  {
    id: 'bathhouse_reopens',
    title: 'Baths (Ask Again Now)',
    kind: 'side',
    giver: 'berto',
    description: 'The pools are hot. The sign says CLOSED UNTIL WARM. Berto has been weeping into the towels, which now need washing. He wants Wren\'s tea in the changing room, soap of wardwort, and salt from the springs for the tubs.',
    start: { flag: 'rite.hearth' },
    objectives: [
      { type: 'deliver', item: 'green_tea', qty: 3, to: 'berto', text: 'Bring Berto 3 Green Tea' },
      { type: 'deliver', item: 'wardwort', qty: 5, to: 'berto', text: 'Bring Berto 5 Wardwort' },
      { type: 'deliver', item: 'spring_salt', qty: 5, to: 'berto', text: 'Bring Berto 5 Spring Salt' },
    ],
    rewards: [{ type: 'money', amount: 800 }, { type: 'flag', flag: 'story.bathhouse' }, { type: 'friendship', npc: 'berto', points: 250 }],
  },

  // ---------------------------------------------------------------- festival preparations (year 1)
  {
    id: 'mistblossom_names',
    title: 'Nine Petals, One Wish',
    kind: 'side',
    giver: 'yew',
    description: 'At the Mistblossom Viewing everyone draws a name from Sister Yew\'s bowl and gives that person a small gift. The bowl is lined with petals. This year the petals have not been gathered, because Yew has been busy and the Shrine Plum is "not for shaking".',
    start: y1('spring', 18, 25),
    objectives: [{ type: 'deliver', item: 'mistblossom_petal', qty: 9, to: 'yew', text: 'Bring Sister Yew 9 Mistblossom Petals' }],
    rewards: [{ type: 'item', id: 'petal_garland', qty: 1 }, { type: 'friendship', npc: 'yew', points: 150 }],
  },
  {
    id: 'splash_practice',
    title: 'Feet In, Back Bent',
    kind: 'side',
    giver: 'anselm',
    description: 'Anselm has formally challenged you to the Paddy Splash planting race and would like it on record that he is giving you a fair chance to practise. Cut a paddy with a charged hoe beside water, flood it, plant rice in straight rows.',
    start: y1('summer', 1, 10),
    objectives: [
      { type: 'event', event: 'crop:planted', match: { crop: 'rice' }, qty: 6, text: 'Plant 6 rice in your paddies' },
      { type: 'talk', npc: 'anselm', text: 'Let Anselm inspect your rows' },
    ],
    rewards: [{ type: 'item', id: 'rice_seeds', qty: 10 }, { type: 'xp', skill: 'farming', amount: 30 }, { type: 'friendship', npc: 'anselm', points: 150 }],
  },
  {
    id: 'firefly_hoods',
    title: 'Walk Soft',
    kind: 'side',
    giver: 'linnet',
    description: 'At the Firefly Vigil every lantern in the village is hooded in indigo paper so the fireflies can be counted. Lune folds the hoods. Linnet does the true count from the school roof and would like you to bring Lune the paper.',
    start: y1('summer', 20, 26),
    objectives: [
      { type: 'deliver', item: 'bark_paper', qty: 3, to: 'lune', text: 'Bring Lune 3 Bark Paper for the hoods' },
      { type: 'talk', npc: 'linnet', text: 'Tell Linnet the hoods are folded' },
    ],
    rewards: [{ type: 'item', id: 'vigil_lantern_hood', qty: 2 }, { type: 'friendship', npc: 'linnet', points: 100 }, { type: 'friendship', npc: 'lune', points: 100 }],
  },
  {
    id: 'the_usual',
    title: 'The Usual',
    kind: 'side',
    giver: 'maribel',
    description: 'Maribel is running the serving at the Harvest Table and has decided to cook every regular\'s usual for the spread. She needs the orders taken, and pickles, because the Quince crock-shelf "had an incident".',
    start: y1('autumn', 7, 13),
    objectives: [
      { type: 'talk', npc: 'berto', text: 'Take Berto\'s order' },
      { type: 'talk', npc: 'posy', text: 'Take Posy\'s order (it will be pickles)' },
      { type: 'talk', npc: 'stellan', text: 'Take Stellan\'s order' },
      { type: 'deliver', item: 'pickles', qty: 1, to: 'maribel', text: 'Bring Maribel a jar of Pickles' },
    ],
    rewards: [{ type: 'money', amount: 300 }, { type: 'item', id: 'obens_pot', qty: 1 }, { type: 'friendship', npc: 'maribel', points: 200 }],
  },
  {
    id: 'forty_two_flames',
    title: 'Forty-Two Flames',
    kind: 'side',
    giver: 'lune',
    description: 'Forty-two lantern papers in Kettlewick have faded to the colour of weak tea, and Lune wants every one repainted before Lanternfall. She needs ochre for the warm colours, wick dust for the glow, and paper. "One stroke left off each. Don\'t ask."',
    start: y1('autumn', 8, 26),
    objectives: [
      { type: 'deliver', item: 'ochre_nodule', qty: 3, to: 'lune', text: 'Bring Lune 3 Ochre Nodules' },
      { type: 'deliver', item: 'wick_dust', qty: 5, to: 'lune', text: 'Bring Lune 5 Wick Dust' },
      { type: 'deliver', item: 'bark_paper', qty: 10, to: 'lune', text: 'Bring Lune 10 Bark Paper' },
    ],
    rewards: [{ type: 'money', amount: 500 }, { type: 'item', id: 'lantern_paper_red', qty: 2 }, { type: 'friendship', npc: 'lune', points: 200 }],
  },
  {
    id: 'a_play_in_three_acts',
    title: 'A Play in Three Acts',
    kind: 'side',
    giver: 'berto',
    description: 'Berto is staging his play about the terrace-builders on the night of Lanternfall, with the village as cast. Bram must sing. Dorian must play a Warden. Pim must under no circumstances improvise. And the stage needs lanterns.',
    start: y1('autumn', 1, 24),
    objectives: [
      { type: 'talk', npc: 'bram', text: 'Persuade Bram to sing' },
      { type: 'talk', npc: 'dorian', text: 'Persuade Dorian to play Dolm' },
      { type: 'talk', npc: 'pim', text: 'Make Pim promise not to improvise' },
      { type: 'deliver', item: 'lantern_paper_amber', qty: 3, to: 'berto', text: 'Bring Berto 3 Amber Paper Lanterns' },
    ],
    rewards: [{ type: 'flag', flag: 'story.play_staged' }, { type: 'friendship', npc: 'berto', points: 200 }, { type: 'friendship', npc: 'bram', points: 150 }, { type: 'mail', id: 'berto_curtain' }],
  },
  {
    id: 'kindling_oil',
    title: 'Oil for the Brazier',
    kind: 'side',
    giver: 'yew',
    description: 'On the Long Night Sister Yew lights the Kindling Brazier at the shrine, and the whole village carries flame down from it. The brazier wants clean oil and nine split logs of hardwood, one for each Warden. It has made do with less for years.',
    start: y1('winter', 18, 26),
    objectives: [
      { type: 'deliver', item: 'lamp_oil', qty: 2, to: 'yew', text: 'Bring Sister Yew 2 Lamp Oil' },
      { type: 'deliver', item: 'hardwood', qty: 9, to: 'yew', text: 'Bring Sister Yew 9 Hardwood' },
    ],
    rewards: [{ type: 'money', amount: 200 }, { type: 'item', id: 'nine_dot_cutout', qty: 3 }, { type: 'friendship', npc: 'yew', points: 150 }],
  },
] satisfies QuestDef[];
