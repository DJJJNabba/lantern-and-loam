/**
 * Madam Ysolde Crane — talk lines. Owner: dialogue-b. Voice: docs/design/cast.md §Ysolde (exacting, formal, NO
 * contractions, single-word verdicts, "one" when she means herself and is embarrassed; rare devastating warmth).
 * Teaches tea grading through talk: Leaf, Liquor, Nose, Return; Kitchen / Guest / Festival / Lantern.
 * Priority ladder: see posy.ts header (0 general … 10 birthday).
 */
import type { Condition, DialogueDef } from '@/core/schema';
import { beats } from './_beats';

const ID = 'ysolde';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const all = (...c: Condition[]): Condition => ({ all: c });
const S = (season: 'spring' | 'summer' | 'autumn' | 'winter', chance?: number): Condition => (chance ? { season, chance } : { season });
const SHOP: Condition = { map: 'int.teahouse' };

const def: DialogueDef = {
  id: ID,
  intro: [
    "Ysolde Crane. The Kettle & Crane has been in my family since nine hundred and twelve. You may look. Do not lean.",
    "You are the Lark's grandchild. Hm. You have her hands. Whether you have her palate remains to be seen.",
    "Bring me your tea when you have made some. I shall tell you the truth about it. Few people here will.",
  ],
  lines: [
  ...beats('ysolde'),
    // ── Tier 0–2 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Good morning. Sit straight. Tea poured for a slouch tastes of slouch. That is not a proverb. It is a fact."], when: T0 },
    { text: ["Never pour your own first cup in a teahouse. The host pours.", "You turn the cup a quarter on the table. That is thanks."], when: T0 },
    { text: ["Do not stir. Do not blow. Wait. Tea rewards those who wait and punishes those who fidget. Like most things."], when: T0 },
    { text: ["If you want more hot water, leave the lid ajar. One does not call out. This is not the inn."], when: T0 },
    { text: ["The grades are four. Kitchen, Guest, Festival, Lantern. Most tea is Kitchen. There is no shame in Kitchen."], when: T0 },
    { text: ["You have come in mud to the knee. The mat is for that. ...Thank you. Adequate."], when: T0 },
    { text: ["Your grandmother poured with her left hand on the lid. Always. You may stop staring at my sleeves now."], when: T0 },
    { text: ["Kettle Green is the forgiving bush. Start with it. You will need forgiving. Everyone does, the first year."], when: H(0, 3) },

    // ── Tier 3–5 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["One judges in order. Leaf first, dry, in the hand. Shape, colour, evenness. A ragged leaf is a hurried picker."], when: T1 },
    { text: ["Liquor second. Pour into a white cup.", "Clear, bright, the colour true to its kind. Cloudy means careless firing."], when: T1 },
    { text: ["Nose third. From the lid, not the cup. Breathe in once. Again, if you must. A third time is showing off."], when: T1 },
    { text: ["Return last. It matters most. Swallow, and wait a full minute.", "Good tea comes back to visit. Poor tea does not call."], when: T1 },
    { text: ["Wren poured me a second steep yesterday that was very nearly correct. One did not tell her. One wrote it down."], when: T1 },
    { text: ["Posy Wick came in, ordered a pot, called it honest, and drank four cups. Fifty years. Nothing changes. Good."], when: T1, emotion: 'happy' },
    { text: ["My master said 'acceptable' twice in nine years. I counted. I swore I would count less.", "{e:sad}I count anyway. Every 'adequate' I give Wren. Four, so far."], when: T1, emotion: 'sad' },

    // ── Tier 6–8 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["I keep a drawer of Wren's failed cups. Notes, dates, what she changed.", "It is labelled 'Progress'. It is very full."], when: T2 },
    { text: ["My master burned my notes when I left him. I keep hers. That is the whole of my philosophy of teaching."], when: T2, emotion: 'sad' },
    { text: ["One has not brewed a cup one liked since your grandmother died. The leaf is the same. The cup is not."], when: T2, emotion: 'sad' },
    { text: ["Your tea is improving. Do not smile. You will spill. ...Very well. Smile. Over the drain."], when: T2, emotion: 'happy' },
    { text: ["Monday mornings I walk to the overlook and look at your terraces.", "I used to look at hers. It is much the same view."], when: T2 },
    { text: ["Sit. I shall pour. No. I insist. I have poured for lowland lords who did not deserve it. You do."], when: T2 },

    // ── Tier 9–10 ───────────────────────────────────────────────────────────────────────────────────
    { text: ["When I am gone, Wren will have the seal and you will have a chair at table one.", "Posy's chair. She will not mind. She will."], when: T3, emotion: 'happy' },
    { text: ["One finds one says 'good' more often lately. It is alarming. I blame you. I am grateful. Both."], when: T3, emotion: 'happy' },
    { text: ["Your grandmother would have been insufferable about you. She would have been right to be."], when: T3 },
    { text: ["I told Wren, out loud, that her second steep is better than mine.", "{e:happy}Then one had to sit. Wren held the kettle. Neither of us spoke for some time. It was very good."], when: all(T3, { chance: 0.6 }), emotion: 'happy' },

    // ── Seasons ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Mistbloom. First flush in the second week.", "Pick young, pick in the morning, pick only the flag. Bud and one leaf."], when: S('spring') },
    { text: ["Spring leaf is for green tea. Do not oxidise it.", "Wither, roll, fire. It should taste of the morning it was picked."], when: S('spring') },
    { text: ["Snowbud on the high step makes white tea. Buds only, dried in the sun. Slow. Worth it. Most slow things are."], when: S('spring') },
    { text: ["The Shrine Plum is in flower. One walked up before opening and stood under it.", "One did not 'listen'. One stood."], when: S('spring') },
    { text: ["Late frost burns the young tips brown. Look before you pick.", "A scorched leaf in the basket shames the whole basket."], when: { season: 'spring', day: [1, 18], chance: 0.25 }, priority: 1 },
    { text: ["Highsun. The leaf grows fast and coarse.", "Summer tea wants longer oxidation. Oolong, or black. Let the heat do work."], when: S('summer') },
    { text: ["Embertip likes heat. It grows by the vents at Steamrest. Red-tipped. Makes a malty black. Do not try it green."], when: S('summer') },
    { text: ["Summer guests ask for cold tea. One provides it. One does not watch them drink it."], when: S('summer') },
    { text: ["Hold the cup with one hand in summer. Two hands in winter. Do not ask why. It is not a rule. It is sense."], when: S('summer') },
    { text: ["Storms by afternoon. Pick before noon. Wet leaf withers badly; it sulks on the rack and turns to hay."], when: S('summer') },
    { text: ["Lanternfall. Autumn flush is quieter than spring. Deeper.", "Like an old voice. Some prefer it. One does, privately."], when: S('autumn') },
    { text: ["Chrysanthemum is in. Blending flowers into tea is acceptable. Hiding bad tea behind flowers is not."], when: S('autumn') },
    { text: ["The cellar is cool enough now for brick tea.", "Press coarse leaf hard and leave it years. It improves. So, rarely, do people."], when: S('autumn') },
    { text: ["Persimmons on the teahouse step. Wren put them there.", "She says they are 'cheerful'. One has allowed them to stay."], when: S('autumn') },
    { text: ["The good cups come out for Lanternfall.", "Each one older than the village school. Do not touch them. Admire them."], when: S('autumn') },
    { text: ["Stillsnow. The bushes sleep. The cellar does not. This is the season for tasting what one put away."], when: S('winter') },
    { text: ["Butter tea on the High Shelf in winter. Strong black, goat butter, salt.", "One does not approve. One drinks it anyway."], when: S('winter') },
    { text: ["Two hands on the cup. Sit near the stove.", "Winter tea should be strong enough to stand a spoon in. Do not stand a spoon in it."], when: S('winter') },
    { text: ["Your grandmother died in Stillsnow. She sent me a note that morning.", "'Too much rain on the Ribbon. Tell Posy nothing.'"], when: all(S('winter', 0.3), H(6)), emotion: 'sad' },
    { text: ["In winter one writes. Ledgers, tasting notes. Letters one does not send. It passes the evenings."], when: S('winter') },

    // ── Weather ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Mist in the garden at dawn. One stood in it. Do not speak to me before nine on a mist day. Wren knows."], when: { weather: 'mist', time: [360, 600], chance: 0.35 }, priority: 3 },
    { text: ["Pick in mist. Breath tea is sweeter. It is not folklore. The leaf closes against the cold and keeps its sugar."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["This is the grey, not the breath. Cold and heavy. It scalds the tips. Cover young bushes, or lose the flush."], when: { weather: 'mist', notFlag: 'rite.leaf', chance: 0.35 }, priority: 3 },
    { text: ["The mist is softer since Pekoe woke. The tips come in unscorched. One noticed. One said nothing. Until now."], when: { weather: 'mist', flag: 'rite.leaf', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Rain. One drinks a single cup alone at table three. That is not an invitation. ...Sit, then. Quietly."], when: { weather: 'rain', chance: 0.35 }, priority: 3 },
    { text: ["Never pick in rain. Wet leaf will not wither evenly. Wait a dry day. The bush will not run away."], when: { weather: ['rain', 'storm'], chance: 0.35 }, priority: 3 },
    { text: ["Thunder. The cups ring on the shelf. One finds it rather beautiful. One also moves the good cups."], when: { weather: 'storm', chance: 0.35 }, priority: 3 },
    { text: ["Snow. Hold your cup with both hands. Wait until it is a little cooler than you want. Then wait more."], when: { weather: 'snow', chance: 0.35 }, priority: 3 },
    { text: ["A dry wind. Withering racks dry too fast in wind.", "Bring them in, or the leaf goes papery and tastes of envelopes."], when: { weather: 'wind', chance: 0.35 }, priority: 3 },

    // ── Time and place: the teahouse ────────────────────────────────────────────────────────────────
    { text: ["First pot is at eight for regulars. You are not yet a regular. You are on the list. It is a short list."], when: { time: [360, 600], chance: 0.25 }, priority: 1 },
    { text: ["Evening. One sits on the bench by the crane at six and watches the village light.", "It is the best tea of the day. No tea."], when: { time: [1050, 1320], chance: 0.25 }, priority: 1 },
    { text: ["Water just off the boil for green. Off the boil, I said.", "Not boiling. Not lukewarm. Off. Listen for the kettle sighing."], when: { ...SHOP, chance: 0.15 }, priority: 2 },
    { text: ["Oolong wants hotter water than green, black hotter still.", "White wants patience and cooler water than you think."], when: { ...SHOP, chance: 0.15 }, priority: 2 },
    { text: ["The first pour of every new batch goes down the drain for Pekoe.", "Wren calls it waste. Wren does it anyway. Good."], when: { ...SHOP, chance: 0.15 }, priority: 2 },
    { text: ["Bring your tea to the tasting table at half past twelve.", "One grades in silence. Do not watch my face. It will not help."], when: { ...SHOP, time: [600, 780], chance: 0.15 }, priority: 2 },
    { text: ["Crane's Neck cuttings are not for sale. They are for people I like. You are not on that list. Yet."], when: all({ ...SHOP, chance: 0.15 }, H(0, 5)), priority: 2 },
    { text: ["Here. A Crane's Neck cutting. Do not thank me. Do not kill it. Those are the same request."], when: all({ ...SHOP, chance: 0.09 }, H(6)), once: true, priority: 1 },
    { text: ["The tail of the pot goes to the eldest at the table.", "If you are the eldest, to the youngest. Today that is you. Drink."], when: { ...SHOP, chance: 0.15 }, priority: 2 },
    { text: ["Monday. The teahouse is closed. One is closed also.", "...You may walk with me as far as the overlook. In silence."], when: { dayOfWeek: 0, chance: 0.3 }, priority: 2 },
    { text: ["Sunday. Wren's lesson at noon. Today, the second steep.", "If she breathes while pouring, it will be a good lesson."], when: { dayOfWeek: 6, chance: 0.3 }, priority: 2 },
    { text: ["The merchant is in the square with that animal. Fen sells good salt and terrible tea. Buy the salt."], when: { dayOfWeek: [1, 5], chance: 0.3 }, priority: 2 },

    // ── Festivals ───────────────────────────────────────────────────────────────────────────────────
    { text: ["First Flush tomorrow. One judges. One sleeps poorly before.", "One has done so for thirty years. Do not mention it."], when: { season: 'spring', day: 12 }, priority: 8 },
    { text: ["First to Pekoe. Nine cups, blind. Name the cultivar and the grade.", "If Posy Wick shouts the answer, ignore her. She is often right."], when: { season: 'spring', day: 13 }, priority: 9 },
    { text: ["The Viewing tomorrow. One will sit under the mistblossom for exactly one hour. One will enjoy it, in private."], when: { season: 'spring', day: 25 }, priority: 8 },
    { text: ["She is breathing pink. Pickled blossom tea, a sliver of rice cake, silence at noon. Adequate. More than."], when: { season: 'spring', day: 26 }, priority: 9 },
    { text: ["Paddy Splash tomorrow. One does not attend paddies. One sends iced barley tea and a chair for the reeve."], when: { season: 'summer', day: 10 }, priority: 8 },
    { text: ["One is not here. One is at the paddy edge, under an umbrella, in case anyone requires judgement on ducks."], when: { season: 'summer', day: 11 }, priority: 9 },
    { text: ["The Vigil tomorrow. Cold mint tea, nothing hot. One walks alone.", "That is a choice. You may ask me again tomorrow."], when: { season: 'summer', day: 26 }, priority: 8 },
    { text: ["Walk soft. ...If you are walking. One would not object to company as far as Oldbridge. One is not asking."], when: { season: 'summer', day: 27 }, priority: 9 },
    { text: ["Harvest Table tomorrow. One brings a pot of the year's best leaf and stands by it.", "People come to the tea. Not to me."], when: { season: 'autumn', day: 13 }, priority: 8 },
    { text: ["For Oben, first. Try Berto's chestnut. Do not try Dorian's lowland biscuits. One has. Once."], when: { season: 'autumn', day: 14 }, priority: 9 },
    { text: ["Lanternfall tomorrow. One paints a lantern every year and lets it go. One does not say what is written on it."], when: { season: 'autumn', day: 27 }, priority: 8 },
    { text: ["Carry it down. ...My lantern is the plain one.", "White paper, a crane, one stroke left unfinished. Do not look for it."], when: { season: 'autumn', day: 28 }, priority: 9 },
    { text: ["Steam and Snow tomorrow. One serves tea at the springs. In the cold. In a coat. With dignity."], when: { season: 'winter', day: 11 }, priority: 8 },
    { text: ["Steam and snow. Ginger tea, two hands on the cup. Pim's snow sculpture is, one is told, a duck. Adequate duck."], when: { season: 'winter', day: 12 }, priority: 9 },
    { text: ["Long Night tomorrow. The tail of every pot in the village goes to the eldest.", "In this village that is often Posy Wick."], when: { season: 'winter', day: 27 }, priority: 8 },
    { text: ["Light kept. One will stand at the back while the names are said. Stand with me, if you like. Do not speak."], when: { season: 'winter', day: 28 }, priority: 9 },

    // ── Birthday ────────────────────────────────────────────────────────────────────────────────────
    { text: ["It is my birthday. Wren has baked something. It contains sugar. One will eat it. With a fork. Graciously."], when: { season: 'winter', day: 22 }, priority: 10, emotion: 'happy' },

    // ── The village ─────────────────────────────────────────────────────────────────────────────────
    { text: ["Wren still holds her breath to pour. One has rehearsed telling her to breathe.", "One rehearses in the cellar. The bricks are unmoved."] },
    { text: ["Wren failed an exam in the lowlands. Twice. She thinks I do not know.", "I know. It does not matter. The only exam left is mine."], when: H(5), emotion: 'sad' },
    { text: ["Posy Wick believes the Mothermist prefers morning sun. She is wrong.", "We have discussed it since 1157. It has been the best discussion of my life."], emotion: 'happy' },
    { text: ["Oriel Thane visits on Mondays. We say nine words an hour. It is the finest conversation in the village."] },
    { text: ["Dorian Ashgrove drinks his tea as though it might file a complaint.", "One finds one is fond of him. Do not tell him."] },
    { text: ["Maribel's broth is, I concede, honest. Her buns are excellent. One eats them with a fork. Do not stare."] },
    { text: ["Berto Finch once described my oolong as 'a sonnet in a cup'. One has not recovered. One has also not forgiven."], emotion: 'happy' },
    { text: ["Sister Yew asks for the plainest leaf in the shop and drinks it as if it were Lantern grade. One envies that."] },
    { text: ["Lune Tarrow drinks her tea cold. After a whole day. One has stopped commenting. One has not stopped noticing."] },
    { text: ["Anselm Reed orders the cheapest pot and tells Wren how to brew it. Wren listens. Then brews it properly."], emotion: 'happy' },
    { text: ["Hale Hask drinks black tea so strong it would strip varnish.", "He says 'Hrm'. It is the most accurate review I receive."] },

    // ── Lanterns ────────────────────────────────────────────────────────────────────────────────────
    { text: ["The Loam lantern is lit. Good soil makes good leaf. One will expect better tea from you now. Considerably."], when: { flag: 'rite.loam' }, once: true, priority: 6 },
    { text: ["The Leaf lantern. Pekoe.", "{e:sad}One stood in the garden at dawn and every bush turned its pale side up at once. One had to hold the gate.", "This mountain gave the world its tea because of that lantern. Thank you. ...One will not say it twice."], when: { flag: 'rite.leaf' }, once: true, priority: 7, emotion: 'surprised' },
    { text: ["A cup of Mothermist went missing from the counter this morning.", "It came back rinsed, with a leaf in it. Pekoe. Adequate."], when: { flag: 'rite.leaf', chance: 0.35 }, emotion: 'happy' },
    { text: ["The ferry is mended. One may now visit the far shore. One will not. But one may. That is the point."], when: { flag: 'rite.stream' }, once: true, priority: 6 },
    { text: ["The Grove is lit. Mushrooms will come back. Sorrel will be insufferable. Berto worse."], when: { flag: 'rite.grove' }, once: true, priority: 6 },
    { text: ["Steam over Steamrest again. Embertip grows by those vents. It will taste of warmth. You must grow some."], when: { flag: 'rite.hearth' }, once: true, priority: 6 },
    { text: ["The Stone lantern. Old Garrick bought a pot of my best leaf and drank it on the step.", "He has never paid for tea before."], when: { flag: 'rite.stone' }, once: true, priority: 6 },
    { text: ["The Herd. Butter tea will be made on the High Shelf again, properly. One remains opposed. One is glad."], when: { flag: 'rite.herd' }, once: true, priority: 6 },
    { text: ["The Craft lantern. Oriel came for his Monday hour on a Thursday.", "He did not speak. One poured. He wept a little. One poured more."], when: { flag: 'rite.craft' }, once: true, priority: 6 },
    { text: ["The Ninth Step keeps the highest light again. Your grandmother and I pressed a brick of tea fifty years ago.", "{e:sad}'Open it when the Ninth Step is kept again,' she said. It is kept. One is not ready. One will be. Soon."], when: { flag: 'rite.moon' }, once: true, priority: 7, emotion: 'sad' },

    // ── Once: confidences and stories ───────────────────────────────────────────────────────────────
    { text: ["One has said the word 'Lantern' aloud, as a grade, six times in thirty years. Two were for your grandmother."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["When I was nineteen, my master threw my best cup out of a window.", "Into the river. It floated. I took that as a sign."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Your grandmother and I had tea, Mondays, for thirty years. At the overlook. Her pot, my cups. Posy never knew.", "{e:sad}You will not tell her. She would be furious. And then she would be hurt. And then she would be right."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["In the cellar there is a brick of tea your grandmother and I pressed fifty years ago.", "Lark leaf, Crane leaf. One brick.", "We were fools and very young. It is still ageing. So, it turns out, are we. One of us."], when: all(H(7), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Ysembre's Gold. The founder's own cultivar. Lost.", "A pressed leaf in the first ledger. One has looked for it all one's life."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["I tried, once, to praise Wren. I said 'that was not bad'. She went white and asked what she had done wrong.", "{e:sad}My master's voice, in my mouth. One has been practising better words. In the mirror. Do not laugh."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Posy Wick and I first argued over the Mothermist bushes on the Switchback. 1157. We were both wrong."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["When a tea is truly bad, one says 'it is honest'.", "Everyone knows what it means. One has said it to a lowland duke."], when: all(H(1), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["One is told one terrifies the archivist. One does not try to.", "One merely looks at him. He apologises to his cup."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["If one dies without saying something kind out loud, Wren will remember only the 'adequates'. That frightens me."], when: all(H(7), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Your grandmother left one tin with me. Sealed. 'For when you can taste again, Ys.' I have not opened it."], when: all(H(8), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Dark brick tea in the cellar. Thirty years old, some of it.", "One taps each brick on the Long Night. Like a pulse."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1 },

    // ── Choices ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Tell me. What makes a tea Lantern grade?"], when: { ...H(1), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "The Return.", reply: ["{e:surprised}...Yes. The Return. Good tea comes back. Who told you that? No. Do not answer. Adequate."], friendship: 30 },
      { text: "The leaf.", reply: ["The leaf is where it begins. Not where it is judged. Again, another day."], friendship: 5 },
      { text: "The price.", reply: ["{e:angry}Out. ...No. Sit. You will learn, or I will have wasted a cup."], friendship: -10 },
    ] },
    { text: ["Your oolong. How long did you leave it in the basket?"], when: { ...H(3), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Until it smelled of fruit.", reply: ["{e:happy}By nose. Like Posy. Like your grandmother. Infuriating. Correct."], friendship: 25 },
      { text: "Exactly as long as the book says.", reply: ["Like Wren. Safe. Safe is Guest grade. Festival needs a little courage."], friendship: 15 },
    ] },
    { text: ["Wren has asked for a day off. In three years she has never asked. Should one allow it?"], when: { ...H(4), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Yes. And tell her why.", reply: ["{e:sad}Tell her — that she has earned it. Hm. One will try the words. In the mirror first."], friendship: 30 },
      { text: "Only if her work is done.", reply: ["That is what my master would have said. ...One will think about that."], friendship: 5 },
    ] },
    { text: ["Posy Wick and I. Fifty years. Should one, perhaps, invite her to tea? Here? As a guest?"], when: { ...H(6), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Yes. She'd come.", reply: ["{e:blush}She would complain the entire time. ...Yes. She would come. Thank you."], friendship: 30 },
      { text: "Let her ask you.", reply: ["She will not. Neither will I. We are both very stupid. Hm."], friendship: 10 },
    ] },
    { text: ["One is told your grandmother kept a duck. Was it a good duck?"], when: { ...H(2), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "A terrible duck.", reply: ["{e:happy}Good. She deserved a terrible duck. She deserved one that bit."], friendship: 20 },
      { text: "I was scared of it.", reply: ["{e:happy}I know. She told me. Every summer. It was her favourite story."], friendship: 25 },
    ] },
  ],
  gift: {
    love: [
      "{e:surprised}{item}. ...One is speechless. That is rare. Write down the date.",
      "{e:happy}{item}. Lantern grade, as gifts go. One does not say that lightly. Or often. Or before.",
      "{e:happy}This is {item}. Exactly what one would have chosen. How did you — no. Do not explain. Thank you.",
      "{e:surprised}{item}! One must sit down. ...There. Thank you, {player}. Truly. Do not tell Posy I said 'truly'.",
    ],
    like: [
      "{item}. Guest grade, as gifts go. One serves those without apology. Thank you.",
      "{e:happy}{item}. Thoughtful. One accepts.",
      "{item}. Hm. Good. That is a compliment, from me. Take it.",
      "{e:happy}How considerate. {item}. It will be put to proper use.",
    ],
    neutral: [
      "{item}. Thank you. Kitchen grade. No shame in it.",
      "{item}. One will find a place for it. The back of the drying room, possibly.",
      "Ah. {item}. One accepts, with both hands. As is proper.",
      "{item}. It is honest. ...That was a joke. One makes them. Rarely.",
    ],
    dislike: [
      "{e:sad}{item}. Flavour is a confession of weakness. So, one fears, is this gift.",
      "{item}. Hm. One will thank you, because one was taught manners. One was not taught to lie.",
      "{e:sad}...{item}. Please wipe it before it touches the counter.",
      "{item}. One sees what you intended. One does not see why.",
    ],
    hate: [
      "{e:angry}{item}. You insult the leaf, and me, and the counter you set it on. Remove it.",
      "{e:angry}No. Not {item}. Not in the Kettle & Crane. Wren, the door.",
      "{e:angry}{item}? One has thrown out lowland lords for less. You are fortunate one is fond of you.",
      "{e:angry}Take the {item} outside. Then come back without it, and we shall pretend this did not happen.",
    ],
    birthday: [
      "{e:surprised}You know it is my birthday. Wren told you. Wren will be spoken to. Gently.",
      "{e:happy}A birthday gift. One has not had one from anyone but Wren in years. One is... thank you.",
      "{e:surprised}For my birthday? One had hoped nobody would notice. One is glad you did. Contradictions.",
      "{e:happy}Sixty-seven. And a gift. One will drink a cup tonight in your honour. Alone. Happily.",
    ],
  },
};

export default def;
