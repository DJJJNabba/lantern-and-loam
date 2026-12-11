/**
 * Stellan Brandt — talk lines. Owner: dialogue-b. Voice: docs/design/cast.md §Stellan (pronouncements; judges
 * everything as a wall — footings, courses, cap-stones; names stones like people; long anecdotes that arrive somewhere
 * unexpectedly moving). Teaches walls and water through talk.
 * Priority ladder: see posy.ts header (0 general … 10 birthday).
 */
import type { Condition, DialogueDef } from '@/core/schema';
import { beats } from './_beats';

const ID = 'stellan';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const all = (...c: Condition[]): Condition => ({ all: c });
const S = (season: 'spring' | 'summer' | 'autumn' | 'winter', chance?: number): Condition => (chance ? { season, chance } : { season });
const SQUARE: Condition = { map: 'kettlewick' };

const def: DialogueDef = {
  id: ID,
  intro: [
    "Ah. New stone in the wall. Stand still. Let me look. ...Broad base. Leans into the hill. You'll do.",
    "Stellan Brandt. Master mason, retired. I laid the drains under your feet and your grandmother's chimney.",
    "{e:happy}Sit. The bench is for the old, but you're invited. Price of a seat: one story. Mine.",
  ],
  lines: [
  ...beats('stellan'),
    // ── Tier 0–2 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Morning. Good footings on you today. Cap-stone's crooked. That's your hat. Straighten it."], when: T0 },
    { text: ["Pat the walls as you pass. Old hands in them.", "Kicking a wall is the worst manners there are. I've seen it once."], when: T0 },
    { text: ["A wall's a conversation between stones. Each one touches three others.", "Nobody talks to just one. Like a village."], when: T0 },
    { text: ["Retired, they say. I prefer 'unpaid foreman'. The village prefers 'Stellan, please'."], when: T0, emotion: 'happy' },
    { text: ["Every terrace drinks from the one above and waters the one below.", "Your farm's at the bottom. You drink last. Drink well."], when: T0 },
    { text: ["That's Old Mabbet, that stone by the well. Been there since before the village. Say good morning. He likes it."], when: T0 },
    { text: ["One over two, two over one. Never let a joint run straight up through two courses.", "Masons' rule. Also, be fair."], when: T0 },
    { text: ["Your middle-step walls are bellied. Saw from the Switchback.", "A belly's a wall clearing its throat. Listen to it."], when: H(0, 3) },

    // ── Tier 3–5 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Batter. A hand's width back for every arm's length up. A wall that leans into the hill is a wall that stays."], when: T1 },
    { text: ["Big stones at the foot. Footers. Long ones set deep every so often.", "Throughs. Small stuff packed behind. Hearting."], when: T1 },
    { text: ["Copes on top. Flat. Heavy. Choosing a good cope takes a lifetime of looking. I've had one. I'm still looking."], when: T1 },
    { text: ["Dry wall, no mortar. Water goes through it. That's why it stands. A wall that holds water bursts. Like a man."], when: T1 },
    { text: ["Ilka laid a course yesterday I couldn't fault. I tried.", "Took me an hour. Found nothing. Went home very proud and sulky."], when: T1, emotion: 'happy' },
    { text: ["My hand shakes. You've seen. It's not the cold. It's the years. They've got into the mortar of me."], when: T1, emotion: 'sad' },
    { text: ["Britt's roses. I water them every day. Ilka says too much. Roses are very ungrateful for a man's devotion."], when: T1, emotion: 'happy' },

    // ── Tier 6–8 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Ilka takes my arm on the stairs and talks about timber so I won't notice.", "{e:sad}I notice. I talk about timber back. That's how we carry each other."], when: T2, emotion: 'sad' },
    { text: ["Promise me something. Don't let Ilka give up her work to look after me.", "She'll listen to you. Never to me. Proud of her."], when: T2 },
    { text: ["There's a stone at the shrine that isn't what it says it is. I know. I made it.", "{e:sad}That's all for today. That's more than I've said in fifty years."], when: T2, emotion: 'sad' },
    { text: ["Dorian reads my stone on Wednesdays. Calls it 'primary'.", "If only he knew how primary. I'll tell him. Next week. Every week."], when: T2 },
    { text: ["You sit on this bench like you were born to it. That's a compliment.", "Only the old sit here, and the ones who'll be old."], when: T2, emotion: 'happy' },
    { text: ["When my hands went, I thought I'd gone. Turns out I'd only moved. Bench instead of wall. Different courses."], when: T2 },

    // ── Tier 9–10 ───────────────────────────────────────────────────────────────────────────────────
    { text: ["Ilka's mark in a cap-stone on your upper wall.", "My hand on the chisel with hers. One tap. Steady. I'll take that to the end."], when: T3, emotion: 'happy' },
    { text: ["You're a good wall, {player}. Wide at the base. Leaning in. Hearting packed. I've judged a thousand. Top ten."], when: T3, emotion: 'happy' },
    { text: ["When I go, put me in the square bench. Not literally. ...Well. A little literally. A chip of me. Ilka knows."], when: T3 },
    { text: ["Every bench was a wall once. And every old man was a young one with a chisel.", "Sit. I'll tell you about the young one."], when: T3 },

    // ── Seasons ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Spring. Frost heave pushes stones out of walls.", "Walk your terraces after the thaw. Push 'em back before they go."], when: S('spring') },
    { text: ["Snowmelt. Watch where it runs on your farm. That's where the builders cut notches. Clear the notches."], when: S('spring') },
    { text: ["Britt's roses budding. I've watered them. Twice. Ilka's watered them. Once. I watered them again to be safe."], when: S('spring'), emotion: 'happy' },
    { text: ["Blossom on the Shrine Plum. I'll sleep under it at the Viewing. Tradition. Mine. Since 1170."], when: S('spring') },
    { text: ["Wet spring. Good for paddies. Bad for walls. A wet wall is a heavy wall. Heavy walls have opinions."], when: S('spring') },
    { text: ["Summer. Stone's warm. Sit on it. Best seat in the world, a warm wall at evening. Better than any chair."], when: S('summer') },
    { text: ["Flumes for summer. Split bamboo, forked stakes, downhill all the way. A flume with one crack is a dry field."], when: S('summer') },
    { text: ["Storm. Watch the square drains. Not one puddle. Forty-one years. I come out in storms just to watch them work."], when: S('summer'), emotion: 'happy' },
    { text: ["Heat makes stone grow. Not much. A whisker. That's why the builders left gaps. Room to breathe."], when: S('summer') },
    { text: ["Noodles at noon on Maribel's stool. She gives me the soft ones. My teeth and I are grateful."], when: S('summer') },
    { text: ["Autumn. Mending season. Every village wall gets looked at before frost. I look. Ilka mends. I tell her how."], when: S('autumn'), emotion: 'happy' },
    { text: ["Leaves in the drains. Clear them or the drains sulk.", "I've a rake. Pim has a rake. Pim's rake is mostly a sword."], when: S('autumn'), emotion: 'happy' },
    { text: ["Look at the lower bridge in autumn light. Every stone lit gold.", "My grandfather laid the arch. Not a crack. Not one."], when: S('autumn') },
    { text: ["Roasted chestnuts on the bench. Soft ones. Not in the shell. Shells are for young teeth."], when: S('autumn') },
    { text: ["Frost in the joints tonight. Feel it in mine.", "Stone and old men split the same way. From the inside, in the cold."], when: S('autumn') },
    { text: ["Winter. Ice in a wall is a wedge. Water gets in, freezes, swells.", "Dry walls let it out. That's the genius of 'em."], when: S('winter') },
    { text: ["In snow I sit on Hale's hearth. He hammers louder.", "I talk louder. Oriel joins in. By noon nobody can hear anything."], when: S('winter'), emotion: 'happy' },
    { text: ["Snow on the copes. Look how it sits level. That's a well-laid wall. Snow tells the truth about everything."], when: S('winter') },
    { text: ["Britt went in winter. I talk to her roses through the snow.", "They don't answer. Neither did she, mostly. Good listener."], when: all(S('winter', 0.3), H(4)), emotion: 'sad' },
    { text: ["Warm socks, thick scarf, soft bun. Winter needs nothing else. Except a bench. And someone on it."], when: S('winter') },

    // ── Weather ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Rain on the square. Watch it go. Straight to the drains, polite as guests.", "{e:happy}Forty-one years of good manners. I taught them."], when: { weather: 'rain', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Rain. A good wall drinks and drains. A bad one drinks and swells. Go look at yours. Look at the foot."], when: { weather: ['rain', 'storm'], chance: 0.35 }, priority: 3 },
    { text: ["Storm. Holding court at the Elder Hall today. Oriel's furious. I'm comfortable. Fair trade."], when: { weather: 'storm', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Mist. The builders cut the spirit paths in stone. Flat stones in a line. Moss on them now. Mist shows the way."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["Mist in 1158. Nine days. Couldn't see my own trowel. Built a wall by feel. Still standing. Best I ever made."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["Mistmote lichen glows on the old walls in mist. Only the old ones. Builders' walls. It knows a good wall."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["Snow. Slippers are wet. I wear slippers outdoors. At my age a man has earned his slippers."], when: { weather: 'snow', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Wind. The crane's spinning. Hask made that crane in ten-thirty-one. Stands on a Brandt plinth. Naturally."], when: { weather: 'wind', chance: 0.35 }, priority: 3 },

    // ── Time and place: the bench ───────────────────────────────────────────────────────────────────
    { text: ["Morning. The bench is mine till noon. Sit. Hear one story. Those are the terms. Today's is about a drain."], when: { time: [540, 720], chance: 0.25 }, priority: 1 },
    { text: ["Evening. I go to the lower bridge at six and look at the arch. Every night. It's never fallen. Still I check."], when: { time: [1020, 1200], chance: 0.25 }, priority: 1 },
    { text: ["Look at that step. Worn in the middle. Six hundred years of feet. Stone remembers who walked on it."], when: { ...SQUARE, chance: 0.15 }, priority: 2 },
    { text: ["Runnels on the wall-tops there. Stone troughs. Builders carried water in 'em.", "See the heron carved at the head? Points the flow."], when: { ...SQUARE, chance: 0.15 }, priority: 2 },
    { text: ["That's the Brandt mark. Spiral with a notch.", "Half the walls in the village. Mine, my father's. One day, Ilka's."], when: { ...SQUARE, chance: 0.15 }, priority: 2 },
    { text: ["Watching Ilka in the yard. She sets a stone like she's apologising to it. Then hits it like she's not. Good."], when: { map: 'int.carpenter', chance: 0.15 }, priority: 2 },
    { text: ["Wednesday. Archive. I 'help' Dorian with the stones.", "Mostly I sit and look at one in particular. Don't ask which."], when: { dayOfWeek: 2, chance: 0.3 }, priority: 2 },
    { text: ["Sunday. Chess with Oriel. He leans to the right.", "Has since forty-seven. Bad cap-stone. Still standing. Like me."], when: { dayOfWeek: 6, chance: 0.3 }, priority: 2, emotion: 'happy' },
    { text: ["Market day. Fen's selling lowland bricks. Fired clay. Glue for cowards, the mortar. I've told Fen. Fen nodded."], when: { dayOfWeek: [1, 5], chance: 0.3 }, priority: 2 },

    // ── Festivals ───────────────────────────────────────────────────────────────────────────────────
    { text: ["First Flush tomorrow. Tea. I'll sit at the back and judge the trestle tables. Somebody has to."], when: { season: 'spring', day: 12 }, priority: 8 },
    { text: ["A flag on every stem! I don't pick. I watch. Posy's heckling.", "Ysolde's ignoring her. Fifty years. Good footings, that."], when: { season: 'spring', day: 13 }, priority: 9, emotion: 'happy' },
    { text: ["Viewing tomorrow. I'll sleep under the plum. Wake me at noon for the quiet. Then let me sleep again."], when: { season: 'spring', day: 25 }, priority: 8 },
    { text: ["She's breathing pink. ...Mm? I wasn't asleep.", "I was resting my eyes on the blossom. Petal on my nose? Leave it."], when: { season: 'spring', day: 26 }, priority: 9, emotion: 'happy' },
    { text: ["Paddy Splash tomorrow. The dykes were built by Reeds and Brandts in nine-oh-two.", "Watch where you tread. History."], when: { season: 'summer', day: 10 }, priority: 8 },
    { text: ["Feet in, back bent! Ilka and Tobin are planting.", "I'll be judging the dyke. It's holding. Proud of it. Not mine. Still."], when: { season: 'summer', day: 11 }, priority: 9 },
    { text: ["Vigil tomorrow. Lanterns hooded. Walk soft along the river.", "I'll walk with Ilka. Slowly. She'll pretend it's her pace."], when: { season: 'summer', day: 26 }, priority: 8 },
    { text: ["Walk soft. Britt counted fireflies every year. Always said 'enough'. I think she was counting something else."], when: { season: 'summer', day: 27 }, priority: 9, emotion: 'sad' },
    { text: ["Harvest Table tomorrow. Place of honour.", "I judge the tables, not the food. Last year's had a wobble. Unforgivable."], when: { season: 'autumn', day: 13 }, priority: 8, emotion: 'happy' },
    { text: ["For Oben, first. This table's level. That one's not. I've wedged it. With a chestnut. The chestnut's holding."], when: { season: 'autumn', day: 14 }, priority: 9, emotion: 'happy' },
    { text: ["Lanternfall tomorrow. Lantern Bridge. Brandt-built.", "I'll stand in the middle. It's the strongest place. Also the best view."], when: { season: 'autumn', day: 27 }, priority: 8 },
    { text: ["Carry it down. I paint a rose on mine. Every year. Badly. Britt would laugh. That's the point of it."], when: { season: 'autumn', day: 28 }, priority: 9 },
    { text: ["Steam and Snow tomorrow. Ilka's building the sculpture.", "I'm advising on structure. She's ignoring me. Correctly."], when: { season: 'winter', day: 11 }, priority: 8, emotion: 'happy' },
    { text: ["Steam and snow! Pim's sculpture has no footing. It'll be down by noon. I'll say nothing. I'll say a little."], when: { season: 'winter', day: 12 }, priority: 9, emotion: 'happy' },
    { text: ["Long Night tomorrow. Every lamp in the village. I count the posts I set. Thirty-one. All still upright."], when: { season: 'winter', day: 27 }, priority: 8 },
    { text: ["Light kept. Nine for the nine. ...Stand by me at the Ring, {player}. I like a good wall at my back."], when: { season: 'winter', day: 28 }, priority: 9 },

    // ── Birthday ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Eighty. Eighty! Laid my first course at nine.", "Seventy-one years of walls. Ilka's baked a cake. It's level. Of course."], when: { season: 'autumn', day: 26 }, priority: 10, emotion: 'happy' },

    // ── The village ─────────────────────────────────────────────────────────────────────────────────
    { text: ["Ilka laid a cope this morning I'd have been proud of at forty. I said 'fair'.", "She heard 'perfect'. She was right to."] },
    { text: ["Oriel Thane. Good footings, crooked cap-stone. Fifty years of chess. He's won more. I've enjoyed it more."], emotion: 'happy' },
    { text: ["Garrick says he's dug more stone than I've laid. He has. Badly.", "Every tunnel of his needed a wall of mine. I've the receipts. In my head."], emotion: 'happy' },
    { text: ["Hale hammers iron like it owes him money. Good man.", "Couldn't build a wall to save his life. Tried once. It's a gate now."] },
    { text: ["Pim's the only one who hears the whole story. He's waiting to steal my cane. I let him think he's close."], emotion: 'happy' },
    { text: ["Posy Wick. I built her chimney in 1150. She says it leans. The hill moved. I'll swear it to my grave."], emotion: 'happy' },
    { text: ["The lowland lad, Dorian. He'll read those stones one day. I may have to help him. I'd rather not explain how."] },
    { text: ["Sister Yew reads the stones by the shrine like letters.", "Better than me. I only read masons' marks. Don't spread it."] },
    { text: ["Maribel gives me the soft noodles and the end of the broth. Best part. She knows. Good girl. Good soup."] },
    { text: ["Anselm Reed's dykes are the straightest on the mountain. Reeds always could lay a dyke. Couldn't lay a wall."] },
    { text: ["Your grandmother. I built her chimney too. Good footings, that woman.", "Stubborn. Leaned into the hill. Never fell."], when: H(1) },

    // ── Lanterns ────────────────────────────────────────────────────────────────────────────────────
    { text: ["The Loam lantern. On your farm. The Footstone's next to it, you know. First stone ever cut. Pat it for me."], when: { flag: 'rite.loam' }, once: true, priority: 6 },
    { text: ["Leaf lantern. Posy came down the Switchback without her stick.", "Without it! I caught her at the bottom. Old fool. Both of us."], when: { flag: 'rite.leaf' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["Stream lantern. The tarn's still again. Hollen cut that lip. Twelve hundred years and it's still pouring true."], when: { flag: 'rite.stream' }, once: true, priority: 6 },
    { text: ["Grove's lit. Spirit paths open. Flat stones in a line.", "Builders' work. I always said those stones were going somewhere."], when: { flag: 'rite.grove' }, once: true, priority: 6 },
    { text: ["Hearth lantern. Steamrest's terraces were built in the five hundreds.", "Black rock. Not a slump in them. Go and look."], when: { flag: 'rite.hearth' }, once: true, priority: 6 },
    { text: ["The Stone lantern. Dolm. The badger that holds the mountain up.", "{e:happy}Walls stop slumping now, they say. Mine never slumped. But it's nice to have help. At my age."], when: { flag: 'rite.stone' }, once: true, priority: 7 },
    { text: ["Since the Stone lantern, I've walked your walls. No new bellies.", "Stones sitting easy. You can feel it in the hand."], when: { flag: 'rite.stone', chance: 0.5 } },
    { text: ["Herd lantern. Shepherd's Knuckle. Never built on it. You don't build on a knuckle. You let it be a knuckle."], when: { flag: 'rite.herd' }, once: true, priority: 6 },
    { text: ["Craft lantern. Oriel came to chess and lost in nine moves.", "Laughing. Never seen him lose laughing. Thank you for that."], when: { flag: 'rite.craft' }, once: true, priority: 6 },
    { text: ["The Moon lantern. Nine-sided. Nine steps at the foot.", "Builders' finest. Ilka says she'll carry me up to see it.", "{e:sad}I said no. I said I'd hold her up instead. She laughed. I meant it."], when: { flag: 'rite.moon' }, once: true, priority: 7 },

    // ── Once: long stories that land ────────────────────────────────────────────────────────────────
    { text: ["Did I tell you about my first wall? Nine years old. A sheep pen.", "Fell down in a week. Father made me build it again.", "Fell in a month. Again. Stood a year. Again. Still standing. Seventy years. Sheep long gone. Pen's a garden now."], when: all(H(1), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["The square drains. Laid them at twenty-eight with my father. He died that winter. Never saw them work.", "{e:sad}First big rain, I stood here soaked through and watched every drop go where he said.", "Forty-one years. Not one puddle."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Shrine terrace, fifty years back. I lifted a stone with builders' writing.", "It split. Clean in two. In my hands.", "{e:sad}I carved a new one. From memory. Same marks. It's the one Dorian studies. Part of it is me."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Britt's roses. She grew them up the Brandt wall, so the wall would have something soft to hold. Her words.", "{e:sad}I water them too much. I know. Ilka knows. It's the only thing I can still do for her every day."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["I named every stone in my first big wall. Forty-two.", "Agnes, Burl, Little Tom. Agnes was the cope. Agnes held them all."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Your grandmother asked me to look at her walls in ninety-five.", "Too old to climb, I said. She carried a chair up.", "Sat me on it on the upper step. Pointed. I talked. She mended. Two old fools and a chair. Best job I ever did."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Garrick and I had a contest once. Taller tale. Pim judged.", "Garrick said he'd dug to the sea. I said I built the sea a wall.", "{e:happy}Pim gave it to me. Garrick's still appealing. Twenty-three hearings so far."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["When the tremor started, I hid it a year. Held my right hand in my left.", "Ilka saw on the first day. Said nothing for a year."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["I proposed to Britt with a stone. Not a ring. A stone.", "River-smooth. Her colour. She kept it in her apron forty years."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Ilka hides a carved bird in every wall. Thinks I don't know. I know every one. Thirty-eight. I visit them."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Better a crooked wall than a straight landslide. That's not builders' wisdom. That's mine. Make it famous."], when: all(H(1), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["I'm frightened of one thing. Being a weight on her. On Ilka. Stone's meant to hold things up. Not be held."], when: all(H(7), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },

    // ── Choices ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Test for you. What holds a dry-stone wall together? Go on."], when: { ...H(1), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Weight, and patience.", reply: ["{e:happy}Ha! There's a mason in there somewhere. Deep down. Under the farmer."], friendship: 25 },
      { text: "Mortar.", reply: ["Mortar! Mortar's for people in a hurry. Dry wall, I said. Again."], friendship: 0 },
      { text: "Each stone touching three.", reply: ["{e:surprised}Someone's been listening. Or reading. Either way. Good footing."], friendship: 30 },
    ] },
    { text: ["Your wall on the middle step's bellied. Do you prop it, or take it down and lay it again?"], when: { ...H(2), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Take it down. Do it right.", reply: ["{e:happy}Right answer. Hard answer. Ilka'll help. Tell her I said so. She'll do it anyway."], friendship: 25 },
      { text: "Prop it for now.", reply: ["For now. Hm. Props are a promise you'll come back. Come back."], friendship: 10 },
    ] },
    { text: ["Pim's asked me to teach him to lay a wall. Should I? He'll drop a stone on his foot."], when: { ...H(3), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Yes. He'll learn.", reply: ["{e:happy}He will. On his foot, first. Then in his hands. That's the order it goes."], friendship: 20 },
      { text: "Start him with pebbles.", reply: ["Hearting. Yes. Small stones first. Everybody starts behind the wall. Good thinking."], friendship: 25 },
    ] },
    { text: ["Britt's roses. Ilka says I water them too much. Do I stop?"], when: { ...H(4), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Water every other day.", reply: ["Every other day. ...And on the off days I'll just sit with them. Yes. That'll do."], friendship: 30 },
      { text: "Keep doing it.", reply: ["{e:sad}They'll drown. I know. ...But I'll have done something. Hm. I'll think."], friendship: 10 },
    ] },
    { text: ["Dorian. The stone. Should I tell him it's partly mine?"], when: { ...H(6), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Tell him. You're the source.", reply: ["{e:surprised}The source. Hm. That's what he'd call it. 'Primary.' ...Wednesday. I'll tell him Wednesday."], friendship: 30 },
      { text: "Some things can stay in the wall.", reply: ["Kind. Maybe true. But a stone that lies is a weak stone. I'll think on it."], friendship: 10 },
    ] },
  ],
  gift: {
    love: [
      "{e:happy}{item}! Look at that. Good weight in the hand. Good heart in it. I'll name it. Hm. Your name, I think.",
      "{e:surprised}{item}. For me? Sit. Sit! I'll tell you a story about something half as good.",
      "{e:happy}{item}. Britt would have taken this off me and put it on the mantel. I'll do it for her.",
      "{e:happy}Now there's a gift with footings. {item}. Thank you, {player}.",
    ],
    like: [
      "{item}. Good. Solid. Thank you.",
      "{e:happy}{item}! Kind. I'll keep it on the bench. Show it off.",
      "{item}. That'll sit nicely. Thank you.",
      "{e:happy}Ah, {item}. You're a thoughtful wall. That's a compliment.",
    ],
    neutral: [
      "{item}. Hm. Thank you. I'll find it a course.",
      "{item}? Well. Every stone has a place. I'll find this one's.",
      "Thank you for the {item}. Ilka will know what to do with it.",
      "{item}. Mm. Hearting, that. Fills a gap. Thank you.",
    ],
    dislike: [
      "{e:sad}{item}. My teeth, {player}. Think of my teeth.",
      "{item}. That's lowland work. I can tell from here.",
      "{e:sad}Oh. {item}. Pim'll have it. Pim has teeth for anything.",
      "{item}. Hm. Not every stone fits every wall.",
    ],
    hate: [
      "{e:angry}{item}! Broken. Broken! You don't give an old mason something broken. Take it.",
      "{e:angry}{item}? Glue for cowards, that. Not on my bench.",
      "{e:angry}No. {item}. I won't. I've standards. Footings, {player}. Have some.",
      "{e:angry}{item}. Get it off the bench before the bench sees it.",
    ],
    birthday: [
      "{e:surprised}My birthday! Ilka told you. She tells everyone and then pretends she didn't.",
      "{e:happy}A birthday gift at eighty. Well. That's a good course laid on an old wall.",
      "{e:happy}For me? On my day? Sit. You're getting the first-wall story. All of it.",
      "{e:surprised}You remembered. Britt always did. Thank you, {player}.",
    ],
  },
};

export default def;
