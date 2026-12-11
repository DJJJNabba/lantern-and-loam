/**
 * Lanternfall — a paper lantern's design (pure). Paper colour, frame shape, a 1-bit motif painted on a tiny canvas
 * (MOTIF_W × MOTIF_H), the ink colour, and the two lines written on the paper (let go of / hope for).
 * Designs are plain JSON (stored per player, replicated) and encoded compactly as hex bit strings.
 */
export const MOTIF_W = 10;
export const MOTIF_H = 8;

export const PAPERS = ['amber', 'red', 'blue', 'green', 'pink', 'white'] as const;
export type Paper = typeof PAPERS[number];
export const FRAMES = ['round', 'square', 'tall'] as const;
export type FrameKind = typeof FRAMES[number];
export const INKS = ['ink', 'vermilion', 'indigo', 'moss'] as const;
export type Ink = typeof INKS[number];

/** Palette colour names used to draw each paper (body light, body mid, rim) and ink. */
export const PAPER_COLORS: Record<Paper, [string, string, string]> = {
  amber: ['amber.4', 'amber.3', 'amber.1'],
  red: ['vermilion.4', 'vermilion.3', 'vermilion.1'],
  blue: ['spirit.3', 'spirit.2', 'indigo.3'],
  green: ['tea.5', 'tea.4', 'tea.2'],
  pink: ['blossom.5', 'blossom.4', 'blossom.2'],
  white: ['paper.4', 'paper.3', 'paper.1'],
};
/** Light colour of a lit lantern of each paper (RGB 0..1) for the river's light pools and reflections. */
export const PAPER_LIGHT: Record<Paper, [number, number, number]> = {
  amber: [1, 0.7, 0.34], red: [1, 0.46, 0.3], blue: [0.55, 0.85, 1], green: [0.75, 1, 0.5], pink: [1, 0.62, 0.72], white: [1, 0.9, 0.7],
};
export const INK_COLORS: Record<Ink, string> = { ink: 'ink.1', vermilion: 'vermilion.2', indigo: 'indigo.2', moss: 'moss.2' };

export const LET_GO = ['a grudge', 'last winter', 'the fear of being new', 'an apology I never said', 'a lost thing', 'being in a hurry'] as const;
export const HOPE = ['a good harvest', 'someone coming home', 'more lights next year', 'a kind winter', 'staying', 'tea worth the climb'] as const;

export interface LanternDesign {
  paper: Paper;
  frame: FrameKind;
  ink: Ink;
  /** Hex string of MOTIF_W*MOTIF_H bits, row-major (bit set = painted). */
  bits: string;
  letGo: number;
  hope: number;
}

const NBITS = MOTIF_W * MOTIF_H;
const NHEX = Math.ceil(NBITS / 4);

export function emptyBits(): string { return '0'.repeat(NHEX); }

export function getBit(bits: string, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= MOTIF_W || y >= MOTIF_H) return false;
  const i = y * MOTIF_W + x;
  const nib = parseInt(bits[i >> 2] ?? '0', 16) || 0;
  return ((nib >> (3 - (i & 3))) & 1) === 1;
}

export function setBit(bits: string, x: number, y: number, on: boolean): string {
  if (x < 0 || y < 0 || x >= MOTIF_W || y >= MOTIF_H) return bits;
  const i = y * MOTIF_W + x;
  const k = i >> 2;
  let nib = parseInt(bits[k] ?? '0', 16) || 0;
  const m = 1 << (3 - (i & 3));
  nib = on ? nib | m : nib & ~m;
  return bits.slice(0, k) + nib.toString(16) + bits.slice(k + 1);
}

export function countBits(bits: string): number {
  let n = 0;
  for (let y = 0; y < MOTIF_H; y++) for (let x = 0; x < MOTIF_W; x++) if (getBit(bits, x, y)) n++;
  return n;
}

/** Stamps for touch convenience (and the villagers' own lanterns). '#' = painted. */
export const STAMPS: Record<string, string[]> = {
  moon: ['..........', '....###...', '...##.....', '..##......', '..##......', '...##.....', '....###...', '..........'],
  leaf: ['..........', '......##..', '....####..', '...####...', '..####....', '..##......', '.#........', '..........'],
  fish: ['..........', '..........', '...####.#.', '.##.#####.', '..######..', '...####.#.', '..........', '..........'],
  toad: ['..........', '..#....#..', '.###..###.', '.########.', '.#.####.#.', '..######..', '.##....##.', '..........'],
  wave: ['..........', '..........', '.##...##..', '#..#.#..#.', '....#....#', '..........', '.##...##..', '#..###..##'],
  ring: ['....##....', '.#......#.', '..........', '#........#', '#........#', '..........', '.#......#.', '....##....'],
  flame: ['....#.....', '....##....', '...###....', '...####...', '..#####...', '..##.##...', '...###....', '..........'],
  moth: ['..........', '.##....##.', '.###..###.', '..######..', '...####...', '..######..', '.##....##.', '..........'],
};

export function stampBits(name: string): string {
  const rows = STAMPS[name];
  let bits = emptyBits();
  if (!rows) return bits;
  rows.forEach((row, y) => { for (let x = 0; x < MOTIF_W; x++) if (row[x] === '#') bits = setBit(bits, x, y, true); });
  return bits;
}

export function defaultDesign(): LanternDesign {
  return { paper: 'amber', frame: 'round', ink: 'ink', bits: stampBits('flame'), letGo: 0, hope: 0 };
}

/** Clamp anything a client sends into a valid design (authority validation). */
export function sanitizeDesign(d: Partial<LanternDesign> | null | undefined, known: readonly Paper[] = PAPERS): LanternDesign {
  const def = defaultDesign();
  if (!d || typeof d !== 'object') return def;
  const paper = (PAPERS as readonly string[]).includes(d.paper as string) && known.includes(d.paper as Paper) ? d.paper as Paper : 'amber';
  const frame = (FRAMES as readonly string[]).includes(d.frame as string) ? d.frame as FrameKind : def.frame;
  const ink = (INKS as readonly string[]).includes(d.ink as string) ? d.ink as Ink : def.ink;
  const bits = typeof d.bits === 'string' && /^[0-9a-f]+$/.test(d.bits) && d.bits.length === NHEX ? d.bits : def.bits;
  const idx = (v: unknown, n: number) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < n ? v : 0);
  return { paper, frame, ink, bits, letGo: idx(d.letGo, LET_GO.length), hope: idx(d.hope, HOPE.length) };
}

/** Frame silhouette: which motif-sized cells of the paper body are inside the lantern (for drawing and painting). */
export function frameMask(frame: FrameKind, x: number, y: number): boolean {
  if (frame === 'square') return true;
  if (frame === 'tall') return x >= 1 && x < MOTIF_W - 1;
  // round: clip the four corners
  const cx = (MOTIF_W - 1) / 2; const cy = (MOTIF_H - 1) / 2;
  const nx = (x - cx) / (MOTIF_W / 2); const ny = (y - cy) / (MOTIF_H / 2);
  return nx * nx + ny * ny <= 1.08;
}
