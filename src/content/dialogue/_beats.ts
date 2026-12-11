/**
 * Village-wide story beats (owner: fix-story; story.md §10): once the Keeping Words are known
 * (`story.keeping_words` — the bargain was company, not a trade), every villager says it back in their own voice,
 * once. Spread into each villager's `lines` (`...beats(ID)`). The leading underscore keeps the loader off this file.
 */
import type { DialogueLine } from '@/core/schema';

const KEEPING_WORDS: Record<string, string[]> = {
  wren: ["Company. Not a trade. — I had it written as a trade. Nine columns. I've crossed them out.", "We're still here. Hm. I said it to the bushes this morning. It felt correct."],
  tobin: ["They just wanted company? That's it? That's — that's the best thing I've ever heard.", "We're still here! I'm going to put it on a bell. Loud side out."],
  sorrel: ["Not a bargain. Company. Like mycelium. Nobody owes anybody. Everything just — stays connected.", "We're still here. I'll say it at the path stone. Quietly."],
  ilka: ["Company. Huh. A wall's the same. Every stone holds the next one up. Nobody's paid.", "We're still here. Good. I'll carve it on the next footer. Underneath, where it counts."],
  kesh: ["…They thought we'd all gone. Like the dock thought.", "We're still here. …I said it to the tarn. Out loud. It didn't laugh."],
  maribel: ["Company! That's all they wanted! Someone at the table! I KNEW it. I didn't know it. I knew it.", "We're still here. Bun? We're still here AND there are buns."],
  dorian: ["Company. Not tribute. I've had the knotmark for 'keep' wrong for a year — it's 'keep company'. Oh.", "We're still here. I'm writing it in the Ledger's margin. Properly. In ink."],
  lune: ["They went to sleep because they thought everyone had left. …I know that feeling.", "We're still here. I'll say it at every post tonight. Forty-two times."],
  oriel: ["Not a price. A promise to stay. I have been keeping the wrong books for thirty years.", "We are still here. I shall say it at Lanternfall, over the lantern. It is the right word at last."],
  posy: ["Company. Of course it was company. Tilly'd have laughed herself silly.", "We're still here, sprout. Say it to the Ring when you pass. I do."],
  hale: ["Company. Hrm. Not a deal.", "...Still here. Good."],
  odessa: ["Not a debt. Company. That's not in any ledger I keep. Perhaps it should be.", "We're still here. Policy, from now on."],
  pim: ["They were just LONELY? The big spirits? That's — I'm going to go and talk to the badger.", "We're still here! I said it to Hale. He said it back. Sort of."],
  juno: ["Hypothesis: the Wardens slept because nobody visited. Evidence: you visited. They woke.", "We're still here. I've added it to my notebook under 'Results'."],
  fen: ["Company, not coin? Hah. Best deal on the mountain and nobody was charging.", "We're still here, friend. Butter too. She'd like that noted."],
  yew: ["We're still here. That's all the vow ever was. I swept for twenty years to learn two words.", "Say them with me at the shrine some evening. They like to be heard."],
  berto: ["Company! Oben's bowl was the whole prayer all along! A spare place at the table!", "We're still here, dear heart. Pull up a chair. There's always a chair."],
  hollis: ["Company. Good.", "Still here. ...Tell the fox."],
  maren: ["They slept because they thought we'd gone. Loneliness, clinically speaking. I've treated worse.", "We're still here. Prescription: say it daily."],
  linnet: ["They kept each other company. Like stars that only look alone.", "We're still here. I'm teaching it to the night class. Bram wants to sing it."],
  garrick: ["Company. That's all old Dolm wanted. A face at the arch every morning. I gave him that much, anyway.", "Still here, delver. Still here."],
  sable: ["The dreaming was loneliness. ...Of course it was.", "Still here. ...Yes. Still here."],
  bram: ["Company. Like the goats. They just want to know someone's counting.", "We're still here. I sang it to Marigold. She liked it. I think."],
  nessa: ["They thought nobody was coming. Nobody delivering. Ha. I'm delivering. Every day.", "We're still here. I'll shout it at the top bend. Saves stamps."],
  anselm: ["Company? Not a contest? ...Well. I'd still win at company.", "We're still here! The Reeds especially. Note that."],
  thessaly: ["Company, pet. Not a price. My dad always said the lake just wanted someone on the dock.", "We're still here. Say it to the water. It listens better than people."],
  ysolde: ["Company. Not tribute. One serves tea for the same reason. Adequate. — More than adequate.", "We are still here. One says it once, properly."],
  stellan: ["Company. A wall's company to the hill. Nobody pays the hill.", "Still here. Old, and still here."],
};

/** The villager's once-only line after the Keeping Words (priority 5: a story beat, like a relit lantern). */
export function beats(npc: string): DialogueLine[] {
  const t = KEEPING_WORDS[npc];
  return t ? [{ text: t, when: { flag: 'story.keeping_words' }, once: true, priority: 5, emotion: 'happy' }] : [];
}
