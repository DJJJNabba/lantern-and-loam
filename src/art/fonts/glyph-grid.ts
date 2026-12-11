/**
 * Builds a bitmap font sprite from ASCII glyph grids. Self-contained (does not use the art kit).
 *
 * GRID FORMAT (one string, blocks separated by blank lines):
 *
 *     >1                  optional: first row of this block inside the cell (default 0); missing rows are blank
 *     A B C               header: one character per glyph, separated by spaces
 *     .###. ####. .###.   one line per pixel row: one token per glyph, '#' = ink, '.' = empty
 *     #...# #...# #...#
 *
 * A glyph's width is its token length. Every frame is a cellW x cellH image (cellW = widest glyph) drawn in
 * PAL_WHITE so the renderer can tint it. Advance = width + tracking unless overridden.
 */
import type { BakedSprite, IndexedImage, SpriteSource } from '@/core/art';
import { PAL_WHITE } from '@/core/art';
import type { FontGlyph, FontMetrics } from '@/engine/ui/font/types';

export interface FontSpec {
  /** Sprite id, 'font.<name>'. */
  id: string;
  cellH: number;
  baseline: number;
  lineHeight: number;
  space: number;
  capHeight: number;
  xHeight: number;
  /** Italic shear: 1 px to the right every `slant` rows above the baseline. */
  slant?: number;
  /** Gap between glyphs. Default 1. */
  tracking?: number;
  /** Faux-bold extra advance. Default 1. */
  bold?: number;
  grids: string;
  overrides?: Record<string, { advance?: number; left?: number }>;
  /** Extra characters that reuse another glyph ('‘' -> "'"). */
  aliases?: Record<string, string>;
  /** Pairs to auto-kern from the glyph shapes (tighten until 1 px of air remains, at most kernMax). */
  kernPairs?: string;
  kernMax?: number;
  /** Manual kerning; wins over auto values. */
  kerning?: Record<string, number>;
}

export interface ParsedGlyph {
  ch: string;
  w: number;
  /** cellH rows x w columns. */
  rows: boolean[][];
}

