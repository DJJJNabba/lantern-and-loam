/**
 * FrameCore: the immediate-mode machinery behind UiFrame — primitives (text, panel, sprite, item, bar), the hit /
 * hover / press / click / focus core every widget uses, scroll regions, tooltips, springs and close.
 * Widgets (button, slot, ...) live in widgets.ts on top of this.
 */
import type { UiDraw } from '@/core/render';
import type { ItemStack, Rect } from '@/core/types';
import type { TextOpts } from '@/core/ui';
import { drawText, type DrawTextOptions, type TextLayout } from '@/engine/ui/font';
import { springStep } from './anim';
import { setRect } from './geom';
import type { Layer } from './layer';
import { HIT_BLOCK, HIT_FOCUS, HIT_SCROLL, type UiRuntime } from './runtime';
import type { ScrollState } from './scroll';
import type { TransformDraw } from './tdraw';

export interface Interaction { key: string; hovered: boolean; clicked: boolean; altClicked: boolean; down: boolean; focused: boolean; pressed: boolean }
export interface HitResult { hovered: boolean; clicked: boolean; altClicked: boolean; down: boolean; focused: boolean }

interface ScrollFrame { s: ScrollState; id: string; key: string; x: number; y: number; w: number; h: number }
interface ClipRect { x: number; y: number; w: number; h: number }

const RING = 16;
const NUM_CACHE: string[] = [];
export function numStr(n: number): string {
  if (n >= 0 && n < 10000 && Number.isInteger(n)) return (NUM_CACHE[n] ??= formatNumber(n));
  return formatNumber(n);
}

/** Thousands-grouped number for display: 1250 -> "1,250", -12000.5 -> "-12,000.5". */
export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  const neg = n < 0;
  const [int, frac] = String(Math.abs(n)).split('.');
  let s = int!;
  if (s.length > 3 && !s.includes('e')) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + s + (frac ? `.${frac}` : '');
}

const ELLIPSIS = '…';
const FIT_CACHE = new Map<string, string>();
/**
 * `text` shortened with an ellipsis so it measures at most `maxW` (plain text; markup is measured but cut as
 * characters). Returns the text unchanged when it fits. `measure` = the frame's measure.
 */
export function ellipsize(text: string, maxW: number, measure: (s: string) => { w: number }): string {
  if (!text || measure(text).w <= maxW) return text;
  let lo = 0, hi = text.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (measure(text.slice(0, mid).trimEnd() + ELLIPSIS).w <= maxW) lo = mid; else hi = mid - 1;
  }
  return lo > 0 ? text.slice(0, lo).trimEnd() + ELLIPSIS : ELLIPSIS;
}

export class FrameCore {
  w = 0;
  h = 0;
  safe: Rect = { x: 0, y: 0, w: 0, h: 0 };
  touch = false;
  age = 0;
  dt = 0;
  draw!: UiDraw;

  protected L!: Layer;
  protected td!: TransformDraw;
  protected readonly ix: Interaction = { key: '', hovered: false, clicked: false, altClicked: false, down: false, focused: false, pressed: false };
  private readonly hitRing: HitResult[] = Array.from({ length: RING }, () => ({ hovered: false, clicked: false, altClicked: false, down: false, focused: false }));
  private hitRingI = 0;
  private readonly dto: DrawTextOptions = {};
  private readonly clips: ClipRect[] = [];
  private clipDepth = 0;
  private readonly scrolls: ScrollFrame[] = [];
  protected scrollDepth = 0;
  private readonly spriteOpts: { frame?: number; scale?: number; alpha?: number; pal?: string | number; flipX?: boolean } = {};

  constructor(protected readonly rt: UiRuntime) {}

  /** Bind to a layer before calling its draw. */
  bind(layer: Layer, td: TransformDraw, w: number, h: number, safe: Rect, touch: boolean, dt: number): void {
    this.L = layer; this.td = td; this.draw = td;
    this.w = w; this.h = h; this.safe = safe; this.touch = touch; this.dt = dt; this.age = layer.age;
    this.clipDepth = 0; this.scrollDepth = 0;
  }

