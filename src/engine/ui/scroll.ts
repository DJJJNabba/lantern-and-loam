/**
 * Scroll region physics (pure): clamped offset, smooth wheel target, finger drag with velocity tracking, fling with
 * friction, and "keep this row visible" for keyboard/gamepad focus.
 */
export const WHEEL_STEP = 24;
const FRICTION = 5.5; // 1/s exponential decay of fling speed
const MIN_FLING = 20; // px/s below which a fling stops

export function maxScroll(viewH: number, contentH: number): number {
  return Math.max(0, Math.ceil(contentH - viewH));
}

export function clampScroll(y: number, viewH: number, contentH: number): number {
  const m = maxScroll(viewH, contentH);
  return y < 0 ? 0 : y > m ? m : y;
}

export class ScrollState {
  /** Current offset (0 = top), px. */
  y = 0;
  /** Smooth target (wheel / ensureVisible), or null. */
  target: number | null = null;
  /** Fling velocity px/s. */
  v = 0;
  dragging = false;
  viewH = 0;
  contentH = 0;
  private lastDragY = 0;
  /** Per-frame cleanup marker (the toolkit drops states that are not used for a while). */
  seen = 0;

  get max(): number { return maxScroll(this.viewH, this.contentH); }
  get scrollable(): boolean { return this.max > 0; }

  setBounds(viewH: number, contentH: number): void {
    this.viewH = viewH; this.contentH = contentH;
    this.y = clampScroll(this.y, viewH, contentH);
    if (this.target !== null) this.target = clampScroll(this.target, viewH, contentH);
  }

  wheel(steps: number): void {
    if (!steps) return;
    const base = this.target ?? this.y;
    this.target = clampScroll(base + steps * WHEEL_STEP, this.viewH, this.contentH);
    this.v = 0;
  }

  beginDrag(pointerY: number): void {
    this.dragging = true;
    this.lastDragY = pointerY;
    this.v = 0;
    this.target = null;
  }

  /** Finger/thumb moved to pointerY. `invert` = false for content drags (content follows the finger). */
  drag(pointerY: number, dt: number, ratio = -1): void {
    if (!this.dragging) return;
    const dy = (pointerY - this.lastDragY) * ratio;
    this.lastDragY = pointerY;
    this.y = clampScroll(this.y + dy, this.viewH, this.contentH);
    if (dt > 0) {
      const inst = dy / dt;
      this.v = this.v * 0.6 + inst * 0.4;
    }
  }

  endDrag(fling = true): void {
    this.dragging = false;
    if (!fling || Math.abs(this.v) < MIN_FLING * 4) this.v = 0;
  }

  /** Jump to a fraction 0..1 of the range (scrollbar track click/drag). */
  setFraction(f: number): void {
    this.y = clampScroll(f * this.max, this.viewH, this.contentH);
    this.target = null; this.v = 0;
  }

  /** Smoothly scroll so [top, bottom] (content px) is visible. */
  ensureVisible(top: number, bottom: number, margin = 4): void {
    const cur = this.target ?? this.y;
    let t = cur;
    if (top - margin < cur) t = top - margin;
    else if (bottom + margin > cur + this.viewH) t = bottom + margin - this.viewH;
    if (t !== cur) this.target = clampScroll(t, this.viewH, this.contentH);
  }

  step(dt: number): void {
    if (this.dragging || !(dt > 0)) return;
    if (this.target !== null) {
      const k = 1 - Math.exp(-18 * dt);
      this.y += (this.target - this.y) * k;
      if (Math.abs(this.target - this.y) < 0.5) { this.y = this.target; this.target = null; }
    } else if (this.v !== 0) {
      this.y += this.v * dt;
      this.v *= Math.exp(-FRICTION * dt);
      if (Math.abs(this.v) < MIN_FLING) this.v = 0;
      const c = clampScroll(this.y, this.viewH, this.contentH);
      if (c !== this.y) { this.y = c; this.v = 0; }
    }
    this.y = clampScroll(this.y, this.viewH, this.contentH);
  }

  /** Scrollbar thumb geometry inside a track of height `trackH`: { top, h } in px. */
  thumb(trackH: number, minH = 10): { top: number; h: number } {
    if (this.contentH <= 0 || this.max <= 0) return { top: 0, h: trackH };
    const h = Math.max(minH, Math.round(trackH * Math.min(1, this.viewH / this.contentH)));
    const top = Math.round((trackH - h) * (this.y / this.max));
    return { top, h };
  }
}
