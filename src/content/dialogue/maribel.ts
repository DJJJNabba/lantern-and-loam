/**
 * Maribel Quince — talk lines. Owner: dialogue-a. Voice reference: docs/design/cast.md §Maribel.
 * Rapid, run-on, warm; stacked clauses with "so—" and "anyway—"; names people by what they order; gossip delivered
 * like a weather report. Her own secret (the cookery-school letter) stays in her apron pocket until bond 8.
 * Priority ladder: see wren.ts (0 everyday · 1 weather/late · 2 choices · 3 milestones · 4 festivals · 5 lanterns · 6 birthday).
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import { beats } from './_beats';

const ID = 'maribel';
const ROMANCEABLE = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune'];
const status = (npc: string, s: 'courting' | 'partner'): Condition => ({ custom: { id: 'npc.status', args: { npc, status: s } } });
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const COURTING = status(ID, 'courting');
const PARTNER = status(ID, 'partner');
const TAKEN: Condition = { any: ROMANCEABLE.filter((n) => n !== ID).map((n) => status(n, 'partner')) };
const FREE: Condition = { not: TAKEN };
const AFTER_RAIN: Condition = { weather: ['clear', 'cloudy'], custom: { id: 'rained_yesterday' } };
const DAWN: [number, number] = [360, 570];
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
  ...beats('maribel'),
  news({ flag: 'pim.told_maribel' }, "Pim came to the cart and confessed. The bun! A crow with his face, apparently. He said you made him.", "{e:happy}I gave him another bun. For honesty. Don't tell him that's the trick. Ha!"),
  // ---- bonds 0–2
  say(H(0, 2), "Hi hi! Noodles? Buns? Both? Both is correct. Everyone says both eventually, so — save time, say both."),
  say(H(0, 2), "You're the Lark's grandchild! Everyone's talking. Mostly good! Some of it's Anselm. Ignore the Anselm bits."),
  say(H(0, 2), "So — the trick to the queue is, there isn't a queue, there's a crowd, and I remember who came first. I always do."),
  say(H(0, 2), "Kettle buns. Nine pleats each. Nine! For luck. Also because eight looks lazy. Try one. Go on."),
  say(H(0, 2), "You haven't got a usual yet. Everybody's got a usual. Give me a week. I'll find yours. I always find it."),
  say(H(0, 2), "Mind the broth, it spits! Like Pim. — No, Pim spits less. Pim's improved. Broth hasn't."),
  say(H(0, 2), "Mum runs the Pantry, I run the cart, Pim runs away. Family business! Anyway, what can I get you?"),
  say({ ...H(0, 2), map: 'kettlewick' }, "Welcome to the best seat in Kettlewick. Under the crane. Out of the wind. Smells of soy. Sit, sit."),

  // ---- bonds 3–5
  say(H(3, 5), "Dough at six, broth at seven, queue at half nine, gossip all day, feet gone by eight. Living the dream!"),
  say(H(3, 5), "So — Plain Broth No Scallion came by again. Paid in exact change. Stood there nine minutes. Nine!"),
  say(H(3, 5), "Extra Hot Water, No Leaves was here. That's Wren. She brings her own tea. To a noodle cart. Love her."),
  say(H(3, 5), "Double Chilli, Two Bowls had three bowls today. That's Tobin. Something's up. I'll find out by Friday."),
  say(H(3, 5), "Berto's broth is better than mine. For now. Write that down. No — don't. Don't write that down."),
  say(H(3, 5), "Thessaly sells me the ugly fish cheap. Ugly fish make the best broth. Life lesson. Ugly's where flavour lives."),
  say(H(3, 5), "Anyway — I name everyone by their order. Saves time. Also people are their orders. You'd be amazed."),
  say(H(3, 5), "So Mum says 'policy' whenever she's about to be kind. Whole village knows. She doesn't know we know. Don't tell."),
  say(H(3, 5), "Pim says he's allergic to vegetables. I said name one. He said 'Carrot-itis.' — I hid carrot in his egg. Cured."),
  say(H(3, 5), "Gossip report: high pressure over the Pantry, light grumbling at the forge, chance of romance by the bridge. Ha!"),

  // ---- bonds 6–8
  say(H(6, 8), "Mum lights the ledger lamp after we're in bed. She thinks I can't see it under the door. I can. Every night."),
  say(H(6, 8), "Everybody tells me everything. Nobody asks me anything. Funny, isn't it? — No. It's fine. Ha. Want a bun?"),
  say(H(6, 8), "I want a roof. Four tables. A sign. Quince Noodle House. Then I could sit down sometimes. Imagine sitting!"),
  say(H(6, 8), "Sometimes I think people love my food and my gossip and not — anyway. Anyway! Broth's boiling. It isn't."),
  say(H(6, 8), "My dad died when I was four. I remember his hands making dough. That's all. Floury hands. It's a good thing to keep."),
  say(H(6, 8), "Pim keeps 'borrowing' from my savings jar. I keep refilling it. We both know. It's like a very slow argument."),
  say({ ...H(6, 8), ...FREE }, "I've tried six names for you and none of them fit. That never happens. Everybody fits an order. Not you."),
  say({ ...H(6, 8), ...FREE }, "{e:blush}I saved you the last bun. I didn't mean to. My hands just put it aside. Anyway — here. Hot."),

  // ---- bonds 9–10
  say(H(9), "I told Mum. About the letter. She said 'Policy is you go for one season.' Then she hugged me so hard I squeaked."),
  say(H(9), "You know what's the best thing? You ask me questions. About me. I keep running out of answers. In a good way."),
  say(H(9), "{e:blush}I sat down today. In the middle of the rush. Just sat. Because you were there. Nobody starved. Imagine!"),
  say(H(9), "I'm going to call the noodle house Quince's. Just Quince's. You'll have the first table. Forever. Policy."),
  say(H(9), "So — I've stopped telling you gossip. Noticed? I'd rather hear about your day. Your day's better. Honestly!"),

  // ---- spring
  say({ season: 'spring' }, "Wild garlic season! I'm putting it in everything. Everything! The broth, the buns, Pim's porridge. He'll never know."),
  say({ season: 'spring' }, "Spring greens from Reed's Commons. Anselm sells them by the shout. 'Freshest on the mountain!' He's not wrong."),
  say({ season: 'spring' }, "Mistblossom dumplings soon. Pink rice, a little blossom, a lot of patience. I fold two hundred. My thumbs hate me."),
  say({ season: 'spring' }, "So — bamboo shoots, fiddleheads, peas. Spring's like the mountain emptied its pockets on my cart."),
  say({ season: 'spring', ...H(3) }, "First Flush dumpling stall! Green tea dough. Wren says it's 'wasting leaf'. She eats six."),
  say({ season: 'spring', ...H(5) }, "Spring's when people come back up the road. For a week. Visiting. They always order what they had as kids."),
  // ---- summer
  say({ season: 'summer' }, "Highsun! Cold noodles! Cucumber, sesame, ice from the Lodge cellar. Garrick charges me in buns."),
  say({ season: 'summer' }, "So hot today I'm cooking the broth by standing near it. — Joke. Mostly. Hand me that fan?"),
  say({ season: 'summer' }, "Paddy Splash coming! I feed everyone after. Mud people are hungry people. Anselm eats like a duck. Constantly."),
  say({ season: 'summer' }, "Summer evenings everyone stays out late. Late people order more. Summer is very good for business!"),
  say({ season: 'summer', ...H(3) }, "My birthday's in Highsun! Pim always tries to buy me something from Fen. It's always a spoon. I have nine spoons."),
  say({ season: 'summer', ...H(6) }, "Firefly Vigil's the one night I don't cook. Nothing hot, that's the custom. I don't know what to do with my hands."),
  // ---- autumn
  say({ season: 'autumn' }, "Mushroom season! Sorrel sells me caps but won't eat my mushroom broth. 'Professional reasons.' Hmph."),
  say({ season: 'autumn' }, "Chestnuts, squash, persimmon. Autumn's the season that tastes like it's trying to hug you."),
  say({ season: 'autumn' }, "Harvest Table soon. I'm serving. And entering a dish under Pim's name. It'll lose to Berto. It always loses to Berto."),
  say({ season: 'autumn' }, "So — the river's got that cold smell. Bun weather's coming. I can feel it in my elbows."),
  say({ season: 'autumn', ...H(4) }, "Lanternfall's my favourite. Everyone on the bridge, all the little lights going. I cry every year. Pim times it."),
  say({ season: 'autumn', ...H(6) }, "Dad's lantern. I paint a bun on it every year. Floury hands. Mum pretends not to see. She paints one too."),
  // ---- winter
  say({ season: 'winter' }, "Cold snap! Bun weather! I'll sell out by noon and cry by two. Happy crying. Mostly tired crying."),
  say({ season: 'winter' }, "Winter noodles: thick ones. Broth so dark you can't see the bottom. Garrick calls it 'Stair broth'. Compliment."),
  say({ season: 'winter' }, "Steam and Snow! Sweet ginger soup, hot noodles, eggs in the springs — if they're warm. Fingers crossed."),
  say({ season: 'winter' }, "Long Night soup. Nine ingredients. Every family's different. Ours has a secret one. It's carrot. Don't tell Pim."),
  say({ season: 'winter', ...H(3) }, "So the trick with snow is, nobody wants to cook, everybody wants to eat. Which is where I come in! Ta-da."),
  say({ season: 'winter', ...H(5) }, "Mum checks the board for Tam's barge every winter. It's always late. She checks anyway. I bring her tea."),

  // ---- weather
  now({ weather: 'rain' }, "Rain! Cart's under the Pantry awning. Everyone squeezes in and tells me things they'd never say in the sun."),
  now({ weather: 'rain' }, "So — rain report: Nessa's soaked, Dorian's umbrella has opinions, and Hale's stood in a puddle on purpose."),
  now({ weather: 'rain', ...H(3) }, "You're drenched! Under the awning, quick — here, hot broth, no charge. Policy. Mum's rubbing off on me."),
  now({ weather: 'storm' }, "Storm! I've tied the cart down and the steamers down and nearly Pim down. He wanted to watch the lightning."),
  now({ weather: 'storm' }, "Nobody's out in this but you. So — you get the whole pot. Extra egg. Stay till it passes. That's an order."),
  now({ weather: 'mist' }, "Mist! Can't see the crane from the cart. People just loom out of it asking for buns. Like friendly ghosts."),
  now({ weather: 'mist' }, "Mist means she's breathing out, Granny Posy says. So we speak quiet. I'm trying! This is me quiet!"),
  now({ weather: 'mist', ...H(4) }, "They say what you say in mist floats up to the owl. So — I told the mist a secret this morning. A big one."),
  now({ weather: 'mist', ...H(6) }, "Mist at dusk and the lanterns all get halos. The whole square looks like a bowl of broth with the lid off. Lovely."),
  now({ weather: 'snow' }, "Snow! No Pantry shift for me, just buns, buns, buns. Hot ones. Line's round the crane already. Want one?"),
  now({ weather: 'snow' }, "Tobin cleared the square at dawn so I could set up. I pay him in soup. He'd do it anyway. That's Tobin."),
  now({ weather: 'wind' }, "Wind! Hold your bowl. Hold your hat. The scallions are flying. Somebody's going to get garnished."),
  now({ weather: 'wind' }, "So — the wind took Dorian's umbrella halfway to the bridge. He ran after it. Ran! I nearly dropped a pot."),
  now(AFTER_RAIN, "First clear day after rain. Everyone comes out at once. So — busiest noon of the week. Wish me luck!"),
  now(AFTER_RAIN, "Sun after rain! The square smells of wet stone and broth. Best smell in Kettlewick. Tell me I'm wrong."),

  // ---- hours and places
  now({ time: DAWN, map: 'int.quince_house' }, "Dough! Broth! Pim! — Sorry, morning. Six o'clock. You're up. Want to knead? Knead. Here. Like a cat."),
  say({ map: 'kettlewick', time: [570, 840] }, "Noon rush in three, two — anyway, stand at the end of the counter, I'll do yours between Two Pork and Extra Egg."),
  say({ map: 'int.pantry' }, "Pantry shift! Two till four so Mum can do the post. I'm faster at change than her. Don't tell her. She knows."),
  say({ map: 'kettlewick', time: [960, 1200] }, "Supper rush! The village eats at dusk, after the lanterns. Don't eat in the dark — that's bad luck and bad service."),
  say({ map: 'kettlewick', time: [1200, 1260] }, "Bench three, after closing. My feet are gone. You can sit, if you tell me something I don't know. Try."),
  say({ map: 'int.inn' }, "Wednesdays I cook beside Berto. I steal one thing every week. He teaches me one thing worth stealing. Fair trade."),
  say({ map: 'int.archive' }, "Bun delivery! For Plain Broth No Scallion. He's — asleep on his books again. Shh. I'll leave it on the pile."),
  now({ time: LATE }, "You're up late! So am I. Prepping tomorrow's dough. Rule is: what you knead at night rises by morning. Like worry."),
  now({ time: LATE, weather: ['rain', 'storm'] }, "Out at this hour, in this! Come in, come in — Mum's asleep, so whisper. There's broth on the back of the stove."),

  // ---- days of the week
  say({ dayOfWeek: 2 }, "Wednesday! Cart's shut. Fish, vegetables, Berto's kitchen, footbath, Dorian's bun, bridge. My 'day off'. Ha!"),
  say({ dayOfWeek: 2, map: 'steamrest' }, "Footbath. My one hour of sitting. Don't tell anybody where I am. — You're not anybody. You can stay."),
  say({ dayOfWeek: 6, map: 'kettlewick' }, "Sunday! Break at the school tree with Pim. He tells me what he learned. It's always about frogs. Every week."),
  say({ dayOfWeek: [1, 5] }, "Fen's cart day. Pim's been saving. It'll be a spoon. I'll love it. Anyway — Fen's 'instant noodles'? Never. Never!"),
  say({ dayOfWeek: [1, 5], ...H(3) }, "Nessa's up with the post today! She'll stop for a bun and tell me everything in four minutes. Best four minutes."),

  // ---- festivals
  fest('spring', 12, "First Flush tomorrow! Green tea dumplings, two hundred. Wren's not sleeping. I'm bringing her soup at midnight."),
  fest('spring', 25, "Blossom viewing tomorrow! Pink dumplings, blossom rice balls, a picnic for the whole village. Come hungry."),
  fest('summer', 10, "Paddy Splash tomorrow! Cold noodles for forty. Grilled corn. Watermelon in the river. Anyone touches it early, dies."),
  fest('summer', 26, "Firefly Vigil tomorrow. Cold mint tea and little rice cakes in leaves. Nothing hot. I'm going to be so bored."),
  fest('autumn', 13, "Harvest Table tomorrow! Pim's 'entry' is my chestnut rice. Shh. It'll lose to Berto. We'll cheer anyway."),
  fest('autumn', 14, "Harvest Table! For Oben, first! — I've set the spare bowl. If you're late, it's yours. Lucky you. Be late."),
  fest('autumn', 27, "Lanternfall tomorrow! Roast sweet potatoes, chestnut soup, hot cider. I'll cry on the bridge. Pim times it."),
  fest('winter', 11, "Steam and Snow tomorrow! Egg race, ginger soup, noodles. If the springs are cold I'm bringing a very big pot."),
  fest('winter', 27, "Long Night tomorrow. Nine-ingredient soup for everybody. Mum stirs. I taste. Pim 'helps'. Nine for the nine."),
  big(6, { season: 'summer', day: 24 }, "My birthday! Twenty-six! Pim got me a spoon! It's a lovely spoon! I have ten! I'm going to cry into a bun!"),
  big(4, { season: 'spring', day: 9 }, "Pim's birthday tomorrow! Frog-shaped bun. With a carrot inside. He'll eat it. He won't know. Victory!"),
  big(4, { season: 'autumn', day: 9 }, "Mum's birthday tomorrow. She says 'no fuss'. Policy. I'm making a cake the size of the counter. Fuss."),
  big(4, { season: 'spring', day: 6 }, "Extra Hot Water's birthday tomorrow! Wren! I'm making her a bun with her face on it. She'll hate it. She'll keep it."),

  // ---- the village
  say(undefined, "Ysolde bought a bun once. Ate it with a fork. I've never been so honoured or so frightened."),
  say(undefined, "Same As Yesterday came by. That's Hale. Every day. Same bowl. He nods. I nod. Thirty seconds. Beautiful."),
  say(undefined, "Four Pork-and-Chive is Ilka. She eats standing up, looking at the bridge. I think she's checking it."),
  say(undefined, "Plum Rice Ball, Wrapped. That's Kesh. He says 'Mm.' I say 'Mm.' Whole relationship. Very healthy."),
  say(undefined, "No Mushrooms, She'll Know — that's Sorrel. Won't eat anyone else's mushrooms. Not even mine. Hmph!"),
  say(undefined, "Whatever's Left, Cold. That's Lune. She comes at midnight for the end of the pot. I leave it on the step for her."),
  say(undefined, "Small Bowl, Long Speech — Elder Oriel. Lovely man. Takes twenty minutes to finish twelve noodles."),
  say(H(2), "Soft Noodles, Extra Story is Stellan. Pim sits at his feet. I give Pim a bowl to keep him there. Childcare!"),
  say(H(2), "Delver's Portion — Garrick. Twice what anyone eats. Tells me he's dying every Tuesday. Eats like a man who isn't."),
  say(H(3), "Fish Head, Fight Me — Thessaly. She checks my broth with her finger. Then nods. Best review I get."),
  say(H(3), "Bun To Run — that's Nessa. Doesn't stop walking. I throw it. She catches it. Every time. Two years now."),
  say(H(3), "So — Anselm orders Extra Rice and then tells me his rice is better. It is. Don't tell him. He'd have it carved."),
  say(H(4), "Plain Broth No Scallion has started ordering scallion. Started! I don't know what that means. I know what it means."),
  say(H(5), "Berto cried into my broth last Wednesday. Said it reminded him of his mother's. Then said it needed salt. Both true."),

  // ---- the lanterns
  say({ notFlag: 'rite.hearth' }, "The inn bathhouse used to be steaming when I was tiny. Mum took me. Now Berto sweeps a cold terrace every morning."),
  say({ notFlag: 'rite.hearth', ...H(4) }, "People eat alone more since the springs went cold. You can see it. I try to fix it with buns. It half works."),
  lit('loam', "Your vegetables! They're enormous! Anselm came by to complain about the size of your radishes. Jealous. Love it."),
  lit('leaf', "Extra Hot Water cried on my cart! Happy crying! The tea's sweet again! I gave her a free bowl. She paid anyway."),
  lit('stream', "Fish! So many fish! Thessaly's selling me the pretty ones now. I don't know what to do with pretty fish!"),
  lit('grove', "Sorrel brought me a basket of caps from the glade. Then watched me cook them. Then ate one. One! History!"),
  lit('hearth', "Oben's awake! The springs are steaming! Berto's crying in the bathhouse! I'm crying at the cart!", "{e:happy}Oben never eats alone. I've set a bowl at the end of my counter. For him. For anyone."),
  lit('stone', "The deep Stair's open. Garrick ate three Delver's Portions to celebrate. Hale said 'Hrm' with a smile. Spooky."),
  lit('herd', "Butter! Cream! Eggs as big as your fist! The upper meadow's like a pantry fell out of the sky."),
  lit('craft', "A night market! Stalls till midnight! I'm doing late bowls under lanterns.", "{e:blush}And — I'm practising. For a roof. For four tables. Don't tell. You'll tell. Don't."),
  lit('moon', "All nine! Mum lit a candle in the window and didn't do the ledger tonight. First time in years. She just sat."),
  say({ flag: 'rite.hearth', ...H(3) }, "The bathhouse is open and Berto's doing breakfast in it. Eggs boiled in the spring. He's unbearable. It's wonderful."),

  // ---- your grandmother
  say(H(2), "Mistress Lark ordered Ninth-Furrow Porridge, Extra Leek. Every week. She said I salted better than her. Big praise."),
  say(H(4), "She taught me to fold nine pleats. 'One for each Warden, love, and don't skip the owl.' I never skip the owl."),
  say(H(6), "She paid for the last week of her soup in advance. I didn't know why. Then I did. I still can't eat leek soup."),

  // ---- you
  news({ skill: { id: 'farming', min: 4 } }, "Your greens are turning up in the Pantry! Mum says they're 'acceptable'. That's her top word. Top!"),
  news({ skill: { id: 'farming', min: 8 } }, "Everyone's buying {farm} produce. I've started writing 'from the Ninth Step' on my board. Sells twice as fast."),
  news({ skill: { id: 'fishing', min: 5 } }, "You've been selling Thessaly fish! Ugly ones! Good ugly! My broth thanks you. My broth loves you."),
  news({ year: 2 }, "A year! You've had a year of my buns! I'm counting it as a friendship anniversary. I'm making a cake. Don't argue."),

  // ---- once
  once(H(1), "Secret: the headscarf bow is for the steamers. Balances them. — No it isn't. I just like bows. Big ones."),
  once(H(2), "I've got a freckle on my lip. Pim calls it 'the spare sesame seed'. I've hit him with a ladle twice. Gently."),
  once(H(2), "So — I can carry four steamers on one shoulder. Five if nobody talks to me. Six once. Never again."),
  once(H(3), "I've never once eaten a meal I didn't cook. Except Berto's. And those don't count, they're homework."),
  once(H(3), "I know what everyone in this village is going to order before they open their mouth. Except you. Annoying!"),
  once(H(4), "My first broth was so salty Mum used it to clear ice off the step. Worked brilliantly. I was eleven."),
  once(H(4), "I talk to the dough. Not like Lune talks to lanterns. More like — encouragement. 'Rise, you lump.'"),
  once(H(5), "I named the cart. Sunny. Don't laugh. — You're laughing. Fine. Sunny forgives you."),
  once(H(7), "Plain Broth No Scallion wrote something about my cart. In his notes. I read it. I put it back. I wasn't supposed to."),
  once(H(6), "There's a letter in my apron pocket. It's been there a year. — No. Not today. Anyway! Buns!"),
  once(H(6), "Pim bought me a birthday present with my own savings. A spoon. I cried so hard I had to sit on a crate."),
  once({ ...H(7), ...FREE }, "I wrote your name on my board today. As an order. Then I rubbed it out. I don't want you to be an order."),
  once(H(7), "Some nights I go to bed and I haven't sat down since six. I count my steps. Nessa would be proud."),
  once(H(8), "The letter. It's from the cookery school down in Ostry. They said yes. A year ago. I haven't told Mum."),
  once(H(3), "Wren and I have had supper together every day for three years. Except Wednesdays. She gets sulky on Wednesdays."),

  // ---- choices
  ask(H(1), ["Quick! New bun filling. Sweet, or savoury? I'm making it tonight either way. Pick!"], [
    opt('Savoury!', 15, "Correct! Pork, ginger, a bit of chilli. You've got taste. Rare in a farmer. — Joke!"),
    opt('Sweet!', 15, "Ooh, risky! Red bean and persimmon. If it's terrible I'm naming it after you."),
    opt('Surprise me.', 20, "{e:happy}Ha! Nobody ever says that! Right. Right! Leave it with me. Don't ask what's in it."),
  ]),
  ask(H(2), ["Customer gave me his bowl back half-full and said it was 'fine'. So — do I ask what was wrong?"], [
    opt('Ask him.', 20, "Ask. Yes. It's scary. — It was Hale. 'Too much broth.' Too much broth! Ha! Fixing it."),
    opt("Don't worry about it.", 5, "Easy for you to say. I'll be up all night now. Thanks, though."),
    opt('Give him a smaller bowl.', 15, "Smaller bowl — oh, that's clever. Same broth, less of it, he feels bigger. Ha!"),
  ]),
  ask(H(3), ["So — honestly. Do people come to my cart for the food, or for the gossip?"], [
    opt('The food.', 15, "The food! Good! — Wait, what's wrong with my gossip?"),
    opt('For you.', 25, "{e:blush}For — me? That's not on the menu. — Anyway. Anyway! Bun?"),
    opt('Both.', 10, "Both. Ha! Fair. I'll take both. I'll take both every day."),
  ]),
  ask(H(5), ["If you could have one thing you've always wanted, but it meant someone you love carries more — would you?"], [
    opt('Yes. They would want you to.', 20, "Would they? I keep — I keep thinking she would. I keep not asking."),
    opt('No. Wait.', 5, "Wait. Yes. That's what I've been doing. It's very tiring, waiting."),
    opt('Ask them first.', 25, "{e:surprised}Ask. Just — ask her. Oh. Oh, that's so simple it's annoying. Thank you."),
  ]),
  ask(H(6), ["What would you call a noodle house? Mine. One day. If."], [
    opt("Quince's.", 20, "{e:happy}Quince's! Just Quince's. Like a door everybody already knows. Oh, I like that."),
    opt('Sunny.', 15, "Like the cart! Ha! The cart'll be jealous. — No, the cart would be proud. Sunny Two."),
    opt('The Usual.', 25, "The Usual! Everyone walks in and says 'The Usual.' And I know what they mean. Oh!"),
  ]),
  ask({ ...H(7), ...FREE }, ["Promise you'll tell me if I talk too much. — Do I talk too much?"], [
    opt('Never.', 15, "{e:happy}Liar. Lovely liar. Thank you. I'll keep going, then."),
    opt('I like listening.', 25, "{e:blush}You like — huh. Nobody's said that. They say 'Maribel, breathe.' Huh."),
    opt('Sometimes. I still come.', 20, "Ha! Honest! Sometimes and you still come. That's the best thing anyone's said all week."),
  ]),

  // ---- courting
  say(COURTING, "Brought you leftovers! — They're not leftovers. I made them this morning. At five. For you. Eat them."),
  say(COURTING, "I put your name on the board. As your order. It says your name. That's all. People are asking what it is."),
  say(COURTING, "Mum said 'Policy is you bring them to supper.' That's her being kind! She's being so kind! Come Friday!"),
  say(COURTING, "Wren knew before I told her. She said 'Hm.' Then she said 'Good.' Then she drank my tea. That's a blessing."),
  say(COURTING, "So — I've stopped telling you gossip. I just want to know what you had for breakfast. And what you dreamt."),
  say(COURTING, "Pim asked if we're getting married. I said 'Eat your egg.' He said 'That's a yes.' He's nine. He's right a lot."),
  say(COURTING, "{e:blush}I can't think of a single thing to say. That's twice now. Twice in a week! What are you doing to me?"),
  say(COURTING, "Berto says I've been oversalting. In love, he says. I said that's not how salt works. It's how salt works."),
  say(COURTING, "I saved you the stool by the crane. The good one. Tobin had to sit on a crate. He was very nice about it."),
  say(COURTING, "Nessa asked what we talk about. I said everything. She said 'You always talk about everything.' Not like this."),
  say(COURTING, "Come to the cart after closing. One bowl. Two pairs of chopsticks. I'll make it a tradition. Policy."),
  say(COURTING, "So — you're the only person I don't call by an order. You're just you. That's my whole confession. Again."),

  // ---- partnered
  say(PARTNER, "Breakfast! Eggs, rice, buns, pickles, soup, fish, more buns. Too much? Never too much. Eat. Then farm."),
  say(PARTNER, "The outdoor stove's a dream. I can cook for forty out here. We're two. We'll invite forty. Fine."),
  say(PARTNER, "Five days the cart, two days here. I sit down on the farm days. Actually sit! Look! Sitting!"),
  say(PARTNER, "Mum comes to supper on Restday and inspects the pantry. 'Acceptable.' I've never been so proud."),
  say(PARTNER, "Pim's here every weekend. He's 'helping'. He's eating. — He weeded a row. A whole row! Without being asked!"),
  say(PARTNER, "So — I don't gossip about us. Not a word. People ask. I say 'Oh, you know.' They don't. That's the point."),
  say(PARTNER, "I've got a name for you now. Not an order. Just — mine. I'll say it when you come in tonight. Listen for it."),
  say(PARTNER, "Your boots by the door, my steamers on the shelf. Looks like a house where two people live. Because it is!"),
  say(PARTNER, "You eat everything I make. Even the experiments. Even the sweet-and-sour radish. That's love. Or bravery."),
  say(PARTNER, "{e:happy}I woke up and didn't make dough first. I made tea and watched you sleep. Dough can wait. Dough can wait!"),
  say(PARTNER, "Berto visits and cries at our table. Every time. Says 'a home kitchen, a home kitchen!' Then asks for seconds."),
  say(PARTNER, "Anyway — I just wanted to say I'm happy. That's it. No gossip. No order. Happy. Go on, back to work."),

  // ---- partnered with someone else
  line(TAKEN, ["I heard! Of course I heard, I hear everything! Congratulations! Really, truly!", "Bring them by the cart. First bowl's free. Second's free. Third, we'll talk."], { once: true, priority: 3 }),
  say(TAKEN, "How's the household? Eating well? Eating enough? I'm sending buns home with you. No arguing."),
  say(TAKEN, "So — gossip report: you two are the nicest thing in the village. That's not gossip. That's just weather."),
];

export default {
  id: ID,
  intro: [
    "Hi hi! New face! You're the farmer! The Lark's grandchild! Everyone's been waiting to get a look at you!",
    "Maribel. Quince. Noodles, buns, broth, news. That's my cart, under the crane. You'll find me. Everybody does.",
    "So — you don't have a usual yet. Don't worry. Give me a week. I'll know what you want before you do.",
  ],
  lines,
  gift: {
    love: [
      "{e:surprised}{item}! I've never cooked with this! Never! Oh — oh, I've got ideas. Stand back.",
      "{e:happy}{item}! For me? Somebody hold the broth, I need both hands for this!",
      "{e:happy}Oh, you lovely person. {item}. I'm going to make something that makes Berto cry.",
      "{e:surprised}You — {item}. You KNEW. Who told you? Was it Wren? It was Wren. Thank you!",
    ],
    like: [
      "{item}! Ooh. Going straight in tomorrow's pot. Thank you!",
      "{e:happy}{item}. Yes. Good. I can use this! I can use everything!",
      "Ooh, {item}! You've got an eye. Or a nose. A cook's nose.",
      "{item}! Thanks! That's a bun filling in waiting, that is.",
    ],
    neutral: [
      "{item}! Thank you! I'll — find a use. I always find a use.",
      "Oh! {item}. Thanks! Anyway — want a bun?",
      "{item}. Ha. Interesting! Thank you!",
      "Thank you! {item}. That's — a thing! I love things!",
    ],
    dislike: [
      "{item}. Ha. Can't fry it. Can't boil it. Thanks, though!",
      "{e:sad}Oh — {item}. I've got a tonne of these. A whole tonne. Thanks.",
      "{item}. Hm. Bitter. I'll give it to Hale. He'll eat anything bitter.",
      "{e:sad}Ah. That's — I'll be honest, that's not my sort of thing. Thanks for thinking of me!",
    ],
    hate: [
      "{e:angry}Is this from Fen's cart? Instant? INSTANT? No. No no no.",
      "{e:angry}It's gone off. Smell it. No — don't smell it. Take it away.",
      "{e:angry}That's — that's my own bun. From yesterday. You're handing me my own bun back?",
      "{e:angry}No. Absolutely not. Not in my kitchen. Not near my cart.",
    ],
    birthday: [
      "{e:happy}My birthday! You remembered! Pim got me a spoon. You beat the spoon!",
      "{e:surprised}A birthday present! For me! Somebody sit me down!",
      "{e:happy}Oh! Birthday! Wren told you. Of course. I love her. I love you. Not like — anyway!",
      "{e:blush}For my birthday — oh, I'm going to cry into the broth. Happy crying. Thank you.",
    ],
  },
} satisfies DialogueDef;
