/**
 * Fennick "Fen" Lorre (they/them) — travelling merchant, with Butter the pack-yak. Owner: dialogue-c.
 * In the valley only on Tuesday (dayOfWeek 1) and Saturday (5). Voice: sales patter, proverbs "from" places that may
 * not exist (Mardle Ford, the Saltings, Low Cobbet, Tarnish Cross, Upper Quill), consults Butter on prices, turns
 * personal questions into bargains. Secret (hinted from 6 bonds, said at 9+): born in Kettlewick, the blue-door house.
 * Priorities: 0 everyday · 1 weather and one-time confidences · 2 one-time choices · 4 lantern news · 5 festival · 6 birthday.
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import type { Season, Weather } from '@/core/types';
import { beats } from './_beats';

const ID = 'fen';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const S = (season: Season): Condition => ({ season });
const W = (...weather: Weather[]): Condition => ({ weather });
const D = (season: Season, day: number): Condition => ({ season, day });
const R = (rite: string): Condition => ({ flag: `rite.${rite}` });
const TUE = 1, SAT = 5;

const lines: DialogueLine[] = [
  ...beats('fen'),
  // ── Bonds 0–2: the patter ───────────────────────────────────────────────────
  { text: ["Step up, step up. Everything on this cart has a story, and half the stories are true."], when: T0, emotion: 'happy' },
  { text: ["Butter, a customer. Look honest. ...No, the other face."], when: T0 },
  { text: ["As they say in Mardle Ford: a coin in the hand is worth two in the river. Ask me how I know."], when: T0 },
  { text: ["You've your grandmother's way of looking at a price. As if it owes you money."], when: T0 },
  { text: ["Butter says you can have the friendly price. Butter's soft. I'm firm. We meet in the middle."], when: T0 },
  { text: ["New to the mountain? Then you'll want a rarity. Everyone new wants a rarity. Everyone old wants soup."], when: T0 },
  { text: ["Mind the left wheel. It's from Low Cobbet. Low Cobbet wheels have opinions about uphill."], when: T0 },

  // ── Bonds 3–5: shop talk turns to talk ──────────────────────────────────────
  { text: ["Sold a 'Warden charm' to a lowland buyer last month. Painted it myself.", "Funny thing. It's been warm in my pocket since. Not that one. The one I kept."], when: T1 },
  { text: ["Never sleep two nights in one valley — that's the road rule.", "...I've been breaking it in my head. Don't tell the road."], when: T1, emotion: 'sad' },
  { text: ["Lowlanders pay triple for home if you tell them it's from away. Write that down. I'll deny it."], when: T1 },
  { text: ["Butter likes you. Butter has never liked anybody quickly. It took her four years to like me."], when: T1, emotion: 'happy' },
  { text: ["The Saltings have a saying: the tide always comes home. It's the one thing they say that isn't about fish."], when: T1 },
  { text: ["Your gran paid my first price exactly once. Then she laughed for a week. I've never charged a Lark full since."], when: T1 },

  // ── Bonds 6–8: the wanderer slows ───────────────────────────────────────────
  { text: ["There's a house by the lower bridge with a faded blue door. I always walk past it slower.", "No reason. Good door."], when: T2 },
  { text: ["Thirty years Granny Posy's poured my tea without asking one question. Kindest thing on the mountain."], when: T2 },
  { text: ["I sit at the overlook at night and look up at the lanterns.", "Counting them. Don't tell Butter. She thinks I'm counting stock."], when: T2 },
  { text: ["Do you ever look at a place and think, if I stopped here, would it want me? ...Forget I asked. Buy a pot."], when: T2, emotion: 'sad' },
  { text: ["Kesh carves floats for people. He's carved one I haven't collected. I know which name's on it."], when: T2 },

  // ── Bonds 9–10: staying a little ────────────────────────────────────────────
  { text: ["Born up here. The blue-door house. My father stopped for love and the family never forgave him.", "I left at sixteen to prove I was a real Lorre. Turns out I'm a real something else."], when: T3, once: true, priority: 1 },
  { text: ["I slept two nights at the camp last week. Two. In one valley. Butter looked at me like I'd grown a horn."], when: T3, emotion: 'happy' },
  { text: ["If I took the blue-door house, I'd keep the cart. A house is just a cart that's stopped arguing."], when: T3 },
  { text: ["You're the only customer I'd give the price I'd give my own family. Don't haggle. It'll ruin it."], when: T3, emotion: 'blush' },

  // ── Arrivals, departures and the round ──────────────────────────────────────
  { text: ["Back again! Three days on the road and Butter sulked for all of them. Fresh stock, warm-ish prices."], when: { dayOfWeek: TUE, time: [360, 720] }, emotion: 'happy' },
  { text: ["Tuesday! Did Nessa beat me to your gate? Don't answer. Butter's sensitive."], when: { dayOfWeek: TUE, time: [360, 600] } },
  { text: ["Saturday stock is the good stock. Tuesday stock is the stock I couldn't sell in the lowlands."], when: { dayOfWeek: SAT, time: [360, 720] } },
  { text: ["Off at first light. Two nights away, then I'm back Tuesday, if the road and the yak agree."], when: { dayOfWeek: SAT, time: [960, 1560] } },
  { text: ["Packing up. If you want anything, want it quickly. Butter's already facing downhill."], when: { time: [1050, 1110] } },
  { text: ["Away three days now. If you need something special, tell me today. I'll carry it up Saturday or blame Butter."], when: { dayOfWeek: TUE, time: [960, 1560] } },

  // ── What sells, what I'll carry ─────────────────────────────────────────────
  { text: ["Lowlanders pay double for anything with mist on it.", "Breath tea. Dewcap. That glowing lichen. They frame the lichen."], when: H(1) },
  { text: ["Pickles travel. Jam travels. Fresh fish does not travel. Fresh fish arrives as an argument."], when: H(1) },
  { text: ["The cart turns over every visit. If you see a rarity you want, buy it then. I may never find its twin."], when: H(0) },
  { text: ["Want seeds that don't grow here? I bring a few. Some grow anyway. Mountains are stubborn and so are seeds."], when: H(2) },
  { text: ["Good tea sells in any valley. Festival-grade sells in every valley twice."], when: H(2) },
  { text: ["Next time I'll bring something from the Saltings.", "Or Upper Quill. Butter decides by which way she turns at the fork."], when: H(1) },

  // ── Seasons ─────────────────────────────────────────────────────────────────
  { text: ["Spring on the road is mud to the axle. Spring up here is mud to the axle, but prettier."], when: S('spring') },
  { text: ["First-flush tea is the only thing I'll trade a whole string for without haggling. Write it on your hand."], when: S('spring') },
  { text: ["Wild ginger's up in Whisperstalk. Not that I'd know.", "Ask Sorrel. She'll look at me and say nothing, very loudly."], when: S('spring') },
  { text: ["Mistblossom in the lowlands is a rumour. Up here it's a nuisance in your hat. I prefer the nuisance."], when: S('spring') },
  { text: ["Summer's thirsty on the road. Butter drinks a river a day and complains it's warm."], when: S('summer') },
  { text: ["Highsun storms come down the mountain at three like they've got an appointment. I keep a tarp handy."], when: S('summer') },
  { text: ["Dried fruit's the summer trade. People forget winter in summer. I remind them. For a price."], when: S('summer') },
  { text: ["The Firefly Vigil's the one night I shut the cart early.", "No reason. Lights hooded. Feels like the shrine at dusk."], when: S('summer') },
  { text: ["Lanternfall's my season. Clear roads, cold nights, people buying candles. Butter grows her coat in."], when: S('autumn') },
  { text: ["You can see Ostry's smoke from the overlook this time of year. I look the other way. Uphill's better."], when: S('autumn') },
  { text: ["Chestnut honey, if you have it. I'll take every jar. Don't ask what for. Fine. For me."], when: S('autumn') },
  { text: ["Autumn's when the lowland buyers want 'mountain charm'. I sell them persimmons and tell them it's charm."], when: S('autumn') },
  { text: ["Winter. The road ices at the Ladder Rapids and Butter walks it like she owns it. She does, mostly."], when: S('winter') },
  { text: ["Hale lets me warm my hands at the forge. He doesn't talk. I don't talk. We're very good company."], when: S('winter') },
  { text: ["Wool sells in winter. Wool sells in summer to people who've forgotten winter. Wool always sells."], when: S('winter') },
  { text: ["Long Night's the one I always leave before.", "The lanterns, all at once. It's... a lot of light for a road person."], when: S('winter'), emotion: 'sad' },

  { text: ["Mistbloom stock: seed packets and rain capes. Everybody forgets one or the other. I sell both. Twice."], when: S('spring') },
  { text: ["Summer the lowland buyers want ice. I don't sell ice. I sell stories about ice. Lighter to carry."], when: S('summer') },
  { text: ["Persimmons drying on the cart roof. Butter eats the low ones. It's a tax. She's the tax office."], when: S('autumn') },
  { text: ["Winter visits are short. Up by noon, down by dusk. The road freezes fast. So do merchants."], when: S('winter') },
  // ── Weather ─────────────────────────────────────────────────────────────────
  { text: ["Rain! Cart's under the old ropeway station. Dry stock, damp merchant, firm prices."], when: W('rain'), priority: 1 },
  { text: ["Wet day. Supper at Granny Posy's tonight. She says I'm a stray. She feeds strays."], when: W('rain', 'storm'), priority: 1 },
  { text: ["Storm. Butter won't move in a storm. I've learned to call it 'stocktaking'."], when: W('storm'), priority: 1 },
  { text: ["Mist. Can't see the stock, can't see the customer, can't see the cliff. Best day for honest prices."], when: W('mist'), priority: 1 },
  { text: ["The mist-reader passed the cart this morning.", "Said 'the Herd dreams of bells' and kept walking. Paid nothing. Fair."], when: W('mist'), priority: 1 },
  { text: ["Snow on the Switchback. Cart's at the station. Butter's in her element. I'm in four coats."], when: W('snow'), priority: 1 },
  { text: ["Wind's got the pans singing. As they say at Tarnish Cross: if it rattles, it's still attached."], when: W('wind'), priority: 1 },

  // ── Places ──────────────────────────────────────────────────────────────────
  { text: ["Noodles at Maribel's cart. The only meal on my route I don't have to bargain for. She just knows."], when: { map: 'kettlewick' } },
  { text: ["Odessa and I haggle every visit. She wins. I let her think I let her win. She knows. It's a dance."], when: { map: 'int.pantry' } },
  { text: ["Granny Posy's kettle has been on since before I was born. ...So I'm told. By people."], when: { map: 'int.wick_cottage' } },
  { text: ["Camp's simple. A fire, a tarp, a yak. Everything a person needs, if they don't need much."], when: { map: 'terrace_road', time: [1110, 1260] } },
  { text: ["The overlook. From here every lantern in Kettlewick looks like it's lit for you. It's a trick. A good trick."], when: { map: 'terrace_road', time: [1260, 1560] } },
  { text: ["The ropeway car still hangs over the drop.", "I've sold three stories about what's in it. All different. All lies."], when: { map: 'terrace_road', time: [420, 1050] } },
  { text: ["Hale's forge is warmer than my whole route. He knows it. He says nothing. Warmth is his whole speech."], when: { map: 'int.smithy' } },

  // ── Festivals (Fen sells at every one) ──────────────────────────────────────
  { text: ["First Flush! Bring me a tin of today's best and I'll bow to you. Deeply. With Butter."], when: D('spring', 13), priority: 5 },
  { text: ["Viewing day. Festival stock: blossom cakes and paper streamers. Half-price for anyone who's crying."], when: D('spring', 26), priority: 5 },
  { text: ["Paddy Splash. I sell towels. Nobody thinks to bring a towel to a paddy. Every year. Bless them."], when: D('summer', 11), priority: 5 },
  { text: ["Firefly Vigil. The cart's hooded. Whatever you buy tonight, buy it in a whisper."], when: D('summer', 27), priority: 5 },
  { text: ["Harvest Table. I bring a dish every year. Nobody knows it's mine. It's the honest one."], when: D('autumn', 14), priority: 5 },
  { text: ["Lanternfall. Paper, paint, wicks. I sell the lanterns. I don't float one. Never have.", "...Maybe I'll buy one off myself. See how it feels."], when: D('autumn', 28), priority: 5 },
  { text: ["Steam and Snow. Mittens, scarves, a very small hot drink. Everything a cold fair forgets."], when: D('winter', 12), priority: 5 },
  { text: ["Long Night. I'm usually halfway down the mountain before the first lantern catches.", "...I'm still here. Look at that. Still here."], when: D('winter', 28), priority: 5, emotion: 'sad' },
  { text: ["Birthday? Who told you. Was it Posy? It was Posy.", "{e:happy}...Fine. Butter gets an apple. I get a day off from lying about my age."], when: D('autumn', 23), priority: 6 },

  // ── The lanterns ────────────────────────────────────────────────────────────
  { text: ["Your soil's breathing. I stopped the cart at your gate to look. Didn't charge myself for the view."], when: R('loam'), once: true, priority: 4 },
  { text: ["Something stole my hat on the high bend and gave it back with a tea flower in the band. Best hat I own now."], when: R('leaf'), once: true, priority: 4, emotion: 'happy' },
  { text: ["Ferry's running. Kesh took me across. He gave me a float without a word.", "I haven't looked at the name. I know the name."], when: { ...R('stream'), ...H(5) }, once: true, priority: 4, emotion: 'sad' },
  { text: ["Steamrest's hot again. Berto sat me down and fed me till I couldn't argue.", "Oben's custom, he says. Rude to refuse."], when: R('hearth'), once: true, priority: 4 },
  { text: ["The Night Market's open. A stall's been set aside. Odessa says it's 'for a yak'. I'm considering the offer."], when: R('craft'), once: true, priority: 4, emotion: 'happy' },
  { text: ["Bells on the High Pasture rang with no wind. Butter stopped dead and bowed her head. I've never seen her bow."], when: R('herd'), once: true, priority: 4 },
  { text: ["A fox walked beside the cart in the mist yesterday.", "Glowing tail. Didn't buy anything. Very rude, very beautiful."], when: R('grove'), once: true, priority: 4 },
  { text: ["The lower Stair's open. Delvers want lamps, rope, bread that keeps.", "Business is good. I'm still worried for them."], when: R('stone'), once: true, priority: 4 },
  { text: ["You lit the last one. From the overlook it's every light on the mountain at once.", "Somewhere up there is a house with a blue door. I could see it. Lit."], when: R('moon'), once: true, priority: 4 },

  // ── The village ─────────────────────────────────────────────────────────────
  { text: ["Nessa and I race to your mailbox on Tuesdays. She always wins. I always let her. One of those is true."] },
  { text: ["Pim once paid me in frog. Live frog. Called it 'change'. I accepted. Butter has not forgiven either of us."] },
  { text: ["Juno bought my 'lowland butterfly'. Then told me exactly which mountain moth it was and what paint I'd used."] },
  { text: ["Old Garrick knows something about me he's never said. We nod at each other like two men holding the same rope."] },
  { text: ["Thessaly buys my sea salt. She licks a grain and names the beach it came from. She's never wrong. Terrifying."] },
  { text: ["Berto calls me 'the wanderer'. Dramatically. With an arm. I've started doing the arm back."] },
  { text: ["Linnet asks where I've been and writes it on her map. Some of the places I made up are on that map now."] },
  { text: ["Yew bought a chess piece from me. A queen. Said she'd lose it by Friday. She did, on move three."] },
  { text: ["Bram buys nothing and waves from the pasture. Best customer relationship I have. No disputes."] },

  // ── Once: bargains and confessions ──────────────────────────────────────────
  { text: ["Where am I from? Ah. That's a question with a price on it.", "Two chimes. No? Then it's a secret, and secrets are free."], when: H(1), once: true, priority: 1 },
  { text: ["Butter would like to know: do you bring her hay, or are you one of those people who just admire her?"], when: H(1), once: true, priority: 2, choices: [
    { text: "Next time, hay.", reply: ["{e:happy}She heard. She's chewing at you already. That's affection, in yak."], friendship: 15 },
    { text: "I just admire her.", reply: ["Many do. Few are remembered. Butter keeps a list."], friendship: 0 },
  ] },
  { text: ["Haggling lesson. I say ten chimes. You say?"], when: H(0), once: true, priority: 2, choices: [
    { text: "Six.", reply: ["Six! Butter, they've been trained. Seven and a story about Mardle Ford. Done."], friendship: 15 },
    { text: "Ten's fair.", reply: ["{e:surprised}Fair? FAIR? Never say fair to a Lorre. We'll be ruined. Both of us."], friendship: 5 },
    { text: "Two, and I carry the bags.", reply: ["{e:happy}Ha! You'd do well on the road. Don't. But you would."], friendship: 20 },
  ] },
  { text: ["Here's a riddle from Upper Quill. What do you sell that you keep after you sell it?", "...Your word. Upper Quill folk are very smug about that one."], when: H(2), once: true, priority: 1 },
  { text: ["If someone in the village asked whether you'd seen me pick ginger in Whisperstalk, what would you say?"], when: H(3), once: true, priority: 2, choices: [
    { text: "Seen who?", reply: ["{e:happy}Ah. A natural. Take a candied plum. Take two. You're an accomplice now."], friendship: 15 },
    { text: "That it's honest work.", reply: ["It is. It's just dishonest selling. ...You're right. It's the selling that's the trouble."], friendship: 10 },
  ] },
  { text: ["Posy knows. Garrick knows. If you told the rest, I'd understand. Would you?"], when: H(7), once: true, priority: 2, choices: [
    { text: "It's yours to tell.", reply: ["{e:sad}Mine. ...Yes. And I'll tell it. On a day with no wind, at a door I can open."], friendship: 25 },
    { text: "You should tell them.", reply: ["Should. Every road sign says 'should'. I'll get there. Slower than you'd like."], friendship: 10 },
  ] },
  { text: ["As they say on the coast road: never buy a boat from a man who walks.", "...I've never seen the coast. Don't tell Nessa."], when: H(2), once: true, priority: 1 },
  { text: ["Butter's real name is Buttercup Lorre the Third. The first two were also very good yaks."], when: H(4), once: true, priority: 1, emotion: 'happy' },
  { text: ["Butter's favouring her off hind leg. Rest her a fortnight up here, or push on to the lowland fair?"], when: H(5), once: true, priority: 2, choices: [
    { text: "Rest her. Stay a while.", reply: ["{e:sad}Stay. A fortnight in one valley. ...Butter, you hear that? The farmer's taking your side."], friendship: 20 },
    { text: "Push on. She's tough.", reply: ["She is. I'm not. ...I'll rest her. You were testing me. Weren't you."], friendship: 5 },
  ] },
];

export default {
  id: ID,
  intro: [
    "A new face on the Switchback! Fennick Lorre — Fen — merchant of rarities. And this is Butter.",
    "Butter is the brains. I'm the patter. If a price seems high, it's Butter's. If it seems fair, it's mine.",
  ],
  lines,
  gift: {
    love: [
      "{e:surprised}A {item}. You can't buy this in any valley I know. I'd know. ...Thank you. Properly.",
      "{e:happy}This one's not for the cart. This one's for me. Don't tell Butter. She'll want half.",
      "{e:surprised}A {item}? Where did you— no. Don't tell me. Let me pretend it came a long way.",
      "{e:happy}This smells like the mountain. Exactly like. I'll keep it somewhere I'll find it on a bad day.",
    ],
    like: [
      "A {item}! Good trade goods. I'll not sell it. Probably. Butter, look.",
      "Kind of you. A {item} travels well. So do I. We'll get on.",
      "Ah, a {item}. As they say at Mardle Ford, a gift is a debt that smiles.",
      "Thank you. I'll find this a good home. Possibly my own pocket.",
    ],
    neutral: [
      "A {item}. Hm. I can sell that to someone in the lowlands who doesn't know better.",
      "Thank you. Butter, write it down. We received a {item}.",
      "Well! A {item}. The road provides. Sometimes oddly.",
      "Much obliged. I'll find someone it suits.",
    ],
    dislike: [
      "Ah. A {item}. That won't survive the Switchback in my pack. Nothing delicate does.",
      "That's... fragile. Or soon to be smelly. Possibly both. Thank you for the thought.",
      "{e:sad}I'd only ruin it on the road. Keep it for someone who stays put.",
      "Hm. Butter's giving it a look. Butter's looks are rarely wrong.",
    ],
    hate: [
      "{e:angry}A lowland trinket. Up here? That's like bringing sand to the beach. Please, no.",
      "{e:angry}Butter refuses to stand downwind of it. I respect Butter's choices.",
      "{e:angry}No. I'll carry a lot of things. Not that.",
      "{e:angry}Is this a test? I'm failing it on purpose. Take it back.",
    ],
    birthday: [
      "{e:surprised}For my birthday? Nobody on the road keeps birthdays. ...You're not on the road. Thank you.",
      "{e:happy}A birthday gift. Butter, we've been seen. Look dignified.",
      "Posy told you, didn't she. Tell her thank you. Then don't tell her I said so.",
      "{e:blush}Forty-something years and a gift on the day. That's a first in a long while.",
    ],
  },
} satisfies DialogueDef;
