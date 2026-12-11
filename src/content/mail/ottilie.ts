/**
 * Ottilie Lark's five letters and notes (canon texts: src/content/lore/letters.ts, docs/design/lore.md §11.5),
 * plus the letters that come back down the mountain about her. Sent by quest rewards (no `when`) or at story beats.
 * Owner: storydata. Where each is delivered: docs/design/story.md §5 (mail calendar).
 */
import type { MailDef } from '@/core/schema';

const p = (...paras: string[]): string => paras.join('\n\n');

export default [
  {
    // quest tea_chest
    id: 'ottilie_tea_chest',
    from: 'Ottilie Lark',
    subject: 'Found the toad, then',
    body: p(
      '(A note tucked inside the lid of the tea chest, in the same square hand.)',
      'Found the toad, then. Good.',
      'This chest is forty years of the Lark\'s Ribbon: my tea. Long leaves with a wavy edge, like a ribbon off a hat. Peach on the nose, honey on the return. Ysolde called it Lantern once and has been pretending she didn\'t ever since.',
      'I bred it from a Mothermist bush and a stray I found by the step-house on the upper terrace. Took me till I was sixty to get it to come true from cuttings.',
      'There\'s one bush left. Upper step, the sheltered corner where the old step-house wall makes an elbow. The bramble got everything else when I stopped being able to reach it. It\'s tough. It\'ll have waited.',
      'Cuttings in Highsun, a hand long, two leaves left on. Shade them. Mist them. Don\'t fuss them.',
      'If you grow a row of it, take Posy the first tin. She\'ll say it\'s honest. She\'ll mean it\'s good.',
    ),
  },
  {
    // quest almanac_1139 (the letter itself is also given as the key item `letter_to_posy`)
    id: 'ottilie_to_posy',
    from: 'Ottilie Lark',
    subject: 'Posy (never sent)',
    body: p(
      '(Folded between the pages of the 1139 almanac. The outside says only "Posy". You read it before you realise you shouldn\'t have. It is probably all right. She would have read yours.)',
      'Posy,',
      'All right. You won.',
      'First Flush, 1139. Fifty-three flags to my fifty-two. I counted your basket when you went to fetch your mother and I counted mine twice, and you won, and I said "a tie" before the judge could open her mouth, because I was seventeen and you were fifteen and I could not bear it.',
      'I have been saying "you did not" every spring for sixty-three years. I want you to know it was never because I thought you hadn\'t. It was because it was ours, the arguing, and I didn\'t want to give it up.',
      'I\'m not sending this. I\'ll deny it to my last breath, and probably after. But I wanted it written down somewhere, in case.',
      'You were always the better picker. I was only ever the more stubborn.',
      'Your Tilly',
    ),
  },
  {
    // quest keepers_notes (a copy left on the keepers' shelf in the Lantern Vaults)
    id: 'ottilie_moon_notes',
    from: 'Ottilie Lark',
    subject: "Keeper's notes: the Moon Lantern",
    body: p(
      '(Garrick copied this out for you from the keepers\' shelf on floor 25, in pencil, in capitals, slowly. He has added nothing. He would like that noticed.)',
      'For whoever keeps it next. Probably you. Sorry.',
      'Oil: tea-seed, the clear pressing, two jars. Carry them in a basket on your back, not your hands; you will want your hands on the last switchback.',
      'Leave at noon. Rest at the Tired Shrine, the inn, the Lodge, the pasture hut. Bram will give you butter tea whether you want it or not. Drink it.',
      'At the top: wipe the panes. Fill to the second line. Set your own lantern on the Kindling Stone. Light the wick from your lantern. Say the names of everyone who went on that year. Then sit down and wait. You will feel foolish. Wait anyway.',
      'The flame is supposed to come from the Firstflame, down at the bottom of the Stair. Nobody has carried it up since the Deep Door was shut. I went down in \'50 to try. The door wouldn\'t open for me. Dolm knows the way. Ask him nicely.',
      'If anybody asks who it\'s for, the answer is "everyone".',
    ),
  },
  {
    // quest loam_relit (found under a loose tile of the restored glasshouse)
    id: 'ottilie_duck_letter',
    from: 'Ottilie Lark',
    subject: 'A letter about a duck',
    body: p(
      '(When the glasshouse floor settled, one tile lifted. Under it: an envelope, addressed and stamped, never posted. It has your name on it, in a child\'s spelling of a grown-up\'s hand.)',
      'My dear one,',
      'Your summer here is over and the farm is very quiet. The duck is also quiet. I think she misses being run away from.',
      'I want to say I\'m sorry I laughed. You were very small and she was very large, for a duck, and you stood your ground for nearly a whole breath before you ran, and I have never been prouder of anybody. I laughed because I was proud. That\'s the truth.',
      'You asked me why I talk to the tea bushes. Because they listen, love. Everything on this mountain listens, if you talk to it long enough.',
      'You asked if you can come back. Yes. Always. Come back in the dark and you\'ll find the door open.',
      'I\'ll post this when the courier comes.',
      'Your grandmother',
    ),
  },
  {
    // quest halfway_up (four lanterns lit)
    id: 'ottilie_almanac_last',
    from: 'Ottilie Lark',
    subject: 'Stillsnow 19, 1203',
    body: p(
      '(Posy brought the last almanac down from the shelf, put it in your hands, and went outside "to look at the weather". This is its last written page.)',
      'Stillsnow 19. Clear, hard frost. Hushwell iced, I\'d guess, though I can\'t see it from here any more. Crane facing the Pass: Posy brought the washing in.',
      'Leeks fine under straw. Ninth furrow empty. Toad\'s bed made.',
      'Wren came to sort last year\'s leaf. She can tell a flag from a pair with her eyes shut now. She will be better than all of us.',
      'Walked to the Ring. Touched them all. Cold. Said their names anyway.',
      'Wrote the letter. Gave it to Posy. She cried and said it was the onions. We weren\'t cutting onions.',
      'I hope whoever comes looks up.',
      '(The page below is blank. At the very bottom, very small, in Posy\'s hand: "They came, Tilly.")',
    ),
  },
  {
    // quest ropeway_deliveries
    id: 'ropeway_letter',
    from: 'A water-stained hand',
    subject: 'Mother (postmarked Stillsnow 1171)',
    body: p(
      '(Nessa delivered it to the farmhouse, thirty-three years late, and stood on the step holding a cup of tea she did not drink while you read it.)',
      'Mother,',
      'Arrived. Ostry is loud and flat and there is no mist at all, and the water tastes of pipes. I have a room over a bakery and a job at the glassworks. I think I\'ll be good at it.',
      'I know you didn\'t want me to go, and I know you\'ll never say so. Thank you for not saying so.',
      'Tell Father\'s stone I\'m all right. Tell Posy I took her scarf by accident. (Not by accident.)',
      'I\'ll come back for First Flush. Maybe not this one. But I\'ll come back.',
      'Leave the ninth furrow for me.',
      'Your loving -',
      '(The name has run in the wet. You know whose it is.)',
    ),
  },
  {
    // a week after the Herd lantern: the first Sunday after `rite.herd`
    id: 'amberside_letter',
    from: 'Miri Amberside, Ostry',
    subject: 'To whoever lit the lantern on the Knuckle',
    when: { flag: 'rite.herd', dayOfWeek: 6 },
    body: p(
      'My granddaughter came home from the market and said a carter from the mountain told her the Herd Lantern was burning again. I had to sit down.',
      'I was seven when we left. I scratched a promise on the doorpost. I don\'t suppose it\'s still there. I don\'t suppose the house is, either.',
      'We kept forty goats. My mother knew every bell by its note. At night I used to lie in the loft and listen to the wind in the lantern\'s little bell, and I have never slept as well since, not one night, in sixty years of city.',
      'I\'m too old to climb now. But if the house still stands, would you tell it I meant it?',
      'And would you hang a bell on your lead goat. For him. He likes to count.',
      'With thanks I can\'t put properly,\nMiri',
    ),
  },
  {
    // year 2: lore hook "The lowland letter"
    id: 'parent_letter',
    from: 'Ostry',
    subject: 'Is it true?',
    when: { year: 2, season: 'spring', day: [5, 28], flag: 'rite.loam' },
    body: p(
      'Dear {player},',
      'A carter at the market says there are lights on the Grandmother again. Not one. Several. He says people in Ostry have started standing on the river wall after dark to count them.',
      'Is it true? Is it you?',
      'I left at nineteen and your grandmother never once asked me to come back. I used to think that meant she didn\'t mind. I know better now. She was waiting for someone to want to.',
      'I am not asking you to explain. I am asking whether the kettle is still on its hook by the stove.',
      'Write if you like. I will be on the river wall either way.',
      'With love, and more pride than I know where to put,\nyour parent',
    ),
  },
] satisfies MailDef[];
