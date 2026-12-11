/**
 * Opening letters. Owner: quests agent. `when` = delivered the first morning it holds (per player); mail without `when`
 * is sent by quests (`{ type: 'mail' }` rewards) or code (`quests.sendMail`). `{player}` in a body is the reader's name.
 */
import type { MailDef } from '@/core/schema';

export default [
  {
    id: 'grandmother_letter',
    from: 'Ottilie Lark',
    subject: 'My dear one',
    when: { year: 1 },
    body: [
      'If Posy has handed you this, then I\'ve gone on ahead and the farm is yours. Don\'t be sad for long. I had eighty-one springs on this mountain and I liked nearly all of them.',
      'I won\'t pretend the place is tidy. The upper steps have gone to bramble, the glasshouse lost its roof the winter after the long wind, and the walls on the middle step lean like old men at a gate. The lower field is good. Start there.',
      'You\'ll have heard the lanterns are dark. All nine, now. I kept the Ninth as long as my knees would climb to Cloudgate, and one winter longer than that, and then I couldn\'t. I\'m sorry for it. It was never a thing one person could carry, which is the whole point of it, and I was too stubborn to say so while there were still people to say it to.',
      'The Wardens aren\'t angry. They\'re waiting. There\'s a difference, and it matters.',
      'You don\'t have to do any of it. A farm is plenty. But if you find yourself on the Switchback at dusk, looking up at the dark posts, and something in you says well, someone ought to - that\'s the mountain talking. She was always glad of company.',
      'Some things you should know. Posy knows everything I forgot to write down. The spring runs cold but never runs out. Hale will grumble and then do good work. Don\'t pay Fen\'s first price. Leave the ninth furrow.',
      'The kettle is on its hook by the stove. Put it on. Then go outside and look at the view before you do anything else. That\'s an order.',
      'With all my love, and a great deal of mud,\nYour grandmother,\nOttilie Lark',
      'P.S. The key to the tea chest is in the toad.',
    ].join('\n\n'),
  },
  {
    id: 'nessa_mailbox',
    from: 'nessa',
    subject: 'This box is yours now',
    when: { year: 1 },
    body: 'Courier\'s note, since nobody else will tell you.\n\nFlag up means a letter\'s in. Flag down means it isn\'t. Don\'t put snails in it to "keep them safe". Your grandmother did that once. I still think about it.\n\nPost comes up the Switchback every morning, rain or mist. Parcels too, if your bag\'s ever too full to carry something home.\n\n- N. Pike, courier (fastest feet on the mountain, ask anyone)',
  },
  {
    id: 'posy_welcome',
    from: 'posy',
    subject: 'Seeds, and some orders',
    body: 'Sprout,\n\nYou\'ve got your grandmother\'s ears. Don\'t let it go to your head.\n\nHere are seeds from my own tins. Mustard greens grow if you so much as look at them. Scallions want patience, which you will learn. The two cuttings are from the old Kettlewick bush by my gate, and they have been rooting in my pots since the frost, so they will flush before you know it. Put them somewhere sheltered. Old saying: a seed in the hand is worth nothing at all. Plant them. I made that one up this morning.\n\nWater every day. Talk to them if you like. Tilly did. The radishes never answered but they grew.\n\n- Posy\n\nP.S. Hob says hello. Hob is a cat. He does not say hello.',
    attachments: [
      { type: 'item', id: 'mustard_greens_seeds', qty: 10 },
      { type: 'item', id: 'scallion_seeds', qty: 6 },
      { type: 'item', id: 'tea_kettlewick_rooted_seeds', qty: 2 },
    ],
  },
  {
    id: 'odessa_flyer',
    from: 'odessa',
    subject: 'Quince Pantry - open nine to five',
    when: { all: [{ year: 1 }, { day: [2, 28] }] },
    body: 'QUINCE PANTRY, Kettle Row.\n\nSeeds A to M on the left. N to Z on the right. Pim has moved the turnips. I know it was Pim.\n\nOpen nine to five. Closed Sundays. Post counter two to four.\n\nPolicy: first packet of seeds for a new farmer is at cost. Don\'t argue with policy.\n\n- O. Quince',
  },
  {
    id: 'hale_upgrades',
    from: 'hale',
    subject: 'Tools',
    when: { quest: { id: 'first_shipment', state: 'done' } },
    body: 'Saw your crate go down the hill. Good.\n\nYour grandmother\'s tools are worn. Bring one to the forge with copper bars and chimes and I\'ll make it better. Two days. Don\'t rush it. Rushed steel\'s brittle.\n\nYou\'ll be without it while I work. Plan for that.\n\n- H. Hask\n\nHrm.',
  },
  {
    id: 'oriel_crane',
    from: 'oriel',
    subject: 'On the crane in the square',
    when: { quest: { id: 'village_intro', state: 'done' } },
    body: 'Good evening, {player}.\n\nYou will have noticed the bronze crane on the column in our square. Visitors ask whether it is a monument. It is a forecast.\n\nShe turns with the wind and points to tomorrow. Beak to the Pass: bring your washing in. Beak to the river: mist by morning. Beak to the shrine: Sister Yew will tell you it means luck. It means wind.\n\nA Hask made her in 1031, and every Hask since has mended her once. Tobin has not yet. Do not mention it to his father.\n\nYour grandmother read the crane better than I ever did. I expect you will too.\n\nWith respect, and a little envy,\nO. Thane, Reeve of Kettlewick',
  },
  {
    id: 'posy_first_week',
    from: 'posy',
    subject: 'One week',
    when: { all: [{ year: 1 }, { day: [8, 28] }, { quest: { id: 'meet_posy', state: 'done' } }] },
    body: 'Sprout,\n\nOne week. I watched from the overlook. Don\'t look so surprised, the overlook is for watching.\n\nYour rows are crooked. Hers were crooked for the first year too. Nobody remembers that but me, so now you know.\n\nEat something that isn\'t a radish. Buns enclosed. Don\'t share them with Pim.\n\n- Posy',
    attachments: [{ type: 'item', id: 'sweet_bean_buns', qty: 3 }],
  },
] satisfies MailDef[];
