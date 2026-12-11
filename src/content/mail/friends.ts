/**
 * Letters from friends: one note per villager at a friendship milestone (recipes attached match the recipes their
 * friendship already teaches, so learning is idempotent; small gifts otherwise), and the letters that close
 * side quests (sent by quest rewards, no `when`). Owner: storydata.
 */
import type { MailDef } from '@/core/schema';

const hearts = (npc: string, min: number) => ({ hearts: { npc, min } });

export default [
  // ---------------------------------------------------------------- friendship notes
  {
    id: 'note_wren', from: 'wren', subject: 'A recipe (tested 14 times)', when: hearts('wren', 3),
    body: 'Chilled tofu. Perilla on top, soy sauce, nothing else. I tested it fourteen times. The fourteenth was best. I don\'t know what I changed.\n\nYou don\'t have to make it. I wrote it out anyway.\n\n- W.',
    attachments: [{ type: 'recipe', id: 'chilled_tofu' }],
  },
  {
    id: 'note_tobin', from: 'tobin', subject: 'HOT', when: hearts('tobin', 3),
    body: 'Ember tofu! Dad says it\'ll take the skin off your tongue. He says that like it\'s a bad thing!\n\nRecipe enclosed. Double the paste if you\'re brave. Triple if you\'re me.\n\n- Tobin',
    attachments: [{ type: 'recipe', id: 'ember_tofu' }],
  },
  {
    id: 'note_sorrel', from: 'sorrel', subject: 'Rice pot', when: hearts('sorrel', 3),
    body: 'Mushroom rice pot. Any two mushrooms you can name with confidence.\n\nIf you can\'t name them with confidence, bring them to me first. I will not be gentle about it.\n\n- S. Vey',
    attachments: [{ type: 'recipe', id: 'mushroom_rice_pot' }],
  },
  {
    id: 'note_ilka', from: 'ilka', subject: 'Vases', when: hearts('ilka', 3),
    body: 'You keep putting flowers in a bucket. I\'ve seen it.\n\nHere\'s how to throw a vase that won\'t tip. Clay, wheel, patience. Two of those you have.\n\n- I.',
    attachments: [{ type: 'recipe', id: 'furn_vase_round' }],
  },
  {
    id: 'note_kesh', from: 'kesh', subject: '(a float in an envelope)', when: hearts('kesh', 2),
    body: 'Heron\'s share. Grill it on the dock. Salt, sour plum. Eat with your fingers.\n\n- K.',
    attachments: [{ type: 'recipe', id: 'herons_share' }],
  },
  {
    id: 'note_maribel', from: 'maribel', subject: 'Noodles! And buns! And gossip (not included)', when: hearts('maribel', 2),
    body: 'Rice noodles and leek-and-egg buns, the way Mum makes them when she thinks nobody\'s watching. Somebody\'s always watching. It\'s me.\n\nIf you tell me one secret I\'ll tell you two. That\'s policy.\n\n- Maribel',
    attachments: [{ type: 'recipe', id: 'rice_noodles' }, { type: 'recipe', id: 'leek_egg_buns' }],
  },
  {
    id: 'note_dorian', from: 'dorian', subject: 'On candles, and reading late', when: hearts('dorian', 4),
    body: 'Dear {player},\n\nI notice you are often out after dark, which I gather is normal here and not, as in Ostry, a sign of moral decline.\n\nEnclosed: three candles from the Archive\'s supply, for reading by. I have more candles than I have things to read by them, which is the first time in my life that has been true.\n\nYours, with mud on his shoes,\nD. Ashgrove',
    attachments: [{ type: 'item', id: 'tallow_candle', qty: 3 }],
  },
  {
    id: 'note_lune', from: 'lune', subject: 'red and pink', when: hearts('lune', 2),
    body: 'fold ember pepper into the paper and it goes red. petals make it pink. leave one stroke off.\n\nI\'m writing this at four in the morning so forgive the capitals I didn\'t use.\n\n- L.',
    attachments: [{ type: 'recipe', id: 'lantern_paper_red' }, { type: 'recipe', id: 'lantern_paper_pink' }],
  },
  {
    id: 'note_oriel', from: 'oriel', subject: 'One cup', when: hearts('oriel', 4),
    body: 'Dear {player},\n\nI allow myself one cup of rice wine a year, at Harvest Table. Enclosed is a second, which I find I am not going to drink. Please do not mention this to my granddaughter, who keeps a ledger of my vices.\n\nWith respect,\nO. Thane',
    attachments: [{ type: 'item', id: 'rice_wine', qty: 1 }],
  },
  {
    id: 'note_posy', from: 'posy', subject: 'Chestnut rice', when: hearts('posy', 3),
    body: 'Sprout,\n\nChestnut rice, the way Tilly made it, which is wrong, but she liked it that way and so do I.\n\nPearl rice, not plain. Don\'t argue.\n\n- Posy',
    attachments: [{ type: 'recipe', id: 'chestnut_rice' }],
  },
  {
    id: 'note_hale', from: 'hale', subject: 'Bar', when: hearts('hale', 4),
    body: 'Had one over. Don\'t make a thing of it.\n\n- H.\n\nHrm.',
    attachments: [{ type: 'item', id: 'iron_bar', qty: 1 }],
  },
  {
    id: 'note_odessa', from: 'odessa', subject: 'Dumplings - policy', when: hearts('odessa', 3),
    body: 'Mistheart dumplings. Four to a cabbage. Not five.\n\nPolicy: you may not sell these back to the Pantry. Policy: you may bring me two.\n\n- O. Quince',
    attachments: [{ type: 'recipe', id: 'mistheart_dumplings' }],
  },
  {
    id: 'note_pim', from: 'pim', subject: 'SECRET RECIPE', when: hearts('pim', 3),
    body: 'BERRY JELLY. SECRET. DON\'T TELL MARIBEL I KNOW HOW. SHE THINKS ONLY SHE KNOWS HOW.\n\nIT WOBBLES.\n\nPIM',
    attachments: [{ type: 'recipe', id: 'berry_jelly' }],
  },
  {
    id: 'note_juno', from: 'juno', subject: 'Field notes, page 41', when: hearts('juno', 3),
    body: 'Observation: you are good with the net. Observation: you always say sorry to the bug. Conclusion: you can have my sesame brittle recipe. It is for long expeditions.\n\n- J. Thane (naturalist)',
    attachments: [{ type: 'recipe', id: 'sesame_brittle' }],
  },
  {
    id: 'note_fen', from: 'fen', subject: 'From very far away (the Pantry)', when: hearts('fen', 3),
    body: 'Candied chestnuts! A lowland delicacy!\n\nThe chestnuts are from the Commons. The honey is from the Flats. The pot is Maribel\'s. Do not examine any of this too closely.\n\n- F. L.',
    attachments: [{ type: 'recipe', id: 'candied_chestnuts' }],
  },
  {
    id: 'note_yew', from: 'yew', subject: 'Nine-dot cakes', when: hearts('yew', 4),
    body: '{player},\n\nHoney cakes in the shape of the nine-dot, for the Long Night. Some years I have made them with all nine dots hollow, and some years I did not make them at all.\n\nThis year I will fill some of them in.\n\n- Yew',
    attachments: [{ type: 'recipe', id: 'nine_dot_honey_cakes' }],
  },
  {
    id: 'note_berto', from: 'berto', subject: 'A soup of PASSION', when: hearts('berto', 3),
    body: 'Hearth squash soup! Butter! Patience! A spoon held with conviction!\n\nI was taught this by a cook I worked under in my theatre days. (I washed his pans. It counts.)\n\n- B. Finch',
    attachments: [{ type: 'recipe', id: 'hearth_squash_soup' }],
  },
  {
    id: 'note_hollis', from: 'hollis', subject: 'Trout', when: hearts('hollis', 2),
    body: 'Copperback. Hardwood smoke. Low and slow.\n\nKeeps a week in a pocket.\n\n- H. M.',
    attachments: [{ type: 'recipe', id: 'cedar_smoked_trout' }],
  },
  {
    id: 'note_maren', from: 'maren', subject: 'For the scrapes', when: hearts('maren', 2),
    body: '{player},\n\nI\'ve seen your hands. Wardwort tisane, twice a day, and stop picking brambles bare-handed.\n\nNo charge. Doctor\'s orders are free; doctor\'s patience is not.\n\n- M. Solace',
    attachments: [{ type: 'recipe', id: 'wardwort_tisane' }],
  },
  {
    id: 'note_linnet', from: 'linnet', subject: 'From the school garden', when: hearts('linnet', 4),
    body: 'Dear {player},\n\nThe children planted thimbleberries along the school fence. We have too many seeds and not enough fence.\n\nThimbleberries are the mountain berry in the tart I keep failing to bake. If you grow them, I will try again.\n\nLinnet',
    attachments: [{ type: 'item', id: 'thimbleberry_seeds', qty: 5 }],
  },
  {
    id: 'note_garrick', from: 'garrick', subject: 'Delver\'s loaf', when: hearts('garrick', 3),
    body: 'Delver\'s loaf. Keeps a month in a pocket. Kept me alive on floor forty-four for three days in \'57.\n\n(Two days.)\n\n(It was floor thirty-eight.)\n\n- G.',
    attachments: [{ type: 'recipe', id: 'delvers_loaf' }],
  },
  {
    id: 'note_sable', from: 'sable', subject: '(no subject)', when: hearts('sable', 3),
    body: '(Paper so thin the mist has got into it. The hand is careful, like a child taught by a lamplighter.)\n\nThe breath goes down. It is light on your step. The Toad is dreaming of a furrow.\n\nDewcap, two eggs, a slow pan. Eat it before the mist lifts.',
    attachments: [{ type: 'recipe', id: 'dewcap_custard' }],
  },
  {
    id: 'note_bram', from: 'bram', subject: 'butter tea', when: hearts('bram', 3),
    body: 'Black tea. Butter. Salt. Churn it.\n\nYour gran didn\'t like it. She made it for me anyway. I\'ll make it for you whether you like it or not.\n\n- Bram',
    attachments: [{ type: 'recipe', id: 'butter_tea' }],
  },
  {
    id: 'note_nessa', from: 'nessa', subject: 'Road food', when: hearts('nessa', 4),
    body: 'Dried fruit. Fen sells it at a terrible price and I buy it at a slightly less terrible price because I know where Fen buys it.\n\nFor your pockets. You walk more than you think. I\'ve timed you.\n\n- N. Pike',
    attachments: [{ type: 'item', id: 'dried_fruit', qty: 3 }],
  },
  {
    id: 'note_anselm', from: 'anselm', subject: 'A gesture of sportsmanship', when: hearts('anselm', 4),
    body: 'RIVAL.\n\nLotus and bean soup. My grandmother\'s recipe. It contains lotus root, which you can only grow in paddies, which I am better at.\n\nI give it to you freely, so that when I win it will be fair.\n\n- A. Reed',
    attachments: [{ type: 'recipe', id: 'lotus_bean_soup' }],
  },
  {
    id: 'note_thessaly', from: 'thessaly', subject: 'Bridge noodles', when: hearts('thessaly', 2),
    body: 'Lamb,\n\nRice noodles in fish stock with scallion. What the ferry crew ate before the ferry sank. Good on a cold dock.\n\nIf Berto asks, you got it from a book.\n\n- T.',
    attachments: [{ type: 'recipe', id: 'bridge_noodles' }],
  },
  {
    id: 'note_ysolde', from: 'ysolde', subject: 'A pendant', when: hearts('ysolde', 4),
    body: 'The Crane family has a pattern for a pendant: a single silver bud in resin. My master gave me one when I was judged ready.\n\nYou are not ready. Nevertheless.\n\n- Y. Crane',
    attachments: [{ type: 'recipe', id: 'charm_tea_bud' }],
  },
  {
    id: 'note_stellan', from: 'stellan', subject: 'A small lantern', when: hearts('stellan', 2),
    body: 'Young {player}.\n\nA stone lantern. Squat. Good footings. Your grandmother had one by her gate that I set in \'61. Still standing. Not a crack.\n\nHere\'s how. Don\'t use lowland mortar. Glue for cowards.\n\n- S. Brandt',
    attachments: [{ type: 'recipe', id: 'lantern_stone_small' }],
  },

  // ---------------------------------------------------------------- side-quest letters (sent by quest rewards)
  {
    id: 'linnet_school_saved',
    from: 'linnet',
    subject: 'Five',
    body: 'Dear {player},\n\nThe board\'s reply, in full: "Five pupils of varied age noted. Kettlewick school to remain open pending review." Pending review! I will take pending review.\n\nGarrick can read a whole page now. He reads it to Pim, who pretends not to listen and corrects him.\n\nThank you. I mean it in the way that is hard to write down.\n\nLinnet',
  },
  {
    id: 'odessa_policy',
    from: 'odessa',
    subject: 'Policy',
    body: 'New Pantry policy.\n\nThe on-account shelf is closed. Everything on it has been paid, in roofs and fish and singing and stock at cost. The ledger balances. I have checked it nine times.\n\nFurther policy: Maribel Quince will spend Mistbloom at the cookery school in the lowlands. She will come back. That is also policy.\n\nI do not need you to reply to this.\n\n- O. Quince',
  },
  {
    id: 'kesh_float',
    from: 'kesh',
    subject: '(a carved float)',
    body: '(A small float carved from cedar, painted in careful rings, with a name cut into the base. It is yours.)\n\nI carve one for everyone who leaves.\n\nThis one is for someone who came back.\n\n- K.',
  },
  {
    id: 'lune_corra',
    from: 'lune',
    subject: 'my sister',
    body: 'I am so angry I could light every lamp on the mountain off my own face.\n\nShe was on the bridge every mist evening. Five years. She watched me do the round.\n\nI am going to keep lighting the head post anyway. I don\'t know if that\'s for her or for me. I think that\'s allowed.\n\nShe\'s coming to supper. I\'m burning the rice on purpose.\n\n- Lune',
  },
  {
    id: 'garrick_sleeps',
    from: 'garrick',
    subject: 'Slept',
    body: 'Blew the helmet lamp out last night. First time in eleven years.\n\nSlept till seven. Hale had to open up.\n\nShe\'d have laughed at me. She\'d have been right.\n\n- G.',
  },
  {
    id: 'corwin_reply',
    from: 'Corwin Orlo, Ostry',
    subject: 'The pike',
    body: 'To whoever caught her,\n\nA painting came up the river with a carter. A long dark pike, painted by a lamplighter, I would guess, from the gaps she left in the brushwork. I knew her at once. Nine times she broke my line.\n\nI am ninety-one and my hands are no good for a rod. But I sat with that painting on my knee all evening, and I could smell the tarn.\n\nTell my grandson I said well done. He won\'t write, so tell him I know he won\'t, and that I don\'t mind.\n\nLeave the middle open.\nCorwin Orlo, once of the Lip',
  },
  {
    id: 'berto_curtain',
    from: 'berto',
    subject: 'The curtain speech',
    body: 'My dear {player},\n\nI must confess something, and I have chosen to do it by letter because I did it last night in front of the entire village and would rather not do it twice in public.\n\nI was never a famous actor. I was a stagehand, and an understudy, and I went on once.\n\nThey stood up anyway. Bram sang. Dorian forgot every line and played Dolm with his whole heart. Pim improvised.\n\nIt was the best night of my life.\n\nB. Finch',
  },
] satisfies MailDef[];
