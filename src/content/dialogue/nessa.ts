/**
 * Nessa Pike — mountain courier. Owner: dialogue-c.
 * Voice: fast, clipped; step counts and distances; always mid-departure ("Gotta go."); dry, funny, restless.
 * Hints: where everyone is and when shops shut (cast.md shop-hours table), shortcuts, who gets what mail.
 * North round Mon/Wed/Fri, south round Tue/Thu, half round Sat, none Sun. Carries an undelivered letter to Ottilie
 * (from Sable/Corra — Nessa doesn't know who) which she hands over in her 8-bond scene.
 * Priorities: 0 everyday · 1 weather and one-time confidences · 2 one-time choices · 4 lantern news · 5 festival · 6 birthday.
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import type { Season, Weather } from '@/core/types';
import { beats } from './_beats';

const ID = 'nessa';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const S = (season: Season): Condition => ({ season });
const W = (...weather: Weather[]): Condition => ({ weather });
const D = (season: Season, day: number): Condition => ({ season, day });
const R = (rite: string): Condition => ({ flag: `rite.${rite}` });
const NORTH = [0, 2, 4], SOUTH = [1, 3];

const lines: DialogueLine[] = [
  ...beats('nessa'),
  // ── Bonds 0–2 ───────────────────────────────────────────────────────────────
  { text: ["Post! Nothing for you today. Or there is. I'm two stops behind. Gotta go."], when: T0 },
  { text: ["Pantry to Posy's: eleven hundred steps. Posy's to your gate: nine hundred. I'm early. Don't tell anyone."], when: T0 },
  { text: ["Can't stop. Can talk. Walk with me to the bend. ...No? Fine. Fast version: hello. Bye."], when: T0 },
  { text: ["New boots? Yours, I mean. Mine are on their fourth soles. Ilka says I'm the reason leather's dear."], when: T0 },
  { text: ["You're the farm at the bottom. Last box on the north round. First on the south. Either way, you're a corner."], when: T0 },
  { text: ["Everyone thinks the courier knows everything. I know where everyone is. That's different. Mostly."], when: T0 },
  { text: ["Mail comes to your box by half eight.", "If it's not there by nine, I've fallen in the Kettle. Or Fen distracted me."], when: T0 },

  // ── Bonds 3–5 ───────────────────────────────────────────────────────────────
  { text: ["Six days a week, every step of the Grandmother. Never missed one. Not proud of it. Bit proud of it."], when: T1 },
  { text: ["The lowland guild wants me. Bigger roads. More letters. I keep writing back 'not yet'. Don't know why."], when: T1, emotion: 'sad' },
  { text: ["Ilka built me shelves. Six. Gorgeous. Empty. Fill them and that's me, staying. Haven't decided to know that."], when: T1 },
  { text: ["Kesh answers in 'mm's. I answer in paragraphs. He's still ahead on meaning per word."], when: T1 },
  { text: ["The sea. Never seen it. Nobody up here has. I've got a map of the coast on my wall. I've worn a hole in it."], when: T1 },
  { text: ["You know what I like about you? You don't ask me to stay for tea. You hand it to me walking."], when: T1, emotion: 'happy' },

  // ── Bonds 6–8 ───────────────────────────────────────────────────────────────
  { text: ["Something's riding at the very base of the satchel. Been riding a while. Not mine to open. Not mine to bin."], when: T2 },
  { text: ["People think I'm running off. I'm running toward. Just haven't pinned the toward down."], when: T2 },
  { text: ["Say I went. Who'd carry the post? Odessa'd sort it alphabetically and never leave the counter."], when: T2 },
  { text: ["Put a stone on one of Ilka's shelves. From the High Pasture. One stone. Don't make it a thing."], when: T2, emotion: 'blush' },
  { text: ["I've never been sick a day on the round.", "Lune says it's because I don't stand still long enough to catch anything."], when: T2 },

  // ── Bonds 9–10 ──────────────────────────────────────────────────────────────
  { text: ["That letter rode in my satchel two winters. It's yours now. Delivered. My shoulder doesn't know what to do."], when: T3 },
  { text: ["I'll go and see the sea one day. Then I'll come back. With a map. And opinions. You'll have to listen."], when: T3, emotion: 'happy' },
  { text: ["I've drawn a new route. Far shore of the tarn, over the ferry.", "First new road on the round in forty years. Mine."], when: { ...T3, ...R('stream') } },
  { text: ["You know what home is? Somewhere the post knows your name. Yours does. Mine does too, turns out."], when: T3, emotion: 'blush' },

  // ── Where everyone is (hints) ───────────────────────────────────────────────
  { text: ["Fen's cart is on the Switchback Tuesdays and Saturdays. Half seven till half six. Rest of the week, who knows."], when: H(0) },
  { text: ["Bram's counter shuts at one. Sundays not at all.", "Don't climb up there at two with money. You'll just get a song."], when: H(0) },
  { text: ["Pantry's nine to five, shut Sundays.", "Forge shuts Fridays, and Hale eats lunch at noon sharp. Don't knock at noon."], when: H(0) },
  { text: ["Teahouse shuts Mondays. Orlo's Catch shuts Thursdays.", "Apothecary shuts Wednesdays. I've a song for it. It's bad."], when: H(1) },
  { text: ["Carpentry's half-days Tuesday, Thursday, Saturday. Ilka's on a wall in the afternoons. Follow the hammering."], when: H(1) },
  { text: ["Delvers' Lodge and the inn never shut.", "Garrick doesn't sleep and Berto doesn't stop. Between them, the mountain's covered."], when: H(1) },
  { text: ["Hollis comes into town Saturdays. Bench by the crane, with Maren. One hour. Don't interrupt. I did once."], when: H(2) },
  { text: ["The mist-reader's only about on mist days. Shrine steps mornings. Don't sneak up. She knows. She always knows."], when: H(3) },
  { text: ["Sister Yew reads the sky at the crane from twenty to seven. Tomorrow's weather's on the board by eight."], when: H(0) },

  // ── Shortcuts ───────────────────────────────────────────────────────────────
  { text: ["Shortcut: river steps, not the bridge. Saves sixty paces. Costs a wet boot in spring."], when: H(1) },
  { text: ["Up to the shrine, take the Hundred Steps. The path looks gentler. It's a liar. Adds eight hundred steps."], when: H(1) },
  { text: ["Switchback in mist: count lanterns for the bends.", "Eleven to the village. If you count twelve, you've gone wrong."], when: H(2) },
  { text: ["Lodge to the ranger's cabin: down the scree, not round. Three thousand steps either way. Scree's more fun."], when: H(3) },

  // ── Who gets what ───────────────────────────────────────────────────────────
  { text: ["Juno gets a letter from her mum every few weeks. Lowland road stamps. I knock twice for those. She knows why."] },
  { text: ["Pim's dad writes once a season. Off the barges.", "Pim pretends he doesn't care. He reads it on the Pantry step. Twice."] },
  { text: ["Dorian gets parcels from Ostry heavy as bricks. Books. Always books. My shoulder has opinions about Dorian."] },
  { text: ["Linnet gets letters with a lowland seal. She goes quiet after.", "I've started delivering those last. Gives her the morning."], when: H(2) },
  { text: ["Kesh never gets a letter. Ever. I'd write him one. He'd only say 'mm'. ...I might anyway."], when: H(3) },
  { text: ["Wren gets letters from her family. Wax seals. She reads them standing up, like she might have to run."] },
  { text: ["Granny Posy sends more than she gets. Tea tins, seed packets, notes on everybody's hair. Mostly mine."] },
  { text: ["Sorrel's mum writes from Ostry. Doctor's handwriting. I can't read a word. Sorrel says neither can she."] },

  // ── Seasons ─────────────────────────────────────────────────────────────────
  { text: ["Mistbloom. Mud to the shin on the south round. I've lost a boot in the paddies twice. Anselm keeps them."], when: S('spring') },
  { text: ["Spring post is all seed orders and lowland letters about weddings.", "Everyone gets married in the lowlands in spring."], when: S('spring') },
  { text: ["Snowmelt's up. Ladder Rapids are loud. You can hear them from Posy's door. Nice to run to."], when: S('spring') },
  { text: ["Festival invitations go out a week before. I deliver them all.", "Nobody invites the courier. Joke. They do. I'm busy."], when: S('spring') },
  { text: ["Highsun. Storms at three, regular as a bell. I time the round to be under the inn roof by then."], when: S('summer') },
  { text: ["Summer's the long round. Light till nine. I could do two rounds. Odessa says don't you dare."], when: S('summer') },
  { text: ["Hillbramble berries along the pasture wall. I eat them at a run. Purple hands all summer."], when: S('summer') },
  { text: ["Lanternfall. Clearest air of the year. From the overlook you can see the smoke of Ostry. I look every Sunday."], when: S('autumn') },
  { text: ["Autumn post is lowland catalogues. Coats. Lamps. Boots.", "Nobody up here orders boots. They come to me for boots."], when: S('autumn') },
  { text: ["Chestnuts on the forest path. They hit you on the head. I've started wearing my hat. Hollis approves."], when: S('autumn') },
  { text: ["Winter round's short. Switchback, your farm, the square.", "The rest of the mountain gets its post at the counter."], when: S('winter') },
  { text: ["Stillsnow. Sorting at the post counter all afternoon.", "Odessa hums. I hate it. I love it. I'll be back on the road soon."], when: S('winter') },
  { text: ["Winter letters are the long ones. People have time. I carry more words in Stillsnow than all summer."], when: S('winter') },

  { text: ["Spring bags are heavy. Seed catalogues, lowland letters, parcels of who knows. I complain. I don't mind."], when: S('spring') },
  { text: ["Summer on the Flats: dragonflies hit me in the face at a run. I count it as a greeting."], when: S('summer') },
  { text: ["Lanternfall evenings the lamps come on early. My round ends in the light of them. Best time to finish."], when: S('autumn') },
  { text: ["Snow hides the bends. I go by the river's sound. Ladder Rapids on the left, always on the left."], when: S('winter') },
  // ── Weather ─────────────────────────────────────────────────────────────────
  { text: ["Rain. Cape over the satchel. Satchel over the letters. Me last. I dry quicker than paper."], when: W('rain'), priority: 1 },
  { text: ["Storm. Post still goes. Slower. If I'm not at your box by noon, light a lamp in the window."], when: W('storm'), priority: 1 },
  { text: ["Mist on the Switchback. Can't see my boots. I go post to post by the lamps.", "There's one at the head nobody's paid to light. Saves me every time."], when: W('mist'), priority: 1 },
  { text: ["Snow. Short round. Square, your farm, back. Boots full of snow by the second stop. I'm a walking snowman."], when: W('snow'), priority: 1 },
  { text: ["Wind's behind me today! Did the north round in record time.", "Shaved off four hundred steps. Didn't take a single one."], when: W('wind'), priority: 1, emotion: 'happy' },

  // ── Places on the round ─────────────────────────────────────────────────────
  { text: ["Sorting. Bag weighs eleven pounds this morning. Nine of it's Dorian."], when: { map: 'int.pantry', time: [360, 450] } },
  { text: ["Your box! Here. Don't read it in front of me. I'll want to know. Not my business. I'll still want to know."], when: { map: 'farm' } },
  { text: ["Bram's porch. He waves. I talk. He nods. It's our arrangement. Best stop on the north round."], when: { map: 'high_pasture', dayOfWeek: NORTH } },
  { text: ["Lodge door. Garrick won't open it till I've heard one story. I've heard the one about the stag forty times."], when: { map: 'hollow_stair' } },
  { text: ["Ranger's porch. Hollis says 'thanks'. That's her whole speech. I've timed it. Under a second."], when: { map: 'cedarhush' } },
  { text: ["The paddies. Anselm reads me his post out loud before I've handed it over. He guesses. He's usually wrong."], when: { map: 'paddies' } },
  { text: ["Ferry hut. Kesh is fishing. He'll nod. I'll leave his nothing on the step. One day there'll be something."], when: { map: 'mirror_tarn' } },
  { text: ["Steamrest. Berto tips in soup. Hot soup, on the doorstep, standing up. I've never sat down there. Not once."], when: { map: 'steamrest' } },
  { text: ["Middle bridge, five o'clock. Best gossip spot. Wind carries everything. Maribel's coming. Stand back."], when: { map: 'kettlewick', dayOfWeek: SOUTH, time: [1020, 1260] } },
  { text: ["Sunday. No post. I run anyway. Overlook at dawn. Bamboo after. Legs don't know it's Sunday."], when: { dayOfWeek: 6, time: [360, 780] } },
  { text: ["Lune's roof. Sunday nights. She lights, I watch. We don't talk much. First time in the week I sit still."], when: { map: 'kettlewick', dayOfWeek: 6, time: [1200, 1440] } },
  { text: ["My maps. Every road on the Grandmother. Every bend. And this one here's the coast. Don't look at that one."], when: { map: 'int.courier_loft' } },
  { text: ["Saturday afternoon. Lune's coming at two. Best hours of the week. You've got till two. Talk fast."], when: { dayOfWeek: 5, time: [600, 840] } },

  // ── Festivals ───────────────────────────────────────────────────────────────
  { text: ["First Flush tomorrow. Delivered every invitation.", "Even Ysolde's. She tipped me a tea leaf. One. Very good leaf."], when: D('spring', 12), priority: 5 },
  { text: ["First Flush. Posy's heckling Wren already. Ysolde's sniffing lids. I'm eating dumplings. Everyone's in place."], when: D('spring', 13), priority: 5 },
  { text: ["Viewing day. I drew Kesh's name from the bowl. Got him a map of the coast. He'll look at it and say 'mm'."], when: D('spring', 26), priority: 5 },
  { text: ["Paddy Splash tomorrow. I run the relay leg.", "Dyke to sluice in forty seconds. Last year forty-two. Unacceptable."], when: D('summer', 10), priority: 5 },
  { text: ["Relay's at noon. Stand by the sluice and cheer. Loud. I can hear exactly one voice at a time when I run."], when: D('summer', 11), priority: 5, emotion: 'happy' },
  { text: ["Firefly Vigil. Walking slow all night. It's agony. It's lovely. Don't tell Lune I said lovely."], when: D('summer', 27), priority: 5 },
  { text: ["Harvest Table. I carry dishes for anyone who can't. Posy's pickles weigh more than the post."], when: D('autumn', 14), priority: 5 },
  { text: ["Lanternfall. I write my lantern every year: 'somewhere'. Just 'somewhere'. The river knows where."], when: D('autumn', 28), priority: 5 },
  { text: ["Steam and Snow. Sled races down the inn path. I'm not allowed. Too fast. I'm allowed to watch. Barely."], when: D('winter', 12), priority: 5 },
  { text: ["Long Night tomorrow. No post the day after. First day off I'll have in a month. I'll run all of it."], when: D('winter', 27), priority: 5 },
  { text: ["Long Night. Everyone walks slow with a flame. Even me. It's the one night I don't mind being slow."], when: D('winter', 28), priority: 5 },
  { text: ["My birthday! Lune painted me a lantern-card. Bram sang. Posy fixed my hair. I let her. Once a year."], when: D('spring', 3), priority: 6, emotion: 'happy' },

  // ── The lanterns ────────────────────────────────────────────────────────────
  { text: ["Something's different down your end. The air on the farm smells like a bakery.", "Soil doesn't smell like bread. Does it?"], when: R('loam'), once: true, priority: 4 },
  { text: ["A monkey stole my cap on the high bend! Gave it back with a flower in it. I'm keeping the flower. And the cap."], when: R('leaf'), once: true, priority: 4, emotion: 'surprised' },
  { text: ["The ferry's running! New stop on the round. Far shore.", "First new stop in years. I could kiss Kesh. I won't. Probably."], when: R('stream'), once: true, priority: 4, emotion: 'happy' },
  { text: ["Steamrest's hot. Berto made me sit down. I sat. In the water.", "For an hour. Behind on the whole south round. Worth it."], when: R('hearth'), once: true, priority: 4 },
  { text: ["Lodge door's busier. Delvers going deeper. More letters for home. I carry those first. Always."], when: R('stone'), once: true, priority: 4 },
  { text: ["Upper meadow's open. New path over the Knuckle. Shaves a thousand steps off the pasture. I owe that goat."], when: R('herd'), once: true, priority: 4 },
  { text: ["Night Market! I run the square at night now. Lights, stalls. Lune's never been happier. Me neither."], when: R('craft'), once: true, priority: 4 },
  { text: ["Fox paths open in mist. Don't care for them. Can't run on them. What's the point of a path you can't run on?"], when: R('grove'), once: true, priority: 4 },
  { text: ["Cloudgate's lit. I could run up there now. Would take all day.", "Might do it. With a letter. To no one. To the top."], when: R('moon'), once: true, priority: 4 },
  { text: ["I count the lanterns on the Switchback every morning. More lit every month. My bends are easier to find."], when: { any: [R('loam'), R('leaf'), R('grove'), R('craft')] } },

  // ── The village ─────────────────────────────────────────────────────────────
  { text: ["Lune keeps nights, I keep roads. Saturdays at two they overlap. I'd not miss it for the coast."] },
  { text: ["Odessa pays the round in chimes, plus a bun at the counter. I'd do it for the bun. Don't tell her."] },
  { text: ["Posy's tip today: 'it'll grow back even, dear.' It's not meant to be even. It's meant to be fast."] },
  { text: ["Tuesday race to your box: I'm ahead on my count. Fen keeps a different count. Fen's count is wrong."] },
  { text: ["Maribel knows everything first. I know it second. We compare notes on the bridge. It's a public service."] },

  // ── Once ────────────────────────────────────────────────────────────────────
  { text: ["Quick one. One road, any road, for the rest of your life. Which?"], when: H(1), once: true, priority: 2, choices: [
    { text: "The road to the sea.", reply: ["{e:happy}Same. Exactly the same. Race you. You'll lose."], friendship: 20 },
    { text: "The road home.", reply: ["...Huh. That's a short road for you. Must be nice."], friendship: 10 },
    { text: "The Switchback, at dusk.", reply: ["Good answer. Every lamp coming on as you pass. Like they're for you. They're not. Feels like it."], friendship: 15 },
  ] },
  { text: ["Tuesday race! Fen and I got to your gate at the same time. Who won? Say me. In writing. I'll wait."], when: { ...H(2), dayOfWeek: 1 }, once: true, priority: 2, choices: [
    { text: "You won. Clearly.", reply: ["{e:happy}Ha! Witness. Sign here. I'll frame it. Fen'll be furious."], friendship: 20 },
    { text: "Butter won.", reply: ["...Fair. Butter did lean forward at the end. Can't argue with a yak."], friendship: 10 },
  ] },
  { text: ["A letter came with no address. No name. Just 'the top of the mountain'. What do I do with that?"], when: H(3), once: true, priority: 2, choices: [
    { text: "Take it to the top.", reply: ["{e:surprised}...You know, I might. Someday. When the top's open. Keep it in the bag till then."], friendship: 20 },
    { text: "Take it to Sister Yew.", reply: ["The shrine. Sensible. She'll know. She'll answer it with a question. Fine."], friendship: 10 },
  ] },
  { text: ["Riddle. What goes up the Switchback full and comes down empty, and is never tired?", "...My bag. I'm always tired. The bag's fine."], when: H(1), once: true, priority: 1 },
  { text: ["The guild wrote again. Coast route. Good pay. A boat. Should I go?"], when: H(5), once: true, priority: 2, choices: [
    { text: "Go. Come back with stories.", reply: ["{e:happy}Come back. Yes. I'd come back. You'd have to keep my shelves warm."], friendship: 20 },
    { text: "The mountain needs you.", reply: ["{e:sad}...That's the trouble. It does. I hate that it does. I'm glad it does. Both."], friendship: 15 },
    { text: "Only you know.", reply: ["Wish I did. I'll run on it. Things get clearer at speed."], friendship: 10 },
  ] },
  { text: ["Lune asked me to stay for supper. Sat down. Ate the whole bowl.", "Didn't once look at the door. ...Don't make it a thing."], when: H(6), once: true, priority: 1, emotion: 'blush' },
  { text: ["Your gran used to wait at her box with a cup for me.", "Every day. Even in snow. I'd drink it running. She'd laugh."], when: H(3), once: true, priority: 1 },
  { text: ["Maribel's dared me to race Fen with the whole south-round bag on my back. Should I?"], when: H(4), once: true, priority: 2, choices: [
    { text: "Do it. I'll count you off.", reply: ["{e:happy}Count loud. I go on three. One— no. I go on two. Faster."], friendship: 20 },
    { text: "You'll hurt yourself.", reply: ["Probably. Not today, though. Today I'm sensible. Tomorrow, no promises."], friendship: 10 },
  ] },
];

export default {
  id: ID,
  intro: [
    "Post! You're the new farm. Nessa Pike. I carry everything up and down this mountain except the goats.",
    "Your box gets mail by half eight. If it doesn't, blame Fen. Gotta go. Nine hundred steps to the next door.",
  ],
  lines,
  gift: {
    love: [
      "{e:surprised}A {item}! For the road? This is exactly— I'm keeping it in the satchel. Front pocket.",
      "{e:happy}You know me. You actually know me. That's worse. Thank you.",
      "{e:happy}A {item}. I'll take it as far as I go. Which is far. Eventually.",
      "{e:happy}Oh, that's perfect. I've stopped walking. Look. Stopped. That's how good this is.",
    ],
    like: [
      "A {item}! Good. Fuel. Thanks.",
      "Thanks! Eating it on the move. Don't judge.",
      "Ooh. A {item}. That'll see me to the tarn.",
      "Nice. Thanks. Gotta go — with this.",
    ],
    neutral: [
      "Thanks. I'll find a place for it. Somewhere not in the satchel.",
      "A {item}. Huh. Thanks. I'll leave it at the loft.",
      "Kind of you. Can't carry it far, though.",
      "Thanks. I'll pass it on if I find who needs it. That's my job, sort of.",
    ],
    dislike: [
      "Heavy. Why is it heavy. Thanks, but heavy.",
      "Flowers? In a satchel? They'll be soup by the Lodge.",
      "This needs a vase. I don't own a vase. I own six empty shelves.",
      "Hm. Kind thought. Wrong courier.",
    ],
    hate: [
      "{e:angry}It's wet. You've handed a courier wet paper. Do you know what you've done.",
      "{e:angry}No address on it. No name. No. I don't take those. Long story. No.",
      "{e:angry}Slow food. I'd need to sit down for that. I don't sit down. Take it back.",
      "{e:angry}Ugh. No. Gotta go. Far from that.",
    ],
    birthday: [
      "{e:surprised}My birthday! You knew. Did Lune tell you? Lune told you.",
      "{e:happy}A birthday gift. I'm going to stand still and say thank you properly. Thank you. Right. Gotta go.",
      "{e:happy}Twenty-something and still getting presents on the round. Best job on the mountain.",
      "{e:blush}For me? Today? ...You'll make me late. Worth it.",
    ],
  },
} satisfies DialogueDef;
