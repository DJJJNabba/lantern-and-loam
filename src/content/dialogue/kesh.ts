/**
 * Kesh Orlo — talk lines. Owner: dialogue-a. Voice reference: docs/design/cast.md §Kesh.
 * Few words, long pauses ("…" sparingly, on purpose); answers questions with questions; the lake is "she";
 * never says goodbye — lines end mid-thought, as if he has gone back to the water.
 * Priority ladder: see wren.ts (0 everyday · 1 weather/late · 2 choices · 3 milestones · 4 festivals · 5 lanterns · 6 birthday).
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import { beats } from './_beats';

const ID = 'kesh';
const ROMANCEABLE = ['wren', 'tobin', 'sorrel', 'ilka', 'kesh', 'maribel', 'dorian', 'lune'];
const status = (npc: string, s: 'courting' | 'partner'): Condition => ({ custom: { id: 'npc.status', args: { npc, status: s } } });
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const COURTING = status(ID, 'courting');
const PARTNER = status(ID, 'partner');
const TAKEN: Condition = { any: ROMANCEABLE.filter((n) => n !== ID).map((n) => status(n, 'partner')) };
const FREE: Condition = { not: TAKEN };
const AFTER_RAIN: Condition = { weather: ['clear', 'cloudy'], custom: { id: 'rained_yesterday' } };
const DAWN: [number, number] = [360, 540];
const DAY: [number, number] = [540, 1050];
const DUSK: [number, number] = [1050, 1200];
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
  ...beats('kesh'),
  // ---- bonds 0–2
  say(H(0, 2), '…Hey. Again.'),
  say(H(0, 2), "Fishing? …Dock's long enough for two. Other end's yours."),
  say(H(0, 2), "You're the farmer. …Bottom step. Slate roof. Toad by the door?"),
  say(H(0, 2), "Don't stamp on the boards. She hears it. The fish go deep."),
  say(H(0, 2), "Bait? Aunt Thessaly sells it. In the village. …I dig mine. Worms are free."),
  say(H(0, 2), "Mm. …Nice day for it. Isn't it?"),
  say(H(0, 2), "The boat in the shed? …Ferry. Doesn't float. Hasn't for a while."),
  say({ ...H(0, 2), map: 'mirror_tarn' }, "Mirror Tarn. …Quiet here. You can stay. Just quiet."),

  // ---- bonds 3–5
  say(H(3, 5), "…Hey. You came back. …Sit, if you want."),
  say(H(3, 5), "Ferry's been on the shed floor since I was four. I still oil the oarlocks. Habit. …Hope."),
  say(H(3, 5), "Aunt Thessaly says I'm too quiet. I said 'Mm.' She threw a fish at me. …We're close."),
  say(H(3, 5), "First fish every season goes back. Sill's share. …Old rule. Nobody checks. She does."),
  say(H(3, 5), "Still water today. She's holding her breath."),
  say(H(3, 5), "I carve floats. In the evenings. …Want to watch? You don't have to talk."),
  say(H(3, 5), "You fish like you're waiting for news. …Don't. Wait like it's already come."),
  say(H(3, 5), "My father was the ferryman. Hip's bad now. He lives down in the lowlands. …Writes, sometimes."),
  say(H(3, 5), "Ever seen the island? Out there. Under the mist. …Heron Isle. I was four, last time."),
  say(H(3, 5), "Stand like Sill and the fish come to you. …My father used to say it. I stand a lot."),

  // ---- bonds 6–8
  say(H(6, 8), "Everyone who leaves says they'll come back for the lantern festival. …The lake remembers who doesn't."),
  say(H(6, 8), "Nessa wants me to go to the coast with her. …What would I do with a sea? It doesn't hold still."),
  say(H(6, 8), "I don't ask people to stay. …Never have. If they want to, they do. Don't they?"),
  say(H(6, 8), "The day the lake goes perfectly still. …That's the one I'm scared of. Means she's stopped listening."),
  say(H(6, 8), "You've got a way of standing on the dock. …Like you're not going anywhere. I noticed."),
  say(H(6, 8), "My father built her. The ferry. He said a boat's only dead when nobody oils it. …I oil it."),
  say({ ...H(6, 8), ...FREE }, "Painted a float the colour of your roof. …I've seen it from the road. Every morning."),
  say({ ...H(6, 8), ...FREE }, "…You're here. Good. I mean. …The fish like you. That's all."),

  // ---- bonds 9–10
  say(H(9), "Wrote to my father. Myself. Took four days. Twelve lines. …He wrote back fourteen."),
  say(H(9), "…There she is. The far shore. Still there. I keep saying it. I keep needing to."),
  say(H(9), "I asked someone to stay. First time. …It didn't break anything. I thought it would."),
  say(H(9), "{e:happy}You talk and I don't have to. …That's not lazy. It's restful. You're restful."),
  say(H(9), "The shelf's got one float I'll never have to carve. Yours. …Because you're staying."),

  // ---- spring
  say({ season: 'spring' }, "Ice is off the tarn. …First fish of spring went back this morning. A good one. Hurt a bit."),
  say({ season: 'spring' }, "Spring melt off the Long Pour. Water's loud. …Fish are hungry. So am I."),
  say({ season: 'spring' }, "Frogs in the reeds. All night. …They don't stop. Do they ever sleep?"),
  say({ season: 'spring' }, "Herons are back. Real ones. …They stand like they own the place. They do."),
  say({ season: 'spring', ...H(3) }, "Blossom on the water. …Fish come up to look at it. So do I."),
  say({ season: 'spring', ...H(5) }, "Spring's when people leave, mostly. The road dries. …I watch the Switchback more."),
  // ---- summer
  say({ season: 'summer' }, "Highsun. Fish go deep in the heat. …So do I. Under the hat."),
  say({ season: 'summer' }, "Swam at the falls this morning. …Cold. She doesn't warm up for anybody."),
  say({ season: 'summer' }, "Dragonflies on the reeds. Blue ones. …They land on the float. Fish don't."),
  say({ season: 'summer' }, "Long evenings. …I carve till the light goes. Then I carve a bit more. Badly."),
  say({ season: 'summer', ...H(3) }, "Firefly Vigil soon. Fireflies over the tarn look like the lake's got stars. …Two skies."),
  say({ season: 'summer', ...H(4) }, "My birthday's in summer. …Aunt makes eel. I eat it. That's the whole party."),
  // ---- autumn
  say({ season: 'autumn' }, "Lanternfall. Cold mornings. Fish come up to the warm shallows. …Easy days."),
  say({ season: 'autumn' }, "Leaves on the water. …She looks like a quilt. Aunt's got one like it."),
  say({ season: 'autumn' }, "Eels run in autumn. Down the Long Pour. …Berto'll want twelve. He always wants twelve."),
  say({ season: 'autumn' }, "Lanternfall night I paddle out the lanterns that catch in the reeds. …Someone has to."),
  say({ season: 'autumn', ...H(4) }, "Geese going over. South. …Everything leaves in autumn. Doesn't it?"),
  say({ season: 'autumn', ...H(6) }, "Autumn mornings the mist sits right on the water. …Like she's pulled the blanket up."),
  // ---- winter
  say({ season: 'winter' }, "Stillsnow. Ice is thick enough. I cut a hole by the dock. …Same hole as last year."),
  say({ season: 'winter' }, "Ice fishing. You sit. You wait. You don't feel your feet. …It's good."),
  say({ season: 'winter' }, "She's frozen over. Still breathing, though. Listen. …Hear her creak? That's her."),
  say({ season: 'winter' }, "Aunt sends stew up in winter. Three days' worth. …The fish eat well."),
  say({ season: 'winter', ...H(3) }, "Steam and Snow, I run the ice fishing. Aunt shouts. I measure. …Works."),
  say({ season: 'winter', ...H(5) }, "Long Night. They say the names of those who've gone. …I've got a shelf for those who left."),

  // ---- weather
  now({ weather: 'rain' }, "Rain. …Inside, carving. Come in if you're wet. Are you wet?"),
  now({ weather: 'rain' }, "Rain on the tarn. Every drop makes a ring. …She's counting something."),
  now({ weather: 'rain', ...H(3) }, "You're soaked. …Stove's lit. Sit. Tea's roasted. It's smoky. …You'll live."),
  now({ weather: 'storm' }, "Storm. Boats in. Lines in. …I'm in. You should be."),
  now({ weather: 'storm' }, "She's angry today. Waves on the tarn. …Doesn't happen often. Leave her be."),
  now({ weather: 'mist' }, "Mist on the tarn. Can't see the far shore. …Some days I think it's not there anymore."),
  now({ weather: 'mist' }, "Mist fish bite at dawn. Pale ones. Sweet. …I take two. Aunt gets both."),
  now({ weather: 'mist', ...H(4) }, "Don't follow voices in mist. Follow lights. …Voices on the water come from everywhere."),
  now({ weather: 'mist', ...H(6) }, "They say what you say in mist goes up to the owl. …I said a name this morning. Out over the water."),
  now({ weather: 'snow' }, "Snow on the ice. …Quiet. Even for me."),
  now({ weather: 'snow' }, "Snow. Swept the dock. Then the hut. Then the dock again. …Snow's patient."),
  now({ weather: 'wind' }, "Wind. Hat keeps trying to leave. …Everything does."),
  now({ weather: 'wind' }, "Wind on the tarn. Ripples all one way. …Fish face into it. Smart."),
  now(AFTER_RAIN, "Clear after rain. River's up. Fish are stupid with it. …Good day."),
  now(AFTER_RAIN, "Sun after rain. …Long Pour's loud. You can hear it from the hut. Like it's talking."),

  // ---- hours and places
  now({ time: DAWN, map: 'mirror_tarn' }, "…Morning. First light's best. Fish don't know you're there yet."),
  say({ map: 'mirror_tarn', time: DAY }, "Reeds. Checking the traps. …Want to hold one? It's wet."),
  say({ map: 'mirror_tarn', time: DAY }, "Boat shed. …Oiling the oarlocks. Every day. Want to know why? …Neither do I."),
  say({ map: 'mirror_tarn', time: DUSK }, "End of the dock. Carving. …There's room. Sit. Feet over the edge. Like that."),
  say({ map: 'kettlewick', time: [540, 660] }, "Catch to Aunt's ice box. …She'll tell me they're small. They're not."),
  say({ map: 'int.ferry_hut' }, "My hut. …Small. Warm. Don't look at the shelf. …You looked."),
  say({ map: 'int.fishmonger' }, "Aunt's place. …She'll feed you. You can't stop it. Don't try."),
  now({ time: LATE }, "…Late. Can't sleep? Me neither. The lake's louder at night. Or I'm quieter."),
  now({ time: LATE, weather: ['rain', 'storm'] }, "…You walked up here? In this? Now? …Sit by the stove. Don't talk yet. Warm up first."),

  // ---- days of the week
  say({ dayOfWeek: [0, 3], map: 'steamrest' }, "Fish for Berto. Mondays, Thursdays. …He talks. I sit by the springs till he's done."),
  say({ dayOfWeek: 4 }, "Friday. Waterfall pool. Your smith's there. Hale. …Doesn't talk. Best company on the mountain."),
  say({ dayOfWeek: 6 }, "Sunday. Swim, then Aunt's for supper. …She'll ask about you. What do I say?"),
  say({ dayOfWeek: 6, map: 'kettlewick', time: [1200, 1440] }, "Lower bridge, after dark. …Lanterns on the water. Nearly as good as the tarn."),
  say({ dayOfWeek: [1, 5] }, "Fen's cart's up. …Salt fish from the lowlands. Don't buy it. It's sad."),

  // ---- festivals
  fest('spring', 12, "First Flush tomorrow. …Tea. Wren'll be nervous. I'll bring her a float. Calms the hands."),
  fest('spring', 25, "Blossom viewing tomorrow. …Petals on the tarn. I'll watch from the dock. Same thing."),
  fest('summer', 10, "Paddy Splash. Tomorrow. …Mud. Ducks. Aunt makes me go. I stand at the back."),
  fest('summer', 26, "Firefly Vigil tomorrow. Everyone walks in pairs. …I walk with the lake, usually."),
  fest('autumn', 13, "Harvest Table tomorrow. …Bringing grilled eel. Aunt says I can't just bring fish. I can."),
  fest('autumn', 27, "Lanternfall tomorrow. …I'll be on the water. Paddling out the ones that catch."),
  fest('autumn', 28, "Lanternfall. Every light going down the river says 'we're here'.", "…I'll make sure they all get round the bend."),
  fest('winter', 11, "Ice fishing contest tomorrow. Holes are cut. Aunt's practising her shouting. …She doesn't need to."),
  fest('winter', 27, "Long Night tomorrow. …The names. Will you stand near me? You don't have to talk."),
  big(6, { season: 'summer', day: 17 }, "…It's my birthday. Aunt made eel. Twenty-nine. …Thanks. For being here. That's enough."),
  big(4, { season: 'summer', day: 20 }, "Aunt's birthday tomorrow. …I carved her a fish. She'll say it's ugly. She'll keep it on the counter."),

  // ---- the village
  say(undefined, "Aunt sends me home with three days of food. I'm one man. …The fish eat well."),
  say(undefined, "Hale fishes beside me Fridays. Doesn't talk. …Best company on the mountain."),
  say(undefined, "Berto. Loud. Pays on time. Cooks my fish like it owes him money."),
  say(undefined, "Garrick says there's a lake under the mountain. Under my lake. …I believe him."),
  say(undefined, "Sorrel sits on the dock and doesn't talk. …Best friend I've got."),
  say(H(2), "Nessa runs everywhere. …I'd like to see what she's running toward. From the dock."),
  say(H(2), "Pim tried to swim to the island once. Got as far as the second post. …I rowed him back on a door."),
  say(H(3), "Tobin asked me to cast with him. Bronze. …Loud work. I held the mould. He sang. I didn't."),
  say(H(3), "Juno catalogued the bugs on my dock. Forty kinds. …I didn't know I had guests."),
  say(H(3), "Lune lights the lantern on the lower bridge so it shows on the water. …She knows I look."),
  say(H(4), "Bram brings goat cheese down once a season. Trades for fish. We say six words between us. …Good trade."),
  say(H(4), "Maribel buys my ugly fish. Makes broth that'd raise the dead. …Aunt says not to say that."),
  say(H(5), "Ilka offered to fix the shed roof. …It's not broken. I think I wanted it to be."),
  say(H(5), "Dorian asked how deep the tarn is. I said 'deep'. He wrote it down. …Underlined it."),

  // ---- the lanterns
  say({ notFlag: 'rite.stream' }, "Since the Stream lantern went out, there's a current in her. Middle of the tarn. …Took the ferry down."),
  say({ notFlag: 'rite.stream', ...H(4) }, "Fewer fish every year. Smaller. Wrong places. …She's tired. Sill's tired. I wait."),
  lit('loam', "Worms are back. Fat ones. …Your toad did that? Bait's better. Tell him thanks."),
  lit('leaf', "Wren brought me tea. Said it tastes of the mountain again. …Tasted like tea. She was happy. That was the good part."),
  lit('stream', "…The middle's open. Sill said so. You heard it?", "{e:sad}I put the ferry in the water this morning. She floated. …I sat in her for an hour. Didn't row. Just sat."),
  lit('grove', "Spirit paths in Cedarhush. …Sorrel walked one. She came back different. Quieter. Didn't know that was possible."),
  lit('hearth', "Springs are hot. Berto cried. …I sat in one. Long time. Didn't think about anything. Good."),
  lit('stone', "Lower Stair's open. Garrick says the underground lake's down there. …Find it for me? Tell me what she looks like."),
  lit('herd', "Upper meadow. Bram's goats up there now. …I can hear the bells across the water. Nice."),
  lit('craft', "Night market. I sold floats. Painted ones. …People bought them for their windows. Not for fishing. Odd."),
  lit('moon', "All nine lit. …The mist came in silver this morning. Like the old days. My father used to row in that."),
  say({ flag: 'rite.stream', ...H(3) }, "Ferry runs three days now. Island and back. …People ask me things on the way. I answer some."),
  say({ flag: 'rite.stream', ...H(7) }, "I'm going to row my father to the island. When his hip's up to the road. …He wrote yes."),

  // ---- your grandmother
  say(H(2), "Mistress Lark came up every spring for the first fish. Watched me put it back. …Nodded. Every year."),
  say(H(4), "She brought me chestnut blocks to carve. Said the wood was 'too good for the fire, not good enough for a chair'."),
  say(H(6), "Her float's on my shelf. The last one I carved. Before you came. …Do you want to hold it?"),

  // ---- you
  news({ skill: { id: 'fishing', min: 4 } }, "You don't jerk the rod anymore. You wait. …You've learned to stand like Sill."),
  news({ skill: { id: 'fishing', min: 8 } }, "That fish you landed. Aunt's been telling everyone.", "…I've seen one that size once. Put the next one back. She'll know."),
  news({ skill: { id: 'farming', min: 6 } }, "Saw your farm from the road. Water running all the way down. …Good flumes. Fish would like them."),
  news({ year: 2 }, "A year. …You didn't leave. I noticed. I don't say it. Saying it now."),

  // ---- once
  once(H(1), "The hat's reed. My father's. …Keeps the sun off. Keeps people from seeing what I'm thinking."),
  once(H(2), "The earring's a fishhook. Bent closed. …Caught my first trout with it. Didn't want to throw it out."),
  once(H(2), "The nick in my eyebrow? …Bad cast. Age ten. Aunt still tells it like I fought a pike."),
  once(H(3), "I talk to the lake. …Out loud. Only when nobody's here. You're nearly nobody. That's good."),
  once(H(3), "I can't sing. Tobin tried to teach me. …He's still recovering."),
  once(H(4), "I sleep with the window open. So I hear her. …If it goes quiet I wake up."),
  once(H(4), "I've never been to the lowlands. …Never wanted to. Is that strange? Nessa says it's strange."),
  once(H(5), "Sorrel and I buried a dead heron when we were nine. Said words over it. …Hers were better."),
  once(H(5), "I can hold my breath three minutes. …Learned diving for the ferry's fittings. Never found them all."),
  once(H(6), "I carve a float for everyone who leaves the mountain. With their name. …Two hundred, nearly."),
  once(H(6), "There's one float with no name on it yet. …I don't know who it's for. I keep it in my pocket."),
  once({ ...H(7), ...FREE }, "…I watched for your lantern from the dock last night. Your farm. When it went out, I went to bed."),
  once(H(7), "Aunt's been writing to my father. In my name. Years. …She told me. I don't know what to feel. Grateful. Ashamed."),
  once(H(8), "Asked Aunt to teach me how to start a letter. …She cried. Then she said 'Dear Da.' Like that. Easy."),
  once(H(3), "Fen's float is on my shelf. Under another name. …Don't ask. Not my story."),

  // ---- choices
  ask(H(1), ["…Fish on your line. Small one. Keep it, or let it go?"], [
    opt('Let it go.', 20, "…Good. She'll remember."),
    opt('Keep it.', 10, "…Fair. You need to eat. She knows."),
    opt('What would you do?', 15, "…Depends what day it is. First of the season, back. Otherwise, supper."),
  ]),
  ask(H(2), ["My knife's slipping on the float. …Carve slow, or carve sharp?"], [
    opt('Sharpen the knife.', 20, "…Sharp. Yeah. Dull blades slip. Sharp ones listen."),
    opt('Carve slower.', 15, "…Slow. Always works. Just takes longer. Everything does."),
  ]),
  ask(H(3), ["…Do you think people who leave are happier?"], [
    opt('Some are.', 15, "…Some. Yeah. That's fair. I'd still like them to write."),
    opt('They miss home.', 20, "…Do they? I hope so. Not too much. Just enough to come back."),
    opt('I came back.', 25, "{e:surprised}…You did. Didn't you. I hadn't — huh. You did."),
  ]),
  ask(H(5), ["Nessa wants me to go to the coast with her. …What would you do?"], [
    opt('Go. See it once.', 10, "…Once. Maybe. The sea'd be loud. I'd come back."),
    opt('Stay. The lake needs you.', 15, "…She does. Or I need her. Same thing, probably."),
    opt('Ask her to stay.', 25, "{e:surprised}…Ask. Me? I don't ask. …Maybe I should learn."),
  ]),
  ask(H(6), ["…If someone did a kind thing in your name, for years, without telling you — would you mind?"], [
    opt('I would be grateful.', 20, "…Grateful. Yeah. That's what I'd want to feel. Hard to start."),
    opt('I would want to know.', 15, "…Yeah. Knowing's better. Even when it's heavy."),
    opt('Thank them. Then take over.', 25, "…Take over. Write my own. …That's it. That's the thing to do."),
  ]),
  ask({ ...H(7), ...FREE }, ["The ferry'll run one day. …First crossing. Would you come?"], [
    opt('Yes. Always.', 25, "{e:blush}…Always. Okay. I'll hold you to it. Bring a coat."),
    opt('If you row.', 20, "{e:happy}…I'll row. You sit. Don't stand up. She tips."),
  ]),

  // ---- courting
  say(COURTING, "…Checked the fish in your pond this morning. They're fine. I knew they were fine."),
  say(COURTING, "Left a float on your fence post. Third from the gate. …Did you find it?"),
  say(COURTING, "Aunt asked if I'm courting. I said 'Mm.' She threw a fish at me. A big one. …Happy fish."),
  say(COURTING, "You talk to me and I answer. In whole sentences. …Notice that?"),
  say(COURTING, "I carved your name. In front of you. …My hands were shaking. Couldn't tell? Good."),
  say(COURTING, "Sorrel saw us on the dock. She said 'Mm.' …That's her blessing. It's a big one."),
  say(COURTING, "When the mist's in, I watch for your lantern on the Switchback. …Did you know I could see it?"),
  say(COURTING, "Nessa said I'm smiling more. …I said it's the weather. It's not the weather."),
  say(COURTING, "Do you want to come out on the water at dusk? …No fishing. Just sitting. She's nice at dusk."),
  say(COURTING, "{e:blush}You're the first thing I've asked for. Ever. …Still feels strange. Good strange."),
  say(COURTING, "My father wrote. Asked who you are. …I wrote two pages. Longest letter I've sent."),
  say(COURTING, "…Don't go. — I mean today. Stay a bit. That's all I mean. …That's not all I mean."),

  // ---- partnered
  say(PARTNER, "Built a little dock on your pond. Our pond. …It's small. Fish think it's funny."),
  say(PARTNER, "Ferry three days, farm four. …I like the farm days. You talk. I listen. The chickens judge."),
  say(PARTNER, "Aunt's coming Thursday with food. And Sunday. 'To check you're eating.' …We're eating."),
  say(PARTNER, "Woke before you. Watched the mist on the pond. …Then watched you. You were better."),
  say(PARTNER, "Carved a float for the shelf today. With your name. …Not for leaving. For staying. Different shelf."),
  say(PARTNER, "You sing when you water things. …Badly. Don't stop."),
  say(PARTNER, "…I said 'I'm home' when I came in. Out loud. First time I've said it to anybody."),
  say({ ...PARTNER, flag: 'rite.stream' }, "Rowed my father to the island. You were in the boat. …He held your hand the whole way. Did you notice?"),
  say(PARTNER, "The pond's still this morning. Perfectly. …Didn't scare me. You were there."),
  say(PARTNER, "Hat's on the hook by the door. …I don't need it here. Nothing to hide from."),
  say(PARTNER, "{e:happy}…Morning. Fish for breakfast? Or you? — That came out wrong. …Fish."),
  say(PARTNER, "Hale came down for supper. Sat. Ate. Said 'Hrm.' Left. …Best guest we've had."),

  // ---- partnered with someone else
  line(TAKEN, ["…Heard. Good. …That's good.", "Here. A float. It's not for leaving. It's for — the house. Hang it by the door."], { once: true, priority: 3 }),
  say(TAKEN, "…How's home? Quiet? Loud? …Both is best."),
  say(TAKEN, "You look like someone who doesn't watch the road anymore. …That's good."),
];

export default {
  id: ID,
  intro: [
    "…Oh. Hey.",
    "Kesh. …I fish. And there's the ferry. Was the ferry. It's in the shed.",
    "You're the one who came back to the bottom step. …Welcome, I guess. She's quiet today. The lake. Stay if you like.",
  ],
  lines,
  gift: {
    love: [
      "{e:surprised}…{item}. Where'd you — . …Thanks. Really.",
      "{e:happy}…Oh. That's good. That's very good. {item}.",
      "{e:happy}{item}. …I'll carve something from this. For you. Wait and see.",
      "{e:surprised}…You knew. Didn't you. …Thanks.",
    ],
    like: [
      "{item}. …Nice. Thanks.",
      "…Mm. Good. {item}. Thanks.",
      "{e:happy}{item}. …I'll use this.",
      "…Thanks. That's kind.",
    ],
    neutral: [
      "{item}. …Okay. Thanks.",
      "…Mm. Thanks.",
      "{item}? …Huh. Thanks.",
      "…I'll find somewhere for it.",
    ],
    dislike: [
      "{item}. …Not really for me. Thanks, though.",
      "{e:sad}…Mm. Sweet. Too sweet.",
      "…From the lowlands? …Mm.",
      "{item}. …I'll give it to Aunt. She'll know what to do.",
    ],
    hate: [
      "{e:angry}…That's from the lake. She gave it to you to throw away. Not to give.",
      "{e:angry}Salt fish. From a cart. …No.",
      "{e:angry}…No. Take it back. Please.",
      "{e:angry}{item}. …Why?",
    ],
    birthday: [
      "{e:surprised}…You knew it was my birthday? …Huh.",
      "{e:happy}…For my birthday. Thanks. Aunt'll want to know who from.",
      "{e:blush}…Nobody but Aunt remembers. …Thanks.",
      "…Birthday present. …I'll keep it on the shelf. The good shelf.",
    ],
  },
} satisfies DialogueDef;