export function parseGrids(src: string, cellH: number, fontId = 'font'): ParsedGlyph[] {
  const out: ParsedGlyph[] = [];
  const seen = new Set<string>();
  const blocks: string[][] = [];
  let cur: string[] = [];
  for (const raw of src.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { if (cur.length) blocks.push(cur); cur = []; continue; }
    cur.push(line);
  }
  if (cur.length) blocks.push(cur);

  for (const block of blocks) {
    let start = 0;
    let lines = block;
    const dir = /^>(\d+)$/.exec(lines[0]);
    if (dir) { start = Number(dir[1]); lines = lines.slice(1); }
    const header = lines[0].split(/\s+/);
    for (const h of header) if (Array.from(h).length !== 1) throw new Error(`${fontId}: header token "${h}" must be one character (block "${lines[0]}")`);
    const rows = lines.slice(1).map((l) => l.split(/\s+/));
    if (start + rows.length > cellH) throw new Error(`${fontId}: block "${lines[0]}" has ${rows.length} rows from row ${start}, cell is ${cellH}`);
    rows.forEach((r, i) => {
      if (r.length !== header.length) throw new Error(`${fontId}: block "${lines[0]}" row ${start + i} has ${r.length} cells, expected ${header.length}`);
    });
    header.forEach((ch, g) => {
      if (seen.has(ch)) throw new Error(`${fontId}: duplicate glyph "${ch}"`);
      seen.add(ch);
      const w = rows.length ? rows[0][g].length : 0;
      const grid: boolean[][] = [];
      for (let y = 0; y < cellH; y++) {
        const tok = y >= start && y - start < rows.length ? rows[y - start][g] : null;
        if (tok !== null && tok.length !== w) throw new Error(`${fontId}: glyph "${ch}" row ${y} is ${tok.length} wide, expected ${w}`);
        if (tok !== null && /[^#.]/.test(tok)) throw new Error(`${fontId}: glyph "${ch}" row ${y} has characters other than # and .`);
        grid.push(Array.from({ length: w }, (_, x) => tok !== null && tok[x] === '#'));
      }
      out.push({ ch, w, rows: grid });
    });
  }
  return out;
}

/** Leftmost/rightmost ink column per row (-1 / -1 when the row is empty). */
function profile(g: ParsedGlyph): { l: number[]; r: number[] } {
  const l: number[] = [], r: number[] = [];
  for (const row of g.rows) {
    let a = -1, b = -1;
    row.forEach((on, x) => { if (on) { if (a < 0) a = x; b = x; } });
    l.push(a); r.push(b);
  }
  return { l, r };
}

/**
 * Kerning for pair (a, b): how much to add to a's advance so that the closest ink of the two glyphs keeps
 * one empty pixel between them, also diagonally (a's profile is dilated one row up and down). Never positive.
 */
export function autoKernPair(a: ParsedGlyph, b: ParsedGlyph, advA: number, leftA: number, leftB: number, max: number, gap = 1): number {
  const pa = profile(a), pb = profile(b);
  const h = a.rows.length;
  let need = -Infinity;
  for (let y = 0; y < h; y++) {
    if (pb.l[y] < 0) continue;
    let ra = -1;
    for (let d = -1; d <= 1; d++) { const yy = y + d; if (yy >= 0 && yy < h && pa.r[yy] > ra) ra = pa.r[yy]; }
    if (ra < 0) continue;
    // ink of b at x = advA + k + leftB + l, ink of a at x = leftA + ra; want gap >= 1 empty px.
    const k = leftA + ra + 1 + gap - (advA + leftB + pb.l[y]);
    if (k > need) need = k;
  }
  if (need === -Infinity) return 0; // no rows in common: leave the pair alone
  return Math.min(0, Math.max(-max, need));
}

/**
 * Shear a glyph to the right: rows above the baseline move right by 1 px every `every` rows (descenders move left).
 * Returns the sheared glyph and how far its baseline moved right inside the new grid.
 */
export function slantGlyph(g: ParsedGlyph, baseline: number, every: number): { glyph: ParsedGlyph; shift: number } {
  const shiftOf = (y: number) => Math.floor((baseline - 1 - y) / every);
  let lo = Infinity, hi = -Infinity;
  g.rows.forEach((row, y) => { if (row.some(Boolean)) { lo = Math.min(lo, shiftOf(y)); hi = Math.max(hi, shiftOf(y)); } });
  if (lo === Infinity) return { glyph: g, shift: 0 };
  const w = g.w + hi - lo;
  const rows = g.rows.map((row, y) => {
    const out = new Array<boolean>(w).fill(false);
    const s = Math.min(hi, Math.max(lo, shiftOf(y))) - lo;
    row.forEach((on, x) => { if (on) out[x + s] = true; });
    return out;
  });
  return { glyph: { ch: g.ch, w, rows }, shift: -lo };
}

export function buildFontSprite(spec: FontSpec): BakedSprite {
  const tracking = spec.tracking ?? 1;
  let parsed = parseGrids(spec.grids, spec.cellH, spec.id);
  const uprightW = new Map(parsed.map((g) => [g.ch, g.w]));
  const baseShift = new Map<string, number>();
  if (spec.slant) {
    parsed = parsed.map((g) => {
      const { glyph, shift } = slantGlyph(g, spec.baseline, spec.slant!);
      baseShift.set(g.ch, shift);
      return glyph;
    });
  }
  // +1 column so the bold variants fit.
  const cellW = Math.max(1, ...parsed.map((g) => g.w)) + 1;
  const frames: IndexedImage[] = [];
  const glyphs: Record<string, FontGlyph> = {};
  const byCh = new Map<string, ParsedGlyph>();
  for (const g of parsed) {
    const idx = new Uint8Array(cellW * spec.cellH);
    let inkW = 0;
    g.rows.forEach((row, y) => row.forEach((on, x) => { if (on) { idx[y * cellW + x] = PAL_WHITE; if (x + 1 > inkW) inkW = x + 1; } }));
    const ov = spec.overrides?.[g.ch];
    const glyph: FontGlyph = { frame: frames.length, advance: ov?.advance ?? uprightW.get(g.ch)! + tracking, w: inkW };
    const left = (ov?.left ?? 0) - (baseShift.get(g.ch) ?? 0);
    if (left) glyph.left = left;
    frames.push({ w: cellW, h: spec.cellH, idx });
    glyphs[g.ch] = glyph;
    byCh.set(g.ch, g);
  }
  // Bold variants: every pixel also inks its right neighbour, except where that would fill a 1-px counter (m, w, #).
  const boldOffset = frames.length;
  for (const g of parsed) {
    const idx = new Uint8Array(cellW * spec.cellH);
    g.rows.forEach((row, y) => {
      for (let x = 0; x <= g.w; x++) {
        const on = !!row[x], prev = !!row[x - 1], next = !!row[x + 1];
        if (on || (prev && !next)) idx[y * cellW + x] = PAL_WHITE;
      }
    });
    frames.push({ w: cellW, h: spec.cellH, idx });
  }
  for (const [alias, target] of Object.entries(spec.aliases ?? {})) {
    if (glyphs[target] && !glyphs[alias]) { glyphs[alias] = { ...glyphs[target] }; byCh.set(alias, byCh.get(target)!); }
  }

  const kerning: Record<string, number> = {};
  for (const pair of (spec.kernPairs ?? '').split(/\s+/).filter(Boolean)) {
    const [a, b] = Array.from(pair);
    const ga = byCh.get(a), gb = byCh.get(b);
    if (!ga || !gb || Array.from(pair).length !== 2) continue;
    const k = autoKernPair(ga, gb, glyphs[a].advance, glyphs[a].left ?? 0, glyphs[b].left ?? 0, spec.kernMax ?? 1, tracking);
    if (k < 0) kerning[a + b] = k;
  }
  Object.assign(kerning, spec.kerning ?? {});

  const metrics: FontMetrics = {
    lineHeight: spec.lineHeight,
    baseline: spec.baseline,
    cellW,
    cellH: spec.cellH,
    space: spec.space,
    tracking,
    capHeight: spec.capHeight,
    xHeight: spec.xHeight,
    bold: spec.bold ?? 1,
    boldOffset,
    glyphs,
    kerning,
  };
  return { id: spec.id, w: cellW, h: spec.cellH, anchor: [0, 0], frames, meta: { font: metrics } };
}

/** A SpriteSource that bakes (once) from a FontSpec. */
export function fontSource(spec: FontSpec): SpriteSource {
  let cache: BakedSprite | null = null;
  return { id: spec.id, bake: () => (cache ??= buildFontSprite(spec)) };
}
