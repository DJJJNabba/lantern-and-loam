/** Steam & Snow Fair: festival talk (once per player) and foot-bath chats. */
import type { FestivalTalk } from '../../core/types';

export const TALK: FestivalTalk = {
  wren: ['I entered the snow sculpture. I measured the card with a ruler. Madam Ysolde said precision is not the same as likeness. I am thinking about it.'],
  tobin: ['I made a snow bell. It rings! Sort of. It goes "thup". Hit it again. Thup! Beautiful.'],
  sorrel: ['Ginger soup. Three cups. I\'m conducting research into whether a person can be too warm. Results inconclusive.'],
  ilka: ['I judge structure. Grandad judges likeness. We argue. It\'s the best part of my winter.'],
  kesh: ['Holes are cut. Each one a hand\'s width. Fish come up to look at the light. ...Don\'t tell Thessaly I said where.'],
  maribel: ['Hot noodles! Hot soup! Hot everything! If it\'s not steaming, bring it back and I\'ll shout at it.'],
  dorian: ['I have been hit by four snowballs. All from children. I believe it is a tradition. I believe I am the tradition.'],
  lune: ['Ice lanterns along the path. Candles in hollow blocks. They only last a day. That\'s why I like them.'],
  oriel: ['The Finches made this a fair. Before that it was washing and dyeing. I prefer the fair. My grandmother preferred the washing.'],
  posy: ['I\'m too old for snowballs. Hand me one. I said I\'m too old to THROW them. Hand me one anyway.'],
  hale: ['Hot-iron stall. Sweet potatoes on the plate. Hot as a horseshoe. Don\'t grab it. Everybody grabs it.'],
  odessa: ['I\'m keeping the tally for the fishing. Thessaly weighs. I write. Nobody argues with what\'s written down.'],
  pim: ['Snowball war! Children against EVERYONE! We always win. Juno says it\'s because the grown-ups let us. Juno is wrong.'],
  juno: ['There are beetles under the bark, even now. Sleeping. I counted nine. Don\'t step on that log.'],
  fen: ['Butter loves the snow. She lies down in it and won\'t get up. I\'m charging admission.'],
  yew: ['Steam and snow. The mountain breathes out, the sky breathes in. Stand between them and be still a moment.'],
  berto: ['Steam and snow! Welcome, welcome, to the greatest — the coldest — the BRAVEST fair on the mountain! In you go!'],
  hollis: ['Snow\'s good. Tracks in it. Fox went by the egg pool at dawn. Didn\'t take an egg. Polite.'],
  maren: ['First-aid tent\'s by the inn. Mostly I hand out socks. Dry socks are medicine.'],
  linnet: ['The children have built a fort. I have been told it is "not a fort, it is a strategic position". I am so proud.'],
  garrick: ['Ice fishing! Back in my day we fished through the ice with a bootlace and a bad attitude. Caught plenty.'],
  sable: ['The water under the ice remembers summer. Ask it nicely.'],
  bram: ['The goats wanted to come. I said no. They\'re... sulking. I brought them a snowball each.'],
  nessa: ['Day off. Real day off. I\'m going to sit in the warm and not move. Watch me not move.'],
  anselm: ['The ducks are wintering in the barn. I brought one anyway. In a basket. He\'s called Captain. He judges sculptures too.'],
  thessaly: ['I run the scales. Heaviest single fish wins. I have never once let a relative win. Kesh knows. Kesh has always known.'],
  ysolde: ['Butter tea, properly made, is a kind of argument for staying alive. I have made it properly.'],
  stellan: ['Likeness. That\'s what a sculpture is. Ilka says "load paths". Load paths! In snow! Ha! She\'s right, mind.'],
};

/** Foot-bath chats (villager → line); the cold years get the kettle version. */
export const SOAK_HOT: Record<string, string> = {
  berto: 'In you go! Feel that? That\'s Oben, that is. Breathing on your toes.',
  posy: 'Sixty winters I\'ve waited to put my feet in this again. Budge up.',
  garrick: 'Steam! Takes forty years off my knee. Gives \'em back when I get out.',
  nessa: 'I\'m not moving. I\'m going to live here now. Post goes to the footbath.',
  oriel: 'The council is in session. The motion is: five more minutes.',
  sorrel: 'Mineral water. Iron, a touch of sulphur. And joy. Unquantified.',
};
export const SOAK_COLD: Record<string, string> = {
  berto: 'Kettles! Twelve kettles, all morning! It\'s nearly warm. It\'s brave. In you go!',
  posy: 'Warm from Berto\'s kettles. In my day it came out of the mountain. Someday again, love.',
  garrick: 'Kettle water. Not the same. Still better than the Stair in winter.',
  nessa: 'It\'s lukewarm and I\'ve never been happier. Low standards. High altitude.',
  oriel: 'The springs used to steam so thick you couldn\'t see the inn. I remember. I keep remembering.',
  sorrel: 'It\'s tepid. My toes are confused. I\'m staying.',
};
