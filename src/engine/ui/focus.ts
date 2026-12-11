/**
 * Spatial focus navigation (pure): pick the best focusable in a direction, like a TV remote.
 * Candidates must lie in the half-plane of the direction; the score prefers items that overlap the current item on
 * the perpendicular axis, then near ones, then well-aligned ones.
 */
export type NavDir = 'up' | 'down' | 'left' | 'right';

export interface FocusItem { id: string; x: number; y: number; w: number; h: number }

/** Index of the first item in reading order (top-most row, then left-most). */
export function firstInReadingOrder(items: readonly FocusItem[], count = items.length): number {
  let best = -1;
  for (let i = 0; i < count; i++) {
    const it = items[i];
    if (best < 0) { best = i; continue; }
    const b = items[best];
    const rowTol = Math.min(it.h, b.h) / 2;
    if (it.y < b.y - rowTol || (Math.abs(it.y - b.y) <= rowTol && it.x < b.x)) best = i;
  }
  return best;
}

/**
 * Next focus from `currentId` in `dir`. Returns the new id, `currentId` when nothing lies that way (and wrap is off),
 * or the first item in reading order when nothing is focused yet.
 */
export function pickNext(items: readonly FocusItem[], currentId: string | null, dir: NavDir, opts: { count?: number; wrap?: boolean } = {}): string | null {
  const count = opts.count ?? items.length;
  if (count <= 0) return null;
  let cur: FocusItem | null = null;
  if (currentId !== null) for (let i = 0; i < count; i++) if (items[i].id === currentId) { cur = items[i]; break; }
  if (!cur) { const f = firstInReadingOrder(items, count); return f >= 0 ? items[f].id : null; }

  const horizontal = dir === 'left' || dir === 'right';
  const sign = dir === 'right' || dir === 'down' ? 1 : -1;
  const cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2;
  let best: FocusItem | null = null;
  let bestScore = Infinity;
  for (let i = 0; i < count; i++) {
    const it = items[i];
    if (it === cur || it.id === cur.id) continue;
    const ix = it.x + it.w / 2, iy = it.y + it.h / 2;
    // primary axis: edge-to-edge gap must point the right way
    let gap: number;
    if (horizontal) gap = sign > 0 ? it.x - (cur.x + cur.w) : cur.x - (it.x + it.w);
    else gap = sign > 0 ? it.y - (cur.y + cur.h) : cur.y - (it.y + it.h);
    const centreAhead = horizontal ? (ix - cx) * sign > 0.5 : (iy - cy) * sign > 0.5;
    if (gap < -Math.min(horizontal ? cur.w : cur.h, horizontal ? it.w : it.h) / 2 || !centreAhead) continue;
    const primary = Math.max(0, gap);
    // perpendicular: overlap of spans and centre offset
    const a0 = horizontal ? cur.y : cur.x, a1 = horizontal ? cur.y + cur.h : cur.x + cur.w;
    const b0 = horizontal ? it.y : it.x, b1 = horizontal ? it.y + it.h : it.x + it.w;
    const overlap = Math.min(a1, b1) - Math.max(a0, b0);
    const off = Math.abs(horizontal ? iy - cy : ix - cx);
    const score = (overlap > 0 ? 0 : 10000) + primary + off * 2;
    if (score < bestScore) { bestScore = score; best = it; }
  }
  if (best) return best.id;
  if (!opts.wrap) return cur.id;
  // wrap: farthest item on the opposite side that overlaps on the perpendicular axis
  let far: FocusItem | null = null;
  let farScore = -Infinity;
  for (let i = 0; i < count; i++) {
    const it = items[i];
    if (it.id === cur.id) continue;
    const a0 = horizontal ? cur.y : cur.x, a1 = horizontal ? cur.y + cur.h : cur.x + cur.w;
    const b0 = horizontal ? it.y : it.x, b1 = horizontal ? it.y + it.h : it.x + it.w;
    if (Math.min(a1, b1) - Math.max(a0, b0) <= 0) continue;
    const d = horizontal ? (cx - (it.x + it.w / 2)) * sign : (cy - (it.y + it.h / 2)) * sign;
    if (d > farScore) { farScore = d; far = it; }
  }
  return far ? far.id : cur.id;
}
