/**
 * Per-frame snapshot of everything the UI reads from `game.input`, taken in the provider's `update` BEFORE the UI
 * consumes input for gameplay. Widgets (drawn later in `drawUi`) read this, never `game.input` directly.
 */
import type { IInput, InputAction } from '@/core/services';
import type { NavDir } from './focus';

const NAV_DELAY = 0.34;
const NAV_REPEAT = 0.085;
const ALT_HOLD = 0.45;

export class UiInput {
  mode: IInput['mode'] = 'kbm';
  touch = false;
  // pointer (UI px)
  px = -9999;
  py = -9999;
  present = false;
  down = false;
  pressed = false;
  released = false;
  altDown = false;
  altPressed = false;
  wheel = 0;
  /** Pointer moved since the last frame (mouse movement switches focus highlighting off). */
  moved = false;
  // keyboard / gamepad
  nav: NavDir | null = null;
  /** Confirm pressed this frame (keys/pad use|interact, Enter, Space) — not a mouse click. */
  confirm = false;
  /** Keyboard confirm released after a short hold (fires the click) / held long (fires alt). */
  confirmClick = false;
  confirmAlt = false;
  cancel = false;
  menu = false;
  tabNext = false;
  tabPrev = false;
  /** Typed text this frame ('\b' backspace, '\n' enter). */
  text = '';
  /** Any keyboard/pad navigation or confirm happened (turns focus highlighting on). */
  keyActivity = false;

  private navHeld: Record<NavDir, number> = { up: 0, down: 0, left: 0, right: 0 };
  private navNext: Record<NavDir, number> = { up: 0, down: 0, left: 0, right: 0 };
  private confirmHeld = -1;
  private confirmAltFired = false;

  /** Read the input. `editing` = a text field has the keyboard (nav keys are letters then, not navigation). */
  snapshot(input: IInput | undefined, dt: number, editing: boolean): void {
    this.reset();
    if (!input) return;
    try { this.read(input, dt, editing); } catch { /* a broken input must never break the UI */ }
  }

  private reset(): void {
    this.pressed = this.released = this.altPressed = false;
    this.wheel = 0; this.moved = false;
    this.nav = null; this.confirm = this.confirmClick = this.confirmAlt = false;
    this.cancel = this.menu = this.tabNext = this.tabPrev = false;
    this.text = ''; this.keyActivity = false;
  }

  private read(input: IInput, dt: number, editing: boolean): void {
    this.mode = input.mode;
    this.touch = input.mode === 'touch';
    const p = input.pointer;
    const nx = p.ui.x, ny = p.ui.y;
    this.moved = Math.abs(nx - this.px) > 0.5 || Math.abs(ny - this.py) > 0.5;
    this.px = nx; this.py = ny;
    this.present = p.present;
    this.down = p.down;
    this.pressed = p.pressed;
    this.released = p.released;
    this.altDown = p.altDown;
    this.altPressed = p.altPressed;
    this.wheel = p.wheel;
    this.text = input.text();

    const pointerClick = p.pressed || p.altPressed || p.down;
    const pr = (a: InputAction) => input.pressed(a);
    this.cancel = pr('cancel');
    if (editing) return; // letters are text now; only cancel (Esc) still counts
    this.menu = pr('menu');
    this.tabNext = pr('tab_next');
    this.tabPrev = pr('tab_prev');

    // navigation with key repeat
    for (const d of NAV_DIRS) {
      if (input.down(d)) {
        if (pr(d)) { this.navHeld[d] = 0; this.navNext[d] = NAV_DELAY; if (!this.nav) this.nav = d; }
        else {
          this.navHeld[d] += dt;
          if (this.navHeld[d] >= this.navNext[d]) { this.navNext[d] += NAV_REPEAT; if (!this.nav) this.nav = d; }
        }
      } else this.navHeld[d] = 0;
    }

    // confirm: keys/pad (not the mouse buttons that share the 'use'/'interact' bindings)
    const keyConfirmPressed = !pointerClick && (pr('use') || pr('interact'));
    const textConfirm = this.text.includes('\n') || this.text.includes(' ');
    if (keyConfirmPressed) { this.confirmHeld = 0; this.confirmAltFired = false; this.confirm = true; }
    if (textConfirm) { this.confirm = true; this.confirmClick = true; }
    if (this.confirmHeld >= 0) {
      const stillDown = input.down('use') || input.down('interact');
      if (stillDown) {
        this.confirmHeld += dt;
        if (!this.confirmAltFired && this.confirmHeld >= ALT_HOLD) { this.confirmAltFired = true; this.confirmAlt = true; }
      } else {
        if (!this.confirmAltFired) this.confirmClick = true;
        this.confirmHeld = -1;
      }
    }
    this.keyActivity = this.nav !== null || this.confirm || this.tabNext || this.tabPrev;
  }
}

const NAV_DIRS: readonly NavDir[] = ['up', 'down', 'left', 'right'];
