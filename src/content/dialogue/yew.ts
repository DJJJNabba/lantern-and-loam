/**
 * Sister Yew — keeper of the Lantern Shrine. Owner: dialogue-c.
 * Voice: calm, slow, gentle questions, then sudden bluntness. Chess metaphors, all of them wrong. Never preaches;
 * answers a question with a smaller, better question. Has heard nothing in twenty years of prayer — until the first
 * lantern is relit. Lost 211 times to Oriel (Tuesdays); loses to her son Tobin on Fridays. Keeps Sable's secret:
 * never names Corra before `story.corra.unmasked` (the Mist Sister storyline flag, cast.md storyline 5).
 * Priorities: 0 everyday · 1 weather and one-time confidences · 2 one-time choices · 3 a lantern's own news · 4 the first whisper · 5 festival · 6 birthday.
 */
import type { Condition, DialogueDef, DialogueLine } from '@/core/schema';
import type { Season, Weather } from '@/core/types';
import { beats } from './_beats';

const ID = 'yew';
const H = (min: number, max = 10): Condition => ({ hearts: { npc: ID, min, max } });
const T0 = H(0, 2), T1 = H(3, 5), T2 = H(6, 8), T3 = H(9, 10);
const S = (season: Season): Condition => ({ season });
const W = (...weather: Weather[]): Condition => ({ weather });
const D = (season: Season, day: number): Condition => ({ season, day });
const R = (rite: string): Condition => ({ flag: `rite.${rite}` });
const RITES = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft', 'moon'];
const ANY_LIT: Condition = { any: RITES.map(R) };
const NONE_LIT: Condition = { notFlag: RITES.map((r) => `rite.${r}`) };
const UNMASKED = 'story.corra.unmasked';

