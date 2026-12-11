/**
 * Sable — masked mist-reader. Owner: dialogue-c. Present only on mist days (her schedule is offstage otherwise), so
 * every line is spoken in mist and none needs a weather condition.
 * Voice: never says "I" (the self was given to the vigil): "this one". Plain sentences about strange things — the
 * mist read the way a farmer reads soil. Readings in the old set form: "The breath goes down. … ." Speaks of the
 * Wardens as sleeping neighbours, by name. Paid in tea, a meal or a true answer, never chimes.
 * SECRET: she is Corra Tarrow, Lune's older sister. Never named, and never "I", until the Mist Sister storyline flag
 * `story.corra.unmasked` (cast.md storyline 5, set by Sable's 10-bond scene). `story.corra.letter` (her 8-bond scene,
 * the undelivered letter read aloud) unlocks the in-between lines. Both ids are proposals for the story owner.
 * Priorities: 0 everyday · 1 one-time confidences · 2 one-time choices · 3 a lantern's own news · 4 the first lantern · 5 festival · 6 birthday.
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import type { Season } from '@/core/types';
import { beats } from './_beats';

const ID = 'sable';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const S = (season: Season): Condition => ({ season });
const D = (season: Season, day: number): Condition => ({ season, day });
const R = (rite: string): Condition => ({ flag: `rite.${rite}` });
const NR = (rite: string): Condition => ({ notFlag: `rite.${rite}` });
const RITES = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft', 'moon'];
const ANY_LIT: Condition = { any: RITES.map(R) };
const NONE_LIT: Condition = { notFlag: RITES.map((r) => `rite.${r}`) };
const UNMASKED = 'story.corra.unmasked';
const LETTER = 'story.corra.letter';
/** Spread-safe (uses `not`, so it never clobbers another `notFlag`). */
const MASKED: Condition = { not: { flag: UNMASKED } };

