/**
 * Native <input> overlay for text entry on touch devices (raises the on-screen keyboard). Positioned over the widget's
 * rect; nearly invisible — the toolkit keeps drawing the field itself. DOM-guarded (no-op headless).
 */
import type { Rect } from '@/core/types';

export class NativeTextInput {
  private el: HTMLInputElement | null = null;
  value = '';
  /** Called when the user presses Enter / Done or the field loses focus. */
  onDone: (() => void) | null = null;

  open(canvas: HTMLCanvasElement | null, uiW: number, uiH: number, r: Rect, value: string, max: number): void {
    this.value = value;
    if (typeof document === 'undefined' || !canvas) return;
    try {
      const el = this.el ?? this.create();
      const b = canvas.getBoundingClientRect();
      const sx = b.width / Math.max(1, uiW), sy = b.height / Math.max(1, uiH);
      Object.assign(el.style, {
        left: `${b.left + r.x * sx}px`, top: `${b.top + r.y * sy}px`, width: `${r.w * sx}px`, height: `${r.h * sy}px`, display: 'block',
      });
      el.maxLength = max;
      el.value = value;
      el.focus({ preventScroll: true });
      const n = value.length;
      el.setSelectionRange(n, n);
    } catch { /* ignore */ }
  }

  /**
   * M-07 (iOS): Safari raises the keyboard only when `focus()` runs inside the user's gesture. While a finger is DOWN
   * on a text field the toolkit arms the field; the finger's own `touchend` / `pointerup` (capture, before the canvas
   * sees it) then opens + focuses the native input synchronously and calls `onOpen` (the toolkit marks it editing).
   * Lifting outside the field's rect does nothing. Re-arming replaces the previous arm. No-op headless.
   */
  arm(canvas: HTMLCanvasElement | null, uiW: number, uiH: number, r: Rect, value: string, max: number, onOpen: () => void): void {
    if (typeof window === 'undefined' || !canvas) return;
    this.armed = { canvas, uiW, uiH, r: { x: r.x, y: r.y, w: r.w, h: r.h }, value, max, onOpen };
    if (this.armHooked) return;
    this.armHooked = true;
    const fire = (cx: number, cy: number): void => {
      const a = this.armed;
      this.armed = null;
      if (!a) return;
      try {
        const b = a.canvas.getBoundingClientRect();
        const sx = b.width / Math.max(1, a.uiW), sy = b.height / Math.max(1, a.uiH);
        const x = (cx - b.left) / sx, y = (cy - b.top) / sy;
        if (x < a.r.x - 2 || y < a.r.y - 2 || x > a.r.x + a.r.w + 2 || y > a.r.y + a.r.h + 2) return;
      } catch { return; }
      this.open(a.canvas, a.uiW, a.uiH, a.r, a.value, a.max);
      try { a.onOpen(); } catch { /* ignore */ }
    };
    window.addEventListener('touchend', (e: TouchEvent) => { const t = e.changedTouches[0]; if (t) fire(t.clientX, t.clientY); }, { capture: true });
    window.addEventListener('pointerup', (e: PointerEvent) => { if (e.pointerType !== 'mouse') fire(e.clientX, e.clientY); }, { capture: true });
  }
  /** Forget a pending arm (the finger left the field / the field is gone). */
  disarm(): void { this.armed = null; }
  get isArmed(): boolean { return this.armed !== null; }
  private armed: { canvas: HTMLCanvasElement; uiW: number; uiH: number; r: Rect; value: string; max: number; onOpen: () => void } | null = null;
  private armHooked = false;

  close(): void {
    const el = this.el;
    if (!el) return;
    try { el.style.display = 'none'; el.blur(); } catch { /* ignore */ }
  }

  private create(): HTMLInputElement {
    const el = document.createElement('input');
    el.type = 'text';
    el.autocomplete = 'off';
    el.setAttribute('autocapitalize', 'sentences');
    el.setAttribute('enterkeyhint', 'done');
    Object.assign(el.style, {
      position: 'fixed', zIndex: '20', opacity: '0.01', fontSize: '16px', border: '0', padding: '0', margin: '0',
      background: 'transparent', color: 'transparent', caretColor: 'transparent', outline: 'none', display: 'none',
    });
    el.addEventListener('input', () => { this.value = el.value; });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.onDone?.(); } });
    el.addEventListener('blur', () => { if (el.style.display !== 'none') this.onDone?.(); });
    document.body.appendChild(el);
    this.el = el;
    return el;
  }
}
