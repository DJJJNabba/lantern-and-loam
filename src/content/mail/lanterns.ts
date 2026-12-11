/**
 * Letters about the lanterns: the village's reaction the morning after each relighting (`rite.<id>.reaction`, sent by
 * the rites system; defining them here replaces its generated fallback), the announcements that follow each boon,
 * and the finale. Owner: storydata.
 */
import type { MailDef } from '@/core/schema';

const p = (...paras: string[]): string => paras.join('\n\n');

export default [
  // ---------------------------------------------------------------- reactions (rites system sends `rite.<id>.reaction`)
  {
    id: 'rite.loam.reaction',
    from: 'posy',
    subject: 'The toad',
    body: p(
      'Sprout,',
      'I saw it from the overlook. The whole lower step breathed out like bread rising, and the glasshouse stood up straight for the first time since the long wind.',
      'Lune ran down from her round to tell me the first witness lantern in the Ring had kindled itself. I said I knew. I had already put my coat on.',
      'Tilly kept that lantern forty-nine years. She\'d say you took your time. She\'d be lying.',
      'Leave the ninth furrow.',
      '- Posy',
    ),
  },
  {
    id: 'rite.leaf.reaction',
    from: 'wren',
    subject: 'Pekoe',
    body: p(
      '{player},',
      'At 05:52 every bush on the Switchback turned silver. I was picking. I dropped the basket. I have never dropped a basket.',
      'Madam tipped the first pour of the morning into the drain, as she always does, and then she stood there holding the empty cup for forty seconds. I counted.',
      'Granny Posy came up to the teahouse. She has not come up to the teahouse in eleven years. She sat at table 3 and said the tea was honest. Madam said, "It is." Neither of them meant "bad".',
      'I don\'t know what to do with my hands. I am writing this instead.',
      '- W.',
    ),
  },
  {
    id: 'rite.stream.reaction',
    from: 'thessaly',
    subject: 'The tarn',
    body: p(
      'Lamb,',
      'Kesh came down to the shop at dawn, wet to the knees, and stood in the door, and didn\'t buy anything, and didn\'t say anything, and went away again. That is the most he has said to me in a year.',
      'The middle is open. The current\'s gone. He\'s already got the old ferry up on the shingle with her ribs showing.',
      'First fish of the season goes back. You know that now. Don\'t make me tell you twice.',
      'Supper is Sunday at four. You\'re expected. Bring nothing; I\'ll be insulted.',
      '- T. Orlo',
    ),
  },
  {
    id: 'rite.grove.reaction',
    from: 'hollis',
    subject: 'Paths',
    body: p(
      'Walked the deepwood at first light. Mist was in. The stones were lit.',
      'Didn\'t follow them. Not mine to follow first.',
      'There are fox prints by the Listening Cedar, the size of my hand spread out. They go round the tree three times and then they go up it.',
      'Take one of three.',
      '- H. M.',
    ),
  },
  {
    id: 'rite.hearth.reaction',
    from: 'berto',
    subject: 'STEAM',
    body: p(
      'My dearest {player},',
      'I cannot write this calmly and so I shall not try. The pools are SMOKING. The egg pool has cooked eleven eggs that nobody put in it. There was a bear in the top pool up to its chin and it LAUGHED, and I laughed, and I believe we understood each other completely.',
      'The bathhouse door still says CLOSED UNTIL WARM. It is warm. I am going to take the sign down myself, with ceremony, and I would like you to be there.',
      'There is a spare bowl at every table. There always was. Now there is someone to fill them.',
      'Weeping freely,\nB. Finch, Steamrest Inn',
    ),
  },
  {
    id: 'rite.stone.reaction',
    from: 'garrick',
    subject: 'Told you',
    body: p(
      'Heard the doors from the Lodge porch. Three thumps, then the grinding. Spilled my tea. Hale says I didn\'t. I did.',
      'Badger the size of a house. TOLD YOU.',
      'Floors thirty-one and down are open for the first time since I broke my knee. Bring a stone for every ore. Say thank you out loud. Come up slower than you went down.',
      'Don\'t whistle.',
      '- G. Stonehand',
    ),
  },
  {
    id: 'rite.herd.reaction',
    from: 'bram',
    subject: '(no subject)',
    body: p(
      '{player}. The goats all stopped chewing at once and looked up. Forty goats. I have never seen forty goats agree on anything.',
      'The cloud over the upper meadow came apart like carded wool and there was grass under it. Real grass. Flowers that haven\'t been grazed in forty years.',
      'The little bell in the lantern rang all night in the wind. I didn\'t sleep. I didn\'t want to.',
      'I wrote a song about it. I am not going to sing it to you. Maybe at Lanternfall.',
      '- Bram',
    ),
  },
  {
    id: 'rite.craft.reaction',
    from: 'oriel',
    subject: 'The eighth light',
    body: p(
      'Dear {player},',
      'The witness lantern of Vesper kindled in the square at dusk, while Lune was on her round. She stopped with her pole raised and did not move for a long time, and then she finished the round, every post, exactly as always, and only then sat down on the Long Bench and wept.',
      'You will hear in time, if you have not already, why that lantern went dark. I cast the vote. Sixteen years I have walked past that cold stone in the Ring.',
      'Tonight it is lit. I find I have nothing dignified to say about it, which you will understand is unusual for me.',
      'Thank you.',
      'O. Thane, Reeve of Kettlewick',
    ),
  },
  {
    id: 'rite.moon.reaction',
    from: 'yew',
    subject: 'I heard',
    body: p(
      '{player},',
      'For twenty years I kept every rite and heard nothing. I told myself the silence was the answer, and some nights I believed it.',
      'Last night, at the moment the light went out through the cloud, every bell on the mountain rang once. The shrine bell. Tobin\'s new bell. The little wind-bell on the Knuckle. The ferry\'s. The chimes on the Switchback.',
      'And under them, in the chest more than the ear, nine voices, saying the same two words the whole village was saying in the square.',
      'Light kept.',
      '- Yew',
    ),
  },

  // ---------------------------------------------------------------- after the boons (shop and service announcements)
  {
    id: 'pantry_glasshouse_seeds',
    from: 'odessa',
    subject: 'Glasshouse seeds - in stock',
    when: { flag: 'rite.loam' },
    body: 'QUINCE PANTRY, Kettle Row.\n\nNow stocking glasshouse seed: goldthread crocus and paper orchid, from a lowland grower who owes me a favour.\n\nThey will not grow outdoors. Do not ask me why they will not grow outdoors. Ask the toad.\n\nPolicy: a glasshouse is not an excuse to stop leaving the ninth furrow.\n\n- O. Quince',
  },
  {
    id: 'carpentry_tea_shed',
    from: 'ilka',
    subject: 'Tea shed',
    when: { flag: 'rite.leaf' },
    body: 'Found the old tea-shed plans in Grandad\'s chest. Hollen frame, slate roof, vents high on the north side so the leaf can breathe.\n\nI can build you one. Bamboo, clay, timber and chimes, the usual. Come to the yard.\n\nIt\'ll be a good shed. Don\'t make it pretty.\n\n- I. Brandt',
  },
  {
    id: 'teahouse_cuttings',
    from: 'ysolde',
    subject: 'Cuttings',
    when: { flag: 'rite.leaf' },
    body: 'The Kettle & Crane will offer cuttings of Cloud Needle and Silvertip to growers it judges ready.\n\nShade Jade will be offered to growers it judges more than ready.\n\nYou may come and be judged.\n\n- Y. Crane',
  },
  {
    id: 'inn_bathhouse',
    from: 'berto',
    subject: 'The bathhouse is OPEN',
    when: { flag: 'rite.hearth' },
    body: 'THE STEAMREST INN - B. Finch - Meals - Beds - BATHS.\n\nThe sign has been repainted. I painted it. The S is enormous.\n\nBath salts now sold at the counter. A soak restores the spirit, the shoulders and the general outlook.\n\nYou, of course, soak free for life. I have written it in the book. It cannot be unwritten.',
  },
  {
    id: 'pasture_silk',
    from: 'bram',
    subject: 'Mulberry leaves',
    when: { flag: 'rite.herd' },
    body: 'Mulberry leaves at the pasture now, for silk moths. They\'ll spin up here again.\n\nI\'ve got better stock coming too. Ask at the gate.\n\nYou don\'t have to talk much. I won\'t either.\n\n- B. C.',
  },
  {
    id: 'night_market_opens',
    from: 'lune',
    subject: 'Friday night',
    when: { flag: 'rite.craft' },
    body: p(
      '{player},',
      'There\'s going to be a Night Market. Fridays, dusk to midnight, in the square, like when Great-aunt Amsel was alive and I was small enough to sit under the stalls.',
      'Five pitches on the cobbles. Lanterns you can\'t get anywhere else. Lamps. Incense. Jasmine tea. Maribel says she\'ll do Kettle Buns at midnight and I believe her.',
      'I\'m painting the sign. I left one stroke off it.',
      '- Lune',
    ),
  },

  // ---------------------------------------------------------------- the finale
  {
    // moon rite reward
    id: 'finale_light_kept',
    from: 'Kettlewick',
    subject: 'Light kept',
    body: p(
      '(A sheet of shop paper, folded twice, passed hand to hand round the square and signed by everyone who could hold a pencil.)',
      'We saw it from the Ring. The Pass lit up like a lamp held behind a hand, and then all nine came on, one under the other, all the way down to your farm.',
      'Light kept. - Oriel',
      'Light kept. I counted. Nine. - Wren',
      'LIGHT KEPT I SAID IT FIRST - Pim',
      'I said it first. - Juno',
      'Light kept. Supper Sunday. - Thessaly',
      'Light kept. I cried. Everyone knows. - Berto',
      'Light kept. Walk lit. - Nessa',
      'Light kept, lamb. - Posy',
      '(Under the last name, a small drawing of a toad, by nobody in particular.)',
    ),
  },
  {
    // quest light_kept
    id: 'posy_they_came',
    from: 'posy',
    subject: 'They came',
    body: p(
      'Sprout,',
      'I went up to the farm this morning before anyone was awake and put the kettle on its hook by the stove and lit it, and then I sat on her bench and watched the mist come up the steps silver.',
      'I wrote something in her almanac, at the bottom of the last page, a long time ago. I\'m not going to tell you what. You\'ve read it. Don\'t pretend.',
      'It was true then. It\'s truer now.',
      'There will be Long Nights and First Flushes and you\'ll keep the lowest step and the highest light both, because that\'s what we do up here, and some springs you\'ll be tired, and that\'s allowed. Even the Grandmother had to sit down sometime.',
      'Come for tea. I\'ll tell you it\'s honest.',
      '- Posy',
    ),
  },
] satisfies MailDef[];
