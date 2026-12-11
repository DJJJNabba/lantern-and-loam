/**
 * Harvest Table — potluck judging (pure). Every dish gets one kind line from each judge (Berto, Posy, Elder Oriel)
 * keyed to its tags and their known tastes, then Oben's bowl. A hidden "warmth" decides the feast buff strength and
 * the Village Book pick; no score is ever shown to the player (story.md §6).
 */
import { clamp, pickBy } from '../kit';

export type JudgeId = 'berto' | 'posy' | 'oriel';
export const JUDGES: readonly JudgeId[] = ['berto', 'posy', 'oriel'];
export type Taste = 'love' | 'like' | 'neutral' | 'dislike' | 'hate';

export interface DishInfo {
  id: string;
  name: string;
  /** Base price (ItemDef.price). */
  price: number;
  tags: readonly string[];
  /** 0 plain … 3 radiant. */
  quality: number;
  /** Uses an autumn crop (or is the Harvest Table's own festival dish). */
  autumn: boolean;
}

export interface Remark { judge: JudgeId; text: string; taste: Taste }
export interface Judgement {
  remarks: Remark[];
  /** Oben's bowl: the last, wordless judge. */
  bowl: string;
  /** Hidden 0..100. */
  warmth: number;
  /** Village Book value: price × quality mult × 1.5 if it uses an autumn crop. */
  book: number;
}

const QMULT = [1, 1.25, 1.5, 2];
/** Posy's pickles go in the book every year unless something beats them (Oben's pot at plain quality just does). */
export const POSY_PICKLES_BOOK = 500;

export function bookValue(d: DishInfo): number {
  return Math.round(d.price * (QMULT[clamp(d.quality | 0, 0, 3)] ?? 1) * (d.autumn ? 1.5 : 1));
}

/** Tag keys judges have something to say about, most specific first. */
const TAG_ORDER = ['festival', 'hotpot', 'pickle', 'fish_dish', 'mushroom_dish', 'egg_dish', 'tofu_dish', 'noodle',
  'dumpling', 'bun', 'cake', 'soup', 'rice_dish', 'grilled', 'roast', 'spicy', 'cold', 'snack', 'sweet', 'warm', 'savory'] as const;
type TagKey = typeof TAG_ORDER[number] | 'any';

