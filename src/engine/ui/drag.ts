/**
 * Drag & drop state machine for item slots (pure).
 *
 *   idle --press(source)--> pending --moved past slop / (touch in scroll: held, then moved)--> dragging
 *   pending --release--> idle (it was a click)          pending --scroll gesture--> idle (scroll wins)
 *   dragging --release over a target--> idle + drop     dragging --release elsewhere / cancel--> idle
 *
 * Mouse: drag starts after `slop` px of movement. Touch: same outside scroll regions; inside a scroll region the
 * finger must rest for `holdToDrag` seconds first, otherwise the movement scrolls the list instead.
 */
import type { ItemStack } from '@/core/types';

export type DragState = 'idle' | 'pending' | 'dragging';

export interface DropResult { from: string; to: string; stack: ItemStack | null }

export const DRAG_SLOP_MOUSE = 4;
export const DRAG_SLOP_TOUCH = 7;
export const HOLD_TO_DRAG = 0.22;

export class DragMachine {
  state: DragState = 'idle';
  /** Full widget key of the source slot. */
  source: string | null = null;
  /** Local (screen-level) id of the source slot, as given to `f.slot`. */
  sourceId: string | null = null;
  stack: ItemStack | null = null;
  x = 0;
  y = 0;
  startX = 0;
  startY = 0;
  held = 0;
  private touch = false;
  private inScroll = false;
  /** Frame on which the drag became active (lets the source report `dragStart` once). */
  startedFrame = -1;
  /** Set on the frame a drop or cancel happened (readable until the next press). */
  last: DropResult | null = null;

  get active(): boolean { return this.state === 'dragging'; }

  press(source: string, sourceId: string, stack: ItemStack | null, x: number, y: number, opts: { touch?: boolean; inScroll?: boolean } = {}): void {
    this.state = 'pending';
    this.source = source; this.sourceId = sourceId; this.stack = stack;
    this.x = this.startX = x; this.y = this.startY = y;
    this.held = 0;
    this.touch = !!opts.touch; this.inScroll = !!opts.inScroll;
    this.last = null;
  }

  /**
   * Feed the pointer each frame while it is down. Returns 'start' on the frame dragging begins, 'scroll' when a touch
   * in a scroll region turned out to be a scroll gesture (the machine goes idle), else null.
   */
  move(x: number, y: number, dt: number, frame = 0): 'start' | 'scroll' | null {
    this.x = x; this.y = y;
    if (this.state !== 'pending') return null;
    this.held += dt;
    const dist = Math.hypot(x - this.startX, y - this.startY);
    const slop = this.touch ? DRAG_SLOP_TOUCH : DRAG_SLOP_MOUSE;
    if (dist <= slop) return null;
    if (this.touch && this.inScroll && this.held < HOLD_TO_DRAG) { this.reset(); return 'scroll'; }
    this.state = 'dragging';
    this.startedFrame = frame;
    return 'start';
  }

  /** Pointer released. `target` = key of the slot under the pointer (or null). Returns the drop, if any. */
  release(target: string | null, targetId: string | null = target): DropResult | null {
    if (this.state !== 'dragging' || !this.source) { this.reset(); return null; }
    const res: DropResult | null = target && target !== this.source ? { from: this.sourceId ?? this.source, to: targetId ?? target, stack: this.stack } : null;
    this.reset();
    this.last = res;
    return res;
  }

  cancel(): void { this.reset(); }

  private reset(): void {
    this.state = 'idle';
    this.source = null; this.sourceId = null; this.stack = null;
    this.held = 0;
  }
}
