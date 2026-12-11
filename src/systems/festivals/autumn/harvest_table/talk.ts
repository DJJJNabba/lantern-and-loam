/** Harvest Table: festival talk (once per player) and activity barks. Voices follow docs/design/cast.md. */
import type { FestivalTalk } from '../../core/types';

export const TALK: FestivalTalk = {
  wren: ['I brought tea eggs. Madam Ysolde says they are "adequate". I am choosing to hear "festival-grade".'],
  tobin: ['Dad brought bread shaped like an anvil. It\'s also as heavy as an anvil. Have some. Bring a knife. And a friend.'],
  sorrel: ['I judged the forage table. Everything was edible. I checked twice. Once by eating it.'],
  ilka: ['I built the judging stand. Level, square, braced. Stellan inspected it for twenty minutes and called it "a start".'],
  kesh: ['Grilled smelt. Nothing fancy. ...Thessaly says the skin\'s too crisp. Thessaly is wrong.'],
  maribel: ['Sit, there\'s room! There\'s always room. I put one of my dishes in under Pim\'s name. Don\'t tell him. Actually, he knows.'],
  dorian: ['I brought biscuits from Ostry. In a tin. With a ribbon. Everyone is being very kind about it, which is somehow worse.'],
  lune: ['Persimmons on strings, every lantern post. I hung them so they catch the light at dusk. Wait for it.'],
  oriel: ['For Oben, first. Then the judging, then the Book. I shall be kind. I am always kind. Ask anyone except Posy.'],
  posy: ['Same pickles. Sixty years. Don\'t you look at me like that — they win because they\'re pickles, love.'],
  hale: ['Brought bread. Shaped it like an anvil. Joke. Tobin didn\'t laugh. Tobin never laughs at the good ones.'],
  odessa: ['I\'m keeping the tally of who brought what. Somebody has to. Nobody else would write it down, and then there\'s arguing.'],
  pim: ['Maribel says I made the dumplings. I did not make the dumplings. But if they win, I made the dumplings.'],
  juno: ['I found a beetle in the chestnut basket. I put it back. It was having a nicer day than me.'],
  fen: ['Butter ate a persimmon off the string. Then another. I\'ve offered to pay. Lune said "she has good taste".'],
  yew: ['The first bowl is Oben\'s. It stays empty. That is how you know he came.'],
  berto: ['I have cooked too much. I always cook too much. That is the POINT of a harvest. Eat! Then I\'ll cry at the speeches.'],
  hollis: ['Brought mushrooms. Sorrel checked them. Twice. I\'m told that\'s a compliment.'],
  maren: ['If anyone eats a mushroom Sorrel didn\'t bless, come and find me. If anyone eats nine dumplings, also come and find me.'],
  linnet: ['The children set the places. Count the chopsticks before you sit down. Then count them again.'],
  garrick: ['Chestnut roast was MY idea, back when. Pull \'em on the pop. Not before. Not after. Like a fuse, but tastier.'],
  sable: ['The bowl at the head of the table is not empty. You only think it is.'],
  bram: ['Brought goat cheese. The goats send their... regards. That\'s a lot of words for me. I\'m going to sit down.'],
  nessa: ['I ran letters all morning so I could sit all afternoon. Best day of the season. Pass the rice.'],
  anselm: ['Rice, nine ways. The ducks helped with three of them. Don\'t ask which three.'],
  thessaly: ['Somebody brought fish and cooked it right. I\'m not saying who. I\'m saying it was nearly as good as mine.'],
  ysolde: ['I have been asked to judge nothing. It is restful. The tea is, of course, adequate.'],
  stellan: ['Place of honour. Seventy years. I judge the walls, not the food. These tables are level. Ilka\'s doing. Good girl.'],
};

/** Barks while the potluck runs (villager → lines). */
export const POTLUCK_BARKS: [string, string][] = [
  ['berto', 'More rice! Who needs more rice? Everyone needs more rice!'],
  ['posy', 'Not the pickles, Pim. Those are judged pickles.'],
  ['maribel', 'Plates down, names up! Sit, there\'s room!'],
  ['oriel', 'For Oben, first.'],
  ['stellan', 'That table leg is a finger\'s width short. I\'ll allow it.'],
  ['pim', 'I\'m not eating it, I\'m GUARDING it.'],
];

export const ROAST_BARKS: [string, string][] = [
  ['garrick', 'On the pop! Not before!'],
  ['pim', 'Mine went black! Is black good? Black\'s good.'],
  ['juno', 'You have to listen. They tell you.'],
  ['berto', 'Gloves! Children, gloves!'],
];