  /** After the layer's draw: unwind anything left open. */
  unbind(): void {
    while (this.scrollDepth > 0) this.scrollEnd();
    this.td.resetClips();
    this.clipDepth = 0;
  }

  get layer(): Layer { return this.L; }

  // ------------------------------------------------------------------ primitives

  text(text: string, x: number, y: number, opts?: TextOpts): { w: number; h: number } {
    if (!text) return { w: 0, h: 0 };
    try {
      // typewriter text: lay out once (cached), draw up to the reveal index
      const reveal = opts?.reveal;
      const lay = this.rt.layout(text, reveal === undefined ? opts : { ...opts, reveal: undefined });
      const sc = Math.max(1, Math.round(opts?.scale ?? 1));
      let dx = x;
      if (!opts?.wrap && opts?.align === 'center') dx = x - Math.floor((lay.w * sc) / 2);
      else if (!opts?.wrap && opts?.align === 'right') dx = x - lay.w * sc;
      const o = this.dto;
      o.color = opts?.color ?? 'ink.0';
      o.shadow = opts?.shadow; o.outline = opts?.outline; o.alpha = opts?.alpha; o.scale = sc; o.reveal = reveal;
      drawText(this.draw, lay, Math.round(dx), Math.round(y), o);
      if (opts?.font === 'title' || sc > 1) this.rt.addAvoid?.(Math.round(dx) + this.td.ox, Math.round(y) + this.td.oy, lay.w * sc, lay.h * sc);
      return lay;
    } catch { return { w: 0, h: 0 }; }
  }

  /** Draw an already laid-out text (dialogue pages, cached labels). */
  drawLayout(lay: TextLayout, x: number, y: number, opts?: { color?: string; alpha?: number; shadow?: boolean | string; reveal?: number }): void {
    const o = this.dto;
    o.color = opts?.color ?? 'ink.0'; o.shadow = opts?.shadow; o.outline = undefined; o.alpha = opts?.alpha; o.scale = 1; o.reveal = opts?.reveal;
    try { drawText(this.draw, lay, Math.round(x), Math.round(y), o); } catch { /* never throw in draw */ }
  }

  /** `text` with an ellipsis when wider than `maxW` (body font; cached per text + width). */
  fit(text: string, maxW: number): string {
    if (!text) return text;
    const key = `${Math.round(maxW)}|${text}`;
    let v = FIT_CACHE.get(key);
    if (v === undefined) {
      if (FIT_CACHE.size > 2000) FIT_CACHE.clear();
      v = ellipsize(text, maxW, (t) => this.measure(t));
      FIT_CACHE.set(key, v);
    }
    return v;
  }

  measure(text: string, opts?: TextOpts): { w: number; h: number } {
    if (!text) return { w: 0, h: 0 };
    try { return this.rt.layout(text, opts); } catch { return { w: 0, h: 0 }; }
  }

  panel(r: Rect, style = 'panel'): void {
    this.rt.skin.panel(this.draw, r.x, r.y, r.w, r.h, style);
    if (style !== 'choice' && style !== 'choice.selected') this.registerHit(this.L.panelKey, '#panel', r.x, r.y, r.w, r.h, HIT_BLOCK);
  }

  sprite(id: string, x: number, y: number, opts?: { frame?: number; scale?: number; alpha?: number; pal?: string | number; center?: boolean; flipX?: boolean }): void {
    let px = x, py = y;
    if (opts?.center) {
      const sz = this.rt.spriteSize(id);
      const s = opts.scale ?? 1;
      px = x - Math.round((sz.w * s) / 2); py = y - Math.round((sz.h * s) / 2);
    }
    const o = this.spriteOpts;
    o.frame = opts?.frame; o.scale = opts?.scale; o.alpha = opts?.alpha; o.pal = opts?.pal; o.flipX = opts?.flipX;
    this.draw.sprite(id, Math.round(px), Math.round(py), o);
  }

