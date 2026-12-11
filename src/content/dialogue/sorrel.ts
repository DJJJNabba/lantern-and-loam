/**
 * Sorrel Vey — talk lines. Owner: dialogue-a. Voice reference: docs/design/cast.md §Sorrel.
 * Dry, deadpan, precise; names things by species and texture; ends warnings with "Once."; "Mm."; rarely asks a
 * question she could answer by looking (she gives orders instead: "Pick one."). Her lost sense of smell is never
 * mentioned before bond 7 (the bond-6 event is where she confesses); before that she only avoids noses.
 * Priority ladder: see wren.ts (0 everyday · 1 weather/late · 2 choices · 3 milestones · 4 festivals · 5 lanterns · 6 birthday).
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import { beats } from './_beats';

const ID = 'sorrel';
const ROMANCEABLE = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune'];
const status = (npc: string, s: 'courting' | 'partner'): Condition => ({ custom: { id: 'npc.status', args: { npc, status: s } } });
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const COURTING = status(ID, 'courting');
const PARTNER = status(ID, 'partner');
const TAKEN: Condition = { any: ROMANCEABLE.filter((n) => n !== ID).map((n) => status(n, 'partner')) };
const FREE: Condition = { not: TAKEN };
const AFTER_RAIN: Condition = { weather: ['clear', 'cloudy'], custom: { id: 'rained_yesterday' } };
const DAWN: [number, number] = [360, 510];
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
  ...beats('sorrel'),
  // ---- bonds 0–2
  say(H(0, 2), "Counter's open. Remedies left, fertilizers right. Don't mix them up. Someone did. Once."),
  say(H(0, 2), "You've got burdock seeds on your trouser hem. Seven. They'll be on your floor by tonight. Mm."),
  say(H(0, 2), "If it's a cough, I have syrup. If it's a rash, I have questions. If it's a mushroom, put it on the cloth."),
  say(H(0, 2), "The farmer. You've the look. Mud to the knee, hands like bark. Good. People who dig don't waste my time."),
  say(H(0, 2), "Doc Maren's through the back. If you're bleeding, go now. If you're not, wait your turn."),
  say(H(0, 2), "I'm grinding. Talk if you like. I'll listen with the half of my head that isn't counting."),
  say(H(0, 2), "That jar is ash-hood. Pretty, isn't — no. It isn't. It's grey and it's lethal. Don't admire it."),
  say({ ...H(0, 2), map: 'cedarhush' }, "Mind the logs. They're fruiting. Step where I step. You'll learn. Or you'll squash something rare."),

  // ---- bonds 3–5
  say(H(3, 5), "You again. Good. You look before you ask. Most people ask before they look."),
  say(H(3, 5), "Four hundred and twelve pages. Cedarhush fungi. Every cap, every gill, every spore print. Nearly half done."),
  say(H(3, 5), "Hollis and I walked the stream bend for three hours yesterday. She said 'Good' twice. I said 'Mm' once. A long talk."),
  say(H(3, 5), "Everything on that shelf cures something. That shelf, causes something. The third shelf is undecided."),
  say(H(3, 5), "Juno labelled my seed drawers while I was at the counter. Better than I do. I've said nothing. I'm furious. Mostly."),
  say(H(3, 5), "Candlestem. Pale, tall, one ring. Fine in broth. Its cousin looks the same and isn't. Learn the ring."),
  say(H(3, 5), "I check every jar twice. Habit. Better a slow apothecary than a famous one."),
  say(H(3, 5), "People leave a cup on the step at dusk to say come in. I leave a jar on the step to say stay out. Equally polite."),
  say(H(3, 5), "My mother writes from Ostry once a month. Lowland medicine. Everything comes in a bottle with a seal on it. Mm."),
  say(H(3, 5), "Russet bonnet. Rust-red, velvet cap. Only under old cedar. Named it myself. Don't tell the fox."),

  // ---- bonds 6–8
  say(H(6, 8), "Maren thinks I'll take over the surgery. I think she'll live forever out of spite. One of us is right."),
  say(H(6, 8), "I left a jar on someone's step last night. Don't ask whose. Don't look so pleased. It was nothing."),
  say(H(6, 8), "Being needed. That's the thing I'm bad at. Mushrooms don't need you. They just grow. It's restful."),
  say(H(7, 8), "You know now. About the nose. Don't look at it. — Mm. Thank you for not looking at it."),
  say(H(7, 8), "I identify everything by sight, touch, and notes. And I check twice. Now you know why I check twice."),
  say(H(7, 8), "Tell me what the shop smells like. Today. I write it in the back of the guide. 'Thursday: cedar, vinegar, you.'"),
  say({ ...H(6, 8), ...FREE }, "I wrote your name in the margin of my field guide. Next to the rare ones. Don't let it go to your head."),
  say({ ...H(6, 8), ...FREE }, "I find myself walking the edge of your farm. Checking the stumps for bracket fungus. That's all. Purely professional."),

  // ---- bonds 9–10
  say(H(9), "I told Maren everything. She said 'I know. Sit down.' I sat down. I'm still a little angry. And lighter."),
  say(H(9), "Juno's helping in the shop now. Two days a week. She's terrifying. I'm being needed and it isn't killing me."),
  say(H(9), "Describe the rain again. — No. Slower. I want to write it in the margin, under 'things worth having'."),
  say(H(9), "{e:happy}I keep smiling at the counter. Customers think something's wrong. Something is. It's you. Mm."),
  say(H(9), "The guide's last page has a mushroom on it that only grows in mist. I named it. You'll see. Don't guess."),

  // ---- spring
  say({ season: 'spring' }, "Mistbloom. Morels in the burn scar above the woodlot. Wrinkled, hollow, honest. Unlike their lookalikes."),
  say({ season: 'spring' }, "Bamboo shoots in Whisperstalk. Dig them before noon or they get bitter. Like people who miss breakfast."),
  say({ season: 'spring' }, "Spring tonic season. Everyone wants something 'to wake the blood'. I sell them nettle. It's nettle."),
  say({ season: 'spring' }, "Wild garlic everywhere. Maribel will be insufferable. She's already asked me twice. I've said yes twice."),
  say({ season: 'spring', ...H(3) }, "Fiddleheads. Cook them properly. Ten minutes. Not five. I've had a Pim in here. Once."),
  say({ season: 'spring', ...H(5) }, "The blossom viewing. Everyone under one tree. I sit under the next tree. I can see better from there."),
  // ---- summer
  say({ season: 'summer' }, "Highsun. Too dry for most caps. I gather flowers for tinctures and complain about it."),
  say({ season: 'summer' }, "Ticks in the long grass. Tuck your trousers into your boots. I'm not asking."),
  say({ season: 'summer' }, "Summer storms are good for one thing. The day after. Everything fruits at once. Then I don't sleep."),
  say({ season: 'summer' }, "Sunburn salve, third shelf. Aloe and cold tea. Doesn't cure foolishness. Helps with the redness."),
  say({ season: 'summer', ...H(3) }, "Firefly Vigil soon. Everyone walks in pairs. I walk the dark edge alone. Fewer people stepping on things."),
  say({ season: 'summer', ...H(6) }, "Chanterelles in the cedar duff after rain. Smell of apricot, Maren says. I'll take her word for it. Mm."),
  // ---- autumn
  say({ season: 'autumn' }, "Lanternfall. Mushroom season. I close at three and go back out with a lantern. Don't wait up."),
  say({ season: 'autumn' }, "Forty species this week. Four new to the guide. One new to the mountain, possibly. I'm being calm about it."),
  say({ season: 'autumn' }, "The cedar ears are up. Brown, rubbery, grow on dead wood like little listening shells. Good in soup."),
  say({ season: 'autumn' }, "Everyone's bringing me baskets to check. I've said 'no' forty times today. 'Yes' six. 'Absolutely not' twice."),
  say({ season: 'autumn', ...H(4) }, "I judge the forage table at Harvest Table. I'm fair. I'm told I'm 'fair in a frightening way'. Accurate."),
  say({ season: 'autumn', ...H(4) }, "My birthday's in autumn. Peak season. I spend it face down in a log. Best day of the year."),
  // ---- winter
  say({ season: 'winter' }, "Stillsnow. The logs are asleep. I write. Four pages a day. My hand cramps. Worth it."),
  say({ season: 'winter' }, "Winter is cough season. I make syrup by the barrel. Elderberry and honey. Juno stirs. Badly. Enthusiastically."),
  say({ season: 'winter' }, "Velvet-foot. Grows on dead elm in a frost. Orange caps in the snow. The only thing out there besides me."),
  say({ season: 'winter' }, "Frostbite salve, chilblain salve, cracked-hand salve. Winter is mostly salve. Mm."),
  say({ season: 'winter', ...H(3) }, "Maren's tired in winter. Two houses, the cold, Garrick's Tuesday 'mortal chill'. I carry her bag. She lets me."),
  say({ season: 'winter', ...H(5) }, "The Long Night. I'll stand at the back. I know the names they'll say. One of them I tried to treat."),

  // ---- weather
  now({ weather: 'rain' }, "Rain. The logs will be fruiting. I forage first and open late. I'll be insufferable until noon. Cheerfully."),
  now({ weather: 'rain' }, "Rain's the best day of the week. Everything drinks. Everything opens. Including me, a little. Don't tell."),
  now({ weather: 'rain', ...H(3) }, "You're dripping on the counter. There's a towel. It's clean. Probably. It's dried yarrow on one side."),
  now({ weather: 'storm' }, "Storm. The big cedar by the stream will drop a limb. Hollis says. Hollis is never wrong about limbs."),
  now({ weather: 'storm' }, "I'm not going out. Even I have limits. They're three degrees of wind past yours. But they exist."),
  now({ weather: 'mist' }, "Mist. Dewcap at the spirit path's mouth. Little silver hats. I went at dawn. For the specimens. Only."),
  now({ weather: 'mist' }, "In mist, Hollis says, fox prints at the path stones that aren't a fox. I sketch them. I don't follow them."),
  now({ weather: 'mist', ...H(4) }, "Mistmote lichen glows on the old walls in this. Specks drift toward it like moths. Sparks looking for home, they say."),
  now({ weather: 'mist', ...H(6) }, "They say the mist carries what you say up to the owl. I've said nothing in mist for two years. Just in case."),
  now({ weather: 'snow' }, "Snow. Nothing grows. I count jars. Two hundred and six. Some are empty. I count them anyway."),
  now({ weather: 'wind' }, "Wind. Spores everywhere. Half of Kettlewick will sneeze by noon. I've made extra. You're welcome."),
  now({ weather: 'wind' }, "Wind brings down branches. Branches bring bracket fungus, next year. The forest plans ahead. Unlike some."),
  now(AFTER_RAIN, "First dry day after rain. The caps are up and not yet eaten. Go to the cedars before noon. I'll be there."),
  now(AFTER_RAIN, "Sun after rain. Slugs everywhere. Juno's counting. I'm picking. We've agreed not to step on each other's work."),

  // ---- hours and places
  now({ time: DAWN, map: 'cedarhush' }, "Mushroom logs, six to half eight. Every day. Quiet. Don't talk. — That wasn't rude. That was instructions."),
  say({ map: 'int.apothecary', time: DAY }, "Counter. Ask, and I'll answer. Point, and I'll name it. Lick it, and I'll send you to Maren."),
  say({ map: 'int.apothecary', time: DAY }, "Mortar bench. Ginger root, dried, ground fine. Fen will sell it in the lowlands as 'rare spice'. It's ginger."),
  say({ map: 'kettlewick', time: [690, 780] }, "Noon in the herb garden. Thyme, sage, sorrel. Yes. My mother thought she was funny."),
  say({ map: 'kettlewick', time: [1140, 1260] }, "River bank at dusk. I watch nothing. Water, mostly. It's the one hour nobody asks me anything."),
  say({ map: 'int.apothecary', time: [1260, 1440] }, "Writing. Page two hundred and four. Russet bonnet. I've drawn it nine times. The cap still looks smug."),
  now({ time: LATE }, "It's late. Go home. If you're out here for a reason, it had better be a rare one. — Is it? Show me."),
  now({ time: LATE, weather: ['rain', 'storm'] }, "Soaked, at this hour. Here. Ginger tea. Drink all of it. That's not advice. That's the prescription."),

  // ---- days of the week
  say({ dayOfWeek: 2 }, "Wednesday. Shop's shut. Long loop: old cedar, Hollis's porch, Whisperstalk, the stream. Twelve miles. Bliss."),
  say({ dayOfWeek: 2, map: 'cedarhush' }, "Hollis is on her porch. We'll sit for ten minutes. Neither of us will speak. It's my favourite visit."),
  say({ dayOfWeek: [1, 5] }, "Fen's cart is up. They and I have an arrangement. It's called silence. It's about ginger."),
  say({ dayOfWeek: 6 }, "Sunday. I open, I glare, I sell cough syrup to people who were fine yesterday. Restday, technically."),

  // ---- festivals
  fest('spring', 12, "First Flush tomorrow. Tea everywhere. I'll be at the edge with a cup of black. Wren will understand. Wren won't look."),
  fest('spring', 25, "Blossom viewing tomorrow. Sister Yew's bowl of names. If you draw mine: no flowers. They die. I hate watching."),
  fest('summer', 10, "Paddy Splash tomorrow. Mud, ducks, Anselm shouting. I'll be on hand for the twisted ankles. Every year: four."),
  fest('summer', 26, "Firefly Vigil tomorrow. I walk the dark edge, past the last lantern. If you came along, you'd have to be quiet."),
  fest('autumn', 13, "Harvest Table tomorrow. I'm judging forage. Berto's entering a 'mushroom surprise'. I'm bringing a witness."),
  fest('autumn', 14, "Harvest Table. Kind comments only, Oriel says. I've prepared one for Berto. 'Mm.' It's very kind. For me."),
  fest('autumn', 27, "Lanternfall tomorrow. I write the same thing on my lantern every year. It's in nine-dot script. Badly. Nobody reads it."),
  fest('winter', 11, "Steam and Snow tomorrow. Ice fishing, Kesh's contest. I'll sit by his hole and say nothing. He likes that."),
  fest('winter', 27, "Long Night tomorrow. Nine-ingredient soup. I bring the mushrooms. Nobody argues with my mushrooms. Nobody."),
  big(6, { season: 'autumn', day: 7 }, "It's my birthday. Thirty. I spent the morning in a log. Exactly as planned. Mm.", "{e:happy}Someone left a jar on my step. Labelled. Juno's writing. I've got nothing to say about it."),
  big(4, { season: 'winter', day: 8 }, "Maren's birthday tomorrow. I'm giving her a new mortar. She'll say she doesn't need one. She'll use it daily."),

  // ---- the village
  say(undefined, "Berto fries chanterelle in butter until it gives up. I've reported him to the forest. The forest is considering."),
  say(undefined, "Maren rents my back room. She pays in advice. I'd rather the chimes. I take the advice."),
  say(undefined, "Kesh and I were the two quiet children. Now we're the two quiet adults. It's worked out."),
  say(undefined, "Juno's ten and has never eaten a thing she found. Better record than most adults. Better than Pim's."),
  say(undefined, "Hollis says 'Good'. I say 'Mm'. We've had entire arguments that way. She usually wins."),
  say(undefined, "Fen's 'rare lowland spice' is ginger. From Whisperstalk. I've watched them dig it. Twice."),
  say(H(2), "Pim ate a red cap on a dare last spring. Not a dangerous one. I told him it was. He's been very polite since."),
  say(H(2), "Garrick swears he ate a glowing cave mushroom and saw the future. He saw the inside of Maren's surgery."),
  say(H(3), "Dorian asked me to name a mushroom after him. I said I'd need one that's tall, pale and lost. I'm looking."),
  say(H(3), "Lune's painting the guide's illustrations. She gives every mushroom eyelashes. I take them off. She puts them back."),
  say(H(4), "Tobin brought me a cut-flower bouquet once. To apologise for something. I made him plant the roots. Still growing."),
  say(H(4), "Thessaly sends me fish heads for the garden. 'Good for the soil, pet.' It is. I've stopped asking how she knew."),
  say(H(5), "Ilka built my shelves. Not a single one sags. She tested them with a sack of salt and her grandfather."),

  // ---- the lanterns
  say({ notFlag: 'rite.grove' }, "The spirit paths closed twenty years ago. Hollis got lost once, a whole night, in woods she'd walked since six."),
  say({ notFlag: 'rite.grove', ...H(3) }, "Fewer caps every year. Sparse, wormy, late. The woods aren't dying. They're tired. There's a difference."),
  lit('loam', "Your soil's breathing. Literally — the mycelium on your lower field is white as frost. Brumble did that. Mm."),
  lit('leaf', "Wren came in for a sleeping draught. For joy, she said. I gave her chamomile and told her joy wears off. It hasn't."),
  lit('stream', "Kesh rowed out. Across. I watched from the dock. Neither of us said anything. It was the best conversation we've had."),
  lit('grove', "The spirit paths are lit. I walked one at dawn. On the stones only. I didn't look back.", "{e:happy}There are caps in the glade I've never seen. Four. I wept on one. Don't tell Hollis."),
  lit('hearth', "Steam at Steamrest again. Berto's thrilled. Oben will eat his cooking and like it. Spirits have no standards."),
  lit('stone', "The lower Stair's open. Cave mushrooms, Garrick says. Glowing ones. Bring me some. Gloves on. Once."),
  lit('herd', "Silk moths on the upper meadow. And the goats are fatter. Bram brought me cheese. That's three words for him."),
  lit('craft', "Night market. Lune painted my shop lantern. There's a mushroom on it. With eyelashes. I'm keeping it."),
  lit('moon', "All nine. Hush is awake. People are remembering names they'd lost. Thessaly remembered her grandmother's lullaby.", "My mother wrote. She says the city is very loud tonight, and she thought of home. Mm."),
  say({ flag: 'rite.grove', weather: 'mist', ...H(5) }, "Mist, and the paths are lit. Rule five: if you hear your name, answer with something you love. I said 'cedar'."),

  // ---- your grandmother
  say(H(2), "Mistress Lark brought me every odd cap she found for fifty years. My mother's ledger has her name on every page."),
  say(H(4), "She left the ninth furrow empty and grew mushrooms in it. I told her that wasn't what it meant.", "She said 'Brumble likes it.' Then she gave me a basket of them."),
  say(H(6), "She knew she was ill. She came for willow bark and told me not to write it down.", "I didn't. I wrote 'willow bark, one'. Nothing else. That was the deal."),

  // ---- you
  news({ skill: { id: 'foraging', min: 4 } }, "You've learned to look down. Your baskets are getting interesting. — That's the nicest thing I say to anyone."),
  news({ skill: { id: 'foraging', min: 8 } }, "Your foraging basket last week had three species I'd only seen once. I've added a page. Your name's in the corner."),
  news({ skill: { id: 'farming', min: 6 } }, "The stumps on your top step are sprouting brackets. Good soil, good rot. You're farming fungus by accident."),
  news({ flag: 'farm.glasshouse' }, "Glasshouse. Warm and damp all year. Do you know what grows in warm and damp? Everything I love. I'll visit."),

  // ---- once
  once(H(1), "The twig in my hair is cedar. I lost my last hairpin in a log in 1201. The twig works better."),
  once(H(2), "I have forty-one pockets in this coat. I know what's in all of them. Pocket thirty is a frog. He's fine."),
  once(H(2), "I named a slime mould after Berto. It's yellow and spreads over everything. He's honoured. He shouldn't be."),
  once(H(3), "I don't like sweets. Everyone assumes I'm being difficult. I'm being honest. Sugar's a mask."),
  once(H(3), "When I was eight I tried to cure Kesh's hiccups with a fern. He stopped hiccupping. Out of fear."),
  once(H(4), "I've never once been sick. Maren says it's luck. It's terror. Germs can tell."),
  once(H(4), "The spirit path's start stone has a spiral carved on it. I put my hand on it every mist morning. Science."),
  once(H(5), "I write to my mother about mushrooms. She writes back about the hospital. We've never discussed anything else. It works."),
  once(H(5), "I can identify ninety-one species by touch alone. Blindfolded. Juno tested me. She's got a chart."),
  once(H(6), "I keep perfumes off the shelf. People think it's principle. — It's something else. Not today."),
  once(H(6), "I leave remedies on doorsteps at night. Unsigned. If they know it's me, they'll thank me. Unbearable."),
  once({ ...H(7), ...FREE }, "I asked you once what a spore print smelled like. You answered. I wrote it down. That page is creased from reading."),
  once(H(7), "I loved rain. The smell of it. Two winters ago a fever took that. I can still hear rain. I listen harder now."),
  once(H(8), "I keep a list. Things I can't smell anymore. Next to each, someone's description. Yours are the longest."),
  once(H(3), "Hollis gave me a hand lens when I was twelve. Brass. I've broken it twice and fixed it twice. It's mostly glue."),

  // ---- choices
  ask(H(1), ["Two caps. One's edible. One isn't. They look the same. Pick one."], [
    opt('Neither.', 20, "{e:happy}Correct. You'd be amazed how few people say that. I'm almost moved."),
    opt('The left one.', 5, "Wrong. Once. You'd have been wrong once. Learn the ring."),
    opt('Ask you first.', 15, "Good. Asking's the second-best answer. Not touching is the first."),
  ]),
  ask(H(2), ["Maren says I should sell sweet syrups. People like sweet. I'd rather sell what works. Decide."], [
    opt('Sell what works.', 15, "Mm. Agreed. Though you say that like someone who's never had to swallow it."),
    opt('Sweeten what works.', 20, "A spoon of honey. Not sugar. — Fine. You're both right. Don't tell her."),
  ]),
  ask(H(3), ["Someone needs a remedy I can make. They'll thank me if they find out. Choose: sign it, or don't."], [
    opt("Don't sign it.", 10, "Right. Being thanked is a kind of debt. I don't like owing."),
    opt('Sign it.', 20, "{e:surprised}Sign it. Let them know. — Mm. That's the harder one. I'll think about it."),
    opt('Let Juno deliver it.', 15, "Ha. She'd tell everyone on the way. — Useful. Terrible. Useful."),
  ]),
  ask(H(4), ["Hollis got lost once, in mist. A whole night. Tell me what you'd do if it were you."], [
    opt('Stay still till morning.', 15, "Sensible. That's what she did. She said it was the longest night of her life."),
    opt('Follow a light.', 20, "Follow a light, never a voice. The old rule. You listen. — Good."),
    opt('Walk on. Trust the path.', 5, "That's how people go missing. Once. Don't."),
  ]),
  ask(H(6), ["My guide has four hundred pages and nobody to read it. Tell me why I write it anyway."], [
    opt('For whoever comes next.', 25, "{e:sad}For whoever comes. — That's what your grandmother said about the wall. Yes."),
    opt('Because you love it.', 15, "Love. Mm. Fine. I love it. That's not a reason. It's the only one."),
    opt("I'd read it.", 20, "{e:blush}You'd read four hundred pages about fungus. — Noted. Don't take it back."),
  ]),
  ask({ ...H(7), ...FREE }, ["Tell me what today smells like. Here. Now."], [
    opt('Cedar and rain.', 20, "Cedar and rain. Written. That's the best day in the book."),
    opt('Mostly you.', 25, "{e:blush}Mostly — mm. I'm not writing that down. — I'm writing that down."),
    opt('Vinegar. Sorry.', 15, "{e:happy}Ha. Honest. The pickling crock's open. Thank you. That's useful."),
  ]),

  // ---- courting
  say(COURTING, "I foraged the edge of your farm this morning. For science. I left three jars on your crate. Labelled."),
  say(COURTING, "Maren said 'You're humming.' I said I wasn't. I was. Don't tell her she was right. She knows."),
  say(COURTING, "Describe the rain again. You said 'like a clean stone'. I've thought about it for a week. It's perfect."),
  say(COURTING, "I've started leaving the shop door open at dusk. People come in. I talk to them. Your fault."),
  say(COURTING, "Hollis nodded at me today. A long nod. Then she said 'Good.' That's about you. Hollis approves."),
  say(COURTING, "{e:blush}I wrote 'proposal of sorts' in my journal and underlined it. Then I underlined it again. Mm."),
  say(COURTING, "I brought you a cap I found. It's not rare. It's just round and pleased with itself. It reminded me of you."),
  say(COURTING, "Kesh asked if I'm happy. I said 'Mm.' He said 'Mm.' Then he smiled. That's the whole story."),
  say(COURTING, "I don't like being needed. You don't need me. You just want me around. I've decided that's different."),
  say(COURTING, "Juno saw us on the river bank. She's drawn a diagram. With arrows. I've confiscated it. I'm keeping it."),
  say(COURTING, "You held the door when my hands were full of jars. Nobody does that. They tell me to put the jars down."),
  say(COURTING, "When you describe things to me, you close your eyes. I watch you do it. That's my favourite part."),

  // ---- partnered
  say(PARTNER, "The drying shed's up. Mushrooms on every rack. The farm smells of earth, I'm told. Good. Tell me daily."),
  say(PARTNER, "Shop's open four days now. Juno does one. The rest, I'm here. Your top-step logs are fruiting beautifully."),
  say(PARTNER, "I put a jar of salve by your boots. For your hands. They're terrible. I'm fond of them anyway."),
  say(PARTNER, "Morning. Tell me what the kitchen smells like. — Toast and woodsmoke. Good. I'll write it under 'home'."),
  say(PARTNER, "I came in wet from the logs and you'd lit the fire before I asked. I'm not used to being expected. I like it."),
  say(PARTNER, "Maren visits on Restday and sits on our porch. She says 'You look well.' Then she checks my pulse anyway."),
  say(PARTNER, "Rain last night. You woke me to tell me it smelled like stone and green. Then you went back to sleep. Mm."),
  say(PARTNER, "I named a new species after the farm. Not you. The farm. You'd go red. — You're going red. See."),
  say(PARTNER, "Your duck ate a cap off my rack. A safe one. I checked. I've added the duck to the guide. Page four-thirty."),
  say(PARTNER, "Being needed. I thought it'd feel like a trap. It feels like a coat with the right number of pockets."),
  say(PARTNER, "{e:happy}You laughed in your sleep. I don't know what at. I lay there and smiled at the ceiling like an idiot."),
  say(PARTNER, "Field guide, second edition. You'll write what things smell like. I'll write what they are. Co-authors."),

  // ---- partnered with someone else
  line(TAKEN, ["I heard. Congratulations. That's not dry. I mean it. — Mm.", "If either of you ever eats something foolish, come to me first. Not Maren. Me."], { once: true, priority: 3 }),
  say(TAKEN, "How's your household? Healthy? Good. Hands? Terrible, I see. Salve, third shelf. On the house."),
  say(TAKEN, "You look settled. It suits you. Like moss on a north wall. That's a compliment. Moss is very loyal."),
];

export default {
  id: ID,
  intro: [
    "Mm. The new farmer. Don't touch the green jars. Don't touch the brown jars either, actually.",
    "Sorrel Vey. Apothecary. Remedies, fertilizers, and opinions about mushrooms. The opinions are free.",
    "If you find something growing on a log and you're not sure, bring it here. Don't taste it. Don't — just don't.",
  ],
  lines,
  gift: {
    love: [
      "{e:surprised}{item}. Where did — no. Don't tell me. Let me guess. — I can't. {e:happy}Mm. Mm!",
      "{e:happy}{item}! This is going in the guide. With a note. 'Brought by someone who looks down.'",
      "{e:happy}You found {item}. On purpose? — Good. I'm going to be pleasant for the rest of the day.",
      "{e:surprised}I don't have one of these. Not in the guide, not on the shelf. — Thank you. Truly.",
    ],
    like: [
      "{item}. Useful. Thank you. I'll find it a jar.",
      "Mm. {item}. That's good. I approve. Don't make a habit — no, do. Make a habit.",
      "{item}. Good choice. Most people bring me flowers. You bring me things that last.",
      "{e:happy}{item}. That's going on the second shelf. The good shelf.",
    ],
    neutral: [
      "{item}. Thank you. It's — a thing you've given me. Mm.",
      "{item}. I'll put it somewhere. Not the jars. Somewhere.",
      "Thank you. {item}. Unremarkable, but thank you.",
      "{item}. All right. I'll find a use. Possibly compost.",
    ],
    dislike: [
      "{item}. No. — Thank you. But no. Too much — no.",
      "{e:sad}Sweet. I don't do sweet. You'd know that if you'd looked at my shelves.",
      "{item}. I'll give it to Juno. She likes things like that. I don't.",
      "Mm. {item}. Not for me. I'll smile anyway. There. That was it.",
    ],
    hate: [
      "{e:angry}Cut flowers. They'll be dead by Thursday. I'll have to watch. Take them back.",
      "{e:angry}This mushroom has been cooked until it surrendered. Who did this. Was it Berto.",
      "{e:angry}{item}. No. Take it out of my shop before it does something.",
      "{e:angry}I'm going to put this in the bin and we're never going to discuss it.",
    ],
    birthday: [
      "{e:surprised}My birthday. You noticed. Hm. — Thank you. I'll pretend that's normal.",
      "Thirty. Mm. Not a bad age for a mushroom. — Thank you.",
      "{e:happy}A birthday gift. Juno's been talking, hasn't she. — It's fine. It's — nice.",
      "{e:blush}Don't sing. Please. — Thank you. That's enough.",
    ],
  },
} satisfies DialogueDef;
