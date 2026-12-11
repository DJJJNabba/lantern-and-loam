/**
 * Long Night Kindling — the year's reflections (pure). A paper scroll summarising the player's year from numbers the
 * wiring layer collects (ledger, fishing records, almanac, friendships, lanterns), the villager's "one thing I'm glad
 * of" keyed to story flags, and the player's three answers.
 */
import { pickBy } from '../../autumn/kit';

export interface YearStats {
  year: number;
  farmName: string;
  shippedTotal: number;          // chimes earned from the crate (lifetime)
  cropsShipped: number;          // units of farming goods
  topCrop?: string;              // display name
  fishCaught: number;
  fishKinds: number;
  bestFish?: string;             // display name + size, e.g. "Lanternfin Char, 41 cm"
  dishesCooked: number;
  friends: number;               // villagers at 2+ bonds
  closest?: string;              // display name of the closest friend
  lanternsLit: number;           // great lanterns lit
  lanternNames: string[];        // e.g. ['Loam', 'Stream']
  deepestFloor: number;
}

export interface ScrollLine { icon: string; text: string }

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function scrollLines(s: YearStats): ScrollLine[] {
  const out: ScrollLine[] = [];
  out.push({ icon: 'ui.icon.leaf', text: s.cropsShipped > 0
    ? `${plural(s.cropsShipped, 'basket')} of the farm's goods went down the hill${s.topCrop ? ` — mostly ${s.topCrop}` : ''}.`
    : 'The fields were cleared and waiting. That counts.' });
  out.push({ icon: 'ui.icon.coin', text: s.shippedTotal > 0 ? `The crate earned ${s.shippedTotal.toLocaleString('en-US')} chimes.` : 'Not a chime from the crate yet. Posy says the first year is for roots.' });
  out.push({ icon: 'ui.icon.fish', text: s.fishCaught > 0
    ? `${plural(s.fishCaught, 'fish', 'fish')} caught, ${plural(s.fishKinds, 'kind')}${s.bestFish ? `; the best, ${s.bestFish}` : ''}.`
    : 'No fish yet. Kesh has opinions about that.' });
  if (s.dishesCooked > 0) out.push({ icon: 'ui.icon.craft', text: `${plural(s.dishesCooked, 'dish', 'dishes')} cooked and eaten warm.` });
  out.push({ icon: 'ui.icon.bond', text: s.friends > 0
    ? `${plural(s.friends, 'friend')} in Kettlewick${s.closest ? `, ${s.closest} closest of all` : ''}.`
    : 'Faces learned, names remembered. Friends come next.' });
  out.push({ icon: 'ui.icon.lantern', text: s.lanternsLit > 0
    ? `${plural(s.lanternsLit, 'great lantern')} burning again: ${s.lanternNames.join(', ')}.`
    : 'The great lanterns are still dark. Tonight the village lights its own.' });
  if (s.deepestFloor > 0) out.push({ icon: 'ui.icon.sword', text: `Down the Hollow Stair as far as floor ${s.deepestFloor}.` });
  return out;
}

export function scrollTitle(s: YearStats): string {
  return `${s.farmName} — the year ${s.year === 1 ? 'you came' : `${s.year} on the mountain`}`;
}

/** What a villager is glad of this year (flag-aware, in voice where it matters). */
export function gladLine(npc: string, flags: (f: string) => boolean, key: string): string {
  const special: Record<string, () => string | null> = {
    posy: () => (flags('rite.leaf') ? 'The Leaf lantern. Tilly\'s lantern. I touched it. It was warm.' : 'That you came up the road with her letter. That\'s my whole list, love.'),
    oriel: () => (flags('story.oriel_confessed') ? 'That I said it aloud, at last, on the bridge. And that the village let me stay reeve.' : 'That the Ledger has new pages. I had stopped hoping to write in it.'),
    lune: () => (flags('rite.craft') ? 'Vesper. Over the market, every Friday. I paint him from memory and it\'s never enough.' : 'Forty-two papers, repainted. And you, carrying a flame behind me.'),
    berto: () => (flags('rite.hearth') ? 'Steam! On the springs! I wept into a towel for an hour. A clean towel.' : 'The audience. A full table. A play, someday.'),
    linnet: () => (flags('story.school.saved') ? 'Five desks. Five. I counted them every morning for a month.' : 'The stars were very clear this year. And the children asked better questions.'),
    garrick: () => (flags('rite.stone') ? 'Dolm\'s back at the arch. I put a pebble down and something took it. Ha!' : 'That my knee still bends. Mostly. On dry days.'),
    pim: () => 'The ducks. And the time Juno fell in the fountain. Don\'t tell her I said.',
    juno: () => 'Two hundred and seven beetles. I let them all go. Except in my head.',
    kesh: () => (flags('rite.stream') ? 'The ferry. Sill on the Lip. The lake has someone to watch it again.' : 'Quiet water. Good floats. Someone to fish with.'),
    hollis: () => (flags('rite.grove') ? 'Russet on the Listening Cedar. Don\'t make me say more.' : 'No fires. No lost children. Owlets, all fledged.'),
    yew: () => (flags('story.yew_heard') ? 'I heard one of them speak. I will be glad of that for the rest of my life.' : 'The bell rang on time every morning. Small things kept are how big things come back.'),
  };
  const s = special[npc]?.();
  if (s) return s;
  return pickBy([
    'That the year was kind enough. Most of them are, if you let them.',
    'A good harvest, and nobody fell off the Switchback.',
    'The new lights at night. I look out of my window more than I used to.',
    'That there\'s a farmer on the Ninth Step again. The terraces look less lonely.',
    'Warm soup, warm feet, the same faces at the table. That\'s plenty.',
  ], `${npc}:${key}`);
}

/** The player's three possible answers. */
export function playerAnswers(s: YearStats): string[] {
  const a = [s.lanternsLit > 0 ? `The ${s.lanternNames[s.lanternNames.length - 1] ?? 'first'} lantern catching.` : 'The first morning on the farm.'];
  a.push(s.friends > 0 && s.closest ? `Everything with ${s.closest}.` : 'Every name I learned.');
  a.push(s.fishCaught > 0 ? 'Long evenings on the water.' : 'Dirt under my nails. Honest dirt.');
  return a;
}