  item(stack: ItemStack | null, x: number, y: number, opts?: { scale?: number; alpha?: number; qty?: boolean }): void {
    if (!stack || !stack.id) return;
    const s = opts?.scale ?? 1;
    const a = opts?.alpha ?? 1;
    const icon = this.rt.itemIcon(stack.id);
    x = Math.round(x); y = Math.round(y);
    if (this.rt.hasSprite(icon)) {
      const o = this.spriteOpts;
      o.frame = undefined; o.scale = s; o.alpha = a; o.pal = undefined; o.flipX = undefined;
      this.draw.sprite(icon, x, y, o);
    } else this.itemFallback(stack.id, x, y, s, a);
    const q = stack.quality ?? 0;
    if (q > 0) this.rt.skin.quality(this.draw, x - 1, y + Math.round(16 * s) - 5, q, a);
    if (opts?.qty !== false && stack.qty > 1) {
      this.text(numStr(stack.qty), x + Math.round(16 * s) + 1, y + Math.round(16 * s) - 6, { font: 'small', color: 'paper.4', outline: 'ink.0', align: 'right', alpha: a });
    }
  }

  /** Missing item art: a small labelled paper chip instead of a magenta checker. */
  private itemFallback(id: string, x: number, y: number, s: number, a: number): void {
    const sk = this.rt.skin, d = this.draw;
    const n = Math.round(14 * s), o = Math.round(1 * s);
    sk.round(d, x + o, y + o, n, n, sk.ca('wood.1', a));
    d.rect(x + o + 1, y + o + 1, n - 2, n - 2, sk.ca('paper.2', a));
    d.rect(x + o + 1, y + o + 1, n - 2, 1, sk.ca('paper.4', a));
    const ch = (id.charAt(0) || '?').toUpperCase();
    this.text(ch, x + Math.round(8 * s), y + Math.round(4 * s), { color: 'wood.1', align: 'center', alpha: a });
  }

  bar(r: Rect, fraction: number, style?: string): void {
    this.rt.skin.bar(this.draw, Math.round(r.x), Math.round(r.y), Math.round(r.w), Math.round(r.h), fraction, style ?? 'fill');
  }

  // ------------------------------------------------------------------ hit core

  /** Register a hit rect for this layer (local coords; transformed + clipped). */
  protected registerHit(key: string, id: string, x: number, y: number, w: number, h: number, flags: number): void {
    if (!this.L.active) return;
    let sx = x + this.td.ox, sy = y + this.td.oy, sw = w, sh = h;
    if (this.clipDepth > 0) {
      const c = this.clips[this.clipDepth - 1];
      const x0 = Math.max(sx, c.x), y0 = Math.max(sy, c.y);
      const x1 = Math.min(sx + sw, c.x + c.w), y1 = Math.min(sy + sh, c.y + c.h);
      sx = x0; sy = y0; sw = x1 - x0; sh = y1 - y0;
      if (sw <= 0 || sh <= 0) return;
    }
    const sc = this.scrollDepth > 0 ? this.scrolls[this.scrollDepth - 1].s : null;
    this.rt.addHit(key, id, this.L, sx, sy, sw, sh, flags, sc);
  }

  /** Is the pointer inside the current hit clip (screen coords)? */
  protected pointerInClip(): boolean {
    if (this.clipDepth === 0) return true;
    const c = this.clips[this.clipDepth - 1];
    const p = this.rt.inp;
    return p.px >= c.x && p.py >= c.y && p.px < c.x + c.w && p.py < c.y + c.h;
  }

