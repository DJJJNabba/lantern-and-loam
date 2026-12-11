/**
 * Juniper "Juno" Thane, 10 — bug collector. Owner: dialogue-c.
 * Voice: a visiting professor in rain boots. Precise and literal; honorific + full name for every adult (and for Pim);
 * invents Latin-sounding species names; never "I think" — "the evidence suggests". Real bug hints follow
 * src/content/items/wild_critters.ts (names, seasons, places, hours). Her mother surveys lowland roads; the jar by her
 * bed holds a glowing moth she half-believes is Vesper's child.
 * Priorities: 0 everyday · 1 weather and one-time confidences · 2 one-time choices · 4 lantern news · 5 festival · 6 birthday.
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import type { Season, Weather } from '@/core/types';
import { beats } from './_beats';

const ID = 'juno';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const S = (season: Season): Condition => ({ season });
const W = (...weather: Weather[]): Condition => ({ weather });
const D = (season: Season, day: number): Condition => ({ season, day });
const R = (rite: string): Condition => ({ flag: `rite.${rite}` });
const SCHOOL = [0, 1, 2, 3, 4];

const lines: DialogueLine[] = [
  ...beats('juno'),
  // ── Bonds 0–2: formal, testing your manners ─────────────────────────────────
  { text: ["Good morning, Farmer {player}. Please lift your left boot. Slowly.", "Thank you. That was a woodlouse. He has a family."], when: T0 },
  { text: ["I am conducting a survey. Question one: have you stepped on any beetles today?", "Please think carefully. I'll wait."], when: T0 },
  { text: ["Farmer {player}, you have a ladybird on your collar. No, leave her. She chose you."], when: T0, emotion: 'happy' },
  { text: ["The evidence suggests you are new. Your boots are too clean and you look at the lanterns."], when: T0 },
  { text: ["I am ten. I have two hundred and six insects on record. Pim Quince has one frog and an attitude."], when: T0 },
  { text: ["You may call me Juno. Everyone does. Grandpa calls me Juniper when I've been in the drains."], when: T0 },
  { text: ["Please don't pick up the striped caterpillars. They aren't dangerous. They're just shy."], when: T0 },

  // ── Bonds 3–5: colleagues ───────────────────────────────────────────────────
  { text: ["I've started a page about you in my notebook. Under 'large animals, friendly'.", "That's a good section. Bram Calloway's in it."], when: T1, emotion: 'happy' },
  { text: ["Mum surveys roads in the lowlands. She said one year. That was three years ago.", "The evidence is... still coming in."], when: T1, emotion: 'sad' },
  { text: ["Master Dorian Ashgrove called me 'colleague' on Thursday. I've written it down with the date."], when: T1, emotion: 'blush' },
  { text: ["Grandpa says a good reeve listens more than she talks. I'm practising on beetles. They're very good listeners."], when: T1 },
  { text: ["Snails are named Gerald. All of them. I've explained the system to Pim Quince twice."], when: T1 },
  { text: ["Do you know what a bug net is really for? Asking.", "You catch, you look, you let go. It's a question, not a cage."], when: T1 },

  // ── Bonds 6–8 ───────────────────────────────────────────────────────────────
  { text: ["I have a jar by my bed. Something lives in it that glows.", "That's all I can say. It's already more than I've told Grandpa."], when: T2 },
  { text: ["Grandpa reads me the old Ledger at night. He does voices. He does the Wardens like very tired uncles."], when: T2, emotion: 'happy' },
  { text: ["When I discover a new species I'll need a witness. Someone reliable. With clean hands.", "Wash them, please."], when: T2 },
  { text: ["Pim Quince was scared of the dark walk. I pretended I was. So he could walk me. That's science too."], when: T2 },
  { text: ["Sometimes I write to Mum about beetles so I don't have to write about the other thing."], when: T2, emotion: 'sad' },

  // ── Bonds 9–10 ──────────────────────────────────────────────────────────────
  { text: ["When I let the moth go — when, not if — I want you there.", "In case it's frightened. In case I am."], when: T3, emotion: 'sad' },
  { text: ["I've revised the evidence about Mum. New conclusion: she loves me from a long way off.", "Long ways are still ways."], when: T3 },
  { text: ["Your species is going to be green. Small. Very good at climbing. Hard to catch.", "I've already decided. I'm just waiting for it to exist."], when: T3, emotion: 'happy' },
  { text: ["You're in my notebook under a new section now. It's called 'people'. You're the first entry."], when: T3, emotion: 'blush' },

  // ── Spring ──────────────────────────────────────────────────────────────────
  { text: ["Petal Hoverflies are out. Spring only, daytime. They hang in the air and whine like a kettle about to sing."], when: S('spring') },
  { text: ["Teaback Jewel Beetles live on farms and in the village, spring and summer. Look at tea bushes. Look twice."], when: S('spring') },
  { text: ["Tarn Striders skate on still water.", "The tarn, the paddies, your pond, probably. Don't splash. They hate splash."], when: S('spring') },
  { text: ["Mistblossom petals fall on the shrine steps and the hoverflies follow them down. It's very orderly."], when: S('spring') },
  { text: ["Frogs are in the paddies. I don't collect frogs. That's Pim Quince's department. We have a treaty."], when: S('spring') },

  // ── Summer ──────────────────────────────────────────────────────────────────
  { text: ["Ember Fireflies. Summer, after dark, over the paddies and the river. Through your fingers they look warm."], when: S('summer') },
  { text: ["Bell Cicadas stop when you're close. So: don't be close. Stand still in the forest. They forget you."], when: S('summer') },
  { text: ["The Cedar Horn Beetle comes out at night in summer, in the forest. It smells of cedar. I've seen two. Ever."], when: S('summer') },
  { text: ["Lacquer Stags come out at dusk. Forest and the shrine ruins. Their jaws shine like Grandpa's tea tray."], when: S('summer') },
  { text: ["Jade Darners hunt over the tarn and the paddies by day. Their wings crackle. Like paper being folded."], when: S('summer') },
  { text: ["Lantern Swallowtails like clear days. Village, pasture, farms.", "They leave gold on your fingers. It washes off. Sadly."], when: S('summer') },

  // ── Autumn ──────────────────────────────────────────────────────────────────
  { text: ["Chime Crickets sing at night in autumn. Farms, village, pasture.", "Count the chirps and you can tell how cold it is."], when: S('autumn') },
  { text: ["Lanternfall Skimmers hover over the paddies by day. Autumn only. They're the last of the dragonflies."], when: S('autumn') },
  { text: ["Prayerleaf Mantises are in the pasture grass. Summer into autumn. They look like they're thinking. They are."], when: S('autumn') },
  { text: ["Leaves are falling. Every leaf is a roof for something.", "I'd ask you not to rake, but Grandpa says I can't ask everyone."], when: S('autumn') },
  { text: ["I've started a Lanternfall lantern. I'm painting moths on it. Accurate ones."], when: S('autumn') },

  // ── Winter ──────────────────────────────────────────────────────────────────
  { text: ["Hearth Ladybirds come out in winter, by day. Village, springs, farms. They like warm walls."], when: S('winter') },
  { text: ["Frost Springtails jump on the snow up in the forest and the pasture. Very small. Very bouncy. Very brave."], when: S('winter') },
  { text: ["Pillstone Woodlice are out every season.", "Under stones in the ruins, the forest, your farm. They roll up. It's polite."], when: S('winter') },
  { text: ["Winter is for cataloguing. Master Dorian Ashgrove lends me the big table. He brings biscuits. For the table."], when: S('winter') },
  { text: ["Most insects sleep in winter. I check on them. Gently. Like a nurse."], when: S('winter') },

  // ── Weather ─────────────────────────────────────────────────────────────────
  { text: ["Rain! The snails are out. Every Gerald on the mountain. Please watch your feet."], when: W('rain'), priority: 1, emotion: 'happy' },
  { text: ["My boots are for exactly this. I wear them in sun to be ready for exactly this."], when: W('rain', 'storm'), priority: 1 },
  { text: ["Storms knock owlets out of nests. If you find one, don't touch it. Fetch Ranger Hollis Marrow. Run."], when: W('storm'), priority: 1, emotion: 'sad' },
  { text: ["Mist Moths only fly in mist. The forest, the bamboo, sometimes further.", "Grey wings. They leave cold air behind."], when: W('mist'), priority: 1 },
  { text: ["In mist, mistmotes float up, not down. Ninety-one percent of them.", "I counted to a hundred and stopped. Respectfully."], when: W('mist'), priority: 1 },
  { text: ["Snow. Pim Quince has a fort. I have a better fort and a plan. The plan has three stages."], when: W('snow'), priority: 1 },
  { text: ["Wind is bad for netting. Everything blows sideways. Including me."], when: W('wind'), priority: 1 },
  { text: ["Yesterday's rain brings the apricot caps up in the forest.", "Mistress Sorrel Vey says. She's never wrong about caps."], when: { custom: { id: 'rained_yesterday' }, season: ['summer', 'autumn'] } },

  // ── Places and times ────────────────────────────────────────────────────────
  { text: ["We're in lessons. I'm allowed to talk to visitors if I stand up. ...I'm standing up."], when: { map: 'int.school' } },
  { text: ["Teacher Linnet Farrow is doing the stars today. I'm correcting gently. In the margins."], when: { map: 'int.school' } },
  { text: ["Mistress Sorrel Vey's herb garden is the best hunting ground in the village.", "She lets me. Unless I step on the sage."], when: { map: 'kettlewick', time: [360, 540] } },
  { text: ["School tree. I'm on the low branch because the evidence is better at the low branch."], when: { map: 'kettlewick', dayOfWeek: SCHOOL, time: [840, 960] } },
  { text: ["The archive smells of old paper and Master Dorian Ashgrove's tea. Both are good for moths. Not for books."], when: { map: 'int.archive' } },
  { text: ["Grandpa's reading the records. I'm reading beside him. My book is about beetles. His is about drains."], when: { map: 'int.elder_hall' } },
  { text: ["Owl tree. Whisper only. If the owlet looks at you, that's an honour. Don't blink first."], when: { map: 'cedarhush', time: [420, 600] } },
  { text: ["Mushroom logs are hotels for beetles. Lift the bark, look, put it back exactly. Exactly."], when: { map: 'cedarhush', time: [600, 1200] } },
  { text: ["Whisperstalk is very loud for a quiet place. Cicadas in summer. In mist there's a moth here that glows."], when: { map: 'whisperstalk' } },
  { text: ["The east bank is where the fireflies are thickest. I keep my own count. Mine is usually closer."], when: { map: 'kettlewick', time: [1170, 1260], season: 'summer' } },
  { text: ["This is my bug shelf. Left to right by size. Then by temper."], when: { map: 'int.thane_house' } },

  // ── Days ────────────────────────────────────────────────────────────────────
  { text: ["Thursday. Archive day. Master Dorian Ashgrove and I catalogue after school.", "He's afraid of beetles. He does it anyway."], when: { dayOfWeek: 3 } },
  { text: ["No school today. I'm going to the owl tree at eight. You can come if you can stand still for an hour."], when: { dayOfWeek: 5, time: [360, 480] } },
  { text: ["Sunday. Elder Hall with Grandpa, then noodles, then owls. It's a very good order."], when: { dayOfWeek: 6 } },
  { text: ["School in nine minutes. I have a beetle to return first. He's been very patient."], when: { dayOfWeek: SCHOOL, time: [480, 540] } },

  // ── Festivals ───────────────────────────────────────────────────────────────
  { text: ["First Flush is tomorrow. Tea bushes are crawling with jewel beetles. Pickers mustn't pick those."], when: D('spring', 12), priority: 5 },
  { text: ["Madam Ysolde Crane is judging. She sniffs the lid. I sniff bugs. It's the same skill, roughly."], when: D('spring', 13), priority: 5 },
  { text: ["Tomorrow's the Viewing. I'm bringing a petal press. Nine petals, one wish. My wish is classified."], when: D('spring', 25), priority: 5 },
  { text: ["Petals fall at about the speed of a slow moth. I've timed both. Today's a good day for timing."], when: D('spring', 26), priority: 5 },
  { text: ["Paddy Splash tomorrow. I'm on frog duty. Every frog caught gets released. I'm writing it in the rules."], when: D('summer', 10), priority: 5 },
  { text: ["Frog count: fourteen caught, fourteen released. One bit Pim Quince. It was justified."], when: D('summer', 11), priority: 5, emotion: 'happy' },
  { text: ["Firefly Vigil tomorrow. Teacher Linnet Farrow counts from the roof. I count from the bank. I'm closer. Always."], when: D('summer', 26), priority: 5 },
  { text: ["Walk soft. Count under your breath. If someone asks how many, you can say 'enough'. That's allowed."], when: D('summer', 27), priority: 5 },
  { text: ["Harvest Table tomorrow. I'm bringing honey on rice. Bees did most of it. I'm crediting them."], when: D('autumn', 13), priority: 5 },
  { text: ["Grandpa says every dish gets a comment, never a score. I've written down all the comments. For the record."], when: D('autumn', 14), priority: 5 },
  { text: ["Tomorrow is Lanternfall. You let something go on the river. I've been practising letting go. It's hard."], when: D('autumn', 27), priority: 5, emotion: 'sad' },
  { text: ["Carry it down. That's what you say. Carry it down. ...I'm saying it. I'm just saying it quietly."], when: D('autumn', 28), priority: 5 },
  { text: ["Steam and Snow tomorrow. Children versus everyone. I've drawn a map of the snow. Pim Quince has drawn a dog."], when: D('winter', 11), priority: 5 },
  { text: ["Snowball war: we won. My tactics, Pim Quince's arm. We're a very good weapon together."], when: D('winter', 12), priority: 5, emotion: 'happy' },
  { text: ["Long Night tomorrow. Grandpa says the names. He practises in the kitchen. I bring him tea."], when: D('winter', 27), priority: 5 },
  { text: ["Everyone carries a flame down the steps. I carry mine with two hands. Grandpa says that's correct."], when: D('winter', 28), priority: 5 },
  { text: ["It's my birthday. One more year of observations. I'll be logging all gifts by species.", "{e:happy}Grandpa made honey cakes. Shaped like beetles. Anatomically wrong. Perfect."], when: D('summer', 9), priority: 6 },

  // ── The lanterns ────────────────────────────────────────────────────────────
  { text: ["Worms surfaced on your farm in straight lines. Straight! That's not worm behaviour. That's instruction."], when: R('loam'), once: true, priority: 4, emotion: 'surprised' },
  { text: ["The tea bushes on the Switchback all turned their leaves over at once. I have a drawing. It's not good enough."], when: R('leaf'), once: true, priority: 4 },
  { text: ["Master Kesh Orlo says the tarn rang like a bell. Water doesn't ring. I'm reviewing water."], when: R('stream'), once: true, priority: 4 },
  { text: ["Ranger Hollis Marrow walked a fox path and came back with a moth I've never seen. She gave it to me.", "She said, 'Yours.' That's a lot of words for her."], when: R('grove'), once: true, priority: 4, emotion: 'happy' },
  { text: ["The bees came back to Steamrest. Bees! Mountain bees! Oben's bees, Grandpa says. I'm calling them that too."], when: R('hearth'), once: true, priority: 4 },
  { text: ["Silk moths on the High Pasture. I held one. It was like holding a cloud with feet."], when: R('herd'), once: true, priority: 4, emotion: 'happy' },
  { text: ["The moth lantern woke. A thousand small moths lit up in the bamboo. My jar glowed all night.", "{e:sad}...I think it was saying hello to someone. I don't say 'I think'. I said it."], when: R('craft'), once: true, priority: 4 },
  { text: ["Master Garrick Stonehand says the deep floors are open.", "He looked frightened and happy. Both. Like a new species."], when: R('stone'), once: true, priority: 4 },
  { text: ["Grandpa cried at the top of the Hundred Steps when the last light came on.", "He says it was wind. There was no wind."], when: R('moon'), once: true, priority: 4 },
  { text: ["The little lanterns round the crane are warmer than they should be.", "I measured with my hand. Science is sometimes hands."], when: { any: [R('loam'), R('leaf'), R('stream'), R('grove'), R('hearth')] } },

  // ── The village ─────────────────────────────────────────────────────────────
  { text: ["Pim Quince calls spiders beetles. I've corrected him in pencil, then ink. Next is a sign."] },
  { text: ["Master Hale Hask let me keep a woodlouse in his tool drawer. He calls it 'the lodger'. He feeds it."] },
  { text: ["Mistress Sorrel Vey knows every mushroom on the mountain.", "I'm going to know every beetle. Then we'll know everything."] },
  { text: ["Granny Posy Wick says bugs are the mountain's gardeners. She's the only adult who's never said 'ew'."] },
  { text: ["Courier Nessa Pike brings Mum's letters. She always knocks twice when it's from Mum. She doesn't know I know."] },
  { text: ["Master Bram Calloway let me count the moths round his porch lamp.", "Forty-one. He sang while I counted. Very helpful."] },
  { text: ["Sister Yew says never sweep the mist out of a house. I've never swept mist. I sweep beetles in. Different."] },
  { text: ["Merchant Fen Lorre sold Pim Quince a 'lowland beetle'. It's a mountain beetle with a lowland attitude."] },
  { text: ["Lamplighter Lune Tarrow lets moths sit on her pole while she lights. She says they're her apprentices."] },
  { text: ["Master Anselm Reed's ducks eat my specimens. We've talked about it. He says ducks don't take instruction."] },
  { text: ["Mistress Maribel Quince gives me the bun with the best pleats. Nine. She counts them for me."] },
  { text: ["Mistress Lark let me catch beetles in her lower field. She said leave the ninth row for the toad.", "I did. I always do."], when: H(1) },

  // ── Once: facts, confidences, choices ───────────────────────────────────────
  { text: ["Fact: a woodlouse is not an insect. It's a crustacean. It's a tiny crab who moved inland.", "Please tell people. Nobody believes me."], once: true, priority: 1 },
  { text: ["Fact: fireflies blink in patterns. It's a language. Mostly it says 'here I am'. That's most languages."], when: S('summer'), once: true, priority: 1 },
  { text: ["Fact: a dragonfly can't fold its wings. That's why it never stops.", "Some people are like that. Courier Nessa Pike."], once: true, priority: 1 },
  { text: ["Fact: ants can carry fifty times their own weight.", "Master Tobin Hask can carry about two. It's not a competition. Ants won."], once: true, priority: 1 },
  { text: ["I've named a beetle. Scuttlus gravis. 'The serious scuttler'. It looks like Grandpa reading a budget."], when: H(2), once: true, priority: 1, emotion: 'happy' },
  { text: ["Riddle: six legs, two eyes, no ears, and it can hear you coming. What is it?", "...A cricket. Its ears are on its knees. That's not a riddle. That's just true."], when: H(1), once: true, priority: 1 },
  { text: ["I caught the jewel beetle. The one with the violet flash. I've looked at it for an hour.", "Should I keep it?"], when: H(2), once: true, priority: 2, choices: [
    { text: "Let it go.", reply: ["{e:sad}...Yes. That's what the net's for. Asking, not keeping.", "{e:happy}There. It went straight up. Good flying."], friendship: 25 },
    { text: "Keep it. It's rare.", reply: ["Rare means there aren't many. So each one matters more out there.", "I'm letting it go. But thank you for being honest."], friendship: 0 },
  ] },
  { text: ["Pim Quince put six beetles in the teahouse sugar. Madam Ysolde Crane asked me who did it.", "I said I'd investigate. What do I do?"], when: H(2), once: true, priority: 2, choices: [
    { text: "Tell her it was Pim.", reply: ["Truth is truth. {e:sad}...He'll be cross. He'll be fair about it, later. He always is, later."], friendship: 5 },
    { text: "Make Pim tell her himself.", reply: ["{e:happy}That's better. That's what a friend's for. I'll stand next to him while he does it."], friendship: 20 },
    { text: "Say nothing.", reply: ["Silence isn't a lie. But it isn't evidence either. I'll think about it. Don't tell anyone I thought."], friendship: 5 },
  ] },
  { text: ["Do mothers always come back? Owls do. Ranger Hollis Marrow says they come back. I'm asking about people."], when: H(7), once: true, priority: 2, choices: [
    { text: "The ones who love you try.", reply: ["Try. {e:sad}Trying takes a long time sometimes.", "That's all right. I'm good at waiting. I wait for beetles all day."], friendship: 25 },
    { text: "Not always. But you'd still be loved.", reply: ["...That's a hard answer. Hard answers are usually the true ones.", "Thank you for not making it smaller."], friendship: 20 },
  ] },
  { text: ["I'm writing to Mum. Should I tell her about the jar? The glowing thing?"], when: H(6), once: true, priority: 2, choices: [
    { text: "Tell her everything.", reply: ["Everything. {e:happy}All right. Four pages. Five. Courier Nessa Pike will complain about the weight."], friendship: 15 },
    { text: "Keep one secret just for you.", reply: ["One secret. {e:blush}All right. I'll keep it for me. And you. That makes it a small club."], friendship: 15 },
  ] },
  { text: ["Do spiders count as insects, Farmer {player}? Pim Quince says yes. I need a witness."], when: H(1), once: true, priority: 2, choices: [
    { text: "Eight legs. Not an insect.", reply: ["{e:happy}Correct. You're my witness now. I'm putting your name on the sign."], friendship: 15 },
    { text: "They're all bugs to me.", reply: ["{e:sad}'Bugs.' ...I'll lend you a book. It has pictures. Start at the beginning."], friendship: -5 },
  ] },
  { text: ["Mistress Lark showed me a toad under her porch. She called it the landlord.", "She said it had paid its rent in slugs for thirty years. I checked. The evidence supported her."], when: H(4), once: true, priority: 1 },
];

export default {
  id: ID,
  intro: [
    "Good afternoon. Please don't move your right foot. There's a beetle under it. It's a good beetle.",
    "I'm Juniper Thane. Juno. I study insects. You're the new farmer, Farmer {player}. I've made a note.",
  ],
  lines,
  gift: {
    love: [
      "{e:surprised}A {item}. Alive. In excellent condition. You handled it correctly. I'm— thank you.",
      "{e:happy}This goes straight in the notebook. Donor: Farmer {player}. Condition: perfect. Feelings: many.",
      "A {item}! I've wanted one for my records for a year and four days.",
      "{e:happy}The evidence suggests you are the best gift-giver in the village. I'll publish.",
    ],
    like: [
      "A {item}. Useful for observation. Thank you, Farmer {player}.",
      "Thank you. I'll look at it closely and write down what it's like.",
      "A {item}. Grandpa will want to know where it came from. I'll say 'a colleague'.",
      "This is good. The {item} goes on the second shelf. The second shelf is very respectable.",
    ],
    neutral: [
      "A {item}. ...Does anything live on it? No? Still, thank you.",
      "Thank you. I'll find out what it's for. That's research.",
      "A {item}. Noted.",
      "Thank you. I'll put it with things I haven't classified yet. It's a big drawer.",
    ],
    dislike: [
      "A {item}. It doesn't DO anything. ...Thank you anyway.",
      "{e:sad}This isn't really my department, Farmer {player}.",
      "Hm. A {item}. Pim Quince might want it. He likes things that just sit there.",
      "I'll keep it for politeness. Politeness is a very small shelf.",
    ],
    hate: [
      "{e:angry}That's a graveyard, not a gift. Please take it away.",
      "{e:angry}A {item}? Insects would leave the whole valley if they smelled this.",
      "{e:sad}I'd rather not. I'd really rather not. No.",
      "{e:angry}Farmer {player}. We need to have a talk about respect for small lives.",
    ],
    birthday: [
      "{e:happy}A birthday gift! I'll write the date on the jar so it's correct forever.",
      "For my birthday. You remembered. The evidence suggests you are a very good friend.",
      "{e:happy}Grandpa said you might. Grandpa is often right. Today he's completely right.",
      "Thank you. I'm going to hold it for a minute before I do anything scientific to it.",
    ],
  },
} satisfies DialogueDef;
