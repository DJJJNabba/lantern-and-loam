/**
 * Shared non-plant props for crop frames: seed mound, bamboo trellis, mushroom log.
 */
import { Mask, PixelCanvas, hash3, outline, type Ink } from '@/art/kit';

/** Small heaped earth with a dimple and a peeking seed. (cx, by) = centre x, bottom row. */
export function drawSeedMound(c: PixelCanvas, cx: number, by: number, seed: Ink = 'straw.3'): void {
  const x0 = Math.round(cx);
  const rows: [number, string][] = [
    [-4, '...dHLd...'],
    [-3, '..dLLLMd..'],
    [-2, '.dLLsMMMd.'],
    [-1, '.dMMMMDDd.'],
    [0, '..dddddd..'],
  ];
  for (const [dy, row] of rows)
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '.') continue;
      const col = ch === 'H' ? 'earth.5' : ch === 'L' ? 'earth.4' : ch === 'M' ? 'earth.3' : ch === 'D' ? 'earth.2' : ch === 'd' ? 'earth.1' : seed;
      c.set(x0 - 5 + i, by + dy, col);
    }

}

/**
 * Bamboo trellis: two weathered (straw-tan) canes with dark nodes, a lashed top rail and a lower rail, and three
 * slack twine strings for the vine. Tan against the green vine keeps both readable. Outlined (straw.0 / wood.0).
 */
export function drawTrellis(c: PixelCanvas): void {
  const top = 5, base = 28;
  const cane = (x: number): void => {
    for (let y = top; y <= base; y++) {
      const node = (y - top) % 8 === 4;
      c.set(x, y, node ? 'straw.1' : y < top + 2 ? 'straw.4' : 'straw.3');
    }
  };
  cane(2); cane(13);
  for (let x = 3; x <= 12; x++) { c.set(x, 7, 'straw.3'); }
  for (let x = 3; x <= 12; x++) { c.set(x, 18, x % 3 === 0 ? 'straw.2' : 'straw.3'); }
  c.set(1, top - 1, 'straw.4'); c.set(14, top - 1, 'straw.2'); c.set(2, top - 1, 'straw.4'); c.set(13, top - 1, 'straw.3');
  outline(c, { color: 'wood.1' });
  // lashings
  for (const [x, y] of [[2, 7], [13, 7], [2, 18], [13, 18]] as const) c.set(x, y, 'wood.3');
  // slack twine strings between the rails (thin, not outlined)
  for (const x of [5, 8, 11]) for (let y = 8; y < 28; y++) if ((y + x) % 3 !== 0 && y !== 18) c.set(x, y, 'straw.1');
  // canes stand in the ground
  c.set(2, base + 1, 'earth.1'); c.set(13, base + 1, 'earth.1');
}

/**
 * Mushroom log lying east-west: a rounded cylinder (lit upper flank, dark underside) with bark furrows running ALONG
 * the log, a pale cut end on the left showing growth rings, a knot and a stub branch, moss on the upper side.
 * `plugs` = freshly inoculated (pale spawn plugs in a row).
 */
export function drawLog(c: PixelCanvas, plugs: boolean): void {
  // long and low (13 x 9 px): it must read as a log lying on its side, never as a barrel standing up
  const y0 = 20, y1 = 28, cy = (y0 + y1) / 2;
  const body = new Mask(c.w, c.h);
  for (let y = y0; y <= y1; y++) {
    const v = (y - cy) / ((y1 - y0) / 2);
    const inset = Math.abs(v) > 0.85 ? 1 : 0;
    for (let x = 2 + inset; x <= 14 - inset; x++) body.set(x, y);
  }
  body.each((x, y) => {
    const v = (y - y0) / (y1 - y0);
    let s = v < 0.12 ? 3 : v < 0.3 ? 3 : v < 0.55 ? 2 : v < 0.8 ? 1 : 1;
    if (v < 0.3 && hash3(x, y, 21) < 0.2) s = 4;
    // furrows along the log: broken horizontal dark lines
    // bark plates: short broken furrows that run along the log, staggered so they never form hoops
    if ((y === y0 + 2 || y === y0 + 5) && hash3((x + (y === y0 + 5 ? 1 : 0)) >> 1, y, 5) < 0.55) s = Math.max(1, s - 2);
    if (y === y1 && hash3(x, y, 6) < 0.5) s = 0;
    c.set(x, y, `wood.${s}`);
  });
  // cut end (left): oval of growth rings, lit
  const ex = 2.3, ey = cy + 0.5;
  const end = new Mask(c.w, c.h).addEllipse(ex, ey, 2, 4.4);
  end.each((x, y) => {
    const d = Math.hypot((x + 0.5 - ex) / 2, (y + 0.5 - ey) / 4.4);
    c.set(x, y, d > 0.82 ? 'wood.3' : d > 0.6 ? 'wood.5' : d > 0.4 ? 'wood.4' : d > 0.2 ? 'wood.5' : 'wood.3');
  });
  // knot + stub branch
  c.set(10, y0 + 4, 'wood.1'); c.set(11, y0 + 4, 'wood.2'); c.set(10, y0 + 5, 'wood.0');
  c.set(12, y0 - 1, 'wood.3'); c.set(13, y0 - 1, 'wood.2'); c.set(13, y0 - 2, 'wood.4');
  // moss cushions on the upper flank
  for (let x = 6; x <= 13; x++) {
    const h = hash3(x, 1, 13);
    if (h < 0.5) { c.set(x, y0, 'moss.4'); if (h < 0.25) c.set(x, y0 + 1, 'moss.3'); }
  }
  c.set(8, y1, 'moss.2'); c.set(9, y1, 'moss.3');
  outline(c, {});
  // spawn plugs: small round pale dots staggered over the flank (a row of dashes read as barrel hoops)
  if (plugs) for (const [x, y] of [[6, y0 + 3], [9, y0 + 5], [12, y0 + 3]] as const) { c.set(x, y, 'paper.4'); c.set(x, y + 1, 'paper.2'); }
}
