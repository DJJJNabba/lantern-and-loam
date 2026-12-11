/**
 * Ilka Brandt — talk lines. Owner: dialogue-a. Voice reference: docs/design/cast.md §Ilka.
 * Brisk, plain, builder's metaphors; grades everything ("That'll hold." / "That won't see winter."); few adjectives;
 * compliments are rare and structural. Her secrets (the bird in every wall, the farm wall she kept for Ottilie) stay
 * hints until the bond-4 and bond-8 events.
 * Priority ladder: see wren.ts (0 everyday · 1 weather/late · 2 choices · 3 milestones · 4 festivals · 5 lanterns · 6 birthday).
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import { beats } from './_beats';

const ID = 'ilka';
const ROMANCEABLE = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune'];
const status = (npc: string, s: 'courting' | 'partner'): Condition => ({ custom: { id: 'npc.status', args: { npc, status: s } } });
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const COURTING = status(ID, 'courting');
const PARTNER = status(ID, 'partner');
const TAKEN: Condition = { any: ROMANCEABLE.filter((n) => n !== ID).map((n) => status(n, 'partner')) };
const FREE: Condition = { not: TAKEN };
const AFTER_RAIN: Condition = { weather: ['clear', 'cloudy'], custom: { id: 'rained_yesterday' } };
const DAWN: [number, number] = [360, 540];
const DAY: [number, number] = [540, 1020];
const LATE: [number, number] = [1320, 1600];

type Extra = Omit<DialogueLine, 'text' | 'when'>;
type Choice = NonNullable<DialogueLine['choices']>[number];
const line = (when: Condition | undefined, text: string[], extra: Extra = {}): DialogueLine => (when ? { text, when, ...extra } : { text, ...extra });
const say = (when: Condition | undefined, ...text: string[]): DialogueLine => line(when, text);
const now = (when: Condition, ...text: string[]): DialogueLine => line(when, text, { priority: 1 });
const once = (when: Condition | undefined, ...text: string[]): DialogueLine => line(when, text, { once: true });
const big = (priority: number, when: Condition, ...text: string[]): DialogueLine => line(when, text, { priority });
const news = (when: Condition, ...text: string[]): DialogueLine => line(when, text, { priority: 3, once: true });
const lit = (rite: string, ...text: string[]): DialogueLine => line({ flag: `rite.${rite}` }, text, { priority: 5, once: true });
const fest = (season: Condition['season'], day: number, ...text: string[]): DialogueLine => line({ season, day }, text, { priority: 4 });
const ask = (when: Condition, text: string[], choices: Choice[]): DialogueLine => line(when, text, { priority: 2, once: true, choices });
const opt = (text: string, friendship: number, ...reply: string[]): Choice => ({ text, reply, friendship });

const lines: DialogueLine[] = [
  ...beats('ilka'),
  // ---- bonds 0–2
  say(H(0, 2), "Morning. Coop's two days. Barn's four. If you want a quote, I'll want a sketch. Rough's fine."),
  say(H(0, 2), "You're the Ninth Step. Your middle walls lean like old men at a gate. Not your fault. Yet."),
  say(H(0, 2), "Mind the sawhorse. It bites. — It doesn't. It's level. That's rarer."),
  say(H(0, 2), "Brandt Carpentry. Buildings, furniture, walls. I don't do decorative. Grandad does decorative. Out loud."),
  say(H(0, 2), "If it's urgent, say urgent. If it isn't, sit. The bench is load-tested. By Grandad. Daily."),
  say(H(0, 2), "You're carrying that wrong. Lift with the legs. Your back's not a lever. — That's free. The next one isn't."),
  say(H(0, 2), "Walls die slowly, then all at once. Yours are on 'slowly'. That's good news. Mostly."),
  say({ ...H(0, 2), map: 'int.carpenter' }, "Pine on the left, cedar on the right, chestnut in the back. Chestnut's for people who mean it."),

  // ---- bonds 3–5
  say(H(3, 5), "Good footing, you. Turn up when you say. That's half of building. The other half's stone."),
  say(H(3, 5), "Every stone holds two. That's dry wall. One over two, two over one. Grandad said it to me at six."),
  say(H(3, 5), "Grandad tells everyone I'm the best mason since him. Never to me. That's fine. I hear it from everyone."),
  say(H(3, 5), "Anselm asked for a free bridge. I offered a free plank. He's still deciding. It's been a year."),
  say(H(3, 5), "Hale thinks iron outlasts stone. Iron rusts, Hale. Stone just sits there being right."),
  say(H(3, 5), "I do the books on Sunday night. Wood in, wood out. The numbers are fine. I hate them anyway."),
  say(H(3, 5), "Your crooked stone on the Switchback is still there. The one you set. I left it. It's holding."),
  say(H(3, 5), "A good wall is however long it takes, and then a day. The day is for looking at it."),
  say(H(3, 5), "My parents went down to the lowlands when I was fifteen. I stayed. Grandad needed a pair of hands. So did I."),
  say(H(3, 5), "Nessa's got six shelves I built her. Nothing on them. Packed to leave. Four years now."),

  // ---- bonds 6–8
  say(H(6, 8), "Grandad's hands shake now. He can still read a wall better than me. He can't lift one."),
  say(H(6, 8), "He dropped a cup last night. I caught it. Didn't look. He pretended he'd meant to pass it to me."),
  say(H(6, 8), "When he goes, I'm the last one who knows how. That's not a complaint. It's a load figure."),
  say(H(6, 8), "I'm a craftsman. Not an artist. Some nights that's enough. Some nights I lie there and measure the ceiling."),
  say(H(6, 8), "I know your upper wall. Every stone. Don't ask how. — Not yet. I'll tell you when it's time."),
  say(H(6, 8), "You don't fuss. You see a thing's broken, you pick up a tool. I trust people like that. There aren't many."),
  say({ ...H(6, 8), ...FREE }, "I fixed your gate latch yesterday. You weren't in. — Don't thank me. It was annoying me from the road."),
  say({ ...H(6, 8), ...FREE }, "I keep finding reasons to inspect your buildings. They're fine. I built them. — I'm not fine. Hm."),

  // ---- bonds 9–10
  say(H(9), "Grandad and I cut the mark together. His hand on the chisel by mine. And yours, at the end. Good."),
  say(H(9), "I'm good at things that last. I've decided you're a thing that lasts. Don't argue. I've done the sums."),
  say(H(9), "I let people see the birds now. In the walls. Pim's counted forty. There are sixty-one. Let him look."),
  say(H(9), "{e:happy}You make me want to build things that aren't useful. A swing. A window seat. Something just for sitting."),
  say(H(9), "When I'm with you I stop listening for cracks. Took me thirty years to stop. You did it in one."),

  // ---- spring
  say({ season: 'spring' }, "Mistbloom. Thaw season. Water in every joint, pushing. Walk your walls this week. Look for bulges."),
  say({ season: 'spring' }, "Spring's for footings. Ground's soft, digging's easy, and nothing's frozen into lying to you."),
  say({ season: 'spring' }, "Everyone wants a coop in spring. Chicks are a fine reason to build. Better than most."),
  say({ season: 'spring' }, "Moss on the north face again. Scraped it. It'll be back by Highsun. It's patient. So am I."),
  say({ season: 'spring', ...H(3) }, "My birthday's in Mistbloom. Grandad gives me a stone. Same quarry every year. I've got thirty-one. A low wall."),
  say({ season: 'spring', ...H(5) }, "Blossom viewing soon. I sit under the tree and look at the shrine hall's lintel. It's sagging. Nobody else sees it."),
  // ---- summer
  say({ season: 'summer' }, "Highsun. Long days. I can lay a course before breakfast and another after supper. Best season for stone."),
  say({ season: 'summer' }, "Paddy Splash soon. Me and Tobin plant like two oxen who've read a book. Anselm hates it."),
  say({ season: 'summer' }, "Heat swells timber. Doors stick. Half the village thinks their house is haunted. It's damp."),
  say({ season: 'summer' }, "Every Saturday I rebuild a bit of Anselm's dyke. Every Saturday his ducks unbuild it. It's a long game."),
  say({ season: 'summer', ...H(3) }, "Sunburn. Every year. Nose first. Grandad calls it the Brandt flag. Means we're working."),
  say({ season: 'summer', ...H(6) }, "Summer evenings I sit on the bridge wall and watch the light go off the terraces. Step by step. Then the lanterns."),
  // ---- autumn
  say({ season: 'autumn' }, "Lanternfall. Last chance to point walls before frost. I'm out every afternoon. Don't fall in the mortar."),
  say({ season: 'autumn' }, "Harvest Table soon. I build the judging stand. Every year it's sturdier. Every year Berto stands on it and weeps."),
  say({ season: 'autumn' }, "Leaves block the drains. Drains block, walls drown. Sweep your drains. That's the whole lecture."),
  say({ season: 'autumn' }, "Persimmons on the drafting table. One a day. Grandad says I eat like a bird. A bird with a saw."),
  say({ season: 'autumn', ...H(4) }, "Autumn light shows every lie a wall tells. Low and sideways. I check my work every Lanternfall. Humbling."),
  say({ season: 'autumn', ...H(6) }, "Grandad's birthday soon. Eighty. I'm building him a chair with arms. He'll say he doesn't need arms."),
  // ---- winter
  say({ season: 'winter' }, "Stillsnow. Frost tonight. Water in the joints freezes and splits. That's how walls die. Watch for it."),
  say({ season: 'winter' }, "Winter's for indoor work. Tables, chairs, Grandad's stories. In that order of usefulness."),
  say({ season: 'winter' }, "Steam and Snow fair soon. Snow sculpture. Grandad and I argue the footing. We always win. Together."),
  say({ season: 'winter' }, "Hale and I share a bench at the winter fair. Every year. We don't talk. We disagree in silence. It's nice."),
  say({ season: 'winter', ...H(3) }, "Snow load. Check your roof after a heavy fall. Sweep it if it creaks. Creaking's a roof asking for help."),
  say({ season: 'winter', ...H(5) }, "I carry Grandad up the stairs at night. Tell him it's firewood. He lets me. Both of us are lying. It works."),

  // ---- weather
  now({ weather: 'rain' }, "Rain's a good inspector. Shows you every place a wall was lying to you. I'm inside. Carving."),
  now({ weather: 'rain' }, "Rain. Workbench day. Dowels, joints, a chair leg. Good rain work. Patient work."),
  now({ weather: 'rain', ...H(3) }, "You're wet through. Stand by the stove. Not on the shavings. They'll stick to you. They're already sticking."),
  now({ weather: 'storm' }, "Storm. If your barn door rattles, it's the hinge pin. Not the storm. I'll look tomorrow."),
  now({ weather: 'storm' }, "Wind like this finds every loose slate on the mountain. I'll be up ladders all week. Fine. Good."),
  now({ weather: 'mist' }, "Mist. Can't see a wall till you walk into it. I count my steps on the bridges. Grandad taught me. 'Seven to the cap.'"),
  now({ weather: 'mist' }, "Mist days the old walls glow. That lichen. Grandad says the builders' hands are in the stones. Pat them going by."),
  now({ weather: 'mist', ...H(4) }, "They say the mist remembers what's said in it. I talk to the walls in mist. Sorry, mostly. For the ones I lost."),
  now({ weather: 'snow' }, "Snow. I shovel the middle bridge at eight. Then the steps. Then Grandad's path. In that order."),
  now({ weather: 'snow' }, "Fresh snow shows you where the warm stones are. Melt patches. That's where the water's moving. Read it."),
  now({ weather: 'wind' }, "Wind. Hold your hat. Hold your shed door. Hold your opinions about Tobin's chimes. He can hear."),
  now({ weather: 'wind' }, "Wind tells you which roof was built badly. That one. That one. Not mine."),
  now(AFTER_RAIN, "Dry day after rain. Ground's soft, stones are clean. I can see every crack. Good day to look. Bad day to be a wall."),
  now(AFTER_RAIN, "Sun after rain. Everything steams. Old walls breathing out. That'll hold. They held."),

  // ---- hours and places
  now({ time: DAWN, map: 'int.brandt_house' }, "Breakfast for Grandad at six. Porridge. He says it's lumpy. Eats two bowls. Every day."),
  say({ map: 'kettlewick', time: [450, 540] }, "Carpenter's yard. Sawing. Stand on the left. Sawdust goes right. Learned that from a Pim."),
  say({ map: 'int.carpenter', time: DAY }, "Counter. If it's a quote, I'll need a measure. If it's a chat, keep it short. If it's both, sit."),
  say({ map: 'int.carpenter', time: DAY }, "Drafting. Your barn. Six posts or eight? Six. Eight's for show. You don't need show."),
  say({ map: 'kettlewick', time: [690, 780] }, "Noon on the bench. Bun, black tea, looking at the bridge. Lower arch has a hairline. Been watching it two years."),
  say({ map: 'terrace_road' }, "Switchback wall, bend four. Rebuilt nine stones today. Six were mine to start with. Hm. Pride before a fall."),
  say({ map: 'int.brandt_house', time: [1080, 1320] }, "Supper with Grandad. He tells the same story every night. Different ending each time. I've stopped correcting him."),
  now({ time: LATE }, "Up late. Me too. Reading. Old book on vaults. Grandad's. His notes in the margin are better than the book."),
  now({ time: LATE, weather: ['rain', 'storm'] }, "Out in this at this hour? You'll catch your death. Sit. I'll fetch a blanket. Wool. Built to last."),

  // ---- days of the week
  say({ dayOfWeek: [1, 3], time: [780, 1020] }, "Afternoon on the old Switchback walls. Tuesdays and Thursdays. A bend at a time. They outlast me, or I'm doing it wrong."),
  say({ dayOfWeek: 5, map: 'paddies' }, "Saturday. Anselm's dyke. He watches. He comments. His ducks comment. I build anyway."),
  say({ dayOfWeek: 5, map: 'int.inn' }, "Arm-wrestling at six. Tobin. Forty-one all. He says forty-one to forty. He's wrong. Cheer for me. Loudly."),
  say({ dayOfWeek: 6 }, "Sunday. Shop's shut. I sit with Grandad, check the lower bridge, measure the old hall at the shrine. Rest, for me."),
  say({ dayOfWeek: 6, map: 'shrine_ruins' }, "The builders' hall. Lintels the size of carts. No mortar. Every stone holds two. Fifty generations of 'that'll hold'."),
  say({ dayOfWeek: [1, 5] }, "Fen's cart's up. They sell 'lowland nails'. Mine are better. Hale's are best. Don't tell Hale."),

  // ---- festivals
  fest('spring', 12, "First Flush tomorrow. I'll go for the dumplings and Wren. She'll shake. I'll stand near. Like a buttress."),
  fest('spring', 25, "Blossom viewing tomorrow. Draw a name, give a gift. If you draw mine: something useful. Not glass."),
  fest('summer', 10, "Paddy Splash tomorrow. Tobin and I are planting team. Straight rows. Anselm will claim they're crooked. They won't be."),
  fest('summer', 26, "Firefly Vigil tomorrow. Grandad wants to walk the river. Slowly. I'll take his arm. He'll say he's taking mine."),
  fest('autumn', 13, "Harvest Table tomorrow. Stand's built. I sat on it, Tobin sat on it, Berto jumped on it. That'll hold."),
  fest('autumn', 27, "Lanternfall tomorrow. I write a wall on mine. One I lost. Every year a different one. Long list."),
  fest('winter', 11, "Steam and Snow tomorrow. I've drawn the sculpture. Footing first. Then everyone else's will fall over."),
  fest('winter', 12, "Snow sculpture day. Grandad's in the chair, giving orders. I'm the hands. Best team on the mountain."),
  fest('winter', 27, "Long Night tomorrow. They say the names. I'll hold Grandad's hand. He'll pretend it's to steady me."),
  big(6, { season: 'spring', day: 19 }, "Birthday. Thirty-two. Grandad gave me a stone. Same quarry. Thirty-two stones. A low wall. Getting higher."),
  big(4, { season: 'autumn', day: 25 }, "Grandad's birthday tomorrow. Eighty. I'm making him a chair with arms. Don't tell him. He'll refuse it."),

  // ---- the village
  say(undefined, "Granny Posy's cottage is held up by stubbornness and one good beam. Same as her. I check the beam. Not her."),
  say(undefined, "Dorian asked me what a lintel was. Then he wrote three pages about it. Good pages. I kept a copy."),
  say(undefined, "Hale and I disagree about everything. Stone, iron, weather, noodles. Good man. Wrong man."),
  say(undefined, "Tobin cheats at arm-wrestling by singing. Puts you off. I've started humming back. It's an arms race."),
  say(undefined, "Anselm owes me three repairs. He pays in rice. I have a lot of rice. I've stopped counting the rice."),
  say(undefined, "Pim tried to climb the Switchback wall. Got three courses up. Good grip. Bad plan. He'll make a mason."),
  say(H(2), "Maribel brings me pork-and-chive buns on Thursdays. Unasked. I pay. She refuses. We have that fight weekly."),
  say(H(2), "Kesh asked me to look at his boat shed roof. I said it's sound. He said 'Mm.' I think he wanted it to need me."),
  say(H(3), "Garrick says he dug half of Kettlewick. Grandad says he built the other half. I built the bit they're sitting on."),
  say(H(3), "Lune asked me to build her a ladder to the moon. I said I'd need a better footing. She said 'Isn't it lovely to plan?'"),
  say(H(4), "Nessa's never once put a thing on those shelves. I check when I deliver her post. She hides the bag behind the door."),
  say(H(4), "Odessa had me rebuild the Pantry step. Twice. The first one was 'too good'. People sat on it. Didn't buy anything."),
  say(H(5), "Sorrel's shelves are the only ones I've built that are full. Labelled. Not a sag. Best customer I've got."),

  // ---- the lanterns
  say({ notFlag: 'rite.stone' }, "Walls everywhere slumping faster than they should.", "Grandad says it's since the Stone lantern went dark. I say it's rain. He's right."),
  say({ notFlag: 'rite.loam', ...H(3) }, "Your glasshouse frame's good iron. Roof's the problem. I could sheet it. Wouldn't be the same. Leave it a while."),
  lit('loam', "Your glasshouse is standing. Every pane. I went and leaned on the frame. Didn't move. Good. Very good."),
  lit('leaf', "Tea's sweeter, Wren says. I can't tell. Tastes like tea. But Wren's smiling. That's measurable."),
  lit('stream', "The ferry's floating. I fitted two new ribs last winter. Kesh never asked. I never said. Now she floats."),
  lit('grove', "Russet's awake. Hollis says the cedars stand straighter. I checked. One did. That's a big tree to straighten."),
  lit('hearth', "Steamrest's hot. Berto wants the bathhouse rebuilt. Cedar, he says. Cedar steam-bends. I'll do it in larch."),
  lit('stone', "Dolm. A badger made of stone. Grandad wept. Says the walls will stop slumping now.", "{e:happy}I went round all of mine at dusk. Patted every one. Felt like they were standing up straighter."),
  lit('herd', "Upper meadow's open. Bram wants new pens. Proper drystone. I'll have the stone up there by Restday."),
  lit('craft', "Night market. Every stall needs a frame. I've built nine. My hands are blistered. I'm happy. That's allowed."),
  lit('moon', "All nine burning. The mountain feels — settled. Like a wall when the last stone goes in.", "Your grandmother asked me for one step. You got nine. Good footing, you."),
  say({ flag: 'rite.stone', ...H(5) }, "Since Dolm woke, my walls stay where I put them. Twenty years I thought I'd got worse at this. I hadn't."),

  // ---- your grandmother
  say(H(2), "Mistress Lark paid me for a gate once in leeks. A whole winter's worth. Best leeks on the mountain."),
  say(H(5), "She used to pat every wall she passed. Not a quick pat. A proper one. Like a horse."),
  once(H(8), "Six years I kept your top wall standing. By lantern. She asked me to. 'Keep one step for whoever comes.'", "{e:blush}I didn't know who'd come. It's you. — Good."),

  // ---- you
  news({ skill: { id: 'farming', min: 4 } }, "Your fields have good lines now. Straight water, straight rows. You've got a builder's eye. Don't waste it."),
  news({ skill: { id: 'farming', min: 8 } }, "I walked {farm} yesterday. Every wall standing, every drain clear. That's a farm that'll see winter."),
  news({ skill: { id: 'delving', min: 5 } }, "You bring up good stone from the Stair. Clean breaks. You've learned to read the grain. That's not nothing."),
  news({ year: 2 }, "A year on the Ninth Step. You've not left. Most do, first winter. Good footing, you. I said it before. Still true."),

  // ---- once
  once(H(1), "The square on my belt was my grandmother's. Gran Brandt. She was a carpenter too. Grandad was the stone one."),
  once(H(2), "The scar on my chin is from a chisel. Age eleven. I was showing off. Grandad stitched it himself. Badly."),
  once(H(2), "I can't swim. Mountain girl. Never needed to. Kesh offered to teach me. I said I'd build a bridge instead."),
  once(H(3), "I braid my hair before work because it caught in a lathe once. Once. That was enough."),
  once(H(3), "I like reading. Novels. The thick ones. Don't tell Tobin. He'll ask what happens. I'll have to tell him. Badly."),
  once(H(4), "Every wall I build, one stone's got a mark on it. A mason's mark. Everybody has one. — Nobody else does."),
  once(H(4), "I'm frightened of heights. Ladders, fine. Edges, no. Odd for someone who builds terraces. I don't look down."),
  once(H(5), "Tuft doesn't look down. That's what Grandad said when I froze on the high wall at nine. I still say it."),
  once(H(5), "My parents send a parcel every Long Night. Lowland cake. It's dry. I eat it all. Every crumb."),
  once(H(6), "I keep the first stool I ever made. It wobbles. Grandad wanted to fix it. I said no. Proof I got better."),
  once(H(6), "I put a bird in the Pantry step. Odessa sits on it every evening. She has no idea. Makes me happy."),
  once({ ...H(7), ...FREE }, "I measured your doorframe. For no reason. It's in my notebook. Next to the other measurements. Hm."),
  once(H(7), "I'm not an artist. I've said it. But the birds — they're the only thing I make that isn't for anyone. Except now."),
  once(H(3), "Hale and I made one thing together once. A gate. Iron frame, oak panel. Best gate on the mountain. We don't mention it."),
  once(H(8), "Grandad told me last night I'm the best mason since him. To my face. First time. I went outside and stood in the rain."),

  // ---- choices
  ask(H(1), ["Wall's leaning on your middle step. Prop it now and rebuild in spring, or tear it down today?"], [
    opt('Prop it, wait.', 15, "Sensible. Walls hate being hurried. So do I. Spring, then."),
    opt('Tear it down today.', 10, "Bold. Costs more. Sometimes that's right. Not this time. But I like the spine."),
    opt('What would you do?', 20, "Prop it. But you asked. Most people don't. That'll hold."),
  ]),
  ask(H(2), ["Anselm wants a bridge over his channel. For free. He's owed me for years. Do I build it?"], [
    opt('Build it. Friendship.', 15, "Friendship. Hm. He'd pay me in ducks. — Fine. A small bridge."),
    opt('Charge him fairly.', 10, "Fairly. Yes. He'd respect that. He'd sulk first. Then respect it."),
    opt('Trade him for help.', 20, "His hands on my next job. Good. One over two, two over one. Fair."),
  ]),
  ask(H(3), ["Pretty or strong. You only get one. Pick."], [
    opt('Strong.', 15, "Strong. Right answer. Most of the time. Hm."),
    opt('Pretty.', 5, "Pretty doesn't see winter. — Sometimes I wish it did."),
    opt('Strong things are pretty.', 25, "{e:blush}They — hm. Yes. That's what I'd say if I said things. Good."),
  ]),
  ask(H(5), ["Grandad wants to come up the Switchback with me. Two hours on a cold wall. Do I let him?"], [
    opt('Let him come.', 25, "{e:happy}Let him. Yes. He'll sit, he'll shout, he'll be happy. I'll bring the chair."),
    opt("It's too cold.", 10, "It is. He'll sulk. — I'll bring him a stone to look at instead."),
  ]),
  ask(H(6), ["If nobody ever knows who built a thing, does it still count?"], [
    opt('Yes. It stands.', 20, "It stands. That's what I tell myself. The builders signed nothing. Their walls still hold."),
    opt('Sign your work.', 15, "Sign it. Hm. Grandad says the same. I've never had the nerve."),
    opt('Someone always knows.', 25, "{e:surprised}Someone always — you've found one. A bird. Haven't you. Hm."),
  ]),
  ask({ ...H(7), ...FREE }, ["Your top step has the best view on the mountain. Bench for one or bench for two?"], [
    opt('For two.', 25, "{e:blush}For two. Right. Noted. Just a — measurement. For later."),
    opt('For one. I like quiet.', 5, "One. Fine. Quiet's good. — I'll make it wide, anyway. In case."),
  ]),

  // ---- courting
  say(COURTING, "Inspected your barn. Uninvited. Fixed a hinge. You'd not noticed it was going. I had. I notice you."),
  say(COURTING, "Bench is load-tested. For two. I sat on it alone this morning to check. Felt wrong. Needs two."),
  say(COURTING, "Grandad keeps winking at me. At supper. He's nearly eighty. He winks like a door that's lost a screw."),
  say(COURTING, "I'm not good at this. I'm good at things that last. So I'll do this slowly. Properly. Every course."),
  say(COURTING, "Tobin beat me on Saturday. I was looking at the door. You were coming in. Forty-two to forty-one. Your fault."),
  say(COURTING, "I carved a bird on your porch post. Bottom left. You can look. — You're looking. Good."),
  say(COURTING, "I keep my braid out of my collar now. Grandad says I'm 'showing off'. I'm not. — I'm a bit."),
  say(COURTING, "Measured your kitchen. For a table. Oak. Eight seats. You don't need eight. You'll need eight. Village is nosy."),
  say(COURTING, "Hale said to me, 'Hrm. Good choice.' About you. First time he's agreed with me on anything. Felt strange."),
  say(COURTING, "{e:blush}You leaned on my shoulder at the bench. I didn't move for an hour. Good footing, that shoulder."),
  say(COURTING, "Nessa said I've put something on a shelf. My shelf. Your letter. She laughed until she sat down."),
  say(COURTING, "When I'm on a ladder now I look down. At you. Holding it. Not frightened. Odd. Good."),

  // ---- partnered
  say(PARTNER, "Shop four days, farm three. Workshop corner in the shed's done. Every tool on a peg. Your hoe's on my peg. Move it."),
  say(PARTNER, "Grandad's on our bench every Sunday, holding court.", "He tells the chickens how to build a wall. They listen better than Pim."),
  say(PARTNER, "Fixed the steps. And the shutter. And the bit of fence the goat leans on. Leaning goat. Built for it now."),
  say(PARTNER, "Repairs on this farm cost you materials only. Policy. I've been reading Odessa. — It's love. Don't tell her."),
  say(PARTNER, "Our wall's got a bird on the cap-stone and nobody hides it. Every morning I walk past and pat it. Silly. Good."),
  say(PARTNER, "I built a window seat. Not useful. Not needed. Just for sitting. You sat in it. Best job I've done."),
  say(PARTNER, "You hum when you fix things. Badly. I hum back. Grandad says we sound like two saws in love."),
  say(PARTNER, "Breakfast's porridge. Lumpy. I'm out of practice cooking for someone who doesn't complain. Complain. It's how I know."),
  say(PARTNER, "Six years I kept a step standing for whoever came. Now I'm the one who came. Hm. Odd how that holds."),
  say(PARTNER, "Your hands are getting a mason's calluses. Here and here. I check them at night. That's not romance. It's — both."),
  say(PARTNER, "Frost tonight. I checked the joints. All of them. Then I checked you. You were asleep. Warm. Sound."),
  say(PARTNER, "{e:happy}I used to listen for cracks all night. Now I listen to you breathe. Steadier than any wall."),

  // ---- partnered with someone else
  line(TAKEN, ["Heard the news. Good. That'll hold.", "If your house needs another room, come to me first. Family rate. I'll still charge you."], { once: true, priority: 3 }),
  say(TAKEN, "How's the household? Doors shutting? Floors level? Tell me if not. I'll be up with a plane."),
  say(TAKEN, "You look settled. Like a wall that's found its footing. That's the best thing I know how to say."),
];

export default {
  id: ID,
  intro: [
    "Morning. You're the Ninth Step. I've seen your walls from the road. They need work.",
    "Ilka Brandt. Carpenter, mason. Barns, coops, bridges, terraces. If it stands, I can build it.",
    "That's not a criticism. Your walls held a long time with nobody looking. Good stone. Now somebody's looking.",
  ],
  lines,
  gift: {
    love: [
      "{e:happy}{item}. Now that's good. That's — good. Thank you. Really.",
      "{e:surprised}{item}! Where'd you get this? No. Don't tell me. I'll just enjoy it.",
      "{e:happy}This'll hold. This'll hold a lifetime. Thank you.",
      "{item}. You know me. Hm. I'll make something worth it.",
    ],
    like: [
      "{item}. Useful. Thank you.",
      "Good. {item}. That's a sound gift. Sound as a lintel.",
      "{e:happy}Thanks. I'll use {item}. I use everything.",
      "{item}. That'll hold. Thank you.",
    ],
    neutral: [
      "{item}. Thanks. I'll find it a shelf.",
      "Hm. {item}. All right. Thank you.",
      "{item}. That's — a thing. Thanks.",
      "Thank you. I'll put {item} by the stove. Somewhere dry.",
    ],
    dislike: [
      "{item}. It's — flimsy. Sorry. Not my sort of thing.",
      "Hm. That won't see winter. Thank you anyway.",
      "{e:sad}{item}. I'd only break it. Big hands.",
      "{item}. I'll give it to Grandad. He likes pretty things. I don't. Out loud.",
    ],
    hate: [
      "{e:angry}Rotten. That's rotten. Don't bring that near my timber.",
      "{e:angry}{item}? I scrape that off walls. Every spring. No.",
      "{e:angry}This crumbles. Look. It's crumbling now. Take it back.",
      "{e:angry}No. That's an insult to the trade. Somebody's trade. Not mine.",
    ],
    birthday: [
      "{e:surprised}Birthday. You remembered. Hm. Thank you.",
      "{e:happy}For my birthday? — Good. That's good.",
      "Grandad told you. He tells everyone. — Thanks.",
      "{e:blush}Thirty-two and somebody's giving me presents. Good. Good footing, you.",
    ],
  },
} satisfies DialogueDef;
