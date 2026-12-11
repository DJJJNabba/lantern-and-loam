/**
 * Linnet Farrow — schoolteacher and amateur astronomer. Owner: dialogue-c.
 * Voice: eager; asks the player questions as if in a lesson; "Isn't that marvellous?"; explains things in stars; an
 * idealist with a bookkeeper's arithmetic. Constellations she has named (unofficially): the Heron, the Broom (for Yew),
 * the Bun (Pim's), the Ladle-and-Lid. Calendar and sky hints throughout. The board will close the school under five
 * pupils at Lanternfall (storyline "The School Count"). Married to Anselm.
 * Priorities: 0 everyday · 1 weather and one-time confidences · 2 one-time choices · 4 lantern news · 5 festival · 6 birthday.
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import type { Season, Weather } from '@/core/types';
import { beats } from './_beats';

const ID = 'linnet';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const S = (season: Season): Condition => ({ season });
const W = (...weather: Weather[]): Condition => ({ weather });
const D = (season: Season, day: number): Condition => ({ season, day });
const R = (rite: string): Condition => ({ flag: `rite.${rite}` });
const SCHOOL = [0, 1, 2, 3, 4];

const lines: DialogueLine[] = [
  ...beats('linnet'),
  // ── Bonds 0–2 ───────────────────────────────────────────────────────────────
  { text: ["{player}! Homework: how many lanterns burn on the Switchback at dusk?", "Count them tonight. I'll check your sums."], when: T0, emotion: 'happy' },
  { text: ["Did you know the Grandmother's shadow reaches your farm a full hour before it reaches the village?", "Isn't that marvellous?"], when: T0 },
  { text: ["I teach every subject. Sums, letters, stars, manners. Manners is the hardest. Pim is the reason."], when: T0 },
  { text: ["A season here is twenty-eight days. Four weeks of seven.", "Tidy, isn't it? The mountain likes things in sevens and nines."], when: T0 },
  { text: ["Two festivals a season. I keep them chalked on the corner of the blackboard.", "The children rub them out. I chalk them back."], when: T0 },
  { text: ["You've chalk on your sleeve. No, that's mine. I've put chalk on you. It happens to everyone eventually."], when: T0 },
  { text: ["Tell me one thing you learned this week. Anything. A weed's name counts. A weed's name counts double."], when: T0 },

  // ── Bonds 3–5 ───────────────────────────────────────────────────────────────
  { text: ["Two pupils. Five desks. I dust all five. It's either hope or housekeeping."], when: T1, emotion: 'sad' },
  { text: ["Five pupils, or the board shuts the school. That's the rule.", "I've until Lanternfall. I keep doing the sum. It doesn't change."], when: T1, emotion: 'sad' },
  { text: ["Anselm cheers the rice on like a crowd at a race.", "The rice grows. I've stopped arguing with results. Don't tell him."], when: T1, emotion: 'blush' },
  { text: ["I write letters to the board and don't send them. They're very good letters. The stove enjoys them."], when: T1 },
  { text: ["Your grandmother taught my class for a whole winter when I was ill.", "The children still do sums 'the Lark way'. With fingers."], when: T1 },
  { text: ["Lesson for today: what's the difference between a star and a lantern?", "...Exactly. Somebody has to light one of them."], when: T1 },

  // ── Bonds 6–8 ───────────────────────────────────────────────────────────────
  { text: ["I found something carved in the shrine ruins. Stars. In a pattern. I'm not ready to say what it matches.", "I wanted to tell someone I wasn't ready. That's you."], when: T2 },
  { text: ["The school charter says 'any person of the village who would learn'.", "Any person. I keep reading 'any' and smiling."], when: T2, emotion: 'happy' },
  { text: ["Anselm and I hoped for a little one. It hasn't happened.", "We're... learning the shape of what we've got instead.", "It's a good shape. I'm surprised how good."], when: T2, emotion: 'sad' },
  { text: ["Sometimes I think idealism is a lantern I can't afford the oil for.", "Then Juno corrects me and I can afford it again."], when: T2 },
  { text: ["If Bram learned to write his songs down, he'd be a pupil.", "If Nessa learned maps properly, she would be too. Just thinking. Loudly."], when: T2 },

  // ── Bonds 9–10 ──────────────────────────────────────────────────────────────
  { text: ["Five desks. Whatever happens at Lanternfall, I wanted you to know: you helped me fill them in my head first."], when: T3, emotion: 'happy' },
  { text: ["The stone chart matches the lanterns. I'm sure now. The builders put each lantern under its own star.", "And if I'm wrong, it's still the loveliest mistake anyone ever carved."], when: T3 },
  { text: ["I've named a star for you. A small steady one, low in the west. Don't ask where. Find it. That's the lesson."], when: T3, emotion: 'blush' },
  { text: ["Anselm cried at the scoreboard last night. Not over losing.", "Over having someone to lose to. He'll deny it. Ask him."], when: T3 },

  // ── Calendar and sky ────────────────────────────────────────────────────────
  { text: ["The Heron's up after ten, low in the south, on its one good leg. My name for it. Nobody's objected yet."], when: { ...S('spring'), weather: ['clear', 'cloudy'] } },
  { text: ["First Flush is the thirteenth. The Viewing's the twenty-sixth.", "Write them on your hand. Not in pen. Anselm learned."], when: { ...S('spring'), day: [1, 12] } },
  { text: ["Late frosts until about the eighteenth of spring.", "Cover your tender seedlings at night. The stars are pretty. They're also cold."], when: { ...S('spring'), day: [1, 18] } },
  { text: ["Summer: Paddy Splash on the eleventh, the Firefly Vigil on the twenty-seventh.", "Fireflies peak the last week. Bring the children."], when: { ...S('summer'), day: [1, 10] } },
  { text: ["Short nights in summer. The stars only get three good hours. They make the most of them. So do I."], when: S('summer') },
  { text: ["Autumn has the clearest skies. You can see the Broom tonight.", "Seven stars and a crooked handle. Named for Sister Yew."], when: S('autumn') },
  { text: ["Harvest Table on the fourteenth. Lanternfall on the twenty-eighth. The second one decides a lot this year."], when: { ...S('autumn'), day: [1, 13] } },
  { text: ["Winter nights are long. Perfect for stars. Terrible for toes.", "Steam and Snow on the twelfth. Long Night on the twenty-eighth."], when: { ...S('winter'), day: [1, 11] } },
  { text: ["Old carvings say a tenth light crosses the winter sky every eighty-one years.", "I've done the sum. Keep looking up this winter."], when: S('winter'), emotion: 'happy' },
  { text: ["The lanterns are fed at each new moon. Tea-seed oil.", "The moon's dark, the lanterns are bright. Nice division of labour."], when: H(2) },
  { text: ["Tomorrow's weather is on the notice board by eight.", "Sister Yew's reading. She's right more than half the time. That's science."] },
  { text: ["The day lengthens all spring and shortens all autumn.", "Plan your hardest work for the long days. The stars will wait."], when: S('spring') },
  { text: ["The Ladle-and-Lid is up tonight. Pim calls it the Bun.", "He's done his homework on it, so he can call it what he likes."], when: S('summer') },
  { text: ["Mistblossom only opens after a mist night.", "Count the mist nights and you can guess the Viewing to the hour. I have a chart."], when: S('spring') },
  { text: ["Lanternfall nights: the air's so clear you can see the gaps between the stars. Those are my favourite bits."], when: S('autumn') },
  { text: ["In winter the Heron stands on one leg on the horizon. Like the game. The last star standing is Sill."], when: S('winter') },
  { text: ["Rice turns gold in autumn and Anselm becomes unbearable. Both are reliable seasonal markers."], when: S('autumn') },
  { text: ["I've started counting the snow days in the margin of the register.", "The children want a prize for the most. I've offered a star."], when: S('winter') },

  { text: ["Highsun evenings I teach on the roof.", "Pim brings a blanket and falls asleep under the Heron. Best lesson of the week."], when: S('summer') },
  { text: ["After a summer storm the air's scrubbed. Stars sharp as salt. Come out at ten and look."], when: S('summer') },
  { text: ["The geese go south in a line like a sum being worked. Pim counts them. Never the same number twice."], when: S('autumn') },
  { text: ["After the Long Night, every day steals a minute back from the dark.", "I mark them on the board. The children cheer."], when: S('winter') },
  // ── Weather ─────────────────────────────────────────────────────────────────
  { text: ["No stars tonight. I'll read the star book by the stove instead.", "The stars don't mind being read about. I asked."], when: W('rain', 'storm'), priority: 1 },
  { text: ["Rain! I keep the school stove going and the children pretend they're on a ship. Pim is always the storm."], when: W('rain'), priority: 1 },
  { text: ["Storm lesson: count from the flash to the thunder.", "Every three counts is a field's length. Isn't that marvellous?"], when: W('storm'), priority: 1 },
  { text: ["Mist. The sky's gone and the world's gone small. Small's good for lessons. Everyone sits closer."], when: W('mist'), priority: 1 },
  { text: ["Snow! School still opens. The children come for the stove. I teach them anyway. It's a trick. Don't tell."], when: W('snow'), priority: 1, emotion: 'happy' },
  { text: ["Wind. Chalk dust everywhere. I'm teaching in a small blizzard of my own making."], when: W('wind'), priority: 1 },
  { text: ["Clear tonight. Come up to the roof at nine, if you like.", "Anselm brings tea. He gets it wrong. We drink it anyway."], when: { weather: 'clear', ...H(3) }, priority: 1 },

  // ── Places ──────────────────────────────────────────────────────────────────
  { text: ["Welcome to the school! Sit at desk three. It's the visitors' desk. It's also every other desk."], when: { map: 'int.school', time: [510, 840] } },
  { text: ["I'm marking. Juno's work has diagrams.", "Pim's work has a drawing of a frog in a hat. I've given the frog a tick."], when: { map: 'int.school', time: [840, 1080] } },
  { text: ["Sunday's open schoolroom. Anyone may come and learn anything. So far: you, and a moth. The moth left early."], when: { map: 'int.school', dayOfWeek: 6 } },
  { text: ["The dyke path every morning. Ducks behind, books ahead. It's the best commute on the mountain."], when: { map: 'paddies', time: [420, 510] } },
  { text: ["Roof. Spyglass. Anselm. Tea. That's my evening. I wouldn't trade it for any city."], when: { map: 'paddies', time: [1230, 1440] } },
  { text: ["Feeding the ducks. Captain sits on my foot. It's an honour or a threat. I can never tell with Captain."], when: { map: 'paddies', dayOfWeek: 5 } },
  { text: ["Friday stargazing. Bram cooks. Dorian argues. I name things. The goats watch. Marvellous."], when: { map: 'high_pasture' } },
  { text: ["The telescope window. Four books under one leg. The window's not level. Neither am I before tea."], when: { map: 'int.reed_farmstead' } },
  { text: ["The archive steps. Best reading spot in the village. Dorian brings me a cushion. He pretends it's for him."], when: { map: 'kettlewick', dayOfWeek: 5 } },
  { text: ["Recess! The school yard is a nation and Pim is its king, judge and only criminal."], when: { map: 'kettlewick', dayOfWeek: SCHOOL, time: [600, 660] } },

  // ── Festivals ───────────────────────────────────────────────────────────────
  { text: ["First Flush tomorrow. Lesson plan: picking flags, counting flags, not eating flags.", "Pim fails the third every year."], when: D('spring', 12), priority: 5 },
  { text: ["A flag on every stem! That's what you say today. Isn't it a lovely thing to wish somebody?"], when: D('spring', 13), priority: 5 },
  { text: ["Tomorrow I teach petal-counting at the Viewing.", "Nine petals, one wish. The children wish for no school. Every year."], when: D('spring', 25), priority: 5 },
  { text: ["She's breathing pink. That's what the old people say today. Look up. See? She is."], when: D('spring', 26), priority: 5 },
  { text: ["Paddy Splash tomorrow. Anselm has written a speech about ducks.", "It is eleven minutes long. I've heard it nine times."], when: D('summer', 10), priority: 5 },
  { text: ["Feet in, back bent, rows straight! Go on. Anselm's watching you. He's thrilled. He's pretending he isn't."], when: D('summer', 11), priority: 5, emotion: 'happy' },
  { text: ["Vigil tomorrow. I count from the school roof. My number's the 'true' one. Juno disagrees in writing. Annually."], when: D('summer', 26), priority: 5 },
  { text: ["How many? You don't have to say. 'Enough' is a perfectly good number tonight."], when: D('summer', 27), priority: 5 },
  { text: ["Harvest Table tomorrow. I'm bringing a mountain-berry tart.", "Anselm's bringing rice in nine forms. I married into rice."], when: D('autumn', 13), priority: 5 },
  { text: ["Sit, there's room. There's always room at Harvest Table. That's the whole lesson."], when: D('autumn', 14), priority: 5 },
  { text: ["Tomorrow's Lanternfall. The inspector's decision comes after. I've written my lantern. It says 'five'."], when: D('autumn', 27), priority: 5, emotion: 'sad' },
  { text: ["Tell them we're here. All of us. Every desk."], when: D('autumn', 28), priority: 5 },
  { text: ["Steam and Snow! Schoolchildren against everyone in the snowball war.", "I'm on the children's side. Teachers' privilege."], when: D('winter', 12), priority: 5, emotion: 'happy' },
  { text: ["Tomorrow I name a new constellation for the Long Night. I've three shortlisted. One is a duck. Anselm lobbied."], when: D('winter', 27), priority: 5 },
  { text: ["Tonight's constellation: the Ninth Step. Nine stars in a stair.", "Look west after the last lantern. For you, partly."], when: D('winter', 28), priority: 5, emotion: 'happy' },
  { text: ["It's my birthday! Anselm's 'surprise' is a cake shaped like the Heron. It looks like a duck. I love it."], when: D('summer', 6), priority: 6, emotion: 'happy' },

  // ── The lanterns ────────────────────────────────────────────────────────────
  { text: ["The Loam lantern's lit! I checked the stone chart.", "A new star in the pattern's gone bright. Or I'm hoping very hard."], when: R('loam'), once: true, priority: 4, emotion: 'surprised' },
  { text: ["The Leaf lantern sits under the star I called the Kettle.", "The builders called it something else. Same star. Isn't that marvellous?"], when: R('leaf'), once: true, priority: 4 },
  { text: ["Herons back on the Flats! Anselm counted nine. He narrated each one. 'And here comes number six, folks.'"], when: R('stream'), once: true, priority: 4, emotion: 'happy' },
  { text: ["The fox paths are open. Juno wants a field trip.", "I've written a permission slip that just says 'carry a light'."], when: R('grove'), once: true, priority: 4 },
  { text: ["Hot springs! I've planned a lesson on why water is warm.", "Berto's planned a lesson on why I should stop and soak."], when: R('hearth'), once: true, priority: 4 },
  { text: ["The bell rang on the Knuckle at stargazing. Bram stopped mid-word.", "He finished the word. Then he cried. Then I did."], when: R('herd'), once: true, priority: 4 },
  { text: ["The Night Market! Lune's painted a star chart on the stall roof.", "It's wrong. It's beautiful. I didn't correct it."], when: R('craft'), once: true, priority: 4 },
  { text: ["The deep Stair's open. Garrick's asked me for 'a few letters, quietly'.", "Lessons. I'm not supposed to tell. I'm telling you."], when: R('stone'), once: true, priority: 4 },
  { text: ["The Moon lantern. Every star on my chart has its light under it now.", "I sat on the roof and didn't name anything. For once there was nothing to add."], when: R('moon'), once: true, priority: 4 },
  { text: ["Each little lantern round the crane is a dot on my chart.", "I've started colouring the dots in. Very slowly. Very proudly."], when: { any: [R('loam'), R('leaf'), R('stream'), R('grove')] } },

  // ── The village ─────────────────────────────────────────────────────────────
  { text: ["Pim has more ideas before breakfast than the board has had in a century. About a third of them are safe."] },
  { text: ["Juno handed in a correction to my beetle lesson. Footnoted. I pinned it up beside mine. Hers is better."] },
  { text: ["Bram cooks for the stargazers and barely speaks.", "When he does, it's 'look' — and there's always something there."] },
  { text: ["Dorian reads the carvings as rain records.", "I read them as star maps. We argue till midnight and walk home happy."] },
  { text: ["Maren comes to book club on Thursdays and has always read the book. Twice. With notes. I aspire."] },
  { text: ["Lune and I talk across the dark sometimes. Her on her roof, me on mine.", "We wave lanterns. It's a very slow conversation."] },
  { text: ["Garrick tells the children stories. Half are true. I've asked them to guess which half. It's my best lesson."] },
  { text: ["Nessa knows every road on the mountain and none of the names of the stars over them. We're trading."] },
  { text: ["Anselm's competing with you, I hear. He's never been happier.", "Thank you. Please keep losing. No — keep winning."], emotion: 'happy' },

  // ── Once: lessons with answers ──────────────────────────────────────────────
  { text: ["Pop quiz! Which is further: the moon, or the lowlands?"], when: H(0), once: true, priority: 2, choices: [
    { text: "The moon.", reply: ["Correct! Though Anselm says the lowlands feel further. He's not wrong, emotionally."], friendship: 15 },
    { text: "The lowlands.", reply: ["{e:happy}Wrong, but you said it like a poet. Half marks. Poets get half marks here."], friendship: 10 },
  ] },
  { text: ["Do you ever look up at night, out on the farm? Truly look?"], when: H(1), once: true, priority: 2, choices: [
    { text: "Every night.", reply: ["{e:happy}Then you're my favourite pupil. Don't tell the other two. Or do. Motivation."], friendship: 20 },
    { text: "I'm usually asleep.", reply: ["Fair. Farmers sleep. Next clear night, set the kettle and look up once. Just once. Homework."], friendship: 5 },
  ] },
  { text: ["Pim drew on the blackboard. A frog in a teacher's hat. It's me. It's very good. Do I tell him off?"], when: H(2), once: true, priority: 2, choices: [
    { text: "Tell him off, then frame it.", reply: ["{e:happy}Both! Of course. That's teaching in one sentence."], friendship: 20 },
    { text: "Just laugh.", reply: ["I did laugh. Then he did it again on the stove. Laughing has consequences."], friendship: 10 },
  ] },
  { text: ["Question for you, as a grown-up: is it a lie to let a child believe the moon is a lantern?"], when: H(3), once: true, priority: 2, choices: [
    { text: "Let him find out himself.", reply: ["That's what I thought. Let wonder have a head start. Science always catches up."], friendship: 15 },
    { text: "Tell him the truth.", reply: ["You're right. I'll tell him tomorrow. He'll be furious with the moon. He'll get over it."], friendship: 10 },
  ] },
  { text: ["The board's letter came again. Juno found it before I could hide it.", "She read it all. Then she asked for a pencil.", "She's drawing up a recruitment plan. I'm terrified and proud."], when: H(4), once: true, priority: 1 },
  { text: ["Would you come to a lesson? Not to learn. To sit at a desk. To make the room look fuller."], when: H(5), once: true, priority: 2, choices: [
    { text: "I'll come and learn too.", reply: ["{e:happy}Then you're a pupil. On the register. In ink. You can't take that back."], friendship: 25 },
    { text: "I'm too busy, sorry.", reply: ["{e:sad}Of course. Farms don't wait. Neither do boards. I'll keep the desk warm."], friendship: 0 },
  ] },
  { text: ["Riddle the children like: what goes up the mountain and down the mountain and never moves?", "...The road. Pim said 'Nessa'. I gave him the point."], when: H(1), once: true, priority: 1 },
  { text: ["I've started calling the little dot over Cloudgate 'the Lark'.", "It's not official. Nothing I name is. It still counts."], when: H(4), once: true, priority: 1 },
];

export default {
  id: ID,
  intro: [
    "Oh! You're the new keeper of the Ninth Step! I'm Linnet Farrow. I teach the school. Quick question—",
    "No, later. You've just arrived. Later. But I will have a question. I always have a question.",
  ],
  lines,
  gift: {
    love: [
      "{e:surprised}A {item}! Do you know what I can do with this? Lessons. Weeks of lessons. Thank you!",
      "{e:happy}Oh, this is marvellous. Isn't it marvellous? It's marvellous.",
      "{e:happy}A {item}. I'm going to show the children and pretend I found it. No. I'll say you did. Honesty lesson.",
      "{e:happy}You've given me a whole new chapter. I'll name a small star after the occasion.",
    ],
    like: [
      "A {item}! That's lovely. It'll go on the classroom shelf, where everyone can see it.",
      "Thank you! I'll find a lesson in this. I find lessons in everything. It's a condition.",
      "Oh, kind. Anselm will want to know who's spoiling me. I'll tell him the stars.",
      "A {item}. Good. Quick question: where did you find it? I'll put it on the map.",
    ],
    neutral: [
      "Thank you, {player}. I'm sure I'll think of something to teach with it.",
      "A {item}. Interesting! Not sure what for. That's a good start for any lesson.",
      "Kind of you. I'll put it on my desk and wonder about it.",
      "Thank you. Anselm might like it. He likes most things, loudly.",
    ],
    dislike: [
      "Oh. A {item}. It'll have to live somewhere cold, won't it. We haven't anywhere cold.",
      "Thank you. Bit bitter for me. I'll pass it to someone braver.",
      "Ah, rice. I married into rice, you know. There's... a lot of rice.",
      "That's thoughtful. It isn't really me, but thank you.",
    ],
    hate: [
      "{e:sad}Please put that away before the children see it. It'll give them nightmares for a week.",
      "{e:angry}Soot! Near my lenses! No, no, thank you, no.",
      "{e:sad}I can't have that in the school. I'm sorry. I really can't.",
      "{e:angry}That's frightening, {player}. I'm a teacher. I spend all day making things less frightening.",
    ],
    birthday: [
      "{e:happy}You remembered! I'll mark it in the register as an act of exceptional character.",
      "{e:surprised}A birthday present! Anselm, look! He's not here. I'm telling the ducks.",
      "{e:happy}Thank you! Thirty-something years and every one of them better than the last. This one particularly.",
      "Oh! For me? Today? That's marvellous. I'll name tonight's first star after it.",
    ],
  },
} satisfies DialogueDef;
