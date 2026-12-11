/**
 * Dorian Ashgrove — talk lines. Owner: dialogue-a. Voice reference: docs/design/cast.md §Dorian.
 * Long kind sentences with sub-clauses, self-corrections and spoken footnotes ("— that is to say —"); apologises;
 * counts things; certain and eloquent only about the past. Long thoughts are split across pages, never crammed.
 * His secret (sent to assess moving the relics to Ostry) stays a hint until the bond-6 event.
 * Priority ladder: see wren.ts (0 everyday · 1 weather/late · 2 choices · 3 milestones · 4 festivals · 5 lanterns · 6 birthday).
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import { beats } from './_beats';

const ID = 'dorian';
const ROMANCEABLE = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune'];
const status = (npc: string, s: 'courting' | 'partner'): Condition => ({ custom: { id: 'npc.status', args: { npc, status: s } } });
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const COURTING = status(ID, 'courting');
const PARTNER = status(ID, 'partner');
const TAKEN: Condition = { any: ROMANCEABLE.filter((n) => n !== ID).map((n) => status(n, 'partner')) };
const FREE: Condition = { not: TAKEN };
const AFTER_RAIN: Condition = { weather: ['clear', 'cloudy'], custom: { id: 'rained_yesterday' } };
const MORNING: [number, number] = [360, 660];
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
  ...beats('dorian'),
  // ---- bonds 0–2
  say(H(0, 2), "Ah — good morning. Or — is it afternoon? I've been in the fourth century since breakfast. It was lovely there."),
  say(H(0, 2), "Please, do look round the display hall. Touch nothing — that is, touch with your eyes. Sorry. That sounded stern."),
  say(H(0, 2), "If you find anything old on your farm — a shard, a carved stone, a — well, anything — I'd be so grateful to see it."),
  say(H(0, 2), "I'm the archivist. From Ostry. I'm told that's obvious. Apparently it's the shoes. I've been told about the shoes."),
  say(H(0, 2), "Mind the third floorboard. It — ah. You found it. It does that. I've written to someone. Nobody's come."),
  say(H(0, 2), "You walked up the Switchback this morning? All of it? On purpose? I — admire that. I took a cart. Twice."),
  say(H(0, 2), "Forgive the mess. It's organised. It's organised by a system only I understand, which is — I realise — not a system."),
  say({ ...H(0, 2), map: 'int.archive' }, "Welcome to the Archive. Two rooms, four hundred and six objects, one very tired archivist. Mind the case."),

  // ---- bonds 3–5
  say(H(3, 5), "Nine dots, nine positions, and — I think — a grammar based on water flow.", "I may be wrong. I'm often wrong. Not about this."),
  say(H(3, 5), "They read the inscriptions 'as you plough' — left to right, then right to left, then back.", "Like a field. Like an ox turning. It's the most beautiful thing I've ever learned. Sorry. I'll stop."),
  say(H(3, 5), "The Records Office writes every month. I write back about the weather.", "They've started underlining things. In red. I write back about the weather in more detail."),
  say(H(3, 5), "I've been charged by a goat. Twice. The same goat. I believe it's personal. Bram says she's 'just friendly'."),
  say(H(3, 5), "Madam Ysolde looked at me on Tuesday. Just — looked. I haven't recovered. I may never recover."),
  say(H(3, 5), "Did you know — no, of course, why would you — 'Hollow Stair' is a mishearing. It was the Hollen Stair.", "The builders' stair. Nine hundred years of people saying it slightly wrong. I find that very moving."),
  say(H(3, 5), "The builders counted in nines. Anything in eights they called 'waiting for one more'.", "I've been in Kettlewick eighteen months. Which is — I suppose — waiting for one more."),
  say(H(3, 5), "Elder Oriel says I'll either save the Archive or drown in it. Possibly both. He meant it kindly. I think."),
  say(H(3, 5), "Stellan corrects my translations every Wednesday. He's always right. He refuses to say how. It's maddening."),
  say(H(3, 5), "I unpacked a crate today. One. There are eleven. I've lived here eighteen months. That is — slow. Even for me."),

  // ---- bonds 6–8
  say(H(6, 8), "I came to take them away, you know. The relics. To the city. I've been cataloguing reasons not to.", "The list is longer than the catalogue now. By — I counted — forty pages."),
  say(H(6, 8), "I wrote a description of this valley for the Office. It's the best thing I've ever written. I'm not sending it."),
  say(H(6, 8), "I'm afraid of cows, slopes, wet grass, Madam Ysolde, and being useless outside a library.", "And — increasingly — of being ordered home. That's the new one. It's the worst one."),
  say(H(6, 8), "I've started donating my own books to the Archive. That is the opposite of my job. I'm very good at it."),
  say(H(6, 8), "In Ostry nobody knows who built anything. Here a man sits on a bench and says 'my grandfather laid that'.", "I didn't know I wanted that. To be — from somewhere. Sorry. That was a lot."),
  say(H(6, 8), "You never laugh when I'm lost. You just — point. Do you know how rare that is? I've counted. It's very rare."),
  say({ ...H(6, 8), ...FREE }, "I've been writing you letters. I see you every day, I know. They're — ah — supplementary. Footnotes."),
  say({ ...H(6, 8), ...FREE }, "{e:blush}My glasses fog when you come in. It's the temperature. It's — no. It isn't. It's never been the temperature."),

  // ---- bonds 9–10
  say(H(9), "I sent the report. 'The relics belong where they were made.' Also I resigned.", "I live on a mountain. I'm terrified of mountains. I've never been happier. These are all true at once."),
  say(H(9), "I've translated a new line. 'Two hands, one lantern.' — Eighty percent certain. The other twenty is — well. You."),
  say(H(9), "I walked the whole Switchback yesterday without the umbrella. Without stopping. Nearly without stopping."),
  say(H(9), "{e:happy}I used to be eloquent only about the past. I find I've a great deal to say about this afternoon."),
  say(H(9), "When I'm with you I stop counting things. Do you know what that's like, for me? It's like — oh. Like this."),

  // ---- spring
  say({ season: 'spring' }, "Mistbloom. Everything's wet, everything's green, everything's — sloped. I've fallen twice. Gently."),
  say({ season: 'spring' }, "The builders began their year in spring, with the first planting. Their calendar has a word for 'thaw-mud'.", "I've adopted it. It's very useful. I say it about my hems."),
  say({ season: 'spring' }, "Juno brought me a beetle that hatched this morning. Iridescent. Very — leggy. I catalogued it. With tongs."),
  say({ season: 'spring' }, "Blossom on the Archive steps. I swept it. Then I felt I'd been rude. Then I read a poem about blossom. Better."),
  say({ season: 'spring', ...H(3) }, "First Flush. A whole festival about tea. Madam Ysolde judging. I'll stand at the back. Very far back."),
  say({ season: 'spring', ...H(5) }, "Spring stars are faint here — too much mist. Linnet says patience. Linnet says that about everything."),
  // ---- summer
  say({ season: 'summer' }, "Highsun. The Archive's cool, thank goodness. Stone walls. The builders understood insulation. Remarkable people."),
  say({ season: 'summer' }, "Paddy Splash. I was asked to judge the duck herding. I declined. I'm — well. The ducks know."),
  say({ season: 'summer' }, "Summer evenings at the shrine are glorious. I can copy until nine. My hands are blue with ink. Happily blue."),
  say({ season: 'summer' }, "Grasshoppers. Everywhere. They jump at you. Juno says they're 'curious'. Curiosity should be a quieter virtue."),
  say({ season: 'summer', ...H(3) }, "Firefly Vigil. A remembrance, originally — the summer dead, near and well. I've a page on it. It's — tender."),
  say({ season: 'summer', ...H(6) }, "Summer stargazing with Linnet. The Heron rises at ten. — Her name. Unofficial. I've made it official in my notes."),
  // ---- autumn
  say({ season: 'autumn' }, "Lanternfall. The river carries the little lights 'to tell the lowlands we're here'. I used to be the lowlands."),
  say({ season: 'autumn' }, "Harvest Table. I'm told I must bring a dish. Last year I brought biscuits from Ostry. I'm still hearing about it."),
  say({ season: 'autumn' }, "Wet leaves on the shrine steps. I slid down six of them on Tuesday. Into Sister Yew. She said it was a blessing."),
  say({ season: 'autumn' }, "Autumn light's best for rubbings. Low, raking, it shows every chisel mark. Even ones that — ah. Never mind."),
  say({ season: 'autumn', ...H(4) }, "I give a talk at Lanternfall. On the meaning of the lanterns. Elder Oriel cuts me off kindly at minute twelve."),
  say({ season: 'autumn', ...H(4) }, "My birthday's in Lanternfall. Nobody knew last year. Maribel found out. There was a bun with candles in it."),
  // ---- winter
  say({ season: 'winter' }, "Stillsnow. The ink freezes if I'm not careful. I keep the pot in my coat. Over my heart. Literally. Ha. Sorry."),
  say({ season: 'winter' }, "At noon I warm my hands at the forge. Hale lets me. He says nothing. I say thank you. It's a very good arrangement."),
  say({ season: 'winter' }, "The Long Night. The names are spoken. The builders did it too — they called it 'keeping the name lit'.", "Isn't that — I'm sorry. It always gets me. Every time I read it."),
  say({ season: 'winter' }, "Snow on the inscriptions. Can't copy. I sit in the Archive and reread my notes. I've found three mistakes. Mine."),
  say({ season: 'winter', ...H(3) }, "Winter skies are the clearest. Linnet and I counted four hundred stars from the pasture. My feet are still cold."),
  say({ season: 'winter', ...H(5) }, "The Office wants me 'home for the winter'. Home. I looked out the window when I read it. At the snow."),

  // ---- weather
  now({ weather: 'rain' }, "It's raining. Again. Which is — no, it's fine, the umbrella was expensive, it should work for its living."),
  now({ weather: 'rain' }, "Rain. Lunch under the Pantry awning. Maribel calls it my 'ceremony'. I eat very carefully. Hems."),
  now({ weather: 'rain', ...H(3) }, "You're soaked. Please — stand by the stove. Not by the folios. By the — yes. Thank you. Sorry. Hello."),
  now({ weather: 'storm' }, "A storm. I've moved every folio off the floor. Twice. The Archive roof leaked in 1171, says the ledger. Not again."),
  now({ weather: 'storm' }, "Thunder. The builders believed it was Dolm shifting in his sleep. I find that — honestly — very comforting."),
  now({ weather: 'mist' }, "Mist. I'm not going out. I've read about the spirit paths. I've read too much about the spirit paths."),
  now({ weather: 'mist' }, "They say mist remembers what's said in it, and carries it up to the owl.", "Which means the owl has heard me apologise to a gatepost. Twice."),
  now({ weather: 'mist', ...H(4) }, "Mist is 'the Grandmother's breath'. In the old script it's the same sign as 'listening'.", "I didn't tell anyone that. I've told you. I don't know why. — I do know why."),
  now({ weather: 'mist', ...H(6) }, "If you hear your name in mist, answer with something you love. Never your name. — I've been practising. Quietly."),
  now({ weather: 'snow' }, "Snow. The Archive steps are a slope now. I've placed a rug. It slides. I've placed a second rug. It's worse."),
  now({ weather: 'snow' }, "Snow muffles the whole village. It's like being inside a book. I mean that as the highest compliment."),
  now({ weather: 'wind' }, "Wind. My umbrella tried to leave without me. Maribel saw. Everyone has heard. It's been eleven minutes."),
  now({ weather: 'wind' }, "The builders called this wind 'Tuft's breath'. They hung bells for it. Tobin, I gather, has taken that personally."),
  now(AFTER_RAIN, "First clear day after rain. Everything's dripping and gold. I'm going to the shrine. In very old boots."),
  now(AFTER_RAIN, "Sun after rain. The wet stones show the carving better. I may run. — Walk quickly. I may walk quickly."),

  // ---- hours and places
  now({ time: MORNING, map: 'int.archive' }, "Good — oh, morning! Is it morning? It is. I've been up since — I haven't been to bed. That explains a lot."),
  say({ map: 'int.archive', time: [660, 1020] }, "I'm writing about the Kindling Song. Verse four. Russet. A fox who 'takes the long way'. I feel seen."),
  say({ map: 'int.archive', time: [660, 1020] }, "The display hall. Sixty-one shards, nine lamps, one ladle. The ladle is my favourite. It's so — used."),
  say({ map: 'kettlewick', time: [760, 840] }, "Lunch. Maribel's. I order — well. I used to order plain broth. Now I order scallion. To broaden the conversation."),
  say({ map: 'shrine_ruins' }, "Copying. Inscription wall two. Left to right, right to left. Like a plough. — Could you hold the umbrella? Thank you."),
  say({ map: 'kettlewick', time: [1140, 1260] }, "The Archive steps at dusk. I read until Lune lights the post. Then I watch her. Then I've forgotten what I read."),
  now({ time: LATE }, "Past eleven. I'm still writing. That's normal. You being here is not normal. Is everything — are you all right?"),
  now({ time: LATE, weather: ['rain', 'storm'] }, "In this weather? At this hour? Come in. Come in. Take the umbrella home with you. — No, I insist. I have two."),

  // ---- days of the week
  say({ dayOfWeek: 0, map: 'cedarhush' }, "Monday. I'm — I'm walking. In the forest. I'm not lost. I'm locating myself thoroughly."),
  say({ dayOfWeek: 0, map: 'cedarhush', time: [690, 900] }, "Hollis's steps. She leaves a lantern out on Mondays. For me. I didn't ask. I'm very grateful. Don't tell her."),
  say({ dayOfWeek: 2, map: 'int.archive' }, "Wednesday. Stellan's at the reading table. He's told me I've read a sign backwards. I haven't. — I have."),
  say({ dayOfWeek: 3, map: 'int.archive' }, "Thursday. Juno brings her catches to be archived. I have a drawer called 'alive, regrettably'."),
  say({ dayOfWeek: 4 }, "Friday! Supper at the inn, then the pasture with Linnet. Stars. And the goat. The goat will be there."),
  say({ dayOfWeek: 6 }, "Sunday. A pot at the Kettle & Crane. Madam Ysolde serves. I drink it as if apologising. She says that's 'moving'."),
  say({ dayOfWeek: [1, 5] }, "Fen's cart's up. They sold me a 'genuine builder's spoon'. It's a spoon. I've catalogued it. As a spoon."),

  // ---- festivals
  fest('spring', 12, "First Flush tomorrow. Nine cups, blind. I can't tell green from pond water. I've been asked not to compete."),
  fest('spring', 25, "Blossom viewing tomorrow. The builders called it 'seeing the mountain breathe pink'. I'll bring a blanket. And a book."),
  fest('summer', 10, "Paddy Splash tomorrow. I'll watch from the bank. A dry bank. Up high. Behind Linnet."),
  fest('summer', 26, "Firefly Vigil tomorrow. You count, privately. If asked, the answer is 'enough'. I love that answer. I use it daily."),
  fest('autumn', 13, "Harvest Table tomorrow. I'm bringing something I made. Myself. It's — rice. It's mostly rice. Please be kind."),
  fest('autumn', 27, "Lanternfall tomorrow. I've written my talk. Forty minutes.", "Elder Oriel will stop me at twelve. I've put the best bit first."),
  fest('autumn', 28, "Lanternfall. 'Carry it down.' 'Tell them we're here.' — I've written to the Office. I told them I'm here."),
  fest('winter', 11, "Steam and Snow tomorrow. Snow sculpture. I've designed a lantern, nine-sided. Ilka says it won't stand. It won't."),
  fest('winter', 27, "Long Night tomorrow. They'll say the names. I've copied the old ones from the shrine. So the owl has them twice."),
  big(6, { season: 'autumn', day: 20 }, "Oh — it's my birthday. Thirty-one. I didn't think anyone — Maribel. Of course. There's a bun with a candle in it.", "{e:happy}I'm not going to eat it. I'm going to catalogue it. — I'm going to eat it."),
  big(4, { season: 'summer', day: 5 }, "Linnet's birthday tomorrow. I've found her a star chart from 1090.", "Ostry printing. She'll find the errors. She'll love them."),

  // ---- the village
  say(undefined, "Stellan knows the inscriptions better than any book. He refuses to tell me how. It's maddening. I adore him."),
  say(undefined, "Garrick's stories have a kernel of truth the size of — a very small seed. I've footnoted three. He was delighted."),
  say(undefined, "Juno has catalogued more specimens this year than the city's natural history wing. I've written to them. Twice."),
  say(undefined, "Maribel calls me 'Plain Broth No Scallion'. I've started ordering scallion. It hasn't helped. It's made it worse."),
  say(undefined, "Linnet says the inscriptions describe the sky. I say water. We're probably both right. Which is unbearable."),
  say(H(2), "Elder Oriel lends me books from his own shelf. He writes in the margins. His margins are better than the books."),
  say(H(2), "Wren and I are the two lowlanders. We compare homesickness. Awkwardly. Then we drink tea and say nothing. It helps."),
  say(H(3), "Tobin explained a bell to me for an hour. I took notes. He looked at me as if I'd handed him a medal."),
  say(H(3), "Ilka told me what a lintel was. I wrote three pages. She read them. She said 'Good pages.' I've framed that."),
  say(H(3), "Hollis says I get lost forty paces from the path. She's wrong. It's thirty-eight. I've measured. I was lost."),
  say(H(4), "Lune asked if I'd ever been out on the roofs at night. I said no. She said 'Isn't it a shame, having one sky?'"),
  say(H(4), "Sorrel offered to name a mushroom after me. She says she needs 'tall, pale and lost'. I'm — flattered? Yes."),
  say(H(5), "Sister Yew lets me sit in the shrine hall when I can't think. She doesn't ask anything. It's the best library I know."),
  say(H(5), "Bram sang to the goats on Friday and I wrote it down. Every word.", "He asked for a copy. He'd never seen his songs written."),

  // ---- the lanterns
  say({ notFlag: 'rite.moon' }, "Every lantern dark. The ledger records it the way you'd record a death. One line each. The year, and 'out'."),
  say({ notFlag: 'rite.stone', ...H(4) }, "The inscriptions say the Stair goes down to 'the promise'. And then the stone is sealed. Literally. I've tapped it."),
  lit('loam', "Brumble. First verse of the Kindling Song. 'The bargain began with soil.' You've — sorry — you've begun it again."),
  lit('leaf', "The Leaf lantern. I've updated the ledger. I wrote 'lit'. My hand shook. I had to write it twice."),
  lit('stream', "Sill. The heron. 'The middle is open again.' — that's what Kesh says it said.", "I've written it in the margin of the oldest text."),
  lit('grove', "The spirit paths are open. I am — still — not going. But I stood at the start stone in mist. For a minute.", "Two minutes. It was beautiful. Don't tell Hollis. She'll make me walk one."),
  lit('hearth', "Oben's lantern. The inn's spare bowl is a builders' custom, you know.", "Older than the inn. Older than the springs, almost."),
  lit('stone', "The lower Stair is open. There are inscriptions down there. Vaults of them, Garrick says.", "{e:surprised}I'm going to have to go into a hole in the ground. Me. Please come with me. Please."),
  lit('herd', "The upper meadow. Cows. More cows. Goats with bells. I'm delighted for Bram. I'm going to stay indoors forever."),
  lit('craft', "A night market. 'Vesper loves a crooked lantern.' I bought a crooked lantern. It's my favourite object in the Archive."),
  lit('moon', "Nine. Nine lit. I've drawn the nine-dot on the Archive door with every dot filled. The way keepers used to.", "{e:sad}I'm sorry. I need a moment. Eighteen months of rings. Today, dots."),
  say({ flag: 'rite.stone', ...H(5) }, "I've found a vault fragment that names the first keepers. Nine families.", "One of them is Lark. — Yours. I thought you'd want to know."),

  // ---- your grandmother
  say(H(2), "Mistress Lark donated half the display hall. Shards from her furrows, labelled in her hand. 'Pot. Old. Pretty.'"),
  say(H(4), "Her labels are terrible and perfect. 'Stone with a spiral. Found Tuesday. Don't let the archivist keep it.' — I kept it."),
  say(H(6), "She left the Archive a letter. For 'whoever comes for the relics'. It said: 'Look out the window first.'", "I did. I've been looking out the window for eighteen months. I think that was the point."),

  // ---- you
  news({ skill: { id: 'farming', min: 4 } }, "Your furrows are turning up shards. Hollen pottery, from the first cutting. Every week. You're excavating by accident."),
  news({ skill: { id: 'delving', min: 5 } }, "You've been deep in the Stair. Could you — if you see carved marks on the walls — just — remember the shape? Please?"),
  news({ skill: { id: 'farming', min: 8 } }, "I described {farm} in my notes today. It took four pages. I had to stop myself. It's a very well-kept step."),
  news({ year: 2 }, "A year since you came. I wrote it in the ledger. The ledger is for lanterns and deaths and floods. I made an exception."),

  // ---- once
  once(H(1), "The umbrella has a name. No. It doesn't. — It's called Constance. Please forget I said that."),
  once(H(2), "I count stairs. Every stair. The Archive steps: fourteen.", "The shrine steps: one hundred and two. Not a hundred. Two over."),
  once(H(2), "I've never milked a goat. I've never touched a goat. I've been touched by a goat. Forcefully. Twice."),
  once(H(3), "My rented room. I've never unpacked. I sleep on the cot behind the shelves. It's — closer to the books. That's all."),
  once(H(3), "In Ostry I had a desk by a window that looked at another window.", "Here my window looks at a mountain. I still can't believe it."),
  once(H(4), "I fell in the river last spring. In front of Maribel. She pulled me out with a ladle. We have never discussed it."),
  once(H(4), "I can read four dead languages and I can't whistle. Tobin says that's 'the right way round'."),
  once(H(5), "There's a stone at the shrine whose chisel marks are fifty years too new. I haven't said anything. To anyone."),
  once(H(5), "I sing in the Archive when it's empty. Badly. The acoustics are very forgiving. Juno heard once. She took notes."),
  once(H(6), "I was sent to assess whether the relics should go to the city museum. My report is — overdue. By a year."),
  once(H(6), "My mother writes that I sound 'well'. She's never said that. I've read the letter nine times."),
  once({ ...H(7), ...FREE }, "I translated your name into the old script. It's three knotmarks and a dot. I've written it in the margin of everything."),
  once(H(7), "I'm going to resign. Not today. Soon. I've drafted it eleven times. Each draft is shorter. The last one is four words."),
  once(H(3), "I counted the lanterns on the square aloud once, after dark. Old Stellan stopped me. 'Never count what's missing.'"),
  once(H(8), "Stellan recarved that stone. The original broke. He's the primary source. I've asked him to teach me. He wept."),

  // ---- choices
  ask(H(1), ["May I ask — when you find something old on your farm, do you keep it, or give it to the Archive?"], [
    opt('The Archive.', 20, "{e:happy}Oh — thank you. It'll have a label and a case and — well, a very appreciative archivist."),
    opt('I keep it.', 5, "Of course. Your step, your grandmother's shards. That's — honestly — fair. Only, tell me about it?"),
    opt('Where it was found.', 15, "Where it was — oh. Oh, that's an argument I've been having with myself for months. You've ended it."),
  ]),
  ask(H(2), ["The Office wants an inventory 'for transport'. Should I write it slowly? I'm asking hypothetically. Very hypothetically."], [
    opt('Very slowly.', 20, "{e:happy}Very slowly. Yes. Thoroughly. With footnotes. Hypothetically."),
    opt('Do your job.', 5, "Yes. Yes, of course. That's — what a sensible person would say. I'm not sure I'm one."),
    opt('Write what you believe.', 15, "What I believe. Hm. That would be a different document. A much longer one."),
  ]),
  ask(H(3), ["Garrick says he fought a cave bear. Hale says raccoon. As a scholar — do I correct the record?"], [
    opt('Footnote it.', 20, "Footnote it! 'Possibly a raccoon. Possibly a very large raccoon.' Garrick will be thrilled."),
    opt('Let the story be.', 15, "Let it be. Every story has a kernel. His kernel is a raccoon. That's — fine. That's history."),
    opt('Ask the raccoon.', 10, "{e:happy}Ha! — Sorry. Ha! I'm going to say that to Hale. He'll say 'Hrm.' It'll be worth it."),
  ]),
  ask(H(4), ["Is it — do you think it's foolish, to love a place you're bad at? I'm very bad at this mountain."], [
    opt('No. It loves you back.', 25, "{e:blush}It — the mountain. Loves me back. I'm going to need to sit down for that."),
    opt('You will get better.', 15, "Will I? I fell up the Archive steps on Tuesday. Up. — But thank you. I'll practise."),
    opt('A little foolish.', 10, "A little. Yes. I'll take a little. A little foolish is better than a lot of sensible, somewhere else."),
  ]),
  ask(H(6), ["If you'd been sent to take something away, and you'd come to love it — would you tell them the truth?"], [
    opt('Tell them. Stay.', 25, "Tell them, and stay. Both. — Of course both. I've been treating them like a choice."),
    opt('Tell them gently.', 15, "Gently. Yes. With — perhaps — a very long appendix. They do love an appendix."),
    opt('Hide it a bit longer.', 0, "A little longer. Yes. That's what I've done for a year. It's — it hasn't got easier."),
  ]),
  ask({ ...H(7), ...FREE }, ["The builders kept a lantern in pairs, sometimes. Two keepers. Do you think that's — practical?"], [
    opt('Very practical.', 20, "{e:blush}Very. Yes. For — for the oil. And the climbing. Very practical. Thank you."),
    opt('More than practical.', 25, "{e:blush}More than — yes. Yes. That's what I thought the inscription meant. I'm — glad."),
  ]),

  // ---- courting
  say(COURTING, "I've written you another letter. Nessa's bringing it tomorrow. Please don't read it in front of me. It has adjectives."),
  say(COURTING, "Maribel asked why I'm smiling at my noodles. I said they're very good noodles. She said 'They're scallion.' She knew."),
  say(COURTING, "Linnet went to help Bram with the goats again on Friday. Tactfully. She's very tactful. It's devastating."),
  say(COURTING, "I've started walking to your farm. The whole way. I stop at bend six. It has a bench. I'm improving."),
  say(COURTING, "Stellan said, 'Good footing, that one,' about you.", "I didn't know what it meant. Ilka says it's the highest praise there is."),
  say(COURTING, "{e:blush}I read your letter — the one you wrote back — nine times. It's very short. I've annotated it."),
  say(COURTING, "Elder Oriel winked at me in the square. A reeve. Winking. I nearly fell down the noon-gong steps."),
  say(COURTING, "I used to rehearse what I'd say to you. Now I rehearse what I'll ask you. You have better answers than I do."),
  say(COURTING, "Wren says I pour your tea like I'm apologising to it. I'm not. I'm — thanking it. For being yours."),
  say(COURTING, "The twenty percent. The part of the translation that was me. I've checked it again. It's still true."),
  say(COURTING, "I went out in the mist for you. Two steps. Off the Archive porch. Then I went back in. But — two steps."),
  say(COURTING, "Do you know, I haven't once written to the Office about the weather this month. I've written about you. Hypothetically."),

  // ---- partnered
  say(PARTNER, "Eleven crates. I've unpacked ten. The eleventh is all my letters to you. You can't read them. You've read them."),
  say(PARTNER, "The reading nook is perfect. The light at four is perfect. You come in at four, smelling of soil. Also perfect."),
  say(PARTNER, "I still keep the Archive. Four days. Then I come home and you ask what I found and I tell you. All of it. Sorry."),
  say(PARTNER, "The goat looked at me this morning. I looked at the goat. Neither of us blinked. I think we're friends. I think."),
  say(PARTNER, "I've drawn the nine-dot on our door. One dot's ours. I've decided which. I won't say. It's a very good dot."),
  say(PARTNER, "I walked in from the Archive in the rain without the umbrella. On purpose. You laughed. I've never felt braver."),
  say(PARTNER, "Juno visits to 'check on the specimens'. The specimens are your chickens. She's named them. Formally."),
  say(PARTNER, "You fell asleep on my shoulder while I was reading aloud. Chapter nine. I read chapter ten very quietly. To you."),
  say(PARTNER, "I've learned which of your sighs means 'tired' and which means 'happy'. I've catalogued them. Fondly."),
  say(PARTNER, "{e:happy}Mud on my hems. Mud on my boots. Mud on the umbrella. I've never been so muddy. I've never been so home."),
  say(PARTNER, "I counted the steps from the gate to the door. Forty-one. I don't need to count them anymore. I just walk them."),
  say(PARTNER, "I'm told I'll learn to milk the goat 'eventually'. I'd like to state for the record — I am willing. Under protest."),

  // ---- partnered with someone else
  line(TAKEN, ["I heard the — congratulations. Truly. I've written it in the ledger. In the margin. Where the good news goes.", "If either of you ever wants the old wedding inscriptions translated — for a door, say — I'd be honoured."], { once: true, priority: 3 }),
  say(TAKEN, "How is everyone at {farm}? Well? Good. Do give them my — ah — regards. Is that stiff? Warm regards."),
  say(TAKEN, "You look like someone who's been somewhere a long time. I mean that as the best possible thing. Rooted."),
];

export default {
  id: ID,
  intro: [
    "Oh — hello! A visitor! I'm so sorry, I'm — there's ink on my — there. Dorian Ashgrove. The archivist.",
    "I came up from Ostry, the Records Office, eighteen months ago. To — catalogue. Things. Old things. Lovely things.",
    "You're the Lark's grandchild?", "Then your farm is — forgive me — the oldest cut step on the mountain. May I visit? Someday?",
  ],
  lines,
  gift: {
    love: [
      "{e:surprised}Is this — this is — {item}! I need to sit down. I'm sitting down. Thank you. Thank you.",
      "{e:happy}{item}. Oh, you — I'm going to write a whole page about this. And then one about you.",
      "{e:happy}Oh, my. {item}. The Archive thanks you. I thank you. In that order, but not by much.",
      "{e:surprised}{item}! I'll — I'll treasure it. That's not a figure of speech. I'll catalogue it as treasure.",
    ],
    like: [
      "{item}! How thoughtful. Thank you. Truly.",
      "Oh, {item} — for the cases? Or for me? Both? Thank you.",
      "{e:happy}{item}. That's lovely. I'll put it somewhere I can see it while I work.",
      "Thank you! {item}. I've a shelf for exactly this sort of thing. Well, I'll make one.",
    ],
    neutral: [
      "{item}. Thank you — that's very kind. I'll — yes. Thank you.",
      "Oh! {item}. How — interesting. Thank you.",
      "Thank you. {item}. I'm sure I'll find a — a use. A purpose. Somewhere.",
      "{item}. Thank you. I'll note it. In the 'gifts' ledger. Which I've just started.",
    ],
    dislike: [
      "{e:sad}Oh — it's — muddy. That's — thank you. I'll just hold it out here. Away from the folios.",
      "{item}. Ah. Goat — it smells of goat. I'm — grateful. From a distance.",
      "{e:surprised}It moved. Did it move? I'm sure it's lovely. Could you — would you hold it?",
      "Thank you. I'm — not sure I'm the right person for {item}. Juno might be.",
    ],
    hate: [
      "{e:angry}It's shedding. On the folios. It's — please take it outside. Please.",
      "{e:angry}Is that — slime? From the Stair? On my desk? Oh. Oh, no.",
      "{e:angry}It smells of — it smells like a cow. I'm sorry. I can't. I genuinely can't.",
      "{e:angry}I'm going to be very polite and very honest: no. Thank you. No.",
    ],
    birthday: [
      "{e:surprised}For my birthday? I — nobody's — thank you. I'm going to cry a little. It's fine.",
      "{e:happy}You knew it was my birthday! Maribel. Of course. Oh — thank you.",
      "{e:blush}A birthday gift. I'll write the date on it. Not on the gift. On my heart. Sorry. On a label.",
      "{e:happy}Thirty-one and somebody's brought me a present. The fourth century never did that.",
    ],
  },
} satisfies DialogueDef;
