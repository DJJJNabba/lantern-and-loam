/**
 * Steam & Snow Fair — snow sculpture (pure). A 7×5 plot; Berto draws a Warden silhouette card. Tap a cell to cycle
 * its snow: empty → block → round top → slope ◢ → slope ◣ → empty. Match the card before the bell. Ilka judges the
 * structure (no floating blocks), Stellan the likeness; score 0..100 = likeness × 80 + soundness × 20.
 */
import { pickBy } from '../../autumn/kit';

export const GW = 7;
export const GH = 5;
/** Cell kinds: 0 empty, 1 block, 2 round, 3 slope up-right (◢), 4 slope up-left (◣). */
export type Cell = 0 | 1 | 2 | 3 | 4;
export const CELL_CYCLE: Cell[] = [0, 1, 2, 3, 4];

const LEGEND: Record<string, Cell> = { '.': 0, '#': 1, 'o': 2, '/': 3, '\\': 4 };

/** Warden silhouette cards, top row first. All are original simple shapes. */
export const CARDS: Record<string, { name: string; rows: string[] }> = {
  toad: { name: 'Brumble the Toad', rows: ['.......', '.o...o.', '/#####\\', '#######', '#.#.#.#'] },
  owl: { name: 'Hush the Owl', rows: ['.o...o.', '.#####.', '/#####\\', '.#####.', '..#.#..'] },
  bear: { name: 'Oben the Bear', rows: ['o.....o', '/#####\\', '#######', '#######', '##...##'] },
  fox: { name: 'Russet the Fox', rows: ['/.\\....', '###....', '.####\\.', '.#####\\', '.#..#..'] },
  heron: { name: 'Sill the Heron', rows: ['..o##..', '..#....', '..#....', '.###\\..', '..#.#..'] },
  badger: { name: 'Dolm the Badger', rows: ['.......', '.......', '/####o.', '######/', '#.#.#..'] },
  moth: { name: 'Vesper the Moth', rows: ['/#...#\\', '##.#.##', '.#####.', '##.#.##', '\\#...#/'] },
};
export const CARD_IDS = Object.keys(CARDS);

export function cardGrid(id: string): Cell[] {
  const rows = CARDS[id]?.rows ?? CARDS.toad!.rows;
  const g: Cell[] = [];
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) g.push(LEGEND[rows[y]?.[x] ?? '.'] ?? 0);
  return g;
}

export function emptyGrid(): Cell[] { return new Array<Cell>(GW * GH).fill(0); }

export function cycleCell(grid: Cell[], i: number): Cell[] {
  if (i < 0 || i >= grid.length) return grid;
  const out = grid.slice();
  out[i] = CELL_CYCLE[(CELL_CYCLE.indexOf(out[i]!) + 1) % CELL_CYCLE.length]!;
  return out;
}

/** Apply a list of taps (cell indices) to an empty grid: the run stores taps, the grid is derived. */
export function gridFromTaps(taps: readonly number[]): Cell[] {
  let g = emptyGrid();
  for (const t of taps) g = cycleCell(g, t);
  return g;
}

/** Likeness 0..1: exact cells count 1, "snow where snow should be" (wrong shape) counts 0.6; empties matter too. */
export function likeness(grid: readonly Cell[], card: readonly Cell[]): number {
  let got = 0, max = 0;
  for (let i = 0; i < card.length; i++) {
    const want = card[i]!, have = grid[i] ?? 0;
    if (want === 0 && have === 0) continue;
    max += 1;
    if (want === have) got += 1;
    else if (want !== 0 && have !== 0) got += 0.6;
  }
  return max === 0 ? 0 : got / max;
}

/** Soundness 0..1: share of snow cells resting on the ground or on snow (Ilka's rule: nothing floats). */
export function soundness(grid: readonly Cell[]): number {
  let snow = 0, held = 0;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const c = grid[y * GW + x]!; if (!c) continue;
    snow += 1;
    if (y === GH - 1 || grid[(y + 1) * GW + x] || (x > 0 && grid[(y + 1) * GW + x - 1] && c === 3) || (x < GW - 1 && grid[(y + 1) * GW + x + 1] && c === 4)) held += 1;
  }
  return snow === 0 ? 0 : held / snow;
}

export function sculptureScore(grid: readonly Cell[], cardId: string): number {
  const card = cardGrid(cardId);
  const snow = grid.filter((c) => c).length;
  if (snow === 0) return 0;
  return Math.round(likeness(grid, card) * 80 + soundness(grid) * 20);
}

/** The two judges' remarks (Ilka: structure; Stellan: likeness). Deterministic per key. */
export function judgeSculpture(grid: readonly Cell[], cardId: string, key: string): { ilka: string; stellan: string } {
  const s = soundness(grid); const l = likeness(grid, cardGrid(cardId));
  const name = CARDS[cardId]?.name.split(' ')[0] ?? 'it';
  const ilka = s >= 0.99 ? pickBy(['Every block sits on something. That\'s a wall I\'d sign.', 'Load paths, all of them. Grandad, look at the load paths.'], key)
    : s >= 0.8 ? pickBy(['One bit\'s floating. Snow doesn\'t care, but I do.', 'Mostly sound. That ledge will be on the ground by teatime.'], key)
      : pickBy(['Half of that is held up by hope.', 'It\'s standing. I don\'t know how. Neither does it.'], key);
  const stellan = l >= 0.85 ? pickBy([`That\'s ${name}. I\'d know him anywhere. Seventy years I\'ve waited to see him again.`, `${name}, to the life. Don\'t let Ilka tell you otherwise.`], key)
    : l >= 0.55 ? pickBy([`If you squint, it\'s ${name}. I am an old man. I squint well.`, `${name}, more or less. The less is charming.`], key)
      : pickBy([`It is... a fine heap. Of the Warden of heaps.`, 'Bold. Abstract. Ilka, what is it? Don\'t tell me. I like not knowing.'], key);
  return { ilka, stellan };
}

/** This year's card, from the fair's seed. */
export function cardFor(seed: number): string { return CARD_IDS[seed % CARD_IDS.length]!; }

/** Villager entries for the board (Ilka and Stellan judge; Tobin's snow bell actually rings). */
export function sculptureRivals(seed: number): { npc: string; score: number }[] {
  return [{ npc: 'tobin', score: 62 + (seed % 15) }, { npc: 'juno', score: 40 + (seed % 16) }, { npc: 'pim', score: 21 + (seed % 9) }];
}