const LINES: Record<JudgeId, Partial<Record<TagKey, string[]>>> = {
  berto: {
    festival: ['A festival dish, at a festival! Someone in this village has a sense of THEATRE.'],
    hotpot: ['A pot this size is a promise. I can feel the second act coming.'],
    pickle: ['Pickles. Brave. Posy will be watching your every crunch.'],
    fish_dish: ['Fish! Thessaly will weep. I will weep first, to save time.'],
    mushroom_dish: ['Mushrooms! Sorrel says never trust one you didn\'t pick. I trust this one.'],
    egg_dish: ['An egg, handled with love. You can tell. The egg can tell.'],
    tofu_dish: ['Tofu, the quiet hero. Nobody claps for tofu. I clap for tofu!'],
    noodle: ['Noodles — long life, long table, long speech. Mine. Later.'],
    dumpling: ['Dumplings, pleated like curtains. I approve of anything with curtains.'],
    bun: ['A bun! Soft as an opening night audience.'],
    cake: ['Cake at a potluck is a declaration. I accept.'],
    soup: ['Soup! The great uniter. Everyone gets a ladle and an opinion.'],
    rice_dish: ['Rice, done properly. Anselm will want to know whose paddy.'],
    grilled: ['That char! That crackle! That is the sound of applause.'],
    roast: ['Roasted until it gave up its secrets. Bravo.'],
    spicy: ['My eyes are watering. Partly the pepper. Mostly feelings.'],
    cold: ['Cold, on a cold day. Bold. Like a play with no interval.'],
    snack: ['Small, honest, gone in a breath. The best kind of cameo.'],
    sweet: ['Sweet! I\'m not crying. It\'s the sugar.'],
    warm: ['It\'s warm all the way down. Like a lamp left on for you.'],
    savory: ['Savory and sure of itself. I would cast it as the lead.'],
    any: ['I have no notes. Well. One note. More, please.'],
  },
  posy: {
    festival: ['Oben\'s own dish. Tilly made it every year. You\'ve her hands, you know.'],
    hotpot: ['A proper pot. Sit it by me, I\'ll guard it from Pim.'],
    pickle: ['Pickles! Well. Sixty years I\'ve brought mine. Yours are... younger.'],
    fish_dish: ['Fish. Kesh caught it, did he? No? Then you did. Good.'],
    mushroom_dish: ['Mushrooms. If I wake up in the morning, I\'ll call it a triumph.'],
    egg_dish: ['Eggs. Simple. The hens did half the work, mind.'],
    tofu_dish: ['Tofu. My teeth thank you. Most of my teeth.'],
    noodle: ['Noodles at the table. Mind you don\'t slurp on Oriel, he hates it.'],
    dumpling: ['Pleated neat as a tea row. Who taught you that? Not me. I\'d remember.'],
    bun: ['A bun. Warm as a pocket. I\'m keeping one for later.'],
    cake: ['Cake! Don\'t tell Maren. Cut me a big one and don\'t tell Maren.'],
    soup: ['Soup. Good for old bones and young fools. Both at this table.'],
    rice_dish: ['Rice done right. Ottilie burnt hers every year. It\'s honest!'],
    grilled: ['Bit of char on it. It\'s honest! That\'s what we say.'],
    roast: ['Roasted slow. Patience, that is. You\'ve more than I had at your age.'],
    spicy: ['Spicy. Ooh. No. Oriel, you have it. I\'ll watch your face.'],
    cold: ['Cold food in Lanternfall. Brave or daft. I like both.'],
    snack: ['A little something. Pockets full of it, that\'s how we used to walk home.'],
    sweet: ['Sweet. I\'ll have two, I\'m old, I\'ve earned it.'],
    warm: ['Warm hands, warm dish. That\'s the whole secret, love.'],
    savory: ['Salt and sense. A farmer\'s dish. Your grandmother would nod.'],
    any: ['It\'s good, love. It\'s good because you brought it.'],
  },
  oriel: {
    festival: ['For Oben, first. As it should be. I note it in the minutes.'],
    hotpot: ['A pot for many hands. The village approves, by acclamation.'],
    pickle: ['Pickles. Posy will contest this in writing. She always does.'],
    fish_dish: ['Fish from our own water. The Ledger will record it, if quietly.'],
    mushroom_dish: ['Mushrooms. I defer to Sorrel on the question of survival.'],
    egg_dish: ['An egg dish. Modest. I have never trusted an immodest egg.'],
    tofu_dish: ['Tofu. Dignified. Underrated. Rather like a reeve.'],
    noodle: ['Noodles. The motion carries, unbroken. Ha. Forgive me.'],
    dumpling: ['Dumplings. The cause of the Great Argument of 1102. Tread carefully.'],
    bun: ['A steamed bun. Sister Yew would approve. Plain things done well.'],
    cake: ['A cake. I shall take a small slice and then, officially, a second.'],
    soup: ['Soup. The oldest motion on the table: that everyone be fed.'],
    rice_dish: ['Rice. The terraces in a bowl. I have nothing to add, which is rare.'],
    grilled: ['Grilled. The smoke has an opinion. So, now, do I: a good one.'],
    roast: ['Roasted. Like my speeches: long in the making, short in the eating.'],
    spicy: ['Spicy. I shall be dignified about it. Give me a moment.'],
    cold: ['A cold dish in autumn. Unorthodox. I am, on reflection, in favour.'],
    snack: ['Small, but the Book has room for small things. Most of it is small things.'],
    sweet: ['Sweet. The council will need a recess after this.'],
    warm: ['Warm. On a day like this, that is most of the judging done.'],
    savory: ['Savory and sound. I would sign it into law.'],
    any: ['Kindly made. Kindly judged. That is the only rule we keep.'],
  },
};

