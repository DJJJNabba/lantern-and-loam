/**
 * Anselm Reed — paddy farmer of Reed's Commons, the player's self-declared rival. Owner: dialogue-c.
 * Voice: competitive banter; narrates his own work like a race-caller ("And Reed takes the north paddy!"); rice puns;
 * "Ha! Beat you to it." Genuinely generous the moment you struggle. Eleven ducks, Captain first. A Reed cousin of
 * the Larks — technically family, which he finds outrageous. Married to Linnet. Paddy, duck and water hints.
 * Priorities: 0 everyday · 1 weather and one-time confidences · 2 one-time choices · 4 lantern news · 5 festival · 6 birthday.
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import type { Season, Weather } from '@/core/types';
import { beats } from './_beats';

const ID = 'anselm';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const S = (season: Season): Condition => ({ season });
const W = (...weather: Weather[]): Condition => ({ weather });
const D = (season: Season, day: number): Condition => ({ season, day });
const R = (rite: string): Condition => ({ flag: `rite.${rite}` });

const lines: DialogueLine[] = [
  ...beats('anselm'),
  // ── Bonds 0–2: the declaration of rivalry ───────────────────────────────────
  { text: ["Ha! The competition arrives! How's the Ninth Step? Wait. Let me guess. Worse than mine. Good."], when: T0, emotion: 'happy' },
  { text: ["Reed of the Commons. Rice, ducks, opinions. You're a Lark.", "Larks and Reeds have been rivals since the first furrow."], when: T0 },
  { text: ["Your grandfather was a Reed cousin. So we're family. Technically. I'm choosing to find that outrageous."], when: T0 },
  { text: ["How many crops in the ground? ...That many? Ha!", "I've got more. Probably. I haven't counted. I'm going to count."], when: T0 },
  { text: ["Captain, meet the rival. Rival, meet Captain. He's the captain of the ducks. He outranks you."], when: T0 },
  { text: ["Mud on your boots. Good. That's the uniform. Anybody with clean boots is a spectator."], when: T0 },
  { text: ["You've a good face for farming. Squinty. Weather-ready. Mine's better. But yours is good."], when: T0 },

  // ── Bonds 3–5 ───────────────────────────────────────────────────────────────
  { text: ["Before you came, the spring water ran colder every year.", "The top paddy shrank. I measured with my hand. Never told Linnet."], when: T1, emotion: 'sad' },
  { text: ["I've made a scoreboard. On the barn. Chalk. You're winning. Don't come and look. Fine, come and look."], when: T1 },
  { text: ["Talk to the rice. Honestly. It grows better with encouragement.", "Unlike some people I could name. Me. Encourage me."], when: T1 },
  { text: ["Linnet says I commentate my own life. I say somebody has to. And the crowd goes wild."], when: T1, emotion: 'happy' },
  { text: ["Rice puns are beneath me. ...I've got a grain of respect for you, though. Ha! Sorry. Not sorry."], when: T1 },
  { text: ["Need anything? Spade, seed, a hand on a wall? Ask. Rivals help. That's the rule. I just made it the rule."], when: T1 },

  // ── Bonds 6–8 ───────────────────────────────────────────────────────────────
  { text: ["Reeds have won every Paddy Splash since your gran stopped entering. Eight in a row. Against nobody trying.", "Felt like beating a chair."], when: T2, emotion: 'sad' },
  { text: ["Linnet and I hoped for a little one. Didn't come. We're...", "learning we're a family already. Two and eleven ducks."], when: T2, emotion: 'sad' },
  { text: ["Your flumes. The water's coming back down to the Commons.", "This isn't gratitude. This is an observation. A loud one. In my head."], when: T2 },
  { text: ["You know what? Before you came, I didn't have anyone to beat.", "I'd forgotten how good losing feels when it's close."], when: T2 },
  { text: ["Sometimes I worry I'm the village joke. The duck man.", "The loud one. ...Then Captain bites someone for me. Helps."], when: T2 },

  // ── Bonds 9–10 ──────────────────────────────────────────────────────────────
  { text: ["Thanks, rival. For everything. I'll never say it again. I've said it. Done. Look at the ducks."], when: T3, emotion: 'blush' },
  { text: ["When I beat you at the Splash — when — I'm building a bridge over the channel.", "Naming it after you. You can't stop me."], when: T3, emotion: 'happy' },
  { text: ["Best thing to happen on the Commons in years, you, losing to me. Or winning. Either.", "It's gone to my head. Somebody's head had to have it."], when: T3 },
  { text: ["Family. Technically. ...I'm choosing to find it brilliant now.", "Took me a year. Reeds are slow. Rice is slow. Worth it."], when: T3, emotion: 'blush' },

  // ── Paddies, ducks and water (hints) ────────────────────────────────────────
  { text: ["Rice wants its feet wet. Keep the water in the paddy. A dry paddy's just a sad field."], when: H(0) },
  { text: ["Every field drinks from the one above and waters the one below.", "Fix your top flumes first. Water does the rest."], when: H(1) },
  { text: ["Ducks in the paddy eat the slugs and the bugs. They also eat my lunch. Nothing's perfect."], when: H(0) },
  { text: ["A flume with one crack is a dry field. Check them after storms. I check mine twice. Then once more, for luck."], when: H(1) },
  { text: ["Ducks need water and a house. Let them out on fine days. They'll pay you back in eggs and attitude."], when: H(2) },
  { text: ["Rain waters everything for free. On a rain day you can lie in. I never do. I go out and enjoy being right."], when: H(0) },
  { text: ["Little newts come up in the paddies on mist days. Mossy backs.", "Spring and autumn. Thessaly pays well. Don't tell her I said."], when: H(2) },

  // ── Seasons ─────────────────────────────────────────────────────────────────
  { text: ["Spring! Flood the paddies, puddle the clay, wait for the frogs. Frogs mean go. Pim means trouble."], when: S('spring') },
  { text: ["Bank parsley's up along the dyke, spring and summer. Pick it. Eat it with eggs. You're welcome."], when: S('spring') },
  { text: ["Seed-soak week. Everything in buckets.", "Linnet's had to step over forty buckets to get to the door. She's a marvel."], when: S('spring') },
  { text: ["Late frost's the enemy. Cover the seedlings.", "I sleep in the barn some nights to listen for it. Don't tell anyone."], when: S('spring') },
  { text: ["Highsun! Planting dawn to dusk. And Reed comes round the south paddy with a clear lead!"], when: S('summer'), emotion: 'happy' },
  { text: ["Summer storms at three. Ducks love them. I love them. The paddies brim. Advantage: Reed."], when: S('summer') },
  { text: ["Fireflies over the Commons on summer nights. Linnet counts. I count ducks. One of us gets a number."], when: S('summer') },
  { text: ["Dragonflies over the water. Great green ones. They eat the midges. Best farmhands I've got. Don't pay them."], when: S('summer') },
  { text: ["Lanternfall! Rice goes gold. Cut it, stook it, dry it. Then I'm unbearable till winter. Linnet confirms."], when: S('autumn'), emotion: 'happy' },
  { text: ["Ditch caltrops in the paddy channels, autumn only. Spiky. Boil them. Taste like chestnut and spite."], when: S('autumn') },
  { text: ["Harvest season. I'm carting rice to Odessa twice a week.", "She weighs it twice. I weigh it three times. We agree."], when: S('autumn') },
  { text: ["Persimmons on the tree by the farmstead. I leave the top three for the birds. Old Reed habit. Birds remember."], when: S('autumn') },
  { text: ["Winter. Paddies fallow. Nothing to race. I've taken up bragging in the square full time."], when: S('winter') },
  { text: ["Snowroot in the frozen paddies. Dig where the snow sags.", "Reeds have eaten snowroot soup every winter for a hundred years."], when: S('winter') },
  { text: ["Mending the dyke. Ilka says I'm doing it wrong. She says it nicely. Then she redoes it. I owe her a bridge."], when: S('winter') },
  { text: ["Ducks in winter stand on one leg on the ice and complain.", "I bring them warm mash. They complain about the mash."], when: S('winter') },

  { text: ["Duck eggs every spring morning. Eleven ducks, nine eggs. Two are lazy. I know which. They know I know."], when: S('spring') },
  { text: ["Midsummer, the rice is to my knee. I stand in it like a heron.", "The crowd is the frogs. They're very supportive."], when: S('summer') },
  { text: ["Rice straw drying on the racks. Bram's goats help themselves. I let them. Neighbours. Also I can't stop them."], when: S('autumn') },
  { text: ["Winter's for planning. I've drawn next year's paddy on the barn wall.", "It's bigger than yours. It's on a wall. Counts."], when: S('winter') },
  // ── Weather ─────────────────────────────────────────────────────────────────
  { text: ["Rain! Ducks out, paddies full, sky doing my work for me! And the point goes to Reed!"], when: W('rain'), priority: 1, emotion: 'happy' },
  { text: ["Rain on the Commons. Every paddy's a mirror.", "Even the sky looks wet. Lovely day for it. Lovely day for anything."], when: W('rain'), priority: 1 },
  { text: ["Storm. Check your flumes after.", "If anything's down on the Ninth Step, I'll be at your gate with a spade. Don't argue."], when: W('storm'), priority: 1 },
  { text: ["Mist on the Commons. Steams like soup. Smells like soup. Isn't soup. I checked with a spoon."], when: W('mist'), priority: 1 },
  { text: ["Snow! Ducks are furious. I've told them it's temporary. They've filed a complaint."], when: W('snow'), priority: 1 },
  { text: ["Wind. My hat's gone to Bram's again. The General will have it by noon. I've lost eleven hats to that goat."], when: W('wind'), priority: 1 },

  // ── Places ──────────────────────────────────────────────────────────────────
  { text: ["Feeding time! Captain first. Always Captain first. The others know the order. It's a hierarchy."], when: { map: 'paddies', time: [360, 480] } },
  { text: ["And Reed takes the north paddy! The crowd— well, the ducks— go wild!"], when: { map: 'paddies', time: [480, 600] }, emotion: 'happy' },
  { text: ["Dyke inspection. Every stone. Stellan says my footings are bad.", "Stellan says everyone's footings are bad. He's usually right."], when: { map: 'paddies', time: [600, 720] } },
  { text: ["Herding them home. Watch this. Pole low, step left— and they're in! Ha! Eleven for eleven!"], when: { map: 'paddies', time: [1020, 1110] } },
  { text: ["Roof. Linnet's got the spyglass. I've got the tea.", "She names stars. I name them after ducks. She lets me. Sometimes."], when: { map: 'paddies', time: [1260, 1440] } },
  { text: ["Rice delivery! Odessa, weigh it. Weigh it again. See? Best on the mountain. Don't write that. Write it."], when: { map: 'int.pantry' } },
  { text: ["Noon in the square. Bragging hour. Today's topic: my rice. Tomorrow's topic: also my rice."], when: { map: 'kettlewick', dayOfWeek: [0, 3], time: [690, 810] } },
  { text: ["Teahouse. Cheapest pot. Wren says I brew 'like a duck would'. Ducks are geniuses. I took it as praise."], when: { map: 'int.teahouse' } },
  { text: ["Thursday. Linnet's book club. I escape to Bram's porch. He doesn't talk. I talk. We're a perfect conversation."], when: { map: 'high_pasture' } },
  { text: ["Sunday. Reeds at the tarn. I fish. The fish win. Don't tell anyone the fish win."], when: { map: 'mirror_tarn' } },
  { text: ["Carpenter's yard. Ilka lets me help in winter. I hold things. Loudly."], when: { map: 'kettlewick', season: 'winter', time: [540, 840] } },

  // ── Festivals ───────────────────────────────────────────────────────────────
  { text: ["First Flush tomorrow. I'm not entering. Tea's not my race. But I'll be cheering. For me, mostly."], when: D('spring', 12), priority: 5 },
  { text: ["First Flush! A flag on every stem! That's a tea thing. I learned it this morning. Ha!"], when: D('spring', 13), priority: 5 },
  { text: ["Viewing tomorrow. I drew your name once in the gift bowl.", "Gave you nothing. Joke. It was a duck egg. It hatched."], when: D('spring', 25), priority: 5 },
  { text: ["Viewing. Linnet's teaching petal-counting. I'm catching petals. Nine petals, one wish. My wish is to beat you."], when: D('spring', 26), priority: 5 },
  { text: ["Paddy Splash TOMORROW. I've practised. I've stretched.", "I've told the ducks. They're ready. Are you? You're not."], when: D('summer', 10), priority: 5, emotion: 'happy' },
  { text: ["Feet in, back bent, rows straight! The ducks decide!", "May the best Reed win! Ha! You're not a Reed. Technically."], when: D('summer', 11), priority: 6, emotion: 'happy' },
  { text: ["Vigil tomorrow. I'm not allowed to commentate. Linnet's orders. It's going to be very hard."], when: D('summer', 26), priority: 5 },
  { text: ["...And Reed counts his ninety-first firefly in total silence. The crowd says nothing. As requested."], when: D('summer', 27), priority: 5 },
  { text: ["Harvest Table tomorrow. Rice in nine forms. Nine!", "Last year eight. The year before, seven. You see where this goes."], when: D('autumn', 13), priority: 5 },
  { text: ["For Oben, first! Then for Reed's rice cake, second. Try it. Try them all. There are nine."], when: D('autumn', 14), priority: 5 },
  { text: ["Lanternfall. Linnet's nervous. Big night for the school. I'm being supportive. Quietly. Very quietly. Watch."], when: D('autumn', 28), priority: 5 },
  { text: ["Steam and Snow! Snow sculpture this year: a duck. Thirteen feet. Tobin's helping. It's going to be a disaster."], when: D('winter', 12), priority: 5 },
  { text: ["Long Night. Every lantern in the village. Linnet names a star.", "I hold the tea. That's my role. I'm brilliant at it."], when: D('winter', 28), priority: 5 },
  { text: ["Birthday! My birthday! Linnet's made a cake shaped like Captain. Captain's furious. Best birthday so far."], when: D('autumn', 3), priority: 6, emotion: 'happy' },

  // ── The lanterns ────────────────────────────────────────────────────────────
  { text: ["Your soil woke and I felt it here. The paddy mud's warmer. Warmer! In the Commons! Advantage: you. For now."], when: R('loam'), once: true, priority: 4, emotion: 'surprised' },
  { text: ["Herons back on the Flats! Nine of them!", "Standing in my paddies like they own them! They do, sort of. Welcome back!"], when: R('stream'), once: true, priority: 4, emotion: 'happy' },
  { text: ["Fish in the channels again. Little silver loaches at dusk. Captain's beside himself. So am I."], when: R('stream'), once: true, priority: 3 },
  { text: ["The springs run warm. The water in the top paddy's rising.", "A hand's width back. A whole hand. ...I'm fine. It's rain."], when: R('hearth'), once: true, priority: 4, emotion: 'sad' },
  { text: ["The tea monkey took my hat off the dyke. Brought it back with a tea flower in the band. Better hat. Fine."], when: R('leaf'), once: true, priority: 4 },
  { text: ["Lower Stair's open. Delvers buying rice by the sack.", "Odessa's sold out. Reed rice in the depths of the mountain!"], when: R('stone'), once: true, priority: 4 },
  { text: ["Bram's upper meadow is open. He came down and told me himself.", "Talked for five minutes. Five! I nearly fainted."], when: R('herd'), once: true, priority: 4, emotion: 'surprised' },
  { text: ["Night Market! I've got a stall. Rice cakes. Eleven kinds. One per duck."], when: R('craft'), once: true, priority: 4 },
  { text: ["The fox lantern woke and Captain chased a light into the reeds for an hour. Came back proud. Never caught it."], when: R('grove'), once: true, priority: 4 },
  { text: ["You lit the top one. The whole mountain. All nine. ...I'm calling it a draw. For this year. Just this year."], when: R('moon'), once: true, priority: 4 },
  { text: ["Water's running sweeter since the lanterns. Rice is standing taller.", "You're making me look good. Keep it up. Don't."], when: { any: [R('loam'), R('stream'), R('hearth')] } },

  // ── The village ─────────────────────────────────────────────────────────────
  { text: ["Linnet could've married anybody with a brain. Picked the one with ducks. Undisputed best result of my life."] },
  { text: ["Bram listens like a hillside. I talk like weather.", "He's never once told me to stop. Best neighbour in the valley."] },
  { text: ["Ilka patched my dyke for the fourth time this year. Reed debt to Brandt: four favours and a duck egg a week."] },
  { text: ["Pim's on my duck pond again. I've chased him with my hat. He's faster than my hat. He's faster than me."] },
  { text: ["Thessaly buys my paddy crabs. Tells me they're small. Then sells them as 'large'. I admire it."] },
  { text: ["Odessa's the only person on the mountain who can out-talk me.", "I've stopped trying. I've started listening. It's terrible."] },
  { text: ["Juno counted my ducks once and found twelve. Twelve!", "One was a heron. Standing very still. Nobody noticed for a week."] },
  { text: ["Oriel judges the Paddy Splash. Gets splashed every year.", "Pretends to mind. Brings a spare shirt. He's a good sport."] },

  // ── Once ────────────────────────────────────────────────────────────────────
  { text: ["Be honest. Whose rice will be taller by midsummer?"], when: H(1), once: true, priority: 2, choices: [
    { text: "Mine. Obviously.", reply: ["{e:happy}HA! Finally! An opponent! I'm writing that on the scoreboard. In big chalk."], friendship: 20 },
    { text: "Yours, probably.", reply: ["{e:sad}Don't be nice to me. I can't fight nice. Say mine again. ...No, say yours. Properly."], friendship: 5 },
  ] },
  { text: ["Here. Shake on it. A formal rivalry. Lark and Reed. Mud's part of the handshake. Don't wipe it off."], when: H(2), once: true, priority: 2, choices: [
    { text: "Shake his muddy hand.", reply: ["{e:happy}DONE! It's official! I'll tell the ducks. And Linnet. And the square. In that order."], friendship: 25 },
    { text: "I'd rather be friends.", reply: ["Friends! Rivals ARE friends. Just louder. Shake anyway. ...There. Both."], friendship: 15 },
  ] },
  { text: ["Every duck's named for a great captain. Captain, Tarrant, Bellow, Halloran, Little Halloran, Admiral Fuss...", "...Pebble, Saltcake, Gannet, Wick and Dorothea. Dorothea's a famous captain. Somewhere."], when: H(1), once: true, priority: 1, emotion: 'happy' },
  { text: ["Riddle! What's got a hundred ears and can't hear a thing?", "...A rice field! Ha! Linnet groaned for a full minute."], when: H(2), once: true, priority: 1, emotion: 'happy' },
  { text: ["Captain's gone! Storm last night. He's never gone. He's always at my heel. Have you seen him? Have you?"], when: { ...H(5), weather: ['storm', 'rain'] }, once: true, priority: 2, choices: [
    { text: "I'll check my paddies.", reply: ["{e:sad}Would you? He likes your water. Says it tastes of— he doesn't say. Ducks don't say. Please."], friendship: 20 },
    { text: "Ducks come home. He will.", reply: ["{e:sad}...Yes. He will. He always does. I'm fine. It's rain on my face. It's rain."], friendship: 15 },
  ] },
  { text: ["Linnet's school. If it closes, she'll smile and say it's fine and it won't be. Can you— help? Somehow?"], when: H(4), once: true, priority: 2, choices: [
    { text: "I'll find her pupils.", reply: ["{e:surprised}Pupils. Grown ones? ...Bram would. If you asked. You ask. I'll make the tea."], friendship: 25 },
    { text: "I'll do what I can.", reply: ["That's all I'm asking. And a bit more. Thanks, rival."], friendship: 15 },
  ] },
  { text: ["Your gran beat my dad at the Splash eleven years running.", "Then she stopped entering. I always thought I'd beat her one day.", "Never got the chance. You'll do. You're her height, near enough."], when: H(3), once: true, priority: 1 },
  { text: ["I was going to let you win something this week. Then I didn't.", "Rivalry's rivalry. Here's a duck egg instead. Not a prize. An egg."], when: H(6), once: true, priority: 1, emotion: 'blush' },
  { text: ["Pim's on the duck pond again. Chasing Captain. Do I tell Odessa?"], when: H(3), once: true, priority: 2, choices: [
    { text: "Teach him to herd instead.", reply: ["{e:surprised}...Give him a pole. Make him useful. Ha! Pim, Reed's apprentice. The Commons will never recover."], friendship: 20 },
    { text: "Tell Odessa.", reply: ["Right. Yes. ...He'll be back tomorrow. They always come back. Like ducks."], friendship: 5 },
  ] },
];

export default {
  id: ID,
  intro: [
    "HA! You're the new Lark! Anselm Reed, of Reed's Commons. Rice, ducks, and as of this moment, your rival.",
    "That's Captain. He's the duck in charge. Look him in the eye. ...Good. You'll do. You'll lose, but you'll do.",
  ],
  lines,
  gift: {
    love: [
      "{e:surprised}A {item}? For ME? You're supposed to be my rival! ...I'm keeping it. Rivals can keep things.",
      "{e:happy}And Reed receives the {item}! The crowd goes WILD! The crowd is me! Thank you!",
      "{e:happy}This is— hang on. Captain, look. Look what the rival brought. Don't eat it.",
      "{e:sad}...You've beaten me at gifts. I concede the round. Thank you. Properly.",
    ],
    like: [
      "A {item}! Good one. Point to you. Small point.",
      "Ha! Thanks! I'll put it on the scoreboard. Under 'gifts, rival, decent'.",
      "Oh, that's handy. Thanks! Linnet'll be pleased. I'll say I bought it.",
      "A {item}. Nice. I'll use it before you can ask for it back.",
    ],
    neutral: [
      "A {item}. Huh. Thanks! I'll find something to do with it. Possibly throw it at a heron.",
      "Thanks! The ducks will want to inspect it.",
      "Kind of you, rival. Suspicious, but kind.",
      "A {item}. Right. Good. ...What is it for?",
    ],
    dislike: [
      "A fancy-shop {item}? Like Wren's tea? I'm a paddy man. I'll... display it.",
      "Gems. On a rice farmer. Where would I put it? In the mud? I'd lose it in the mud.",
      "Bit small, that. Bit fiddly. Thanks though.",
      "Hm. Thanks. It's going on the shelf of things Linnet says are nice.",
    ],
    hate: [
      "{e:angry}Is this DUCK? Do NOT let Captain see. Take it away. Take it far away.",
      "{e:angry}A slug! In my hand! I've spent my LIFE keeping these off the rice!",
      "{e:angry}Dried-out seed. Dead seed. That's not a gift, that's a funeral.",
      "{e:angry}That's a foul, rival. A proper foul. Off the field.",
    ],
    birthday: [
      "{e:happy}You remembered! Ha! That's a point to you. A big one. I'll allow it. Today only.",
      "{e:surprised}A birthday present from my rival! I'm going to tell everyone. I'm going to tell the ducks first.",
      "{e:happy}Thirty-four and still undefeated at birthdays! Thanks, rival. Means a lot. Don't tell anyone it means a lot.",
      "{e:blush}For me? Today? ...I've got something in my eye. It's a duck feather. Thank you.",
    ],
  },
} satisfies DialogueDef;
