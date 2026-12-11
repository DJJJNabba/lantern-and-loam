/**
 * Layout maths for the UI toolkit (pure, DOM-free). All values are UI virtual px.
 * Screens use these to lay out inside `f.safe` without hard-coding the virtual size.
 */
import type { Rect } from '@/core/types';

/** Minimum size every screen must fit in (ARCHITECTURE §5). */
export const SAFE_W = 400;
export const SAFE_H = 216;

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

export function contains(r: Rect, x: number, y: number): boolean {
  return x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
}

export function rect(x: number, y: number, w: number, h: number): Rect { return { x, y, w, h }; }

/** Write into `out` (no allocation). */
export function setRect(out: Rect, x: number, y: number, w: number, h: number): Rect {
  out.x = x; out.y = y; out.w = w; out.h = h;
  return out;
}

/**
 * The centred safe box: at least 400x216 (or the whole screen if it is smaller), at most the whole screen,
 * integer-aligned. The box grows with the screen up to `maxW` x `maxH` so big monitors get a little more room
 * without screens stretching edge to edge.
 */
export function safeBox(w: number, h: number, out: Rect = rect(0, 0, 0, 0), maxW = 480, maxH = 270): Rect {
  const sw = Math.min(w, Math.max(SAFE_W, Math.min(maxW, w)));
  const sh = Math.min(h, Math.max(SAFE_H, Math.min(maxH, h)));
  return setRect(out, Math.floor((w - sw) / 2), Math.floor((h - sh) / 2), Math.floor(sw), Math.floor(sh));
}

/** Shrink (positive d) or grow (negative d) a rect on every side. */
export function inset(r: Rect, d: number, out: Rect = rect(0, 0, 0, 0)): Rect {
  return setRect(out, r.x + d, r.y + d, Math.max(0, r.w - d * 2), Math.max(0, r.h - d * 2));
}

/** A w x h rect centred in `outer` (integer aligned). */
export function centerIn(outer: Rect, w: number, h: number, out: Rect = rect(0, 0, 0, 0)): Rect {
  return setRect(out, outer.x + Math.floor((outer.w - w) / 2), outer.y + Math.floor((outer.h - h) / 2), w, h);
}

/** Cell `i` of a grid starting at (x, y) with `cols` columns of cw x ch cells and `gap` px between cells. */
export function gridCell(x: number, y: number, i: number, cols: number, cw: number, ch: number, gap = 0, out: Rect = rect(0, 0, 0, 0)): Rect {
  const c = cols > 0 ? i % cols : 0;
  const r = cols > 0 ? Math.floor(i / cols) : i;
  return setRect(out, x + c * (cw + gap), y + r * (ch + gap), cw, ch);
}

/** Total size of a grid of n cells. */
export function gridSize(n: number, cols: number, cw: number, ch: number, gap = 0): { w: number; h: number } {
  const c = Math.max(1, Math.min(cols, n));
  const rows = Math.max(1, Math.ceil(n / Math.max(1, cols)));
  return { w: c * cw + (c - 1) * gap, h: rows * ch + (rows - 1) * gap };
}

/** Split `r` horizontally into `n` equal cells separated by `gap`; returns cell `i` (integer widths, last absorbs rounding). */
export function splitH(r: Rect, n: number, i: number, gap = 0, out: Rect = rect(0, 0, 0, 0)): Rect {
  const cw = Math.floor((r.w - gap * (n - 1)) / Math.max(1, n));
  const x = r.x + i * (cw + gap);
  const w = i === n - 1 ? r.x + r.w - x : cw;
  return setRect(out, x, r.y, w, r.h);
}

/** Split `r` vertically into `n` equal rows separated by `gap`; returns row `i`. */
export function splitV(r: Rect, n: number, i: number, gap = 0, out: Rect = rect(0, 0, 0, 0)): Rect {
  const rh = Math.floor((r.h - gap * (n - 1)) / Math.max(1, n));
  const y = r.y + i * (rh + gap);
  const h = i === n - 1 ? r.y + r.h - y : rh;
  return setRect(out, r.x, y, r.w, h);
}

/** Intersection of two rects into `out` (w/h 0 when disjoint). */
export function intersect(a: Rect, b: Rect, out: Rect = rect(0, 0, 0, 0)): Rect {
  const x0 = Math.max(a.x, b.x), y0 = Math.max(a.y, b.y);
  const x1 = Math.min(a.x + a.w, b.x + b.w), y1 = Math.min(a.y + a.h, b.y + b.h);
  return setRect(out, x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0));
}

/**
 * Place a w x h box next to an anchor rect (tooltips, bubbles): prefer below, else above; clamp inside `bounds`.
 */
