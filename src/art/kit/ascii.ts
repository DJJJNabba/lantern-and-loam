/**
 * ASCII authoring: hand-place small sprites as text.
 *
 *   const c = ascii(`
 *     ..oo..
 *     .oGGo.
 *     oGgggo
 *   `, { o: 'leaf.0', G: 'leaf.4', g: 'leaf.3' });
 *
 * '.' and ' ' are transparent unless the legend maps them. Rows may be given as an array or one template string
 * (blank first/last lines and common indentation are stripped). Every row must have the same width.
 */
import { PixelCanvas, ink, type Ink } from './canvas';

export type Legend = Record<string, Ink>;

/** Normalise rows: accepts a template string or array; strips common indentation and blank edges. */
export function asciiRows(rows: string | readonly string[]): string[] {
  let lines = typeof rows === 'string' ? rows.split(/\r?\n/) : [...rows];
  if (typeof rows === 'string') {
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length));
    lines = lines.map((l) => l.slice(indent).trimEnd());
  }
  return lines;
}

/** Parse ASCII rows into a PixelCanvas. Throws with row/column on unknown characters or ragged rows. */
export function ascii(rows: string | readonly string[], legend: Legend, opts: { pad?: boolean } = {}): PixelCanvas {
  const lines = asciiRows(rows);
  if (!lines.length) throw new Error('ascii: no rows');
  const w = Math.max(...lines.map((l) => l.length));
  if (!opts.pad && typeof rows !== 'string') {
    const bad = lines.findIndex((l) => l.length !== w);
    if (bad >= 0) throw new Error(`ascii: row ${bad} has width ${lines[bad].length}, expected ${w}`);
  }
  const resolved: Record<string, number> = {};
  for (const [k, v] of Object.entries(legend)) {
    if (k.length !== 1) throw new Error(`ascii: legend key '${k}' must be one character`);
    resolved[k] = ink(v);
  }
  const c = new PixelCanvas(w, lines.length);
  lines.forEach((line, y) => {
    for (let x = 0; x < w; x++) {
      const ch = line[x] ?? ' ';
      if (ch in resolved) { c.idx[y * w + x] = resolved[ch]; continue; }
      if (ch === '.' || ch === ' ') continue;
      throw new Error(`ascii: unknown character '${ch}' at row ${y}, col ${x}`);
    }
  });
  return c;
}
