/**
 * Odessa Quince — talk lines. Owner: dialogue-b. Voice: docs/design/cast.md §Odessa (brisk lists, counts aloud,
 * "Right.", kindness disguised as policy; the price of everything). Over-the-counter chatter only; the shop system
 * adds the "Shop" choice itself.
 * Priority ladder: see posy.ts header (0 general … 10 birthday).
 */
import type { Condition, DialogueDef } from '@/core/schema';
import { beats } from './_beats';

const ID = 'odessa';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const all = (...c: Condition[]): Condition => ({ all: c });
const S = (season: 'spring' | 'summer' | 'autumn' | 'winter', chance?: number): Condition => (chance ? { season, chance } : { season });
const PANTRY: Condition = { map: 'int.pantry' };

const def: DialogueDef = {
  id: ID,
  intro: [
    "Right. The Lark's grandchild. Odessa Quince. Pantry, post hatch, and the only sums in the village that come out.",
    "Seeds on the left, staples on the right, letters at the hatch from two till four. If anything's moved, it was Pim.",
    "Policy is new farmers get a twist of radish seed on the house. Don't argue with policy. Next.",
  ],
  lines: [
  ...beats('odessa'),
    // ── Tier 0–2 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Right. Morning. List, please. Browsing's for people who didn't climb a mountain to get here."], when: T0 },
    { text: ["Seeds for the season you're in. A seed out of season is a very small, very expensive pebble."], when: T0 },
    { text: ["Ship what you grow in the crate on your farm. It sells overnight. Chimes by morning. Simple."], when: T0 },
    { text: ["Quality sells. A fine radish fetches more than a plain one. A radiant one, I'll frame. Then sell."], when: T0 },
    { text: ["Mail's at the hatch from two. Maribel takes the counter then.", "Don't let her talk you into noodles. Do, actually."], when: T0 },
    { text: ["Two radish twists, one hoe-handle, one ball of twine. Forty-four. Forty-five, forty-six, fifty. There. Next."], when: T0 },
    { text: ["Fen's prices are a story. Mine are a list. Lists are more restful."], when: T0 },
    { text: ["Policy is you take a bun with every seed order over a hundred. Don't argue with policy."], when: H(0, 3), emotion: 'happy' },

    // ── Tier 3–5 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Pim moved the turnips again. Turnips are now under T for 'treasure'. I know it was Pim."], when: T1, emotion: 'angry' },
    { text: ["Maribel's noodle cart takes more on a cold day than my whole shop. I'm proud. I'm also doing sums."], when: T1 },
    { text: ["Tam's barge is late. It's always late. I read the river board anyway. Every day. Habit is cheaper than worry."], when: T1, emotion: 'sad' },
    { text: ["Oriel wants lamp oil. I want slates on the roof. We'll argue till Sunday and buy both, smaller."], when: T1 },
    { text: ["Your grandmother paid in leeks for twenty years. Good leeks. I've never had better rent."], when: T1, emotion: 'happy' },
    { text: ["You've a good eye for a price. Don't let it make you mean. Mean is expensive in the long run."], when: T1 },
    { text: ["Nessa's late. Nessa's never late. ...There she is.", "Fastest feet on the mountain. I'll pretend I wasn't watching."], when: T1 },

    // ── Tier 6–8 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["You've never once asked to pay later. Do you know how rare that is up here?", "...Sit. Kettle's on. Policy."], when: T2, emotion: 'happy' },
    { text: ["Half the shelf behind me is 'on account'. People pay when they can. Or they don't. Either way they eat."], when: T2 },
    { text: ["I fell asleep on the ledger last night. Pim drew a moustache on me in ink.", "I served three customers before Maribel told me."], when: T2, emotion: 'happy' },
    { text: ["I'm tired, {player}. Don't tell anyone. I'm saying it to you because you won't make a fuss. Right. Back to it."], when: T2, emotion: 'sad' },
    { text: ["Maribel keeps a letter in her apron. Thinks I haven't seen. I wash the apron. I've seen. I'm waiting."], when: T2 },
    { text: ["I've started letting Pim count the till. He's honest with money. Only with money. It's a start."], when: T2, emotion: 'happy' },

    // ── Tier 9–10 ───────────────────────────────────────────────────────────────────────────────────
    { text: ["New policy. You don't pay for tea in this shop. Ever. I've written it in the ledger. In ink. Final."], when: T3, emotion: 'happy' },
    { text: ["The ledger closed on Sunday. Didn't open it again all day.", "First Sunday in twenty years. I took a walk. A walk!"], when: T3, emotion: 'happy' },
    { text: ["I'd have kept this shop open if the whole mountain left.", "You know that? For one customer. Well. Now I've two hundred."], when: T3 },
    { text: ["If you ever need anything — anything — you come to the side door. Not the counter. Family uses the side door."], when: T3 },

    // ── Seasons ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Mistbloom. Radish, mustard, snow peas, scallions, cabbage, broad beans. Rice seedlings for the wet steps."], when: S('spring') },
    { text: ["Spring stock in. Seeds run short by the second week. Buy early. Policy is I won't hold any. I'll hold some."], when: S('spring') },
    { text: ["Anything not harvested by the twenty-eighth dies with the season. Count your days before you sow. I do."], when: { season: ['spring', 'summer', 'autumn'], day: [18, 27], chance: 0.25 }, priority: 1 },
    { text: ["Seed potatoes? Not up here. Sweet potato slips in autumn. Taro for the wet steps. Write it down."], when: S('spring') },
    { text: ["Spring cleaning. Found a jar of buttons from 1170.", "Priced them. Someone will want a button. Someone always does."], when: S('spring'), emotion: 'happy' },
    { text: ["Highsun. Corn, cucumbers, gourds, melons, peppers, eggplant, millet, soy.", "Trellis crops want a frame. Buy twine."], when: S('summer') },
    { text: ["Summer means Maribel sells cold noodles and I sell everything warm at half price.", "Nobody wants warm. Except Garrick."], when: S('summer') },
    { text: ["Ice is a luxury in summer. Thessaly has the only ice house. She charges me in gossip. I pay in full."], when: S('summer'), emotion: 'happy' },
    { text: ["Storm at three, like clockwork. I close the shutters at quarter to.", "Lose fifteen minutes of trade. Save a window."], when: S('summer') },
    { text: ["Ginger's in season. Grows slow, sells well. Maren buys half of it. The other half she sends patients to buy."], when: S('summer') },
    { text: ["Lanternfall. Squash, sweet potato, carrot, ruby beans, chrysanthemum. Pickling jars at the back. Buy jars."], when: S('autumn') },
    { text: ["Autumn budget with Oriel. He asks for lamp oil, I ask for gutters.", "We shake hands. Nobody gets anything. Tradition."], when: S('autumn'), emotion: 'happy' },
    { text: ["Everyone's putting up winter stores. Rice, salt, oil, pickles.", "I sell out of salt every year. I order more every year."], when: S('autumn') },
    { text: ["Persimmons for drying. String them on the eaves. Pim will eat them. String them higher than Pim."], when: S('autumn') },
    { text: ["Paper lanterns for the festival: three chimes each, plain.", "Paint your own. Lune sells the painted ones. Hers are worth it."], when: { season: 'autumn', day: [15, 27], chance: 0.25 }, priority: 1 },
    { text: ["Stillsnow. Turnips, kale, daikon if you're brave. Most of the farm sleeps. You should too, a bit."], when: S('winter') },
    { text: ["Winter's slow. I do the year's books. Twice. Then once more, in case the second time was wrong."], when: S('winter') },
    { text: ["Tam comes home for Long Night. Every year. Twelve days.", "I count them backwards from the day he leaves. Bad habit."], when: S('winter'), emotion: 'sad' },
    { text: ["Candles, wicks, oil, wool. Winter's the season for light and warmth. And for people buying both on account."], when: S('winter') },
    { text: ["Fewer people up the road in snow. More letters. Nessa brings sacks. Everyone writes in winter. Nobody visits."], when: S('winter') },

    // ── Weather ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Rain. Umbrellas by the door. Policy is you borrow one free. Policy is also you bring it back. Pim."], when: { weather: 'rain', chance: 0.35 }, priority: 3 },
    { text: ["Rain waters every field on the mountain for free. Best deal you'll get all season. Don't waste the morning."], when: { weather: ['rain', 'storm'], chance: 0.35 }, priority: 3 },
    { text: ["Storm. Close the door behind you. Close it. Thank you. That door costs more than it looks."], when: { weather: 'storm', chance: 0.35 }, priority: 3 },
    { text: ["Mist. Road's empty till ten. I take stock. Seven sacks rice, nine millet, one of Pim's shoes. Peaceful."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["Mist's thick. Nessa'll be late. Letters at three, not two. I've put a sign up. Pim's added a drawing to it."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["The mist of eighty-eight. Hungry winter.", "We stretched rice with millet and millet with hope. I kept a list. I still have it."], when: all({ weather: 'mist', chance: 0.35 }, H(4)), priority: 3, emotion: 'sad' },
    { text: ["Snow. I've swept the step. I'll sweep it again at ten. And noon. It's not snow. It's a subscription."], when: { weather: 'snow', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Wind. Hold the door. The receipts go everywhere. Last time one ended up on the crane. Oriel signed it."], when: { weather: 'wind', chance: 0.35 }, priority: 3 },

    // ── Time and place: the Pantry ──────────────────────────────────────────────────────────────────
    { text: ["Early. We open at nine. ...Fine. I'm here, you're here. One sale. Then the door shuts again."], when: { time: [360, 540], chance: 0.25 }, priority: 1 },
    { text: ["Evening. I read the notice board at half five. Who needs what, who's selling. That's the real ledger."], when: { time: [1020, 1200], chance: 0.25 }, priority: 1 },
    { text: ["Fertilizer on the bottom shelf. Goes on before you plant, stays till harvest.", "Better soil, better grade, better price."], when: { ...PANTRY, chance: 0.15 }, priority: 2 },
    { text: ["Seeds are in twists of ten. Count the furrows before you buy.", "People always buy for a field they haven't dug yet."], when: { ...PANTRY, chance: 0.15 }, priority: 2 },
    { text: ["I'll buy crops at the counter too. Crate pays the same, but here you get conversation. That's free. Mostly."], when: { ...PANTRY, chance: 0.15 }, priority: 2 },
    { text: ["Post counter. Letter to Ostry, two chimes. Parcel, five. Love letters, free. Policy. Don't tell Pim."], when: { ...PANTRY, time: [840, 960], chance: 0.15 }, priority: 2, emotion: 'happy' },
    { text: ["Storeroom. Don't go back there.", "...If you hear a noise from the storeroom at dusk, it's Pim. Leave him. I'll go."], when: all({ ...PANTRY, chance: 0.15 }, H(4)), priority: 2 },
    { text: ["Market day. I was at Fen's cart at eight. Bought first.", "Always buy first. Second buyer pays for the first one's haggling."], when: { dayOfWeek: [1, 5], time: [500, 1560], chance: 0.3 }, priority: 2 },
    { text: ["Sunday. Shop's shut. I cook, I argue the budget, I have tea at Thessaly's. Then I count stock. For fun."], when: { dayOfWeek: 6, chance: 0.3 }, priority: 2 },
    { text: ["Monday. Berto's forty eggs. Counted twice. He says the second count is for luck. It's for me."], when: { dayOfWeek: 0, chance: 0.3 }, priority: 2, emotion: 'happy' },

    // ── Festivals ───────────────────────────────────────────────────────────────────────────────────
    { text: ["First Flush tomorrow. I run the prize table. Tally, ribbons, chimes. If Pim wins, recount."], when: { season: 'spring', day: 12 }, priority: 8 },
    { text: ["A flag on every stem. Prize table's by the crane.", "Nine cups, nine guesses. I keep the tally. Nobody argues with the tally."], when: { season: 'spring', day: 13 }, priority: 9 },
    { text: ["Viewing tomorrow. Gift exchange. Draw a name. Spend under twenty chimes. That's not policy. It's manners."], when: { season: 'spring', day: 25 }, priority: 8 },
    { text: ["Nine petals, one wish. I caught nine once.", "I wished for a working gutter. Still waiting. Wishes take their time."], when: { season: 'spring', day: 26 }, priority: 9, emotion: 'happy' },
    { text: ["Paddy Splash tomorrow. I tally the rows. Anselm will ask me to recount. I'll recount. Same number."], when: { season: 'summer', day: 10 }, priority: 8 },
    { text: ["Feet in, back bent, rows straight! I'm on the dyke with the slate. Splash me and I'll mark you down a row."], when: { season: 'summer', day: 11 }, priority: 9 },
    { text: ["Vigil tomorrow. Shop shuts early. I walk with Thessaly. We count fireflies and argue about the number."], when: { season: 'summer', day: 26 }, priority: 8 },
    { text: ["Walk soft. Linnet keeps the true count. I keep mine. Mine's usually closer. I don't say. It's the Vigil."], when: { season: 'summer', day: 27 }, priority: 9 },
    { text: ["Harvest Table tomorrow. I tally the dishes. Forty last year.", "Bring one. Bring a spoon. Somebody always forgets spoons."], when: { season: 'autumn', day: 13 }, priority: 8 },
    { text: ["For Oben, first. I've counted. Forty-one dishes, nine spoons short. I brought twelve. Policy."], when: { season: 'autumn', day: 14 }, priority: 9, emotion: 'happy' },
    { text: ["Lanternfall tomorrow. Paper's three chimes, paint's free if you bring your own brush. Lune's teaching at two."], when: { season: 'autumn', day: 27 }, priority: 8 },
    { text: ["Carry it down. I write the same thing on mine every year.", "'Come home.' Tam's on a barge. The river knows the way."], when: { season: 'autumn', day: 28 }, priority: 9, emotion: 'sad' },
    { text: ["Steam and Snow tomorrow. I run the ice-fishing scales with Thessaly.", "Weights are honest. People are another matter."], when: { season: 'winter', day: 11 }, priority: 8 },
    { text: ["Steam and snow. Scales are by the Tarn. Fish on, number down, no arguing. Thessaly argues. I let her."], when: { season: 'winter', day: 12 }, priority: 9 },
    { text: ["Long Night tomorrow. Tam's barge'll be at the foot of the Switchback by dusk.", "I'll be at the head of it waiting."], when: { season: 'winter', day: 27 }, priority: 8, emotion: 'happy' },
    { text: ["Light kept. A man on the Switchback with a sack and a terrible hat? That's Tam. Tell him I'm not waiting."], when: { season: 'winter', day: 28 }, priority: 9, emotion: 'happy' },

    // ── Birthday ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Birthday. Fifty-two. Maribel made a cake. Pim made a card that says 'Mum you are old but good at sums'. Fair."], when: { season: 'autumn', day: 10 }, priority: 10, emotion: 'happy' },

    // ── The village ─────────────────────────────────────────────────────────────────────────────────
    { text: ["Maribel's broth is the best thing on this mountain.", "I tell her it needs salt. It doesn't. Mothers have to say something."] },
    { text: ["Pim tried to sell Juno a frog for one chime.", "Then sold her the same frog back for two. He's either a crook or a merchant."], emotion: 'happy' },
    { text: ["Thessaly and I have had Sunday tea thirty years. She's never let me pay.", "So I bring cake. She hates my cake. She eats it."] },
    { text: ["Berto buys forty eggs on Mondays and says something lovely about each one.", "I've considered charging by the compliment."] },
    { text: ["Nessa runs the post on six days and a smile.", "I can't pay her what she's worth. So I pay her in buns. She knows."] },
    { text: ["Fen's prices go up when they see me and down when they see Pim.", "I've stopped asking why. Pim gets the change. I get to not notice."] },
    { text: ["Oriel Thane is the most honest man in the village and the worst with money.", "Those go together more than you'd think."] },
    { text: ["Ilka fixed my back step and wouldn't take chimes.", "I put a ham on her doorstep. She put it back. The ham's been round twice."], emotion: 'happy' },
    { text: ["Garrick buys a sweet every Sunday for 'whichever child needs it'. It's Pim. It's always Pim. Garrick knows."] },
    { text: ["Hale pays on the first of the month. Exact. Before I've asked.", "I've thought about marrying him for it. Then I remember Tam."], emotion: 'happy' },
    { text: ["Dorian Ashgrove asked if I stock 'city paper'. I stock paper. It's from Ostry. He was very relieved."] },

    // ── Lanterns ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Your toad lantern's lit. Glasshouse, I hear. Grow in winter?", "Then I'll buy in winter. Prices will be good. For you."], when: { flag: 'rite.loam' }, once: true, priority: 6 },
    { text: ["The Leaf's lit. Ysolde ordered double paper for her tasting cards.", "She's never ordered double anything. Good for trade."], when: { flag: 'rite.leaf' }, once: true, priority: 6 },
    { text: ["The ferry's running. Kesh wants a second oar-hand.", "I've written to Tam. 'There is work.' Three words. Took me an hour.", "{e:sad}Don't look at me like that. Go and buy something. ...Thank you."], when: { flag: 'rite.stream' }, once: true, priority: 6 },
    { text: ["Grove lantern. Sorrel's ordered three new baskets. Mushrooms are coming back. I'll stock drying racks."], when: { flag: 'rite.grove' }, once: true, priority: 6 },
    { text: ["Steamrest's hot. Berto ordered towels. Sixty. Sixty towels! He paid. In chimes. First. I had to sit down."], when: { flag: 'rite.hearth' }, once: true, priority: 6, emotion: 'surprised' },
    { text: ["Stone lantern's lit. Lower floors open. Expect delvers.", "Delvers buy rope, bread and bandages. I've tripled bandages."], when: { flag: 'rite.stone' }, once: true, priority: 6 },
    { text: ["Herd lantern. Bram's selling wool again. Wool!", "I'll stock it by Lanternfall. Knitting needles too. Posy'll be pleased."], when: { flag: 'rite.herd' }, once: true, priority: 6 },
    { text: ["The Night Market. In the square. Every week.", "Stalls, lamps, people from three steps up buying at my door after dark.", "{e:happy}I've never been open after dark. I've put the kettle on a stand outside. Policy."], when: { flag: 'rite.craft' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["All nine. I added up what the dark years cost this village.", "Took me a night. Then I tore it up. Some sums you don't keep."], when: { flag: 'rite.moon' }, once: true, priority: 7 },
    { text: ["Night Market nights I sell candles out the side door. Most I've ever sold. I may have to start sleeping."], when: { flag: 'rite.craft', chance: 0.3 } },

    // ── Once: confidences and stories ───────────────────────────────────────────────────────────────
    { text: ["Maribel's father died when she was four. Wenn. Fever. I opened the shop the next morning. People needed bread.", "I sold bread. I didn't cry till noon. Then I shut the door for an hour.", "That's the only hour I've ever shut it."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["There's no policy. There's never been a policy. I make them up so people take things without feeling they owe."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Tam proposed on a barge. In fog. Asked the wrong woman first.", "Then found me. Still the best thing he's ever said."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Your grandmother bought the same seeds every year. Same twist, same day. The year she didn't come in, I knew."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Pim hides in the storeroom at dusk. He's afraid of the dark.", "He thinks I don't know. I leave the lamp on in there."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["The ledger. It's in the red. Deep. Half the village. Years.", "If anyone asks, it balances. It does. In other ways."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Fen wanted thirty for a ladle. I said three. We drank a pot of tea without speaking.", "{e:happy}I got it for nine. Best afternoon of the season. The ladle's lovely."], when: all(H(1), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["I counted every lantern post in the village once. Hundred and six. Ninety-one dark, that year. I didn't sleep."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Maribel wants to go to cookery school. I know. I found the letter. I've wanted to say 'go' for a year.", "{e:sad}I'm afraid if I say it, she'll go. And if I don't, she'll stay and hate the noodles. Which is worse?"], when: all(H(7), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["When I was a girl the ropeway brought stock up in a day.", "Now it's Fen's yak and Nessa's back. I miss the ropeway. I miss being young."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Once a month I sweep the step of the shop next door.", "Empty since seventy-six. In case someone comes back. Someone might."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Tam's barge is sold. Letter came. He might come home for good, if there's work. ...If there's work.", "{e:happy}I laughed. Then I sat on the floor behind the counter for a bit. Don't tell Pim."], when: all(H(8), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },

    // ── Choices ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Has Pim offered you anything for sale today? Anything at all? Answer carefully."], when: { ...H(1), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "A frog. Two chimes.", reply: ["{e:angry}Two! He charged Juno one. Price gouging. I'm almost proud."], friendship: 20 },
      { text: "No.", reply: ["Then he's planning something. Thank you for the warning."], friendship: 10 },
      { text: "I bought it.", reply: ["{e:happy}Of course you did. Bring it back, I'll refund you. From Pim's pocket."], friendship: 15 },
    ] },
    { text: ["You're two chimes short. What do we do?"], when: { ...H(1), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "I'll put something back.", reply: ["Policy is short by two, you take it anyway. Don't argue with policy."], friendship: 25 },
      { text: "Pay you tomorrow?", reply: ["Policy is... right. Fine. Tomorrow. I'll forget. I won't forget."], friendship: 15 },
    ] },
    { text: ["Oriel wants lamp oil. I want a roof. If you were reeve, which first?"], when: { ...H(3), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "The roof. Lamps need a dry room.", reply: ["{e:happy}Thank you. Somebody with sense. I'll tell him a farmer agrees."], friendship: 25 },
      { text: "The oil. People need light.", reply: ["Hm. You sound like him. ...You both sound right. Annoying."], friendship: 15 },
    ] },
    { text: ["Maribel's letter. The cookery school. Do I tell her to go?"], when: { ...H(7), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Tell her to go. One season.", reply: ["{e:sad}One season. ...Policy. I'll call it policy. She can't argue with policy."], friendship: 30 },
      { text: "Let her decide.", reply: ["She's been waiting for me to decide. That's the trouble. I'll think."], friendship: 15 },
    ] },
    { text: ["Quick, sums. Twelve twists at twenty, less one in ten for the regulars. What's the total?"], when: { ...H(2), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Two hundred and sixteen.", reply: ["{e:happy}Right! Right. Come work the counter. I'll pay you in buns."], friendship: 25 },
      { text: "Two hundred and forty.", reply: ["Before the discount. Close. Regulars count. Remember the regulars."], friendship: 10 },
      { text: "Too much maths.", reply: ["Too much maths is how you lose money, {player}. Come in Sundays. I'll teach you."], friendship: 5 },
    ] },
  ],
  gift: {
    love: [
      "{e:happy}{item}. Right. Well. That's — thank you. Properly. I'll stop talking.",
      "{e:surprised}{item}! I priced one at Fen's. Thirty-eight. Policy says I can't accept. Policy's wrong.",
      "{e:happy}{item}. That goes in the ledger under 'gifts'. It's a short column. You've made it longer.",
      "{e:happy}Oh, {item}. Useful and lovely. The two best things a thing can be.",
    ],
    like: [
      "{item}. Right. Thank you. I'll find it a shelf.",
      "{e:happy}{item}. Very good. I'll use it. Nothing goes to waste here.",
      "{item}! Kind. Maribel, look. No, don't touch it.",
      "{e:happy}{item}. That's a good one. Thank you, {player}.",
    ],
    neutral: [
      "{item}. Thank you. I'll put it in stock. ...I'm joking. Mostly.",
      "Right. {item}. Thank you.",
      "{item}. Hm. I'll find a use. I always do.",
      "{item}. Very kind. Next?",
    ],
    dislike: [
      "{e:sad}{item}. That's another thing to dust. I have enough things to dust.",
      "{item}. Hm. Pim will love it. Which is a warning.",
      "{e:sad}...{item}. Thank you. It'll go in the back. With the other kindnesses.",
      "{item}. No shelf for that. I'll make one. Reluctantly.",
    ],
    hate: [
      "{e:angry}{item}? That's not a gift, that's a loss. Take it back.",
      "{e:angry}No. Not {item}. Not across my counter. Out.",
      "{e:angry}{item}. Did Pim tell you I'd like this? Pim's going to bed early.",
      "{e:angry}I'm writing this down, {player}. '{item}.' Under 'returns'.",
    ],
    birthday: [
      "{e:surprised}My birthday. Who told you? Maribel. Right. She's getting a talking-to. And a hug.",
      "{e:happy}A birthday present. Policy is I can't accept gifts. Policy is suspended today.",
      "{e:happy}For my birthday? Thank you. I'll write it in the ledger. Green ink. Green's for good days.",
      "{e:surprised}You remembered. Even Tam forgets, and he's had thirty years' practice.",
    ],
  },
};

export default def;
