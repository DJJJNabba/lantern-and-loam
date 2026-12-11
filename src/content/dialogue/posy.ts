/**
 * Granny Posy Wick — talk lines. Owner: dialogue-b. Voice: docs/design/cast.md §Posy (bossy, cheerful, short bursts,
 * invents "ancient" proverbs, calls the player "sprout"; the most Ottilie of anyone).
 *
 * Priority ladder used by every dialogue-b file:
 *   0 general · 1 season / time of day (with chance) · 2 place / weekday / market (with chance) · 3 weather ·
 *   4 once-only stories (with chance) · 5 choices · 6 lantern news (once, flag rite.<id>) · 8 festival eve ·
 *   9 festival day · 10 birthday.
 */
import type { Condition, DialogueDef } from '@/core/schema';
import { beats } from './_beats';

const ID = 'posy';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const all = (...c: Condition[]): Condition => ({ all: c });
const S = (season: 'spring' | 'summer' | 'autumn' | 'winter', chance?: number): Condition => (chance ? { season, chance } : { season });
const MORNING: Condition = { time: [360, 660] };
const EVENING: Condition = { time: [1080, 1560] };

const def: DialogueDef = {
  id: ID,
  intro: [
    "{e:happy}There you are. Let me look at you. ...Hm. You've her chin. Lucky. She had a good chin.",
    "Posy Wick. I grew tea beside your grandmother for sixty years, and I'm the one who kept her key warm.",
    "You'll call me Granny Posy. Everyone does. I'll call you sprout, because that's what you are.",
    "Now. Kettle first, view second, weeds third. She left you orders. I'm here to see you follow them.",
  ],
  lines: [
  ...beats('posy'),
    // ── Tier 0–2: the first weeks, bossing ──────────────────────────────────────────────────────────
    { text: ["Sprout! Shoulders back. Hoe from the knees, not the spine. You'll thank me at sixty."], when: T0 },
    { text: ["Lower field first. Sunny, quick, forgiving. Leave the upper steps till your hands harden."], when: T0 },
    { text: ["Water every morning. Rain does it for you, bless it. The rest of the time, it's you or nobody."], when: T0 },
    { text: ["Leave the ninth furrow empty. Don't ask why. Well. Ask Brumble. He won't answer either."], when: T0 },
    { text: ["Did you eat? You didn't. I can tell. Here. A sweet. Don't argue, it's barely sticky."], when: T0, emotion: 'happy' },
    { text: ["Hob followed you halfway down the road yesterday. He doesn't do that. He's a snob."], when: T0 },
    { text: ["Old saying: a dry flume is a lazy farmer's flute. ...I made that one up just now. Good, though."], when: T0, emotion: 'happy' },
    { text: ["Your grandmother talked to her leeks. Called them by name. They grew like they'd been praised."], when: T0 },
    { text: ["You've got blisters. Good. Blisters mean you're learning. Calluses mean you've learned."], when: { hearts: { npc: ID, min: 1, max: 3 } } },

    // ── Tier 3–5 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Tilly and I met at three and four. Fighting over a duck. The duck won. It usually does."], when: T1, emotion: 'happy' },
    { text: ["She wrote on everything, your grandmother. Jars, stones, the backs of seed twists.", "One jar said 'NOT JAM'. It was jam. She just didn't want me eating it."], when: T1, emotion: 'happy' },
    { text: ["Every spring we swapped a tin of our first tea. Note in the lid. Sixty springs.", "{e:sad}This spring I made a tin anyway. Hob sat on it. I let him."], when: T1 },
    { text: ["I come to the overlook at four and watch your fields. Don't wave. I'm inspecting."], when: T1 },
    { text: ["You're getting a farmer's walk. Bit of a lean into the slope. She had it too. Don't fix it."], when: T1, emotion: 'happy' },
    { text: ["Pick in the mist if you can. Breath tea, we call it. Sweeter. That one's true. I didn't make it up."], when: T1 },
    { text: ["Ysolde came past the cottage and said my roses were 'brave'. Brave! I'll give her brave."], when: T1, emotion: 'angry' },

    // ── Tier 6–8 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["When I broke my hip, she walked up the Switchback every new moon to feed my lantern. Hers and mine.", "Seventy, she was. Never once said it was heavy. I knew it was heavy."], when: T2, emotion: 'sad' },
    { text: ["You hum when you weed. Same three notes, wrong every time. {e:happy}She did that. Exactly that."], when: T2 },
    { text: ["Sprout. If I ever start telling you the same story twice in a morning, you tell me. Gently.", "{e:sad}Forgetting's the only thing on this mountain that frightens me."], when: T2 },
    { text: ["I found her in the chair by the stove. Kettle still warm. She'd made two cups.", "{e:sad}...I drank mine. It seemed rude not to. Then I came and found you a key."], when: T2, emotion: 'sad' },
    { text: ["You boss me now, a little. I've noticed. Carry on. It's restful."], when: T2, emotion: 'happy' },
    { text: ["Your grandmother cut her hair short 'because it was quicker'. I cut it for her. Badly. Forty years."], when: T2, emotion: 'happy' },

    // ── Tier 9–10 ───────────────────────────────────────────────────────────────────────────────────
    { text: ["I used to think I was teaching you. Turns out I was handing things over. Different job. Harder."], when: T3 },
    { text: ["Come in. Sit. I put out two cups this morning and this time I meant it."], when: T3, emotion: 'happy' },
    { text: ["When it's my turn, sprout, no long faces. A sprig on the door, soup on the stove, and somebody laugh."], when: T3 },
    { text: ["She'd be so cross you've done it better than her. She'd be crowing about it by supper."], when: T3, emotion: 'happy' },
    { text: ["You're not her. Never were. I'm glad of it now. I've got her memory and I've got you. Both. Greedy."], when: T3 },

    // ── Seasons ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Mistbloom. Frosts till the middle of the month, mind. Cover anything tender and don't trust a blue sky."], when: S('spring') },
    { text: ["First flush is the second week. Two leaves and a bud. Pick it young and pick it in the morning."], when: { season: 'spring', day: [1, 13], chance: 0.25 }, priority: 1 },
    { text: ["Radishes, sprout. Quick as gossip. Plant a row and you'll be eating them before you've learned their names."], when: S('spring') },
    { text: ["Frogs in the paddies already. Loud little things. Tilly said they were complaining about the rent."], when: S('spring'), emotion: 'happy' },
    { text: ["Snowmelt in the river. Hear it? The Grandmother's washing her face."], when: S('spring') },
    { text: ["Highsun. Storms roll off the top about three. Get your washing and your sprout indoors."], when: S('summer') },
    { text: ["Too hot for tea bushes on the lower field. They want the upper step. Shade and mist."], when: S('summer') },
    { text: ["Fireflies over the paddies. Tilly said they were the summer's dead, checking on us. Nosy lot."], when: S('summer') },
    { text: ["Hob sleeps under the bean frames all afternoon. He thinks it's his house. I'm the lodger."], when: S('summer'), emotion: 'happy' },
    { text: ["Drink water, sprout. Not just tea. I'm told I have to say that. Maren made me promise."], when: S('summer') },
    { text: ["Lanternfall. Persimmons on bare branches. Best sight on the mountain. Second best: you, weeding."], when: S('autumn'), emotion: 'happy' },
    { text: ["Pickling week. My crock-shelf's older than the Elder. I've a radish in there from before you were born."], when: S('autumn') },
    { text: ["Clear days now. Look south from your gate. That smudge is Ostry. Wave if you like. They won't see."], when: { ...S('autumn'), weather: ['clear', 'cloudy', 'wind'] } }, // qa-town: not on rain/mist days
    { text: ["Squash and sweet potatoes before the cold. Then mend your walls. Autumn's for mending."], when: S('autumn') },
    { text: ["Chestnuts down by the Hundred Steps. Pim will beat you to them. Go earlier than Pim. Nobody does."], when: S('autumn') },
    { text: ["Stillsnow. The tea's asleep. Let it be. You can't hurry a bush any more than an old woman."], when: S('winter') },
    { text: ["Winter's for knitting, reading the almanac and telling lies about last year's harvest. I do all three."], when: S('winter'), emotion: 'happy' },
    { text: ["Turnips and kale'll take the cold. Most things won't. Ask Hale for something sharp to clear the snow with."], when: S('winter') },
    { text: ["Hob's found the warm stone by the stove. He'll not move till Mistbloom. I respect him."], when: S('winter') },
    { text: ["She went in Stillsnow. Quiet as snow, too. I don't mind winter. I just keep the lamp on longer."], when: all(S('winter', 0.35), H(4)), emotion: 'sad' },

    // ── Weather ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Mist on the upper step. Get up there, sprout, get your hands on that leaf before it lifts!"], when: { weather: 'mist', time: [360, 720], chance: 0.35 }, priority: 3 },
    { text: ["Breath of the Grandmother this morning. We speak quiet in mist. Old manners.", "Things said in mist go up the mountain. So mind what you say. Or say something worth keeping."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["Mist like wool. In 1158 it sat on the Switchback nine days. We picked by feel and sang to find each other."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["This isn't breath. This is the grey. Cold and sulky. Shut your windows and cover the young leaf."], when: { weather: 'mist', chance: 0.35, notFlag: 'rite.moon' }, priority: 3 },
    { text: ["Mist's warmer since the lanterns came back. Breath again, not the grey. My knees noticed first."], when: { weather: 'mist', flag: 'rite.leaf', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Rain on the roof and the kettle singing. I'm not going anywhere. Neither are you, if you've sense."], when: { weather: 'rain', chance: 0.35 }, priority: 3 },
    { text: ["Rain's watering your field for you. Go and do something else. Mend a fence. Eat a bun."], when: { weather: 'rain', chance: 0.35 }, priority: 3 },
    { text: ["Storm! Hob's under the bed and I'm under a blanket and the kettle's under orders. Get home safe."], when: { weather: 'storm', chance: 0.35 }, priority: 3 },
    { text: ["Snow. My stick slides. Give me your arm, sprout, and walk like you're carrying eggs."], when: { weather: 'snow', chance: 0.35 }, priority: 3 },
    { text: ["Snow on the tea bushes. They wear it like a shawl. Don't knock it off; it keeps them warm."], when: { weather: 'snow', chance: 0.35 }, priority: 3 },
    { text: ["Wind's up. Hold onto your hat. I lost one off the Switchback in 1162. Saw it in Ostry, probably."], when: { weather: 'wind', chance: 0.35 }, priority: 3, emotion: 'happy' },

    // ── Time and place ──────────────────────────────────────────────────────────────────────────────
    { text: ["You're up early. Good. Dew on the leaf, no one on the road. Best hour. Don't waste it talking to me."], when: { ...MORNING, chance: 0.25 }, priority: 1 },
    { text: ["Dusk already. Go on, go home. Lights on before supper. Don't eat in the dark."], when: { ...EVENING, chance: 0.25 }, priority: 1 },
    { text: ["Mind my bushes. That one's older than Oriel. That one's sulking. That one's Hob's."], when: { map: 'terrace_road', chance: 0.15 }, priority: 2 },
    { text: ["In my garden, you pick with me. Two leaves and a bud. That's a flag. Three? Greed. Give it back."], when: { map: 'terrace_road', time: [360, 540], chance: 0.15 }, priority: 2 },
    { text: ["From up here I can see every step of yours. That wall on the middle step's bellying. Ask Ilka."], when: { map: 'terrace_road', time: [960, 1080], chance: 0.15 }, priority: 2 },
    { text: ["Come in, come in. Don't stand on the step. Nobody stands on my step. Sit. Cup. Hob, move."], when: { map: 'int.wick_cottage', chance: 0.15 }, priority: 2, emotion: 'happy' },
    { text: ["Withering's the patient bit. Spread the leaf thin, turn it, wait. Leaf goes soft as an ear. Then roll."], when: { map: 'int.wick_cottage', chance: 0.15 }, priority: 2 },
    { text: ["Rolling bruises the leaf. That's the point. A tea that's never been bruised has nothing to say."], when: { map: ['int.wick_cottage', 'terrace_road'], chance: 0.15 }, priority: 2 },
    { text: ["Ysolde's tea. Hm. It's honest. ...Don't look at me like that, I'm drinking it, aren't I?"], when: { map: 'int.teahouse', chance: 0.15 }, priority: 2, emotion: 'happy' },
    { text: ["Wednesday. I went past your gate this morning. I left a note. Read it. Then do what it says."], when: { dayOfWeek: 2, chance: 0.3 }, priority: 2 },
    { text: ["Monday. Wren's been. Brought her pot to be scolded. Perfect pot. I scolded. It's what she came for."], when: { dayOfWeek: 0, time: [720, 1560], chance: 0.3 }, priority: 2, emotion: 'happy' },
    { text: ["Fen's on the road today with that yak. Don't pay their first price. Your grandmother's words, not mine."], when: { dayOfWeek: [1, 5], chance: 0.3 }, priority: 2 },
    { text: ["Maren's been round with her bag. 'And how did you sleep, Posy?' Like a cat, Maren. Twice."], when: { dayOfWeek: 3, time: [720, 1560], chance: 0.3 }, priority: 2 },

    // ── Festivals ───────────────────────────────────────────────────────────────────────────────────
    { text: ["First Flush tomorrow. Ysolde judges. I heckle. Fifty years running. Find me a good chair."], when: { season: 'spring', day: 12 }, priority: 8 },
    { text: ["A flag on every stem, sprout! Pick only flags. I'll be in the chair, shouting. Don't take it personally."], when: { season: 'spring', day: 13 }, priority: 9, emotion: 'happy' },
    { text: ["Viewing's nearly on us. Bring a blanket, a bun and someone to sit by. I'll be by the shrine plum."], when: { season: 'spring', day: [24, 25] }, priority: 8 },
    { text: ["She's breathing pink. Sit down. Quiet at noon. Let the mountain talk. It's earned a turn."], when: { season: 'spring', day: 26 }, priority: 9 },
    { text: ["Paddy Splash tomorrow. Tilly won it every year till ninety-six. Anselm's been smug since. Go and fix that."], when: { season: 'summer', day: 10 }, priority: 8 },
    { text: ["Feet in, back bent, rows straight! And don't let the ducks decide. They always decide wrong."], when: { season: 'summer', day: 11 }, priority: 9, emotion: 'happy' },
    { text: ["Vigil tomorrow. I walk it slow these days. If you've nobody to walk with, I'm slow but I'm company."], when: { season: 'summer', day: 26 }, priority: 8 },
    { text: ["Walk soft tonight. How many fireflies have I counted? Enough. That's the answer. Enough."], when: { season: 'summer', day: 27 }, priority: 9 },
    { text: ["Harvest Table tomorrow. I'm bringing pickles. Same pickles as sixty years. People expect it."], when: { season: 'autumn', day: 13 }, priority: 8 },
    { text: ["For Oben, first. Then me. Try my radish. Don't make the face. Everyone makes the face."], when: { season: 'autumn', day: 14 }, priority: 9, emotion: 'happy' },
    { text: ["Lanternfall tomorrow. I'll write the same thing on my lantern I always do. None of your business."], when: { season: 'autumn', day: 27 }, priority: 8 },
    { text: ["Carry it down, sprout. Let the river take something for you. It's strong enough. It's been practising."], when: { season: 'autumn', day: 28 }, priority: 9 },
    { text: ["Steam and Snow tomorrow. I'm too old for the ice and too young to admit it. Save me a hot egg."], when: { season: 'winter', day: 11 }, priority: 8 },
    { text: ["Steam and snow! Pim's sculpture is a duck again. It's always a duck. Judges always pretend surprise."], when: { season: 'winter', day: 12 }, priority: 9, emotion: 'happy' },
    { text: ["Long Night tomorrow. Oriel says the names. Hers will be first this year. I'll be by the Ring.", "{e:sad}You stand with me. Close enough I can lean. Not so close I'll notice."], when: { season: 'winter', day: 27, year: [1, 1] }, priority: 8 },
    { text: ["Long Night tomorrow. Bring a candle, a coat and a thing you're glad of. Just one. Greed again, else."], when: { season: 'winter', day: 27, year: 2 }, priority: 8 },
    { text: ["Light kept, sprout. I touch each one in the Ring. Lit or not. She did. Now I do. Next, you."], when: { season: 'winter', day: 28 }, priority: 9 },

    // ── Birthday ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Eighty-something today. I stopped counting when it stopped being impressive.", "{e:happy}Tilly sent me the worst tin of tea on the mountain every birthday. On purpose. I miss it awful."], when: { season: 'spring', day: 25 }, priority: 10 },

    // ── The village ─────────────────────────────────────────────────────────────────────────────────
    { text: ["Ysolde Crane steeps like she's carrying a hornet's nest.", "Every cup a crisis. ...Best tea on the mountain. Don't."], when: { chance: 0.8 } },
    { text: ["Oriel Thane's been reeve thirty-odd years. Still can't sit on a bench without making it a meeting."], when: { chance: 0.8 }, emotion: 'happy' },
    { text: ["Wren counts her seconds. Counts the leaves. Counts the cups. One day she'll lose count and be marvellous."] },
    { text: ["Pim brought me a slug in a matchbox. A gift, he said. I said thank you. I'm not a monster."], emotion: 'happy' },
    { text: ["Stellan Brandt built my chimney in 1150. It leans. He swears the hill moved. Fifty-four years, he's sworn it."], when: H(3), emotion: 'happy' },
    { text: ["Garrick's tales get taller every year. So does his beard, somehow. One of them's true. Don't ask which."] },
    { text: ["Maren comes Thursdays and makes me sit down. In my own house! I make her sit down first. It's a war."], emotion: 'happy' },
    { text: ["That merchant with the yak. Mm. Lorre chin. Lorre ears. Not my story, sprout. Buy their honey."], when: H(4) },
    { text: ["Ilka kept one wall standing on your upper step. By lantern, nights. Tilly asked her. Ilka'll deny it."], when: H(5) },
    { text: ["Hale Hask used to bring Tilly a new hoe-blade every spring and say it was a mistake order. Six years running."], when: H(2) },
    { text: ["Odessa's ledger's red as a radish. Half the village eats on it. Pays when it can. That's Odessa for you."], when: H(5) },
    { text: ["Kesh Orlo carved her a float. Little lark, wings tucked. She hung it in the window. Go and look."], when: H(3) },

    // ── Lanterns ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Brumble's up! Her toad! Oh, she'd have sat straight down in the mud and laughed till the worms left.", "{e:happy}Glasshouse, too. She lost that roof the winter after the long wind. Grow something silly in it."], when: { flag: 'rite.loam' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["Sprout. Sit down. No — sit. I felt it from my garden. Every bush on the road shivered at once.", "{e:sad}Thirteen years that lantern's been dark. Because I fell. One stupid step.", "{e:happy}And you've lit it. Pekoe's awake. I'm going to cry now. Go and look at a tree till I've finished."], when: { flag: 'rite.leaf' }, once: true, priority: 7, emotion: 'surprised' },
    { text: ["Pekoe took my hat off the gatepost this morning. Brought it back by noon with a flower in the band.", "Cheeky. Tilly would've chased it up the road. I just said thank you. I'm older."], when: { flag: 'rite.leaf', chance: 0.4 }, emotion: 'happy' },
    { text: ["Thirteen years I said the Leaf went dark because of my hip. Maren says hips don't keep lanterns. People do.", "You kept it, sprout. I'll let myself off now. Slowly. Don't rush me."], when: all({ chance: 0.09 }, { flag: 'rite.leaf' }, H(6)), once: true, priority: 1 },
    { text: ["The ferry's mended? She was the last across before it cracked. Kesh rowed her. She tipped him a plum."], when: { flag: 'rite.stream' }, once: true, priority: 6 },
    { text: ["Spirit paths open, they say. Hob's been out on them already. Came home smelling of cedar, very pleased."], when: { flag: 'rite.grove' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["Steamrest's hot! My hip and I are going up. In a cart. Berto has promised to carry me in personally.", "{e:happy}He wept when he said it. He'll weep when he does it. I might too. Hot water does that."], when: { flag: 'rite.hearth' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["Garrick stood at the Stair mouth yesterday and wept like a kettle. Sixty years I've known him. First time."], when: { flag: 'rite.stone' }, once: true, priority: 6 },
    { text: ["Bells up on the High Shelf. Hear them? I'd forgotten. That's the worst thing — not missing it. Forgetting."], when: { flag: 'rite.herd' }, once: true, priority: 6, emotion: 'sad' },
    { text: ["Oriel came by last night. Sat an hour. Didn't say a word. I poured. He drank. That's how we do it.", "Sixteen years he's carried that vote. Somebody should've told him to put it down. Well. You did."], when: { flag: 'rite.craft' }, once: true, priority: 6 },
    { text: ["The Ninth. Her lantern. Give me your arm, sprout. Just a minute. Just stand there.", "{e:sad}She said you'd come. I said she was a sentimental old fool. ...She was. She was right."], when: { flag: 'rite.moon' }, once: true, priority: 7, emotion: 'sad' },
    { text: ["Every lantern lit. I sit at the Ring at dusk now and just count them. Out loud. Nine. It's allowed now."], when: { flag: 'rite.moon', chance: 0.4 }, emotion: 'happy' },

    // ── Once: confidences and stories ───────────────────────────────────────────────────────────────
    { text: ["First Flush, 1139. Tilly and I tied. Old Master Crane judged. I won. She said I didn't. Sixty years.", "{e:happy}She never once admitted it. Not on her deathbed. I asked. She laughed at me."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["You came up once, as a mite. Summer. A duck chased you round the pond and you screamed blue murder.", "{e:happy}Tilly laughed so hard she sat down in the paddy. Full skirt. Didn't care. You don't remember?"], when: all(H(1), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["That hat of hers, the old man's straw? Won it off a peddler. Bet him the cloud on the Pass would lift by noon."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["In 1199 she climbed for the Long Night and I begged her not to. We didn't speak for a month.", "{e:sad}Hollis carried her down. She came to my door after, cold to the bone, and said 'You were right.'", "I said, 'I know.' Then I put the kettle on. That's all we said about it. Ever."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["I've a box. Tin lids. Sixty years of her notes. Not yet. I promised her 'after the first cup from the Ribbon'.", "So get that bush back, sprout. Don't hurry. Hurry. Both."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Oriel and I were sweet on each other, fifty years back. I was old enough to know better. He wasn't.", "{e:happy}Threw a teapot at him once. Missed. Mostly. He still brings it up at funerals."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1, emotion: 'blush' },
    { text: ["Hamm, my husband, proposed in a tea row. I said yes to get him out of the bushes. Best answer I ever gave."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["I fell on the twelfth turn of the Switchback. Loose stone. Lay there an hour watching a beetle.", "Tilly found me. Carried my basket and my dignity. Not me. She wasn't that strong. Hamm's cart came."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Want a secret? I still make her a tin every spring. First tea, note in the lid. Put it on her wall-stone.", "{e:sad}Hob knocks it off by the second day. I think that's her answer. Rude, like always."], when: all(H(7), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["There's a girl in a mask comes on mist days. Reads the weather. Walks like a Tarrow.", "{e:sad}Hush, now. Not my story either. I just put out an extra bun on mist mornings."], when: { ...H(7), weather: 'mist', chance: 0.3 }, once: true, priority: 1 },
    { text: ["Your grandmother walked up to the Ring every dusk, those last years. Touched every cold lantern.", "I asked her why. She said, 'So they know someone's still counting.'"], when: all(H(3), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Old proverb: the kettle doesn't care who's sad. It boils anyway. ...That's not mine. That's Tilly's. Ancient."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["The Ribbon bush. She bred it forty years. Crossed it with everything but the cat.", "{e:happy}When it first came good she ran down the Switchback in her nightdress with a cup. At dawn. Seventy."], when: all(H(8), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },

    // ── Choices ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Quick, sprout. Bud and two leaves, or bud and one?"], when: { ...H(1), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Bud and one. A flag.", reply: ["{e:happy}Ha! A flag on every stem. Someone's been listening."], friendship: 30 },
      { text: "Bud and two.", reply: ["That's a pair. Good everyday tea. Not good enough for me. Again tomorrow."], friendship: 10 },
      { text: "As many as I can grab.", reply: ["{e:angry}Coarse! Greedy! Give me your hand. ...There. A sweet. Now do it right."], friendship: -5 },
    ] },
    { text: ["Settle this. 1139, First Flush. Your grandmother and I tied. Who won?"], when: { ...H(3), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "You did, Granny.", reply: ["{e:happy}Sixty years I waited for a Lark to say that. Oh, she'll be spinning. Good."], friendship: 30 },
      { text: "She did.", reply: ["{e:angry}You're HER grandchild, all right. Out. ...No, come back, the kettle's on."], friendship: 5 },
      { text: "It was a tie.", reply: ["Pfft. Diplomat. Oriel'd hire you. Fine. Have a sweet anyway."], friendship: 15 },
    ] },
    { text: ["Hob brought me a mouse this morning. On my pillow. What do I say to him?"], when: { ...H(2), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Thank him. He's proud.", reply: ["{e:happy}That's what I did. He's insufferable now. Good answer."], friendship: 20 },
      { text: "Tell him off.", reply: ["Tell Hob off? You've not met Hob. He'd move out. Take the good chair with him."], friendship: 5 },
    ] },
    { text: ["I'm thinking of making a proverb. 'Mist on the gate, ...' something. Finish it."], when: { ...H(4), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "...the tea won't wait.", reply: ["{e:happy}Ooh. That's good. That's ancient now. I'll tell Oriel it's from the Ledger."], friendship: 25 },
      { text: "...close the gate.", reply: ["That's not a proverb, sprout, that's advice. Still. Sound."], friendship: 10 },
    ] },
    { text: ["Be honest. Am I too hard on Wren?"], when: { ...H(5), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "A little. She'd like a kind word.", reply: ["{e:sad}Hm. ...Hm. Tilly said the same about me and Ysolde. I'll find one. A small one."], friendship: 25 },
      { text: "No. She needs it.", reply: ["That's what I tell myself. I'm not sure I believe it, saying it out loud."], friendship: 10 },
    ] },
    { text: ["If you could ask her one thing — your grandmother — what would it be?"], when: { ...H(7), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Was she happy?", reply: ["{e:sad}Yes. Mostly. Stubbornly. And at the end, she was happy you'd come. She knew."], friendship: 30 },
      { text: "Where she hid the good tea.", reply: ["{e:happy}Ha! Third tile behind the stove. Lifts with a knife. I've been dying to tell somebody."], friendship: 30 },
      { text: "Nothing. I'd just listen.", reply: ["That's what she'd have wanted. Mostly she'd talk about leeks."], friendship: 20 },
    ] },
  ],
  gift: {
    love: [
      "{e:happy}Oh, {item}! Sprout. You've been watching what I like. Sly. Like her.",
      "{e:happy}{item}! Hob, look. No — mine. Go away, Hob. Thank you, dear. Truly.",
      "{e:surprised}{item}. For me? I'm going to put it on the shelf and look at it. Then use it. Then tell Ysolde.",
      "{e:happy}Now that's a gift. {item}. Tilly'd have pretended not to care. I care. I'm delighted.",
    ],
    like: [
      "{e:happy}{item}. Kind of you. I'll find a place for it. Hob will find it first.",
      "Oh, {item}. Nice. Sit down a minute, since you're here.",
      "{item}! Well. You're a good sprout. Mostly.",
      "{e:happy}That'll do nicely. {item}. Thank you, dear.",
    ],
    neutral: [
      "{item}. Hm. Thank you. I'll think of a use for it. I always do.",
      "Oh. {item}. Well, it's the thought. And I can see you thought.",
      "{item}? Into the basket, then. Thank you, sprout.",
      "Hm. {item}. I'll give it to Hob. He likes new things to sit on.",
    ],
    dislike: [
      "{e:sad}...{item}. Sprout. I'm eighty. What would I do with that?",
      "{item}. Hm. Keep the mountain's insides inside, I always say. Well, now I'll say it louder.",
      "{e:sad}Oh. {item}. Thank you. I'll put it somewhere I won't trip on it.",
      "{item}. You meant well. Meaning well's half of it. The other half's not this.",
    ],
    hate: [
      "{e:angry}{item}! Did Pim put you up to this? He did. I can smell it. Take it away.",
      "{e:angry}No. No, no. {item}? In my house? Out it goes, and you nearly with it.",
      "{e:angry}Sprout! {item}! Tilly'd have thrown it in the river. I'm too old to throw. I'll glare.",
      "{e:angry}{item}. That's an insult to the leaf and to me. And to Hob, who saw.",
    ],
    birthday: [
      "{e:surprised}You remembered! Nobody remembers but Oriel, and he gets the day wrong on purpose.",
      "{e:happy}A birthday present? At my age? I'll take it. Quick, before I'm a year older.",
      "{e:happy}Oh, sprout. Tilly always gave me something terrible. You've broken the tradition. Good.",
      "{e:surprised}My birthday! I'd decided to ignore it. You've ruined that. Thank you.",
    ],
  },
};

export default def;