const lines: DialogueLine[] = [
  ...beats('yew'),
  // ── Bonds 0–2 ───────────────────────────────────────────────────────────────
  { text: ["Good morning. You've come up a lot of steps. Did you count them? Most people stop at forty."], when: T0 },
  { text: ["Sit, if you like. The step is cold. Cold is honest. Warm steps are always hiding something."], when: T0 },
  { text: ["You look like your grandmother when you frown at a lantern.", "She frowned at them like a knight looks at a bishop."], when: T0 },
  { text: ["Every morning I sweep the steps. By noon the leaves are back. Neither of us minds."], when: T0 },
  { text: ["You want to ask what the shrine is for. Ask something smaller. What is the broom for?", "...Yes. Start there."], when: T0 },
  { text: ["The bell rings three times at dusk. Once for the day, once for the dark. The third is for whoever needs it."], when: T0 },

  // ── Bonds 3–5 ───────────────────────────────────────────────────────────────
  { text: ["I play chess like I light candles. All at once, then I see what's left."], when: T1, emotion: 'happy' },
  { text: ["Twenty years of listening in that hall, and the hall has said nothing back.", "I keep listening. Some days that's faith. Some days it's only good manners."], when: T1, emotion: 'sad' },
  { text: ["Hale leaves charcoal at the gate every winter and goes before I can thank him.", "I leave the gate open. That's my thank you."], when: T1 },
  { text: ["My son laughs like a dropped tray of bells. I didn't teach him that. I'd have liked to."], when: T1 },
  { text: ["People bring me their worries like sacks of rice.", "I don't carry them. I help them find somewhere to set them down."], when: T1 },

  // ── Bonds 6–8 ───────────────────────────────────────────────────────────────
  { text: ["Sit here. Don't close your eyes. Watch the broom lean on the wall.", "...That's all. That's the whole practice. Most people never notice they already know it."], when: T2 },
  { text: ["Sometimes I wonder if I took my vows for the mountain or to get away from my own kitchen.", "Both, probably. The mountain doesn't seem to mind."], when: T2, emotion: 'sad' },
  { text: ["The mist-reader asks nothing of me and I ask nothing of her. Five years. It's the best friendship I have."], when: T2 },
  { text: ["I know who sits beside me on mist days. I've known a long time.", "It isn't mine to say. Some secrets are lanterns. You carry them; you don't open them."], when: { ...T2, notFlag: UNMASKED } },
  { text: ["Tobin's casting a bell for the shrine. If it cracks, it cracks.", "I'll ring it anyway. I've rung a cracked one for twenty years."], when: T2 },

  // ── Bonds 9–10 ──────────────────────────────────────────────────────────────
  { text: ["You've changed the sound of this place. The silence used to be empty. Now it's only quiet."], when: T3 },
  { text: ["I was afraid my calling was selfishness in a robe. I'm still a little afraid.", "But you came, and the lanterns came, and I was here for it. That's something."], when: T3 },
  { text: ["Come on a Friday. Watch Tobin beat me. He does a little dance when he wins. I live for the dance."], when: T3, emotion: 'happy' },
  { text: ["When I'm old, older, sweep these steps for me now and then. Badly. I'll know it's you."], when: T3, emotion: 'blush' },

  // ── The sky reading (her forecast at the crane, 06:40–08:00) ────────────────
  { text: ["Crane faces the Pass. Clouds like a heron's back. Rain by evening, or a very damp sort of sunshine."], when: { map: 'kettlewick', time: [400, 480] } },
  { text: ["Tomorrow's weather goes on the board at eight. I'm right more often than the board deserves."], when: { map: 'kettlewick', time: [400, 540] } },
  { text: ["'If the crane faces the Pass, bring your washing in.' I've no washing. I bring it in anyway. Solidarity."], when: { map: 'kettlewick', time: [400, 540] } },
  { text: ["Mist on the Tarn, rain by the noon gong. That one's never failed me. Don't test it. I'd hate to lose another."], when: { map: 'kettlewick', time: [400, 540] } },

  // ── Lanterns and offerings (hints) ──────────────────────────────────────────
  { text: ["Each great lantern has an offering stone beside it. Open the stone and it tells you what it's missing."], when: H(0) },
  { text: ["You needn't bring a whole offering at once. The stone keeps what you give. It's patient. Be patient back."], when: H(1) },
  { text: ["Anyone's hands may give to a lantern. Your friends', your neighbours'. The Wardens never asked whose."], when: H(2) },
  { text: ["The ninth lantern waits for the other eight. Like the last piece on the board. Or the first. I can never tell."], when: H(2) },
  { text: ["The little lanterns round the crane are the village's witnesses. When a great one wakes, its witness kindles."], when: H(0) },

  // ── Seasons ─────────────────────────────────────────────────────────────────
  { text: ["The Shrine plum is first to flower every spring. It doesn't ask permission. I admire that in a tree."], when: S('spring') },
  { text: ["Spring frosts. Cover what's tender at night. Even Brumble couldn't hurry a frost, and he never tried."], when: S('spring') },
  { text: ["The mistblossom only opens after a mist night. Like a person who needs to have cried first."], when: S('spring') },
  { text: ["Pilgrims used to come up in spring. Now it's you, and the frogs. Both welcome."], when: S('spring') },
  { text: ["Summer storms at three. I sit in the hall doorway and count between flash and thunder. It's a kind of prayer."], when: S('summer') },
  { text: ["The cicadas in Whisperstalk could drown out a choir. We haven't a choir. They do the job."], when: S('summer') },
  { text: ["Summer's long. Let it be long. Don't hurry it toward autumn. You'll want it back by winter."], when: S('summer') },
  { text: ["Fireflies in the paddies. The old ones say they're the summer's dead, keeping an eye on us.", "I hope they're comfortable."], when: S('summer') },
  { text: ["Autumn's the clear season. You can see the lowlands from the gate.", "I look, then I look at the lanterns instead."], when: S('autumn') },
  { text: ["Maples on the Green Step go red all at once, like a room when someone says something kind."], when: S('autumn') },
  { text: ["The shrine broom has the most work in autumn. It's never complained. It's a better servant than I am."], when: S('autumn') },
  { text: ["Pickling season. Posy's jars line her shelf like a row of very orderly novices.", "I mean that as a compliment to the jars."], when: S('autumn') },
  { text: ["Winter. The steps are ice by morning. I sweep salt instead of leaves. The mountain changes my chores for me."], when: S('winter') },
  { text: ["I stop at the forge on snow mornings. Hale says nothing. I say nothing. It's the warmest nothing I know."], when: S('winter') },
  { text: ["Stillsnow's quiet suits the hall. Even the candles burn slower. As if they're listening too."], when: S('winter') },
  { text: ["Short days. More candles. More names to say at the Long Night. I practise them while I sweep."], when: S('winter'), emotion: 'sad' },

  { text: ["Mistbloom rain washes the inscription wall. For one day every word shows. Then the moss remembers."], when: S('spring') },
  { text: ["Summer evenings the altar candles burn fast. I light them later. I feel guilty. The candles don't."], when: S('summer') },
  { text: ["Lanternfall's when I mend the shrine lanterns.", "Paper, paste, a steady hand. Mine shakes. I leave a gap for Vesper."], when: S('autumn') },
  { text: ["First snow, the shrine goes quiet as a held breath.", "Even I stop humming. I didn't know I hummed until I stopped."], when: S('winter') },
  // ── Weather ─────────────────────────────────────────────────────────────────
  { text: ["Rain. The hall's roof sings in four places. I've put bowls under three. The fourth I leave for the music."], when: W('rain'), priority: 1 },
  { text: ["Storm on the mountain. Don't shelter under the big cedar by the stream.", "It drops limbs like a sleepy chess player drops pawns."], when: W('storm'), priority: 1 },
  { text: ["Mist. Never sweep it out of a house. You'd be sweeping out the Grandmother's breath. Very rude."], when: W('mist'), priority: 1 },
  { text: ["Someone sits beside me on mist mornings. We don't speak much. She disagrees with me beautifully."], when: W('mist'), priority: 1 },
  { text: ["Snow on the shrine roof. I've never once cleared it in time. The roof and I have an understanding."], when: W('snow'), priority: 1 },
  { text: ["Wind. The bell rings itself on days like this. I let it. It has things to say too."], when: W('wind'), priority: 1 },

  // ── Places ──────────────────────────────────────────────────────────────────
  { text: ["The inscription wall. Dorian copies it even in rain, under an umbrella the size of a cart.", "Devotion takes many shapes. His is damp."], when: { map: 'shrine_ruins', time: [900, 1080] } },
  { text: ["Altar candles at half past six. One for each lantern. I light the dark ones too. Habit, or hope. Same match."], when: { map: 'int.shrine_hall' } },
  { text: ["The stone table. Tobin will be here at one. I've already planned my first sacrifice. Possibly the board."], when: { map: 'shrine_ruins', dayOfWeek: 4 } },
  { text: ["Oriel is thinking. He's been thinking for eleven minutes. I've been losing for twelve."], when: { map: 'int.elder_hall' } },
  { text: ["The little roadside shrine. Travellers used to leave a pebble and a wish.", "Now it's mostly Fen, leaving a sweet for Butter."], when: { map: 'terrace_road' } },
  { text: ["Posy pours, I drink, and we disagree about everything except your grandmother. On her we're a choir."], when: { map: 'int.wick_cottage' } },
  { text: ["Hale's forge. Don't tell him I said it's the warmest room on the mountain. He'd have to stop being modest."], when: { map: 'int.smithy' } },

  // ── Festivals ───────────────────────────────────────────────────────────────
  { text: ["First Flush tomorrow. Ysolde will put the first bud out for Pekoe at dawn.", "I'll be there to see she doesn't nibble it."], when: D('spring', 12), priority: 5 },
  { text: ["First to Pekoe. Pour your first cup on the ground today. Even if it's honest tea. Especially then."], when: D('spring', 13), priority: 5 },
  { text: ["The Viewing's tomorrow. Everyone's name goes in my bowl.", "I shake it with great ceremony. It's the same bowl as for rice."], when: D('spring', 25), priority: 5 },
  { text: ["At noon we stop and watch the petals fall. Letting the mountain speak. Listen with me?"], when: D('spring', 26), priority: 5 },
  { text: ["Paddy Splash. Oriel gets splashed every year.", "I've never once intervened. I'm a terrible friend and a good witness."], when: D('summer', 11), priority: 5, emotion: 'happy' },
  { text: ["The Vigil's tomorrow. I'll be at Oldbridge saying names, for anyone who wants a name said.", "Bring me one, if you have one."], when: D('summer', 26), priority: 5 },
  { text: ["Walk soft tonight. If you've a name you'd like said, whisper it to me at the bridge. I'll say it properly."], when: D('summer', 27), priority: 5 },
  { text: ["For Oben, first. That's the whole prayer at Harvest Table. Then you eat. I'm very good at the second part."], when: D('autumn', 14), priority: 5 },
  { text: ["Tomorrow I bless the river. I tell it to be gentle with the lanterns.", "It mostly listens. Rivers are better than people at that."], when: D('autumn', 27), priority: 5 },
  { text: ["Carry it down. Tell them we're here. ...You'd be surprised how much a river can carry for one night."], when: D('autumn', 28), priority: 5 },
  { text: ["The Steam and Snow Fair. I judge nothing and eat a spring egg. It's my favourite festival duty."], when: D('winter', 12), priority: 5 },
  { text: ["Tomorrow I light the brazier, and everyone carries a flame down the Hundred Steps.", "I'm always afraid it won't catch."], when: D('winter', 27), priority: 5 },
  { text: ["Light kept. Light kept. We'll say it together at the end tonight. Practise it with me now."], when: { ...D('winter', 28), ...NONE_LIT }, priority: 5 },
  { text: ["This Long Night the great lanterns are burning too. I'll light the brazier with shaking hands. Let them shake."], when: { ...D('winter', 28), ...ANY_LIT }, priority: 5, emotion: 'happy' },
  { text: ["It's my birthday. Hale used to give me a chess piece every year. I lost every one of them.", "{e:happy}...This year Tobin's carving one. I've promised to lose it gently."], when: D('winter', 15), priority: 6 },

  // ── The lanterns ────────────────────────────────────────────────────────────
  { text: ["{e:surprised}I heard it.", "Twenty years, and this morning in the hall, a voice in my chest. It said thank you.", "{e:happy}It wasn't meant for me. It was meant for you. I was only near enough to hear. That's plenty."], when: ANY_LIT, once: true, priority: 4 },
  { text: ["Brumble's awake. The shrine steps smelled of turned earth this morning. I didn't sweep. I wanted to keep it."], when: R('loam'), once: true, priority: 3 },
  { text: ["Pekoe took the offering cup off my altar and returned it rinsed.", "With a leaf in it. I've never been so politely corrected."], when: R('leaf'), once: true, priority: 3, emotion: 'happy' },
  { text: ["Sill's lantern burns on the Lip. The middle of the river is open again.", "Leave it open. That was always the courtesy."], when: R('stream'), once: true, priority: 3 },
  { text: ["Russet's paths are lit. Take one of three, in the woods.", "And walk the paths in mist once a season, or they forget you."], when: R('grove'), once: true, priority: 3 },
  { text: ["Oben's springs are steaming. Set a spare bowl at your table. Someone late will need it. Oben never eats alone."], when: R('hearth'), once: true, priority: 3 },
  { text: ["Dolm's awake under us. The shrine floor hummed. Leave a stone for every stone you take, down there. He counts."], when: R('stone'), once: true, priority: 3 },
  { text: ["Tuft rang the bell on the Knuckle.", "Hang a bell on every lead animal, so Tuft can count them by ear. Bram knows."], when: R('herd'), once: true, priority: 3 },
  { text: ["Vesper loves a crooked lantern. Leave one stroke unfinished on whatever you make. So it can keep growing."], when: R('craft'), once: true, priority: 3 },
  { text: ["Hush. You went all the way up. You brought the light back to the top of her.", "{e:sad}I've said your grandmother's name every night since spring. Tonight I'll say yours after it."], when: R('moon'), once: true, priority: 3 },
  { text: ["The hall talks now, a little. Not words. A warmth on the left side of the altar. I keep the candle there lit."], when: { ...ANY_LIT, ...H(3) } },
  { text: ["Before, I prayed into a dark room. Now I pray into a room where someone has turned over in their sleep."], when: { any: [R('stream'), R('grove'), R('hearth'), R('stone')] } },
  { text: ["She came to tea. Corra. Without the mask. She drank it left-handed, like always. I didn't say 'like always'."], when: { flag: UNMASKED } },

  // ── The village ─────────────────────────────────────────────────────────────
  { text: ["Oriel takes twenty minutes a move. I take two. We arrive at the same place. Me, losing."] },
  { text: ["I've lost to Oriel two hundred and eleven times. Every loss a lesson. I've learned nothing. It's wonderful."], emotion: 'happy' },
  { text: ["Tobin beat me on Friday in nine moves. Then apologised.", "I told him a knight never apologises. It's not true. I just liked saying it."] },
  { text: ["Lune brings her oil to be blessed each new moon.", "I bless it, she lights it. Between us we make one decent keeper."] },
  { text: ["Posy has known every important day of my life. She brought soup to all of them. Even the good ones."] },
  { text: ["Pim swept the shrine courtyard once as a punishment.", "He found eleven chimes in the moss. He thinks it was a reward. It was."] },
  { text: ["Juno asked me if moths can pray. I said I didn't know.", "She said 'then the evidence is open'. I like that child very much."] },
  { text: ["Hollis leaves bread at the spirit path. Very dry bread.", "I've never told her it's dry. Some kindnesses are crumbs."] },
  { text: ["Garrick drops a pebble at the Stair mouth every time and swears it's a stretch.", "Dolm's change is a stretch, I suppose."] },

  // ── Once: confidences, questions back ───────────────────────────────────────
  { text: ["When you walk past the shrine at dusk, what do you look at first?"], when: H(1), once: true, priority: 2, choices: [
    { text: "The dark lanterns.", reply: ["So did your grandmother. She said dark ones are louder. I didn't understand until this year."], friendship: 15 },
    { text: "The bell.", reply: ["{e:happy}A good choice. It's cracked. Things that are cracked hold the light differently."], friendship: 10 },
    { text: "The way home.", reply: ["Honest. The way home is the oldest prayer there is."], friendship: 15 },
  ] },
  { text: ["Do you believe in the Wardens?"], when: H(3), once: true, priority: 2, choices: [
    { text: "Yes.", reply: ["Then you're braver than I've been. Hold on to it. It weighs less than you'd think."], friendship: 15 },
    { text: "Not yet.", reply: ["'Yet.' That's the best word in the language. Keep it in your pocket."], friendship: 20 },
    { text: "Do you?", reply: ["{e:surprised}...Every morning I decide to. Some mornings it's very early before I manage it."], friendship: 20 },
  ] },
  { text: ["Will you play me? Not chess. Something simpler. Guess which hand the bead's in."], when: H(2), once: true, priority: 2, choices: [
    { text: "Left.", reply: ["{e:surprised}Right. I mean, correct. You've beaten me. Don't tell Oriel. He'll want a rematch on my behalf."], friendship: 10 },
    { text: "Right.", reply: ["It was in the left. {e:happy}No, it was in neither. I dropped it. I'm very bad at games."], friendship: 10 },
  ] },
  { text: ["Your grandmother sat on these steps with me the night I took my vows.", "She didn't say a word. She brought a pear.", "I've never told anyone about the pear."], when: H(4), once: true, priority: 1 },
  { text: ["Hale stood at the gate for ten minutes this morning.", "Then he left the charcoal and went. Should I have called out?"], when: H(6), once: true, priority: 2, choices: [
    { text: "Yes. Call next time.", reply: ["Next time. {e:sad}I'll call. I'll probably say something about the weather. That'll have to do."], friendship: 20 },
    { text: "He came. That's speaking.", reply: ["It is. Twenty years of charcoal. That's a long sentence. I should finish it with him."], friendship: 20 },
  ] },
  { text: ["A small question for you, since you always bring me big ones. What did you have for breakfast?"], when: H(3), once: true, priority: 1, emotion: 'happy' },
  { text: ["Gave up my queen in three moves today.", "Oriel called it a blunder. I called it generosity. We were both right."], once: true, priority: 1 },
  { text: ["Tobin wants to cast a new bell. The old one cracked the year I left his father's house.", "Should the old one stay?"], when: H(5), once: true, priority: 2, choices: [
    { text: "Keep both.", reply: ["Both. A cracked voice and a whole one, side by side.", "...Yes. That's a family, isn't it."], friendship: 20 },
    { text: "Let the old one go.", reply: ["Easy to say. Hard to ring. I'll ring it once more. Then perhaps."], friendship: 10 },
  ] },
];