const LOVED: Record<JudgeId, string[]> = {
  berto: ['Oh. OH. This is my favourite thing. Somebody hold me.', 'You knew. How did you know? Was it Maribel? It was Maribel.'],
  posy: ['You remembered what I like. Don\'t make an old woman cry at a table.', 'That\'s mine, that is. Hands off, Oriel.'],
  oriel: ['You have done your research. The reeve is... moved. Briefly.', 'My favourite. I shall pretend to be impartial for the record.'],
};
const DISLIKED: Record<JudgeId, string[]> = {
  berto: ['Not my usual part, but every play needs a surprise.'],
  posy: ['Not one for my old stomach, love. But look how pleased you are.'],
  oriel: ['Not to my taste. The motion still carries. Kindly.'],
};
const RADIANT: Record<JudgeId, string> = {
  berto: ' And the finish — radiant! Curtain!',
  posy: ' And look at the shine on it.',
  oriel: ' The craft of it is beyond reproach.',
};

const BOWLS = [
  'Oben\'s bowl sits empty. A maple leaf drifts down into it and stays.',
  'Oben\'s bowl is quiet. Someone swears the steam leaned towards it.',
  'Oben\'s bowl waits. A sparrow lands on its rim, looks at your dish, and stays.',
];
const BOWL_BEST = 'Oben\'s bowl: when nobody is looking, a pawprint of warm air fogs the rim.';

/** Taste of one judge for a dish, from a selector list like NpcDef.gifts (ids > `tag:` > `category:`). */
export function tasteFrom(gifts: Partial<Record<Taste, readonly string[]>> | undefined, id: string, tags: readonly string[], category = 'cooked'): Taste {
  if (!gifts) return 'neutral';
  const levels: Taste[] = ['love', 'like', 'dislike', 'hate'];
  for (const kind of ['id', 'tag', 'category'] as const) {
    for (const lv of levels) {
      for (const sel of gifts[lv] ?? []) {
        if (kind === 'id' && sel === id) return lv;
        if (kind === 'tag' && sel.startsWith('tag:') && tags.includes(sel.slice(4))) return lv;
        if (kind === 'category' && sel === `category:${category}`) return lv;
      }
    }
  }
  return 'neutral';
}

export function mainTag(tags: readonly string[]): TagKey {
  return TAG_ORDER.find((t) => tags.includes(t)) ?? 'any';
}

/** Judge one dish. `key` varies the lines deterministically (e.g. `${year}:${player}`). */
export function judgeDish(d: DishInfo, tastes: Partial<Record<JudgeId, Taste>>, key: string, best = false): Judgement {
  const tag = mainTag(d.tags);
  let warmth = clamp(d.price / 10, 4, 38) + [0, 8, 16, 26][clamp(d.quality | 0, 0, 3)]! + (d.autumn ? 18 : 0);
  if (d.tags.includes('festival.harvest_table')) warmth += 6;
  const remarks: Remark[] = JUDGES.map((j) => {
    const taste = tastes[j] ?? 'neutral';
    warmth += taste === 'love' ? 12 : taste === 'like' ? 6 : taste === 'dislike' ? -3 : taste === 'hate' ? -5 : 0;
    const k = `${key}:${d.id}:${j}`;
    let text = taste === 'love' ? pickBy(LOVED[j], k)
      : taste === 'dislike' || taste === 'hate' ? pickBy(DISLIKED[j], k)
        : pickBy(LINES[j][tag] ?? LINES[j].any!, k);
    if (d.quality >= 3) text += RADIANT[j];
    return { judge: j, text, taste };
  });
  return { remarks, bowl: best ? BOWL_BEST : pickBy(BOWLS, `${key}:${d.id}`), warmth: Math.round(clamp(warmth, 0, 100)), book: bookValue(d) };
}

/** Village Book pick: the highest book value among the entries, else Posy's pickles (ties go to Posy, kindly). */
export function pickVillageBook(entries: readonly { by: string; book: number }[], posy = POSY_PICKLES_BOOK): string {
  let best = 'posy'; let v = posy;
  for (const e of entries) if (e.book > v || (e.book === v && best !== 'posy' && e.by < best)) { best = e.by; v = e.book; }
  return best;
}

/** Feast buff tier from the table's average warmth (shared by everyone who ate). 1..3. */
export function feastTier(warmths: readonly number[]): 1 | 2 | 3 {
  if (!warmths.length) return 1;
  const avg = warmths.reduce((a, b) => a + b, 0) / warmths.length;
  return avg >= 70 ? 3 : avg >= 45 ? 2 : 1;
}
