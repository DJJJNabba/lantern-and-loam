/**
 * Berto Finch — talk lines. Owner: dialogue-b. Voice: docs/design/cast.md §Berto (declamatory, theatrical asides,
 * quotes from plays he wrote himself, dishes as drama; "my friend", "dear heart"; weeps at every good meal).
 * Teaches recipes and cooking through talk. The shop system adds the "Shop" choice; this is chatter only.
 * Priority ladder: see posy.ts header (0 general … 10 birthday).
 */
import type { Condition, DialogueDef } from '@/core/schema';
import { beats } from './_beats';

const ID = 'berto';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const all = (...c: Condition[]): Condition => ({ all: c });
const S = (season: 'spring' | 'summer' | 'autumn' | 'winter', chance?: number): Condition => (chance ? { season, chance } : { season });
const INN: Condition = { map: ['int.inn', 'steamrest'] };

const def: DialogueDef = {
  id: ID,
  intro: [
    "Ah! A face at the door! Enter, enter! Berto Finch, keeper of the Steamrest, late of the great lowland stages!",
    "{e:happy}You're the Lark's grandchild? Then sit! Your grandmother ate my soup every Long Night and called it 'adequate'.",
    "I chose to hear 'magnificent'. The kitchen is open, dear heart. The springs... the springs are resting.",
  ],
  lines: [
  ...beats('berto'),
    // ── Tier 0–2 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Enter! The broth simmers, the bread rises, and you, dear heart, are tonight's entire audience. Bravo to you."], when: T0, emotion: 'happy' },
    { text: ["Tonight's supper is a tragedy in three courses: soup, fish, and the moment the plates are empty."], when: T0 },
    { text: ["Cook, my friend! Food is energy, and energy is the hoe's best friend. A full farmer is a fast farmer."], when: T0 },
    { text: ["A recipe is a play. Ingredients are the cast. Heat is the director.", "The cook? The cook merely weeps in the wings."], when: T0 },
    { text: ["Every table here has a spare bowl. Oben's bowl. For the late guest. Sit at it if you're late. It's lucky."], when: T0 },
    { text: ["Steamrest eggs! Slow-cooked in a net bag in the spring. When there's a spring. For now, in a pot. Pretend."], when: all(T0, { notFlag: 'rite.hearth' }), emotion: 'sad' },
    { text: ["You must learn to cook. A kitchen in your farmhouse, my friend. Ilka builds them. Then come to me for recipes."], when: T0 },
    { text: ["'O, river, take my lantern, but leave me my supper!' — 'The Ferryman's Lament', act two. My own work. Modest."], when: H(0, 3), emotion: 'happy' },

    // ── Tier 3–5 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["Nine rooms, two guests, one cook. An inn this quiet is a stage between plays.", "I trim every lamp anyway. Somebody might come up the road tonight. Somebody always might."], when: T1, emotion: 'sad' },
    { text: ["I sweep the dry bath terrace every morning. Ten-thirty.", "For the day the water comes back. A stage must be ready."], when: T1 },
    { text: ["Thessaly comes on Tuesdays to call my fish stew a crime.", "I've started serving it with a little card beside the bowl. 'Exhibit A.'"], when: T1, emotion: 'happy' },
    { text: ["Maribel watches my hands on Wednesdays like a heron watches a pool.", "Good. Theft is the sincerest apprenticeship."], when: T1 },
    { text: ["Sorrel watched me fry a cedar cap and left without a word. Without a word!", "The cruellest review is silence. She knows it. She's a natural critic."], when: T1, emotion: 'happy' },
    { text: ["My uncle ran the baths forty years. Steam to the rafters. I was a boy. I thought clouds lived here. They did."], when: T1 },
    { text: ["Broth is patience. Bones, water, low fire, the whole morning. Hurry it and it sulks. Like an actor. Like me."], when: T1 },

    // ── Tier 6–8 ────────────────────────────────────────────────────────────────────────────────────
    { text: ["I am writing a play. About the terrace-builders. For Lanternfall.", "The whole village as cast. ...You'll be in it. Don't run."], when: T2, emotion: 'happy' },
    { text: ["Sometimes I'm afraid I'm ridiculous.", "A big man in a waistcoat shouting at soup. ...Then I taste the soup. It helps."], when: T2, emotion: 'sad' },
    { text: ["You eat like someone who's been hungry. Not starving.", "Just — far from a kitchen. I know the look. Sit. Second helping."], when: T2 },
    { text: ["Thessaly can price a trout from across the square. She priced me once.", "I won't say the figure. It was fair. ...It was generous."], when: T2, emotion: 'blush' },
    { text: ["Kesh brought the trout and said, 'Aunt says the stew's still a crime.' Eight words. A record.", "I've written them on the kitchen wall."], when: T2, emotion: 'happy' },
    { text: ["Garrick laughs at all my lines. Every time. In the right places.", "Do you know what that is to a man? An audience of one, forever."], when: T2 },

    // ── Tier 9–10 ───────────────────────────────────────────────────────────────────────────────────
    { text: ["I told them all the truth. In the curtain speech. And they stood.", "Not for the play. For the truth. I can't get over it."], when: T3, emotion: 'happy' },
    { text: ["No more acting, dear heart. Only cooking. And a little acting. On Thursdays. For the children. They insist."], when: T3, emotion: 'happy' },
    { text: ["You're the best guest this inn has ever had. And I've had a duke.", "He tipped badly and wept at the soup. So did you. You tipped well."], when: T3 },
    { text: ["When I go, bury me with a ladle. Not a joke. Write it down. Ladle, apron, one good line. You choose the line."], when: T3 },

    // ── Seasons ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Mistbloom! Spring greens, young radish, bamboo shoots from Whisperstalk.", "The first act of the year. Light. Hopeful."], when: S('spring') },
    { text: ["Fiddleheads, my friend. Blanch them, then butter. Never raw. A raw fiddlehead is a tragedy in one act."], when: S('spring') },
    { text: ["Bamboo shoots! Dig them young, boil them twice. The first water's bitter. Like the first review."], when: S('spring'), emotion: 'happy' },
    { text: ["Wild garlic in the woods. A handful in broth and the whole room changes key. Major to minor. Glorious."], when: S('spring') },
    { text: ["Snow peas! Snap one. Hear that? That's spring applauding."], when: S('spring'), emotion: 'happy' },
    { text: ["Highsun! Cold noodles, cucumber, ginger. Summer cooking is all restraint. I am bad at restraint. I try."], when: S('summer') },
    { text: ["Eggplant, peppers, corn! Grill them over cedar. Sauce of miso and honey. I've wept into this dish twice."], when: S('summer'), emotion: 'happy' },
    { text: ["Melon cooled in the river. Nature's dessert. Nature doesn't need me. A blow, but I'm recovering."], when: S('summer') },
    { text: ["Too hot to cook. I cook anyway. That's devotion, dear heart. Or heatstroke. Maren will decide."], when: S('summer'), emotion: 'happy' },
    { text: ["Summer storm at three. I close the shutters and rehearse the thunder scene. The weather provides effects free."], when: S('summer'), emotion: 'happy' },
    { text: ["Lanternfall! Chestnuts, squash, sweet potato, mushrooms.", "The grand third act of the year. Everything rich and golden."], when: S('autumn') },
    { text: ["Oben's pot. Root vegetables, honey glaze, chestnuts. Slow. All afternoon. Serve it to a crowd. Never alone."], when: S('autumn') },
    { text: ["Persimmons. Hang them on a string, let them dry and sugar.", "In a month, the finest sweet on the mountain. Patience."], when: S('autumn') },
    { text: ["The play! Lanternfall approaches. My cast has learned no lines. Pim has learned everyone's lines. Wrong ones."], when: { season: 'autumn', day: [1, 27], chance: 0.25 }, priority: 1, emotion: 'happy' },
    { text: ["Mushroom season. Sorrel and I are at war.", "I shall cook her cedar cap so well she'll have to admit it. She won't."], when: S('autumn') },
    { text: ["Stillsnow. Soup season. Long Night soup: nine ingredients, one from each Warden's domain.", "Every family's is different."], when: S('winter') },
    { text: ["I shovel the bath terrace at half six. Snow on a stage is a disgrace. Even an empty stage."], when: S('winter') },
    { text: ["Ginger soup. Sweet. Hot. Hand it to someone coming in from the cold and watch their face. Best scene in theatre."], when: S('winter') },
    { text: ["Butter tea from the High Shelf. Strong, salty, rich. A drink that is also a coat. I approve."], when: S('winter') },
    { text: ["Winter's slow at the inn. I write. Act three is giving trouble. The hero won't stop crying. I identify."], when: S('winter'), emotion: 'happy' },

    // ── Weather ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Rain! The sky weeps! So shall I, into the onions. Efficient."], when: { weather: 'rain', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Rain. I write at table three and rehearse on the little stage. If you hear shouting, it's art."], when: { weather: ['rain', 'storm'], chance: 0.35 }, priority: 3 },
    { text: ["A storm! Thunder over Steamrest! Every great play has a storm in act two. Ours is early. Sit. Soup."], when: { weather: 'storm', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Mist lying in the dry pools. From the door it looks like steam come back.", "Every time, my heart jumps. Every time, no. Still. I sweep."], when: { weather: 'mist', notFlag: 'rite.hearth', chance: 0.35 }, priority: 3, emotion: 'sad' },
    { text: ["Mist and steam together over the pools. You can't tell where the mountain stops and the bath begins. Heaven."], when: { weather: 'mist', flag: 'rite.hearth', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["In mist the old folk say speak softly. I can't.", "My voice was trained for the back row. The back row is in Ostry."], when: { weather: 'mist', chance: 0.35 }, priority: 3, emotion: 'happy' },
    { text: ["Snow! Steamrest in snow is a painted backdrop.", "Every rock a cushion. Come in, come in, shake it off. On the mat."], when: { weather: 'snow', chance: 0.35 }, priority: 3 },
    { text: ["Wind! It's playing the shutters like a drum. I've written it into act one. The wind gets the best entrance."], when: { weather: 'wind', chance: 0.35 }, priority: 3 },

    // ── Time and place: the inn ─────────────────────────────────────────────────────────────────────
    { text: ["Breakfast is served! Rice porridge, pickles, an egg, a little fish. The overture. Eat it all; the day is long."], when: { time: [360, 600], chance: 0.25 }, priority: 1 },
    { text: ["Seven o'clock. Performance in the dining room. Tonight: a one-man scene. The man is me. Sit near the front."], when: { time: [1080, 1260], chance: 0.25 }, priority: 1, emotion: 'happy' },
    { text: ["Recipes for sale at the counter, dear heart.", "Each one a little play you can perform at home. I take no royalties."], when: { ...INN, chance: 0.15 }, priority: 2 },
    { text: ["Cooked food mends a tired farmer better than raw.", "A bowl of noodles does what three radishes can't. Science! Drama!"], when: { ...INN, chance: 0.15 }, priority: 2 },
    { text: ["Salt early in a broth, sugar late in a glaze. Ginger at the start, scallion at the end. Write it on your hand."], when: { ...INN, chance: 0.15 }, priority: 2 },
    { text: ["This terrace. My uncle's baths. Ten pools in black rock.", "Dry as a bad review. I sweep it daily. Faith is a broom."], when: { map: 'steamrest', notFlag: 'rite.hearth', chance: 0.15 }, priority: 2, emotion: 'sad' },
    { text: ["Twenty minutes in the hot pool, then out, then tea.", "Maren's orders. I enforce them. With a towel. Dramatically."], when: { map: 'steamrest', flag: 'rite.hearth', chance: 0.15 }, priority: 2, emotion: 'happy' },
    { text: ["Monday. Market in the village!", "I haggle with Thessaly, buy forty eggs, then sit on a noodle stool and judge Maribel."], when: { dayOfWeek: 0, chance: 0.3 }, priority: 2, emotion: 'happy' },
    { text: ["Wednesday. Maribel's lesson. Today: the patience of broth. She has none. Neither did I. Nobody's born with it."], when: { dayOfWeek: 2, chance: 0.3 }, priority: 2 },
    { text: ["Thessaly comes tonight at half six to tell me my stew is a crime. I make it worse on purpose. For the scene."], when: { dayOfWeek: [1, 5], chance: 0.3 }, priority: 2, emotion: 'blush' },

    // ── Festivals ───────────────────────────────────────────────────────────────────────────────────
    { text: ["First Flush tomorrow! Tea-smoked eggs. I've been smoking since dawn.", "The eggs, dear heart. Not me. I've given up."], when: { season: 'spring', day: 12 }, priority: 8, emotion: 'happy' },
    { text: ["A flag on every stem! Tea-leaf rice! Green tea dumplings!", "Ysolde will pretend not to eat them. Watch her pockets."], when: { season: 'spring', day: 13 }, priority: 9, emotion: 'happy' },
    { text: ["The Viewing tomorrow. Mistblossom dumplings, pink as a blush.", "I'll bring two hundred. I'll weep at the petals. Be warned."], when: { season: 'spring', day: 25 }, priority: 8 },
    { text: ["She's breathing pink! Silence at noon. I can do it. I have done it. Twice. ...Don't watch me, I'll laugh."], when: { season: 'spring', day: 26 }, priority: 9, emotion: 'happy' },
    { text: ["Paddy Splash tomorrow. Cold noodles for sixty. Watermelon in the river.", "I'll cook and Maribel will serve. Rivals in harmony."], when: { season: 'summer', day: 10 }, priority: 8 },
    { text: ["Feet in! Back bent! Rows straight! I'm in the shade with the noodles.", "That's my role. A supporting one. A vital one."], when: { season: 'summer', day: 11 }, priority: 9, emotion: 'happy' },
    { text: ["The Vigil tomorrow. Nothing hot. Sweet rice cakes in leaf parcels.", "I'll pack them. I'll walk. Quietly. I can be quiet."], when: { season: 'summer', day: 26 }, priority: 8 },
    { text: ["Walk soft. ...I can't count. I keep crying. Fireflies, dear heart.", "Little lamps for the dead. Who wrote that? Not me. I wish."], when: { season: 'summer', day: 27 }, priority: 9, emotion: 'sad' },
    { text: ["Harvest Table tomorrow! I cook the centrepiece. Oben's pot, three cauldrons.", "And I judge. Kindly. Every dish. Always kindly."], when: { season: 'autumn', day: 13 }, priority: 8, emotion: 'happy' },
    { text: ["For Oben, first! Then for everyone! I've tasted forty dishes and cried at thirty-one. A record. Bring yours."], when: { season: 'autumn', day: 14 }, priority: 9, emotion: 'happy' },
    { text: ["Tomorrow! Lanternfall! And my play! The cast is the whole village.", "Pim is a Warden. Dorian is a different Warden. Pray."], when: { season: 'autumn', day: 27 }, priority: 8, emotion: 'happy' },
    { text: ["Tonight, after the river. My play. My terrible play. Sit in the front, dear heart. I need one face I know."], when: { season: 'autumn', day: 28 }, priority: 9, emotion: 'sad' },
    { text: ["Steam and Snow tomorrow! I host. Theatrically.", "Spring-cooked eggs, ginger soup, and a toast I've rehearsed for weeks."], when: { season: 'winter', day: 11 }, priority: 8, emotion: 'happy' },
    { text: ["Steam and snow! In you go! And if the pools are cold, in you go anyway. Briefly. Bravely. Then soup."], when: { season: 'winter', day: 12 }, priority: 9, emotion: 'happy' },
    { text: ["Long Night tomorrow. Nine-ingredient soup. My uncle's. I make it once a year. It makes me feel twelve."], when: { season: 'winter', day: 27 }, priority: 8 },
    { text: ["Light kept, dear heart. Sit at Oben's bowl tonight.", "You're never late here. You just arrive when the soup is ready."], when: { season: 'winter', day: 28 }, priority: 9 },

    // ── Birthday ────────────────────────────────────────────────────────────────────────────────────
    { text: ["My birthday! Forty-seven! A soliloquy: 'Another year, another soup, and still the ladle trembles.'", "...Thank you. Thank you. Too kind."], when: { season: 'spring', day: 22 }, priority: 10, emotion: 'happy' },

    // ── The village ─────────────────────────────────────────────────────────────────────────────────
    { text: ["Thessaly Orlo is the finest critic on the mountain.", "Cruel, exact, always right. I cook for her the way I'd act for a queen."], emotion: 'blush' },
    { text: ["Maribel salts like her mother counts change. Quick, exact, a pinch too much.", "In five years she'll pass me. I'll be in the front row, clapping."] },
    { text: ["Sorrel brought me a mushroom and said, 'Don't.' Just that.", "'Don't.' I didn't. I've never been so obedient. It was delicious."], emotion: 'happy' },
    { text: ["Kesh brings the fish. Two trout, never three. When I ask for three he looks at the lake like it's my fault."] },
    { text: ["Garrick is the best audience in the world. He gasps at the twist. He knows the twist. He wrote half of it."], emotion: 'happy' },
    { text: ["Odessa sells me forty eggs and a look. I pay for the eggs. The look is free. It's worth more."] },
    { text: ["Dorian came for supper and apologised to the fish.", "I've cast him as a Warden in the play. He's terrified. He's perfect."], emotion: 'happy' },
    { text: ["Posy Wick brings the same pickles to Harvest Table every year.", "I praise them every year. They are honest pickles."], emotion: 'happy' },
    { text: ["Bram sings to his goats. I've heard him from the terrace.", "A natural baritone. Wasted on goats. The goats disagree."] },
    { text: ["Ysolde Crane once called my oolong 'a confession of weakness'. I've had it embroidered on a cushion."], emotion: 'happy' },

    // ── Lanterns ────────────────────────────────────────────────────────────────────────────────────
    { text: ["The Loam lantern! Glasshouse vegetables in winter!", "A cook's prayer, answered! I may faint. Catch me if I faint."], when: { flag: 'rite.loam' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["The Leaf! Ysolde ordered tea-smoked duck from me to celebrate.", "Ysolde! Celebrating! I wrote the date on the kitchen wall."], when: { flag: 'rite.leaf' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["The Stream! Fish in the river, fish in the tarn.", "Thessaly came in with a basket and said, 'Now you've no excuse.' Bliss."], when: { flag: 'rite.stream' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["The Grove is lit and mushrooms are back.", "Sorrel came in, put a basket of cedar caps on the counter and left. No words. A truce?"], when: { flag: 'rite.grove' }, once: true, priority: 6 },
    { text: ["{player}. The springs.", "{e:sad}I was sweeping. Ten-thirty. And the stone got warm under the broom. Then wet. Then it steamed.", "{e:happy}I sat down in the middle of the terrace in my good waistcoat and cried till noon. My uncle's baths. Thank you."], when: { flag: 'rite.hearth' }, once: true, priority: 7, emotion: 'surprised' },
    { text: ["Bathhouse is open! Towels by the door, soap by the pool, Wren's tea after.", "Twenty minutes, then out. In you go!"], when: { flag: 'rite.hearth', chance: 0.4 }, emotion: 'happy' },
    { text: ["The Stone lantern! Garrick soaked his knee and told a story so long the water went cold. Not possible. He did it."], when: { flag: 'rite.stone' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["The Herd! Fresh cream from the High Shelf! Butter! Cheese! I'm rewriting the menu. I'm rewriting my life."], when: { flag: 'rite.herd' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["The Night Market! Stalls! Lanterns! I'll run a soup stall. Small. Modest. Lit like a stage. People will weep."], when: { flag: 'rite.craft' }, once: true, priority: 6, emotion: 'happy' },
    { text: ["The ninth lantern. The last act. I watched from the terrace.", "Every light on the mountain, and steam rising through them.", "{e:sad}No line I ever wrote is that good. I'm going to stop trying to beat it. I'm going to cook supper."], when: { flag: 'rite.moon' }, once: true, priority: 7, emotion: 'sad' },

    // ── Once: confidences and stories ───────────────────────────────────────────────────────────────
    { text: ["A secret, dear heart. I went on stage exactly once. The lead swallowed a fly in act one.", "I finished the night for him. I've been finishing it ever since, in a way."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Truth? I was never famous. Stagehand. Twenty years moving painted trees.", "I know every play by heart. From behind.", "{e:sad}Don't tell Thessaly. ...No. Tell her. I'm tired of acting. She'll laugh. Her laugh is my favourite sound."], when: all(H(8), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["My uncle left me the inn. And a letter. 'Keep the bowl out.' That's all.", "Oben's bowl. I've never once put it away."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["Your grandmother came every Long Night for soup. Same seat.", "Ate it all. Said 'adequate'. Left a chime under the bowl.", "{e:sad}Last winter I put the bowl out at her seat. Nobody sat in it. Nobody needed telling."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["The terrace-builders' play. Act one: they climb. Act two: they bargain.", "Act three: they leave. Act four... I haven't written four.", "{e:happy}I think you're writing it. On a farm. With a hoe. Keep going. I'll steal it later."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Once, in Ostry, I cooked for a duke backstage.", "He thought I was the chef. I let him. He wept at the soup. So did I."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["Thessaly and I had supper once, alone. Fish stew. Mine.", "She ate it all and said 'still a crime'. Then 'again Saturday'."], when: all(H(6), { chance: 0.09 }), once: true, priority: 1, emotion: 'blush' },
    { text: ["Kesh's nine words, last Tuesday: 'Fish. Fresh. Aunt says you're a fool. She smiled.' I've framed them."], when: all(H(3), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["I cry at every festival. Maren says it isn't medical. I asked.", "It's just a man and a lot of feelings and not enough stage."], when: all(H(2), { chance: 0.09 }), once: true, priority: 1 },
    { text: ["My secret recipe for broth: start the night before.", "Talk to it. Tell it it's beautiful. Salt. That's the recipe."], when: all(H(1), { chance: 0.09 }), once: true, priority: 1, emotion: 'happy' },
    { text: ["The inn has nine rooms. Two have guests in a good month. I air all nine every morning. Somebody might come."], when: all(H(4), { chance: 0.09 }), once: true, priority: 1, emotion: 'sad' },
    { text: ["Maribel asked me once if I was happy here.", "I said 'dear heart, I'm an innkeeper with an empty inn'. She said 'that's not an answer'.", "She was right. The answer's yes. I didn't know it till she asked."], when: all(H(5), { chance: 0.09 }), once: true, priority: 1 },

    // ── Choices ─────────────────────────────────────────────────────────────────────────────────────
    { text: ["Quick, dear heart: the soup is ready and so is my monologue. Which first?"], when: { ...H(1), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Story first.", reply: ["{e:happy}A connoisseur! Pull up a stool. It was a night not unlike this one..."], friendship: 20 },
      { text: "Soup, please.", reply: ["Wise. The story keeps. The soup does not."], friendship: 15 },
      { text: "Both at once.", reply: ["{e:happy}Ha! Dinner theatre! You're my kind of audience. Spoon in one hand, gasp in the other."], friendship: 25 },
    ] },
    { text: ["Be honest. My fish stew. Crime or mystery?"], when: { ...H(3), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "A mystery. Delicious.", reply: ["{e:happy}Vindicated! I'm telling Thessaly. She'll call you a co-conspirator. Wear it proudly."], friendship: 20 },
      { text: "A bit of a crime.", reply: ["{e:sad}Betrayed! By a farmer! ...She'll be thrilled. You've given her ammunition. Go on, tell her."], friendship: 15 },
    ] },
    { text: ["My play needs a Warden. Will you take a part? It's one line. Possibly two. Possibly a dance."], when: { ...H(4), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "I'll do it.", reply: ["{e:happy}A star! Your line: 'The light is kept.' Say it like you mean it. You do mean it."], friendship: 30 },
      { text: "Only if there's no dance.", reply: ["There's always a dance. A small one. A wiggle. We'll negotiate."], friendship: 20 },
      { text: "I'll sit in the front row.", reply: ["The most important role. The face I'll look for. Done."], friendship: 20 },
    ] },
    { text: ["Sorrel and I. Mushrooms. Should I ask her to teach me? It would be an admission of defeat."], when: { ...H(5), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "Ask. It's not defeat.", reply: ["{e:sad}Not defeat. A second act. ...I'll ask. If she says 'acceptable' I shall need a chair."], friendship: 30 },
      { text: "Keep fighting.", reply: ["{e:happy}Yes! Rivals to the end! ...Though the end's getting closer and the mushrooms keep dying."], friendship: 10 },
    ] },
    { text: ["Should I tell Thessaly how I feel? I've rehearsed. Forty times. In the bath. The dry one."], when: { ...H(7), chance: 0.1 }, once: true, priority: 1, choices: [
      { text: "No rehearsal. Just say it.", reply: ["{e:blush}Unscripted. Terrifying. ...Saturday. She comes Saturday. Pray for me."], friendship: 30 },
      { text: "Cook her a good fish stew.", reply: ["{e:happy}A grand gesture! Impossible! I'll need weeks. I'll need Kesh. I'll need a miracle."], friendship: 20 },
    ] },
  ],
  gift: {
    love: [
      "{e:happy}{item}! Oh! Oh, dear heart. I'm going to weep. I'm weeping. Hand me a napkin. Thank you.",
      "{e:surprised}{item}? For me? A gift fit for the final act! Bravo! Encore! Thank you!",
      "{e:happy}{item}. I'll build a whole supper around it. A whole season! You'll be the guest of honour.",
      "{e:happy}Oh, {item}! You know me. You truly know me. Few do. Most think I'm just loud.",
    ],
    like: [
      "{e:happy}{item}! Lovely! Into the kitchen it goes, to play its part.",
      "{item}. Thank you, my friend. A fine supporting role.",
      "{e:happy}Ah, {item}! I can do something with this. Something with sauce.",
      "{item}! Generous! You'll taste it at supper, transformed.",
    ],
    neutral: [
      "{item}. Thank you, dear heart. Every prop has its scene.",
      "Ah. {item}. I'll find a role for it. A small one.",
      "{item}. Hm! An unusual casting choice. Thank you.",
      "Thank you for the {item}. Into the wings it goes.",
    ],
    dislike: [
      "{e:sad}{item}. Dear heart. This is an inn, not a quarry.",
      "{item}. Hm. Not every ingredient is born for the stage.",
      "{e:sad}...{item}. I'll smile. I'm an actor. Watch me smile.",
      "{item}. I'll put it somewhere the guests won't see.",
    ],
    hate: [
      "{e:angry}{item}! A cruel review! A cruel, cruel review! Take it away!",
      "{e:angry}No. No! Not {item}. Not in my kitchen. Exit, stage left. Now.",
      "{e:angry}{item}? Is this criticism? It's criticism disguised as a gift. I know the form.",
      "{e:angry}{item}! Thessaly put you up to this. I'd know her hand anywhere.",
    ],
    birthday: [
      "{e:surprised}My birthday! You remembered! Strike up the band! We have no band! Strike up the kettle!",
      "{e:happy}A birthday gift! I'll weep. You knew I'd weep. Here I go.",
      "{e:happy}For me? On my day? Dear heart. This is better than applause. Nearly. No. Better.",
      "{e:surprised}You knew! Garrick told you. He tells everyone. He's my best audience and my worst secret-keeper.",
    ],
  },
};

export default def;