export function placeNear(anchor: Rect, w: number, h: number, bounds: Rect, gap = 3, prefer: 'below' | 'above' = 'above', out: Rect = rect(0, 0, 0, 0)): Rect {
  const above = anchor.y - gap - h;
  const below = anchor.y + anchor.h + gap;
  let y: number;
  if (prefer === 'above') y = above >= bounds.y ? above : below;
  else y = below + h <= bounds.y + bounds.h ? below : above;
  let x = anchor.x + Math.floor((anchor.w - w) / 2);
  x = clamp(x, bounds.x, bounds.x + bounds.w - w);
  y = clamp(y, bounds.y, bounds.y + bounds.h - h);
  return setRect(out, Math.round(x), Math.round(y), w, h);
}

/** Place a w x h box at the pointer (offset down-right), flipped to stay inside bounds. */
export function placeAtPointer(px: number, py: number, w: number, h: number, bounds: Rect, out: Rect = rect(0, 0, 0, 0)): Rect {
  let x = px + 8, y = py + 10;
  if (x + w > bounds.x + bounds.w) x = px - 4 - w;
  if (y + h > bounds.y + bounds.h) y = py - 4 - h;
  return setRect(out, Math.round(clamp(x, bounds.x, bounds.x + bounds.w - w)), Math.round(clamp(y, bounds.y, bounds.y + bounds.h - h)), w, h);
}

function overlapArea(a: Rect, b: Rect): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/**
 * Place a w x h box (tooltip) next to `anchor` without covering the anchor itself or any `avoid` rect (screen
 * titles, the focused widget): tries below, above, right, left (each clamped into `bounds`) and keeps the first
 * candidate that overlaps nothing, else the one with the least overlap (covering the anchor counts 4x).
 */
export function placeAvoiding(anchor: Rect, w: number, h: number, bounds: Rect, avoid: readonly Rect[], gap = 3, prefer: 'below' | 'above' = 'below', out: Rect = rect(0, 0, 0, 0)): Rect {
  const cx = anchor.x + Math.floor((anchor.w - w) / 2), cy = anchor.y + Math.floor((anchor.h - h) / 2);
  const below = { x: cx, y: anchor.y + anchor.h + gap };
  const above = { x: cx, y: anchor.y - gap - h };
  const cands = prefer === 'below'
    ? [below, above, { x: anchor.x + anchor.w + gap, y: cy }, { x: anchor.x - gap - w, y: cy }]
    : [above, below, { x: anchor.x + anchor.w + gap, y: cy }, { x: anchor.x - gap - w, y: cy }];
  let best = -1, bestScore = Infinity;
  const tmp = rect(0, 0, w, h);
  for (let i = 0; i < cands.length; i++) {
    tmp.x = Math.round(clamp(cands[i]!.x, bounds.x, bounds.x + bounds.w - w));
    tmp.y = Math.round(clamp(cands[i]!.y, bounds.y, bounds.y + bounds.h - h));
    let score = overlapArea(tmp, anchor) * 4;
    for (const a of avoid) score += overlapArea(tmp, a);
    if (score < bestScore) { bestScore = score; best = i; if (score === 0) break; }
  }
  const c = cands[Math.max(0, best)]!;
  return setRect(out, Math.round(clamp(c.x, bounds.x, bounds.x + bounds.w - w)), Math.round(clamp(c.y, bounds.y, bounds.y + bounds.h - h)), w, h);
}

/** Shrink the screen by safe-area insets (notches) before computing the safe box. */
export function insetScreen(w: number, h: number, ins: { top: number; right: number; bottom: number; left: number }, out: Rect = rect(0, 0, 0, 0)): Rect {
  return setRect(out, ins.left, ins.top, Math.max(1, w - ins.left - ins.right), Math.max(1, h - ins.top - ins.bottom));
}

/** Minimum touch hit size (UI px) for icon-only controls such as the close button (qa-mobile). */
export const CLOSE_TOUCH = 22;

/**
 * Grow a hit rect to at least `min` x `min` around its own centre (thumbs), kept on screen (sw x sh). Pure; used by
 * small icon-only controls in touch mode so the art keeps its place while the finger target gets bigger.
 */
export function touchTarget(x: number, y: number, w: number, h: number, min: number, sw: number, sh: number, out: Rect = rect(0, 0, 0, 0)): Rect {
  const nw = Math.max(w, min), nh = Math.max(h, min);
  const nx = clamp(Math.round(x + w / 2 - nw / 2), 0, Math.max(0, sw - nw));
  const ny = clamp(Math.round(y + h / 2 - nh / 2), 0, Math.max(0, sh - nh));
  return setRect(out, nx, ny, nw, nh);
}
