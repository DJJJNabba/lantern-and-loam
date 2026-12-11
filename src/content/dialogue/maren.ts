/**
 * Doc Maren Solace — talk lines. Owner: dialogue-b. Voice: docs/design/cast.md §Maren (calm, dry, clinical-but-kind,
 * never surprised; asks how you slept instead of hello; bad news and jokes in the same tone). Teaches remedies and
 * looking after yourself. Ottilie's last words appear only at 8+ bonds.
 * Priority ladder: see posy.ts header (0 general … 10 birthday).
 */
import type { Condition, DialogueDef } from '@/core/schema';
import { beats } from './_beats';

const ID = 'maren';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const all = (...c: Condition[]): Condition => ({ all: c });
const S = (season: 'spring' | 'summer' | 'autumn' | 'winter', chance?: number): Condition => (chance ? { season, chance } : { season });
const SURGERY: Condition = { map: 'int.apothecary' };

const def: DialogueDef = {
  id: ID,
  intro: [
    "Maren Solace. Healer. Surgery's the back room of the apothecary. Mostly splinters, sprains and stubbornness.",
    "And how did you sleep? ...You don't know yet. You've been here a day. Tell me in a week.",
    "See me when you're tired, not when you're on the floor. Most people pick the floor. I've stopped minding.",
  ],
  lines: [
  ...beats('maren'),
    // ── Tier 0–2 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["{player}. How did you sleep? Give me a number. One is badly. Ten is Hob after lunch."], when: T0 },
    { text: ["Eat before you work, not after. Your arms run on breakfast. Stubbornness isn't a nutrient."], when: T0 },
    { text: ["Tea restores you. Food more. A hot spring most of all, when there's one hot. Sleep most of all of those."], when: T0 },
    { text: ["Stay up past two and you'll fall over wherever you're standing. Someone will carry you home. It'll cost you."], when: T0 },
    { text: ["Today: one wrist, one boil, and Pim Quince, whose leg is not falling off. Twice. Same leg."], when: T0, emotion: 'happy' },
    { text: ["Your hands. Show me. ...Blisters on blisters. Lanolin at night. Gloves in the day. You won't. Do."], when: T0 },
    { text: ["I'm afraid of heights. I chose a village on the side of a mountain.", "Patients find this reassuring. I can't think why."], when: T0, emotion: 'happy' },
    { text: ["If you go down the Stair, take bandages and something to eat. The Stair doesn't do lunch."], when: H(0, 3) },

    // ── Tier 3–5 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["How did you sleep? Better. I can tell. You've stopped walking like your own boots are suing you."], when: T1, emotion: 'happy' },
    { text: ["Ginger for cold. Honey for throats. Snow herbs for fever. Rest for everything. Nobody ever buys rest."], when: T1 },
    { text: ["Another letter from the lowland hospital in my coat. Third this year. Unopened.", "I'm told that's a form of reply."], when: T1, emotion: 'sad' },
    { text: ["Hollis says 'Good' when she means a great many things.", "After nineteen years I can hear which. Mostly. Sometimes I say it back, to be safe."], when: T1, emotion: 'happy' },
    { text: ["Sorrel's the best diagnostician I've trained.", "And the worst patient I've had. Same quality, different direction."], when: T1 },
    { text: ["I came up for one winter, twenty-two years ago. My bag's still half packed. I've stopped noticing it."], when: T1 },
    { text: ["Two houses. Hers in the forest, mine by the bridge.", "People think it's strange. It's a long walk. That's all it is."], when: T1 },

    // ── Tier 6–8 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Drop the 'Doc'. On Sundays I'm Maren. On the other days, also Maren, if you like. I'll allow it."], when: T2, emotion: 'happy' },
    { text: ["I was your grandmother's doctor at the end. She told nobody else.", "Posy, and me. She made me promise. I kept it."], when: T2, emotion: 'sad' },
    { text: ["Sorrel's hiding something. I think I know what. I'm waiting for her to tell me. Waiting's half of medicine."], when: T2 },
    { text: ["Some things I can't fix. I used to lie awake. Now I lie awake and make a list. The list helps. A little."], when: T2, emotion: 'sad' },
    { text: ["I sit at the overlook on Thursdays with my eyes shut. The valley's lovely in there. You should try it."], when: T2 },
    { text: ["Hollis is building something at the cabin. She thinks I don't know.", "She's a terrible liar. I've never loved anyone more."], when: all(T2, { chance: 0.6 }), emotion: 'blush' },

    // ── Tier 9–10 ───────────────────────────────────────────────────────────────────────────────────
    { text: ["She said one thing at the end, your grandmother. 'Tell them to come home.'", "{e:sad}I didn't know who 'them' was. I think I do now. I think she'd be pleased with how it went."], when: T3, emotion: 'sad' },
    { text: ["I wrote 'No, thank you' to the hospital. Took a minute. Laughed after. A year of worrying for a minute's work."], when: T3, emotion: 'happy' },
    { text: ["Vey and Solace. On the sign. My name second. Alphabetical is for cowards, I told her."], when: T3, emotion: 'happy' },
    { text: ["How did you sleep? ...No. I'll tell you how I slept. Well. First time in years. I thought you should know."], when: T3, emotion: 'happy' },

    // ── Seasons ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Mistbloom. Damp chests, sniffles, and everybody digging at once. Bend your knees. I'll say it all season."], when: S('spring') },
    { text: ["Fiddleheads in Cedarhush. Cook them through. Raw ones will teach you a lesson about raw ones."], when: S('spring') },
    { text: ["Spring frost catches people out. Wear the coat till the twentieth.", "Your grandmother never did. I scolded her every spring."], when: S('spring') },
    { text: ["Pollen season. Juno sneezes at every blossom and refuses to stay indoors. I approve of the refusing."], when: S('spring'), emotion: 'happy' },
    { text: ["Wild garlic's up. Good for the blood. Bad for conversation. Eat it with someone who's also eaten it."], when: S('spring'), emotion: 'happy' },
    { text: ["Highsun. Drink water. Not tea. Water. Then tea. Heat takes more out of you than the hoe does."], when: S('summer') },
    { text: ["Sunburn on the high fields. Wide hat, sleeves. You'll look like Posy. Posy's never burnt in eighty years."], when: S('summer') },
    { text: ["Storm at three. Stay off the ridge and out of the water.", "I've treated one lightning burn. Once was educational."], when: S('summer') },
    { text: ["Summer. Fewer coughs, more cuts. Sickles. Everyone's in a hurry in summer. Hurry and sickles don't mix."], when: S('summer') },
    { text: ["Mosquitoes over the paddies at dusk. Perilla leaf rubbed on the wrists.", "Old remedy. Works, mostly. Smells, entirely."], when: S('summer') },
    { text: ["Lanternfall. Chestnut soup. Best medicine I know. I'd prescribe it if the lowland board would let me."], when: S('autumn') },
    { text: ["Autumn's ladder season. Persimmons, roofs, apples. I set more ankles in autumn than in all of winter."], when: S('autumn') },
    { text: ["Mushroom season. If Sorrel didn't name it, don't eat it.", "If she did, eat it, and thank her, and watch her not smile."], when: S('autumn') },
    { text: ["Cold nights now. The old folk start feeling it in the hands.", "I start my rounds a week early. They pretend not to notice."], when: S('autumn') },
    { text: ["Ginger's in. Buy some. Dry some. Winter's long and I can't be at every door."], when: S('autumn') },
    { text: ["Stillsnow. Winter fever goes round every year. Ginger, honey, snow herbs. Rest. You'll skip the rest. Don't."], when: S('winter') },
    { text: ["Ice on the river steps. I've a queue of wrists already. Walk like you're carrying soup. Everyone. Always."], when: S('winter') },
    { text: ["Winter book club. Linnet and I are reading the same novel a fourth time.", "It's a very good novel. We've changed."], when: S('winter'), emotion: 'happy' },
    { text: ["Short days. People get low. Sit by a lamp. See a friend.", "Eat with someone. That's not folklore. That's medicine."], when: S('winter') },
    { text: ["Frost tonight. I've laid out three splints and a blanket for Garrick's annual dying."], when: S('winter'), emotion: 'happy' },

    // ── Weather ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Rain. Empty waiting room, a pot of tea and a lowland journal from 1189. Bliss. Clinically speaking."], when: { weather: 'rain', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Change out of wet clothes before you sit. A wet farmer by a fire steams. Then sneezes. Then visits me."], when: { weather: ['rain', 'storm'], chance: 0.35 }, priority: 3 },
    { text: ["Storm. I've moved the cot away from the window. The window has opinions in a storm. I respect them."], when: { weather: 'storm', chance: 0.35 }, priority: 3 },
    { text: ["Mist. People speak quieter. It's good for the ears. Bad for the chests. The grey gets into lungs."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["Mist days Hollis stands at the spirit path at dawn. I don't ask why. I ask if she ate breakfast. She didn't."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["Mist's warmer than it used to be. Fewer chest complaints this year.", "I've written it down. I don't know why it's true."], when: { weather: 'mist', flag: 'rite.grove', chance: 0.35 }, priority: 3 },
    { text: ["Snow. I'll be at the forge hearth at eleven checking the old folk. Hale lets me. Hale pretends not to."], when: { weather: 'snow', chance: 0.35 }, priority: 3 },
    { text: ["Wind. Dust in the eyes. Rinse, don't rub. And hold your hat. I've treated a man hit by his own hat. Bram."], when: { weather: 'wind', chance: 0.35 }, priority: 3, emotion: 'happy' },

    // ── Time and place: the surgery ─────────────────────────────────────────────────────────────────
    { text: ["Early. I walk the river steps at eight. Twenty minutes. Best medicine on the mountain and I give it to myself."], when: { time: [360, 540], chance: 0.25 }, priority: 1 },
    { text: ["Evening. Reading chair. Feet up. If anyone is dying, they can come to the door. Knock twice. Once is sniffles."], when: { time: [1080, 1320], chance: 0.25 }, priority: 1, emotion: 'happy' },
    { text: ["Sit on the cot. Breathe. Again. ...Good chest. Bad posture. You hoe like a question mark."], when: { ...SURGERY, chance: 0.15 }, priority: 2 },
    { text: ["Sorrel's remedies, my diagnoses. She sells the ginger, I tell people why they need it. It's a good business."], when: { ...SURGERY, chance: 0.15 }, priority: 2 },
    { text: ["Cuts: clean water, clean cloth, press. Burns: cool water, not ice, not butter. Never butter. Garrick."], when: { ...SURGERY, chance: 0.15 }, priority: 2 },
    { text: ["Hot springs are good for joints. Twenty minutes, then out.", "Longer and you'll be poached. I've seen a poached delver."], when: { ...SURGERY, flag: 'rite.hearth', chance: 0.15 }, priority: 2 },
    { text: ["Tuesday. Garrick's at eleven. He'll tell me he's dying.", "I'll tell him he isn't. We'll both be right eventually."], when: { dayOfWeek: 1, time: [360, 720], chance: 0.3 }, priority: 2, emotion: 'happy' },
    { text: ["Thursday. Posy at eleven. She makes me sit down. Then makes me tea.", "Then tells me I look tired. The best part of my week."], when: { dayOfWeek: 3, time: [360, 720], chance: 0.3 }, priority: 2 },
    { text: ["Saturday. I inspect Fen's 'remedies' at noon. 'Warden's Tonic' is river water and a story. I buy the honey."], when: { dayOfWeek: 5, chance: 0.3 }, priority: 2, emotion: 'happy' },
    { text: ["Sunday. Surgery till noon. Then the cabin. Hollis cooks. Badly. I bring bread. Then I cook. That's Sunday."], when: { dayOfWeek: 6, chance: 0.3 }, priority: 2, emotion: 'happy' },

    // ── Festivals ───────────────────────────────────────────────────────────────────────────────────
    { text: ["First Flush tomorrow. Nine cups in a row on an empty stomach. Eat first. You'll thank me by cup five."], when: { season: 'spring', day: 12 }, priority: 8 },
    { text: ["A flag on every stem. Mind your fingers on the shears.", "I'm on the bench by the crane with bandages. Just in case."], when: { season: 'spring', day: 13 }, priority: 9 },
    { text: ["Viewing tomorrow. Blankets, food, sun. Juno will sneeze.", "I'll bring a handkerchief for her and one for Stellan."], when: { season: 'spring', day: 25 }, priority: 8 },
    { text: ["She's breathing pink. I'm sitting down. Doctor's orders. Mine. To me. First time this month."], when: { season: 'spring', day: 26 }, priority: 9, emotion: 'happy' },
    { text: ["Paddy Splash tomorrow. My busiest day.", "Mud in eyes, ducks underfoot, one sprained reeve. Every year, the reeve."], when: { season: 'summer', day: 10 }, priority: 8, emotion: 'happy' },
    { text: ["First-aid tent's by the sluice. If you twist anything, limp this way.", "If you hurt the duck, limp the other way."], when: { season: 'summer', day: 11 }, priority: 9, emotion: 'happy' },
    { text: ["Vigil tomorrow. Hollis leads the walk. I go at the back with a lantern under a cloth, for anyone who trips."], when: { season: 'summer', day: 26 }, priority: 8 },
    { text: ["Walk soft. I count the fireflies for the patients I lost. It's a small number. It's never small enough."], when: { season: 'summer', day: 27 }, priority: 9, emotion: 'sad' },
    { text: ["Harvest Table tomorrow. I'm bringing chestnut soup. It's the only dish I make that isn't a prescription."], when: { season: 'autumn', day: 13 }, priority: 8 },
    { text: ["For Oben, first. Then everyone else, slowly. Chew. I'm watching Garrick. Garrick is not chewing."], when: { season: 'autumn', day: 14 }, priority: 9, emotion: 'happy' },
    { text: ["Lanternfall tomorrow. Hot cider and cold water. Keep your feet out of the river. I mean it this year."], when: { season: 'autumn', day: 27 }, priority: 8 },
    { text: ["Carry it down. I write the names of the ones I couldn't help. Small hand. They fit on one lantern. So far."], when: { season: 'autumn', day: 28 }, priority: 9, emotion: 'sad' },
    { text: ["Steam and Snow tomorrow. Ice fishing, sled races, snowballs.", "I've packed every bandage I own and borrowed Sorrel's."], when: { season: 'winter', day: 11 }, priority: 8 },
    { text: ["Steam and snow. Tent's at the foot of the sled run. Strategic. Don't come to see me. I mean that kindly."], when: { season: 'winter', day: 12 }, priority: 9, emotion: 'happy' },
    { text: ["Long Night tomorrow. Oriel says the names. I'll know most of them. I'll stand beside Hollis and hold on."], when: { season: 'winter', day: 27 }, priority: 8, emotion: 'sad' },
    { text: ["Light kept, {player}. Go home warm tonight. And sleep. Tell me tomorrow how you slept. I'll want to know."], when: { season: 'winter', day: 28 }, priority: 9 },

    // ── Birthday ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Forty-eight. Hollis gave me a chair. She made it. It's slightly uneven. I'm going to sit in it till I die."], when: { season: 'winter', day: 9 }, priority: 10, emotion: 'happy' },

    // ── The village ─────────────────────────────────────────────────────────────────────────────────
    { text: ["Garrick tells me he's dying every Tuesday. He'll outlive us all out of contrariness. I'm counting on it."] },
    { text: ["Posy's eighty and makes me sit down. I let her. It's the best part of my week. Don't tell her that either."] },
    { text: ["Linnet and I have a book club. Two people and a pot. We've read one novel three times. It's a good novel."] },
    { text: ["Hollis rescued an owlet this morning. Brought it to the surgery.", "I set its wing. I'm not that sort of doctor. I am now."], emotion: 'happy' },
    { text: ["Oriel asks for something to help him sleep.", "I say 'forgive yourself'. He says I'm not that sort of doctor. I am."], when: H(3) },
    { text: ["Pim has had four broken arms by his count. Zero by mine. He's very proud of all four."], emotion: 'happy' },
    { text: ["Juno brings me insects with 'injuries'. I've splinted a beetle. It walked off. I consider it a success."], emotion: 'happy' },
    { text: ["Berto weeps at every meal. Not medical. I checked. Just a man with a large heart and a small stage."] },
    { text: ["Hale's hands shake in the mornings. He thinks I haven't noticed. I notice everything. I'm waiting."], when: H(4) },
    { text: ["Stellan's tremor is worse in the cold. He won't wear gloves.", "'A mason feels the stone.' He's not touched stone in years."] },
    { text: ["Sorrel leaves remedies on doorsteps unsigned. Everyone knows.", "Nobody says. It's the village's favourite secret."] },

    // ── Lanterns ────────────────────────────────────────────────────────────────────────────────────
    { text: ["The Loam lantern. Your farm's soil smells sweeter, Posy says. I can't tell. I'm a doctor. I'll take her word."], when: { flag: 'rite.loam' }, once: true, priority: 6 },
    { text: ["The Leaf. Posy came for her Thursday tea and cried into it. Good crying. I checked her pulse. Strong as an ox."], when: { flag: 'rite.leaf' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["Stream lantern. Fish back in the river. Fish oil in winter. I'll prescribe Thessaly. She'll be insufferable."], when: { flag: 'rite.stream' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["The Grove's lit. Hollis came home and sat on the step for an hour.", "Then she said 'Good.' Then she cried. Then 'Good.'", "{e:happy}Russet's prints. She's been seeing them for years. You woke him. She'll never say thank you. I'm saying it."], when: { flag: 'rite.grove' }, once: true, priority: 7 },
    { text: ["The springs are hot. I'll be sending patients up to Steamrest by the dozen.", "Berto's already hired a second towel."], when: { flag: 'rite.hearth' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["Stone lantern. Garrick didn't tell me he was dying this Tuesday.", "First Tuesday in four years. I was almost worried."], when: { flag: 'rite.stone' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["Herd lantern. Wool and milk on the High Shelf again. Warm socks for half the village. Fewer chilblains. Good."], when: { flag: 'rite.herd' }, once: true, priority: 6 },
    { text: ["The Craft lantern. Oriel came for his sleeping draught.", "I didn't give him one. He didn't need it. We both knew."], when: { flag: 'rite.craft' }, once: true, priority: 6 },
    { text: ["The Ninth. I was her doctor at the end. She asked me if anyone would ever climb up there again.", "{e:sad}I said I didn't know. I'm never surprised. I am now. A little. I'd like to tell her."], when: { flag: 'rite.moon' }, once: true, priority: 7, emotion: 'sad' },
    { text: ["Since the springs came back I've sent Stellan up twice a week.", "His hand shakes less after. Doctor's orders. Steam."], when: { flag: 'rite.hearth', chance: 0.4 } },

    // ── Once: confidences ───────────────────────────────────────────────────────────────────────────
    { text: ["When I came up, the first patient was Garrick. Mortal chill.", "It was a draught. He's had it for twenty-two years."], when: all(H(1), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["I met Hollis my first winter. Owl with a broken wing. She held it while I splinted. Said 'Good.' I stayed.", "{e:blush}People ask why I came for one winter and never left. That's why. An owl and a woman who says one word."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1, emotion: 'blush' },
    { text: ["The hospital letter. Senior post. Good pay. Proper rooms.", "I keep it in my coat. I take it out on bad days and don't open it."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Sorrel lost something in that fever. I think I know what.", "She checks everything twice now. I'm waiting for her to tell me."], when: all(H(7), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["I've lost patients. Not many. Enough. I write their names in a book.", "I read the book on Long Night. Then I close it."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Garrick sleeps with his lamp lit. He thinks it's a chill.", "It's fear. You can't prescribe for fear. You can sit with it."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Your grandmother came in with a cough in ninety-nine, after the climb.", "I said rest. She said she'd rest at eighty.", "She was seventy-seven. She rested at eighty-one. I've never had a patient so precisely stubborn."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Before medicine I wanted to sing. Lowland choir. I was dreadful.", "I still sing to patients when they're asleep on the cot. They don't complain."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["The walk between our houses is forty minutes uphill. I do it every Sunday.", "Hollis does it every other day. She thinks I don't count."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Heights. The overlook. I sit with my eyes shut and listen to the valley.", "Your farm sounds busier. Hoe, flume, ducks. Nice."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Posy's heart is older than she is. I tell her to rest.", "She tells me to mind my business. It is my business. We both know."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["One thing I'm afraid of besides heights. Getting old in two houses. Waking up too stiff to make the walk."], when: all(H(7), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },

    // ── Choices ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Quick question. Water today? Not tea. Not soup. Water."], when: { ...H(1), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "This morning.", reply: ["{e:happy}Good. You may be my only healthy patient. I'll frame you."], friendship: 20 },
      { text: "Does soup count?", reply: ["Soup counts a little. Drink something plain today. Then tell me you did."], friendship: 10 },
      { text: "I don't remember.", reply: ["That's a symptom. Go. Water. Now. I'll wait."], friendship: 5 },
    ] },
    { text: ["How did you sleep? Honestly."], when: { ...H(2), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Like a stone.", reply: ["{e:happy}Good. Stellan would approve. Stones sleep well."], friendship: 20 },
      { text: "Badly. Too much to do.", reply: ["Make a list before bed. Put the worries on it. They'll wait on paper. They're patient."], friendship: 25 },
    ] },
    { text: ["Hollis says I work too hard. I say she does. Who's right?"], when: { ...H(4), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "You both are.", reply: ["{e:happy}Diplomat. Annoying. Correct. I'll tell her you said she's right. She'll say 'Good.'"], friendship: 25 },
      { text: "You do.", reply: ["Hm. I'd tell you to mind your business. But you're right. One day off. One."], friendship: 20 },
    ] },
    { text: ["The hospital. If you were me — would you go back down?"], when: { ...H(7), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "No. You're home.", reply: ["{e:happy}No. ...That was easy. Why was that easy? A year, and it was easy."], friendship: 30 },
      { text: "Only if you want to.", reply: ["I don't. I wanted someone else to say it was allowed. Thank you."], friendship: 25 },
    ] },
    { text: ["Hollis has been measuring his cabin window. Twice. With string. He thinks I haven't noticed.", "{e:happy}If a chair appears there, I shall sit in it and say nothing. That is how we do things."], when: { ...H(6), flag: 'hollis.room_idea' }, once: true, priority: 1, emotion: 'happy' },
    { text: ["Sorrel. Something changed since her fever. Do I tell her I've guessed, or wait?"], when: { ...H(8), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Wait. Let her tell you.", reply: ["That's what I'd decided. It's nice to hear it from someone who isn't me."], friendship: 25 },
      { text: "Tell her. She's alone with it.", reply: ["{e:sad}Alone with it. Yes. Hm. I'll find a way to make it easy for her to say. Thank you."], friendship: 25 },
    ] },
  ],
  gift: {
    love: [
      "{e:happy}{item}. That's exactly right. I'm prescribing myself an evening with it.",
      "{e:surprised}{item}. ...I'm not surprised. I'm never surprised. I'm a little surprised. Thank you.",
      "{e:happy}Oh, {item}. Hollis will want half. She's not getting half.",
      "{e:happy}{item}! That's a good gift, {player}. Good for the heart. Medically.",
    ],
    like: [
      "{e:happy}{item}. Thank you. That's thoughtful.",
      "{item}. Useful. I like useful. Thank you.",
      "{e:happy}{item}! That'll go to good use. Mine.",
      "{item}. Kind of you. I'll put it by the reading chair.",
    ],
    neutral: [
      "{item}. Thank you. I'll find a use.",
      "Ah. {item}. Into the satchel it goes.",
      "{item}. Hm. Sorrel might want it.",
      "Thank you for the {item}. That's kind.",
    ],
    dislike: [
      "{e:sad}{item}. I see what it does to people. I'll pass.",
      "{item}. Hm. I'll give it to Garrick. He likes things I disapprove of.",
      "{e:sad}...{item}. Thank you. I'll wash my hands after.",
      "{item}. Not my prescription. Thank you anyway.",
    ],
    hate: [
      "{e:angry}{item}. No. I've treated what that does. Take it away.",
      "{e:angry}{item}? {player}. I'm a doctor. Think.",
      "{e:angry}Not {item}. I can't. Out it goes. Wash your hands.",
      "{e:angry}{item}. Did Fen sell you that? Never buy that. Never give it to me.",
    ],
    birthday: [
      "{e:surprised}My birthday. Hollis told you. Of course. She says one word a day and that was it.",
      "{e:happy}A birthday gift. I'm not surprised. I'm pleased. That's rarer.",
      "{e:happy}For me? Thank you. I'll tell Linnet. She'll want to write a poem. I'll stop her.",
      "{e:surprised}You remembered. How did you sleep? No — today you ask me. Well. I slept well.",
    ],
  },
};

export default def;
