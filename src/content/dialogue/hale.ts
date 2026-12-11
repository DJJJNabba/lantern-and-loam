/**
 * Hale Hask — talk lines. Owner: dialogue-b. Voice: docs/design/cast.md §Hale (grunts, one-word sentences, prices in
 * days, "Hrm."; kinder to metal than to people; rarely a whole paragraph about steel or his son, then embarrassed).
 * Lines lengthen as the bond deepens. Teaches tool care through talk.
 * Priority ladder: see posy.ts header (0 general … 10 birthday).
 */
import type { Condition, DialogueDef } from '@/core/schema';
import { beats } from './_beats';

const ID = 'hale';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const all = (...c: Condition[]): Condition => ({ all: c });
const S = (season: 'spring' | 'summer' | 'autumn' | 'winter', chance?: number): Condition => (chance ? { season, chance } : { season });
const FORGE: Condition = { map: 'int.smithy' };

const def: DialogueDef = {
  id: ID,
  intro: [
    "Hrm. Hale. Forge.",
    "Tools sharpened, tools mended, tools made better. Two days for an upgrade. Not one. Two.",
    "...Your grandmother's hoe's on my wall. Came in for a new edge. She didn't come back for it. Yours now.",
  ],
  lines: [
  ...beats('hale'),
    // ── Tier 0–2: few words ─────────────────────────────────────────────────────────────────────────
    { text: ["Hrm."], when: T0 },
    { text: ["Morning. Mind the anvil. It bites."], when: T0 },
    { text: ["Dry your tools. Every night. Rust's patient."], when: T0 },
    { text: ["Copper first. Then iron. Don't skip. Steel knows."], when: T0 },
    { text: ["Bring bars, not ore. Furnace makes bars. I make tools."], when: T0 },
    { text: ["Busy. Talk while I work. Or don't. Better."], when: T0 },
    { text: ["Two days. I said two days. It's been one."], when: T0, emotion: 'angry' },
    { text: ["Hoe's dull. I can hear it from here. Bring it in."], when: H(0, 3) },

    // ── Tier 3–5 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Better tool, wider swing. Iron and up, you can hold it and let it build. Hits more ground. Costs more arm."], when: T1 },
    { text: ["Watch the colour. Straw, bronze, blue. Quench at straw for an edge. Blue for a spring. Remember that."], when: T1 },
    { text: ["Boy's casting again. Bell. In my yard. ...Hrm. Sounded all right, that one."], when: T1 },
    { text: ["Oil the axe head before winter. Thin coat. Rag, not fingers. Fingers sweat."], when: T1 },
    { text: ["You hold a hammer like a person now. Not like it's a snake. Good."], when: T1 },
    { text: ["Ilka knocked on my anvil. Said 'hollow'. It's not hollow.", "Hrm. Tomorrow I knock on her wall."], when: T1, emotion: 'happy' },
    { text: ["Your grandmother broke a hoe a year. Didn't know where her own strength stopped. Stubborn hands."], when: T1 },

    // ── Tier 6–8 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Tobin's better than me. At bells. At listening. Not at hinges. Hinges are mine.", "...Don't tell him I said the first part."], when: T2 },
    { text: ["Box under my bed. Every chime the boy made since he was six. Labelled. Dates. Don't look at me like that."], when: T2, emotion: 'blush' },
    { text: ["My hands shake some mornings. Not much. Enough. Takes an hour at the bellows before they settle. Tell nobody."], when: T2, emotion: 'sad' },
    { text: ["Yew rings the shrine bell at dusk. Cracked. Still rings. I made her first bell. Wedding gift. Long time."], when: T2 },
    { text: ["Stay a while. Forge is warm. You needn't talk. I like that about you."], when: T2 },
    { text: ["My grandfather cast bells. Notes in a box. Been reading them. Nights. Don't know why. Do know why. Hrm."], when: T2 },

    // ── Tier 9–10 ───────────────────────────────────────────────────────────────────────────────────
    { text: ["Made something. For you. Not for sale. Never for sale. ...Take it before I change my mind. I won't."], when: T3, emotion: 'blush' },
    { text: ["Forge'll be Tobin's. With bells in it. I've said so. Out loud. Hrm. Still feels strange in the mouth."], when: T3 },
    { text: ["When I go, you'll keep an eye on the boy. Not help him. Watch. He hates help. Gets that from me."], when: T3 },
    { text: ["You're good company. Said it once to Kesh. Now to you. That's two people. Don't let it go to your head."], when: T3, emotion: 'happy' },

    // ── Seasons ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Spring. Everyone wants a hoe at once. Get yours in before the thaw. After, you queue."], when: S('spring') },
    { text: ["Mud season. Clean the hoe before you hang it. Mud holds water. Water holds rust."], when: S('spring') },
    { text: ["Kettle-cans split their seams in frost. Bring it in. I'll solder it. Half a day."], when: S('spring') },
    { text: ["Frogs. Loud. Tobin says they're in tune. With what, I asked. He hummed. Hrm."], when: S('spring') },
    { text: ["Spring cleaning. Swept the forge. Found a chisel I lost in eighty-nine. Good chisel. Missed it."], when: S('spring') },
    { text: ["Summer. Forge is hot. Outside is hot. Nowhere to hide. Drink water. Maren's orders. Mine too."], when: S('summer') },
    { text: ["Sickles. Everyone wants sickles in summer. Keep the curve clean. Grass sap gums the edge."], when: S('summer') },
    { text: ["Storms by three. Don't stand on the ridge with an iron rake. I've seen it. Once is plenty."], when: S('summer') },
    { text: ["Fish are fat at the Tarn this time of year. Friday. Kesh and me. No talking. Best day of the week."], when: S('summer') },
    { text: ["Too hot to sleep. I sit on the porch with Garrick. He talks. I don't. It works."], when: S('summer') },
    { text: ["Autumn. Axes. Everyone's laying in wood. Sharpen at an angle. Shallow for splitting. Steep for felling."], when: S('autumn') },
    { text: ["Smoked trout season. Thessaly smokes 'em over cedar. I'd eat nothing else. Maren says I'd die. Happy."], when: S('autumn') },
    { text: ["Mend your gate hinges before frost. Frozen hinge snaps. Then you've a gate and a problem."], when: S('autumn') },
    { text: ["Chestnuts on the forge lip. Roast in a minute. Take one. Don't burn your fingers. You'll burn your fingers."], when: S('autumn'), emotion: 'happy' },
    { text: ["Cold nights. Good for the forge. Fire draws better. Steel comes out cleaner. I sleep worse. Fair trade."], when: S('autumn') },
    { text: ["Winter. Good. Steel likes cold mornings. Hands don't. Mine have stopped asking."], when: S('winter') },
    { text: ["Old folk sit on the hearth benches in snow. Oriel, Stellan.", "Talk all morning. I hammer louder. They talk louder."], when: S('winter'), emotion: 'happy' },
    { text: ["Shovel blades. Iron, not copper. Copper bends in packed snow. Learned that the cold way."], when: S('winter') },
    { text: ["First Sunday of winter I take charcoal up to the shrine. For the hall stove. That's all. Charcoal."], when: all(S('winter', 0.4), H(4)) },
    { text: ["Ice on the quench barrel. Break it with the hammer.", "Best sound in winter. Don't tell Tobin. He'll make a bell of it."], when: S('winter'), emotion: 'happy' },

    // ── Weather ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Rain. Come in. Stand by the fire. Drip on the floor, not on the steel."], when: { weather: 'rain', chance: 0.35 }, priority: 3 },
    { text: ["Wet day. Wipe your tools down when you get home. Every one. Then oil. Then sleep."], when: { weather: ['rain', 'storm'], chance: 0.35 }, priority: 3 },
    { text: ["Storm. Hear the anvil hum? Thunder does that. Iron listens."], when: { weather: 'storm', chance: 0.35 }, priority: 3 },
    { text: ["Mist. Damp gets in everything. Even me. Keep your blades in a dry chest with a bit of charcoal."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["Mist days Yew stands at the crane longer. Reading. I can see her from the door. ...Hrm. Back to work."], when: { weather: 'mist', chance: 0.35 }, priority: 3 },
    { text: ["Mist of seventy-one. Couldn't see the anvil from the door. Worked by sound. Best hinges I ever made."], when: all({ weather: 'mist', chance: 0.35 }, H(3)), priority: 3 },
    { text: ["Snow. Come in. Sit on the hearth bench. Everyone else has."], when: { weather: 'snow', chance: 0.35 }, priority: 3 },
    { text: ["Wind. Every chime in the village going. Tobin's out there grinning at it. Hrm. Let him."], when: { weather: 'wind', chance: 0.35 }, priority: 3 },

    // ── Time and place: the forge ───────────────────────────────────────────────────────────────────
    { text: ["Early. Fire's not up yet. Pump the bellows if you're staying. Slow. Like breathing."], when: { time: [360, 480], chance: 0.25 }, priority: 1 },
    { text: ["Evening. Going up to the Lodge. Garrick'll lie. I'll fix it. Every night. Good system."], when: { time: [1080, 1320], chance: 0.25 }, priority: 1 },
    { text: ["Upgrades take two days. Leave it with me. You'll want it sooner. Don't."], when: { ...FORGE, chance: 0.15 }, priority: 2 },
    { text: ["Ore to bars: the furnace. Five ore, one coal. Wait. Then bring me bars."], when: { ...FORGE, chance: 0.15 }, priority: 2 },
    { text: ["Grip's loose? Soak the handle overnight. Wood swells. Holds. Old trick. Free."], when: { ...FORGE, chance: 0.15 }, priority: 2 },
    { text: ["A tool with a nick catches on everything. Bring it before the nick's a crack."], when: { ...FORGE, chance: 0.15 }, priority: 2 },
    { text: ["This is a pick. Listen. —Hear that ring? Good steel. Bad steel thuds. Like a liar."], when: { ...FORGE, chance: 0.15 }, priority: 2 },
    { text: ["Silver's soft. Moonsteel's not. Moonsteel's from the deep floors. Bring me some. I'll show you something."], when: all({ ...FORGE, chance: 0.15 }, H(4)), priority: 2 },
    { text: ["Friday. Shop's shut. I'm going fishing. You're not invited. ...Bring your own rod."], when: { dayOfWeek: 4, chance: 0.3 }, priority: 2 },
    { text: ["Sunday. Lunch at the Lodge. Then the bench by the square at dusk. That's my Sunday. Doesn't change."], when: { dayOfWeek: 6, chance: 0.3 }, priority: 2 },
    { text: ["Fen's cart's up. Fen buys my offcuts. Sells 'em in the lowlands as 'mountain iron'. It is mountain iron."], when: { dayOfWeek: [1, 5], chance: 0.3 }, priority: 2 },

    // ── Festivals ───────────────────────────────────────────────────────────────────────────────────
    { text: ["Tea contest tomorrow. Shop's open. Nobody'll come. Good."], when: { season: 'spring', day: 12 }, priority: 8 },
    { text: ["First Flush. Hrm. Tobin's hanging chimes on the tea frames. Of course he is."], when: { season: 'spring', day: 13 }, priority: 9 },
    { text: ["Blossom tomorrow. Picnic. I sit at the back. Eat. Leave early. Tradition."], when: { season: 'spring', day: 25 }, priority: 8 },
    { text: ["Petals in my beard. Pim's doing. ...Leave them. Today it's allowed."], when: { season: 'spring', day: 26 }, priority: 9, emotion: 'happy' },
    { text: ["Paddy Splash tomorrow. Tobin and Ilka plant together. Win every year. Don't tell her I said."], when: { season: 'summer', day: 10 }, priority: 8 },
    { text: ["Ducks. Mud. Shouting. I'll be under the tree."], when: { season: 'summer', day: 11 }, priority: 9 },
    { text: ["Vigil tomorrow. Lanterns hooded. I walk with Kesh. We count. We don't say our numbers."], when: { season: 'summer', day: 26 }, priority: 8 },
    { text: ["Walk soft. ...How many? Enough."], when: { season: 'summer', day: 27 }, priority: 9 },
    { text: ["Harvest Table tomorrow. I'm bringing smoked trout. Whole. The way it should be."], when: { season: 'autumn', day: 13 }, priority: 8 },
    { text: ["For Oben, first. Try the trout. Don't try Posy's radish. Hrm. Try it. Then try the trout."], when: { season: 'autumn', day: 14 }, priority: 9, emotion: 'happy' },
    { text: ["Lanternfall tomorrow. Yew rings the old bell. Cracked. I'll be on the bridge. Listening."], when: { season: 'autumn', day: 27 }, priority: 8 },
    { text: ["Carry it down. ...Tobin painted me a lantern. A hammer and a bell. I'm floating it. Don't talk about it."], when: { season: 'autumn', day: 28 }, priority: 9, emotion: 'blush' },
    { text: ["Steam and Snow tomorrow. I run the hot-iron stall. Brand your name in a board. Ilka sits next to me. We argue."], when: { season: 'winter', day: 11 }, priority: 8 },
    { text: ["Steam and snow. Hot iron, two chimes a board. Ilka says stone's better. Ilka's wrong. Same bench, though."], when: { season: 'winter', day: 12 }, priority: 9, emotion: 'happy' },
    { text: ["Long Night tomorrow. I don't speak. I stay to the end. Every lamp. Every name."], when: { season: 'winter', day: 27 }, priority: 8 },
    { text: ["Light kept."], when: { season: 'winter', day: 28 }, priority: 9 },

    // ── Birthday ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Birthday. Fifty-five. Tobin made me a chime. Hung it on the anvil. Ringing every strike. ...Leaving it."], when: { season: 'winter', day: 18 }, priority: 10, emotion: 'blush' },

    // ── The village ─────────────────────────────────────────────────────────────────────────────────
    { text: ["Garrick. Best delver I ever knew. Worst liar. Sit with him anyway. Every night."] },
    { text: ["Kesh doesn't talk. Best man on the mountain."] },
    { text: ["Odessa makes me pay on time. Only one who ever has. Respect that."] },
    { text: ["Tobin's laugh. You can hear it from the Tarn. His mother's. Not mine. I don't laugh. Hrm."] },
    { text: ["Yew. She's happier up there. Good. ...Hrm. Good."], when: H(2) },
    { text: ["Ilka builds a wall like it's a fight. Wins, too. Don't tell her."] },
    { text: ["Stellan sits on my hearth in snow and tells me how to hold a hammer. He was a mason."], emotion: 'happy' },
    { text: ["Pim wants to be a smith. Asked to hold the tongs. Held 'em backwards. Ten minutes. Didn't drop 'em. Good lad."] },
    { text: ["Lune buys wick-trimmers. Never blunts 'em. Never. Precise girl. Fire's safe with her."] },
    { text: ["Thessaly says I should talk more. Thessaly talks enough for the river. I pay exact."] },

    // ── Lanterns ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Toad lantern. Lit. Your grandmother's. ...Hrm. Good. That's good."], when: { flag: 'rite.loam' }, once: true, priority: 6 },
    { text: ["Leaf. Posy's. She came past the forge waving her stick.", "I waved the hammer. Tobin dropped a bell. Loud morning."], when: { flag: 'rite.leaf' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["Ferry's mended. Kesh rowed out to the island and back. Twice. Didn't say a word. Didn't need to."], when: { flag: 'rite.stream' }, once: true, priority: 6 },
    { text: ["Grove lantern. Hollis came in for a new axe-head. Smiled. Never seen it. Frightened me."], when: { flag: 'rite.grove' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["Springs are hot. Forge draws better too. Fire's happier. Can't explain it. Don't need to."], when: { flag: 'rite.hearth' }, once: true, priority: 6 },
    { text: ["Stone lantern. Garrick's. Went up to the Lodge. He was on the porch. Not talking. First time in thirty years.", "Sat with him. Didn't talk either. Good night. Best in a while.", "...Lower floors are open. Silver, gold. Moonsteel. Bring it. I'll make you something worth it."], when: { flag: 'rite.stone' }, once: true, priority: 6 },
    { text: ["Herd lantern. Bells on the High Shelf. Bram brought one down to be retuned.", "Gave it to Tobin. Not me. Right choice."], when: { flag: 'rite.herd' }, once: true, priority: 6 },
    { text: ["Craft lantern. Lune's crying on the bridge. Good crying.", "Tobin's with her. I'm here. Hrm. Go on, then. Go look."], when: { flag: 'rite.craft' }, once: true, priority: 6 },
    { text: ["Moon lantern. All nine. Yew rang the bell till her arms gave out. Tobin rang it after. Then me.", "First time I've rung a bell in twenty years. ...Hrm. It's a good sound. Always was."], when: { flag: 'rite.moon' }, once: true, priority: 7, emotion: 'happy' },
    { text: ["Lower floors open. Bring moonsteel. I'll show you a moonsteel edge. Quietest thing in this forge."], when: { flag: 'rite.stone', chance: 0.5 } },

    // ── Once: rare paragraphs ───────────────────────────────────────────────────────────────────────
    { text: ["Garrick's cave bear. I was there. Raccoon. Took his bread. He fell in the stream chasing it.", "...Don't tell him I told you. He likes the bear."], when: all(H(1), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Steel's like this. You heat it till it's soft enough to change and you hit it till it does. Then you stop.", "Most people don't know when to stop. Hitting or heating. That's the whole trade. ...Hrm. Long speech."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1, emotion: 'blush' },
    { text: ["Made a bell for Yew. Wedding. Hung it in the shrine.", "Cracked the year she took her vows. Not my bell. The old one.", "...Mine's in her room still. Small one. She rings it at night. I can hear it from the forge, if the wind's right."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Your grandmother. Every spring, I'd send up a new hoe-blade. 'Wrong order,' I'd say. Six years. She knew."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Tobin at six. Hammered a spoon into a bell. Rang it at supper.", "Yew laughed. I said 'Toy.' He stopped ringing it.", "{e:sad}Should've said 'Again.' Twenty years I've been trying to say 'again'."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Every Hask fixes the weather-cock crane once. My grandfather in seventy.", "Me in ninety. Tobin hasn't. He's waiting for a reason."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Fishing with Kesh. Three hours. Not a word.", "Then he caught a trout and looked at me. I nodded. Best talk I've had."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["I'm afraid he'll leave. Tobin. Lowland foundry. Big bells. I'd tell him go. I'd be lying. I'd tell him anyway."], when: all(H(7), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["When Yew left, I didn't speak for a month. Garrick talked for both of us. Never once about her. Good friend."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Hammer's my father's. Handle's mine. Third handle.", "Head's the same. That's how it goes. Head stays. Handle changes."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Ilka and I had a bet. Her wall or my gate, which lasts. Twenty years. Both still up. Nobody's won. Good bet."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Garrick sleeps with his lamp lit. I know. I check, nights, walking home. It's lit. I go home. That's all."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1 },

    // ── Choices ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["You sharpen your tools?"], when: { ...H(1), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Every week.", reply: ["Hrm. Good."], friendship: 20 },
      { text: "When they're dull.", reply: ["Too late, then. Before. Always before."], friendship: 10 },
      { text: "Never.", reply: ["{e:angry}Bring them. All of them. Now."], friendship: -5 },
    ] },
    { text: ["Steel's in the fire. What colour do you pull it at? For an edge."], when: { ...H(2), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Straw.", reply: ["{e:happy}Hrm. ...Hrm."], friendship: 30 },
      { text: "Blue.", reply: ["That's a spring. Bends. Doesn't cut. Watch again."], friendship: 10 },
      { text: "Red-hot.", reply: ["That's a mistake. Look closer. Steel tells you."], friendship: 5 },
    ] },
    { text: ["Boy's bells. Are they any good? Tell me straight."], when: { ...H(4), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "They're beautiful.", reply: ["{e:sad}...Yes. They are. Hrm. Thought so. Needed somebody else to say it."], friendship: 30 },
      { text: "Ask him yourself.", reply: ["{e:angry}Hrm. ...Hrm. You're right. Don't like it. You're right."], friendship: 25 },
    ] },
    { text: ["Kesh and me. Friday. Tarn. You coming?"], when: { ...H(4), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "I'll bring bait.", reply: ["Good. No talking."], friendship: 25 },
      { text: "Can I talk?", reply: ["No."], friendship: 10 },
    ] },
    { text: ["Should I give the boy the forge key? Now? Or wait?"], when: { ...H(7), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Now. And let him change it.", reply: ["{e:sad}Change it. Bells in the forge. ...Grandfather'd like that. I'll think on it. I have thought on it. Yes."], friendship: 30 },
      { text: "When you're ready.", reply: ["Never ready. That's the trouble with waiting for it. Hrm."], friendship: 15 },
    ] },
  ],
  gift: {
    love: [
      "{e:happy}{item}. ...Hrm. Good. Good. Thank you.",
      "{e:surprised}{item}. That's — where'd you — Hrm. Thank you. Means something.",
      "{e:happy}{item}! Hrm! ...That came out loud. Thank you.",
      "{e:happy}{item}. I'll use it. Every bit. That's how I say thank you. Also: thank you.",
    ],
    like: [
      "{item}. Good. Useful.",
      "Hrm. {item}. Thanks.",
      "{e:happy}{item}. That'll do. That'll do well.",
      "{item}. Put it on the bench. Thank you.",
    ],
    neutral: [
      "{item}. Hrm.",
      "{item}. ...Thanks.",
      "Hrm. {item}. I'll find a use.",
      "{item}. All right.",
    ],
    dislike: [
      "{e:sad}{item}. ...Why.",
      "{item}. Hrm. Tobin'll like it. Give it him.",
      "{e:sad}{item}. That's decorative. I don't do decorative.",
      "{item}. No. ...Thank you. No.",
    ],
    hate: [
      "{e:angry}{item}. Out.",
      "{e:angry}No. Not {item}. Not in my forge.",
      "{e:angry}{item}? Hrm. HRM.",
      "{e:angry}Take the {item}. Go. Come back tomorrow without it.",
    ],
    birthday: [
      "{e:surprised}Birthday. Who told — Tobin. Hrm.",
      "{e:blush}You remembered. ...Hrm. Thank you.",
      "{e:happy}Birthday gift. Fifty-odd years. Still strange. Good strange.",
      "{e:surprised}For me. Today. Hrm. ...Sit. Forge is warm.",
    ],
  },
};

export default def;
