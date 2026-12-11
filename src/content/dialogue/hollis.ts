/**
 * Ranger Hollis Marrow — warden of Cedarhush. Owner: dialogue-c.
 * Voice: terse. Nature facts as complete sentences. "Good." is a full reply. At 0–2 bonds she answers in words; by
 * 9–10 she gives you whole sentences, which for her is a speech. Forage hints follow src/content/forage/wild.ts.
 * Married to Maren (two houses, Sunday dinner). Carried Ottilie down from Cloudgate in 1199. Has seen Russet's prints
 * for years; leaves bread for Sable at the spirit path.
 * Priorities: 0 everyday · 1 weather and one-time confidences · 2 one-time choices · 4 lantern news · 5 festival · 6 birthday.
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import type { Season, Weather } from '@/core/types';
import { beats } from './_beats';

const ID = 'hollis';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const S = (season: Season): Condition => ({ season });
const W = (...weather: Weather[]): Condition => ({ weather });
const D = (season: Season, day: number): Condition => ({ season, day });
const R = (rite: string): Condition => ({ flag: `rite.${rite}` });

const lines: DialogueLine[] = [
  ...beats('hollis'),
  // ── Bonds 0–2: a word or two ────────────────────────────────────────────────
  { text: ["Mm. Morning."], when: T0 },
  { text: ["Mind the roots."], when: T0 },
  { text: ["Farmer."], when: T0 },
  { text: ["...Hm."], when: T0 },
  { text: ["Path's that way."], when: T0 },
  { text: ["Quiet. Owl's listening."], when: T0 },
  { text: ["Stick to the path. Forest's bigger than it looks."], when: T0 },

  // ── Bonds 3–5: whole sentences ──────────────────────────────────────────────
  { text: ["Five owlets in the box this spring. Three flew. Two still thinking about it."], when: T1 },
  { text: ["You walk slower in the trees now. Good. Forest notices."], when: T1 },
  { text: ["Maren's tired. Long walk, two houses. Won't say so. Nor will I."], when: T1, emotion: 'sad' },
  { text: ["Cut deadfall first. Standing wood's still working."], when: T1 },
  { text: ["Your grandmother never asked for help on the path. Fell twice. Didn't ask then either."], when: T1 },
  { text: ["Juno sat an hour at the owl tree. Didn't move. Most grown men can't."], when: T1 },

  // ── Bonds 6–8: she starts to explain ────────────────────────────────────────
  { text: ["Come at dawn, if you like. Owl tree. Bring nothing. Don't talk.", "That's the whole invitation. It's a good one."], when: T2 },
  { text: ["Fire's what I'm afraid of. Not bears. Not the dark. One dry summer and a careless lamp."], when: T2, emotion: 'sad' },
  { text: ["Maren and I have two houses. People think it's strange. It's just how we fit.", "She needs the village. I need the trees. We both need Sundays."], when: T2 },
  { text: ["I carried your grandmother down from the last switchback under Cloudgate. Winter. She was light as kindling.", "She kept saying sorry. I told her to save her breath. Should've let her say it."], when: T2, once: true, priority: 1, emotion: 'sad' },
  { text: ["I got lost in here once. Whole night. Forest I've walked thirty years.", "Paths moved. That was the year they closed."], when: T2 },

  // ── Bonds 9–10: her longest speeches ────────────────────────────────────────
  { text: ["I don't say much. You've noticed. It's not that I've nothing to say.", "It's that out here, most things are better heard than told. You've learned to hear. That's rare."], when: T3 },
  { text: ["If I took one day a week off, would you keep an eye on the trees? Not work. Just walk through.", "Forest likes to be visited. Like Maren. Like anyone."], when: T3, emotion: 'blush' },
  { text: ["Maren laughed at supper last Sunday. Properly. Head back. I've been thinking about it all week."], when: T3, emotion: 'happy' },
  { text: ["I used to think the forest would outlast everyone who loved it. Now I think it'll have company. Good."], when: T3 },

  // ── Forest hints by season ──────────────────────────────────────────────────
  { text: ["Fiddleheads by the stream and the tarn. Spring only. Pick the tight ones."], when: S('spring') },
  { text: ["Hollow leeks in the clearings. Spring. Leave the roots. They come back."], when: S('spring') },
  { text: ["Owlet season. Don't climb the owl tree. That's my job. I'm bad at it. Still mine."], when: S('spring') },
  { text: ["Wardwort under the old walls, spring to autumn. Sorrel wants it. Ask her what for. She'll tell you. At length."], when: S('spring') },
  { text: ["Snowmelt in the stream. Loud. Fish are hungry. So are herons."], when: S('spring') },
  { text: ["Brookmint by the water. Summer. Smells like a cold drink."], when: S('summer') },
  { text: ["Glimmerfern glows at night in summer. Forest floor, bamboo. Bring a lantern. Then put it out and look."], when: S('summer') },
  { text: ["Apricot caps come up after rain. Summer into autumn. Smell like fruit. They aren't. Still good."], when: S('summer') },
  { text: ["Dry spell. No fires in the woods. Not one. Not even small."], when: S('summer'), emotion: 'angry' },
  { text: ["Bell cicadas. Loud. They stop when you're close. Juno knows the trick. Be a tree."], when: S('summer') },
  { text: ["Chestnuts down. Russet boletes on the floor, more after rain. Take one of three."], when: S('autumn') },
  { text: ["Pine nuts up on the high ground. Autumn. Squirrels got there first. Leave them some."], when: S('autumn') },
  { text: ["Climbing grape on the forest edge. Sour. Better after a frost."], when: S('autumn') },
  { text: ["Maples gone red on the Green Step. Two weeks, then bare. Look now."], when: S('autumn') },
  { text: ["Rimecap on the north side of the logs. Winter. Frost holds them up."], when: S('winter') },
  { text: ["Hushberry on the high paths. Winter. Birds want them more than you do."], when: S('winter') },
  { text: ["Snowroot under the snow. Dig where the snow's thin. Ground's warmer there."], when: S('winter') },
  { text: ["Feeding the birds. Seed on the porch rail. Jays steal it. Jays steal everything."], when: S('winter') },

  { text: ["Chestnuts drop by the path. Stand on the husk. Roll it. Out it comes. No gloves needed."], when: S('autumn') },
  { text: ["Ice on the stream bend. Looks thick. Isn't. Don't cross."], when: S('winter') },
  // ── Weather ─────────────────────────────────────────────────────────────────
  { text: ["Rain. Stream's up. Stay off the low path."], when: W('rain'), priority: 1 },
  { text: ["Mushrooms tomorrow. Rain tonight. Good trade."], when: W('rain'), priority: 1 },
  { text: ["Storm tonight. The big cedar at the stream bend sheds limbs in wind. Go round."], when: W('storm'), priority: 1 },
  { text: ["Storm. If you find an owlet down, don't touch it. Find me."], when: W('storm'), priority: 1 },
  { text: ["Mist. Dewcap's out. Little clear caps, bead of water. Eat it with salt. Don't tell Sorrel I said eat it."], when: W('mist'), priority: 1 },
  { text: ["Lichen on the old walls glows in mist. Mistmote lichen. Scrape gently. Leave half."], when: W('mist'), priority: 1 },
  { text: ["Prints at the mouth of the spirit path. Fox-shaped. Too big. Too light.", "Don't follow. ...Not yet."], when: { ...W('mist'), ...H(4) }, priority: 1 },
  { text: ["Mist. Never follow a voice. Follow a light."], when: W('mist'), priority: 1 },
  { text: ["Snow. Forest's quiet. You can hear an owl turn its head."], when: W('snow'), priority: 1 },
  { text: ["Wind in the tops. Hear that creak? That's a cedar thinking about falling. Walk round."], when: W('wind'), priority: 1 },

  // ── Places ──────────────────────────────────────────────────────────────────
  { text: ["Owl tree. Whisper."], when: { map: 'cedarhush', time: [360, 540] } },
  { text: ["Woodlot. Deadfall's yours if you want it. Big stumps want a better axe. Hale's work."], when: { map: 'cedarhush', time: [540, 780] } },
  { text: ["Stream bend. Fish under the cut bank. Stand still. Like Sill."], when: { map: 'cedarhush', time: [780, 1020] } },
  { text: ["Carving. Owl. Third one this month. Maren says the cabin's watching her."], when: { map: 'cedarhush', time: [1020, 1260] } },
  { text: ["Tea's on. Sit. Don't touch the owl box."], when: { map: 'int.ranger_cabin' } },
  { text: ["Saturday. Supplies. Then the bench with Maren. Best hour of the week. Don't tell her. She knows."], when: { map: 'kettlewick', dayOfWeek: 5 } },
  { text: ["Village is loud. I come for the bench. And the bread."], when: { map: ['kettlewick', 'int.pantry'] } },
  { text: ["Fen keeps a whetstone back for me. Doesn't say so. Puts it on the left."], when: { map: 'terrace_road' } },
  { text: ["Axe head. Hale knows the weight I like. Doesn't ask."], when: { map: 'int.smithy' } },
  { text: ["Old Listening Cedar. The lantern's in its roots. I clean the fox's eyes on the carving. Someone should."], when: { map: 'cedarhush', ...H(3) } },
  { text: ["Sunday. Maren's coming. I'm cooking. Don't laugh."], when: { dayOfWeek: 6, time: [900, 1200] } },

  // ── Festivals ───────────────────────────────────────────────────────────────
  { text: ["First Flush. Tea. Crowds. ...I'll be at the back."], when: D('spring', 13), priority: 5 },
  { text: ["Viewing. Petals. Sitting. ...It's fine."], when: D('spring', 26), priority: 5 },
  { text: ["Viewing. Maren made me come. The blossom's good. Don't tell her I said."], when: { ...D('spring', 26), ...H(5) }, priority: 6 },
  { text: ["Paddy Splash. Mud. Ducks. Anselm. I'll watch from the dyke."], when: D('summer', 11), priority: 5 },
  { text: ["Vigil tomorrow. I lead the walk at the forest edge. Slow. Quiet. Nobody falls in the stream this year."], when: D('summer', 26), priority: 5 },
  { text: ["Walk soft. Keep the hood on your lantern. Follow my coat."], when: D('summer', 27), priority: 5 },
  { text: ["Harvest Table. I brought smoked fish. Every year. Somebody eats it. Usually me."], when: D('autumn', 14), priority: 5 },
  { text: ["Lanternfall. I float one. Never say what's on it. Maren guesses. She's always right."], when: D('autumn', 28), priority: 5 },
  { text: ["Steam and Snow. I don't sculpt. I hold Maren's scarf. Important job."], when: D('winter', 12), priority: 5 },
  { text: ["Long Night. Names. I'll say one. Your grandmother's. I carried her. I'll carry the name."], when: D('winter', 28), priority: 5, emotion: 'sad' },
  { text: ["Birthday. Maren knows. That's enough people knowing."], when: D('autumn', 17), priority: 6 },
  { text: ["Birthday. ...You knew. Good."], when: { ...D('autumn', 17), ...H(6) }, priority: 7, emotion: 'happy' },

  // ── The lanterns ────────────────────────────────────────────────────────────
  { text: ["Worms came up all over the forest floor. Straight lines. Never seen that. Good soil now."], when: R('loam'), once: true, priority: 4 },
  { text: ["Herons back on the stream bend. Three. Haven't seen three since I was young."], when: R('stream'), once: true, priority: 4 },
  { text: ["Russet.", "Saw him. Plain as you. Sat on the lantern, laughed, ran. Paths lit up behind him.", "Thirty years I've cleaned that carving's eyes. ...Good. Good."], when: R('grove'), once: true, priority: 4, emotion: 'happy' },
  { text: ["Spirit paths are open in mist now. Rules: stones only. Carry a light. Don't run. Don't look back.", "If something calls your name, answer with something you love. Not your name."], when: R('grove'), once: true, priority: 3 },
  { text: ["Bees in the cedars again. Oben's lantern. Honey by autumn. Good."], when: R('hearth'), once: true, priority: 4 },
  { text: ["Wind's honest again on the ridge. Tuft's awake. Trees stopped arguing with it."], when: R('herd'), once: true, priority: 4 },
  { text: ["Moths all over the porch lamp last night. Hundreds. Carved one. Wouldn't stay still. Good."], when: R('craft'), once: true, priority: 4 },
  { text: ["Rockfalls on the high path stopped. Dolm, they say. I say good walls. Same thing."], when: R('stone'), once: true, priority: 4 },
  { text: ["Light on Cloudgate. Saw it from the owl tree.", "Last time I was up there I carried someone down. This time somebody went up. Good trade."], when: R('moon'), once: true, priority: 4 },
  { text: ["Forest's different since the fox woke. Paths don't move on me. Owls nest higher. I sleep better."], when: { ...R('grove'), ...H(3) } },

  // ── The village ─────────────────────────────────────────────────────────────
  { text: ["Maren walks up Sundays with a basket and a list of who's ill.", "I cook. She tells me who to worry about. I don't."] },
  { text: ["Sorrel picks like she's apologising to the log. Good habit. Never asks for help. Neither do I."] },
  { text: ["Dorian came in with a map. Map of the archive. Found him by the umbrella. Leave a lantern out for him now."] },
  { text: ["Sat on Kesh's dock an hour once. Neither of us said a word. Best visit I've had in years."] },
  { text: ["Garrick's bear gets bigger every year. It was a badger. I was there. Small badger."] },
  { text: ["Juno. Sits still. Asks good questions. Writes down the answers. Owl apprentice."] },
  { text: ["Pim threw a stick at an owl once. Once. I showed him how she flies. He cried. Hasn't thrown since."] },
  { text: ["Yew says I'm the quietest person she knows. She's never sat with the mist-reader."] },
  { text: ["Bram's goats got into the woodlot. The General ate my hat. I've a new hat. He's eyeing it."] },

  // ── Once ────────────────────────────────────────────────────────────────────
  { text: ["Owlet on the ground under the owl tree. You find it. Then what?"], when: H(1), once: true, priority: 2, choices: [
    { text: "Leave it. Fetch you.", reply: ["Good."], friendship: 20 },
    { text: "Put it back in the nest.", reply: ["Kind. Wrong. Mother's watching. You'd scare her off. Fetch me."], friendship: 5 },
    { text: "Take it home.", reply: ["{e:angry}No."], friendship: -15 },
  ] },
  { text: ["Want to see something? Stand there. Don't move.", "...There. Top branch. Tawny. Watching you. Good."], when: H(2), once: true, priority: 1 },
  { text: ["Joke. What's the forest's favourite word? ...Hush. ...Maren laughed. You don't have to."], when: H(4), once: true, priority: 1, emotion: 'happy' },
  { text: ["Bread at the spirit path. For the mist-reader. Very dry bread. I know. Don't tell her I know."], when: H(5), once: true, priority: 1 },
  { text: ["I found a sapling dug up by the path. Someone wanted it for a garden. What would you do?"], when: H(3), once: true, priority: 2, choices: [
    { text: "Replant it where it was.", reply: ["Good. Water it. Tell nobody. Trees don't need thanking."], friendship: 20 },
    { text: "Find who took it.", reply: ["Thought of that. Takes longer than replanting. Tree first. Then the person."], friendship: 10 },
  ] },
  { text: ["Maren wants me to move to the village. I want her to move here. Neither of us will. Should one of us?"], when: H(7), once: true, priority: 2, choices: [
    { text: "Build her a room here.", reply: ["{e:surprised}...A room. With a chair. For reading. Near the window.", "Huh. Hadn't thought. Good. Don't tell her."], friendship: 25, flag: 'hollis.room_idea' },
    { text: "Keep the two houses.", reply: ["Maybe. It's worked nineteen years. Maybe that's the answer. Maybe that's me being stubborn."], friendship: 10 },
  ] },
  { text: ["The fox prints end in mid-air. I've only told Maren.", "Now you. Somebody should know who's walking here. Since you're the one getting them up."], when: { ...H(8), weather: 'mist' }, once: true, priority: 1 },
  { text: ["Smoke on the far ridge. Small. Wind's toward us. Who runs for the bucket line?"], when: H(2), once: true, priority: 2, choices: [
    { text: "I'll run for the village.", reply: ["Good. Go. ...Stop. Drill. Not real. You passed."], friendship: 20 },
    { text: "I'll stay and help you.", reply: ["Brave. Wrong. Village first. ...Drill. Next time, run."], friendship: 10 },
  ] },
  { text: ["Juno wants to climb the owl tree. She's ten. Do I let her?"], when: H(4), once: true, priority: 2, choices: [
    { text: "With you holding the ladder.", reply: ["Good. My aunt did that for me. She was right."], friendship: 20 },
    { text: "Not this year.", reply: ["Hm. She'll climb it anyway. Better I'm under it."], friendship: 10 },
  ] },
];

export default {
  id: ID,
  intro: [
    "Hollis Marrow. Ranger. This is my forest. Well. I look after it. Same thing, most days.",
    "Stay on the path. Don't cut the standing cedars. Owls are mine. ...That's it.",
  ],
  lines,
  gift: {
    love: [
      "{e:happy}...{item}. Good.",
      "{e:happy}Where'd you find a {item}? ...Doesn't matter. Thank you. Means it.",
      "{e:happy}This is a good {item}. Keeping it. Maren'll ask. I'll say a friend.",
      "{e:happy}Good. Very good.",
    ],
    like: [
      "{item}. Useful. Thanks.",
      "Good {item}. I'll use it.",
      "Hm. Thank you.",
      "This'll do well. Thanks.",
    ],
    neutral: [
      "...Thanks.",
      "{item}. Hm.",
      "I'll find a place for it.",
      "Kind. Thanks.",
    ],
    dislike: [
      "Shiny. Crows like shiny. I don't.",
      "Hm. Not for me.",
      "...I'll give it to Maren. She likes things.",
      "Sweet. Too sweet. No.",
    ],
    hate: [
      "{e:angry}That's from the forest. Was growing. Put it back.",
      "{e:angry}Smells of lamp oil. Get it away from the trees.",
      "{e:angry}Not that. Never that.",
      "{e:angry}Take it out of my sight. Now.",
    ],
    birthday: [
      "{e:surprised}...You knew. Thank you.",
      "{e:happy}Birthday gift. Hm. Not used to it. Good.",
      "Maren told you. ...Thank you anyway. Thank you more, actually.",
      "{e:happy}For me. Today. Good.",
    ],
  },
} satisfies DialogueDef;
