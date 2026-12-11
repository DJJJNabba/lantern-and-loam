/**
 * Bram Calloway — goatherd of High Pasture. Owner: dialogue-c.
 * Voice: speech comes slowly, short and plain; at most one gentle hesitation ("I— ") per box, never as a joke.
 * Songs never trip: lyrics are set in {c:amber} and run fluent, funny and brave. Animal-care hints throughout.
 * Forty goats and nine shaggy cattle, all named (Marigold, the General, Thistle, Nettle, Dumpling, Old Brass…;
 * cattle Oatcake, Heather, Rook…). Fears crowds; wants to sing at Lanternfall.
 * Priorities: 0 everyday · 1 weather and one-time confidences · 2 one-time choices · 4 lantern news · 5 festival · 6 birthday.
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import type { Season, Weather } from '@/core/types';
import { beats } from './_beats';

const ID = 'bram';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const S = (season: Season): Condition => ({ season });
const W = (...weather: Weather[]): Condition => ({ weather });
const D = (season: Season, day: number): Condition => ({ season, day });
const R = (rite: string): Condition => ({ flag: `rite.${rite}` });

const lines: DialogueLine[] = [
  ...beats('bram'),
  // ── Bonds 0–2 ───────────────────────────────────────────────────────────────
  { text: ["Oh. Hello. ...Marigold saw you first. She always does."], when: T0 },
  { text: ["Mind the gate. Latch it twice. Nettle can do once."], when: T0 },
  { text: ["You— you've come a long way up. Sit, if you like. The rock's warm."], when: T0 },
  { text: ["That's Thistle. She bites. Only coats. Not people. Mostly."], when: T0 },
  { text: ["Wind's up here all the time. You get used to it. Or you get a hat."], when: T0 },
  { text: ["Goats are easy. People are— harder. Goats tell you what they want."], when: T0 },
  { text: ["Hello. ...Sorry. I'm not good at the next bit. The goats are good at it."], when: T0 },

  // ── Bonds 3–5 ───────────────────────────────────────────────────────────────
  { text: ["Forty goats. Nine cattle. I know all the names. I— I could tell you. It takes a while."], when: T1, emotion: 'happy' },
  { text: ["Crowds. Everyone looking. My throat closes. Up here it opens. Funny, that."], when: T1, emotion: 'sad' },
  { text: ["My mum and dad went down to the lowlands. Their knees. I stayed. Someone had to know the goats."], when: T1 },
  { text: ["The General had Anselm's hat off his head again. Straw's a treat. Anselm is not a treat to the General. Or is."], when: T1, emotion: 'happy' },
  { text: ["You talk to your animals? Good. They listen. Even when you're talking nonsense. Especially then."], when: T1 },
  { text: ["Some evenings I— I sing. To the goats. Don't tell anybody. Please."], when: T1, emotion: 'blush' },

  // ── Bonds 6–8 ───────────────────────────────────────────────────────────────
  { text: ["I've a book. Songs. One for every person in the village. I can't sing them to the people. Just to the goats."], when: T2, emotion: 'blush' },
  { text: ["{c:amber}Oh the rain came down on the Kettle bend, and Maribel's buns came out again—{/c}", "...That's hers. It goes on."], when: T2, emotion: 'happy' },
  { text: ["Lowland buyers come for the cattle sometimes. They talk fast. I nod. I— I hate the nodding."], when: T2, emotion: 'sad' },
  { text: ["I'd like to sing at Lanternfall. On the bridge. With— everyone.", "...Saying it out loud is the first step. That's one."], when: T2 },
  { text: ["You're easy to talk to. I don't know why. You don't fill the quiet. You let it sit."], when: T2 },

  // ── Bonds 9–10 ──────────────────────────────────────────────────────────────
  { text: ["{c:amber}The road comes up from the Ninth Step's door, and the farmer climbs it, as before—{/c}", "...Yours. Started it in spring. It's got more verses now. You keep giving me new ones."], when: T3, emotion: 'happy' },
  { text: ["I talked to Odessa for five minutes yesterday. No stopping.", "She said 'you're chatty today'. I laughed all the way home."], when: T3, emotion: 'happy' },
  { text: ["If I sing in front of them all, will you stand there? Just there. Where I can see your boots."], when: T3, emotion: 'blush' },
  { text: ["You're my friend. I— I wanted to say it plain. Not in a song. There. Said."], when: T3, emotion: 'blush' },

  // ── Animals and affection (hints) ───────────────────────────────────────────
  { text: ["Talk to your animals every day. A word, a scratch. They remember. A happy goat gives better milk."], when: H(0) },
  { text: ["Let them out on fine days. Grass is better than any trough. Bring them in before dark. Before storms."], when: H(0) },
  { text: ["Winter, the grass sleeps. Hay in the trough every day. Every day. They won't ask twice."], when: H(1) },
  { text: ["A chicken's fine with a coop and a kind word. A cow wants room. A goat wants a rock to stand on."], when: H(1) },
  { text: ["Brush them. Goats like the neck. Cattle like behind the ears. Everyone likes behind the ears."], when: H(2) },
  { text: ["If an animal's off its feed, sit with it. Just sit. Half the time that's the cure."], when: H(3) },
  { text: ["The counter's open mornings. Till one. Closed Sundays. The goats have Sundays too."], when: H(0) },
  { text: ["Hang a bell on your lead animal. Tuft counts them by ear. Old courtesy. Tobin makes good bells."], when: H(2) },

  // ── Seasons ─────────────────────────────────────────────────────────────────
  { text: ["Kids born this week. Three. Wobbly. One's called— I haven't decided. You could."], when: S('spring'), emotion: 'happy' },
  { text: ["We don't graze the upper meadow in spring. The flowers need to seed. Old promise. I keep it."], when: S('spring') },
  { text: ["Terrace violets on the slope. The goats eat them. I let them. Purple milk. No. Not really."], when: S('spring') },
  { text: ["Mud season. Every hoof's a boot. Every boot's a bucket."], when: S('spring') },
  { text: ["Summer. The herd goes up to the high slope. I follow. Up there it's just us and the sky."], when: S('summer') },
  { text: ["Skybell lilies on the pasture. Summer only. The cattle won't eat them. Too pretty, maybe."], when: S('summer') },
  { text: ["Hillbramble berries by the wall. Goats like them more than I do. I let them win."], when: S('summer') },
  { text: ["Shearing's done. Wool everywhere. In my beard. In my tea. Probably in my songs."], when: S('summer') },
  { text: ["Autumn coats are coming in. Shaggy. The cattle look like haystacks with opinions."], when: S('autumn') },
  { text: ["Thornhips on the high ground. Autumn into winter. Sour. Good in tea. Good for colds."], when: S('autumn') },
  { text: ["Goatsthyme's still up on the slope. Smell your hands after. That's the pasture smell."], when: S('autumn') },
  { text: ["The wind turns cold in Lanternfall. The goats move closer together. So do I. To the stove."], when: S('autumn') },
  { text: ["Winter. Hay, water, hay. Brush the frost off their backs. They like that."], when: S('winter') },
  { text: ["Snowroot under the pasture snow. Dig near the rocks. Goats find it first. Follow a goat."], when: S('winter') },
  { text: ["I sing by the hearth in winter. The goats come to the door to listen. Their breath steams in."], when: S('winter') },
  { text: ["Butter tea. Goat butter, black tea, salt. Winter up here. You'll want a cup. You'll want two."], when: S('winter') },

  { text: ["Spring kids climb before they walk. They fall off the hut roof. They're fine. I'm not."], when: S('spring') },
  { text: ["Summer, I sing on the porch till nine. Long light. The goats stay up. Terrible for bedtimes."], when: S('summer') },
  { text: ["Chestnuts roasting on the hut stove. The goats come to the door for the smell. They don't even like chestnuts."], when: S('autumn') },
  { text: ["Frost on the goats' beards. They look like old men. Old Brass looks like Stellan. Don't tell either."], when: S('winter') },
  // ── Weather ─────────────────────────────────────────────────────────────────
  { text: ["Wind day. Marigold's behind the hut with her back to everyone.", "I brought a carrot. Now she sulks with a carrot."], when: W('wind'), priority: 1 },
  { text: ["Rain. Everyone's inside. The hut smells of wet goat. Best smell. Don't tell anyone."], when: W('rain'), priority: 1 },
  { text: ["Storm. Keep them in. Shut the doors. Sing to them if they're frightened. It works. Even badly."], when: W('storm'), priority: 1 },
  { text: ["Mist. The goats all face the same way. Out at the edge.", "Something's there. I count forty. Then again. Then again."], when: W('mist'), priority: 1 },
  { text: ["On mist evenings my song comes back off the cliff twice. The second time's different. Lower. I don't mind."], when: W('mist'), priority: 1 },
  { text: ["Snow. The cattle stand in a ring with the calves inside. Nobody taught them. They just know."], when: W('snow'), priority: 1 },

  // ── Places ──────────────────────────────────────────────────────────────────
  { text: ["Milking. Hold the pail still. No— still. There. Old Brass is shy of new hands."], when: { map: 'high_pasture', time: [360, 510] } },
  { text: ["Counter's open. Feed, hay, animals. I— I'll give you a fair price. I can't do the other kind."], when: { map: 'int.pasture_hut', time: [510, 780] } },
  { text: ["Wildflower slope. They eat the clover first and the flowers last. Like pudding."], when: { map: 'high_pasture', time: [780, 900] } },
  { text: ["The singing rock. ...You heard. Didn't you. It's all right. I'll— I'll finish the verse. Don't look."], when: { map: 'high_pasture', time: [900, 990], ...H(3) } },
  { text: ["Bringing them in. Count with me. One, two... forty. Forty. Good."], when: { map: 'high_pasture', time: [1080, 1200] } },
  { text: ["Porch. Evening. Lamps coming on down in the village. I sing till the last one. Then bed."], when: { map: 'high_pasture', time: [1200, 1320] } },
  { text: ["Sunday. I sit by the river. Village sounds. I listen. I don't— join in. Not yet."], when: { map: 'kettlewick', dayOfWeek: 6 } },
  { text: ["Pantry. Salt, flour, thread. Odessa writes it down before I say it. Saves us both."], when: { map: 'int.pantry' } },
  { text: ["Friday. Stargazers. I made stew. Dorian burnt his tongue. Again. He blew on it this time. Progress."], when: { map: 'high_pasture', dayOfWeek: 4, time: [1140, 1440] } },
  { text: ["Cheese shelf. Turn them every day. Like goats. Like— anyone. Everyone wants turning."], when: { map: 'int.pasture_hut', time: [780, 1080] } },

  // ── Festivals ───────────────────────────────────────────────────────────────
  { text: ["First Flush. Lots of people. I'll— I'll sell kids at the edge. Near the tea, not in it."], when: D('spring', 13), priority: 5 },
  { text: ["The Viewing. I sit at the back of the blossom.", "Petals land on the goats. They eat them. It's a festival for them too."], when: D('spring', 26), priority: 5 },
  { text: ["Paddy Splash. I bring the cheese. Anselm brings the ducks. It's a trade. It's been a trade for years."], when: D('summer', 11), priority: 5 },
  { text: ["Firefly Vigil. No talking. My favourite festival. Everyone's as quiet as me for one night."], when: D('summer', 27), priority: 5, emotion: 'happy' },
  { text: ["Harvest Table. I brought cheese in nine kinds. Anselm brought rice in nine kinds. It's not a contest. It is."], when: D('autumn', 14), priority: 5 },
  { text: ["Lanternfall tomorrow. I keep— practising. On the rock. Into the wind. The wind doesn't clap. Good."], when: { ...D('autumn', 27), ...H(4) }, priority: 5, emotion: 'sad' },
  { text: ["Tonight's Lanternfall. My hands are shaking. Look. ...If I sing, stand where I can see your boots."], when: { ...D('autumn', 28), ...H(6) }, priority: 6, emotion: 'blush' },
  { text: ["Lanternfall. All the lanterns on the water. I'll watch from the end of the bridge. It's quieter there."], when: D('autumn', 28), priority: 5 },
  { text: ["Steam and Snow. I bring the goats down for the children to pat.", "The goats like the fuss. I like the goats liking it."], when: D('winter', 12), priority: 5 },
  { text: ["Long Night. Everyone carries a flame. I carry two. One for my mum and dad. They'll see it. Maybe."], when: D('winter', 28), priority: 5 },
  { text: ["Birthday. Nessa brought a bun up. She runs it up still warm. Every year. I— don't know how."], when: D('summer', 14), priority: 6, emotion: 'happy' },

  // ── The lanterns ────────────────────────────────────────────────────────────
  { text: ["Your soil woke. I could smell it on the wind up here. Like after rain, but warm."], when: R('loam'), once: true, priority: 4 },
  { text: ["Wind dropped dead. Every goat looked up at the Knuckle. A bell rang up there. No one rang it.", "Then the cloud tore open. Over the upper meadow. Sun on it. I haven't seen it since I was small."], when: R('herd'), once: true, priority: 4, emotion: 'surprised' },
  { text: ["Upper meadow's open again. I'll take the herd up in summer. Not in spring. Never in spring. Tuft's flowers."], when: R('herd'), once: true, priority: 3 },
  { text: ["Since the serow woke, the kids are born strong. Every one. I— I cried at the last one. It's allowed."], when: { ...R('herd'), ...H(2) } },
  { text: ["Steam from Steamrest, you can see it from here. And bees. Bees on the clover. Oben's, Nessa says."], when: R('hearth'), once: true, priority: 4 },
  { text: ["Herons over the pasture. Going up to the tarn. Haven't seen them fly up here in years."], when: R('stream'), once: true, priority: 4 },
  { text: ["Moths round the porch lamp. Hundreds. They— they sat still while I sang. Whole song. Then left."], when: R('craft'), once: true, priority: 4 },
  { text: ["Cloudgate's lit. Look up. The goats are all facing it. They've been facing it since dawn."], when: R('moon'), once: true, priority: 4 },
  { text: ["Wind's honest now. Comes when it's going to come. Not sideways out of nothing. The herd's calmer for it."], when: { any: [R('herd'), R('grove'), R('leaf')] } },

  // ── The village ─────────────────────────────────────────────────────────────
  { text: ["Anselm comes up Thursdays and tells me everything.", "All of it. I fill his cup. He fills the evening. Fair trade."] },
  { text: ["Pim's gentle with goats. Gentlest hands on the mountain. Nobody believes me. Watch him with Thistle."] },
  { text: ["Linnet gives me a star name every Friday. I give her a goat name. She's winning. There's more stars."] },
  { text: ["Tobin tuned every goat bell up here himself. Forty notes. Marigold's is flat. On purpose. It suits her."] },
  { text: ["Nessa leaves the post and the news and goes, all in one breath. Best part of my morning. I— never say so."] },
  { text: ["Juno counted the moths on my porch. Forty-one.", "She wrote it down. I sang while she counted. She said it helped."] },
  { text: ["Dorian sits on the stargazing rock in three coats. Asks the names of goats. Writes them down. Nice man."] },
  { text: ["Garrick tells me I've a voice like a delver's horn. I don't know what that sounds like. He says good."] },
  { text: ["Hollis came up for the General once. He'd eaten her hat. She didn't shout. She looked. Worse than shouting."] },
  { text: ["Lune's lamps come on down there just as I finish my song. Every evening. Funny. Good timing, the lamplighter."] },

  // ── Once ────────────────────────────────────────────────────────────────────
  { text: ["Do you want to hear the names? All forty? ...It's long."], when: H(1), once: true, priority: 2, choices: [
    { text: "All forty. Go on.", reply: ["Marigold. Thistle. Nettle. Dumpling. Old Brass. The General...", "{e:happy}...Thirty-nine, Plum. Forty— this one. I'll name her after you. She's a troublemaker."], friendship: 25 },
    { text: "Just your favourite.", reply: ["Marigold. Don't tell the others. They'd sulk. Marigold already sulks enough for all of them."], friendship: 10 },
  ] },
  { text: ["You came up the path while I was— singing. On the porch. You heard."], when: H(3), once: true, priority: 2, choices: [
    { text: "Go on. Please.", reply: ["{e:blush}...Turn round, then. Face the village. ...All right.", "{c:amber}The lamps go on at the bottom of the hill, and the goats lie down, and the wind goes still—{/c}"], friendship: 25 },
    { text: "I didn't hear a thing.", reply: ["{e:happy}...Thank you. That's kind. You heard. But thank you."], friendship: 15 },
  ] },
  { text: ["A kid got her head stuck in the fence. I got her out.", "She did it again straight off. Goats. ...That's the joke."], when: H(2), once: true, priority: 1, emotion: 'happy' },
  { text: ["Would you— hold her? The new kid. Under the chest. And the back legs. There. She's quiet. She likes you."], when: { ...H(4), season: 'spring' }, once: true, priority: 1, emotion: 'happy' },
  { text: ["A lowland buyer wants Oatcake. My best cow. Good price. Bad man. I— don't know how to say no."], when: H(5), once: true, priority: 2, choices: [
    { text: "Just say no. I'll stand with you.", reply: ["{e:surprised}With me. ...All right. No. No. I can say it to a goat. I'll practise on Thistle."], friendship: 25 },
    { text: "Ask Odessa to deal with him.", reply: ["Odessa. Yes. She'd eat him. Nicely. Then sell him a pickle. Good. Thank you."], friendship: 15 },
  ] },
  { text: ["{c:amber}Oh the General, the General, he ate a hat, he ate a coat, he ate the bell-rope off the boat—{/c}", "...There's no boat. He'd eat it if there was."], when: H(4), once: true, priority: 1, emotion: 'happy' },
  { text: ["Your grandmother came up every spring for a kid. Never bought one.", "Just held it. Then gave it back. Said 'next year'.", "She paid me in seedlings. My window box is hers still."], when: H(3), once: true, priority: 1 },
  { text: ["Linnet asked if I'd come to lessons. To write my songs down. Letters. I— should I?"], when: H(6), once: true, priority: 2, choices: [
    { text: "Yes. Your songs deserve paper.", reply: ["Paper. ...Then they'd stay. Even when I'm not singing them. {e:happy}All right. Sunday. I'll go."], friendship: 25, flag: 'bram.lessons' },
    { text: "Only if you want to.", reply: ["I want to. I'm scared to. Both. Linnet says that's what a pupil is."], friendship: 15 },
  ] },
  { text: ["Sunday lesson. I wrote 'goat'. Then 'General'. Then the whole first line of his song.", "{e:happy}Linnet pinned it on the wall. A song on a wall. It stays there when I go home."], when: { ...H(6), flag: 'bram.lessons' }, once: true, priority: 1, emotion: 'happy' },
  { text: ["Tobin's made Marigold a new bell. He asked— bright or deep?"], when: H(2), once: true, priority: 2, choices: [
    { text: "Bright.", reply: ["Bright. Yes. She'd like to be heard. She likes— attention."], friendship: 15 },
    { text: "Deep.", reply: ["Deep. Like a big goat. She thinks she's a big goat. She'll love it."], friendship: 15 },
  ] },
];

export default {
  id: ID,
  intro: [
    "Oh. Hello. You're— the new farmer. From the bottom. I'm Bram. These are the goats.",
    "They saw you coming an hour ago. They're not shy. I'm the shy one.",
  ],
  lines,
  gift: {
    love: [
      "{e:happy}Oh. A {item}. For me? I— thank you. Thank you.",
      "{e:happy}A {item}. I'm going to write a verse about this. You'll be in it.",
      "{e:blush}You remembered I like these. Nobody... Thank you. Really.",
      "{e:happy}Marigold, look. Look what I got. ...She's jealous. Good.",
    ],
    like: [
      "A {item}. Kind of you. Thank you.",
      "Oh, good. I'll share it with the goats. Not all of it.",
      "Thank you. This is— nice. Very nice.",
      "A {item}. I like that. I'll use it tonight.",
    ],
    neutral: [
      "Oh. A {item}. Thank you.",
      "Thank you. I'll find a place for it. Somewhere the goats can't.",
      "That's kind. Thank you.",
      "Hm. A {item}. ...Thank you.",
    ],
    dislike: [
      "Oh. Fish. The smell gets in the goats. They— won't forgive me. Sorry.",
      "That's loud. I— thank you. I'll keep it somewhere quiet.",
      "{e:sad}Hm. Not for me. Sorry. Thank you for thinking.",
      "Skewer food. The festival kind. I— can't. Sorry.",
    ],
    hate: [
      "{e:sad}That's... that's goat. Please. Take it away. Please.",
      "{e:angry}Thorny weeds. In the fleece. Weeks to comb out. No.",
      "{e:sad}Fireworks. The herd would run off the cliff. No. Please, no.",
      "{e:sad}I— I can't take this. I'm sorry. I can't.",
    ],
    birthday: [
      "{e:surprised}For my birthday? You knew. I— thank you.",
      "{e:happy}A birthday present. I'm going to sing tonight. A bit louder than usual.",
      "{e:blush}You came all the way up. On my birthday. That's the present. This too. Thank you.",
      "{e:happy}The goats are wearing ribbons. Nessa did that. Now this. Best birthday.",
    ],
  },
} satisfies DialogueDef;
