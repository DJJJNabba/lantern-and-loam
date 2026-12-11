/** Long Night Kindling: festival talk (once per player), fire-side stories, the names. Quiet lines, warm. */
import type { FestivalTalk } from '../../core/types';

export const TALK: FestivalTalk = {
  wren: ['I carried a flame last year and it went out twice. This year I\'m walking slower. Madam Ysolde says that is the whole of tea, too.'],
  tobin: ['If the bell\'s ready, it rings at midnight. If it\'s not, Dad hits a pan. Either way, midnight sounds like something.'],
  sorrel: ['Long Night soup has nine ingredients. I checked all nine. Twice. One of them was love. I couldn\'t check that one.'],
  ilka: ['Every lantern post on the round, I\'ve rebuilt the footing of. Every one. Light \'em gently.'],
  kesh: ['On the tarn you can see the village light up, post by post. I used to watch from the boat. This year I\'m carrying one.'],
  maribel: ['Honey cakes, nine dots each. Pim ate the dots off three. I\'ve re-dotted them. Don\'t tell.'],
  dorian: ['In Ostry the longest night is just... long. Nobody does anything. I think I\'m going to cry, and I\'ve only been here a year.'],
  lune: ['Shelter it in the wind — cup your hands, stand still, let the gust go by. Then walk on. Lights don\'t like hurry.'],
  oriel: ['At nine I speak the names. Some years there are none. This year there are.'],
  posy: ['I\'ll sit by the Ring and touch the lit ones. Sixty-one years I\'ve done it. Tilly did it with me, till last year.'],
  hale: ['Quiet night. I like the quiet ones. Stay to the end. Everybody should stay to the end.'],
  odessa: ['Tam\'s coming home on the last barge. He always does, for tonight. I\'ve set a candle at our door so he\'ll see which one.'],
  pim: ['I\'m staying up ALL night this time. All of it. I\'m not even tired. I\'m— (yawn) —not tired.'],
  juno: ['Linnet\'s going to name a star. Last year she named one after a beetle. For me.'],
  fen: ['I\'ll be gone before the end. I always am. Don\'t take it personally. Take a candle for your door.'],
  yew: ['The brazier is lit from last year\'s ash. Last year\'s from the year before. All the way back. Carry it gently.'],
  berto: ['No speeches tonight. Not one. I promised. ...Well, a short one. At the end. A small one. Hold my soup.'],
  hollis: ['I\'ll walk the edge of the woods with a lantern. So the woods know too.'],
  maren: ['Long Night soup for everyone. Doctor\'s orders. Second bowls too. Also doctor\'s orders.'],
  linnet: ['Tonight I name a constellation. I have a shortlist. The children have a longer one. Theirs are better.'],
  garrick: ['The delver\'s toast: "To the ones still down there, and the ones who came back up." I\'ll say it at half ten. Bring a cup.'],
  sable: ['Every light you carry tonight, someone up the mountain sees. Not everyone who watches is awake.'],
  bram: ['I\'ll sing the last verse. If my voice holds. If it doesn\'t... you sing it. Please.'],
  nessa: ['I carried letters up every switchback this year. Tonight I carry one flame. It\'s lighter. It\'s heavier.'],
  anselm: ['Captain\'s in the barn with the others. I left a candle in the window. Ducks don\'t care. I do.'],
  thessaly: ['I say my brother\'s name every year. He isn\'t dead. I just like the mountain to remember it.'],
  ysolde: ['On the Long Night, tea is served without ceremony. That is the ceremony.'],
  stellan: ['Posy and I still dance. Once. Slowly. Fifty years ago it was faster. Don\'t watch.'],
};

/** Fire-side stories (timeline barks / banners). */
export const FIRESIDE: { at: [number, number]; npc: string; text: string }[] = [
  { at: [22, 30], npc: 'garrick', text: '"To the ones still down there, and the ones who came back up."' },
  { at: [22, 50], npc: 'linnet', text: 'Linnet names a constellation: "The Ninth Step." The children cheer. Pim was hoping for "Pim".' },
  { at: [23, 10], npc: 'oriel', text: 'Oriel and Posy dance once, slowly, by the Ring. Nobody watches. Everybody watches.' },
  { at: [23, 30], npc: 'berto', text: '"No speeches!" Berto makes a short one. Everyone cries, Berto first.' },
];

/** The year's names (Oriel at 21:00). Year 1 opens with Ottilie Lark (lore.md §8.2, story.md §6). */
export function namesLines(year: number): { speaker: string; text: string }[] {
  const O = (text: string) => ({ speaker: 'oriel', text });
  if (year === 1) {
    return [O('On the longest night we say the names of the year\'s dead, so the mountain hears them.'), O('Ottilie Lark, of the Ninth Step.'),
      { speaker: 'posy', text: 'Tilly.' }, O('Who else? Anyone may say a name. The mountain is not in a hurry.')];
  }
  return [O('On the longest night we say the names of the year\'s dead, so the mountain hears them.'), O('This year the mountain kept all of ours. So we say the keepers\' names instead, the way Tilly used to. Ottilie Lark, first.'),
    O('Anyone may say a name. The mountain is not in a hurry.')];
}
