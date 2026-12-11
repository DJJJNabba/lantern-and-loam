/**
 * The credits roll (paper scroll): the game's own fictional thanks and the cast of Kettlewick with portraits.
 * Pure: builds rows from NPC defs so it is testable headless.
 */
export interface CreditRow { kind: 'title' | 'head' | 'line' | 'small' | 'cast' | 'gap'; text: string; sub?: string; npc?: string; h: number }

export interface CastEntry { id: string; name: string; fullName?: string; role?: string }

const WARDEN_LINES = [
  'Brumble, the Loam Toad', 'Pekoe, the Tea Macaque', 'Sill, the Grey Heron', 'Russet, the Cedar Fox', 'Oben, the Honey Bear',
  'Dolm, the Delving Badger', 'Tuft, the Cliff Serow', 'Vesper, the Lantern Moth', 'Hush, the Snow Owl',
];

const THANKS = [
  'the Hollen, who were very good at walls',
  'Ottilie Lark, who kept the light one winter longer than she could',
  'everyone who leaves the ninth furrow empty',
  'the ducks of Reed\'s Commons, for their patience',
  'the Kettle, for running downhill every single day',
  'and you, for looking up',
];

export function creditRows(cast: CastEntry[]): CreditRow[] {
  const rows: CreditRow[] = [];
  const gap = (h = 14) => rows.push({ kind: 'gap', text: '', h });
  gap(30);
  rows.push({ kind: 'title', text: 'Lantern & Loam', h: 26 });
  rows.push({ kind: 'line', text: 'Made by a team of AI agents orchestrated by Claude', h: 24 });
  gap(18);
  rows.push({ kind: 'head', text: 'The Village of Kettlewick', h: 22 });
  const sorted = [...cast].sort((a, b) => a.name.localeCompare(b.name));
  for (const c of sorted) rows.push({ kind: 'cast', text: c.fullName ?? c.name, sub: c.role, npc: c.id, h: 30 });
  gap(18);
  rows.push({ kind: 'head', text: 'The Wardens', h: 20 });
  for (const w of WARDEN_LINES) rows.push({ kind: 'line', text: w, h: 13 });
  gap(18);
  rows.push({ kind: 'head', text: 'And in memory of', h: 20 });
  rows.push({ kind: 'line', text: 'Ottilie Lark, 1122 - 1203', h: 13 });
  rows.push({ kind: 'small', text: 'keeper of the Loam and the Moon', h: 14 });
  gap(18);
  rows.push({ kind: 'head', text: 'With thanks to', h: 20 });
  for (const t of THANKS) rows.push({ kind: 'line', text: t, h: 13 });
  gap(40);
  rows.push({ kind: 'title', text: 'Light kept.', h: 26 });
  gap(110);
  return rows;
}

export const rowsHeight = (rows: CreditRow[]): number => rows.reduce((n, r) => n + r.h, 0);
