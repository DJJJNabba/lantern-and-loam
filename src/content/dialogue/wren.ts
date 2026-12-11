/**
 * Wren Aldermoor — talk lines. Owner: dialogue-a. Voice reference: docs/design/cast.md §Wren.
 * Short exact sentences, numbers instead of adjectives, corrects herself mid-line, "Hm.", "Leaf and ash".
 *
 * Priority ladder (same in every dialogue-a file):
 *   0 everyday talk (tiers, seasons, places, gossip, once-confidences, courtship)
 *   1 weather and the late hours (beats everyday talk when it applies)
 *   2 choice questions (once, fire the first day their bond tier is reached)
 *   3 milestones (farm growth, news about the player)
 *   4 festival eve / festival morning
 *   5 a great lantern relit (once, the next time you talk)
 *   6 their own birthday
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import { beats } from './_beats';

const ID = 'wren';
const ROMANCEABLE = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune'];
const status = (npc: string, s: 'courting' | 'partner'): Condition => ({ custom: { id: 'npc.status', args: { npc, status: s } } });
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const COURTING = status(ID, 'courting');
const PARTNER = status(ID, 'partner');
/** The player is partnered with one of the other courtable villagers. */
const TAKEN: Condition = { any: ROMANCEABLE.filter((n) => n !== ID).map((n) => status(n, 'partner')) };
const FREE: Condition = { not: TAKEN };
const AFTER_RAIN: Condition = { weather: ['clear', 'cloudy'], custom: { id: 'rained_yesterday' } };
const DAWN: [number, number] = [360, 480];
const MORNING: [number, number] = [360, 690];
const DAY: [number, number] = [540, 1050];
const EVENING: [number, number] = [1050, 1260];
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
  ...beats('wren'),
  // ---- bonds 0–2: polite, guarded
  say(H(0, 2), 'Good morning. — Is it morning? I lose track in the drying room.', 'The racks need turning in six minutes. I can talk for five.'),
  say(H(0, 2), 'If you want Madam Ysolde, knock twice on the study door. Not three times. She counts.'),
  say(H(0, 2), "Those tins on the left are Mothermist. The right row is Madam's. Please don't touch the right row."),
  say(H(0, 2), "Please don't watch me pour. — It isn't you. I can't pour while anyone watches. I've tried."),
  say(H(0, 2), 'You have soil on your sleeve. The left one. — Sorry. I notice things. It is not a good habit.'),
  say(H(0, 2), "I'm not good at talking. I'm good at tea. Ask me about tea. Or don't. Either is fine."),
  say(H(0, 2), "Is the upper step at the farm still bramble? Mistress Lark said it was 'resting'. For thirty years."),
  say({ ...H(0, 2), time: [480, 540] }, "First pot is at eight, for regulars. You're not a regular. Yet.", "That wasn't an invitation. — Hm. It was a small one."),

  // ---- bonds 3–5: warming up
  say(H(3, 5), "You came back. Hm. I wrote it down. — Not you. The weather. I write the weather down."),
  say(H(3, 5), "Madam says my steeping is 'disciplined'. I asked Maribel if that's praise. She laughed for a long time."),
  say(H(3, 5), "I keep a notebook of every cup I've made. Four thousand one hundred and six. Today's were adequate."),
  say(H(3, 5), "Maribel feeds me at half past five. Every day. I've never ordered. The bowl just arrives."),
  say(H(3, 5), "Down in the valley a machine rolls leaf by the cartload. Nobody touches it.", "Up here someone picks every bud. I didn't know tea could be personal."),
  say(H(3, 5), "I tipped the first pour out for Pekoe this morning. It's a waste. I do it anyway. Every time."),
  say(H(3, 5), "When I'm nervous I count seconds. When I'm very nervous I count them in halves. Today is halves."),
  say(H(3, 5), "Tea tells you who made it. Mine says 'careful'. Posy's says 'come in'. I'd like mine to say that."),
  say(H(3, 5), "You turned your cup a quarter-turn yesterday. That means thank you. — I noticed. Thank you back."),
  say(H(3, 5), 'Madam taps the table twice when a cup is good. Once when it is honest.', "Never three times. I'm waiting for three."),

  // ---- bonds 6–8: trust
  say(H(6, 8), "I don't hold my breath when you're in the room anymore. I only noticed today. Hm."),
  say(H(6, 8), "I tried brewing without the timer today. Forty seconds in, I panicked. That's progress. For me."),
  say(H(6, 8), "My mother writes every month. She asks if my nerves are rested.", "I don't know how to answer. They were never tired. Just — elsewhere."),
  say(H(6, 8), 'Sometimes I picture the crane seal on my door. Then my family reading the letter.', 'Then I stop picturing and turn the racks.'),
  say(H(6, 8), "I made a list of reasons to stay on the mountain. It was meant to be ten. I stopped at thirty-one."),
  say(H(6, 8), "You drink tea like you mean it. Most people drink it like they're waiting for something else."),
  say({ ...H(6, 8), ...FREE }, "When you come up the road the garden bell rings. I hear it in the drying room.", "{e:blush}I know your step now. That's all. It's just a fact."),
  say({ ...H(6, 8), ...FREE }, 'Would you — when you pick your bushes, save me one bud?', 'I want to see what your hands do to the leaf. For science. Mostly.'),

  // ---- bonds 9–10 (courting or partnered)
  say(H(9), "I've stopped keeping score. Of cups, of anything. It's very loud in my head without the numbers.", '{e:happy}Good loud.'),
  say(H(9), "I poured for Madam today and didn't apologise once. She looked up. She said nothing.", "{e:sad}I had to go and stand in the garden for a while. The good kind."),
  say(H(9), "There's a page in my notebook just for your laugh. I'm trying to describe it. I haven't got it yet."),
  say(H(9), "If I get the seal, I want you there. Not because it matters.", "Because you'd make it matter less. That's — better. That's what I want."),
  say(H(9), 'Two leaves and a bud. I used to say it when I was frightened.', '{e:blush}Now I say your name. It is shorter. And it works better.'),

  // ---- spring
  say({ season: 'spring' }, 'First flush soon. The buds are the size of rice grains. I check them twice a day. Three times.'),
  say({ season: 'spring' }, "Mistbloom. The garden smells green. Not grass green. Leaf green. It's different. I can explain."),
  say({ season: 'spring' }, 'I picked eleven hundred buds this morning. My thumbnail is green. It stays green until summer.'),
  say({ season: 'spring' }, "Madam's blossom tree drops petals in the drying trays. I pick them out one by one.", "She says leave them. I can't. They're not leaf."),
  say({ season: 'spring', ...H(4) }, "Spring is when the leaf forgives you least. Everything is tender. — Including me. Ignore that."),
  say({ season: 'spring', ...H(2) }, "Spring rain on new leaf. You can hear the bushes drink if you're quiet.", "Don't tell Maribel I said that. She'd put it on a sign."),
  // ---- summer
  say({ season: 'summer' }, 'Highsun. The leaf grows faster than I can pick. The only time of year I feel slow.'),
  say({ season: 'summer' }, "Too hot to wither properly. I turn the racks every twenty minutes. I've started dreaming of racks."),
  say({ season: 'summer' }, "Summer tea is honest. — That means thin. The bushes are tired. So am I."),
  say({ season: 'summer' }, "Cold-brew season. Pim keeps stealing the jars. I've labelled them 'medicine'. He still steals them."),
  say({ season: 'summer' }, 'Maribel told me to sit with my feet in the river. I did. It was very cold.', '{e:happy}I stayed eleven minutes.'),
  say({ season: 'summer', ...H(3) }, 'The cicadas in the garden buzz on the same note as the kettle. Hm.', "That isn't useful. It's just true."),
  // ---- autumn
  say({ season: 'autumn' }, "Autumn leaf is darker and slower. Good for black tea. Madam says it's the leaf remembering summer."),
  say({ season: 'autumn' }, "The persimmons by the garden wall are ripe. I don't like persimmons. I eat one every year."),
  say({ season: 'autumn' }, 'Roasting season. The drying room smells like toast. I sleep better. I have no idea why.'),
  say({ season: 'autumn' }, "Leaves on the garden path. I sweep them toward the bushes. For Brumble. If he's listening."),
  say({ season: 'autumn', ...H(6) }, 'The terraces are turning. Your farm looks like a fire from the upper bridge. I checked. Twice.'),
  say({ season: 'autumn', ...H(3) }, 'Every Lanternfall I write a steep time on my lantern and let the river have it. Don\'t ask what for.'),
  // ---- winter
  say({ season: 'winter' }, "Stillsnow. The bushes sleep. I don't know what to do with my hands. I've reordered the tins twice."),
  say({ season: 'winter' }, "Winter is for blending. Madam lets me try one blend a week. This week's was honest. Next week."),
  say({ season: 'winter' }, 'Cold hands make bad pourers. I keep mine in my sleeves until the kettle sings. Like this.'),
  say({ season: 'winter' }, 'Snowbud is picked in the last frost. Furry silver buds. Hold your breath while you pick, or they fog.'),
  say({ season: 'winter' }, "In winter people stay longer at the tables. They talk to me. I'm getting better at it. A little."),
  say({ season: 'winter', ...H(4) }, 'Two hands on the cup in winter. Madam says. I hold the pot with two hands as well. In case.'),

  // ---- weather
  now({ weather: 'rain' }, "Rain. I'm on the counter today. Table two has the best window. — You can sit there. If you like."),
  now({ weather: 'rain' }, 'Rain on the paper screens. Everyone talks more quietly. I like the teahouse best in rain.'),
  now({ weather: 'rain', ...H(3) }, "You're soaked. Here. A cloth. — Hands first, then hair. In that order. The cups can wait."),
  now({ weather: 'storm' }, "Storm. I've taken the racks in from the windows. Madam is pretending not to worry about the roof."),
  now({ weather: 'storm' }, "Storms over the Grandmother last forty minutes. I've timed six. Sit down. Don't go down the road yet."),
  now({ weather: 'mist' }, 'Mist on the garden this morning. I picked until my fingers stopped. Breath tea. It is sweeter. It just is.'),
  now({ weather: 'mist' }, "Mist. She's breathing out. Granny Posy says speak softer on mist days. — I am speaking softer."),
  now({ weather: 'mist' }, "In mist the bushes have halos. I pick by touch. It's the only time I don't count."),
  now({ weather: 'mist', ...H(4) }, 'They say what you say in mist drifts up to Hush, and the owl keeps it.', 'I said something this morning, in the garden. I will not tell you what.'),
  now({ weather: 'snow' }, "Snow. Tobin cleared the square before I was up. He always does. He thinks nobody notices."),
  now({ weather: 'snow' }, 'Snow on the garden. The bushes look like they are wearing hats. I nearly laughed. Then I covered them.'),
  now({ weather: 'wind' }, "Wind. The leaf dries too fast and curls wrong. I'll be in the drying room all day, arguing with it."),
  now({ weather: 'wind' }, 'Wind. Every chime in Kettlewick at once. Tobin must be unbearable today.'),
  now(AFTER_RAIN, 'First clear day after rain. The leaf is heavy. It will be at its best in three days. I marked it.'),
  now(AFTER_RAIN, 'Sun after rain. Everything smells new. — The bushes. And the road. And — everything. Hm.'),

  // ---- hours and places
  now({ map: 'int.teahouse', time: DAWN }, "Six-oh-four. Racks turned. You're up early. Or you never slept. — Farmers."),
  say({ map: 'kettlewick', time: [450, 540] }, 'Picking. Flags only — a bud and one leaf. Stand there. No — there. You were in my light.'),
  say({ map: 'int.teahouse', time: DAY }, 'Test pots. Nine of them. Madam tastes one. I drink the other eight. I am very awake.'),
  say({ map: 'int.teahouse', time: DAY }, "Water just off the boil. Not boiling. Not 'about'. Madam's words. I hear them in my sleep."),
  say({ map: 'kettlewick', time: [1050, 1140] }, "Supper at Maribel's. I didn't order. I never order. It's — a system. It works."),
  say({ map: 'kettlewick', time: [1140, 1260] }, 'Dusk on the upper bridge. I write the day down here. The river keeps time for me.'),
  say({ map: 'kettlewick', time: [1140, 1260], ...H(3) }, "Lune's lit the bridge lantern. Old Persimmon, she calls it. It flickers in threes. I timed it."),
  say({ map: 'int.teahouse', time: [1260, 1400] }, 'Studying. Kitchen, Guest, Festival, Lantern. I have never made a Lantern cup. — Yet.'),
  now({ time: LATE }, "It's late. You should be asleep. — So should I. Don't tell Madam."),
  now({ time: LATE, weather: ['rain', 'storm'] }, "You walked here in this? At this hour? Sit by the kettle. Don't argue. The kettle has seniority."),

  // ---- days of the week
  say({ dayOfWeek: 0, map: ['terrace_road', 'int.wick_cottage'] }, "Monday. Posy's leaf. She lets me pick if I don't hover. I hover."),
  say({ dayOfWeek: 0, map: 'kettlewick' }, 'Monday. Paper from the Pantry. I need ninety sheets. Odessa sells hundreds. We argue politely.'),
  say({ dayOfWeek: 6, map: 'int.teahouse' }, "Sunday. Madam teaches, I serve. If you order, order slowly. I'll get it right."),
  say({ dayOfWeek: 2, time: EVENING, map: 'int.teahouse' }, "Wednesday. Maribel's cart is shut, so I eat here. Alone. It's very quiet. I mind a little."),
  say({ dayOfWeek: [1, 5] }, "Fen's cart is up. They sell 'moss-coffee'. It isn't coffee. It isn't moss. I asked. They smiled."),
  say({ dayOfWeek: [1, 5], ...H(5) }, 'I send a few samples down with Fen, sometimes. To the city. To nobody in particular.', "Don't tell Madam. It's — practice. In being tasted by strangers."),

  // ---- festivals (eve and morning)
  fest('spring', 12, 'First Flush tomorrow. Nine cups, blind. I have tasted every tin in the house twice. My tongue hurts.'),
  fest('spring', 13, "First Flush. Don't talk to me. — Sorry. Talk to me after. I'll need it after."),
  fest('spring', 25, "Blossom viewing tomorrow. Sister Yew's bowl of names. Please don't draw mine. I never know what to give."),
  fest('summer', 10, "Paddy Splash tomorrow. Mud to the knees. I'll be on the dry part of the bank. There's always a dry part."),
  fest('summer', 26, "Firefly Vigil tomorrow. Everyone counts in secret. Counting is the one festival thing I'm good at."),
  fest('autumn', 13, 'Harvest Table tomorrow. I am bringing tea eggs. Forty-eight. Soaked nine hours. Not eight.'),
  fest('autumn', 27, "Lanternfall tomorrow. I've written my steep time already. It's for someone. I won't say who."),
  fest('winter', 11, "Steam and Snow tomorrow. I'll make the butter tea properly. Nobody will notice. I will notice."),
  fest('winter', 27, "Long Night tomorrow. They'll say her name first. Mistress Lark's. I'll stand near the front."),
  fest('winter', 28, "Long Night. I'll carry a flame down the Hundred Steps. My hands don't shake with fire. Only with tea."),
  big(6, { season: 'spring', day: 7 }, "It's my birthday. — Maribel told you. She tells everyone. She made a bun with my face on it.", "{e:blush}I couldn't eat it. It looked so hopeful."),
  big(4, { season: 'spring', day: 9 }, "Pim's birthday tomorrow. He asked for a 'tea that tastes of nothing'. I'm giving him hot water. In a box."),

  // ---- the village
  say(undefined, "Madam's fourth 'adequate' was on a Thursday. Raining. Mothermist, second infusion. I remember the cup."),
  say(undefined, "Maribel brings me noodles and asks nothing. Then she asks everything. In that order. Every day."),
  say(undefined, "Granny Posy won't tell me one steep time. She says 'when it's ready'. That isn't a time. It's a feeling."),
  say(undefined, 'Dorian ordered our oldest Mothermist and put honey in it. I watched. I said nothing. I am growing.'),
  say(undefined, "Lune lets her tea go cold all day. She says it tastes like evening. — It tastes like cold tea."),
  say(undefined, "Anselm ordered the cheapest pot again. Then told me how to brew it. He was wrong. Confidently."),
  say(undefined, "Pim asked if tea is just leaf soup. I said yes, technically. He's been unbearable since."),
  say(undefined, 'Master Hale drinks our strongest black in one swallow. No sugar. Madam respects him for it.'),
  say(undefined, "Ilka says white tea is 'hot water and good intentions'. She's wrong. — She's a little right."),
  say(H(2), 'Juno brought me a beetle that smells of jasmine. Really. I have told nobody. Who would believe it?'),
  say(H(3), 'Kesh brought me tea he roasted on his stove. Smoky. Wrong. I liked it. Do not tell him.'),
  say(H(3), "Sorrel names every leaf by looking. She never lifts the lid to smell. Odd, for an apothecary. Hm."),
  say(H(4), "Tobin used to hang little chimes outside my window. He thinks I never knew.", "I knew. I kept every one. They're in a tin. Labelled."),
  say(H(2), 'Nessa holds her doorstep cup for exactly three seconds. Then she is gone. It counts as manners. Just.'),
  say(H(5), "Madam visits Elder Oriel on Mondays. They sit in silence for an hour, she says. Properly. I can't do that yet."),

  // ---- the lanterns
  say({ notFlag: 'rite.leaf' }, "The tea's been thin since before I came. Madam says it used to taste of more.", "I'm learning from the ghost of a flavour. It's hard to aim at."),
  say({ notFlag: 'rite.leaf', ...H(4) }, 'Madam says the crane seal waits for the Leaf lantern. Thirty years, nobody. I think she is waiting too.'),
  lit('loam', "The Loam lantern is lit. On your farm. Mistress Lark kept that one.", "She'd have pretended not to cry. Then she'd have gone and turned some soil."),
  lit('leaf', "Pekoe's awake. I tasted the garden this morning. Sweeter. Not by much. By enough.", "{e:sad}Madam tipped the first pour out and said, 'There. He'll have that one.' — I had to sit down."),
  lit('stream', "The ferry's running? Kesh must be — I don't know what Kesh is when he's happy. Loudly quiet."),
  lit('grove', "Spirit paths in the mist, Sorrel says. I'm not walking one. I'd count the stones. You're not supposed to."),
  lit('hearth', 'The springs are hot again. Maribel made me sit in one. To the chin. Eleven minutes.', "{e:happy}I didn't think of anything once. Is that what resting is?"),
  lit('stone', "The deep Stair is open. Be careful down there. — That's all. I don't have a number for it. Be careful."),
  lit('herd', "Butter tea from the upper meadow. Madam drank a cup and said 'Hm.' My word. I didn't know she had it."),
  lit('craft', "A night market on the square. I'm going to sell cups. Small ones. Mine. — If they're good enough."),
  lit('moon', "Mistress Lark climbed for that lantern until her knees wouldn't. You finished it.", "I poured a cup out this morning. Not for Pekoe. For her."),
  say({ flag: 'rite.leaf', ...H(6) }, "Madam has started using the word 'seal' in sentences near my name. Not to me. Near me."),

  // ---- your grandmother
  say(H(2), 'Mistress Lark picked with her left hand and steadied the stem with her right. I copy it. Slower. Better.'),
  say(H(4), "She laughed at my notebook, then borrowed it. It came back with one line added.", "'Stop counting, girl.' In pencil. I've never rubbed it out."),
  say(H(6), "The last time she came in she tasted my pot and said 'Adequate', in Madam's voice.", "{e:happy}Madam threw a cloth at her. It's the only time I've seen Madam throw anything."),

  // ---- you
  news({ skill: { id: 'farming', min: 4 } }, "Maribel says your farm ships more than the Reeds now. Anselm must be furious. — Good."),
  news({ skill: { id: 'farming', min: 8 } }, "I walked past {farm} today. Your rows are straighter than my handwriting. I'm going to practise."),
  news({ skill: { id: 'teacraft', min: 3 } }, "You've been working leaf. Green under the nails. I can tell from here. — Welcome. It doesn't wash off."),
  news({ flag: 'farm.glasshouse' }, 'The glasshouse stands again. She hauled water to the old one every summer, she told me. In a bucket.'),
  news({ year: 2 }, "A whole year. I've marked it. In the notebook. — There's a lot of you in the notebook. It's mostly weather."),

  // ---- once: small confidences
  once(H(1), "Do you see the teahouse sign? The crane has one feather too many. I count it every morning. It's still wrong."),
  once(H(2), "I trim my own fringe. With the tea scissors. Don't tell Madam. She'd never use them again."),
  once(H(2), "There's a crack in the third cup of Madam's tasting set. I filled it with gold lacquer.", "She hasn't noticed. Or she has. With Madam you can't tell."),
  once(H(3), "Leaf and ash. — That's what I say instead of swearing. Posy says it's the saddest swear she's ever heard."),
  once(H(3), "I talk to the kettle when Madam's out. It answers. That's just the boiling. — Still."),
  once(H(3), "I've never climbed to Cloudgate. I'm afraid of the last switchback. Not the height. The view."),
  once(H(4), 'My first week here I cried in the drying room. Mistress Lark found me, handed me a rake and left.', 'It helped. I still don\'t know why.'),
  once(H(4), "I can whistle. Very well. I never do. Whistling is loud."),
  once(H(5), "Maribel thinks Dorian and I are sweet on each other because we talk about the lowlands.", 'We talk about lowland rain. It is flatter. That is the whole conversation.'),
  once(H(5), 'I copied every First Flush result since 1139 into the back of my notebook.', 'Your grandmother and Posy won twenty-two between them. Counting the tie. They both count the tie.'),
  once(H(5), "Tobin asked me to a festival once. Years ago. I said I had racks. I did have racks. I still feel bad."),
  once(H(6), "The pencil behind my ear isn't sharpened. It hasn't been for a year. It's just — there. In case."),
  once(H(6), "When I was small I wanted to keep a toll bridge. For the counting. Obviously."),
  once({ ...H(7), ...FREE }, "I wrote my mother a letter about you. I didn't send it. It was mostly about your boots."),
  once({ ...H(8), ...FREE }, 'If you ever brought me a cup you made — not bought, made — I think I would keep the leaves.', '{e:blush}Dried. In a tin. Forever. — Hm. Forget I said forever.'),

  // ---- choices
  ask(H(1), ["Can I ask you something? A cup is a little wrong. The customer loves it. Do I tell them?"], [
    opt('Tell them.', 10, "Hm. Yes. Honest. That's what Madam would say. I'm not sure it's what I'd say."),
    opt('Let them love it.', 20, "{e:happy}That's what Mistress Lark would have said. She'd have winked."),
    opt('Fix it quietly next time.', 15, "Quietly. Yes. That's very — me. Thank you."),
  ]),
  ask(H(2), ['My test pots keep coming out bitter. The water is right. The time is right.', 'What am I doing wrong?'], [
    opt('Try cooler water.', 15, "I did. — Not cool enough, maybe. I'll go four degrees down. You might be right."),
    opt('Stop watching it.', 20, '{e:surprised}Posy said that. Word for word. Are you two plotting?'),
    opt('Maybe the leaf.', 5, "Madam says the leaf is never wrong. — Madam has been wrong once. I'll check."),
  ]),
  ask(H(3), ['Madam wants me to enter the blind tasting again. I came fourth last year. Should I?'], [
    opt('Of course.', 15, "Fourth isn't last, Maribel says. It isn't first, either. — All right. I'll enter."),
    opt('Only if you want to.', 20, "Want. Hm. Nobody asks me that. — I want to. I'll enter."),
    opt("You'll win this time.", 10, "{e:blush}You don't know that. — Say it again anyway."),
  ]),
  ask(H(4), ['Is it better to be very good at one thing, or a little good at many?'], [
    opt('One thing.', 10, "That's what I tell myself at night. It sounds lonelier when you say it."),
    opt('Many things.', 15, "Like you. Soil, fish, stone, leaf. A little good at all of it. — That's a compliment."),
    opt('Good with people.', 20, "{e:surprised}That isn't a — it is a thing. Leaf and ash. I'm bad at it."),
  ]),
  ask(H(5), ['My mother asks when I am coming home. What would you write, if you were me?'], [
    opt("That you're happy here.", 20, "Am I? — I think so. I'll have to check. I'll check tonight."),
    opt('Nothing yet.', 5, "'Nothing yet.' I've written that for two years. It's thin. Like summer tea."),
    opt('The truth.', 15, "The truth. Hm. I'll need more paper."),
  ]),
  ask(H(6), ["If I never get the seal — not ever — is that failing?"], [
    opt('No.', 15, "{e:sad}You say it so easily. I'd like to say it that easily."),
    opt('Only if you stop.', 25, "Only if I stop. I'm writing that on the first page. Ink, not pencil."),
    opt('Seals are for jars.', 20, "{e:happy}That's a terrible joke. I'm going to remember it forever."),
  ]),
  ask({ ...H(7), ...FREE }, ['A perfect cup alone, or an honest cup with someone. Which would you drink?'], [
    opt('Perfect, alone.', 5, 'Hm. I used to say that. Before the mountain.'),
    opt('Honest, with someone.', 20, "{e:blush}Yes. That's — yes. I'll make it honest, then. On purpose."),
  ]),

  // ---- courting
  say(COURTING, 'I came to your farm at dawn. For the leaf. — For the leaf. And you. Mostly the leaf. — No.'),
  say(COURTING, "I've rehearsed every conversation with you since the bouquet. None of them went like this one. Better."),
  say(COURTING, "Maribel asks every day what we talked about. I tell her 'tea'. It's always partly true."),
  say(COURTING, "I closed my notebook when you came in. I've never done that. It's still closed. Look."),
  say(COURTING, "Madam told me to take the afternoon off. She was smiling. It was the most frightening thing I've seen."),
  say(COURTING, "If I'm on your upper terrace at six on a mist morning, that's normal. Picking. Don't make a fuss."),
  say(COURTING, "I poured for you yesterday without counting. I don't know how long it steeped.", '{e:blush}You drank all of it. I have been dizzy since.'),
  say(COURTING, "My ears go red when you say my name. I know. Don't say it again. — Say it again."),
  say(COURTING, "You smell like the drying room. Toasted leaf. It is very distracting. At work."),
  say(COURTING, "I told my mother there's someone. She wrote back four pages. I've read the first line. Enough for now."),
  say(COURTING, 'The kettle sings every eight minutes. I think of you every time it does.', "That's — a lot of times. I've counted. Sorry."),
  say(COURTING, 'Your hands are rough from the farm. I like them. — I am writing that down so I stop saying it.'),
  say(COURTING, "I bought a second cup. For your house. It's on my shelf, waiting. I dust it daily. — Too much?"),

  // ---- partnered
  say(PARTNER, "I built the drying rack by our kitchen window. It's two degrees crooked. I've decided to leave it."),
  say(PARTNER, 'Mist this morning. I was on the upper terrace at five. You were asleep. I picked for both of us.'),
  say(PARTNER, "Four days at the teahouse, three days here. Four and three. Seven. I like the arithmetic of us."),
  say(PARTNER, "Our kettle is louder than Madam's. I like it. It sounds like it lives here."),
  say(PARTNER, "You left your boots in the doorway again. I moved them. Then I put them back. I like seeing them."),
  say(PARTNER, "I brewed from your bushes this morning. I didn't time it.", "{e:happy}It was good. I think. You'd know better. You drank it."),
  say(PARTNER, "Madam visits on Restday and inspects my rack. 'Crooked,' she says. Then takes a handful of leaf home."),
  say(PARTNER, 'Breakfast. You eat too fast. I brew too slowly. In the middle, we are both on time.'),
  say(PARTNER, "I wrote 'home' on the back of a tin today. Then I realised which house I meant. This one."),
  say(PARTNER, "I don't apologise when I pour anymore. Have you noticed? I'm not sorry about that."),
  say(PARTNER, "When you're late in, I keep the pot warm. I don't steep it. I wait. I used to be bad at waiting."),
  say(PARTNER, "My notebook has a section for you now. It isn't about tea. It's just mornings. Lots of mornings."),
  say({ ...PARTNER, weather: 'rain' }, "Rain on our roof. It's louder than the teahouse screens. Sit. I'll pour. I won't count."),

  // ---- the player is partnered with someone else
  line(TAKEN, ["I heard. About you and — I heard. Hm. Good. That's good.", "I'm glad. — I'm saying it right. I'm glad."], { once: true, priority: 3 }),
  say(TAKEN, 'How is everyone at {farm}? You look rested. That isn\'t an accusation. It\'s good.'),
  say(TAKEN, "If you two ever want a pot for two, come on a Sunday. I'll pour. I'm better at pouring now."),
];

