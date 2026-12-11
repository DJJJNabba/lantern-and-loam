/**
 * Notice-board voices: how each villager words a request (docs/design/cast.md). Template variables: {qty} {thing}
 * {things}. Keys: crop forage fish ore dish (bring requests), slay, catch, any (fallback).
 */
export interface Voice {
  /** Sources / kinds this villager tends to ask for. */
  likes: string[];
  sign: string;
  lines: Partial<Record<'crop' | 'forage' | 'fish' | 'ore' | 'dish' | 'slay' | 'catch' | 'any', string[]>>;
}

export const VOICES: Record<string, Voice> = {
  wren: { likes: ['forage', 'crop'], sign: '- W. Aldermoor (Kettle & Crane)', lines: {
    forage: ['Madam Crane wants {qty} {things} for a pairing. Exactly {qty}. I counted twice.'],
    crop: ['{qty} {things}, please, for the tasting plates. Clean ones. Thank you. Sorry.'],
    any: ['I need {qty} {things}. It is for an experiment. Please do not mention it to Madam Crane.'] } },
  tobin: { likes: ['ore', 'slay'], sign: '- Tobin (the loud one at the forge)', lines: {
    ore: ['Bell metal wants {qty} {things}. Dad says no. I say please! Ha!'],
    slay: ['{qty} {things} keep chewing the Stair ropes. Bonk them for me?'],
    any: ['Bring me {qty} {things} and I will cast you a chime. A small one. Probably.'] } },
  sorrel: { likes: ['forage'], sign: '- S. Vey, Apothecary', lines: {
    forage: ['Wanted: {qty} {things}. Not the lookalike. You know the one. Or you will.'],
    any: ['{qty} {things}. For a remedy, not soup. Mostly not soup.'] } },
  ilka: { likes: ['ore', 'crop'], sign: '- Ilka Brandt, walls mended', lines: {
    ore: ['{qty} {things} for wall pins. Good stone needs good iron. Bring them by.'],
    any: ['Need {qty} {things} for the crew\'s lunch. They work better fed.'] } },
  kesh: { likes: ['fish', 'catch'], sign: '- K.', lines: {
    fish: ['{qty} {things}. For the float trials.'],
    catch: ['Looking for a {thing}. Alive in the net, then mine.'] } },
  maribel: { likes: ['crop', 'dish'], sign: '- Maribel! (noodles, buns, gossip)', lines: {
    crop: ['Buns need {qty} {things} and my supplier ran off with a goat. Long story! Help?'],
    dish: ['Taste test! Bring {qty} {things}, I want to see how you make it.'],
    any: ['{qty} {things}, please, and I will tell you who left flowers on the bridge.'] } },
  dorian: { likes: ['forage', 'ore'], sign: '- D. Ashgrove, Archive (please knock)', lines: {
    forage: ['For a study of terrace flora I require {qty} {things}. I tried. I got lost.'],
    ore: ['Comparative sample needed: {qty} {things}. Labelled, if at all possible.'] } },
  lune: { likes: ['forage', 'fish'], sign: '- Lune, lamp loft (I am awake late)', lines: {
    forage: ['{qty} {things} for pigment. The blues need them. Leave them by the loft door?'],
    any: ['I need {qty} {things} before dusk. Lanterns don\'t paint themselves.'] } },
  oriel: { likes: ['crop', 'dish'], sign: '- O. Thane, Reeve', lines: {
    crop: ['The Hall requests {qty} {things}. As reeve, I am obliged to say it is official. It is for soup.'],
    any: ['By order of nobody in particular: {qty} {things}, please.'] } },
  posy: { likes: ['crop', 'forage'], sign: '- Posy (yes, YOU, sprout)', lines: {
    crop: ['{qty} {things}, sprout. Old saying: a full basket is a quiet granny. I made it up.'],
    forage: ['My knees say no to the woods. Bring me {qty} {things} and I won\'t tell your grandmother. Ha.'] } },
  hale: { likes: ['ore', 'fish'], sign: '- H. Hask. Hrm.', lines: {
    ore: ['{qty} {things}. Forge. Today.'],
    fish: ['{qty} {things}. Friday supper. Don\'t ask.'],
    any: ['Need {qty} {things}. Pay\'s fair.'] } },
  odessa: { likes: ['crop', 'forage'], sign: '- O. Quince, Pantry', lines: {
    crop: ['Shelf is short: {qty} {things}. Policy is you get paid on delivery. Right.'],
    forage: ['Customers keep asking for {things}. {qty}, please. Pim ate the last lot.'] } },
  pim: { likes: ['fish', 'slay', 'forage'], sign: '- PIM (DO NOT TELL MUM)', lines: {
    any: ['I need {qty} {things} for a SECRET. Pay is real chimes. Mostly.'],
    slay: ['{qty} {things} are in the Stair. Kill them so I can go down there. (I will not go down there.)'] } },
  juno: { likes: ['forage', 'fish'], sign: '- Juniper Thane, age ten, bug scientist', lines: {
    forage: ['Research needs {qty} {things}. Bugs live on them. Please don\'t squash the bugs.'],
    catch: ['Is a {thing} a bug? No. I still want one to look at.'] } },
  fen: { likes: ['ore', 'forage', 'fish'], sign: '- Fen & Butter, travelling goods', lines: {
    any: ['Buying {qty} {things}. Butter is not for sale. Everything else, negotiable.'] } },
  yew: { likes: ['forage', 'crop'], sign: '- Sister Yew, Lantern Shrine', lines: {
    any: ['The shrine would be glad of {qty} {things}. No hurry. The mountain is patient. I am mostly patient.'] } },
  berto: { likes: ['fish', 'crop', 'dish'], sign: '- Berto Finch, Steamrest Inn, at your service!', lines: {
    fish: ['A guest of DISTINCTION demands {qty} {things}! Rescue my reputation!'],
    crop: ['The soup lacks drama. {qty} {things} would give it drama.'] } },
  hollis: { likes: ['forage', 'slay'], sign: '- Hollis', lines: {
    any: ['{qty} {things}. For the owlets.'],
    slay: ['{qty} {things}. Too close to the forest. Deal with it.'] } },
  maren: { likes: ['forage', 'crop'], sign: '- Dr. M. Solace', lines: {
    any: ['Please bring {qty} {things} to the clinic. Fresh. Wash your hands first.'] } },
  linnet: { likes: ['forage', 'crop'], sign: '- Miss Farrow, Kettlewick School', lines: {
    any: ['For a lesson on the terraces: {qty} {things}. The children will draw them. And possibly eat them.'] } },
  garrick: { likes: ['ore', 'slay'], sign: '- Garrick Stonehand, Delvers\' Lodge', lines: {
    slay: ['{qty} {things} on the upper floors. In my day I\'d have done it with a spoon. Go on.'],
    ore: ['{qty} {things} for the Lodge. I\'d fetch them myself but my knee has opinions.'] } },
  bram: { likes: ['crop', 'forage'], sign: '- Bram (and the goats)', lines: {
    any: ['Goats want {qty} {things}. Goats are very sure about this.'] } },
  nessa: { likes: ['forage', 'fish'], sign: '- N. Pike, courier', lines: {
    any: ['{qty} {things}, on the double. I\'d get them myself but I\'m halfway to the Pass.'] } },
  anselm: { likes: ['crop', 'fish'], sign: '- Anselm Reed (ducks send regards)', lines: {
    crop: ['Fine, I admit it: I\'m short {qty} {things}. Don\'t gloat. Gloat a little.'],
    fish: ['The ducks are watching my supper. {qty} {things} would settle it.'] } },
  thessaly: { likes: ['fish', 'catch'], sign: '- T. Orlo, Orlo\'s Catch', lines: {
    fish: ['{qty} {things} for the counter. Gutted is fine. Bright eyes, mind.'],
    catch: ['Customer wants a {thing}. I told them you\'d manage it.'] } },
  ysolde: { likes: ['forage', 'crop'], sign: '- Y. Crane', lines: {
    any: ['{qty} {things}. Unblemished. I will know.'] } },
  stellan: { likes: ['crop', 'ore'], sign: '- Stellan Brandt, the bench by the crane', lines: {
    any: ['When I was your age I carried {qty} {things} up the Switchback before breakfast. Your turn.'] } },
};

const FALLBACK: Voice = { likes: [], sign: '- a neighbour', lines: {} };
export const voiceFor = (npc: string): Voice => VOICES[npc] ?? FALLBACK;
