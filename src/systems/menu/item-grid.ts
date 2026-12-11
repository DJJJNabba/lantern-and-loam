/**
 * ItemGrid — a reusable immediate-mode grid of item slots for any screen (bag, chests, shops, crafting, shipping,
 * offerings). Works over an `IInventory` or a plain `(ItemStack | null)[]`; reports clicks, alt-clicks (right-click /
 * long-press), focus, and drops from ANY slot of any grid (drag & drop across screens), scrolls when it has more rows
 * than fit, and gives slots a little hop on hover and when you `bounceSlot()` them.
 *
 *   import { itemGrid, slotPitch, parseSlotId } from '@/systems/menu/item-grid';
 *   const g = itemGrid(f, { id: 'sell', items: game.player.inventory, x, y, cols: 12, rows: 3,
 *     selected: sel, tip: (s) => menu.describeItem(s), filter: (s) => !!s && sellable(s) });
 *   if (g.clicked >= 0) sel = g.clicked;
 *   if (g.drop) { const from = parseSlotId(g.drop.fromId); ... call an action ... }
 *
 * Slot widget ids are `<id>:<index>` (index into `items`), so `f.drag.from` / `drop.from` identify the source.
 * Screens never mutate inventories: call actions with what the grid reports.
 */
import type { ItemStack, Rect, RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';

/** Anything with indexed slots (IInventory satisfies it). */
export interface GridItems { readonly size: number; get(i: number): ItemStack | null }
export type GridSource = GridItems | readonly (ItemStack | null)[];

export interface ItemGridOpts {
  /** Unique within the screen and stable across frames. Slot ids are `${id}:${index}`. */
  id: string;
  items: GridSource;
  x: number;
  y: number;
  cols: number;
  /** Visible rows. When the range needs more, the grid scrolls (wheel, finger drag + fling, scrollbar). Default: all. */
  rows?: number;
  /** Slot range shown: [start, start + count). Default: the whole source. */
  start?: number;
  count?: number;
  /** Slot pitch in px (slot size = pitch - gap). Default `slotPitch(f)` (19 desktop, 21 touch). */
  pitch?: number;
  /** Gap between slots. Default 1. */
  gap?: number;
  /** Highlighted slot index (absolute index into items). */
  selected?: number | null;
  /** Secondary highlight (e.g. a lifted stack waiting for its target). */
  marked?: number | null;
  /** Slots for which this returns false are dimmed and inert (still drawn). */
  filter?(stack: ItemStack | null, index: number): boolean;
  /** Tooltip for a stack: hover / keyboard focus / long-press. Return null for none. */
  tip?(stack: ItemStack, index: number): string | null;
  /** Ghost icon for an empty slot (equipment silhouettes). */
  ghost?(index: number): string | undefined;
  /** Draw extras over a slot (lock pip, key hint, badges). `r` is the slot rect. */
  decorate?(f: UiFrame, r: Rect, index: number, stack: ItemStack | null): void;
}

export interface GridDrop {
  /** Target slot (absolute index). */
  index: number;
  /** Source slot widget id (`f.drag.from`), parse with `parseSlotId`. */
  fromId: string;
  from: { grid: string; index: number } | null;
  stack: ItemStack | null;
}

export interface ItemGridResult {
  /** Absolute slot index clicked / tapped this frame, else -1. */
  clicked: number;
  /** Right-click, long-press or hold-confirm, else -1. */
  altClicked: number;
  /** Pointer over (or finger on) slot, else -1. */
  hovered: number;
  /** Keyboard/gamepad focus, else -1. */
  focused: number;
  /** Slot whose drag started this frame, else -1. */
  dragStart: number;
  /** A drag from any slot was released on one of this grid's slots. */
  drop: GridDrop | null;
  /** Area the grid occupies (including the scrollbar gutter when it scrolls). */
  rect: Rect;
  /** Slot rect of an index drawn this frame (for anchoring pop-ups), or null. */
  slotRect(index: number): Rect | null;
}

const kicks = new Map<string, { t: number; amp: number }>();
const lastHover = new Map<string, number>();
const BOUNCE_S = 0.32;

/** Default slot pitch: 19 px (18 px slots) on desktop, 21 px (20 px slots) on touch. */
export function slotPitch(f: Pick<UiFrame, 'touch'>): number { return f.touch ? 21 : 19; }

/** Size of a grid of `cols × rows` slots at a pitch (the last gap is not counted). */
export function gridSize(cols: number, rows: number, pitch: number, gap = 1): { w: number; h: number } {
  return { w: cols * pitch - gap, h: rows * pitch - gap };
}

export const slotId = (grid: string, index: number): string => `${grid}:${index}`;

/** Parse a slot widget id produced by an ItemGrid (`grid:index`). */
export function parseSlotId(id: string | null | undefined): { grid: string; index: number } | null {
  if (!id) return null;
  const k = id.lastIndexOf(':');
  if (k <= 0) return null;
  const index = Number(id.slice(k + 1));
  return Number.isInteger(index) && index >= 0 ? { grid: id.slice(0, k), index } : null;
}

/** Kick a hop on a slot (items arrived, sorted, equipped). Purely cosmetic. */
export function bounceSlot(grid: string, index: number, amp = 3): void { kicks.set(slotId(grid, index), { t: 0, amp }); }

const getAt = (src: GridSource, i: number): ItemStack | null =>
  Array.isArray(src) ? ((src as readonly (ItemStack | null)[])[i] ?? null) : (src as GridItems).get(i);
const sizeOf = (src: GridSource): number => (Array.isArray(src) ? src.length : (src as GridItems).size);

/** Vertical hop offset (≤ 0) for a slot, advancing its kick. */
function hop(key: string, dt: number, reduce: boolean): number {
  const k = kicks.get(key);
  if (!k) return 0;
  k.t += dt;
  if (k.t >= BOUNCE_S) { kicks.delete(key); return 0; }
  if (reduce) return 0;
  const p = k.t / BOUNCE_S;
  return -Math.round(k.amp * Math.sin(Math.PI * p) * (1 - p * 0.5));
}

let reduceMotion = false;
/** The menu system keeps this in sync with the `reduceMotion` setting. */
export function setGridReduceMotion(v: boolean): void { reduceMotion = v; }

export function itemGrid(f: UiFrame, o: ItemGridOpts): ItemGridResult {
  const total = sizeOf(o.items);
  const start = Math.max(0, o.start ?? 0);
  const count = Math.max(0, Math.min(total - start, o.count ?? total - start));
  const cols = Math.max(1, o.cols);
  const allRows = Math.max(1, Math.ceil(count / cols));
  const rows = Math.max(1, Math.min(allRows, o.rows ?? allRows));
  const pitch = o.pitch ?? slotPitch(f);
  const gap = o.gap ?? 1;
  const size = pitch - gap;
  const scrolls = allRows > rows;
  const gutter = scrolls ? (f.touch ? 8 : 6) : 0;
  const box = gridSize(cols, rows, pitch, gap);
  const rect: Rect = { x: o.x, y: o.y, w: box.w + gutter, h: box.h };
  const res: ItemGridResult = {
    clicked: -1, altClicked: -1, hovered: -1, focused: -1, dragStart: -1, drop: null, rect,
    slotRect: (i) => rects.get(i) ?? null,
  };
  const rects = new Map<number, Rect>();
  let oy = 0;
  if (scrolls) oy = f.scrollBegin(`${o.id}#scroll`, { x: o.x, y: o.y, w: box.w + gutter, h: box.h }, gridSize(cols, allRows, pitch, gap).h);
  const drag = f.drag ?? null;
  for (let k = 0; k < count; k++) {
    const i = start + k;
    const col = k % cols, row = Math.floor(k / cols);
    const y0 = o.y + row * pitch + oy;
    if (scrolls && (y0 + size < o.y - pitch || y0 > o.y + box.h + pitch)) continue;
    const st = getAt(o.items, i);
    const id = slotId(o.id, i);
    const r: Rect = { x: o.x + col * pitch, y: y0 + hop(id, f.dt, reduceMotion), w: size, h: size };
    rects.set(i, r);
    const ok = o.filter ? o.filter(st, i) : true;
    const sr = f.slot(id, r, st, { selected: o.selected === i, disabled: !ok, ghost: o.ghost?.(i), tip: false });
    if (o.marked === i) {
      const a = 0.55 + 0.35 * Math.sin(f.age * 7);
      const col = withAlpha(f, 'amber.3', a);
      f.draw.rect(r.x - 1, r.y - 1, r.w + 2, 2, col);
      f.draw.rect(r.x - 1, r.y + r.h - 1, r.w + 2, 2, col);
      f.draw.rect(r.x - 1, r.y + 1, 2, r.h - 2, col);
      f.draw.rect(r.x + r.w - 1, r.y + 1, 2, r.h - 2, col);
    }
    o.decorate?.(f, r, i, st);
    if (sr.clicked) res.clicked = i;
    if (sr.altClicked) res.altClicked = i;
    if (sr.focused) res.focused = i;
    if (sr.dragStart) res.dragStart = i;
    if (sr.hovered) res.hovered = i;
    if (sr.dropped && drag) res.drop = { index: i, fromId: drag.from, from: parseSlotId(drag.from), stack: drag.stack };
    if ((sr.hovered || sr.focused) && st && !drag && o.tip) {
      const t = o.tip(st, i);
      if (t) f.tooltip(t);
    }
  }
  if (scrolls) f.scrollEnd();
  // hover hop: kick once when the pointer arrives on a new slot
  const hv = res.hovered >= 0 ? res.hovered : res.focused;
  if (hv !== (lastHover.get(o.id) ?? -1)) {
    if (hv >= 0 && getAt(o.items, hv) && !f.touch) bounceSlot(o.id, hv, 1.5);
    lastHover.set(o.id, hv);
  }
  return res;
}

/** Hint text per input mode (docs/design/ui_style.md §8): mouse+keyboard, touch, and gamepad (defaults to kbm). */
export interface InputHints { kbm: string; touch: string; pad?: string }

/**
 * Pick the hint line for the active input mode, so a gamepad player never reads "click" and a phone never reads
 * "right-click":  f.text(inputHint(game, f, { kbm: 'Click to ship', touch: 'Tap to ship', pad: 'A: ship' }), …)
 */
export function inputHint(game: { input?: { mode?: string } } | null | undefined, f: Pick<UiFrame, 'touch'>, h: InputHints): string {
  if (f.touch) return h.touch;
  let mode: string | undefined;
  try { mode = game?.input?.mode; } catch { mode = undefined; }
  return mode === 'gamepad' && h.pad ? h.pad : mode === 'touch' ? h.touch : h.kbm;
}

/**
 * Font for captions/hints (qa-mobile M-17): `small` (5 px caps) unless it would render under ~9 CSS px — phones whose
 * UI scale per CSS px is below 1.8 (iPhone SE 1.5, iPhone 14 1.67) — then `body`. Desktop and tablets keep `small`.
 * Layouts that switch must leave room for the 10 px body line (`captionLine`).
 */
export function captionFont(game: { renderer?: { uiView?: { scale: number } } } | null | undefined, f: Pick<UiFrame, 'touch'>): 'small' | 'body' {
  if (!f.touch) return 'small';
  let s = 0;
  try { s = game?.renderer?.uiView?.scale ?? 0; } catch { s = 0; }
  const dpr = Number((globalThis as { devicePixelRatio?: number }).devicePixelRatio) || 1;
  return s > 0 && s / dpr < 1.8 ? 'body' : 'small';
}
/** Line height of `captionFont` (7 for small, 10 for body). */
export const captionLine = (font: 'small' | 'body'): number => (font === 'body' ? 10 : 7);

let colorOf: ((name: string) => RGBA) | null = null;
/** Palette lookup used for grid accents (the menu system passes `game.ui.color`). */
export function setGridColors(fn: ((name: string) => RGBA) | null): void { colorOf = fn; }

function withAlpha(_f: UiFrame, name: string, a: number): RGBA {
  let c: RGBA | undefined;
  try { c = colorOf?.(name); } catch { c = undefined; }
  return c ? [c[0], c[1], c[2], a] : [0.95, 0.72, 0.3, a];
}