export default {
  id: ID,
  intro: [
    "Oh. You're — the new farmer. The Lark's grandchild. Hm.",
    'Wren. Apprentice here. Drying room, tasting table, garden. In that order, most days.',
    "{e:blush}Your grandmother taught me to pick. Two leaves and a bud. — Sorry. You didn't ask. I'll go.",
  ],
  lines,
  gift: {
    love: [
      '{e:surprised}{item}. — Wait. Let me look at it under the window. — Yes. Oh, yes.',
      "{e:happy}{item}! You thought about this. I can tell. I'm going to ration it.",
      "{e:happy}I'm writing today's date down. With a star. I don't give stars.",
      "{item}. Hm. Hm! I don't have a number for how good this is. That has never happened.",
    ],
    like: [
      "{item}. Thank you. That's useful. — That's kind. I meant kind.",
      "Oh, {item}. I'll keep it by the tins. The shelf looks better already.",
      '{e:happy}Thank you. Both hands — like this. There.',
      '{item}. A good choice. Not perfect. Good. From me that is high praise.',
    ],
    neutral: [
      "{item}. Thank you. I'll — find a place for it.",
      'Oh. {item}. Thank you. Hm.',
      "I don't know what to do with {item}. I'll think of something. Eventually.",
      'All right. {item}. Thank you for thinking of me.',
    ],
    dislike: [
      "{item}. I'll have to wash my hands before the tasting table. Thank you, though.",
      "Oh. {item}. It's honest. — Sorry. I know what that means. I meant it gently.",
      "I'll take it. Both hands. I'll wash them after. Don't be offended.",
      "{e:sad}{item}. I can't use this. I'm bad at pretending. Sorry.",
    ],
    hate: [
      "{e:angry}{item}. — No. I'm sorry. No. It'll get into the leaf.",
      '{e:angry}Is this burnt? It is. Leaf and ash. Leaf and actual ash.',
      '{e:angry}Please take {item} away from the tins. Please. Now.',
      "{e:angry}I'm going to pretend this didn't happen. You should too.",
    ],
    birthday: [
      "{e:surprised}You remembered. I didn't think anyone wrote it down except me.",
      "{e:blush}For my birthday? I'm twenty-five. That's not important. This is.",
      'Maribel told you. Of course she did. — Thank you. Really.',
      '{e:happy}A birthday gift. I don\'t know what to do with my face. Give me a second.',
    ],
  },
} satisfies DialogueDef;
