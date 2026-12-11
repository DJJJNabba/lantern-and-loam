/**
 * First Flush festival talk. Villagers who already have a spring-13 line in src/content/dialogue are pulled from there
 * automatically (core/talk.ts); these fill the gaps and add activity-day colour. One page per string.
 */
import type { FestivalTalk } from '../../core/types';

export const FIRST_FLUSH_TALK: FestivalTalk = {
  wren: [["{e:surprised}Oh — it's you. Good. Stand there. No, there. Where I can't see Granny Posy.", "Flags only. A bud and one leaf. I've said it to myself four hundred times since dawn."]],
  tobin: ["I hung chimes on the tea frames! Every time someone picks a flag, ding. Ysolde hates it. Ha! Listen — ding!",
    ["I'm cheering for Wren. Loudly. She asked me not to.", "{e:happy}So I'm cheering for you too. Spread it about. Less pressure."]],
  dorian: ["I've been asked not to compete. Apparently 'tastes of warm' is not a grade. I stand by it.",
    ["Did you know the contest is older than the Archive? Ysembre Crane started it to shame bad pickers.", "It worked. Look at them. Ashamed and thriving."]],
  ilka: ["I'm standing by Wren. Like a buttress. She leans when she's nervous. I don't move.",
    "Flags only, she says. I'd pick the whole bush and build a wall with it. That's why I'm not picking."],
  kesh: ["…Made Wren a float. To hold. Calms the hands.", "Crowds. …The tea smells good, though. Same as the tarn at dawn. Green."],
  lune: ["I tied the green ribbons on every lantern post at four this morning. Forty-two posts. My fingers smell of tea.",
    ["Look at the light through the new leaves. Like little lanterns that haven't decided to be lit.", "{e:happy}...Sorry. I'm half asleep. I'm always half asleep at noon."]],
  maribel: ["Tea dumplings! Tea rice! Tea eggs! If you stand still long enough I'll put tea in you!",
    ["Wren didn't eat breakfast. I'm leaving a dumpling on her pot when she's not looking.", "{e:happy}Don't tell her. She'll say she isn't hungry. She is always hungry."]],
  sorrel: ["Black tea. At First Flush. Yes, I know. Wren won't look at me. That's fine. She'll look later.",
    "Fresh green leaf has a smell like cut stems and rain. I'll admit that much. Don't quote me."],
  sable: ["The pickers are lucky in mist. The leaves come willingly.", "Pekoe is watching the saucer. He always does."],
};
