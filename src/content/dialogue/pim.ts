/**
 * Pim Quince, 9 — a menace. Owner: dialogue-c.
 * Voice: shouty, dares, "Did you know—" + something false, a new nickname for the player each season
 * (Sprout / Sunburn / Conker / Snowbrain). Quiet and careful only with animals. Scared of the dusk walk home.
 * Priorities: 0 everyday · 1 weather and one-time confidences · 2 one-time choices · 4 lantern news · 5 festival eve/day · 6 birthday.
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import type { Season, Weather } from '@/core/types';
import { beats } from './_beats';

const ID = 'pim';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const S = (season: Season): Condition => ({ season });
const W = (...weather: Weather[]): Condition => ({ weather });
const D = (season: Season, day: number): Condition => ({ season, day });
const R = (rite: string): Condition => ({ flag: `rite.${rite}` });
const SCHOOL = [0, 1, 2, 3, 4];

const lines: DialogueLine[] = [
  ...beats('pim'),
  // ── Bonds 0–2: loud, testing you ────────────────────────────────────────────
  { text: ["Oi! Did you know farmers can't whistle? It's the dirt. It gets in the whistle bit."], when: T0, emotion: 'happy' },
  { text: ["You keep talking to me. Are you a spy? Mum sent a spy once. It was Maribel. She was rubbish at it."], when: T0 },
  { text: ["You didn't see me. I'm not here. I'm at home, being good. Ask anyone."], when: T0 },
  { text: ["This stick's a sword. Its name's Biter.", "Juno says it's a stick. Juno's never been in a war."], when: T0 },
  { text: ["Did you know if you eat a whole onion you can see in the dark?", "I've eaten half. I can see in the dim."], when: T0, emotion: 'happy' },
  { text: ["Garrick says nine's too young for the Stair. I asked about nine and a half.", "He said no faster."], when: T0 },
  { text: ["You've got mud on you. Good mud. Farm mud's the best mud. Village mud's mostly goat."], when: T0 },

  // ── Bonds 3–5: showing you things ───────────────────────────────────────────
  { text: ["Tobin let me work the bellows. The fire went WHOOMF.", "Then he said 'that's enough, Pim', and it was."], when: T1, emotion: 'happy' },
  { text: ["I've got a frog called General and a frog called Second General.", "Second General's in charge when General's asleep."], when: T1 },
  { text: ["Mum shuts the Pantry at five but she counts till dark.", "I count too. Lanterns. Till Lune gets to ours."], when: T1, emotion: 'sad' },
  { text: ["Miss Farrow says if I sit still a whole lesson she'll show me the moon through her spyglass.", "I did ten minutes. That's a record. Nobody saw."], when: T1 },
  { text: ["Maribel's jar lid's got a crack in it. I didn't do that.", "I did do the other thing. It's a secret thing. It's a present."], when: T1 },
  { text: ["You're all right, you. For somebody who has to eat vegetables on purpose."], when: T1 },

  // ── Bonds 6–8: the menace goes quiet ────────────────────────────────────────
  { text: ["You can hold General. Cup your hands. Like a bowl. Not tight.", "{e:happy}See? He likes you. He doesn't like anybody."], when: T2 },
  { text: ["I walked home in the dark on my own yesterday.", "I sang the whole way so nothing could hear me think."], when: T2, emotion: 'sad' },
  { text: ["I drew you a map of the Stair. From memory. Garrick's memory.", "Some of the bits are dragons. Just in case."], when: T2, emotion: 'happy' },
  { text: ["Dad writes every season from the barges. Nessa reads me the long words.", "Then I read it again by myself. Slower."], when: T2 },
  { text: ["If you ever need a frog, I've got a spare. Not General. A spare one. A good spare."], when: T2 },

  // ── Bonds 9–10 ──────────────────────────────────────────────────────────────
  { text: ["You're my second-best friend. Juno's first.", "Don't tell her. She'd be unbearable about it."], when: T3, emotion: 'blush' },
  { text: ["I lit my lamp in the storeroom. Just to see.", "It's not scary in there. It's just boxes. It was always just boxes."], when: T3 },
  { text: ["I walk Juno home now. She's scared of the dark.", "{e:sad}...She's not. I am. A bit. Less when she's there."], when: T3 },
  { text: ["When I'm big I'm going to be a delver AND a smith AND a farmer.", "You can teach me the farmer bit. It looks the easiest. {e:happy}Joking. Mostly."], when: T3 },

  // ── Spring (Sprout) ─────────────────────────────────────────────────────────
  { text: ["Oi, Sprout! That's your name now. Because spring. And you're short. Next to Tobin."], when: S('spring'), emotion: 'happy' },
  { text: ["Frogs are back in the paddies! Anselm says leave the ducks' frogs alone.", "Ducks don't OWN frogs."], when: S('spring') },
  { text: ["Did you know mistblossom petals taste of sugar if you lick them?", "Don't. I did. They don't."], when: S('spring') },
  { text: ["Bamboo shoots are up in Whisperstalk. You dig them. I dig them faster. Race you. No, I'm busy."], when: S('spring') },
  { text: ["Spring's the worst for school. Everything's outside, and I'm in."], when: { ...S('spring'), dayOfWeek: SCHOOL } },

  // ── Summer (Sunburn) ────────────────────────────────────────────────────────
  { text: ["Oi, Sunburn! New name. Your nose did it, not me."], when: S('summer'), emotion: 'happy' },
  { text: ["Cicadas are just beetles shouting. Juno says that's wrong.", "Juno's never been shouted at by a beetle."], when: S('summer') },
  { text: ["Bram takes the goats up the high slope in summer. I'm going too. As a goat. Don't tell Mum."], when: S('summer') },
  { text: ["It's too hot for school. Miss Farrow says it's too hot for excuses. That's not even a thing."], when: S('summer') },
  { text: ["Fireflies come out over the paddies after dark. I caught one in my hands. It lit my fingers up red."], when: S('summer') },

  // ── Autumn (Conker) ─────────────────────────────────────────────────────────
  { text: ["Oi, Conker! You've got a conker face. Shiny. It's a compliment."], when: S('autumn'), emotion: 'happy' },
  { text: ["Chestnuts are dropping in Cedarhush. If one hits you on the head you have to keep it. That's the law."], when: S('autumn') },
  { text: ["Did you know persimmons are tomatoes that got brave? Hale says no. Hale says no to everything."], when: S('autumn') },
  { text: ["I'm making my Lanternfall lantern frog-shaped. Lune says frogs don't float.", "Lanterns don't either, normally!"], when: S('autumn') },
  { text: ["The geese went over this morning. I asked one where it was going. It didn't say. Rude."], when: S('autumn') },

  // ── Winter (Snowbrain) ──────────────────────────────────────────────────────
  { text: ["Oi, Snowbrain! It's winter, so that's you now. I don't make the rules. I make the names."], when: S('winter'), emotion: 'happy' },
  { text: ["Snowball war after school. Juno's got a fort. Juno's got PLANS. I've got snowballs."], when: S('winter') },
  { text: ["It's dark before supper now. I don't mind. I've got loads to do inside. Loads."], when: S('winter'), emotion: 'sad' },
  { text: ["Did you know if you lick the bridge rail in winter your tongue stays forever?", "Tobin said. I'm not checking. Again."], when: S('winter') },
  { text: ["Ice on the Kettle! Not enough to stand on. I know because I stood on it."], when: S('winter') },

  // ── Weather ─────────────────────────────────────────────────────────────────
  { text: ["Puddle by the forge is up to my knee. The one by the Pantry's up to my OTHER knee.", "That's science."], when: W('rain'), priority: 1, emotion: 'happy' },
  { text: ["Mum says stay out of the rain. I'm not in the rain. I'm in a puddle. Different."], when: W('rain'), priority: 1 },
  { text: ["Thunder's the dragon under the Stair rolling over. Garrick told me.", "I'm not scared. I'm counting. One, two... {e:surprised}BOOM. Close one."], when: W('storm'), priority: 1 },
  { text: ["Mist means you can't see me coming. Watch.", "...You still saw me. You weren't meant to look."], when: W('mist'), priority: 1 },
  { text: ["You're not allowed to play Fox in the Fog in real fog.", "So we only play it in real fog when nobody's looking. Like now. Shh."], when: W('mist'), priority: 1 },
  { text: ["There's a lady with no face on the shrine steps. I said hello.", "She said hello back. In a normal voice! That's the spookiest bit."], when: { ...W('mist'), ...H(2) }, priority: 1 },
  { text: ["Juno got me with a snowball right down the neck. I'm planning revenge. It's a long plan."], when: W('snow'), priority: 1 },
  { text: ["Wind took my hat to the river. The river's got loads of hats now. It's a hat river."], when: W('wind'), priority: 1 },

  // ── Places and times ────────────────────────────────────────────────────────
  { text: ["Shh! I'm at school. Miss Farrow's got eyes in the back of her head. And chalk."], when: { map: 'int.school' } },
  { text: ["We're doing sums. If I've got nine frogs and Juno takes four, I've got five frogs and a FIGHT."], when: { map: 'int.school' } },
  { text: ["Square's best before school. Everybody's sleepy. Easy targets."], when: { map: 'kettlewick', dayOfWeek: SCHOOL, time: [480, 540] } },
  { text: ["School tree! Juno's on the low branch. I'm on the high one. That means I'm in charge."], when: { map: 'kettlewick', dayOfWeek: SCHOOL, time: [840, 930] } },
  { text: ["Shh. Tobin's going to pour. When he pours you don't talk. It's a smith rule."], when: { map: 'kettlewick', time: [930, 1020] } },
  { text: ["Frog time. Kneel down. Slow. Slower.", "{e:happy}There. Don't grab. You never grab. You just let them decide."], when: { map: 'kettlewick', time: [1020, 1110] } },
  { text: ["{e:surprised}How'd you find me? Nobody finds me.", "...Don't tell Mum. I'm just sitting. Boxes are nice."], when: { map: 'int.pantry', time: [1110, 1170] } },
  { text: ["Garrick's doing the one about the stone stag. You have to go 'ooh' at the good bit. I'll nudge you."], when: { map: ['hollow_stair', 'int.lodge'] } },
  { text: ["Bram lets me ride Thistle. She's a goat. She's slow but she's got opinions."], when: { map: 'high_pasture' } },
  { text: ["One chime. That's all I've got. Fen's candied plums are one chime and a frog. I've got the frog."], when: { map: 'terrace_road', dayOfWeek: 5 } },
  { text: ["Forest frogs are greener than river frogs. They're snobs. I like them anyway."], when: { map: 'cedarhush' } },
  { text: ["Hale lets me sit by the hearth if I don't touch anything. I'm not touching anything. Look. Hands."], when: { map: 'int.smithy' } },

  // ── Days ────────────────────────────────────────────────────────────────────
  { text: ["School day. Again. They keep HAVING them."], when: { dayOfWeek: SCHOOL, time: [360, 540] }, emotion: 'sad' },
  { text: ["No school! I'm going to do everything today. Twice."], when: { dayOfWeek: [5, 6] }, emotion: 'happy' },
  { text: ["Fen day! Butter knows me. Butter likes me more than Fen does. Butter likes me more than most people."], when: { dayOfWeek: 5, time: [360, 720] } },
  { text: ["Sunday's the carpenter's yard. Ilka lets me hold the nails. Not hammer them. Hold them. It's a start."], when: { dayOfWeek: 6 } },

  // ── Festivals ───────────────────────────────────────────────────────────────
  { text: ["First Flush tomorrow. I'm winning the fastest-flag race. I've been practising on Mum's mint."], when: D('spring', 12), priority: 5 },
  { text: ["Pick the tops. The TOPS. Pick the bottoms and Madam Ysolde makes a noise like a kettle."], when: D('spring', 13), priority: 5 },
  { text: ["Viewing's tomorrow. You pull a name out of Sister Yew's bowl and give them a present.", "I hope I get me."], when: D('spring', 25), priority: 5 },
  { text: ["Catch nine petals and you get a wish. I caught eleven. I've got two spare. You can have one."], when: D('spring', 26), priority: 5, emotion: 'happy' },
  { text: ["Paddy Splash tomorrow! Ducks listen to me. Ask anyone. Don't ask Anselm."], when: D('summer', 10), priority: 5 },
  { text: ["Watch the ducks. Watch ME and the ducks. We're a team.", "{e:happy}Anselm's crying. Good crying."], when: D('summer', 11), priority: 5 },
  { text: ["Firefly Vigil tomorrow. Kids are allowed to stay up. I'm going to stay up the MOST."], when: D('summer', 26), priority: 5 },
  { text: ["Four hundred and nine. Shh. That's my number. It's real. It's realish."], when: D('summer', 27), priority: 5 },
  { text: ["Harvest Table tomorrow. Mum's doing pickles. I'm doing a face at the pickles."], when: D('autumn', 13), priority: 5 },
  { text: ["Elder Oriel said my bun was 'brave'. That's the best word you can get. Juno got 'careful'."], when: D('autumn', 14), priority: 5, emotion: 'happy' },
  { text: ["You write what you want to let go of on your lantern. I'm writing 'vegetables'."], when: D('autumn', 27), priority: 5 },
  { text: ["My lantern went round the bend first. So it gets to the lowlands first.", "{e:sad}Dad's in the lowlands."], when: D('autumn', 28), priority: 5 },
  { text: ["Steam and Snow tomorrow! Snowball war, kids against everyone. Everyone's going to LOSE."], when: D('winter', 11), priority: 5 },
  { text: ["I got Elder Oriel. On the hat. On purpose. He said 'well thrown'.", "He's all right, actually."], when: D('winter', 12), priority: 5, emotion: 'happy' },
  { text: ["Long Night tomorrow. You carry a flame down all the steps. I've never dropped it. I've nearly."], when: D('winter', 27), priority: 5 },
  { text: ["Nobody talks till the last lantern. Then 'Light kept!'", "I'm going to say it first. I always say it first."], when: D('winter', 28), priority: 5 },
  { text: ["It's my BIRTHDAY. Everyone has to do what I say all day. That's the law.", "Mum says it isn't. Mum's not the law."], when: D('spring', 10), priority: 6, emotion: 'happy' },

  // ── The lanterns ────────────────────────────────────────────────────────────
  { text: ["There's a TOAD under your farm the size of a house! I KNEW it.", "I said it first. I did say it first, didn't I?"], when: R('loam'), once: true, priority: 4, emotion: 'surprised' },
  { text: ["A monkey made of light took Madam Ysolde's cup and brought it back CLEANER.", "I want to be that monkey."], when: R('leaf'), once: true, priority: 4, emotion: 'happy' },
  { text: ["The ferry's fixed! Kesh is taking me to the island. I asked. He said 'mm'. That's yes."], when: R('stream'), once: true, priority: 4 },
  { text: ["Juno says the fox paths only open in mist. I'm going to walk one. With a light. And you. Mostly you."], when: R('grove'), once: true, priority: 4 },
  { text: ["The springs are hot again. Berto made me sit in one. I was red for a whole day. Best day."], when: R('hearth'), once: true, priority: 4, emotion: 'happy' },
  { text: ["The bottom of the Stair's open. Garrick says not for nine-year-olds.", "I said I'll be ten by the time I get down there."], when: R('stone'), once: true, priority: 4 },
  { text: ["The goat lantern rang a bell all by itself and Bram cried.", "Big men are allowed. He said so. Quietly."], when: R('herd'), once: true, priority: 4 },
  { text: ["Night Market! It's the square but at night and with more sweets. Mum gave me TWO chimes."], when: R('craft'), once: true, priority: 4, emotion: 'happy' },
  { text: ["You went to the TOP. Was it cold? Was there an owl? Was it as big as a house? Bigger?"], when: R('moon'), once: true, priority: 4, emotion: 'surprised' },
  { text: ["One of the little lanterns round the crane lit up on its own. I didn't touch it.", "I touched it after. It was warm."], when: { any: [R('loam'), R('leaf'), R('stream'), R('grove')] } },

  // ── The village ─────────────────────────────────────────────────────────────
  { text: ["Juno's my nemesis. Nemesis means you'd fight a bear for them,", "but you'd also put a beetle in their boot."] },
  { text: ["Maribel gives me the burnt buns. Burnt ones are the best.", "She thinks I don't know she burns them on purpose."] },
  { text: ["Mum can count chimes with her eyes shut. Just from the noise. She can count me with her eyes shut too. Unfair."] },
  { text: ["Tobin made a bell for every goat. If I was a goat I'd want a Tobin bell."] },
  { text: ["Garrick fought a stone stag on floor fifty. It had a hundred antlers. He's got the knee to prove it."] },
  { text: ["Hale says 'no' like other people say 'hello'.", "He gave me a bit of iron once, though. For no reason. I keep it in my shoe."] },
  { text: ["Miss Farrow knows the name of every star. Some of them she made up. You're allowed, if you're a teacher."] },
  { text: ["Wren tells me off for frogs. Then she asks what the frog's called.", "You can't stay cross at somebody who asks that."] },
  { text: ["Bram sings to his goats. I heard. I'm not telling anyone. Except you. And Juno. That's all."] },
  { text: ["Anselm chased me off the duck pond with his hat. He's got a lot of hat. It's a big hat."] },
  { text: ["Sister Yew loses at chess and laughs. Grown-ups don't laugh at losing. She's a bit strange. I like her."] },
  { text: ["Nessa's the fastest person in the world. I raced her. She was carrying letters and she still won."] },
  { text: ["Fen's yak is called Butter and she isn't even yellow. Fen says names don't have to be true.", "That's my favourite rule."] },
  { text: ["Granny Posy gives me tea that's mostly honey. She says don't tell Madam Ysolde.", "Everybody's got secrets about tea."] },

  // ── Once: dares, schemes, secrets ───────────────────────────────────────────
  { text: ["Mistress Lark gave me a toad once. A real one. She said look after it.", "It ran away. She said that's what looking after is, sometimes."], when: H(2), once: true, priority: 1 },
  { text: ["Did you know Juno can't burp? I'm teaching her. For science."], once: true, priority: 1, emotion: 'happy' },
  { text: ["Riddle. What's bigger than the mountain and lighter than a feather?", "...Its shadow! Juno told me. I tell everyone like it's mine."], when: H(1), once: true, priority: 1 },
  { text: ["You can be in my gang. There's me and there's General. You're third. Third's good."], when: H(3), once: true, priority: 1, emotion: 'happy' },
  { text: ["Dare you to put your arm in the Kettle up to the elbow. It's FREEZING."], when: H(1), once: true, priority: 2, choices: [
    { text: "Roll up a sleeve.", reply: ["{e:surprised}You DID it! Your arm's purple! Best dare anyone's ever done!"], friendship: 20 },
    { text: "Not a chance.", reply: ["{e:sad}Chicken. Farm chicken. Bok."], friendship: -5 },
  ] },
  { text: ["Dare you to say 'Light kept' to Hale and see if he says it back."], when: H(2), once: true, priority: 2, choices: [
    { text: "Go and do it.", reply: ["{e:surprised}He SAID it! He said 'light kept'! He nearly smiled! I saw the nearly!"], friendship: 20 },
    { text: "You do it.", reply: ["...I'm saving my dare for a better day. A day when Hale's asleep."], friendship: 5 },
  ] },
  { text: ["If anybody asks who took a bun off Maribel's cart, it was a crow. A big crow. With my face."], when: H(1), once: true, priority: 2, choices: [
    { text: "Your secret's safe.", reply: ["You're all right. For a farmer. Don't look at my crumbs."], friendship: 15 },
    { text: "Tell her yourself.", reply: ["{e:sad}She'll be cross. ...Fine. I'll tell her. But I'm saying you made me."], friendship: 5, flag: 'pim.told_maribel' },
    { text: "I'm telling Odessa.", reply: ["{e:angry}TRAITOR! ...{e:sad}She'll find out anyway. Mum finds out everything."], friendship: -10 },
  ] },
  { text: ["I take chimes out of Maribel's jar. Not for me! To buy her presents.", "That's not stealing. It's backwards shopping."], when: H(4), once: true, priority: 2, choices: [
    { text: "It's still taking.", reply: ["{e:sad}...I know. I'll put them back. When I've got some. I'm putting a frog in for now."], friendship: 10 },
    { text: "That's quite sweet.", reply: ["{e:blush}Don't say sweet. Say clever. It's clever."], friendship: 10 },
  ] },
  { text: ["I'm going down the Stair tonight. Floor one. You won't tell Garrick. Will you?"], when: H(4), once: true, priority: 2, choices: [
    { text: "I'll come with you.", reply: ["{e:surprised}...Really? ...Maybe not tonight. Another day. When it's lighter down there."], friendship: 15 },
    { text: "Don't. It's dark down there.", reply: ["I KNOW it's dark. That's why I... {e:sad}Fine. Not tonight."], friendship: 10 },
    { text: "I'm telling Garrick.", reply: ["{e:angry}Snitch! ...He'll only give me a sweet and a scary story. Fine."], friendship: 0 },
  ] },
  { text: ["Juno caught the shiniest beetle ever and I want it. If I swap General for it, is that bad?"], when: H(3), once: true, priority: 2, choices: [
    { text: "General's your best frog.", reply: ["Yeah. He is. {e:happy}Juno can keep her stupid shiny beetle. It IS very shiny."], friendship: 15 },
    { text: "Ask the beetle first.", reply: ["Ask the... {e:surprised}that's what Juno would say. Are you on her side?"], friendship: 5 },
  ] },
  { text: ["Don't laugh. Can I walk with you to the first lantern on the Switchback? Then I'll run back."], when: { ...H(6), time: [1080, 1260] }, once: true, priority: 2, choices: [
    { text: "Grab my sleeve.", reply: ["{e:blush}I'm not grabbing it. I'm holding it so YOU don't get lost. Come on."], friendship: 25 },
    { text: "Not tonight, Pim.", reply: ["{e:sad}Fine. I'll run. I'm fast. I'm fastest in the dark."], friendship: -5 },
  ] },
  { text: ["Swap you a crow feather for a chime. Crows are clever. It's a clever feather."], once: true, priority: 2, choices: [
    { text: "Deal.", reply: ["{e:happy}Pleasure doing business. Fen says that. Then you shake. Shake."], friendship: 10 },
    { text: "Keep your feather.", reply: ["Your loss. This feather's going to be worth LOADS."], friendship: 0 },
  ] },
  { text: ["Mistress Lark paid me a chime to chase crows off her seedlings.", "I chased them slow. I like crows. She knew. She paid me anyway."], when: H(3), once: true, priority: 1 },
];

export default {
  id: ID,
  intro: [
    "Oi! You're the new farmer. Did you know there's a toad under your farm the size of a cart? True. I'm Pim.",
    "I'm going to give you a name. I haven't picked it. It'll be good. Or bad. Depends on you.",
  ],
  lines,
  gift: {
    love: [
      "{e:surprised}A {item}! For ME? I'm keeping this forever. Or till Tuesday. Forever-ish.",
      "This is the best {item} anyone's ever had. I'm showing Juno. She'll pretend she isn't jealous.",
      "{e:happy}A {item}. You actually get it. You're not like other grown-ups.",
      "{e:happy}This {item} goes in my museum. You don't know about my museum. Forget I said.",
    ],
    like: [
      "Oh, a {item}! Cheers. Not sharing it.",
      "A {item}? Good. I'll eat it, or keep it. I'll decide in a minute.",
      "Nice one. {item}s are all right.",
      "You're less boring than you look. Ta for the {item}.",
    ],
    neutral: [
      "A {item}. ...What's it do?",
      "Thanks. I'll find a use for it. Probably throwing.",
      "Huh. A {item}. Juno might want it. I'll trade it for something.",
      "Mum says say thank you. Thank you. What is it?",
    ],
    dislike: [
      "{e:sad}A {item}? That's a mum present.",
      "Ugh. A {item}. That's what you give someone you don't like.",
      "I'll give it to Maribel. She likes rubbish. I mean nice things.",
      "Is this a punishment? What did I do? I didn't do it.",
    ],
    hate: [
      "{e:angry}A {item}?! Did Mum put you up to this?",
      "{e:angry}No. NO. Take it back. It smells like being good.",
      "{e:angry}Worst present in the world. I'm telling Juno so she can be horrified too.",
      "{e:angry}I'm burying this {item} in Anselm's paddy. Don't look for it.",
    ],
    birthday: [
      "{e:happy}For my BIRTHDAY? You remembered! Nobody remembers except Mum and the frogs.",
      "A birthday present! Sit down, I'll tell you my whole life. It's long. It's mostly frogs.",
      "{e:happy}You're the best farmer in the valley. Today. Ask me again tomorrow.",
      "I'm going to open it slow. I can't. I've opened it.",
    ],
  },
} satisfies DialogueDef;