export default {
  id: ID,
  intro: [
    "Good morning. You're the one Posy told me about.", "The sky said a stranger this morning. The sky is often wrong. Not today.",
    "I'm Sister Yew. I keep the shrine, read the weather, and lose at chess. Come up any time.",
  ],
  lines,
  gift: {
    love: [
      "{e:surprised}Oh. A {item}. You've been paying attention. That's rarer than the gift.",
      "{e:happy}This is exactly right. I won't say why. You'll know why.",
      "A {item}. I'll keep it by the altar. The altar has had a lean few years.",
      "{e:happy}Thank you. I'm going to sit down with this and do nothing at all for a while.",
    ],
    like: [
      "A {item}. Kind. Simple. My favourite sort of thing.",
      "Thank you. I'll share it with whoever sits on the steps next.",
      "Oh, that's good. Plain good. The best kind.",
      "A {item}? Lovely. Tobin will ask where I got it. I'll be mysterious.",
    ],
    neutral: [
      "Thank you. I'll find what it wants to be.",
      "A {item}. The mountain gives all sorts. So do you.",
      "Kind of you. I'll set it somewhere it can be useful.",
      "Thank you. Every gift is a small question. I'll think on this one.",
    ],
    dislike: [
      "Ah. A {item}. ...It's honest. I'll give it to someone who'll love it.",
      "Thank you. It isn't for me, I think. But the thought sits well.",
      "Hm. My stomach and my vows have had a word. They both say no, politely.",
      "I'll pass this on. Some gifts are for travelling.",
    ],
    hate: [
      "{e:sad}This came from the ruins. Put it back, please. Exactly where it was.",
      "{e:sad}Gold. On a shrine keeper. I'd blush if I weren't so tired of it.",
      "{e:sad}No. Some things shouldn't change hands. This is one of them.",
      "{e:sad}Please take it away. I'm not cross. I'm only sad it was dug up.",
    ],
    birthday: [
      "{e:surprised}For my birthday? Posy told you. Posy tells everyone, and I'm glad.",
      "{e:happy}A birthday gift. I'll lose at chess in your honour on Friday.",
      "Thank you. Fifty-odd winters and I still like being remembered. Isn't that silly. Isn't that good.",
      "{e:happy}You'll make an old woman cry on her own steps. Sit down. You'll have to watch.",
    ],
  },
} satisfies DialogueDef;
