/**
 * Tobin Hask — talk lines. Owner: dialogue-a. Voice reference: docs/design/cast.md §Tobin.
 * Loud, warm, rhythmic; "Listen—!"; invents words; lets a hummed note finish a sentence; laughs first, then louder.
 * Priority ladder: see wren.ts (0 everyday · 1 weather/late · 2 choices · 3 milestones · 4 festivals · 5 lanterns · 6 birthday).
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import { beats } from './_beats';

const ID = 'tobin';
const ROMANCEABLE = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune'];
const status = (npc: string, s: 'courting' | 'partner'): Condition => ({ custom: { id: 'npc.status', args: { npc, status: s } } });
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const COURTING = status(ID, 'courting');
const PARTNER = status(ID, 'partner');
const TAKEN: Condition = { any: ROMANCEABLE.filter((n) => n !== ID).map((n) => status(n, 'partner')) };
const FREE: Condition = { not: TAKEN };
const AFTER_RAIN: Condition = { weather: ['clear', 'cloudy'], custom: { id: 'rained_yesterday' } };
const DAWN: [number, number] = [360, 480];
const DAY: [number, number] = [450, 1020];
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
  ...beats('tobin'),
  // ---- bonds 0–2
  say(H(0, 2), "Mind the apron! It jingles. Three bells on the strings. So Dad can hear me coming. Or so I can't sneak. Ha!"),
  say(H(0, 2), "Need a hoe sharpened? Dad does hoes. I do hoes too. Then at five o'clock — dum-dee-DUM — I do bells."),
  say(H(0, 2), 'Listen — no, listen. Hear the eaves? That one by the Pantry is called Gossip. It never stops.'),
  say(H(0, 2), "You're the farmer! From the bottom step! I could hear your cart from the forge. Left wheel. Wants grease."),
  say(H(0, 2), "Don't stand there, the sparks jump. — Ha! Not at you. They like Dad. They know he can't feel them."),
  say(H(0, 2), "Ninth Step's a long walk down. You'll get legs like a goat. Bram's goats. The fast ones."),
  say(H(0, 2), "Dad's grumbling at a ploughshare. Don't take it personally. He grumbles at the weather, too. And soup."),
  say({ ...H(0, 2), map: 'int.smithy' }, "Welcome to Hask Forge! Hot, loud, and smells of my dad. Mind your eyebrows."),

  // ---- bonds 3–5
  say(H(3, 5), "Listen —! I tuned a chime to the noon gong. Now they argue every day at twelve. Clangsome! I love it."),
  say(H(3, 5), "Dad calls my bells toys. Then I catch him tapping them with his fingernail. Listening. Hrm, he says."),
  say(H(3, 5), "Ninety-one bells cracked in the cooling. Ninety-one! The ninety-second is going to sing. — Or crack. Ha!"),
  say(H(3, 5), "Pim follows me round like a spark. He wants to lift the anvil. I let him lift the little one. He's nine."),
  say(H(3, 5), "Lune lights the lanterns, I tune the chimes. Dusk is our shift. We're the night watch. A very jingly one."),
  say(H(3, 5), "Ilka and me — forty-one to forty. Arm-wrestling. Me forty-one. She says forty-one to forty-one. She's wrong."),
  say(H(3, 5), "I make up words when the real ones are too small. 'Clangsome.' 'Bongish.' Dad says I'll run out. I won't."),
  say(H(3, 5), "Copper, a little tin, and patience. That's a bell. I've got copper and tin. — Dum-de-dum. Working on it."),
  say(H(3, 5), "You laugh like a hand bell. Short, bright, one good ring. That's a compliment! From me it's the best one."),
  say(H(3, 5), "Mum's the Sister at the shrine. Yew. You know her. — Yes, that's my mum. The calm one. I got Dad's half."),

  // ---- bonds 6–8
  say(H(6, 8), "Loudest man on the mountain, they call me. I'm loud so nobody hears the quiet bits. — Ha. Forget I said that."),
  say(H(6, 8), "Dad's going to hand me the forge key one day. I'll say thank you. I practise it. It comes out wrong."),
  say(H(6, 8), "Mum left the year the shrine bell cracked. I was six. Both things broke. Only one of them can be recast."),
  say(H(6, 8), "I've got a chest of tunes I've never played. Little ones. Scratched on slate. I'll show you. One day. Maybe."),
  say(H(6, 8), "When it's very quiet I start humming. I can't help it. Quiet sounds like something's about to go wrong."),
  say(H(6, 8), "You know what I like about you? You listen to the whole chime. Most people walk off on the third note."),
  say({ ...H(6, 8), ...FREE }, "I keep finding reasons to walk down to the Ninth Step. 'Checking the flume brackets.' They're fine. You're fine."),
  say({ ...H(6, 8), ...FREE }, "{e:blush}Every time you come up the road I lose count of my hammer strokes. Dad's noticed. He said nothing. Loudly."),

  // ---- bonds 9–10
  say(H(9), "I said a true thing to Dad out loud and the forge didn't fall down. You were right. Don't let it go to your head."),
  say(H(9), "Listen. — No, really listen. That's the wind on your porch chime. That's our note. I'll stop talking now."),
  say(H(9), "I used to think quiet meant something was wrong. With you it means everything's fine. Strange. Lovely."),
  say(H(9), "I hummed your name into a bell mould. Bronze doesn't care what you hum. I did it anyway. It came out perfect."),
  say(H(9), "{e:blush}You make me want to finish my sentences. That's a lot to ask of a man. I'm trying. — Dum-de —. See?"),

  // ---- spring
  say({ season: 'spring' }, "Mistbloom! Wet wind, every chime half a note flat. I go round with a little file. Spring tuning."),
  say({ season: 'spring' }, "Spring's when everybody needs a hoe. All at once. Dad turns into a grunt with arms. I'm a grunt with bells."),
  say({ season: 'spring' }, "Blossom on the forge roof. It lands on hot iron and goes — tsss! — like a tiny kettle. My favourite sound in spring."),
  say({ season: 'spring' }, "I'm building the chime arch for the blossom viewing. Forty chimes. Pim's carrying the ladder. Pray for the ladder."),
  say({ season: 'spring', ...H(3) }, "Frogs in the forge trough again. Pim. Every spring. Dad pretends to be furious. He's named one."),
  say({ season: 'spring', ...H(5) }, "Spring nights are the best for casting. Cool air, slow cooling, fewer cracks. Fewer. Not none. Ha!"),
  // ---- summer
  say({ season: 'summer' }, "Highsun! Forge-hot and sun-hot. I sweat like a quench barrel. Stand back, it's for your own good."),
  say({ season: 'summer' }, "Summer evenings the chimes barely move. Still air. I tap them myself on the way past. They miss it."),
  say({ season: 'summer' }, "Paddy Splash soon. Me and Ilka plant rice like a machine. A loud machine. Anselm hates us."),
  say({ season: 'summer' }, "Too hot for noodles. I eat them anyway. Spicy ones. Maribel says I'm the only man who sweats AND orders more."),
  say({ season: 'summer', ...H(3) }, "Fireflies by the casting pit! They like the warm sand. I sat and watched them till the bronze went cold. Worth it."),
  say({ season: 'summer', ...H(4) }, "My birthday's early summer. Dad gives me the same thing every year. A file. A good one. I've got twenty-six."),
  // ---- autumn
  say({ season: 'autumn' }, "Lanternfall! Cold mornings. Iron likes cold. Dad hums when it's cold. Don't tell him I told you."),
  say({ season: 'autumn' }, "Leaves in the chimes! They get stuck between the tubes and go thunk. A sad note. I pick them out."),
  say({ season: 'autumn' }, "Harvest tools. Sickles, sickles, sickles. Then a bell. Then sickles. Autumn rhythm. Dum, dum, ding."),
  say({ season: 'autumn' }, "Roasted chestnuts on the forge lip. Two minutes each side. Dad's recipe. His only recipe."),
  say({ season: 'autumn', ...H(4) }, "At Lanternfall the river carries all the little lights off. Every year I ring a chime for each one. Quietly."),
  say({ season: 'autumn', ...H(6) }, "Autumn is when I miss Mum most. I don't know why. She's only up the steps. Silly. — Isn't it?"),
  // ---- winter
  say({ season: 'winter' }, "Stillsnow! Forge is the warmest place in Kettlewick. Everybody comes to 'look at a hinge'. Ha!"),
  say({ season: 'winter' }, "Cold bronze sings higher. In winter every chime goes up a hair. The whole village sounds younger."),
  say({ season: 'winter' }, "Steam and Snow fair soon. I'm building a snow bell. Packed snow, ice clapper. It rings once. Then it's a puddle."),
  say({ season: 'winter' }, "Dad carries charcoal to the shrine the first week of winter. Every year. To Mum. Neither of them mentions it."),
  say({ season: 'winter', ...H(3) }, "Winter's for chess. Mum loses every Friday. In winter she loses faster. More time for tea after. Clever."),
  say({ season: 'winter', ...H(5) }, "Long Night soon. If I ever cast the shrine bell, I'll ring it that night. Nine times. One for each."),

  // ---- weather
  now({ weather: 'rain' }, "Rain on hot iron! Hisses like applause. Don't tell Dad. He'd make me stand outside and listen properly."),
  now({ weather: 'rain' }, "Rain day. Forge till noon, then my bench at home. Little chimes. Rain's good for fiddly things."),
  now({ weather: 'rain', ...H(3) }, "You're drenched! Come stand by the forge. Not that close! You'll steam. — Ha! You're steaming."),
  now({ weather: 'storm' }, "Storm! Thunder's just the mountain casting a bell and dropping it. Every time. Butterfingers."),
  now({ weather: 'storm' }, "Took the chimes in off the posts. Storms tangle them. Last time Gossip ended up in Odessa's rain barrel."),
  now({ weather: 'mist' }, "Mist! Sound goes funny in it. A chime on the left rings from the right. Follow lights in mist, never voices."),
  now({ weather: 'mist' }, "Mist's the Grandmother breathing out. Mum says. Everything goes soft. Even me. A bit. For a morning."),
  now({ weather: 'mist', ...H(4) }, "I want to hang chimes at every bend of the Switchback. So in mist you can find the road by ear. Nine bends, nine notes."),
  now({ weather: 'mist', ...H(6) }, "They say promises made in mist go up to Hush. I made one this morning. To a bell. Don't laugh. — Fine, laugh."),
  now({ weather: 'snow' }, "Snow! I cleared the square at dawn. Nobody asked. Nobody has to. That's the point of snow."),
  now({ weather: 'snow' }, "Snow muffles everything. Even the chimes sound like they're under a blanket. I hate it. I love it. Both."),
  now({ weather: 'wind' }, "Wind! Every chime in Kettlewick's arguing! Listen to them! What a racket! I made all of that!"),
  now({ weather: 'wind' }, "Wind days I walk the village just to hear the chimes. It's like visiting all my children at once. Loud children."),
  now(AFTER_RAIN, "Sun after rain! The chimes dry out and go back in tune by themselves. Clever things. Cleverer than me."),
  now(AFTER_RAIN, "Everything's dripping and shiny. The whole square looks freshly polished. Like a new bell. Ding!"),

  // ---- hours and places
  now({ time: DAWN }, "Morning! Breakfast's at six in our house. Dad eats standing up. I eat sitting down. That's the rebellion."),
  say({ map: 'int.smithy', time: DAY }, "Second anvil, bellows, quench. Dad shouts 'hotter', I pump harder. It's a song, really. A short one."),
  say({ map: 'int.smithy', time: DAY }, "Listen — Dad's hammer goes TANG-tang, TANG-tang. Mine goes tang-TANG. We've never matched. We keep trying."),
  say({ map: 'kettlewick', time: [690, 780] }, "Noon noodles! Stool number one. Mine. Carved my initial under it. Maribel knows. She charges me extra."),
  say({ map: 'kettlewick', time: [1020, 1140] }, "Casting pit! Sand, moulds, a pot of bronze. Stand behind the line. That's the line. You're on the line."),
  say({ map: 'kettlewick', time: [1140, 1230] }, "Chime post. Lune lights, I tune. Listen — she's three posts away. Hear her? No? I can. She hums flat."),
  say({ map: 'int.inn', time: [1230, 1380] }, "Supper at the inn. Berto does a fish stew with an opening speech. I only come for the speech."),
  say({ map: 'int.hask_house' }, "This is home. That chair is Dad's. That one's mine. That box under his bed — I'm not supposed to know about it."),
  now({ time: LATE }, "Still up? Me too. I can't sleep without the forge ticking as it cools. Tick, tick. Like a big clock."),
  now({ time: LATE, weather: ['rain', 'storm'] }, "Out in this, this late? Here. My coat. It smells of smoke. It's warm though. Keep it till Friday."),

  // ---- days of the week
  say({ dayOfWeek: 4, map: 'kettlewick' }, "Friday! Forge is shut, so I'm in the casting pit all morning. Then chess with Mum. She'll lose. She'll love it."),
  say({ dayOfWeek: 4, map: 'shrine_ruins' }, "Chess After Noon, it says on the gate. Mum's losing on purpose. I think. Can you lose by accident that often?"),
  say({ dayOfWeek: 2, time: [1080, 1400] }, "Wednesday. I walk the first half of Lune's round with her. Carry the oil. Mostly I talk. She lets me."),
  say({ dayOfWeek: 6, map: 'hollow_stair' }, "Sunday on the Lodge porch. Garrick tells the cave-bear story. It's a raccoon. It gets bigger every Sunday."),
  say({ dayOfWeek: 5, time: [1080, 1260] }, "Saturday. Arm-wrestling at the inn at six. Ilka. The rematch of the rematch. Come and shout for me."),
  say({ dayOfWeek: [1, 5] }, "Fen's up today with Butter. I bought a 'lowland bell' off them once. It was one of mine. I sold it to them first."),

  // ---- festivals
  fest('spring', 12, "First Flush tomorrow. Tea. Lots of tea. I'll be there for the dumplings. And to cheer for Wren. Very loudly."),
  fest('spring', 25, "Blossom viewing tomorrow! My chime arch is up. Forty chimes. Thirty-nine in tune. Find the wrong one. Ha!"),
  fest('spring', 26, "Blossom day! At noon everyone goes quiet to watch the petals. That's the one minute a year I manage it."),
  fest('summer', 10, "Paddy Splash tomorrow! Me and Ilka. Rows so straight Anselm will weep into his ducks."),
  fest('summer', 26, "Firefly Vigil tomorrow. Everyone walks quiet. I'm terrible at it. Last year I counted out loud. Twice."),
  fest('autumn', 13, "Harvest Table tomorrow. I'm bringing spicy noodles. Too spicy. Berto will cry. He cries anyway, but still."),
  fest('autumn', 27, "Lanternfall tomorrow. I'm hanging a chime on Lantern Bridge so the little lights get a send-off. Ding."),
  fest('winter', 11, "Steam and Snow tomorrow! My snow bell's going to ring this year. Last year it fell on Garrick. He told it differently."),
  fest('winter', 27, "Long Night tomorrow. Mum lights the brazier. Dad stands at the back. I stand in the middle. Like always."),
  fest('winter', 28, "Long Night. Everyone lights a door. I've got the forge door. Dad lets me. He watches. Says nothing. It's nice."),
  big(6, { season: 'summer', day: 2 }, "Birthday! Twenty-seven! Dad gave me a file. Mum gave me a slate of old bell records. Best day! Dum-de-DUM!"),
  big(4, { season: 'winter', day: 17 }, "Dad's birthday tomorrow. I've made him a hook. Just a hook. A perfect one. He'll say 'hrm'. That's love."),
  big(4, { season: 'winter', day: 14 }, "Mum's birthday tomorrow. I always give her a chess piece I've cast. She's got a whole board now. Still loses."),

  // ---- the village
  say(undefined, "Dad's three moods: hot, hotter, and 'where are my tongs'. They're in my back pocket. They're always in my back pocket."),
  say(undefined, "Lune names every lantern. I name every chime. We should start a club. A very small one. Two members. Loud and quiet."),
  say(undefined, "Ilka cheats by being stronger than me. I've told her. She said 'Yes.' Just 'Yes.' Infuriating."),
  say(undefined, "Garrick's the best ore-finder that ever lived and the worst liar. I'd follow him into the Stair any day. Not far."),
  say(undefined, "Pim asked if I could lift him and an anvil at once. I did. Now he tells everyone. The anvil was a small one."),
  say(undefined, "Maribel's spicy soup is the only thing hotter than our forge. I've done tests. With a thermometer. Dad confiscated it."),
  say(undefined, "Bram's goats wear my bells. Forty goats, forty notes. He knows every goat by its bell. So do I, now. Marigold's flat."),
  say(H(2), "Kesh fishes with Dad on Fridays. Neither of them talks. Dad comes home looking like he's been to a party."),
  say(H(2), "Dorian asked me how a bell works. I told him. For an hour. He took notes. Nobody's ever taken notes."),
  say(H(3), "Hollis brought me an owlet once with a hurt wing. 'Hold it,' she said. I've never been so quiet in my life."),
  say(H(3), "Thessaly calls me 'the big minnow'. I'm the biggest person in Kettlewick. I'm still a minnow. I like her."),
  say(H(4), "Wren. I followed her round like a lost goat for years. She always knew. She was kind about it. Kinder than I deserved."),
  say(H(4), "Old Stellan says iron is stone that gave up. Dad says stone is iron that never tried. They should get married."),
  say(H(5), "Mum calls me the loudest man on the mountain and the gentlest. I asked which one she likes. She moved a pawn."),

  // ---- the lanterns
  say({ notFlag: 'rite.moon' }, "The shrine bell's been cracked twenty years. Dusk sounds wrong without it. Like a song with a hole in it."),
  say({ notFlag: 'rite.herd', ...H(3) }, "Bram says his lead goats used to wear bells so a spirit could count them. Tuft. I'd like to be counted."),
  lit('loam', "Brumble! A toad as big as a cart, on your farm! Pim's furious he slept through it. I'm a bit furious too."),
  lit('leaf', "The Leaf lantern! Wren's been crying in the garden, Maribel says. Happy crying. I hung a chime on the gate. Small."),
  lit('stream', "Kesh rowed past the dock yesterday and nodded at me. A nod! From Kesh that's a brass band."),
  lit('grove', "Spirit paths open! Mum says mist up there sounds like a bell rung under water. I have to hear that."),
  lit('hearth', "Hot springs! I sat in one till my ears rang. Mine always ring. This was a nicer ring. Oben's ring."),
  lit('stone', "Deeper Stair means deeper ore. Moonsteel, Garrick says. Listen — a moonsteel bell. Imagine the note!"),
  lit('herd', "Tuft's lantern has a wind-bell inside it! Someone cast that hundreds of years ago. I want to shake their hand.", "And Bram wants nine new leader bells for the upper meadow. Nine! I'll tune them as a chord."),
  lit('craft', "A night market! I'm selling chimes off a pole. Vesper loves a crooked lantern. Hope the moth likes crooked chimes."),
  lit('moon', "When the owl woke, every bell on the mountain rang once. By itself. Mine too.", "{e:sad}I sat down in the yard and couldn't get up for a while. Dad sat with me. Neither of us said anything."),
  say({ flag: 'rite.craft', time: [1140, 1440] }, "Night market lights and my chimes. The square sounds like it did when Dad was a boy, he says. He smiled. Once."),

  // ---- your grandmother
  say(H(2), "Mistress Lark bought my first chime when I was twelve. Paid in turnips. Hung it on her porch. Is it still there?"),
  say(H(4), "She said my chimes sounded like someone laughing in the next room. Best thing anyone's said about my work. Ever."),
  say(H(6), "Hollis carried her down from Cloudgate, that last Long Night. Dad and I met them at the bottom.", "She said 'I'm fine, put me down.' Hollis didn't. She was right not to."),

  // ---- you
  news({ skill: { id: 'farming', min: 4 } }, "Your flumes are clattering lovely all the way down the Ninth Step. Water on bamboo! Nearly as good as bells."),
  news({ skill: { id: 'delving', min: 4 } }, "You've been deep in the Stair. I can tell. You walk like Garrick. Careful on the left foot. Bring me copper?"),
  news({ skill: { id: 'farming', min: 8 } }, "From the forge yard I can see {farm} at dusk now. All lit up. When did you get so big? The farm. Not you. Ha!"),
  news({ flag: 'farm.glasshouse' }, "Your glasshouse! The frame's iron — Dad's grandad forged those ribs. He went down to look. He patted it."),

  // ---- once
  once(H(1), "Secret: the three bells on my apron are tuned. Do-mi-so. When I run I'm a little song.", "Don't tell anyone. Everyone knows."),
  once(H(2), "I've got a scar on my thumb shaped like a bell. Got it casting a bell. It's not a coincidence. It's a sign."),
  once(H(2), "When I was eight I tried to cast a bell from melted spoons. Mum's spoons. She ate with her fingers for a month."),
  once(H(3), "I can't whistle. Big man, big lungs, no whistle. Garrick tried to teach me. He can't either. We just blow."),
  once(H(3), "I'm scared of moths. Big ones. Little ones are fine. Don't tell Lune. She thinks they're people."),
  once(H(4), "I read the shrine records every Friday. Old bell-tunings. Mum leaves them out. We don't talk about it. We play chess."),
  once(H(4), "The bandana's scorched because I lean too close to the pour. I've done it on purpose since I was fifteen. Looks better."),
  once(H(5), "I once rang every chime in the village before dawn because I couldn't sleep. Odessa sent me a bill. For 'disturbance'."),
  once(H(5), "Dad's got a box of everything I ever made. Labelled. I found it looking for tongs. I put it back exactly. Exactly."),
  once(H(6), "My first chime. 'T., age 7, first. Good.' That's what Dad wrote on it. Good. He never says good.", "{e:sad}I sat on the floor for an hour."),
  once(H(6), "I hum when I'm happy, I hum when I'm sad. Different keys. Listen next time. You'll know before I do."),
  once({ ...H(7), ...FREE }, "I've cast a little bell with no name in the lip yet. It's waiting. Don't ask. — You'll ask. Don't."),
  once(H(2), "My mum and dad both say 'Hrm'. Different hrms. Hers is a question. His is a full stop."),
  once(H(3), "There's a chime under Lune's roof I made from a cracked bell. It plays two notes. She says it's two people talking."),
  once(H(7), "One day I'll say it to Dad. 'I don't want the forge.'", "I've said it to the quench barrel forty times. The barrel's very understanding."),

  // ---- choices
  ask(H(1), ["Settle something. A bell that's beautiful and a bit flat, or a perfect one that's plain?"], [
    opt('Beautiful and flat.', 20, "Ha! Yes! Vesper loves a crooked lantern. A crooked bell's the same. You've got an ear!"),
    opt('Perfect and plain.', 10, "Dad's answer! He'll like you. I'll make you a perfect one. Then I'll scratch a flower on it."),
  ]),
  ask(H(2), ["Listen — my bells keep cracking as they cool. What would you do?"], [
    opt('Cool it slower.', 20, "Slower. Bury it in warm sand. Wait a whole night. — Waiting. My worst skill. All right."),
    opt('Thicker lip.', 10, "Thicker lip, deader note. But — a living bell's better than a dead perfect one. Hm! Maybe."),
    opt('Ask your dad.', 5, "{e:sad}Ask Dad. Ha. Yes. That's the — that's the real answer, isn't it. Not yet."),
  ]),
  ask(H(3), ["If you had to choose: the work your family always did, or the thing you love?"], [
    opt('The family work.', 5, "That's what I keep telling myself. Every morning. It's a very loud morning."),
    opt('The thing you love.', 15, "Easy to say! Hard to tell your dad. — But thanks. I needed someone to say it easy."),
    opt('Find a way to do both.', 25, "{e:surprised}Both. Bells AND hoes. Hask Forge and Bells. — Dum-de-dum. Oh, that's good."),
  ]),
  ask(H(4), ["Can you be angry at someone and proud of them at the same time?"], [
    opt('Yes. Both at once.', 20, "Both things. Yes. That's Mum, for me. Both things. Thanks for not making me pick."),
    opt('Eventually one wins.', 10, "Maybe. I've been waiting twenty years for one to win. They're tied. Like me and Ilka."),
  ]),
  ask(H(5), ["If I say the big thing to Dad and it goes badly — is it still better to have said it?"], [
    opt('Yes. Always.', 20, "Always. Right. You've got a forge voice when you're sure. I'll borrow it."),
    opt('Say it with a bell.', 25, "{e:happy}Ha! — Oh. Oh, that's not a joke, is it. Cast it first. Then say it. Hm!"),
    opt('Wait for the right day.', 5, "There's never a right day at a forge. It's always hot. — But thanks."),
  ]),
  ask(H(6), ["Quick, don't think: best sound in the world?"], [
    opt('Rain on a roof.', 15, "Good! Steady, everywhere, never the same twice. Rain's a choir. I'd cast it if I could."),
    opt('A kettle starting.', 15, "Ha! The little whistle before the big one. The 'nearly'. I like the nearly too."),
    opt('Someone laughing.', 25, "{e:blush}Yes. That one. That's what I'm always trying to make. Bells are just — practice for it."),
  ]),
  ask({ ...H(7), ...FREE }, ["If I made you something you'd have to hear every day — would that be too much?"], [
    opt('Never too much.', 25, "{e:blush}Never. Right. Good. I'll — good. I'm going to go and hit something. Gently."),
    opt('Make it a quiet one.', 15, "A quiet one! Hardest kind. A whisper of a bell. — Challenge accepted."),
  ]),

  // ---- courting
  say(COURTING, "I delivered your hoe myself. Again. Dad asked why I didn't send Pim. I said Pim's too small. Pim's nine. He's fine."),
  say(COURTING, "I stood at your flume for twenty minutes yesterday. 'Admiring the joints.' I was admiring you. The joints are fine."),
  say(COURTING, "I rang the little bell with your name in it this morning. Just once. Just to check it still says what it says."),
  say(COURTING, "Dad said 'Hrm' about us. Then he said it again. Two hrms. That's a blessing. That's practically a speech."),
  say(COURTING, "Mum moved a pawn and said 'Good.' I said what's good. She said 'You know.' Then she lost. On purpose. Ha!"),
  say(COURTING, "I've been quiet three times today. On purpose. All three times you were there. I think that's the trick."),
  say(COURTING, "Listen — no. Don't listen. Just stand here. That's all I wanted. Ha. Look at me. Speechless. Tobin Hask!"),
  say(COURTING, "Pim asked if we're courting. I said yes. He said 'gross' and then asked if he can carry the bells at the wedding."),
  say(COURTING, "I keep humming the same five notes. Ilka asked what it is. I said it's the note I hear when you come up the road."),
  say(COURTING, "I lost to Ilka on Saturday. Wasn't paying attention. You were at the next table. Forty-one all. Your fault."),
  say(COURTING, "Lune says I glow. I said that's the forge. She said 'the forge doesn't make you walk like that.' Like what?"),
  say(COURTING, "I'm going to cast you a chime for every season. Four. Then every year. That's a lot of chimes. Good."),
  say({ ...COURTING, weather: 'wind' }, "Wind tonight. Go home and stand on your porch at eight. That's all. Trust me. — Don't ask, just stand."),

  // ---- partnered
  say(PARTNER, "Morning! — Oh. Did I wake you humming again? I can't help it. I wake up and there you are and — dum-de-dum."),
  say(PARTNER, "I built a casting pit by the shed. It's only for show. — Mostly for show. I might pour a very small bell. Shh."),
  say(PARTNER, "There's a chime on every flume joint now. When the water runs you can hear the farm all the way to the road."),
  say(PARTNER, "Forge five days, farm two. Dad says the farm's making me soft. Then he asks how the chickens are. Every day."),
  say(PARTNER, "You snore in E. I checked. It goes very nicely with the porch chime. I lie there and listen. Like a concert."),
  say(PARTNER, "Our house has no quiet in it. Chimes, kettle, you, me. Ha! I've never been so happy in a racket."),
  say(PARTNER, "Pim visits on Sundays to 'help'. He eats everything and rings everything. I was exactly like that. Exactly."),
  say(PARTNER, "Mum came down the steps to see the farm. She sat on the porch and listened to the chimes for an hour. Then smiled."),
  say(PARTNER, "I mended the gate hinge. And the bucket. And the kettle lid.", "You can stop leaving broken things out for me. — Don't stop."),
  say(PARTNER, "Some evenings I just sit on the step and don't say anything. You taught me that. It's — it's good, this. Quiet."),
  say(PARTNER, "I'm going to cast the farm a bell. For the gate. So when you come home, it rings. And I'll hear it from anywhere."),
  say(PARTNER, "{e:blush}I still keep the little bell with your name in it in my pocket. Every day. It rings when I walk. Ha. Little song."),
  say({ ...PARTNER, weather: 'snow' }, "I cleared our path at dawn. And the road. And a bit of the Switchback. Got carried away.", "It's snowing, love. Come and look. It's lovely."),

  // ---- partnered with someone else
  line(TAKEN, ["I heard the news! Ha! Congratulations! Really! I'm going to ring something about it.", "Give my best to them. Tell them they've got the best farmer on the mountain. — Second best bell-maker. Me."], { once: true, priority: 3 }),
  say(TAKEN, "How's the household? Bring them up to the forge. I'll make you a pair of chimes. Matched. A chord."),
  say(TAKEN, "You look happy. Good! Happy people walk in tune. You're walking in tune. I can tell. Professional ear."),
];

export default {
  id: ID,
  intro: [
    "Ha! A new face! Hold on — listen. Hear that, on the eaves? That one's mine. They're all mine!",
    "Tobin Hask. The smith's son. Officially I mend hoes. Unofficially — {e:happy}bells. Chimes. Anything that rings.",
    "You're the Ninth Step farmer! Welcome up! If you hear something clangsome, it's probably me. Or Dad. Usually me.",
  ],
  lines,
  gift: {
    love: [
      "{e:happy}{item}! For me? Listen — LISTEN — that's my heart going ding. Ha! Thank you!",
      "{e:happy}Oh, that's — {item}! Dad! — He's not here. I'll tell him later. Loudly.",
      "{e:surprised}{item}. You knew. How did you know? Have you been asking Pim? Ha! Thank you!",
      "{e:happy}This is going straight on the bench where I can see it. {item}! Dum-de-DUM!",
    ],
    like: [
      "{item}! Good stuff! I'll find a use for that. I always find a use.",
      "{e:happy}Ha! {item}. You're good at this. Thanks, friend.",
      "{item}? Lovely. That's going in the pocket. The good pocket. Not the tongs pocket.",
      "Ooh, {item}. Thank you! I owe you a chime. Two chimes.",
    ],
    neutral: [
      "{item}! Thanks! I'm — not sure what to do with it. I'll think of something clangsome.",
      "Oh, {item}. Ha. Thanks! Dad'll ask what it's for. I'll say 'for being given'.",
      "{item}. Thank you! That's — a thing! I like things.",
      "Thanks! {item}. I'll put it on the shelf next to the other mysteries.",
    ],
    dislike: [
      "{e:sad}{item}. Ah. I'll crush it, probably. Big hands. Sorry.",
      "Oh — {item}. Ha. That's — thank you. I'll find someone who'd like it. Wren, maybe.",
      "{item}. Hm. Not really a forge thing, is it. Thanks for thinking of me, though!",
      "{e:sad}I'm going to be honest, because Mum says I should be: not my sort of thing. Thanks, though!",
    ],
    hate: [
      "{e:angry}{item}? That's what I throw OUT. Ha — no, really. That's what I throw out.",
      "{e:angry}Oof. No. No, thank you. {item}. No.",
      "{e:angry}Is this a joke? It's a joke. Good joke. Please take it back.",
      "{e:angry}I can't even pretend with this one. My face won't do it. Look at it. See?",
    ],
    birthday: [
      "{e:happy}You remembered my birthday! Ha! Somebody ring something!",
      "{e:surprised}For my birthday? Listen to my heart. Ding! Ding ding!",
      "{e:happy}A birthday present! Dad gave me a file. You beat a file. You beat a file!",
      "{e:blush}On my birthday. — Thank you. Really. I'm going to be quiet for a second. There. Done.",
    ],
  },
} satisfies DialogueDef;
