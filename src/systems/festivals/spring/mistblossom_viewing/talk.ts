/**
 * Mistblossom Viewing talk. Villagers with a spring-26 line in src/content/dialogue are pulled automatically; these
 * fill the gaps (the courtable eight have only eve lines) and add "things meant all winter".
 */
import type { FestivalTalk } from '../../core/types';

export const MISTBLOSSOM_TALK: FestivalTalk = {
  wren: [["Please tell me you didn't draw my name. — You didn't? Oh. Good.", "{e:blush}...Not good. Neutral. It's neutral."]],
  dorian: ["I brought a blanket and a book. I have read no pages. The blossom keeps interrupting.",
    ["The builders said the mountain breathes pink today. I thought it was a metaphor.", "{e:surprised}Then a petal landed in my tea. Metaphors don't do that."]],
  ilka: ["I drew Grandad. Again. Third year. He'll get a new trowel. He'll say he didn't need one. He'll use it tomorrow.",
    "Petals on stone steps. Slippery. Somebody should sweep. ...Not today. Today it's allowed."],
  kesh: ["…Thing I meant to say all winter. I fixed your float line. The blue one. That's it. That's the thing.",
    "Petals on the tarn look like this, at dawn. Quieter there. This is nice too."],
  lune: ["One petal missing on every lantern. That's where Vesper sits, Grandmother said. I can't stop doing it.",
    ["I'll paint you a lantern if you sit still. You won't sit still. Nobody does.", "{e:happy}Fine. I'll paint you moving."]],
  maribel: ["Pink dumplings, blossom rice balls, sweet bean buns! A picnic for the whole village, and seconds for Pim!",
    "Whatever you share, share it with a smile. People sit with the smile first. Then the dumplings."],
  sorrel: ["No flowers, if you drew me. They die. I watch them do it. ...This tree's fine. It'll come back.",
    "I found a mushroom under the blanket. I'm not telling anyone where. Not even you. Fine. Under the third mat."],
  tobin: ["My chime arch is up! Forty chimes, thirty-nine in tune. Find the wrong one!",
    ["Noon's coming. I'm practising the quiet. Watch.", "...", "{e:happy}HA! Sorry. Nearly."]],
};

/** The first guest at your picnic says this as they sit. */
export const PICNIC_LINES: Record<string, string> = {
  ysolde: 'One will sit. For the tea. ...And the company is adequate.',
  wren: 'Is this— did you brew this? Can I sit? I\'ll just sit.',
  posy: 'Budge up, sprout. My knees and I have earned a mat.',
  pim: 'Is it sweet? It\'s sweet. I\'m sitting. Juno\'s sitting too. Juno, SIT.',
  juno: 'Petals fall at slow-moth speed. Your dish is falling at Pim speed.',
  linnet: 'Do you mind if the children... too late. Hello. We\'re here.',
  kesh: '…Fish. Good. I\'ll sit. Quiet, though.',
  thessaly: 'Fish on a blossom day! A person of taste. Shove over, pet.',
  garrick: 'Ha! Smells like the lodge on a good night. Room for an old delver?',
  tobin: 'Spicy?! Oh, I\'m sitting. I\'m sitting so hard.',
  sorrel: 'That has pepper in it. Good. Sit me by the edge.',
  nessa: 'Food that bites back. I\'ll take a minute off. One.',
  bram: 'Savoury. ...Can I. Thank you. I\'ll be quiet.',
  hale: 'Hrm. Rice. Good. I\'ll sit for the rice.',
  ilka: 'Proper food. Not glass, not flowers. I\'ll sit.',
  lune: 'Blossom on the plate and blossom on the tree. I have to sit here.',
  yew: 'You brought the blossom with you. May I keep you company a while?',
  dorian: 'Ah, a fellow aesthete. Or a fellow hungry person. Either.',
  maribel: 'Bring nothing and I bring you something. That\'s the rule. Budge up!',
  hollis: '...Nothing? Good. Neither did I. I\'ll sit here. Not enjoying it.',
};
