/**
 * Lanternfall — Elder Oriel's Ledger reading and the "whose lantern?" guessing game (pure).
 * The speech changes with how many great lanterns are lit, the year, and the Year-1 confession (story.md §6, §8).
 */
import { pickBy, prng, shuffled } from '../kit';
import { stampBits, type LanternDesign } from './design';

export const LANTERN_ORDER = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft', 'moon'] as const;
export const LANTERN_NAMES: Record<string, { lantern: string; warden: string }> = {
  loam: { lantern: 'Loam', warden: 'Brumble' }, leaf: { lantern: 'Leaf', warden: 'Pekoe' }, stream: { lantern: 'Stream', warden: 'Sill' },
  grove: { lantern: 'Grove', warden: 'Russet' }, hearth: { lantern: 'Hearth', warden: 'Oben' }, stone: { lantern: 'Stone', warden: 'Dolm' },
  herd: { lantern: 'Herd', warden: 'Tuft' }, craft: { lantern: 'Craft', warden: 'Vesper' }, moon: { lantern: 'Moon', warden: 'Hush' },
};

export interface LedgerInput {
  year: number;
  lit: string[];              // lantern ids lit, any order
  farmName: string;
  confession: boolean;        // lanternfall_y1 active (Year 1, first_rite done)
  playStaged: boolean;
  schoolSaved: boolean;
}

/** The reading, as banner lines (one line each, spoken by Oriel unless a speaker is given). */
export function ledgerLines(i: LedgerInput): { speaker: string; text: string }[] {
  const O = (text: string) => ({ speaker: 'oriel', text });
  const lit = LANTERN_ORDER.filter((id) => i.lit.includes(id));
  const out = [O(i.year === 1
    ? 'The Ledger of Kettlewick, Lanternfall. I read it aloud, as reeves have since before the bridge had a name.'
    : `The Ledger, Lanternfall of year ${i.year} since the farmer came. I read it aloud, and gladly.`)];
  out.push(O(`A farmer keeps the Ninth Step again: ${i.farmName}.`));
  if (i.schoolSaved) out.push(O('The school stays open. Five desks. The board has been informed, in writing, at length.'));
  if (lit.length === 0) {
    out.push(O('The great lanterns: nine, dark. As they have been. We float ours anyway.'));
  } else {
    for (const id of lit) {
      const n = LANTERN_NAMES[id]!;
      out.push(O(`The Lantern of ${n.lantern}: burning. ${n.warden} is awake.`));
    }
    out.push(O(lit.length === 9 ? 'All nine. I never thought I would read that line. I shall read it again.'
      : lit.length === 8 ? 'Eight burn. Only the Owl keeps the dark now, up on the Pass.'
        : lit.length >= 4 ? `${lit.length} of nine. Half the mountain is listening again.`
          : `${lit.length} of nine. It is a beginning. Beginnings go in the Ledger in larger letters.`));
  }
  if (i.confession) {
    out.push(O('There is a line that is not in the Ledger. It should have been, in 1188.'));
    out.push(O('The hungry winter. The vote to buy no oil and no paper for the Craft lantern. Mine was the deciding vote.'));
    out.push(O('Corra was told "next year". I am sorry. There. It is said, on the bridge, where it belongs.'));
    out.push({ speaker: 'posy', text: 'Oh, Oriel. We all knew, you daft old reed. Float your lantern.' });
  }
  if (i.playStaged) out.push(O('And Berto\'s play was... performed. Fully. The Ledger notes that nobody left.'));
  out.push(O('Lanterns ready. When the bell rings: carry it down.'));
  return out;
}

/** What the Ninefold Ring does at the bell, for the scene: how many witness lanterns flare, and a line. */
export function ringBeat(litCount: number): { flare: number; line: string } {
  if (litCount <= 0) return { flare: 0, line: 'The Ninefold Ring stays dark. Posy touches each stone anyway.' };
  if (litCount >= 9) return { flare: 9, line: 'The whole Ring blazes, and every lantern on the water turns gold for a breath.' };
  return { flare: litCount, line: `${litCount === 1 ? 'One witness lantern' : `${litCount} witness lanterns`} in the Ring flare as the bell rings.` };
}

// ── whose_lantern ───────────────────────────────────────────────────────────────────────────────────────────────

export const PAINTERS = ['lune', 'juno', 'wren'] as const;
export type Painter = typeof PAINTERS[number];
export const PAINTER_STYLE: Record<Painter, { stamps: string[]; ink: LanternDesign['ink']; papers: LanternDesign['paper'][]; hint: string }> = {
  lune: { stamps: ['moth', 'moon'], ink: 'indigo', papers: ['blue', 'white'], hint: 'Lune paints moths and moons, always in indigo.' },
  juno: { stamps: ['toad', 'fish'], ink: 'ink', papers: ['red', 'green'], hint: 'Juno paints creatures, big and a bit smudged.' },
  wren: { stamps: ['leaf', 'wave'], ink: 'moss', papers: ['amber', 'pink'], hint: 'Wren paints neat little tea leaves.' },
};

export interface WhoseSet { lanterns: { painter: Painter; design: LanternDesign }[] }

export function whoseSet(seed: number): WhoseSet {
  const r = prng(seed * 13 + 1);
  const order = shuffled([...PAINTERS], r);
  return {
    lanterns: order.map((painter, k) => {
      const st = PAINTER_STYLE[painter];
      let bits = stampBits(st.stamps[Math.floor(r() * st.stamps.length)]!);
      if (painter === 'juno') bits = smudge(bits, seed + k);
      return { painter, design: { paper: st.papers[Math.floor(r() * st.papers.length)]!, frame: 'round', ink: st.ink, bits, letGo: 0, hope: 0 } };
    }),
  };
}

function smudge(bits: string, seed: number): string {
  // Juno's hand: a couple of extra dots
  const r = prng(seed * 5 + 9); const arr = bits.split('');
  for (let k = 0; k < 2; k++) { const i = Math.floor(r() * arr.length); arr[i] = (parseInt(arr[i]!, 16) | (1 << Math.floor(r() * 4))).toString(16); }
  return arr.join('');
}

/** Number of correct guesses (guesses[i] = painter id for lantern i). */
export function whoseScore(seed: number, guesses: readonly string[]): number {
  const set = whoseSet(seed);
  return set.lanterns.reduce((n, l, i) => n + (guesses[i] === l.painter ? 1 : 0), 0);
}

export function whoseReaction(painter: Painter, right: boolean, key: string): string {
  const lines: Record<Painter, [string[], string[]]> = {
    lune: [['You knew it was mine. Nobody ever knows. Thank you.', 'The moth gave me away, didn\'t it.'], ['Ah — no, that one isn\'t mine. Mine have a stroke left off.']],
    juno: [['YES. It\'s a toad. Everyone said it was a potato.', 'That\'s mine! I painted it with a twig!'], ['That\'s not mine. Mine have legs. Lots of legs.']],
    wren: [['...Yes. Mine. I practised the leaves for a week.', 'You noticed the veins. Nobody notices the veins.'], ['Not mine. Mine are — neater. Sorry. That was rude.']],
  };
  return pickBy(lines[painter][right ? 0 : 1], key);
}