const lines: DialogueLine[] = [
  ...beats('sable'),
  // ── Bonds 0–2 ───────────────────────────────────────────────────────────────
  { text: ["The breath goes down. It came for you on the Ninth Step and set you here. Mist does not carry by accident."], when: { ...T0, ...MASKED } },
  { text: ["Stand to the left of this one. The mist leans right today. It would sit in your ear."], when: { ...T0, ...MASKED } },
  { text: ["You have the walk of the Ninth Step. Heel first, as if the ground might be wet. It usually is."], when: { ...T0, ...MASKED } },
  { text: ["A reading is not sold. It is paid for in tea, a meal, or a true answer. Chimes make the mist shy."], when: { ...T0, ...MASKED } },
  { text: ["Do not look at the mask so hard. The mist is looking at you. One watcher is enough."], when: { ...T0, ...MASKED } },
  { text: ["Water is read like mist. Slowly. Today the puddles say your boots leak."], when: { ...T0, ...MASKED } },
  { text: ["The flute has one hole. One note tells how thick the breath is. More notes would only be music."], when: { ...T0, ...MASKED } },

  // ── Bonds 3–5 ───────────────────────────────────────────────────────────────
  { text: ["The ranger leaves bread at the spirit path. It is very dry bread.", "Hollis Marrow is a good woman. Her ovens are not."], when: { ...T1, ...MASKED } },
  { text: ["The old tea-woman on the Switchback knows a walk the way others know a face.", "This one goes round her garden. Wide."], when: { ...T1, ...MASKED } },
  { text: ["Mist remembers. Say a thing in mist and it drifts up to Hush. That is why this one says so little."], when: { ...T1, ...MASKED } },
  { text: ["Your grandmother poured water left-handed, steadying with the right. You do the same. She would laugh at that."], when: { ...T1, ...MASKED } },
  { text: ["Sister Yew asks nothing. No gift on this mountain is larger than that one."], when: { ...T1, ...MASKED } },
  { text: ["Readers pass the craft one to one. This one had a teacher.", "The teacher's mask is somewhere across the water still."], when: { ...T1, ...MASKED } },

  // ── Bonds 6–8 ───────────────────────────────────────────────────────────────
  { text: ["The lamplighter trims her wicks to the quick on the bridge post. They gutter by midnight. Every time."], when: { ...T2, ...MASKED } },
  { text: ["There was a name, once. Put away under a lid carved like a face.", "Perhaps the lid lifts. Not today."], when: { ...T2, ...MASKED } },
  { text: ["The courier carries a weight that is not hers. It belongs to this one. It can wait. It has waited."], when: { ...T2, ...MASKED, notFlag: [UNMASKED, LETTER] } },
  { text: ["The readers believe the mask keeps the mist honest. This one believes it keeps something else together.", "Both may be true."], when: { ...T2, ...MASKED } },
  { text: ["On a high step, a long time ago, someone ran. The mountain let them go. Mountains do. They also wait."], when: { ...T2, ...MASKED } },

  // ── Bonds 9–10 (still masked) ───────────────────────────────────────────────
  { text: ["You have stood in the mist with this one more than anyone living. The mist has noticed. So has this one."], when: { ...T3, ...MASKED } },
  { text: ["If the mask came off in the glade and nothing broke, what then? ...Do not answer. This one is only practising."], when: { ...T3, ...MASKED } },
  { text: ["Bring the lamplighter to the glade one day. When the Fox is awake. Not before. The paths must hold three."], when: { ...T3, ...MASKED, ...R('grove') } },
  { text: ["Nine years of standing in other people's weather. It would be strange to have weather of one's own again."], when: { ...T3, ...MASKED } },

  // ── The readings (set form; practical) ──────────────────────────────────────
  { text: ["The breath goes down. It sits thick on your upper step.", "Pick tea there today. Breath tea is sweeter. It is not a story."], when: { ...S('spring'), ...MASKED } },
  { text: ["The breath goes down. Brumble turns over under the Ninth Step.", "Plant something tender. It will be forgiven its frost."], when: { ...S('spring'), ...MASKED } },
  { text: ["The breath goes down. Heavy on the Tarn.", "A thin fish with glass sides swims only now. The Orlos call it veilfin."], when: { season: ['spring', 'summer', 'autumn'], ...MASKED } },
  { text: ["The breath goes down. The paddies hold it like a bowl. Small newts with moss backs come up to taste it."], when: { season: ['spring', 'autumn'], ...MASKED } },
  { text: ["The breath goes down. On the pasture walls, sorrel that grows only in mist. Leaves like a heron's footprint."], when: { season: ['spring', 'summer'], ...MASKED } },
  { text: ["The breath goes down. Dewcaps stand up in the cedars and the ruins. Each holds one bead. Take one of three."], when: { season: ['spring', 'summer', 'autumn'], ...MASKED } },
  { text: ["The breath goes down. Lichen glows on the old walls, north faces. The motes gather there. So should you."], when: MASKED },
  { text: ["The breath goes down. A grey moth flies in the bamboo and the cedars.", "It leaves the air cooler where it passed."], when: { season: ['spring', 'summer', 'autumn'], ...MASKED } },
  { text: ["The breath goes down. Summer mist is short. It burns off by the noon gong. Do the mist work first."], when: { ...S('summer'), ...MASKED } },
  { text: ["The breath goes down. Lanternfall mist smells of smoke and persimmon. Pekoe dreams of the last pick."], when: { ...S('autumn'), ...MASKED } },
  { text: ["The breath goes down. Cold, today. Winter mist freezes on the cedars. Hush's breath, passing low."], when: { ...S('winter'), ...MASKED } },
  { text: ["The breath goes down. It is the grey. Mist that has forgotten what it is for. Close the shutters on your tea."], when: { ...NONE_LIT, ...MASKED } },
  { text: ["The breath goes down. Less grey than last season. Something under the mountain is remembering its work."], when: { ...ANY_LIT, ...MASKED } },
  { text: ["When the sun comes, this one goes. Do not look for the mask in clear weather. It will not be there."], when: { ...T1, ...MASKED } },

  // ── Spirit paths: the rules ─────────────────────────────────────────────────
  { text: ["Walk the stones. Only the stones. The gaps between are not ground, whatever your feet believe."], when: MASKED },
  { text: ["Carry a light on a spirit path. The stones see it from further off and wake sooner."], when: MASKED },
  { text: ["Do not run on the paths. The Fox runs. You are not the Fox. You will only arrive somewhere you did not mean."], when: MASKED },
  { text: ["Do not look back for the start of a path. It folds up behind you like a letter. It will not be there."], when: MASKED },
  { text: ["If the mist calls your name, do not answer with it. Answer with something you love. A dog. A tea. A person."], when: MASKED },
  { text: ["Bring something to leave at the end of a path. Bread, a stone, a song. The path keeps the account."], when: MASKED },
  { text: ["When the mist lifts, you are where the path was taking you. Do not argue. It has walked further than you."], when: MASKED },

  // ── The Wardens, as neighbours ──────────────────────────────────────────────
  { text: ["Brumble tells a joke when he wakes. The end of it arrives a year later. He is the only one who laughs on time."], when: MASKED },
  { text: ["Pekoe steals. A cup, a hat, a bun. It is always returned better. Do not be offended. Be flattered."], when: MASKED },
  { text: ["Sill does not like hurry. Stand still on the Lip and he will forget you are there. That is his kindness."], when: MASKED },
  { text: ["Russet never lies. He answers with a better question. You will be lost first. Then found. In that order."], when: MASKED },
  { text: ["Oben hates a cold kitchen more than anything. Even more than eating alone. Keep your stove lit for him."], when: MASKED },
  { text: ["Dolm counts. Ore, stones, steps, people. A stone for every one taken.", "Never dig up into a spring. He minds that."], when: MASKED },
  { text: ["Tuft speaks least of the nine.", "If you hear one goat bell where there are no goats, stand still. You are being counted."], when: MASKED },
  { text: ["Vesper loves a thing made crooked.", "Leave one stroke undone on anything you make. It lets the thing keep growing."], when: MASKED },
  { text: ["Hush remembers every name said on the mountain. Every promise. Be careful what you promise in mist."], when: MASKED },
  { text: ["The Wardens are not angry. They are tired. Keeping watch alone is a long night. You would lie down too."], when: { ...T1, ...MASKED } },

  // ── Places on her mist-day round ────────────────────────────────────────────
  { text: ["The glade at dawn. The breath comes down the Pass and pools here first. This is where it is easiest to read."], when: { map: 'spirit_glade', time: [360, 450], ...MASKED } },
  { text: ["The end of the cedar path. The ranger's bread waits on the stone.", "The Fox has first bite. A bargain has an order."], when: { map: 'cedarhush', ...MASKED } },
  { text: ["The steps. Sister Yew is on the third. This one is on the second.", "Neither of us is in a hurry to be on the first."], when: { map: 'shrine_ruins', ...MASKED } },
  { text: ["The little roadside shrine. Travellers leave pebbles and wishes.", "The wishes weigh more. The shrine carries both."], when: { map: 'terrace_road', ...MASKED } },
  { text: ["The ledge over the Long Pour. The water falls in three steps. Listen. The third note is lower in mist."], when: { map: 'mirror_tarn', ...MASKED } },
  { text: ["The bamboo stops whispering here. A hollow with no sound. Something breathes up from far below. Slowly."], when: { map: 'whisperstalk', ...MASKED } },
  { text: ["This end of the bridge. The lamplighter comes this way at a quarter to eight. This one leaves at twenty to."], when: { map: 'kettlewick', ...MASKED } },
  { text: ["On the third post of her round she hums. Water carries it. Do not tell her it carries."], when: { map: 'kettlewick', ...H(5), ...MASKED } },
  { text: ["Glimmer in the glade grass. Veilbloom. It opens only here, only in mist. Pick it and it closes. Look instead."], when: { map: 'spirit_glade', ...MASKED } },

  // ── Seasons ─────────────────────────────────────────────────────────────────
  { text: ["Mistbloom is this one's busiest season.", "The Grandmother breathes out every few days. Many readings. Little sleep."], when: { ...S('spring'), ...MASKED } },
  { text: ["The mistblossom opens after a mist night. Tomorrow, look at the trees on the middle steps. They will be pink."], when: { ...S('spring'), ...MASKED } },
  { text: ["Highsun mist comes after storms. Steam off the hot stones, not breath. It lies. Read it carefully."], when: { ...S('summer'), ...MASKED } },
  { text: ["Fireflies in mist look like mistmotes that have chosen a colour. They have not. Do not tell them."], when: { ...S('summer'), ...MASKED } },
  { text: ["Lanternfall mist is the clearest kind. That makes no sense. It is still true."], when: { ...S('autumn'), ...MASKED } },
  { text: ["The geese fly above the mist. They see the Grandmother's shoulders. They never stop to say how it looks."], when: { ...S('autumn'), ...MASKED } },
  { text: ["Stillsnow mist freezes on the mask. It cracks when this one speaks. So: few words, in winter."], when: { ...S('winter'), ...MASKED } },
  { text: ["Winter is the Owl's season. The longest nights. She keeps them safe if someone keeps the light. Someone will."], when: { ...S('winter'), ...MASKED } },

  { text: ["Highsun mist hangs longest in Whisperstalk. The cicadas stop when it comes. Listen to how quiet the bamboo is."], when: { ...S('summer'), ...MASKED } },
  { text: ["The breath goes down. Lanternfall mist greys the red cedars. Look for boletes under them. Take one of three."], when: { ...S('autumn'), ...MASKED } },
  { text: ["Winter mist is rare. When it comes, the Owl is near. Speak gently. Every word goes up."], when: { ...S('winter'), ...MASKED } },
  { text: ["The breath goes down. Frost on the dewcaps in the glade. They taste of snow. Leave two for the Fox."], when: { ...S('winter'), ...MASKED } },
  // ── Festivals (only if the mist comes on the day) ───────────────────────────
  { text: ["First Flush in mist. The pickers will win today. Breath leaves. Pekoe will be insufferable."], when: { ...D('spring', 13), ...MASKED }, priority: 5 },
  { text: ["Fireflies tonight, and mist. The dead are nearby and well. That is what the old ones said. Walk soft."], when: { ...D('summer', 27), ...MASKED }, priority: 5 },
  { text: ["Lanternfall, and mist. Watch upstream tonight. Count the lanterns on the water. Count them twice."], when: { ...D('autumn', 28), ...MASKED }, priority: 5 },
  { text: ["Tomorrow the river carries the lanterns down. This one makes one too. It is not floated from the bridge."], when: { ...D('autumn', 27), ...MASKED }, priority: 5 },
  { text: ["The Long Night. The names. Hush hears all of them. Some names are said by no one. Hush hears those too."], when: { ...D('winter', 28), ...MASKED }, priority: 5 },
  { text: ["Today is a day someone used to count. A birthday. Not this one's. Someone else's. Long ago.", "...Tea would be a kindness."], when: { ...D('winter', 25), ...MASKED }, priority: 6 },

  // ── The lanterns ────────────────────────────────────────────────────────────
  { text: ["Something woke. The breath changed in the night.", "Warmer by a hair. This one wept behind the mask. Do not mention it."], when: { ...ANY_LIT, ...MASKED }, once: true, priority: 4 },
  { text: ["Brumble is up. The soil on the Ninth Step breathed out at dawn.", "He remembers your grandmother's knees. He said so."], when: { ...R('loam'), ...MASKED }, once: true, priority: 3 },
  { text: ["Pekoe is awake. The tea-mist will be gentler now. Pour the first cup on the ground. He watches for that."], when: { ...R('leaf'), ...MASKED }, once: true, priority: 3 },
  { text: ["Sill stands on the Lip again. The middle of the water is open. The first fish of each season, put it back."], when: { ...R('stream'), ...MASKED }, once: true, priority: 3 },
  { text: ["The Fox. He walked past this one on the cedar path and did not stop. Then he came back and did.", "The paths will hold now. Walk them once a season, or they forget."], when: { ...R('grove'), ...MASKED }, once: true, priority: 3 },
  { text: ["Oben's springs steam through the mist like a kettle under a cloth.", "Set a spare bowl. He laughs out loud. Listen."], when: { ...R('hearth'), ...MASKED }, once: true, priority: 3 },
  { text: ["Dolm is up. The mountain's bones settled a finger's width.", "Walls everywhere stood a little straighter in the night."], when: { ...R('stone'), ...MASKED }, once: true, priority: 3 },
  { text: ["Tuft stood on the Knuckle in the mist and stamped once. The cloud over the upper meadow tore like wool."], when: { ...R('herd'), ...MASKED }, once: true, priority: 3 },
  { text: ["Vesper. A moth as wide as a sail over Whisperstalk.", "The lamplighter's lanterns will burn longer now. She will not know why. Let her not know a while."], when: { ...R('craft'), ...MASKED }, once: true, priority: 3 },
  { text: ["Hush opened her wings over Cloudgate. The breath passes through them gentle now. All nine are awake.", "Nine years. The vigil is over. This one does not know what to do with its hands."], when: { ...R('moon'), ...MASKED }, once: true, priority: 3 },
  { text: ["More motes every mist now. They are sparks from lanterns that went out, looking for home. Some have found it."], when: { any: [R('loam'), R('leaf'), R('stream')], ...MASKED } },
  { text: ["The Fox is not yet awake. The paths sleep. This one walks the mist the long way, as everyone used to."], when: { ...NR('grove'), ...MASKED } },
  { text: ["The Owl still sleeps on the Crown. The others doze and wake. They cannot settle without her. Not yet."], when: { ...ANY_LIT, ...NR('moon'), ...MASKED } },

  // ── The village ─────────────────────────────────────────────────────────────
  { text: ["Dolm let the old delver go, fifty floors down. Dolm lets few go. Pride would suit him. He wears fear instead."], when: MASKED },
  { text: ["The girl with the net kept a moth in a jar. It is not a moth. It is very nearly a moth. She is kind to it."], when: MASKED },
  { text: ["The merchant with the yak was born under a roof. The mist knows. The mist knows most things about roads."], when: { ...H(4), ...MASKED } },
  { text: ["The goatherd sings at dusk.", "On mist evenings the song comes down the mountain twice. The second time is the Herd."], when: MASKED },
  { text: ["The courier counts lanterns to find the bends of the Switchback. One post is lit that no one is paid to light."], when: { ...H(3), ...MASKED } },
  { text: ["The reeve voted, once, and a lantern went dark.", "He has carried that vote twenty years. It is enough. Tell him so."], when: { ...H(6), ...MASKED } },

  // ── After the letter (8-bond scene) ─────────────────────────────────────────
  { text: ["The letter was read. Aloud. The weight left the courier's bag and came here. It is lighter here. Strange."], when: { flag: LETTER, ...MASKED } },
  { text: ["Your grandmother never read it. Good. She would have come looking. She did not have the knees by then."], when: { flag: LETTER, ...MASKED }, once: true, priority: 1 },

  // ── After the unmasking: "I" again ──────────────────────────────────────────
  { text: ["Corra. Say it once, so I hear how it sounds now. ...Good. It still fits. A little tight in the shoulders."], when: { flag: UNMASKED }, once: true, priority: 4 },
  { text: ["I. I. It's like walking in new boots. I keep looking down to see who is wearing them."], when: { flag: UNMASKED } },
  { text: ["Lune made me cut a wick. Too short, she said.", "I said she always cut them short. We argued for an hour. Best hour in years."], when: { flag: UNMASKED } },
  { text: ["I still read the mist. Masked, in mist. That's the craft. On clear days I have a face. Two lives. Both mine."], when: { flag: UNMASKED } },
  { text: ["Granny Posy saw me in the square without the mask.", "She said 'You've grown, Corra'. Then she gave me soup. That was all."], when: { flag: UNMASKED } },
  { text: ["Nine years I said 'this one'. I was so afraid of 'I'. It turns out 'I' is just a person standing on a step."], when: { flag: UNMASKED } },

  // ── Once: questions, payment, small truths ──────────────────────────────────
  { text: ["Pay for the reading with a true answer. One question. What do you miss?"], when: { ...H(1), ...MASKED }, once: true, priority: 2, choices: [
    { text: "Someone who's gone.", reply: ["Yes. The mist knows that answer well. It is the commonest one. It is never small."], friendship: 20 },
    { text: "Where I came from.", reply: ["The lowlands. Flat, and loud, and no one's breath but your own. It is allowed to miss them."], friendship: 15 },
    { text: "Nothing. I'm here.", reply: ["...A rare answer. The mist checked it twice. It says you are not lying. Good."], friendship: 20 },
  ] },
  { text: ["The mist asks a question. When you light a lantern, who is it for?"], when: { ...H(3), ...MASKED }, once: true, priority: 2, choices: [
    { text: "For whoever's still out there.", reply: ["Yes. That is the old answer. The keepers said it on Cloudgate. This one has not heard it in nine years."], friendship: 25 },
    { text: "For the Wardens.", reply: ["Partly. They are the ones who sleep without it. But they are not the only ones in the dark."], friendship: 10 },
    { text: "For me.", reply: ["Honest. A light for yourself is still a light. Others will see it. Lights are generous that way."], friendship: 15 },
  ] },
  { text: ["Hold out your hand. ...The mist settles on the back of it before the palm.", "That means you work more than you rest."], when: { ...H(2), ...MASKED }, once: true, priority: 1 },
  { text: ["If you met someone who ran from the mountain, and came back, and hid, what would you say to them?"], when: { ...H(6), ...MASKED }, once: true, priority: 2, choices: [
    { text: "Welcome home.", reply: ["...The mist went very still just now. It does that, when something true is said near it."], friendship: 25 },
    { text: "Why did you run?", reply: ["Fear. Plain fear. On a high step, at night, with a light that was too heavy.", "It is not a good reason. It is the reason."], friendship: 15 },
    { text: "Stop hiding.", reply: ["Easy to say on a clear day. In mist, things are harder to stop. Still. This one heard."], friendship: 10 },
  ] },
  { text: ["A riddle the readers teach first.", "What is heavier the longer it is carried, and lighter the moment it is set down?", "...Not a stone. A word not yet said. Set yours down somewhere soft."], when: { ...H(4), ...MASKED }, once: true, priority: 1 },
  { text: ["The ranger left two loaves today. Two. Tell her the second is not needed. Do not tell her it was eaten."], when: { ...H(5), ...MASKED }, once: true, priority: 1 },
  { text: ["Do not ask the name. The answer would only be 'Sable'. That is a colour, and a coat, and a mask. Not a name."], when: { ...H(2), ...MASKED }, once: true, priority: 1 },
  { text: ["The reading is done. Pay as the old way asks. Tea, a meal, or a true answer."], when: { ...H(4), ...MASKED }, once: true, priority: 2, choices: [
    { text: "Tea.", reply: ["Good. Set the cup on the step. This one drinks after you go. Masks are poor at cups."], friendship: 15 },
    { text: "A true answer.", reply: ["Then: are you afraid of the dark?", "...The mist says yes. A little. That is the correct amount."], friendship: 20 },
    { text: "A meal.", reply: ["Rice, then. Plain, on the stone. The Fox may take a grain. That is fair."], friendship: 15 },
  ] },
  { text: ["The lamplighter painted a lantern with a girl on it. Silver hair. You saw it?"], when: { ...H(7), ...MASKED }, once: true, priority: 2, choices: [
    { text: "I saw it. Who is she?", reply: ["{e:sad}Someone the lamplighter remembers. That is a kindness. More than was earned."], friendship: 15 },
    { text: "I didn't look closely.", reply: ["Look, next time. For this one. Then say nothing about it. To anyone."], friendship: 10 },
  ] },
];

