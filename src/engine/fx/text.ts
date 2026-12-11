/**
 * Floating world text ("+12", "Rare!", item names): rises with a little overshoot, holds, fades. New text that would
 * overlap older text nearby bumps the older text upward, so rapid numbers stack instead of piling into one blob.
 *
 * Positions are world px; sizes are converted from UI px with `pxRatio` (UI scale / world scale) so the stacking
 * works in world space. Drawing goes through a `UiDraw` with the font module (outlined, crisp at UI scale).
 */
import type { RGBA } from '@/core/types';
import type { UiDraw } from '@/core/render';
import { drawText, layoutText, type TextLayout } from '@/engine/ui/font';
import { ease } from './easing';

export interface FloatTextOpts {
  color?: RGBA | string;
  icon?: string;
  /** Total rise in world px. Default 14. */
  rise?: number;
  /** Seconds on screen. Default 1.1. */
  life?: number;
  font?: string;
  mapId?: string;
}

export interface FloatText {
  active: boolean;
  text: string;
  x: number;
  y: number;
  map: number;
  age: number;
  life: number;
  rise: number;
  /** Extra lift from being bumped by newer text: target and current (eased). */
  bump: number;
  bumpCur: number;
  color: RGBA | string;
  icon: string | null;
  layout: TextLayout | null;
  /** Size in UI px. */
  w: number;
  h: number;
}

const WHITE: RGBA = [0.98, 0.96, 0.9, 1];
const ICON = 16;
const GAP = 1;

export class FloatTextLayer {
  readonly items: FloatText[] = [];
  /** UI px per world px (uiView.scale / view.scale). */
  pxRatio = 1;
  private readonly order: FloatText[] = [];

  constructor(readonly max = 48, private readonly measure: (text: string, font: string) => { layout: TextLayout | null; w: number; h: number } = defaultMeasure) {}

  get count(): number { let n = 0; for (const t of this.items) if (t.active) n++; return n; }

  spawn(text: string, x: number, y: number, map: number, o: FloatTextOpts = {}): FloatText | null {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    let e = this.items.find((t) => !t.active);
    if (!e) {
      if (this.items.length < this.max) { e = blank(); this.items.push(e); }
      else { e = this.items.reduce((a, b) => (a.age / a.life > b.age / b.life ? a : b)); }
    }
    const font = o.font ?? 'body';
    let m: { layout: TextLayout | null; w: number; h: number };
    try { m = this.measure(String(text), font); } catch { m = { layout: null, w: String(text).length * 5, h: 10 }; }
    Object.assign(e, {
      active: true, text: String(text), x, y, map, age: 0, life: o.life ?? 1.1, rise: o.rise ?? 14, bump: 0, bumpCur: 0,
      color: o.color ?? WHITE, icon: o.icon ?? null, layout: m.layout, w: m.w + (o.icon ? ICON + GAP : 0), h: Math.max(m.h, o.icon ? ICON : 0),
    });
    this.stack(e);
    return e;
  }

  /** Current lift above the spawn point in world px. */
  lift(e: FloatText): number {
    const u = e.age / e.life;
    return e.rise * ease('backOut', Math.min(1, u / 0.45)) + e.rise * 0.25 * Math.max(0, u - 0.45) + e.bumpCur;
  }
  alpha(e: FloatText): number {
    const u = e.age / e.life;
    return u < 0.65 ? 1 : Math.max(0, 1 - (u - 0.65) / 0.35);
  }
  /** Rect in world px: [left, top, right, bottom]. `settled` = where it is heading (full rise + target bump), which
   *  is what stacking compares, so texts spawned at different moments stay apart once they settle. */
  rect(e: FloatText, settled = true): [number, number, number, number] {
    const w = e.w / this.pxRatio, h = e.h / this.pxRatio;
    const lift = settled ? e.rise + e.bump : this.lift(e);
    const bottom = e.y - lift;
    return [e.x - w / 2, bottom - h, e.x + w / 2, bottom];
  }

  /** Resolve overlaps among live texts of n's map: lowest (newest on ties) stay, anything above is pushed up. */
  private stack(n: FloatText): void {
    const list = this.order;
    list.length = 0;
    for (const t of this.items) if (t.active && t.map === n.map && (t === n || t.age / t.life <= 0.8)) list.push(t);
    list.sort((a, b) => this.rect(b)[3] - this.rect(a)[3] || a.age - b.age);
    for (let i = 1; i < list.length; i++) {
      const t = list[i];
      for (let pass = 0, moved = true; moved && pass < 8; pass++) {
        moved = false;
        for (let j = 0; j < i; j++) {
          const r = this.rect(t), q = this.rect(list[j]);
          if (r[2] < q[0] - 1 || r[0] > q[2] + 1) continue;
          if (r[3] > q[1] - GAP && r[1] < q[3]) { t.bump += r[3] - (q[1] - GAP); moved = true; }
        }
      }
    }
    list.length = 0;
  }

  update(dt: number): void {
    if (!(dt > 0)) return;
    const k = 1 - Math.exp(-14 * dt);
    for (const t of this.items) {
      if (!t.active) continue;
      t.age += dt;
      t.bumpCur += (t.bump - t.bumpCur) * k;
      if (t.age >= t.life) { t.active = false; t.layout = null; }
    }
  }

  clear(): void { for (const t of this.items) { t.active = false; t.layout = null; } }

  /** Draw texts of map `map`; `toUi` converts world px to UI px. */
  draw(ui: UiDraw, map: number, toUi: (x: number, y: number) => { x: number; y: number }): void {
    for (const t of this.items) {
      if (!t.active || t.map !== map) continue;
      const a = this.alpha(t);
      if (a <= 0.01) continue;
      const p = toUi(t.x, t.y - this.lift(t));
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      const left = Math.round(p.x - t.w / 2), bottom = Math.round(p.y);
      let tx = left;
      if (t.icon) {
        ui.sprite(t.icon, left, Math.round(bottom - t.h + (t.h - ICON) / 2), { alpha: a, topLeft: true });
        tx += ICON + GAP;
      }
      if (t.layout) drawText(ui, t.layout, tx + 1, Math.round(bottom - t.h + (t.h - t.layout.h) / 2), { color: t.color, outline: true, alpha: a });
    }
  }
}

function blank(): FloatText {
  return { active: false, text: '', x: 0, y: 0, map: 0, age: 0, life: 1, rise: 0, bump: 0, bumpCur: 0, color: WHITE, icon: null, layout: null, w: 0, h: 0 };
}

function defaultMeasure(text: string, font: string): { layout: TextLayout | null; w: number; h: number } {
  const layout = layoutText(text, { font });
  return { layout, w: layout.w + 2, h: layout.h + 2 };
}
