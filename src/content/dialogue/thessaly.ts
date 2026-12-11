/**
 * Thessaly Orlo — talk lines. Owner: dialogue-b. Voice: docs/design/cast.md §Thessaly (brash, haggling, fish puns she
 * considers sacred, shouts prices at the rain; "minnow" when brisk, "pet" when fond). Teaches fish lore: where, when
 * and in what weather things bite, how to judge a fish, how the line behaves. Over-the-counter chatter only.
 * Priority ladder: see posy.ts header (0 general … 10 birthday).
 */
import type { Condition, DialogueDef } from '@/core/schema';
import { beats } from './_beats';

const ID = 'thessaly';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const all = (...c: Condition[]): Condition => ({ all: c });
const S = (season: 'spring' | 'summer' | 'autumn' | 'winter', chance?: number): Condition => (chance ? { season, chance } : { season });
const SHOP: Condition = { map: ['int.fishmonger', 'kettlewick'] };

const def: DialogueDef = {
  id: ID,
  intro: [
    "Ho! Fresh face! Thessaly Orlo, Orlo's Catch. Fish, bait, tackle. Opinions cost nothing. Worth more.",
    "You're the Lark's one? Ha! She bought one trout a week for forty years and haggled every single one.",
    "Rod's from my counter or from Kesh, or it's rubbish. Bring me anything with fins and I'll tell you what it's worth.",
  ],
  lines: [
  ...beats('thessaly'),
    // ── Tier 0–2 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Morning, minnow! Buying or browsing? Browsing's free. The fish notice, though."], when: T0 },
    { text: ["Look at the gills. Red, not brown. Eyes bright, not milky. Smell the lake, not the bucket. Then haggle."], when: T0 },
    { text: ["Fresh as gossip, these. Caught at six, sold by ten. Gossip goes off faster, mind."], when: T0, emotion: 'happy' },
    { text: ["When it bites, the line goes mad, then still, then mad. Reel when it rests. Ease off when it runs. Simple. Ha!"], when: T0 },
    { text: ["Reel into a run too long and your line snaps.", "Leave it slack too long and the fish spits the hook. Find the middle."], when: T0 },
    { text: ["River, lake, pond, paddy. Different fish in each. Try 'em all. The fish won't come to you. Except at my stall."], when: T0, emotion: 'happy' },
    { text: ["Bamboo trap in the river, check it next morning.", "Small fry, crabs, the odd sandal. I'll buy the fry. Not the sandal."], when: T0 },
    { text: ["Your grandmother haggled like the river owed her money. I liked her for it. Never let her win. She knew."], when: H(0, 3), emotion: 'happy' },

    // ── Tier 3–5 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Kesh sat down on that dock the day his dad left and never properly got up. Sixteen years.", "{e:sad}I bring him soup. He eats it. That's our talk."], when: T1, emotion: 'sad' },
    { text: ["Berto Finch. All waistcoat and weeping. Cooks fish like he's angry at it.", "...Sit near him at the Harvest Table. He's good company. Don't tell him I said."], when: T1, emotion: 'blush' },
    { text: ["Every fish has a temper. Darters zip. Divers sulk deep.", "Leapers jump. Bulldogs pull. Phantoms vanish. Learn the tempers."], when: T1 },
    { text: ["Night fish are bigger and meaner. Mudcats in the river, whiskerjaws in the tarn.", "Bring a lantern and a strong arm."], when: T1 },
    { text: ["Odessa comes Sundays. Thirty years, one argument. Cake.", "I say plum. She says honey. We're both wrong. It's lemon."], when: T1, emotion: 'happy' },
    { text: ["You've got a fisher's wrist now, pet. Loose. Patient.", "Kesh says so. Kesh said four words about you. That's a speech."], when: T1, emotion: 'happy' },
    { text: ["My dad kept the Stream lantern. Corwin Orlo. Moved down to my sister in eighty.", "The ferry sank that autumn. Coincidence. Ha."], when: T1 },

    // ── Tier 6–8 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Ten years, a letter a month to my brother. His boy's name at the bottom. My hand.", "{e:sad}Kesh doesn't know. Keep it that way, pet. For now."], when: T2, emotion: 'sad' },
    { text: ["He needed to hear from his boy. The boy couldn't. I could. So I did. Is that wrong? Don't answer. Buy a fish."], when: T2, emotion: 'sad' },
    { text: ["Kesh drowning. That's my nightmare. Kesh leaving. That's my other one.", "Kesh never leaving. That's my third. Ha. Busy nights."], when: T2 },
    { text: ["You come Sundays now, pet. You and Kesh at my table. Means more than I'll say. I'll say it in leftovers."], when: T2, emotion: 'happy' },
    { text: ["Loudest woman on the river, me. Keeps folk from asking the quiet questions. You've noticed. Course you have."], when: T2 },
    { text: ["Berto told me the truth about his stage days. Stagehand.", "Thought I'd laugh. I did. Then I stood up and clapped. Don't spread it."], when: all(T2, { chance: 0.5 }), emotion: 'blush' },

    // ── Tier 9–10 ───────────────────────────────────────────────────────────────────────────────────
    { text: ["Kesh wrote his dad himself. His own hand. Slow, big letters.", "First time. I read it. I didn't cry. Much. At all. Shut up."], when: T3, emotion: 'happy' },
    { text: ["I wrote my brother in my own name. First time in ten years. 'Rook.", "It's Thess. Come up for Lanternfall.' Seven words. Took a night."], when: T3 },
    { text: ["You're family now, pet. Orlo rules.", "You'll be fed, shouted at and told your fish are wrong. Forever. Congratulations."], when: T3, emotion: 'happy' },
    { text: ["When I'm old — older — you'll keep an eye on the boy?", "Not much. Just Sundays. He'll pretend he doesn't need it."], when: T3 },

    // ── Seasons ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Mistbloom! Snowmelt in the river, fish waking up hungry.", "Rush barbs in the shallows. Lanternfin char at dawn and dusk."], when: S('spring') },
    { text: ["Seedling minnows in the paddies in spring. Tiny. Sweet.", "Bitterlings in the farm pond. Pretty as a blush. Sell 'em to me."], when: S('spring') },
    { text: ["Spring! First fish of the season goes back in the water.", "Sill's share. Kesh does it without a word. Do it, minnow."], when: S('spring') },
    { text: ["Cascade jumpers at the tarn, spring and summer. Leap like they've been insulted. Hold firm when they jump."], when: S('spring') },
    { text: ["Frogs in the paddies. Not fish. Don't bring me frogs. Pim brought me frogs. I'm still finding frogs."], when: S('spring'), emotion: 'angry' },
    { text: ["Highsun! Fish go deep in the heat. Early or late, minnow. Noon fishing's for fools and Berto."], when: S('summer'), emotion: 'happy' },
    { text: ["Summer nights, glowgill minnows in the river. Little lights. Pretty. Tasty. Both. Ha!"], when: S('summer') },
    { text: ["Bream off the ferry dock in summer. Steady fish. Good for learning. Good for supper. Good for selling to me."], when: S('summer') },
    { text: ["Storm at three. Thunderhead eels come up in storms. Huge. Mean.", "Worth a fortune. Don't stand in the river with a rod in lightning."], when: S('summer') },
    { text: ["Paddy eels at night in summer. Slippery. Dive and sulk.", "Hold your nerve. Anselm sells me crabs, you sell me eels."], when: S('summer') },
    { text: ["Lanternfall! Fish fattening for winter.", "Copperback trout in the forest streams. Dusk smelt at the tarn at sunset."], when: S('autumn') },
    { text: ["Reedmouth pike in the tarn, autumn and winter. Teeth like a comb. Darts like gossip. Took my dad nine tries."], when: S('autumn') },
    { text: ["Autumn's smoking season. Cedar chips, trout split and salted. Hale eats half my smokehouse. Pays exact."], when: S('autumn'), emotion: 'happy' },
    { text: ["Mudcats in the river at night through autumn. Ugly as sin.", "Maribel wants 'em for broth. Ugly's where the flavour is."], when: S('autumn') },
    { text: ["Ice house is full of autumn catch. Winter's long. A fishmonger who doesn't plan is a fishmonger who eats bait."], when: S('autumn') },
    { text: ["Stillsnow! Ice on the tarn by the second week. Fish through it. Glassback whitefish under the ice. Ghost-pale."], when: S('winter') },
    { text: ["Snowmelt smelt in the morning river in winter. Hoarfrost char at the tarn, mornings. Dress warm. Fish faster."], when: S('winter') },
    { text: ["Frostlip gudgeon in the winter river. Little things. Easy. Good practice for cold fingers."], when: S('winter') },
    { text: ["Cold hands, cold fish, warm stove. That's winter at Orlo's.", "Come in. Shut the door. Don't drip on the cod. We've no cod."], when: S('winter'), emotion: 'happy' },
    { text: ["Winter's when I write letters. Lots of letters. Long ones. Don't ask who to. Mind your own fish."], when: all(S('winter', 0.4), H(4)) },

    // ── Weather ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Rain! Wet customers buy faster! FRESH TROUT! TWO CHIMES OFF IF YOU'RE DRIPPING!"], when: { weather: 'rain', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Rain! Rainfleck minnows come up in the wet. River or pond. Little speckled things. Easy money. Get your rod."], when: { weather: ['rain', 'storm'], chance: 0.35 }, priority: 3 },
    { text: ["Storm! Door's open, I'm still selling.", "Thunder scares the customers, not the fish. Thunderhead eel weather, this."], when: { weather: 'storm', chance: 0.35 }, priority: 3 },
    { text: ["Mist at dawn and the veilfin come up. Ghost-pale. Sweet.", "Kesh brings me two, never three. A lake full of 'em and he brings two!"], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["Veilfins are phantoms. They vanish on the line.", "Keep reeling slow and steady and they come back. Nerve, minnow."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["Mossback newts in the pond in mist. Spring and autumn. Not a fish. Sells like one. Don't tell the newt."], when: { weather: 'mist', season: ['spring', 'autumn'], chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["The mist the ferry sank. Eighty.", "Rook rowing, the old current, the rock he'd passed a thousand times. Nobody hurt. Just the boat."], when: all({ weather: 'mist', chance: 0.35 }, H(4)), priority: 3, emotion: 'sad' },
    { text: ["Snow! Stall's inside today. Fish keep better, I keep worse.", "Pantry at half four for a warm bun. Odessa's treat. She doesn't know."], when: { weather: 'snow', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Wind's up. Cast with it, not against. And hold your hat.", "Lost three hats to the river. River's got better taste than me."], when: { weather: 'wind', chance: 0.35 }, priority: 3 },

    // ── Time and place ──────────────────────────────────────────────────────────────────────────────
    { text: ["Early! Traps checked, ice box full, stall up. Morning fish are the honest ones. By noon they're lying."], when: { time: [360, 600], chance: 0.25 }, priority: 1, emotion: 'happy' },
    { text: ["Evening. Washing down the river steps. Then Odessa's. Then letters. Then bed. Then traps. Round it goes."], when: { time: [1020, 1260], chance: 0.25 }, priority: 1 },
    { text: ["Bait's on the left. Worms for river, dough for pond, crickets for the tarn in summer. Right bait, right water."], when: { ...SHOP, chance: 0.1 }, priority: 2 },
    { text: ["Better tackle, easier line. A good float shows the bite early.", "Kesh carves the best floats on the mountain. I sell 'em. He sulks."], when: { ...SHOP, chance: 0.1 }, priority: 2 },
    { text: ["Bring me a fine fish, I'll pay fine. Superb, I'll pay superb.", "Radiant, I'll frame it and then pay. Quality's money."], when: { ...SHOP, chance: 0.1 }, priority: 2 },
    { text: ["Knife along the belly, not the back. Thumb out the bloodline. Rinse cold. That's a cleaned fish. Now you know."], when: { ...SHOP, chance: 0.1 }, priority: 2 },
    { text: ["River steps stall till half twelve, counter after one.", "Thursdays I'm shut. Thursdays the fish get a day off from me."], when: { ...SHOP, chance: 0.1 }, priority: 2 },
    { text: ["Thursday. Shut. Digging bait in the paddies, then out to see the boy at the tarn.", "Bring him something. He won't ask."], when: { dayOfWeek: 3, chance: 0.3 }, priority: 2 },
    { text: ["Sunday. Supper for Kesh at four. He eats like a heron. Quiet, then all at once. You're invited. Bring bread."], when: { dayOfWeek: 6, chance: 0.3 }, priority: 2, emotion: 'happy' },
    { text: ["Market day! Fen's got sea salt. Real sea.", "Nobody up here's seen the sea. Salt's proof it's there. I buy the lot."], when: { dayOfWeek: [1, 5], time: [360, 900], chance: 0.3 }, priority: 2 },
    { text: ["Tonight I'm going up to the inn to tell Berto his stew's a crime.", "Twice a week. It's a civic duty. Somebody has to."], when: { dayOfWeek: [1, 5], time: [900, 1110], chance: 0.3 }, priority: 2, emotion: 'blush' },
    { text: ["Friday. Hale'll be in after the tarn.", "Says 'hrm', points at a trout, leaves exact change. Best customer I've got."], when: { dayOfWeek: 4, chance: 0.3 }, priority: 2 },

    // ── Festivals ───────────────────────────────────────────────────────────────────────────────────
    { text: ["Tea contest tomorrow. Tea-smoked fish! Nobody does it but me.", "Ysolde says it's a crime against the leaf. Ha! Crimes sell."], when: { season: 'spring', day: 12 }, priority: 8, emotion: 'happy' },
    { text: ["A flag on every stem! Smoked trout on a stick, two chimes! Fresh as gossip! Fresher than the gossip, today."], when: { season: 'spring', day: 13 }, priority: 9, emotion: 'happy' },
    { text: ["Blossom-viewing tomorrow. Rice balls with pickled fish in the middle.", "Surprise in every bite. Pim hates surprises."], when: { season: 'spring', day: 25 }, priority: 8 },
    { text: ["She's breathing pink, pet. Sit down. Eat a rice ball.", "Quiet at noon. I can be quiet. Watch. ...See? Ha! Ruined it."], when: { season: 'spring', day: 26 }, priority: 9, emotion: 'happy' },
    { text: ["Paddy Splash tomorrow. I go for the frogs. Not to sell.", "To watch Juno catch 'em and let 'em go. Best show in summer."], when: { season: 'summer', day: 10 }, priority: 8 },
    { text: ["The ducks decide! Ha! Anselm's crabs are on my stall today.", "Paddy crabs, three for a chime. Feet in, wallets out!"], when: { season: 'summer', day: 11 }, priority: 9, emotion: 'happy' },
    { text: ["Vigil tomorrow. I walk with Odessa. We count fireflies.", "We argue the count. We're both wrong. Linnet's right. Always."], when: { season: 'summer', day: 26 }, priority: 8 },
    { text: ["Walk soft, pet. ...Quiet's hard for me. I'll hold your arm. That way I'll remember to whisper."], when: { season: 'summer', day: 27 }, priority: 9 },
    { text: ["Harvest Table tomorrow. I'm bringing heron's share.", "Grilled fish, salt, sour plum. Better than Berto's. Don't tell him. Tell him."], when: { season: 'autumn', day: 13 }, priority: 8, emotion: 'happy' },
    { text: ["For Oben, first! Then fish for everyone. Berto's judging.", "If he calls my fish 'honest' I'll put him in the river."], when: { season: 'autumn', day: 14 }, priority: 9, emotion: 'happy' },
    { text: ["Lanternfall tomorrow. I float one for my brother. Every year. Write his name big so the river can read it."], when: { season: 'autumn', day: 27 }, priority: 8, emotion: 'sad' },
    { text: ["Carry it down. Rook's lantern's the blue one with the boat on. It's a bad boat. I painted it. He'll know."], when: { season: 'autumn', day: 28 }, priority: 9 },
    { text: ["Steam and Snow tomorrow. Ice fishing on the tarn! I run the weigh-in. My scale is honest. Bring me a monster."], when: { season: 'winter', day: 11 }, priority: 8, emotion: 'happy' },
    { text: ["Steam and snow! Holes cut, lines down! Biggest fish wins.", "Last year Pim won with a boot. He argued it was a fish. It was a boot."], when: { season: 'winter', day: 12 }, priority: 9, emotion: 'happy' },
    { text: ["Long Night tomorrow. Kesh and I light the lantern on the dock together.", "Then the names. Then soup. Then I cry. Ha. Tradition."], when: { season: 'winter', day: 27 }, priority: 8 },
    { text: ["Light kept, pet. If you see me sniffling, it's the cold. It's always the cold. It's never the cold."], when: { season: 'winter', day: 28 }, priority: 9, emotion: 'sad' },

    // ── Birthday ────────────────────────────────────────────────────────────────────────────────────
    { text: ["My birthday! Fifty-nine! Kesh carved me a fish. Eyes crossed.", "Says it's a portrait. Won't say of who. Keeping it forever."], when: { season: 'summer', day: 21 }, priority: 10, emotion: 'happy' },

    // ── The village ─────────────────────────────────────────────────────────────────────────────────
    { text: ["Kesh. Feels everything, says nothing. Same as the lake. Orlo men. Useless. Lovely."] },
    { text: ["Hale. Points, pays, leaves. Never a word. Best customer I've got. Worst conversation."] },
    { text: ["Maribel buys the fish nobody wants. Mudcats, sculpins, the ugly ones.", "Then the whole square queues. Clever girl."] },
    { text: ["Odessa's the only person I'd lend money to. She'd never take it. That's why I'd lend it."] },
    { text: ["Berto's fish stew. What's the difference between it and a crime?", "A crime has a motive. Ha! Ha. ...It's not that bad."], emotion: 'happy' },
    { text: ["Anselm brings me paddy crabs in a bucket with a lid. The lid's for the ducks. The ducks are the real thieves."] },
    { text: ["Fen's sea salt. I've never seen the sea. Neither has Fen, I think. Fen says yes. Fen says a lot of things."] },
    { text: ["Pim tried to sell me a frog as a fish. A FROG. I gave him a chime for the nerve. Then the frog went back."], emotion: 'happy' },
    { text: ["Nessa wants Kesh to see the world. Kesh wants Nessa to see the lake.", "They'll both get there. Young people take the long way."] },
    { text: ["Dorian asked me what a gudgeon was. I showed him. He wrote it down. Drew it. Badly. I bought the drawing."], emotion: 'happy' },
    { text: ["Sorrel and Kesh sit on the dock without talking. Since they were six.", "Best friends I ever saw. Not a word between 'em."] },

    // ── Lanterns ────────────────────────────────────────────────────────────────────────────────────
    { text: ["The toad lantern! Worms back in the soil. Worms back in my bait tub. Good worms! Fat! Thank you, pet!"], when: { flag: 'rite.loam' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["Leaf lantern lit. Ysolde bought tea-smoked fish off me.", "Tea-smoked! Said 'it is honest'. Highest praise she's got. Ha!"], when: { flag: 'rite.leaf' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["Pet. The Stream. My dad's lantern.", "{e:sad}The old ferry lantern's glowing under the tarn. Twenty-four years down there. Kesh sat on the dock and shook.", "{e:happy}He rowed. Rowed! To the island and back! I'm writing to Dad tonight. In my own name. Ha! Look at me. Look at me."], when: { flag: 'rite.stream' }, once: true, priority: 7, emotion: 'surprised' },
    { text: ["Fish are back where they ought to be since Sill woke.", "Right fish, right water. The middle of the river's open again."], when: { flag: 'rite.stream', chance: 0.4 }, emotion: 'happy' },
    { text: ["Grove's lit! Mushrooms for a fry. A fresh mushroom fry with river trout.", "I'll die happy. Not yet. After the fry."], when: { flag: 'rite.grove' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["Steamrest's hot. Berto sent down a note. Seven words: 'The baths are open.", "Come. Bring nothing.' I'm bringing fish."], when: { flag: 'rite.hearth' }, once: true, priority: 6, emotion: 'blush' },
    { text: ["Stone lantern. Cave fish in the deep pools now, they say. No eyes.", "Don't bring me those. I'm not selling a fish that can't see me."], when: { flag: 'rite.stone' }, once: true, priority: 6 },
    { text: ["Herd lantern. Goat butter for frying trout. You've no idea what you've done. You've changed fish forever. Ha!"], when: { flag: 'rite.herd' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["Night Market! A stall after dark! Grilled fish under lanterns.", "I'll shout prices at the moon. It's a good listener."], when: { flag: 'rite.craft' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["All nine, pet. The tarn's so still you can see Cloudgate twice. Kesh stood on the dock and laughed. Out loud.", "{e:sad}I haven't heard him laugh since he was twelve.", "I sat down on the river steps. Sold nothing all morning. Didn't care."], when: { flag: 'rite.moon' }, once: true, priority: 7, emotion: 'sad' },

    // ── Once: confidences and stories ───────────────────────────────────────────────────────────────
    { text: ["Corwin's pike. My dad fought a reedmouth pike in the tarn nine times.", "Lost nine times. Big as a door, he said. Still there."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["When Rook went down to Ostry, Kesh was twelve. He wouldn't go. Sat on the dock. Rook asked me to keep him.", "{e:sad}So I kept him. Half-raised him. Badly. Loudly. He turned out quiet anyway. Some things you can't fix."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Kesh carved me a float shaped like a fish with my face. For my birthday.", "When he was eight. I've got it in my apron. Now. Always."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Berto and I. Supper. Once. He cooked fish stew. It was a crime.", "I ate it all. Then I said 'again'. Don't you laugh."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1, emotion: 'blush' },
    { text: ["The letters. I keep copies. A drawer. Ten years. Kesh's voice, my hand. I made him sound happier than he is.", "{e:sad}And then Rook writes back to Kesh, and I read that too. And I make up Kesh's answer. Am I a monster, pet?"], when: all(H(7), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Sell you a secret for a chime? Worms bite better after rain. Every fish knows. Now you do. That's a bargain."], when: all(H(1), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Your grandmother came to the stall once with a carp from her pond.", "Ugliest fish I ever saw. 'Thirty chimes,' she said.", "{e:happy}I gave her twelve. She gave me a jar of plum pickle. I ate the pickle, she ate the carp. We both won."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["When the ferry sank I was on the dock. Rook swam out.", "Came back with the oar. Just the oar. Hung it on my wall. That one."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Never married. Had offers. Three.", "A fisherman, a farmer and a man from Ostry with a hat. I said no to the hat first."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Fish pun for you. Why do eels lose every argument? They always slip the point.", "...That's ancient. That's sacred. Don't you groan."], when: all(H(1), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Koi are not food. I say it again: koi are NOT food.", "Somebody brought me one once to sell. I put it in the river and him after it."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1, emotion: 'angry' },
    { text: ["Kesh carves a float for everyone who leaves. A shelf of 'em.", "Two hundred. I dust it. He thinks I don't know. One's blank."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1 },

    // ── Choices ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["You gut your own fish, minnow?"], when: { ...H(1), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Of course.", reply: ["Good. Belly, not back. Thumb out the bloodline. You'll do."], friendship: 20 },
      { text: "I'd rather not.", reply: ["Then bring 'em here. I'll do it for the guts. Bait's bait."], friendship: 10 },
      { text: "Teach me?", reply: ["{e:happy}Ha! A student! Sleeves up, knife here, and don't faint on my fish."], friendship: 25 },
    ] },
    { text: ["Settle it. Sunday cake. Plum or honey?"], when: { ...H(2), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Plum.", reply: ["{e:happy}HA! Told her. Thirty years I've told her. You're coming Sunday to say it to her face."], friendship: 20 },
      { text: "Honey.", reply: ["{e:angry}Traitor! Odessa's got to you. She bribes. With cake. Honey cake. ...It's good cake."], friendship: 10 },
      { text: "Lemon.", reply: ["{e:surprised}...Lemon. Nobody's ever said lemon. Lemon. I need to sit down. Lemon!"], friendship: 25 },
    ] },
    { text: ["Berto's stew. Crime or not? Be honest, I'll know."], when: { ...H(3), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "A crime.", reply: ["{e:happy}HA! A witness! I'm telling him. Tonight. He'll cry. I'll enjoy it. Then I'll eat the stew."], friendship: 20 },
      { text: "It's quite good, actually.", reply: ["{e:angry}You've eaten it? Willingly? ...More than once? You're both mad. Bring me a bowl. To test."], friendship: 15 },
    ] },
    { text: ["Kesh. Should I push him to go see his dad? Or let him be?"], when: { ...H(5), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Let him write first.", reply: ["{e:sad}Write. Himself. ...He can't, pet. He never learned well. I'm the one who — never mind. Never mind."], friendship: 25 },
      { text: "Go with him.", reply: ["Me? Down the mountain? I'd fight the river all the way. ...Maybe. Maybe."], friendship: 20 },
    ] },
    { text: ["The letters. If Kesh found out — would he hate me?"], when: { ...H(7), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "He'd thank you.", reply: ["{e:sad}Thank me. Hm. Orlo men don't thank. They carve. ...Maybe he'd carve me something. Ha."], friendship: 30 },
      { text: "Tell him before he finds out.", reply: ["Before. Yes. Hate's worse when it's a surprise. I'll find the words. Loud ones, probably."], friendship: 25 },
    ] },
  ],
  gift: {
    love: [
      "{e:happy}{item}! Oh, pet! Now THAT'S a gift! I'll tell the whole river!",
      "{e:surprised}{item}? For me? Who taught you taste? Not Berto. I'd know.",
      "{e:happy}{item}! Fresh as gossip and twice as welcome. Thank you, pet. Truly.",
      "{e:happy}Look at that. {item}. You've a good eye. Better than mine, nearly. Nearly.",
    ],
    like: [
      "{e:happy}{item}! Good stuff. Thank you, minnow.",
      "{item}. That'll do nicely. I'll put it by the ice box.",
      "{e:happy}Ha! {item}. Kind of you. Very kind.",
      "{item}! You can come again. Bring more.",
    ],
    neutral: [
      "{item}. Thanks, minnow. I'll find a use.",
      "{item}? Well. It's not a fish. But thank you.",
      "Ha. {item}. Into the back with it.",
      "{item}. Hm. Ta.",
    ],
    dislike: [
      "{e:sad}{item}. They die and smell, same as fish, but nobody pays. Thanks, pet.",
      "{item}. That's very delicate. I'm not. Give it Odessa.",
      "{e:sad}...{item}. I'll smile. Watch. Ha. There.",
      "{item}. Not my sort of thing, minnow. Nice thought.",
    ],
    hate: [
      "{e:angry}{item}!? In MY shop? Out. Out before I gut it.",
      "{e:angry}{item}. Did Berto cook this? He did. I can tell. Take it away.",
      "{e:angry}No. Not {item}. Never {item}. River's that way. Use it.",
      "{e:angry}{item}! That's a scandal! I'm telling Odessa. She'll tell everyone.",
    ],
    birthday: [
      "{e:surprised}My birthday! Who told you? Odessa. Thirty years and she still can't keep a secret. Good.",
      "{e:happy}A present! For me! FRESH BIRTHDAY GIFT, ONE ONLY, NOT FOR SALE!",
      "{e:happy}You remembered, pet. Kesh forgets. Then he remembers at midnight with a float. Ha!",
      "{e:surprised}For my birthday? Oh, you minnow. Come here. No — come here. There.",
    ],
  },
};

export default def;