export default {
  id: ID,
  intro: [
    "The breath goes down. It is thick on the Ninth Step today. It brought you up from there.",
    "This one is called Sable, and reads the mist. When the mountain breathes out, you will see this one again.",
  ],
  lines,
  gift: {
    love: [
      "{e:happy}A {item}. Gathered in mist. The mist remembers your hand on it. So will this one.",
      "{e:happy}This. Yes. This is the right gift. The mask cannot smile. Imagine that it is.",
      "{e:happy}A {item}. There is light in it, still. Thank you. This one has not been given light in a long time.",
      "{e:surprised}...Where did you— no. Do not say whose brush this is. This one knows the stroke.",
    ],
    like: [
      "A {item}. Good. Simple things travel well in mist.",
      "Thank you. This one will keep it at the glade edge.",
      "A {item}. Kind. The breath approves.",
      "This is a fair payment. More than fair. The reading is owed now.",
    ],
    neutral: [
      "A {item}. The mist does not know what to make of it. Nor does this one. Thank you.",
      "Thank you. It will be left at the end of a path. Someone will need it.",
      "This one accepts it. The mountain will find it a use.",
      "A {item}. Hm. Very much of the clear-weather world.",
    ],
    dislike: [
      "Metal. It rings in the mist. It tells everything where this one is standing.",
      "Too bright. The colour shouts. The mist goes quiet around it, the way people do.",
      "Cooked meat. This one does not. Give it to the ranger. She will not either. Give it to the goatherd.",
      "No. Kindly meant. Still no.",
    ],
    hate: [
      "{e:angry}Put it away. Polished things show what is under the mask. That is not yours to see.",
      "{e:angry}From the Stair. Dolm counted that one. Take it back down. Today.",
      "{e:angry}No. Not that. Never offer this one a looking-glass again.",
      "{e:sad}This one asked for nothing. Least of all that.",
    ],
    birthday: [
      "{e:surprised}...How did you know the day? Nobody knows the day. Nobody who would say.",
      "{e:sad}A gift, today. The mist is blurring. That is the mist. It is only the mist.",
      "Someone once made a cake on this day, crooked, with nine dots of jam. Thank you. For reminding.",
      "{e:happy}Today counts again. Thank you for counting it.",
    ],
  },
} satisfies DialogueDef;