  /**
   * The interaction core: registers the rect, then reports hover / press / click / alt-click / focus for widget `id`.
   * `flags`: HIT_FOCUS (keyboard focusable), HIT_SFX (hover sound), HIT_SLOT (drop target).
   */
  protected interact(id: string, x: number, y: number, w: number, h: number, flags: number, claimsH = false): Interaction {
    const L = this.L, rt = this.rt, inp = rt.inp;
    const key = L.keyFor(id);
    const ix = this.ix;
    ix.key = key;
    ix.hovered = ix.clicked = ix.altClicked = ix.down = ix.focused = ix.pressed = false;
    if (!L.active) return ix;
    this.registerHit(key, id, x, y, w, h, flags);
    if (flags & HIT_FOCUS) {
      L.addFocusable(id, x, y, w, h, claimsH);
      this.revealInScroll(id, y, h);
    }
    const hot = rt.hotKey === key;
    if (inp.touch) ix.hovered = (hot && inp.down) || rt.tipKey === key;
    else ix.hovered = hot && inp.present;
    if (hot && inp.pressed) {
      rt.activeKey = key; rt.suppressClick = false; ix.pressed = true;
      if (rt.tipKey !== key) rt.tipKey = null;
      if (flags & HIT_FOCUS) L.focusId = id;
    }
    ix.down = rt.activeKey === key && inp.down && hot;
    if (inp.released && rt.activeKey === key && hot && !rt.suppressClick) ix.clicked = true;
    if (hot && inp.altPressed) {
      ix.altClicked = true;
      if (rt.activeKey === key) rt.suppressClick = true;
      if (inp.touch) rt.tipKey = key;
      if (flags & HIT_FOCUS) L.focusId = id;
    }
    ix.focused = rt.focusVisible && L.focusLayer && L.focusId === id && (flags & HIT_FOCUS) !== 0;
    if (ix.focused) {
      // a keyboard/pad click needs the confirm press to have started on this same widget
      if (inp.confirm) rt.confirmKey = key;
      if (inp.confirmClick && rt.confirmKey === key) { ix.clicked = true; rt.confirmKey = null; }
      if (inp.confirmAlt && rt.confirmKey === key) { ix.altClicked = true; rt.confirmKey = null; }
    }
    if (ix.hovered || ix.focused) {
      const a = L.tipAnchor;
      setRect(a, x + this.td.ox, y + this.td.oy, w, h);
      L.tipAnchorSet = true;
    }
    return ix;
  }

  /** When focus moved onto a widget inside a scroll region, scroll it into view. */
  private revealInScroll(id: string, y: number, h: number): void {
    if (this.scrollDepth === 0 || !this.L.navMoved || this.L.focusId !== id) return;
    const sf = this.scrolls[this.scrollDepth - 1];
    const top = y - sf.y + sf.s.y;
    sf.s.ensureVisible(top, top + h);
  }

  hit(id: string, r: Rect, opts?: { focusable?: boolean; tip?: string }): HitResult {
    const ix = this.interact(id, r.x, r.y, r.w, r.h, opts?.focusable === false ? 0 : HIT_FOCUS);
    const out = this.hitRing[this.hitRingI++ % RING];
    out.hovered = ix.hovered; out.clicked = ix.clicked; out.altClicked = ix.altClicked; out.down = ix.down; out.focused = ix.focused;
    if (opts?.tip && (ix.hovered || ix.focused)) this.rt.setTooltip(this.L, opts.tip);
    return out;
  }

  tooltip(text: string): void {
    if (text && this.L.active) this.rt.setTooltip(this.L, text);
  }

  anim(id: string, target: number, speed = 14): number {
    let a = this.L.anims.get(id);
    if (!a) { a = { x: target, v: 0, seen: this.rt.frameNo }; this.L.anims.set(id, a); return target; }
    a.seen = this.rt.frameNo;
    if (!Number.isFinite(target)) return a.x;
    return springStep(a, target, speed, this.dt);
  }

  focused(id: string): boolean {
    return this.rt.focusVisible && this.L.focusLayer && this.L.focusId === id;
  }

  focus(id: string): void {
    const L = this.L;
    L.focusReq = id;
    if (L.focusId === null || (L.prevFocusCount > 0 && !L.hasPrevFocusable(L.focusId))) L.focusId = id;
  }

  close(result?: unknown): void { this.rt.closeLayer(this.L, result); }

  // ------------------------------------------------------------------ clipping + scroll

  protected pushClip(x: number, y: number, w: number, h: number): void {
    this.draw.pushClip(x, y, w, h);
    let c = this.clips[this.clipDepth];
    if (!c) { c = { x: 0, y: 0, w: 0, h: 0 }; this.clips[this.clipDepth] = c; }
    let sx = x + this.td.ox, sy = y + this.td.oy, sw = w, sh = h;
    if (this.clipDepth > 0) {
      const p = this.clips[this.clipDepth - 1];
      const x0 = Math.max(sx, p.x), y0 = Math.max(sy, p.y);
      sw = Math.max(0, Math.min(sx + sw, p.x + p.w) - x0); sh = Math.max(0, Math.min(sy + sh, p.y + p.h) - y0);
      sx = x0; sy = y0;
    }
    c.x = sx; c.y = sy; c.w = sw; c.h = sh;
    this.clipDepth++;
  }

