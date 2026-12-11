/**
 * Elder Oriel Thane — talk lines. Owner: dialogue-b. Voice: docs/design/cast.md §Oriel (measured, formal, then punctures
 * himself; uses the old idioms properly; lowers his voice instead of raising it). Arc: the 1188 vote (Craft lantern)
 * moves from hints (bonds 3–5) to the telling (6+) to relief (rite.craft) to peace (rite.moon).
 * Priority ladder: see posy.ts header (0 general … 10 birthday).
 */
import type { Condition, DialogueDef } from '@/core/schema';
import { beats } from './_beats';

const ID = 'oriel';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const all = (...c: Condition[]): Condition => ({ all: c });
const S = (season: 'spring' | 'summer' | 'autumn' | 'winter', chance?: number): Condition => (chance ? { season, chance } : { season });
const HALL: Condition = { map: 'int.elder_hall' };
/** The player knows Oriel cast the 1188 vote: his 6-bond scene, the minutes found, or the Lanternfall confession. */
const KNOWS_1188: Condition = { any: [{ flag: 'oriel.told_1188' }, { flag: 'story.oriel_minutes' }, { flag: 'story.oriel_confessed' }] };

const def: DialogueDef = {
  id: ID,
  intro: [
    "Ah. You will be the Lark's grandchild. Oriel Thane, reeve of Kettlewick. I keep the Ledger, the keys and the peace.",
    "Mostly the keys. The peace keeps itself, except on Tuesdays, when Pim is let out early.",
    "{e:happy}Welcome to the mountain, {player}. Light kept? ...You answer 'light kept'. You'll learn. We all did.",
  ],
  lines: [
  ...beats('oriel'),
    // ── Tier 0–2 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Light kept, {player}? Good. The proper answer, said properly. You are already ahead of most of the council."], when: T0 },
    { text: ["If you need a permit for anything, come to the Hall. If you do not need a permit, come anyway. I get lonely."], when: T0 },
    { text: ["Your grandmother's farm has been on the Ledger as 'held' for a year. I am glad to strike the word out."], when: T0 },
    { text: ["Pat the old walls as you pass. The builders are in them. It is not superstition. It is manners."], when: T0 },
    { text: ["The square bench is for the old. You may sit if invited. Then you must hear a story. Those are the terms."], when: T0 },
    { text: ["I am told I am dignified. It is a trick of the hat. Without it, I am a tall man who worries."], when: T0, emotion: 'happy' },
    { text: ["Today I mediated a dispute over a hen that lays in the wrong garden. The hen has not accepted the ruling."], when: T0, emotion: 'happy' },
    { text: ["You'll hear the noon gong. Twelve strokes, struck by whichever child I catch first. They are getting faster."], when: H(0, 3) },

    // ── Tier 3–5 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Juno brought home a beetle the size of my thumb and named it after me.", "It is, she says, 'very slow and very grand'."], when: T1, emotion: 'happy' },
    { text: ["Sela writes from the lowland roads. Juno reads every letter twice and then asks me what was left out."], when: T1, emotion: 'sad' },
    { text: ["A reeve's work is mostly listening to people describe a fence. I have heard some very moving fences."], when: T1 },
    { text: ["Some years I think I would vote differently. Most years, I think I would vote the same. That is the trouble."], when: T1, emotion: 'sad' },
    { text: ["Ama grew sweet peas against the Hall wall. I water them. They come up thinner every year. So do I."], when: T1 },
    { text: ["You walk the Switchback like a local now. Head down on the climb, chin up on the turns. Good."], when: T1 },
    { text: ["Your grandmother was the only one who never blamed me. For anything. I have never known what to do with that."], when: T1 },

    // ── Tier 6–8 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["You know about the winter of 1188 now. Thank you for not being kind about it. Kindness I cannot carry."], when: all(T2, KNOWS_1188), emotion: 'sad' },
    { text: ["Forty families ate that winter. Amsel Tarrow's lantern went dark.", "Both are true. I keep both in the same pocket."], when: all(T2, KNOWS_1188) },
    { text: ["Corra Tarrow was seventeen and ready to keep it. I told her 'next year'. There never was one. In the end she left."], when: all(T2, KNOWS_1188), emotion: 'sad' },
    { text: ["Juno asked me today if I was ever wrong. I said yes. She said, 'Good, then you can be right later.' Ten."], when: T2, emotion: 'happy' },
    { text: ["I have started telling Juno the truth about her mother's letters. It is harder. She sleeps better."], when: all(T2, { chance: 0.6 }) },
    { text: ["Sit, {player}. You needn't talk. Ysolde says I sit in silence properly. I should like some company in it."], when: T2 },

    // ── Tier 9–10 ───────────────────────────────────────────────────────────────────────────────────
    { text: ["When I hand on the cord, I shall tell the council to ask you first. Then I shall tell them not to make you."], when: T3 },
    { text: ["Keeper of the Ninth Step. I say it to myself in the Hall when no one's listening. It sounds right again."], when: T3, emotion: 'happy' },
    { text: ["I used to dread the Ledger. Now I read it like a letter from a friend who has finally written back."], when: T3 },
    { text: ["If I am remembered at all, I hope it is as the reeve who was here when you came. That would be enough."], when: T3 },

    // ── Seasons ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Mistbloom. The Shrine Plum flowers first, about the fourth. The rest of the mountain waits to be told."], when: S('spring') },
    { text: ["Late frost until the middle of the month.", "The Ledger has nineteen ruined first sowings recorded. Be the twentieth? Don't."], when: { season: 'spring', day: [1, 18], chance: 0.25 }, priority: 1 },
    { text: ["Spring council. Three motions about ducks. One about Pim. Pim has also submitted a motion. About ducks."], when: S('spring'), emotion: 'happy' },
    { text: ["The river is loud with snowmelt. Children are forbidden the lower bank. The children have been informed. Ha."], when: S('spring') },
    { text: ["Planting time. The Ledger says the builders sowed by the frogs. When the paddies sing, the ground is warm."], when: S('spring') },
    { text: ["Highsun. Storms come off the Pass at three, an hour of noise, then gone. Plan your afternoons around them."], when: S('summer') },
    { text: ["Fireflies over the Kettle. In my youth we counted them for the dead. We still do. We just say it less."], when: S('summer') },
    { text: ["Summer is when the reeve hears complaints about the heat. I have no jurisdiction over the sun. I have checked."], when: S('summer'), emotion: 'happy' },
    { text: ["The herds have gone up to the High Shelf. Bram sent a goat down with a note. The goat ate the note."], when: S('summer') },
    { text: ["Paddies are full and shining. Anselm stands in his every evening like a heron in a hat. Admirable, in its way."], when: S('summer') },
    { text: ["Lanternfall. Clearest views of the year. From the Hall steps you can see Ostry's smoke. I try not to look."], when: S('autumn') },
    { text: ["Every chimney's smoke leans the same way in autumn. A village agreeing on something. Rare. I enjoy it."], when: S('autumn') },
    { text: ["Mend your walls before the frost. A bellied wall in autumn is a heap in spring.", "Stellan will tell you. At length."], when: S('autumn') },
    { text: ["Autumn is budget season. Odessa has a red pen. I have a sense of occasion. She usually wins."], when: S('autumn'), emotion: 'happy' },
    { text: ["Persimmons on bare branches. Ama used to say they were lanterns the trees lit for themselves."], when: S('autumn') },
    { text: ["Stillsnow. Ice in the Hushwell, snow in the Kettle.", "The high spring freezes a week before we see the first flake."], when: S('winter') },
    { text: ["In winter the Hall's stove is the warmest in the village. Strategic. Petitioners stay longer and argue less."], when: S('winter') },
    { text: ["Short days. Lune starts her round at four. I time my walk home to meet her at the bridge. Coincidence."], when: S('winter') },
    { text: ["Winter is when I read the old Ledger. Nine hundred years of weather, quarrels and who brought soup to whom."], when: S('winter') },
    { text: ["The year's names go on the list in winter. I write them in my best hand.", "It's the only thing I still do slowly on purpose."], when: all(S('winter', 0.3), H(3)), emotion: 'sad' },

    // ── Weather (Oriel reads it) ────────────────────────────────────────────────────────────────────
    { text: ["Mist. The crane can't see the Pass, so neither can I. Sister Yew says it's the Grandmother breathing out."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["In mist one speaks lower. Things said in mist go up to Hush, we say.", "I have said a great deal into mist. Hush is patient."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["Mist on the Tarn, rain by the noon gong.", "The Ledger agrees seven times in ten. The other three, it rains at one."], when: { weather: 'mist', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["The mist of 1171 lay eleven days. The ropeway snapped in the middle of it. Nobody saw it fall. We heard it."], when: all({ weather: 'mist', chance: 0.35 }, H(3)), priority: 3, emotion: 'sad' },
    { text: ["Rain. The crane faced the Pass all yesterday. I brought my washing in. Nobody else did. Leadership is lonely."], when: { weather: 'rain', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["On wet days I read the old records.", "Today: a complaint from 1066 about a neighbour's goat. Some things are eternal."], when: { weather: 'rain', chance: 0.35 }, priority: 3 },
    { text: ["A storm. Stay off the bridges until it passes. Oldbridge is older than it looks and it looks very old."], when: { weather: 'storm', chance: 0.35 }, priority: 3 },
    { text: ["Snow. I have taken refuge at the forge 'for official warmth'. Hale has not yet thrown me out. Officially."], when: { weather: 'snow', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Snow on the Ninefold Ring. Juno draws the nine-dot on each cap with her finger.", "Filled for lit. Ringed for dark."], when: { weather: 'snow', chance: 0.35 }, priority: 3 },
    { text: ["Wind. The crane is spinning like a weathervane that has heard gossip.", "If it goes all the way round, something lost is found."], when: { weather: 'wind', chance: 0.35 }, priority: 3 },
    { text: ["Clear sky, crane pointing east. Yew will call it luck. It is wind by evening. We are both usually right."], when: { weather: 'clear', chance: 0.3 }, priority: 3 },

    // ── Time and place ──────────────────────────────────────────────────────────────────────────────
    { text: ["Good morning. I have walked Juno to the school door.", "By coincidence. Every morning. A remarkable run of coincidence."], when: { time: [480, 600], dayOfWeek: [0, 1, 2, 3, 4], chance: 0.25 }, priority: 1, emotion: 'happy' },
    { text: ["Good dusk, {player}. Walk lit. ...That's the farewell, at this hour. Walk lit, and come back."], when: { time: [1080, 1560], chance: 0.25 }, priority: 1 },
    { text: ["Welcome to the Hall. Permits on the left, grievances on the right, chess in the corner. Grievances are busiest."], when: { ...HALL, chance: 0.15 }, priority: 2 },
    { text: ["This is the Ledger. Village copy. Every keeper, every lantern, every year.", "The last nine entries are all 'dark'."], when: { ...HALL, chance: 0.15, notFlag: 'rite.loam' }, priority: 2 },
    { text: ["The Ledger has a column for each lantern.", "Lately I've been writing in more of them. My hand is out of practice."], when: { ...HALL, flag: 'rite.loam', chance: 0.15 }, priority: 2, emotion: 'happy' },
    { text: ["Reading weather: watch the crane, the smoke and the swallows.", "If all three agree, believe them. They never agree."], when: { map: ['int.elder_hall', 'kettlewick'], chance: 0.15 }, priority: 2 },
    { text: ["High thin cloud in the morning, storm by afternoon.", "Low swallows over the Kettle, rain by dusk. Write that down."], when: { map: ['int.elder_hall', 'kettlewick'], chance: 0.15 }, priority: 2 },
    { text: ["Tuesday. Chess with Sister Yew. She plays to see what happens.", "I play not to lose. She is happier. I am winning."], when: { dayOfWeek: 1, time: [360, 720], chance: 0.3 }, priority: 2 },
    { text: ["Sunday. Budget with Odessa, chess with Stellan, tea with Posy.", "By evening I am poorer, beaten and scolded. Restful."], when: { dayOfWeek: 6, chance: 0.3 }, priority: 2, emotion: 'happy' },
    { text: ["Market day. Fen is on the Switchback with that patient yak.", "Fen has a face I almost know. I let it stay almost."], when: { dayOfWeek: [1, 5], chance: 0.3 }, priority: 2 },
    { text: ["Ysolde visits on Mondays. We sit for an hour and say perhaps nine words.", "It is the most restful hour of my week."], when: { dayOfWeek: 0, chance: 0.3 }, priority: 2 },

    // ── Festivals ───────────────────────────────────────────────────────────────────────────────────
    { text: ["First Flush tomorrow. I announce, Ysolde judges, Posy heckles, Pim cheats. The ancient order of things."], when: { season: 'spring', day: 12 }, priority: 8 },
    { text: ["A flag on every stem! I open with the old words, then step back before the picking starts. Elbows are sharp."], when: { season: 'spring', day: 13 }, priority: 9, emotion: 'happy' },
    { text: ["Mistblossom Viewing tomorrow.", "Draw a name from Yew's bowl and bring them something you meant to give in winter."], when: { season: 'spring', day: 25 }, priority: 8 },
    { text: ["She's breathing pink, {player}. At noon we fall quiet and watch the petals. Even Pim manages nine seconds."], when: { season: 'spring', day: 26 }, priority: 9 },
    { text: ["Paddy Splash tomorrow. I judge the rows. Every year someone splashes the reeve. Every year I am astonished."], when: { season: 'summer', day: 10 }, priority: 8, emotion: 'happy' },
    { text: ["Feet in, back bent, rows straight! I shall be standing well back. Not far enough. It's never far enough."], when: { season: 'summer', day: 11 }, priority: 9 },
    { text: ["Firefly Vigil tomorrow night. Lanterns hooded. Walk with someone. Count quietly. Say 'enough' if you'd rather."], when: { season: 'summer', day: 26 }, priority: 8 },
    { text: ["Walk soft. I count every year. I have never once told anyone my number. Ama knew it. That was enough."], when: { season: 'summer', day: 27 }, priority: 9, emotion: 'sad' },
    { text: ["Harvest Table tomorrow. Berto and I judge. Kindly. Every dish gets a comment, never a score. Mine are shorter."], when: { season: 'autumn', day: 13 }, priority: 8 },
    { text: ["For Oben, first. Then I taste forty dishes and find forty honest things to say. Some are very honest."], when: { season: 'autumn', day: 14 }, priority: 9, emotion: 'happy' },
    { text: ["Lanternfall tomorrow. I read the year's Ledger aloud on Lantern Bridge. This year there is something to read."], when: { season: 'autumn', day: 27, flag: 'rite.loam' }, priority: 8 },
    { text: ["Lanternfall tomorrow. I read the year's Ledger on the bridge.", "'Dark' nine times. I read it slowly. It deserves that."], when: { season: 'autumn', day: 27, notFlag: 'rite.loam' }, priority: 8, emotion: 'sad' },
    { text: ["Carry it down. Tell them we're here. ...I have something of my own to read tonight, {player}. Stand near."], when: all({ season: 'autumn', day: 28 }, H(6)), priority: 9 },
    { text: ["Carry it down. The river takes every lantern to the lowlands to say we're still up here. Some years I believe it."], when: all({ season: 'autumn', day: 28 }, H(0, 5)), priority: 9 },
    { text: ["Steam and Snow tomorrow. I am too old to sled and too proud to admit it. Expect me on the inn path at ten."], when: { season: 'winter', day: 11 }, priority: 8, emotion: 'happy' },
    { text: ["Steam and snow! I open the fair with two words. It is the shortest speech of my year. Everyone's favourite."], when: { season: 'winter', day: 12 }, priority: 9, emotion: 'happy' },
    { text: ["Long Night tomorrow. I speak the names. This year the first is Ottilie Lark.", "I've practised it. I can't get it steady."], when: { season: 'winter', day: 27, year: [1, 1] }, priority: 8, emotion: 'sad' },
    { text: ["Long Night tomorrow. The names, the flame, the round. I'll keep it short. I never do."], when: { season: 'winter', day: 27, year: 2 }, priority: 8 },
    { text: ["Light kept, {player}. Tonight every door in Kettlewick is lit.", "Nine for the nine. I'll say the names. Stay close."], when: { season: 'winter', day: 28 }, priority: 9 },

    // ── Birthday ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Seventy-two today, I'm told. Juno made a card.", "It says 'Happy Birthday Grandad, you are nearly a fossil'. Accurate."], when: { season: 'spring', day: 16 }, priority: 10, emotion: 'happy' },

    // ── The village ─────────────────────────────────────────────────────────────────────────────────
    { text: ["Juno wants to name a new insect. I've told her the Archive will record it.", "Dorian has prepared a very small drawer."], emotion: 'happy' },
    { text: ["Juno and Pim are enemies. Beetles against frogs.", "Each would walk into the river for the other. Don't tell them."] },
    { text: ["Stellan and I have played chess on Sundays for fifty years. He moves like he builds. Slowly, and permanently."] },
    { text: ["Posy Wick has scolded me for sixty years. If she stopped I'd go to Maren and ask what was wrong with me."], emotion: 'happy' },
    { text: ["Odessa says the lantern-oil budget is 'aspirational'. I take it as a compliment. She did not mean it as one."] },
    { text: ["Dorian found a misfiled minute book in the Archive and brought it to me shaking.", "I may have to give him a medal."] },
    { text: ["Garrick tells a tale of a badger big as a house. Every tale he tells is a lie except, I suspect, that one."] },
    { text: ["Sister Yew reads the morning weather at the crane.", "She has been wrong four times in twenty years. I keep count."], emotion: 'happy' },
    { text: ["Hale made the bell on my staff. Tobin made it ring properly. Neither will admit the other helped."] },
    { text: ["Linnet worries for the school. I worry for Linnet. The children worry about nothing at all, which is correct."] },
    { text: ["Lune lights the square for me every night.", "I have never once thanked her properly. I'll start tomorrow. I say that often."], when: H(3) },
    { text: ["Maren tells me to sit down more. I am the most seated man on the mountain. It is my main civic function."], emotion: 'happy' },

    // ── Lanterns (the Ledger column, year by year) ──────────────────────────────────────────────────
    { text: ["The Loam lantern. I wrote it in the Ledger last night: 'lit, by the keeper of the Ninth Step'.", "{e:happy}Eight years since anyone wrote 'lit' in that column. My pen hesitated. Then it didn't."], when: { flag: 'rite.loam' }, once: true, priority: 6 },
    { text: ["The Leaf, again. Thirteen years. Posy sat on her step all night with Hob and wouldn't come in. I sat with her.", "We didn't say anything. We didn't need to. You'll understand that better at seventy."], when: { flag: 'rite.leaf' }, once: true, priority: 6 },
    { text: ["The Stream lantern. Corwin Orlo kept it. He went down to Ostry in eighty. I'll write to him myself.", "{e:happy}On official paper. With the seal. He'll pretend it embarrasses him. He'll frame it."], when: { flag: 'rite.stream' }, once: true, priority: 6 },
    { text: ["The Grove. Twenty years dark.", "Hollis came to the Hall in her hat and said 'Good.' Then she stayed for tea. Unheard of."], when: { flag: 'rite.grove' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["The Hearth. Twenty-eight years. Steam over Steamrest. I watched it from the Hall steps with my hat in my hand.", "Berto sent down a note. Seven pages. I have read the first. I shall save the rest for winter."], when: { flag: 'rite.hearth' }, once: true, priority: 6 },
    { text: ["The Stone lantern. Garrick's. Thirty-three years.", "I've never seen him lost for a story. He was. For a whole hour."], when: { flag: 'rite.stone' }, once: true, priority: 6 },
    { text: ["The Herd. The first to go dark, in sixty-three.", "I was a young man on the council. I voted to let the Ambersides go.", "There was nothing else to vote. You'll forgive me if I sat a while in the Hall alone after."], when: { flag: 'rite.herd' }, once: true, priority: 6 },
    { text: ["{player}. The Craft lantern. Amsel's. My vote.", "{e:sad}I stood at the back of the grove and watched it bloom, and I have no words. A reeve, with no words.", "Thank you. That's all. That's the whole speech. Thank you."], when: all({ flag: 'rite.craft' }, KNOWS_1188), once: true, priority: 7, emotion: 'sad' },
    { text: ["The Ninth. The Moon. The last column of the Ledger.", "The keeper of the Ninth Step, lit. In my hand. In my lifetime.", "{e:happy}I was afraid I'd be the reeve of the dark years. I find I'm the reeve of the years after. A better title."], when: { flag: 'rite.moon' }, once: true, priority: 7, emotion: 'happy' },
    { text: ["Since the Craft lantern, I sleep through. Ama would laugh.", "'Took you sixteen years and a farmer to put it down.'"], when: all({ flag: 'rite.craft', chance: 0.5 }, H(5)), emotion: 'happy' },
    { text: ["The Night Market's back. I bought a paper lantern I don't need.", "I wanted to pay for one. It's been a long time."], when: { flag: 'rite.craft', chance: 0.4 } },
    { text: ["Each night the Ring has another light. I count them aloud now.", "Counting what's missing invited it to stay. Not any more."], when: { flag: ['rite.loam', 'rite.leaf', 'rite.stream'], chance: 0.4 } },

    // ── Once: confidences and stories ───────────────────────────────────────────────────────────────
    { text: ["I have beaten Yew at chess more than two hundred times. Last Tuesday she nearly won. Recklessly. Beautifully.", "{e:happy}I have not slept properly since. I'm told this is what she has felt for twenty years. Serves me right."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["The winter of 1188. Hungry. The stores were empty by Long Night. The council met in this Hall.", "Oil and paper for the Craft lantern, or grain for forty families. Three votes each way. Mine was the last."], when: all(H(6), KNOWS_1188, { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["I fed forty families that winter. I'd do it again.", "And I've never forgiven myself. Both. You may hold both. I do."], when: all(H(6), KNOWS_1188, { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Ama died in her garden. Fifteen years ago. Sweet peas. She'd just said 'Oriel, the ladder.' I went for it.", "{e:sad}When I came back she was sitting very still. I still go for the ladder, some mornings. Habit."], when: all(H(7), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["I once tried to abolish the noon gong. Too loud, I said.", "The children petitioned. Nine signatures. Eight were Pim."], when: all(H(1), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Your grandmother came to the Hall once a year to pay her lantern dues.", "There are no lantern dues. I never told her.", "{e:happy}I kept the chimes in a jar. They bought the oil for the square lamps the year Odessa said no. Don't tell Odessa."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Posy threw a teapot at me when I was twenty. I'd told her the tea was 'honest'. It was. I should have lied."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Juno's mother isn't coming home this year either.", "I've stopped saying 'soon'. I say 'I don't know, and I'm here.'", "{e:sad}Juno says that's better. Ten years old, and she's teaching the reeve."], when: all(H(8), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["When I was a boy the Herd lantern still burned. You could hear the wind-bell from the square on a still night.", "I didn't know it was rare. You never know which ordinary things are the last ones."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["I wrote you a permit. 'To cultivate the Ninth Step in the manner of the old keepers.' Official. Stamped.", "{e:blush}I added a line in small script at the bottom. Don't read it in front of me."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Fifty years ago I danced with Posy at Long Night and stepped on her foot nine times. She counted. Aloud."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["The reeve's cord is fraying. A Thane has worn it for three hundred years.", "I've been mending it with ordinary string.", "{e:happy}Nobody has noticed. That's either a comment on my sewing or on their eyesight."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1 },

    // ── Choices ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Indulge a reeve. A family wants to plant the ninth furrow. Do I allow it?"], when: { ...H(1), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Leave it for Brumble.", reply: ["{e:happy}The Ledger agrees with you. So, I suspect, does the toad."], friendship: 25 },
      { text: "It's their field.", reply: ["It is. And the field is the mountain's. Hm. I'll ask them to leave half a furrow. Diplomacy."], friendship: 10 },
    ] },
    { text: ["Juno wants to keep a moth in a jar by her bed. She says it glows. Should I make her let it go?"], when: { ...H(3), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Let her keep it.", reply: ["{e:happy}Yes. I think so too. I'll check it's fed. Moths eat — what do moths eat? I'll ask her."], friendship: 20 },
      { text: "Let it go by sunrise.", reply: ["The old rule. Hm. She'll be furious. She'll also listen, if it comes from you."], friendship: 15 },
    ] },
    { text: ["Odessa wants the square lamp oil cut by a third. Lune says it can't be done. Whose side are you on?"], when: { ...H(2), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Lune's. Keep the lights.", reply: ["{e:happy}So say I. We'll lose. But beautifully, and with the lamps lit."], friendship: 20 },
      { text: "Odessa's. Fix the roof.", reply: ["{e:surprised}Treason. Sensible treason. I'll tell her you said so; she'll give you a discount."], friendship: 15 },
      { text: "I'd rather not say.", reply: ["You'd make a fine reeve. That's the first thing we learn."], friendship: 10 },
    ] },
    { text: ["Tell me honestly. Should I tell Juno her mother may never come back up the mountain?"], when: { ...H(6), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Yes. Gently. Together.", reply: ["{e:sad}Together. Yes. Will you be there? She trusts you. More than my 'soon'."], friendship: 30 },
      { text: "Not yet.", reply: ["Not yet. I've said that for three years. I think 'not yet' has worn out. Thank you."], friendship: 10 },
    ] },
    { text: ["Before you go. Do you think a man can be forgiven for a thing he would do again?"], when: { ...H(7), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Yes. You fed people.", reply: ["{e:sad}...I did. I did do that. Thank you, {player}. I'll try to hear it the way you said it."], friendship: 30 },
      { text: "Only if he relights it.", reply: ["Then I'm in your debt twice over. You're doing the relighting. I'm only doing the forgiving."], friendship: 20 },
    ] },
  ],
  gift: {
    love: [
      "{e:surprised}{item}. Thank you. I shall write it in the Ledger, under 'kindnesses'. A short column.",
      "{e:happy}{item}! I accept with both hands, as is proper. And gladly, which is not required.",
      "{e:happy}Oh, {item}. Ama would have liked you. That's the highest thing I can say. I'll say it again: thank you.",
      "{e:surprised}{item}? For an old reeve? I'll take it straight to the Hall and look at it between permits.",
    ],
    like: [
      "{e:happy}{item}. Most kind. I refuse once, as is proper. ...There. Now I accept.",
      "{item}. Thank you, {player}. I'll find a good shelf. The Hall has many shelves and few good things.",
      "{e:happy}How thoughtful. {item}. Juno will want to inspect it. She inspects everything.",
      "{item}! A pleasant surprise. My week has been mostly fences.",
    ],
    neutral: [
      "{item}. Thank you. I shall find it a purpose. The Hall finds purposes for everything eventually.",
      "Ah. {item}. Kind of you to think of an old man.",
      "{item}. Hm. I accept, with both hands. As one does.",
      "Thank you for the {item}. I'll put it with the other things people give me. It's a growing collection.",
    ],
    dislike: [
      "{e:sad}{item}. Hm. As reeve, I must thank you. As a man, I'm not sure what to do with it.",
      "{item}. That's... a bold choice. I respect boldness. In others.",
      "{e:sad}Ah. {item}. Juno will like it. That's the kindest thing I can find to say.",
      "{item}. Thank you. I'll keep it in the Hall, in the drawer for things that need a second opinion.",
    ],
    hate: [
      "{e:angry}{item}. {player}. I'll pretend I didn't see that. Take it back where it came from. Quietly.",
      "{e:angry}No. Not {item}. Not in the Hall. Not anywhere near me, if you'd be so kind.",
      "{e:angry}{item}? I've signed permits for goats with better judgement. That isn't a compliment to the goats.",
      "{e:angry}I'm lowering my voice, {player}. You know what that means. Take the {item} away.",
    ],
    birthday: [
      "{e:surprised}My birthday. You remembered. Even the Ledger forgets, and it remembers everything.",
      "{e:happy}A birthday gift! At seventy-odd one stops expecting them. One never stops liking them.",
      "{e:happy}Ah. Juno told you, didn't she? She tells everyone. I'm glad she does.",
      "{e:surprised}For my birthday? Then I refuse once — properly — and accept twice. Thank you.",
    ],
  },
};

export default def;
