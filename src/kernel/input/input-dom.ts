/** Browser wiring for Input: keyboard, pointer (mouse/touch/pen), wheel, pinch, gamepads, vibration. */
import type { Input, PadSnapshot } from './input';

const isTextTarget = (t: EventTarget | null): boolean => {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable === true);
};
const ALWAYS_PREVENT = new Set(['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Backquote', 'F1', 'PageUp', 'PageDown']);

/** Attach DOM listeners. Returns a detach function. */
export function attachDomInput(input: Input, canvas: HTMLElement, win: Window = window): () => void {
  const offs: (() => void)[] = [];
  const on = <K extends keyof WindowEventMap>(t: Window | HTMLElement, type: K | string, fn: (e: never) => void, opts?: AddEventListenerOptions) => {
    t.addEventListener(type, fn as EventListener, opts);
    offs.push(() => t.removeEventListener(type, fn as EventListener, opts));
  };

  on(win, 'keydown', (e: KeyboardEvent) => {
    if (isTextTarget(e.target)) return;
    if (e.ctrlKey || e.metaKey) { if (e.code !== 'ControlLeft') return; }
    input.keyDown(e.code, e.key, e.repeat);
    if (ALWAYS_PREVENT.has(e.code) || input.isBound(e.code)) e.preventDefault();
  });
  on(win, 'keyup', (e: KeyboardEvent) => input.keyUp(e.code));
  on(win, 'blur', () => input.releaseAll());
  on(win.document as unknown as HTMLElement, 'visibilitychange', () => { if (win.document.hidden) input.releaseAll(); });

  // Pointer events. Mouse/pen: one pointer. Touch: every finger is fed separately (Input tracks the primary free
  // finger, claims and pinch). Fingers the UI overlay stops in the capture phase never arrive here.
  on(canvas, 'pointerdown', (e: PointerEvent) => {
    const type = e.pointerType as 'mouse' | 'touch' | 'pen';
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    if (type === 'touch') input.touchStart(e.pointerId, e.clientX, e.clientY);
    else input.pointerDown(e.clientX, e.clientY, e.button, type);
    e.preventDefault();
  });
  on(canvas, 'pointermove', (e: PointerEvent) => {
    const type = e.pointerType as 'mouse' | 'touch' | 'pen';
    if (type === 'touch') input.touchMove(e.pointerId, e.clientX, e.clientY);
    else input.pointerMove(e.clientX, e.clientY, type);
  });
  const up = (cancel: boolean) => (e: PointerEvent) => {
    const type = e.pointerType as 'mouse' | 'touch' | 'pen';
    if (type === 'touch') input.touchEnd(e.pointerId, cancel, e.clientX, e.clientY);
    else input.pointerUp(e.clientX, e.clientY, e.button, type);
  };
  on(canvas, 'pointerup', up(false));
  on(canvas, 'pointercancel', up(true));
  on(canvas, 'pointerleave', (e: PointerEvent) => input.pointerLeave(e.pointerType as 'mouse' | 'touch' | 'pen'));
  on(canvas, 'contextmenu', (e: Event) => e.preventDefault());
  on(canvas, 'wheel', (e: WheelEvent) => {
    const steps = Math.sign(e.deltaY) * Math.max(1, Math.round(Math.abs(e.deltaY) / 100));
    if (steps) input.wheel(steps);
    e.preventDefault();
  }, { passive: false });

  input.readPads = () => {
    const nav = win.navigator as Navigator & { getGamepads?: () => (Gamepad | null)[] };
    const out: PadSnapshot[] = [];
    for (const p of nav.getGamepads?.() ?? []) if (p && p.connected) out.push({ buttons: p.buttons.map((b) => b.value), axes: p.axes });
    return out;
  };
  input.vibrateImpl = (ms, mode) => {
    const nav = win.navigator as Navigator & { getGamepads?: () => (Gamepad | null)[] };
    if (mode === 'gamepad') {
      for (const p of nav.getGamepads?.() ?? []) {
        const act = (p as (Gamepad & { vibrationActuator?: { playEffect?(t: string, o: object): unknown } }) | null)?.vibrationActuator;
        act?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: 0.5, weakMagnitude: 0.5 });
      }
    } else if (mode === 'touch') nav.vibrate?.(ms);
  };

  return () => { for (const f of offs) f(); };
}

/** Initial mode guess: coarse pointer without a fine one = touch. */
export function guessInitialMode(win: Window = window): 'kbm' | 'touch' {
  try { return win.matchMedia('(pointer: coarse)').matches && !win.matchMedia('(pointer: fine)').matches ? 'touch' : 'kbm'; }
  catch { return 'kbm'; }
}