  protected popClip(): void {
    if (this.clipDepth <= 0) return;
    this.clipDepth--;
    this.draw.popClip();
  }

  scrollBegin(id: string, r: Rect, contentHeight: number): number {
    const L = this.L, rt = this.rt, inp = rt.inp;
    const s = L.scroll(id, rt.frameNo);
    s.setBounds(r.h, Number.isFinite(contentHeight) ? contentHeight : r.h);
    const key = L.keyFor(id);
    const barKey = L.keyFor(L.subId(id, 0));
    this.registerHit(key, id, r.x, r.y, r.w, r.h, HIT_SCROLL | HIT_BLOCK);
    if (L.active) {
      if (rt.wheelTarget === key && inp.wheel) { s.wheel(inp.wheel); rt.sfx('ui.scroll', 0.25); }
      const sx = r.x + this.td.ox, sy = r.y + this.td.oy;
      const inside = inp.px >= sx && inp.py >= sy && inp.px < sx + r.w && inp.py < sy + r.h && this.pointerInClip();
      if (inp.pressed && inside) { rt.scrollCandidate = s; rt.scrollPressY = inp.py; }
      if (rt.scrollCandidate === s && rt.activeKey !== barKey) {
        if (inp.down) {
          if (s.dragging) s.drag(inp.py, this.dt);
          else if (s.scrollable && rt.drag.state === 'idle' && Math.abs(inp.py - rt.scrollPressY) > (inp.touch ? 6 : 5)) {
            s.beginDrag(inp.py);
            rt.suppressClick = true;
          }
        } else {
          if (s.dragging) s.endDrag(true);
          rt.scrollCandidate = null;
        }
      }
    }
    s.step(this.dt);
    this.pushClip(r.x, r.y, r.w, r.h);
    let sf = this.scrolls[this.scrollDepth];
    if (!sf) { sf = { s, id, key, x: r.x, y: r.y, w: r.w, h: r.h }; this.scrolls[this.scrollDepth] = sf; }
    else { sf.s = s; sf.id = id; sf.key = key; sf.x = r.x; sf.y = r.y; sf.w = r.w; sf.h = r.h; }
    this.scrollDepth++;
    return -Math.round(s.y);
  }

  scrollEnd(): void {
    if (this.scrollDepth <= 0) return;
    const sf = this.scrolls[--this.scrollDepth];
    this.popClip();
    const s = sf.s;
    if (!s.scrollable) return;
    const sk = this.rt.skin, inp = this.rt.inp;
    const tw = this.touch ? 4 : 3;
    const tx = sf.x + sf.w - tw - 1, ty = sf.y + 1, th = sf.h - 2;
    const th2 = s.thumb(th, 10);
    // scrollbar interaction (hit area wider than the drawn bar for fingers)
    const hitW = this.touch ? 14 : 8;
    const ix = this.interact(this.L.subId(sf.id, 0), sf.x + sf.w - hitW, sf.y, hitW, sf.h, 0);
    if (ix.pressed) {
      const local = inp.py - this.td.oy - ty;
      if (local >= th2.top && local < th2.top + th2.h) s.beginDrag(inp.py);
      else { s.setFraction((local - th2.h / 2) / Math.max(1, th - th2.h)); s.beginDrag(inp.py); }
    }
    if (this.rt.activeKey === ix.key) {
      if (inp.down && s.dragging) s.drag(inp.py, this.dt, s.max / Math.max(1, th - th2.h));
      else if (!inp.down && s.dragging) s.endDrag(false);
    }
    sk.panel(this.draw, tx, ty, tw, th, 'scroll.track');
    sk.panel(this.draw, tx, ty + th2.top, tw, th2.h, ix.hovered || this.rt.activeKey === ix.key ? 'scroll.thumb.hover' : 'scroll.thumb');
  }

  /** Current scroll region (innermost) or null. */
  protected currentScroll(): ScrollState | null {
    return this.scrollDepth > 0 ? this.scrolls[this.scrollDepth - 1].s : null;
  }
}
