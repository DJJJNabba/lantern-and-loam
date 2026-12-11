/**
 * Old Garrick Stonehand — talk lines. Owner: dialogue-b. Voice: docs/design/cast.md §Garrick (storyteller, "Did I
 * ever tell you…", numbers grow each telling, calls everyone "delver", rumbling laugh, goes quiet about the Deep).
 * Last keeper of the Stone lantern; afraid of the dark now. Teaches delving sense through tall tales.
 * Priority ladder: see posy.ts header (0 general … 10 birthday).
 */
import type { Condition, DialogueDef } from '@/core/schema';
import { beats } from './_beats';

const ID = 'garrick';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const all = (...c: Condition[]): Condition => ({ all: c });
const S = (season: 'spring' | 'summer' | 'autumn' | 'winter', chance?: number): Condition => (chance ? { season, chance } : { season });
const LODGE: Condition = { map: ['int.lodge', 'hollow_stair'] };

const def: DialogueDef = {
  id: ID,
  intro: [
    "Ho! A new face at the Lodge! Garrick Stonehand, delver. Retired. Mostly. Fifty years under the Grandmother.",
    "{e:happy}You're the Lark's one. She bought a lamp off me every spring for forty years. 'For the Ninth Step,' she said.",
    "Sit down sometime, delver. I've a tale for every floor of that Stair. Some of 'em even happened.",
  ],
  lines: [
  ...beats('garrick'),
    // ── Tier 0–2 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Delver! Did I ever tell you about the jar on floor six that bit me? It was a jar. It had teeth. Mind the jars."], when: T0, emotion: 'happy' },
    { text: ["First rule of the Stair: carry more light than you think. Second rule: see the first rule. There's no third."], when: T0 },
    { text: ["The way down's hidden under rocks, mostly. Break 'em all, if you've the arms. Sometimes a beastie drops it."], when: T0 },
    { text: ["Every five floors there's a waypoint lantern. Light it and you can come back there. Saves the knees."], when: T0 },
    { text: ["Drop a pebble at the mouth on your way in. Dolm's change.", "Old custom. I do it with a flourish. Reasons are my own."], when: T0 },
    { text: ["Don't whistle down there. Dolm thinks you're calling the stones. And the stones come. HA! Mostly I'm joking."], when: T0, emotion: 'happy' },
    { text: ["Eat before you go down. Full belly, steady hands. Empty belly, you'll see faces in the rock that aren't there."], when: T0 },
    { text: ["If the Stair puts you down, you'll wake here at the Lodge.", "Lighter by a pocket or two. The mountain takes a fee."], when: H(0, 3) },

    // ── Tier 3–5 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Floor fourteen, I fought a hollow stag barehanded.", "Antlers like a hat-stand. Broke my knee on its head. ...Hale says no."], when: T1, emotion: 'happy' },
    { text: ["Root Cellars are gentle. Old storage jars, copper, mosslings. Learn to swing there. Learn to run there, too."], when: T1 },
    { text: ["Drip Galleries, eleven to twenty. Wet stone, glow-moss, iron.", "Cave fish in the pools. No eyes. Not right. Don't eat 'em."], when: T1 },
    { text: ["Lantern Vaults, past twenty. Carved halls, dead lanterns in the walls.", "Light 'em as you go. The dark keeps its distance."], when: T1 },
    { text: ["Every tale I tell gets a floor deeper each year. By the time I die I'll have been to the bottom twice."], when: T1, emotion: 'happy' },
    { text: ["I stand at the mouth most evenings. Looking in. Don't fuss. An old man can look at a hole."], when: T1 },
    { text: ["Fifty years I went down that Stair. Haven't been below the Lodge cellar in eleven. Ask me why when I'm braver."], when: T1, emotion: 'sad' },

    // ── Tier 6–8 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["I sleep with the helmet lamp lit, delver. On the bedpost.", "Every night. Don't tell Hale. ...Hale knows. Hale always knows."], when: T2, emotion: 'sad' },
    { text: ["Wenna. My partner. Thirty years down the Stair together. She was braver. I was faster. Faster came home."], when: T2, emotion: 'sad' },
    { text: ["The badger. Big as a house. Floor fifty, 1158. It looked at me with eyes like lamps and let me go.", "That one's true. First time I've told it without a dragon in it. Lighter, without the dragon."], when: T2 },
    { text: ["You've the delver's way of walking now. Weight back, eyes up.", "I can tell from the porch. Proud of you. Hrm. That's Hale's word."], when: T2, emotion: 'happy' },
    { text: ["I keep the Lodge because somebody should be at the top of the stair when you come up. That's all a Lodge is."], when: T2 },
    { text: ["Can't read, delver. Never learned. Map wall's all pictures. Linnet's been — never mind. Never mind that."], when: all(T2, { chance: 0.5 }), emotion: 'blush' },

    // ── Tier 9–10 ───────────────────────────────────────────────────────────────────────────────────
    { text: ["You went further down than me. I can say that now without it sticking. Further, and back. That's the trick."], when: T3, emotion: 'happy' },
    { text: ["When I'm gone, keep a lamp lit on the Lodge porch. Not for me. For whoever's coming up the stair tired."], when: T3 },
    { text: ["Delver. ...No. {player}. There. Said your name. Took me a year. I only call the family by name."], when: T3, emotion: 'blush' },
    { text: ["I told Pim a true tale yesterday. No dragons. Just Wenna and me and a long walk home. He listened to the end."], when: T3 },

    // ── Seasons ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Mistbloom. Snowmelt gets into the upper galleries. Floors run wet. Mind your footing and your matches."], when: S('spring') },
    { text: ["Spring's when the young ones come up asking for the Stair.", "I send 'em to Linnet. Then I tell 'em a story. Then they go home."], when: S('spring'), emotion: 'happy' },
    { text: ["Frogs singing in the Flats, swallows back on the cliff.", "I'm still here. Another spring. The Stair hasn't got me yet."], when: S('spring') },
    { text: ["I clean every lamp in the Lodge in spring. Forty-one. I counted. Most have names. That one's 'Grumble'."], when: S('spring'), emotion: 'happy' },
    { text: ["Spring onions and radishes. Maren says eat vegetables. I say I've eaten one. Last year. It was green."], when: S('spring'), emotion: 'happy' },
    { text: ["Highsun. Cool in the Stair, hot up here. Good season to go down. The rock's kinder than the sun."], when: S('summer') },
    { text: ["Storms off the Pass at three. Lightning loves the Stonebrow cliff.", "Don't stand under it with a pick in your hand."], when: S('summer') },
    { text: ["Summer of 1149 I went down for nine days straight. Came up in autumn. Well. Felt like autumn. It was Tuesday."], when: S('summer'), emotion: 'happy' },
    { text: ["Fireflies at the mouth tonight. Little lamps. They don't go in, mind. Sensible creatures, fireflies."], when: S('summer') },
    { text: ["Hot porch. Cold rice wine. Hale beside me saying nothing. That's summer. Can't improve on it. Don't try."], when: S('summer') },
    { text: ["Lanternfall. Ore's easier to find, I've always said. No reason. The mountain's feeling generous before winter."], when: S('autumn') },
    { text: ["Chestnuts and smoked meat. Best food in the year.", "Maren says I'll die of it. Not before I've finished, I won't."], when: S('autumn'), emotion: 'happy' },
    { text: ["Cold nights. My knee starts talking in autumn. Mostly complaints. Floor fourteen remembers me."], when: S('autumn') },
    { text: ["Pack a delver's loaf in autumn. Black bread, nuts, dried fruit.", "Keeps a month in a pocket. Tastes like a month in a pocket."], when: S('autumn'), emotion: 'happy' },
    { text: ["Autumn's when Wenna and I went down to the Gates. 1193. Leaves were red. I remember thinking — never mind."], when: all(S('autumn', 0.3), H(5)), emotion: 'sad' },
    { text: ["Stillsnow. Warm in the Stair. Down past twenty it's warmer than my bedroom. Says something about my bedroom."], when: S('winter'), emotion: 'happy' },
    { text: ["Snow on the porch. Hearth tales season. Sit down. Get a cup. I'll start with the eel. It's longer this year."], when: S('winter'), emotion: 'happy' },
    { text: ["Long nights. Lamp burns longer. I buy oil from Lune by the jar. She doesn't ask. Good girl. Tarrow manners."], when: S('winter') },
    { text: ["Ice on the Tarn. Kesh fishes through it. Says the lake breathes under there. I believe him. Kesh believes me."], when: S('winter') },
    { text: ["Wenna died in Stillsnow. The cough. I sat with her and kept the lamp lit. Been keeping it lit since. Habit."], when: all(S('winter', 0.3), H(6)), emotion: 'sad' },

    // ── Weather ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Mist at the mine mouth. The mountain's breathing out.", "Listen. ...Hear it? Neither do I. Not since my ears went."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["Mist in the Stair's worse than mist up here.", "Floors past thirty are all fog, they say. Mistglass glows in it. Pretty. Deadly."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["The mist of 1171. Eleven days. Ropeway snapped.", "Same winter my knee went. Bad year. Lantern went out that winter too."], when: all({ weather: 'mist', chance: 0.35 }, H(4)), priority: 3, emotion: 'sad' },
    { text: ["Rain. Indoors. Hearth tales.", "Did I ever tell you about the time the whole of floor nine flooded and I swam it? With a cart."], when: { weather: 'rain', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Rain gets into the Drip Galleries a day late. Tomorrow the pools'll be full.", "Good fishing down there, if you can stand the fish."], when: { weather: 'rain', chance: 0.35 }, priority: 3 },
    { text: ["Storm. The mouth howls in a storm. Like a big jug somebody's blowing across.", "Kids say it's Dolm snoring. Might be."], when: { weather: 'storm', chance: 0.35 }, priority: 3 },
    { text: ["Snow. My knee told me at supper. Old knee, old floors.", "Never wrong about snow. Wrong about everything else. Like its owner."], when: { weather: 'snow', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Wind's tearing at the Lodge roof. Hale nailed it in seventy-nine. It'll hold. Hale's nails always hold."], when: { weather: 'wind', chance: 0.35 }, priority: 3 },

    // ── Time and place ──────────────────────────────────────────────────────────────────────────────
    { text: ["Morning, delver. Tea on the hearth. Help yourself. The cup with the chip is mine. The others are also mine."], when: { time: [360, 600], chance: 0.25 }, priority: 1, emotion: 'happy' },
    { text: ["Evening. Porch time. Hale's coming up. He'll correct everything I say. Sit and watch him do it. It's an art."], when: { time: [1080, 1380], chance: 0.25 }, priority: 1, emotion: 'happy' },
    { text: ["Blades, charms, lamps. Buy the lamp first. A sharp blade in the dark is just a way to cut yourself."], when: { ...LODGE, chance: 0.15 }, priority: 2 },
    { text: ["Pickaxe on the seam, not the rock beside it. Look for colour.", "Copper's green-stained, iron's rusty, silver's shy."], when: { ...LODGE, chance: 0.15 }, priority: 2 },
    { text: ["Jar-mimics on the lower Cellar floors. If a jar's standing too straight, it's not a jar. Real jars slouch."], when: { ...LODGE, chance: 0.15 }, priority: 2 },
    { text: ["Gloom wisps hate light. Drip-bats hate quiet. Stone crabs hate everything.", "Ember beetles just want to be left alone. Leave 'em."], when: { ...LODGE, chance: 0.15 }, priority: 2 },
    { text: ["The map wall. Every floor I ever walked. Pictures, mostly.", "That X is where Wenna lost a boot. Forty years ago. Still there."], when: { map: 'int.lodge', chance: 0.15 }, priority: 2 },
    { text: ["That's the pebble jar. A stone from every delver who ever went in. Hundreds. One missing. Your grandmother's.", "She went down once, 1150. Never said why. Never brought me a pebble. I've always wondered."], when: all({ map: 'int.lodge', chance: 0.09 }, H(3)), once: true, priority: 1 },
    { text: ["Tuesday. Maren's coming at eleven to tell me I'm dying.", "I'll tell her I'm not. She'll take my pulse and agree. Every week."], when: { dayOfWeek: 1, time: [360, 720], chance: 0.3 }, priority: 2, emotion: 'happy' },
    { text: ["Sunday. Down to the square at half three to out-lie Stellan Brandt. Pim keeps score. Pim cheats. For me."], when: { dayOfWeek: 6, time: [600, 960], chance: 0.3 }, priority: 2, emotion: 'happy' },
    { text: ["Market day. Fen's on the road. Fen and I go back. Don't ask how far. Far enough to keep a name quiet."], when: { dayOfWeek: [1, 5], chance: 0.3 }, priority: 2 },

    // ── Festivals ───────────────────────────────────────────────────────────────────────────────────
    { text: ["First Flush tomorrow. Tea contest. I go for the eggs. Tea-smoked eggs, delver. Best thing tea ever did."], when: { season: 'spring', day: 12 }, priority: 8 },
    { text: ["A flag on every stem! Ha! I don't know what it means. I shout it anyway. Everyone cheers. Works every year."], when: { season: 'spring', day: 13 }, priority: 9, emotion: 'happy' },
    { text: ["Blossom-viewing tomorrow. Sit under a tree and go quiet. I'm good at the tree part."], when: { season: 'spring', day: 25 }, priority: 8 },
    { text: ["Nine petals, one wish. Caught seven. Ate one. Doesn't count, Juno says. Juno's very strict."], when: { season: 'spring', day: 26 }, priority: 9, emotion: 'happy' },
    { text: ["Paddy Splash tomorrow. I'll be on the dyke with a cold noodle shouting advice nobody needs."], when: { season: 'summer', day: 10 }, priority: 8 },
    { text: ["The ducks decide! Ha! Wenna won the duck herding in fifty-eight. Used a pick handle. Disqualified. Worth it."], when: { season: 'summer', day: 11 }, priority: 9, emotion: 'happy' },
    { text: ["Firefly Vigil tomorrow. All the lanterns dimmed. I'll walk. With my lamp. Lit. Don't say anything."], when: { season: 'summer', day: 26 }, priority: 8, emotion: 'sad' },
    { text: ["Walk soft, delver. I count fireflies for Wenna. Every year she beats me. She's got a lot of time up there."], when: { season: 'summer', day: 27 }, priority: 9 },
    { text: ["Harvest Table tomorrow! I'm bringing spicy stew. Same as always. Maren's bringing a lecture. Same as always."], when: { season: 'autumn', day: 13 }, priority: 8, emotion: 'happy' },
    { text: ["For Oben, first! Then for Garrick, second, third and fourth. Try Berto's chestnut. Don't try the vegetables."], when: { season: 'autumn', day: 14 }, priority: 9, emotion: 'happy' },
    { text: ["Lanternfall tomorrow. I float one for Wenna every year.", "Paint a lamp on it. Can't write her name. Lune does it for me."], when: { season: 'autumn', day: 27 }, priority: 8, emotion: 'sad' },
    { text: ["Carry it down. Tell 'em we're here. Tell 'em I'm still up top, keeping the porch. She'll know what I mean."], when: { season: 'autumn', day: 28 }, priority: 9 },
    { text: ["Steam and Snow tomorrow. I judge the snow sculptures.", "I always give Pim a prize. Best Duck, last year. Best Wobble, before."], when: { season: 'winter', day: 11 }, priority: 8, emotion: 'happy' },
    { text: ["Steam and snow! Pim's made a badger. Big as a house. Well. Big as a Pim. First prize. Don't argue."], when: { season: 'winter', day: 12 }, priority: 9, emotion: 'happy' },
    { text: ["Long Night tomorrow. I give the delver's toast. Short one.", "'To the ones still down there. Walk lit.' Then I sit."], when: { season: 'winter', day: 27 }, priority: 8 },
    { text: ["Light kept, delver. Every lamp in the village lit.", "For one night I don't have to be the only one awake with a light."], when: { season: 'winter', day: 28 }, priority: 9 },

    // ── Birthday ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Seventy-eight! Or eighty-two. Depends which tale you believe. Hale says seventy-eight. Hale's no fun."], when: { season: 'winter', day: 6 }, priority: 10, emotion: 'happy' },

    // ── The village ─────────────────────────────────────────────────────────────────────────────────
    { text: ["Hale Hask has corrected every story I've told for thirty years.", "I'd not tell one without him. Wouldn't be true enough."], emotion: 'happy' },
    { text: ["Stellan says his walls'll outlast my tunnels. My tunnels are under his walls.", "Think about that. I do. Smugly. Every Sunday."], emotion: 'happy' },
    { text: ["Pim's going to be a delver. Or a fine liar. Same training. I've started him on the liar part. It's safer."], emotion: 'happy' },
    { text: ["Dorian wrote down my bear story and put little numbers on it.", "Footnotes, he calls 'em. I've never been so honoured."] },
    { text: ["Kesh Orlo believes every story I tell. Bless him. Some of 'em are true. He picked the right ones, mostly."] },
    { text: ["Maren comes Tuesdays and tells me I'll die. I tell her not this week. We've been right every week so far."], emotion: 'happy' },
    { text: ["Tobin's chimes on the Lodge eaves. When the wind's down the Stair they ring backwards. Lovely. Unsettling."] },
    { text: ["Berto laughs at all my tales in the right places.", "Best audience on the mountain. He's an actor. He knows where the places are."] },
    { text: ["Juno wants evidence. For my tales! Evidence! I showed her my knee. She wrote it down. I'm in a notebook now."], emotion: 'happy' },
    { text: ["Ilka came up to look at the Lodge foundations.", "Said 'old, solid, stubborn'. I said thank you. She meant the building."], emotion: 'happy' },

    // ── Lanterns ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Brumble! The toad. Ha! Lark's lantern lit.", "She'd have bought two lamps this spring. Sold her the good ones, too."], when: { flag: 'rite.loam' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["The Leaf. Posy's. She came up the hill road on her stick to tell me herself.", "Hasn't climbed it in thirteen years."], when: { flag: 'rite.leaf' }, once: true, priority: 6 },
    { text: ["The Stream! Corwin Orlo's lantern. He was old when I was young.", "I hope somebody's told him. I hope he cried. I did."], when: { flag: 'rite.stream' }, once: true, priority: 6 },
    { text: ["The Grove's lit. Hollis says the fox sat on the hat of it. On the hat! Don't tell me I tell tall tales now."], when: { flag: 'rite.grove' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["Steamrest's hot. I went up and put my knee in it.", "Delver, I made a noise I haven't made since 1171. Good noise."], when: { flag: 'rite.hearth' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["{player}. Sit down. No tale. Not today.", "{e:sad}My lantern. Thirty-three years in the dark because I broke a knee. I felt the ground thump. Three times.", "Dolm. It's him. He's up. ...He looked at your hands, didn't he? He always looked at the hands. Callused?"], when: { flag: 'rite.stone' }, once: true, priority: 7, emotion: 'surprised' },
    { text: ["The Gates at thirty-one are open. You're going down past where I stopped.", "Take two lamps. Take three. Come back."], when: { flag: 'rite.stone', chance: 0.5 } },
    { text: ["When you're down past thirty — the Vaults, floor thirty.", "There's a lantern by the Gates. Small. Brass. Wenna's.", "{e:sad}If it's still there. Don't light it. Just — bring it up. Only if it's no trouble. It's no trouble?"], when: all({ chance: 0.09 }, { flag: 'rite.stone' }, H(7)), once: true, priority: 1, emotion: 'sad' },
    { text: ["The Herd. Bells on the High Shelf.", "You can hear them at the Lodge when the wind turns. Haven't since I was forty."], when: { flag: 'rite.herd' }, once: true, priority: 6 },
    { text: ["The Craft lantern. Amsel Tarrow made me my first helmet lamp.", "Sixty years back. Lune's lit it for her, has she? Good."], when: { flag: 'rite.craft' }, once: true, priority: 6 },
    { text: ["The Moon. The Ninth. Every light on the mountain lit at once. I saw it from the porch. I put my lamp out.", "{e:happy}Didn't need it. First time in eleven years. Slept like a stone. Like a good stone. Deep."], when: { flag: 'rite.moon' }, once: true, priority: 7, emotion: 'happy' },

    // ── Once: tall tales, then true ones ────────────────────────────────────────────────────────────
    { text: ["Did I ever tell you about the cave bear? Fought it barehanded.", "Floor nine. Hale says raccoon. VERY large raccoon.", "{e:happy}Next week it'll be two bears. Listen out for it."], when: all(H(1), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Did I ever tell you about the two cave bears? Floor nine.", "One each hand. Hale says raccoons. Hale wasn't watching closely."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["The eel on floor nineteen. Long as the Lodge.", "I tied it in a knot and used it as a rope. Climbed out on it. True. Mostly."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["My knee. Floor fourteen. Hollow stag, I say. Big as a barn.", "{e:sad}...It was a child. Somebody's little one, lost down there. Carried her out and fell on the wet steps.", "Don't tell anyone. A stag gets you a free drink. A child gets you thanked. Can't abide being thanked."], when: all(H(7), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Wenna and I went down to the Gates in ninety-three, to see if they'd open without the lantern. They didn't.", "{e:sad}She left her lamp there for Dolm. Gift, she said.", "She died the next winter. I left it. Didn't seem mine to fetch."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Once found a whole room of jars on floor twenty-two. Pickles.", "Hollen pickles. Six hundred years old. Ate one. Still sour."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Delver secret: put your ear on the rock before you swing.", "Hollow sounds like a sigh. Ore sounds like nothing at all."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["I was the last Stone keeper. Did you know?", "Fed Dolm's lantern twenty years alone. Guild gone. Just me and a ladder."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["I knew a merchant once. Born in a blue-door house in this village.", "Went off to be a proper Lorre. Came back with a yak.", "Nobody's recognised 'em but me and Posy. We don't say. You don't say either. Delver's honour."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Stair-bets. Young ones dare each other a few steps in. I catch 'em and tell 'em the worst story I know.", "{e:happy}Then give 'em a sweet. Never fails. Kettlewick's had no lost children in thirty years. You're welcome."], when: all(H(1), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Your grandmother came up to buy her lamp every spring and asked about the deep floors.", "Every year. Very particular questions.", "About an ember. A first one. I told her what I knew. Not much. She said 'Dolm knows'. Hm."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["I've a box of pebbles from the Stair mouth. Dolm's change. When I go, tip it back in. Every one. Promise me."], when: all(H(8), { chance: 0.09 }), once: true, priority: 1 },

    // ── Choices ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Floor thirty-six. The worm. Long as Lantern Bridge. Ate a pick, handle and all. Want the rest?"], when: { ...H(1), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Every word.", reply: ["{e:happy}HA! Pull up a stool. It was a night like this one. Dark. Well. It's always dark down there."], friendship: 25 },
      { text: "Was it really a worm?", reply: ["{e:happy}You sound like Juno. It was a worm-ish shape. Long. Hungry. Fine. A big centipede. Still."], friendship: 15 },
      { text: "Another time.", reply: ["Suit yourself. It'll be longer by then. Two bridges."], friendship: 0 },
    ] },
    { text: ["Settle it. Stellan says a good wall's harder to make than a good tunnel. Who's right?"], when: { ...H(2), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "You are. Tunnels.", reply: ["{e:happy}HA! I'll tell him Sunday. In front of Pim. Witnesses."], friendship: 20 },
      { text: "Stellan. Walls.", reply: ["{e:angry}Traitor! ...Don't tell him I said you were right. You weren't. You were. Hrm."], friendship: 10 },
      { text: "It's the same work, upside down.", reply: ["{e:surprised}...Huh. That's good. I'm stealing it. It's mine now. Old delver saying."], friendship: 25 },
    ] },
    { text: ["How many lamps did you take down last time, delver?"], when: { ...H(3), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "One.", reply: ["{e:angry}One! ONE! Two next time. Three. You'll give an old man a turn."], friendship: 10 },
      { text: "Two, like you said.", reply: ["{e:happy}Good. Good delver. Someone listens. Have a sweet. Don't tell Maren."], friendship: 25 },
    ] },
    { text: ["Can I tell you something, delver? You won't laugh?"], when: { ...H(6), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "I won't laugh.", reply: ["{e:sad}I'm afraid of the dark. Bravest man the Stair ever saw. Afraid of his own bedroom. There. Said it."], friendship: 30 },
      { text: "I might. Tell me anyway.", reply: ["{e:happy}Ha! Honest. Fine. ...I'm afraid of the dark. Go on. Laugh. ...Thank you for not."], friendship: 25 },
    ] },
    { text: ["Linnet's offered to teach me letters. At my age. In a school. With Pim watching. Should I?"], when: { ...H(5), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Yes. Write your own tales.", reply: ["{e:happy}My own tales. In my own hand. Footnotes and all. ...Tuesday. I'll go Tuesday. After Maren."], friendship: 30 },
      { text: "Only if you want to.", reply: ["Want to? I'm terrified. That's usually how I know I ought."], friendship: 20 },
    ] },
  ],
  gift: {
    love: [
      "{e:surprised}{item}. Where did you — no. Don't tell me. Let me guess. Floor thirty-something. Delver. ...Thank you.",
      "{e:happy}{item}! HA! Now that's a gift! That's going on the map wall. Next to the boot.",
      "{e:happy}Oh, delver. {item}. I'll tell this story for years. It'll get bigger. You'll be nine feet tall in it.",
      "{e:surprised}{item}... Wenna would've liked you. She liked anyone who brought her {item}. Thank you.",
    ],
    like: [
      "{e:happy}{item}! Good. Useful. Hale'll be jealous. Don't tell him where I got it. Do. Tell him.",
      "{item}. That'll keep. Thank you, delver.",
      "{e:happy}Ha! {item}. You know the way to an old delver's heart. It's through the pocket.",
      "{item}. Good find. I'll put it by the hearth where people can see I've got friends.",
    ],
    neutral: [
      "{item}. Hm. Thank you, delver. Into the box it goes.",
      "Ah. {item}. I'll find a use. I found a use for a jar-mimic's tooth once.",
      "{item}? Well. It's the walk up the hill that counts. Thank you.",
      "{item}. That reminds me of a story. No it doesn't. Thank you, though.",
    ],
    dislike: [
      "{e:sad}{item}. That's a Maren gift, that is. Did she put you up to it?",
      "{item}. Hm. I'll eat it if I'm starving. I'm not starving. Not yet.",
      "{e:sad}...{item}. Delver, I've been down sixty floors. I'm too old for {item}.",
      "{item}. Thank you. I'll give it to Pim. Pim eats anything. Pim ate a candle once.",
    ],
    hate: [
      "{e:angry}Take it away. {item}. Out. Out of the Lodge. Not here. Not near me.",
      "{e:angry}{item}! Delver! You don't bring that up out of the Stair. Back down it goes.",
      "{e:sad}No. Not {item}. Please. I can't — just take it out. I'll be all right in a minute.",
      "{e:angry}{item}? Are you trying to give an old man bad dreams? Off with it.",
    ],
    birthday: [
      "{e:surprised}My birthday? Who told you? Hale. It was Hale. He pretends to forget and then tells everyone.",
      "{e:happy}A birthday gift! Ho! I'll tell everyone I got forty. You'll be thirty-nine of them.",
      "{e:happy}You remembered! That goes in the tale. 'And on my birthday, the delver came up the hill...'",
      "{e:surprised}For me? On my day? Delver. Sit down. You're getting the eel story. The long one.",
    ],
  },
};

export default def;
