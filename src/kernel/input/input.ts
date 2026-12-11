/**
 * IInput core logic, DOM-free. Raw events (fed by input-dom.ts in the browser, or by tests) are latched once per
 * frame in `poll(dt)`: actions get down/pressed/released/held, the pointer gets UI + world coordinates.
 * A press+release that both happen between two polls still yields one `pressed` frame.
 *
 * Multi-touch: every finger is tracked separately (`touches`). `pointer` follows the PRIMARY FREE finger: the first
 * finger that landed while no other free finger was down. A finger claimed with `claimTouch(id)` (the UI touch
 * overlay's stick / buttons) never drives the pointer and never takes part in a pinch. Two free fingers = pinch
 * (`pinch` ratio per frame); the primary is then cancelled without a `released` (no accidental tap / click).
 */
import type { IInput, ISettings, Pointer } from '@/core/services';
import type { Unsub, Vec2 } from '@/core/types';
import { defaultBindings, HOTBAR_KEYS, INPUT_ACTIONS, type KernelAction } from './bindings';

export type { KernelAction } from './bindings';

export type InputMode = IInput['mode'];
export interface PadSnapshot { buttons: readonly number[]; axes: readonly number[] }
/** Converts client (CSS px) coordinates; installed from game.renderer when present. */
export interface ScreenMapper { toUi(cx: number, cy: number): Vec2; toWorld(cx: number, cy: number): Vec2 }

/** Lifecycle of a finger as seen by one frame: `start` (landed since last frame), `move`, `hold` (still), `end`, `cancel`. */
export type TouchPhase = 'start' | 'move' | 'hold' | 'end' | 'cancel';
/** One finger. Objects are reused between frames: read them during the frame, copy what you keep. */
export interface TouchPoint {
  /** Pointer id (PointerEvent.pointerId). */
  readonly id: number;
  readonly ui: Vec2;
  readonly world: Vec2;
  /** Client (CSS px) position. */
  readonly client: Vec2;
  /** UI position where the finger landed. */
  readonly startUi: Vec2;
  readonly phase: TouchPhase;
  /** Claimed by `claimTouch` (UI overlay); never drives `pointer` or `pinch`. */
  readonly claimed: boolean;
  /** This finger drives `input.pointer`. */
  readonly primary: boolean;
  /** Seconds since the finger landed. */
  readonly age: number;
}

interface TouchRec {
  id: number; ui: Vec2; world: Vec2; client: Vec2; startUi: Vec2; startClient: Vec2;
  phase: TouchPhase; claimed: boolean; primary: boolean; age: number;
  began: boolean; moved: boolean; ended: 0 | 1 | 2; reported: boolean; mapped: boolean;
}

const DEADZONE = 0.22;
const LONG_PRESS_S = 0.45;
const LONG_PRESS_SLOP = 10;
const BINDINGS_KEY = 'input.bindings';
/** Touch id used by the legacy single-touch feed `pointerDown(x, y, b, 'touch')`. */
export const LEGACY_TOUCH_ID = -1;

interface ActionState { down: boolean; pressed: boolean; released: boolean; held: number }

export class Input implements IInput {
  // ---- raw state (between polls)
  private readonly rawDown = new Set<string>();
  private readonly rawPressed = new Set<string>();
  private readonly padDown = new Set<string>();
  private readonly virtualDown = new Set<KernelAction>();
  private readonly virtualPressed = new Set<KernelAction>();
  private virtualMove: Vec2 | null = null;
  private readonly virtualMoveV: Vec2 = { x: 0, y: 0 };
  private stick: Vec2 = { x: 0, y: 0 };
  private textQueue = '';
  private wheelQueue = 0;
  private pinchQueue = 1;
  private readonly client = { x: 0, y: 0 };
  private present = false;
  private touchStartPos: { x: number; y: number } | null = null;
  private readonly touchStartV = { x: 0, y: 0 };
  private longPressFired = false;
  private touchDownTime = 0;
  /** The primary finger was cancelled (claimed / pinch): the next poll reports no `released`. */
  private suppressRelease = false;

  // ---- touches
  private readonly recs: TouchRec[] = [];
  private readonly recPool: TouchRec[] = [];
  private readonly touchList: TouchRec[] = [];
  private primaryRec: TouchRec | null = null;
  private pinchA: TouchRec | null = null;
  private pinchB: TouchRec | null = null;
  private pinchDist = 0;

  // ---- raw capture / held / typing
  private captureReq: { resolve: (code: string | null) => void; cancel: readonly string[]; mouse: boolean; pads: boolean } | null = null;
  private readonly padPrev = new Set<string>();
  /** Pad buttons swallowed by a capture until released. */
  private readonly swallowPad = new Set<string>();
  private readonly rawHeldT = new Map<string, number>();
  private anyHeldT = 0;
  private anyWas = false;
  private readonly typingOwners = new Set<string>();

  // ---- per-frame state
  private readonly st = new Map<KernelAction, ActionState>();
  private readonly consumed = new Set<string>();
  private frameText = '';
  private hotbar = -1;
  private readonly ptr = { ui: { x: 0, y: 0 }, world: { x: 0, y: 0 }, down: false, pressed: false, released: false, altDown: false, altPressed: false, wheel: 0, present: false };
  /** Two-finger pinch zoom ratio this frame (1 = none). */
  pinch = 1;
  /** Bumps on every raw input event (keys, mouse, wheel, fingers, pad buttons/sticks): idle detection (battery). */
  activity = 0;

  private _mode: InputMode;
  private forced: InputMode | null = null;
  private readonly modeFns = new Set<(m: InputMode) => void>();
  private binds: Record<KernelAction, string[]>;
  private codeToActions = new Map<string, KernelAction[]>();
  mapper: ScreenMapper | null = null;
  /** Hardware hooks (installed by input-dom.ts). */
  readPads: () => PadSnapshot[] = () => [];
  vibrateImpl: (ms: number, mode: InputMode) => void = () => {};

  readonly pointer: Pointer;

  constructor(private readonly settings?: ISettings, initialMode: InputMode = 'kbm') {
    this._mode = initialMode;
    this.binds = defaultBindings();
    const saved = settings?.get<Partial<Record<KernelAction, string[]>> | null>(BINDINGS_KEY, null);
    if (saved && typeof saved === 'object') for (const a of INPUT_ACTIONS) if (Array.isArray(saved[a])) this.binds[a] = saved[a]!.slice();
    this.reindex();
    for (const a of INPUT_ACTIONS) this.st.set(a, { down: false, pressed: false, released: false, held: 0 });
    const self = this;
    const pc = () => this.consumed.has('pointer');
    this.pointer = {
      get ui() { return self.ptr.ui; },
      get world() { return self.ptr.world; },
      get down() { return !pc() && self.ptr.down; },
      get pressed() { return !pc() && self.ptr.pressed; },
      get released() { return !pc() && self.ptr.released; },
      get altDown() { return !pc() && self.ptr.altDown; },
      get altPressed() { return !pc() && self.ptr.altPressed; },
      get wheel() { return pc() ? 0 : self.ptr.wheel; },
      get present() { return self.ptr.present; },
    };
  }

  // ------------------------------------------------------------------ IInput
  get mode(): InputMode { return this.forced ?? this._mode; }
  get isTouch(): boolean { return this.mode === 'touch'; }
  down(a: KernelAction): boolean { return !this.consumed.has(a) && !!this.st.get(a)?.down; }
  pressed(a: KernelAction): boolean { return !this.consumed.has(a) && !!this.st.get(a)?.pressed; }
  released(a: KernelAction): boolean { return !this.consumed.has(a) && !!this.st.get(a)?.released; }
  held(a: KernelAction): number { return this.consumed.has(a) ? 0 : this.st.get(a)?.held ?? 0; }

  move(): Vec2 {
    if (this.virtualMove) return clampLen(this.virtualMove);
    if (Math.hypot(this.stick.x, this.stick.y) > DEADZONE) return clampLen(this.stick);
    const x = (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0);
    const y = (this.down('down') ? 1 : 0) - (this.down('up') ? 1 : 0);
    if (!x && !y) return { x: 0, y: 0 };
    const l = Math.hypot(x, y);
    return { x: x / l, y: y / l };
  }

  hotbarPick(): number { return this.hotbar; }
  consume(a: KernelAction | 'pointer'): void { this.consumed.add(a); }
  setVirtual(a: KernelAction, down: boolean): void {
    if (down && !this.virtualDown.has(a)) this.virtualPressed.add(a);
    if (down) this.virtualDown.add(a); else this.virtualDown.delete(a);
  }
  setVirtualMove(v: Vec2 | null): void {
    if (v) { this.virtualMoveV.x = v.x; this.virtualMoveV.y = v.y; this.virtualMove = this.virtualMoveV; } else this.virtualMove = null;
  }
  bindings(): Record<KernelAction, string[]> {
    const out = {} as Record<KernelAction, string[]>;
    for (const a of INPUT_ACTIONS) out[a] = this.binds[a].slice();
    return out;
  }
  rebind(a: KernelAction, codes: string[]): void {
    this.binds[a] = codes.slice();
    this.reindex();
    this.settings?.set(BINDINGS_KEY, this.bindings());
  }
  /** Restore all default bindings. */
  resetBindings(): void { this.binds = defaultBindings(); this.reindex(); this.settings?.set(BINDINGS_KEY, null); }
  text(): string { return this.frameText; }
  vibrate(ms: number): void { try { this.vibrateImpl(ms, this.mode); } catch { /* unsupported */ } }
  onModeChange(fn: (mode: InputMode) => void): Unsub { this.modeFns.add(fn); return () => this.modeFns.delete(fn); }

  // ------------------------------------------------------------------ raw capture, held time, typing
  /**
   * Resolve with the code of the next key (or pad button; mouse buttons with `{ mouse: true }`) pressed — for
   * rebinding screens. That press is swallowed (it fires no action this frame). Escape (or any code in `cancel`)
   * resolves null. A newer call cancels an older pending one (null). `cancelCapture()` aborts.
   *   const code = await kernelOf(game)!.input.captureNextKey();  if (code) input.rebind('use', [code]);
   */
  captureNextKey(opts: { cancel?: readonly string[]; mouse?: boolean; pads?: boolean } = {}): Promise<string | null> {
    this.captureReq?.resolve(null);
    return new Promise((resolve) => {
      this.captureReq = { resolve, cancel: opts.cancel ?? ['Escape'], mouse: !!opts.mouse, pads: opts.pads !== false };
    });
  }
  cancelCapture(): void { const r = this.captureReq; this.captureReq = null; r?.resolve(null); }
  get capturing(): boolean { return this.captureReq !== null; }
  private tryCapture(code: string, kind: 'key' | 'mouse' | 'pad'): boolean {
    const r = this.captureReq;
    if (!r || (kind === 'mouse' && !r.mouse) || (kind === 'pad' && !r.pads)) return false;
    this.captureReq = null;
    r.resolve(r.cancel.includes(code) ? null : code);
    return true;
  }

  /**
   * Seconds a RAW input has been held, ignoring bindings and `consume` (skip-hold on cutscenes / dialogue): with a
   * code ('Space', 'Mouse0', 'Pad0', 'Touch') that code; without, ANY key, mouse button, pad button or finger.
   */
  heldRaw(code?: string): number { return code === undefined ? this.anyHeldT : this.rawHeldT.get(code) ?? 0; }

  /**
   * A text field has the keyboard (`owner` = any id; the UI sets 'ui' while a text input edits). While any owner
   * types, printable keys only produce `text()` and fire no actions (no `interact` from typing an 'e'); Escape,
   * Enter, Backspace, Tab and arrows still latch.
   */
  setTyping(owner: string, on: boolean): void { if (on) this.typingOwners.add(owner); else this.typingOwners.delete(owner); }
  get typing(): boolean { return this.typingOwners.size > 0; }

  /** Something is held right now (key, mouse button, pad button/stick, finger, virtual button): never idle. */
  get engaged(): boolean {
    return this.rawDown.size > 0 || this.padDown.size > 0 || this.recs.length > 0 || this.virtualDown.size > 0 || this.virtualMove !== null;
  }

  /** Force a mode (debug `touch=1`); null releases it. */
  forceMode(m: InputMode | null): void { const before = this.mode; this.forced = m; if (this.mode !== before) this.fireMode(); }

  // ------------------------------------------------------------------ touches (public)
  /** Every finger this frame (incl. fingers that ended this frame, phase `end`/`cancel`). Reused array. */
  get touches(): readonly TouchPoint[] { return this.touchList; }

  /**
   * Claim a finger for a UI control (virtual stick, on-screen button). A claimed finger never drives `pointer` and
   * never pinches; if it was the primary pointer, the pointer is cancelled without a `released`. Returns false for
   * an unknown id. Claim from the DOM handler or right after `poll` (before gameplay reads the pointer).
   */
  claimTouch(id: number): boolean {
    const r = this.findRec(id);
    if (!r || r.ended) return false;
    if (r.claimed) return true;
    r.claimed = true;
    if (r === this.primaryRec) this.cancelPrimary();
    this.recomputePinch();
    return true;
  }
  /** Release a claim (the finger stays non-primary until it lifts). */
  unclaimTouch(id: number): void { const r = this.findRec(id); if (r) { r.claimed = false; this.recomputePinch(); } }
  isClaimed(id: number): boolean { return !!this.findRec(id)?.claimed; }

  // ------------------------------------------------------------------ raw feed (DOM layer / tests)
  keyDown(code: string, key?: string, repeat = false): void {
    this.activity++;
    this.setMode('kbm');
    if (!repeat && this.tryCapture(code, 'key')) return;
    const textOnly = this.typingOwners.size > 0 && key !== undefined && key.length === 1;
    if (!repeat && !textOnly) { this.rawDown.add(code); this.rawPressed.add(code); }
    if (key !== undefined) {
      if (key.length === 1) this.textQueue += key;
      else if (key === 'Backspace') this.textQueue += '\b';
      else if (key === 'Enter') this.textQueue += '\n';
    }
  }
  keyUp(code: string): void { this.activity++; this.rawDown.delete(code); }
  /** Clear every held key/button and finger (window blur, tab hidden). */
  releaseAll(): void {
    this.rawDown.clear(); this.padDown.clear(); this.virtualDown.clear(); this.virtualMove = null; this.touchStartPos = null;
    for (const r of this.recs) if (!r.ended) this.touchEnd(r.id, true);
  }

  /** A finger landed (client CSS px). */
  touchStart(id: number, cx: number, cy: number): void {
    this.activity++;
    const existing = this.findRec(id);
    if (existing && !existing.ended) { this.touchMove(id, cx, cy); return; }
    if (existing) this.dropRec(existing);
    this.setMode('touch');
    const r = this.recPool.pop() ?? newRec();
    r.id = id; r.client.x = cx; r.client.y = cy; r.startClient.x = cx; r.startClient.y = cy;
    r.claimed = false; r.primary = false; r.age = 0; r.began = true; r.moved = false; r.ended = 0; r.reported = false; r.mapped = false;
    r.phase = 'start';
    this.recs.push(r);
    const otherFree = this.freeCount() - 1;
    if (!this.primaryRec && otherFree === 0) {
      r.primary = true;
      this.primaryRec = r;
      this.client.x = cx; this.client.y = cy;
      this.present = true;
      this.rawDown.add('Touch'); this.rawPressed.add('Touch');
      this.touchStartV.x = cx; this.touchStartV.y = cy; this.touchStartPos = this.touchStartV;
      this.touchDownTime = 0;
      this.longPressFired = false;
    }
    this.recomputePinch();
  }

  touchMove(id: number, cx: number, cy: number): void {
    this.activity++;
    const r = this.findRec(id);
    if (!r || r.ended) return;
    r.client.x = cx; r.client.y = cy; r.moved = true;
    if (r === this.primaryRec) {
      this.client.x = cx; this.client.y = cy;
      if (this.touchStartPos && Math.hypot(cx - this.touchStartPos.x, cy - this.touchStartPos.y) > LONG_PRESS_SLOP) this.touchStartPos = null;
    }
    if ((r === this.pinchA || r === this.pinchB) && this.pinchA && this.pinchB) {
      const d = Math.hypot(this.pinchA.client.x - this.pinchB.client.x, this.pinchA.client.y - this.pinchB.client.y);
      if (this.pinchDist > 0 && d > 0) this.pinchQueue *= d / this.pinchDist;
      if (d > 0) this.pinchDist = d;
    }
  }

  /** A finger lifted (`cancelled` = pointercancel: no tap). */
  touchEnd(id: number, cancelled = false, cx?: number, cy?: number): void {
    this.activity++;
    const r = this.findRec(id);
    if (!r || r.ended) return;
    if (cx !== undefined && cy !== undefined) { r.client.x = cx; r.client.y = cy; }
    r.ended = cancelled ? 2 : 1;
    if (r === this.primaryRec) {
      this.primaryRec = null;
      if (cx !== undefined && cy !== undefined) { this.client.x = cx; this.client.y = cy; }
      this.rawDown.delete('Touch'); this.rawDown.delete('LongPress');
      this.touchStartPos = null;
      if (cancelled) { this.rawPressed.delete('Touch'); this.suppressRelease = true; }
    }
    this.recomputePinch();
  }

  pointerMove(cx: number, cy: number, type: 'mouse' | 'touch' | 'pen' = 'mouse'): void {
    this.activity++;
    if (type === 'touch') { this.touchMove(LEGACY_TOUCH_ID, cx, cy); return; }
    this.client.x = cx; this.client.y = cy;
    this.present = true; if (type === 'mouse') this.setMode('kbm');
  }
  pointerDown(cx: number, cy: number, button: number, type: 'mouse' | 'touch' | 'pen' = 'mouse'): void {
    this.activity++;
    if (type === 'touch') { this.touchStart(LEGACY_TOUCH_ID, cx, cy); return; }
    this.client.x = cx; this.client.y = cy;
    if (type === 'mouse') this.setMode('kbm');
    this.present = true;
    const code = `Mouse${button}`;
    if (this.tryCapture(code, 'mouse')) return;
    this.rawDown.add(code); this.rawPressed.add(code);
  }
  pointerUp(cx: number, cy: number, button: number, type: 'mouse' | 'touch' | 'pen' = 'mouse'): void {
    this.activity++;
    if (type === 'touch') { this.touchEnd(LEGACY_TOUCH_ID, false, cx, cy); return; }
    this.client.x = cx; this.client.y = cy;
    this.rawDown.delete(`Mouse${button}`);
  }
  /** Mouse left the canvas (touch has no hover; ignored for touch). */
  pointerLeave(type: 'mouse' | 'touch' | 'pen' = 'mouse'): void { if (type !== 'touch') this.present = false; }
  wheel(steps: number): void {
    this.activity++;
    this.wheelQueue += steps;
    if (steps > 0) this.rawPressed.add('WheelDown'); else if (steps < 0) this.rawPressed.add('WheelUp');
  }
  /** Feed a pinch ratio directly (tests / trackpad gestures). */
  pinchBy(ratio: number): void { this.pinchQueue *= ratio; this.touchStartPos = null; }

  // ------------------------------------------------------------------ frame
  /** Latch raw input for this frame. Call once at the start of every frame. */
  poll(dt: number): void {
    this.consumed.clear();
    this.pollPads();
    // raw held times (any key / button / finger)
    let any = false;
    for (const [c, t] of this.rawHeldT) if (!this.rawDown.has(c) && !this.padDown.has(c)) this.rawHeldT.delete(c); else this.rawHeldT.set(c, t + dt);
    for (const c of this.rawDown) { any = true; if (!this.rawHeldT.has(c)) this.rawHeldT.set(c, 0); }
    for (const c of this.padDown) { if (c.startsWith('Stick')) continue; any = true; if (!this.rawHeldT.has(c)) this.rawHeldT.set(c, 0); }
    this.anyHeldT = any && this.anyWas ? this.anyHeldT + dt : 0;
    this.anyWas = any;
    // long press
    if (this.rawDown.has('Touch') && this.touchStartPos && !this.longPressFired) {
      this.touchDownTime += dt;
      if (this.touchDownTime >= LONG_PRESS_S) { this.longPressFired = true; this.rawDown.add('LongPress'); this.rawPressed.add('LongPress'); }
    }
    const binds = this.binds;
    for (let i = 0; i < INPUT_ACTIONS.length; i++) {
      const a = INPUT_ACTIONS[i];
      const s = this.st.get(a)!;
      const wasDown = s.down;
      const codes = binds[a];
      let fresh = this.virtualPressed.has(a);
      let down = fresh || this.virtualDown.has(a);
      for (let j = 0; j < codes.length; j++) {
        const c = codes[j];
        if (this.rawPressed.has(c)) { fresh = true; down = true; } else if (!down && (this.rawDown.has(c) || this.padDown.has(c))) down = true;
      }
      s.pressed = down && (!wasDown || fresh);
      s.released = !down && wasDown;
      s.held = down ? (s.pressed ? 0 : s.held + dt) : 0;
      s.down = down;
    }
    // hotbar number keys
    this.hotbar = -1;
    for (let i = 0; i < HOTBAR_KEYS.length; i++) if (this.rawPressed.has(HOTBAR_KEYS[i])) { this.hotbar = i; break; }
    // pointer
    const p = this.ptr;
    const pDown = this.active('Mouse0') || this.active('Touch');
    const aDown = this.active('Mouse2') || this.active('LongPress');
    p.pressed = pDown && (!p.down || this.rawPressed.has('Mouse0') || this.rawPressed.has('Touch'));
    p.released = !pDown && p.down && !this.suppressRelease;
    p.altPressed = aDown && (!p.altDown || this.rawPressed.has('Mouse2') || this.rawPressed.has('LongPress'));
    p.down = pDown;
    p.altDown = aDown;
    p.wheel = this.wheelQueue;
    p.present = this.mode === 'touch' ? this.rawDown.has('Touch') || this.rawPressed.has('Touch') : this.present;
    this.suppressRelease = false;
    this.refreshPointer();
    this.pollTouches(dt);
    this.pinch = this.pinchQueue;
    // text
    this.frameText = this.textQueue;
    // reset queues
    this.textQueue = '';
    this.wheelQueue = 0;
    this.pinchQueue = 1;
    this.rawPressed.clear();
    this.virtualPressed.clear();
  }

  /** Recompute pointer (and finger) UI/world positions (camera may have moved). */
  refreshPointer(): void {
    const { x, y } = this.client;
    this.mapInto(x, y, this.ptr.ui, this.ptr.world);
  }

  /** Client (CSS px) position of the pointer. */
  get clientPos(): Vec2 { return { x: this.client.x, y: this.client.y }; }

  // ------------------------------------------------------------------ internals
  private active(code: string): boolean { return this.rawDown.has(code) || this.rawPressed.has(code) || this.padDown.has(code); }

  private mapInto(x: number, y: number, ui: Vec2, world: Vec2): void {
    const m = this.mapper;
    if (!m) { ui.x = x; ui.y = y; world.x = x; world.y = y; return; }
    try {
      const u = m.toUi(x, y); ui.x = u.x; ui.y = u.y;
      const w = m.toWorld(x, y); world.x = w.x; world.y = w.y;
    } catch { ui.x = x; ui.y = y; world.x = x; world.y = y; }
  }

  private pollTouches(dt: number): void {
    // drop fingers whose end was reported last frame
    for (let i = this.recs.length - 1; i >= 0; i--) {
      const r = this.recs[i];
      if (r.ended && r.reported) { this.recs.splice(i, 1); this.recPool.push(r); }
    }
    const list = this.touchList;
    list.length = 0;
    for (let i = 0; i < this.recs.length; i++) {
      const r = this.recs[i];
      if (r.ended) { r.phase = r.ended === 2 ? 'cancel' : 'end'; r.reported = true; }
      else r.phase = r.began ? 'start' : r.moved ? 'move' : 'hold';
      if (r.began) r.age = 0; else r.age += dt;
      this.mapInto(r.client.x, r.client.y, r.ui, r.world);
      if (!r.mapped) { this.mapInto(r.startClient.x, r.startClient.y, r.startUi, tmpWorld); r.mapped = true; }
      r.began = false; r.moved = false;
      list.push(r);
    }
  }

  private findRec(id: number): TouchRec | undefined {
    for (let i = 0; i < this.recs.length; i++) if (this.recs[i].id === id) return this.recs[i];
    return undefined;
  }
  private dropRec(r: TouchRec): void {
    const i = this.recs.indexOf(r);
    if (i >= 0) { this.recs.splice(i, 1); this.recPool.push(r); }
  }
  private freeCount(): number {
    let n = 0;
    for (const r of this.recs) if (!r.ended && !r.claimed) n++;
    return n;
  }

  /** Two free fingers pinch; entering a pinch cancels the primary pointer. */
  private recomputePinch(): void {
    let a: TouchRec | null = null; let b: TouchRec | null = null; let n = 0;
    for (const r of this.recs) {
      if (r.ended || r.claimed) continue;
      n++;
      if (!a) a = r; else if (!b) b = r;
    }
    if (n === 2 && a && b) {
      if (this.pinchA !== a || this.pinchB !== b) {
        this.pinchA = a; this.pinchB = b;
        this.pinchDist = Math.hypot(a.client.x - b.client.x, a.client.y - b.client.y);
      }
      if (this.primaryRec) this.cancelPrimary();
    } else { this.pinchA = null; this.pinchB = null; this.pinchDist = 0; }
  }

  private cancelPrimary(): void {
    const r = this.primaryRec;
    if (!r) return;
    r.primary = false;
    this.primaryRec = null;
    this.rawDown.delete('Touch'); this.rawDown.delete('LongPress');
    this.rawPressed.delete('Touch'); this.rawPressed.delete('LongPress');
    this.touchStartPos = null;
    this.suppressRelease = true;
  }

  private pollPads(): void {
    let pads: PadSnapshot[];
    try { pads = this.readPads(); } catch { pads = EMPTY_PADS; }
    const before = this.padDown.size;
    this.padPrev.clear();
    for (const c of this.padDown) this.padPrev.add(c);
    this.padDown.clear();
    let sx = 0; let sy = 0;
    for (const pad of pads) {
      for (let i = 0; i < pad.buttons.length; i++) if (pad.buttons[i] > 0.5) this.padDown.add(PAD_CODES[i] ?? `Pad${i}`);
      const ax = pad.axes[0] ?? 0; const ay = pad.axes[1] ?? 0;
      if (Math.hypot(ax, ay) > Math.hypot(sx, sy)) { sx = ax; sy = ay; }
    }
    const live = Math.hypot(sx, sy) > DEADZONE;
    this.stick.x = live ? sx : 0; this.stick.y = live ? sy : 0;
    if (sy < -0.5) this.padDown.add('StickUp');
    if (sy > 0.5) this.padDown.add('StickDown');
    if (sx < -0.5) this.padDown.add('StickLeft');
    if (sx > 0.5) this.padDown.add('StickRight');
    for (const c of this.swallowPad) { if (this.padDown.has(c)) this.padDown.delete(c); else this.swallowPad.delete(c); }
    if (this.padDown.size !== this.padPrev.size || live) this.activity++;
    if (this.captureReq) {
      for (const c of this.padDown) {
        if (this.padPrev.has(c) || c.startsWith('Stick')) continue;
        if (this.tryCapture(c, 'pad')) { this.padDown.delete(c); this.swallowPad.add(c); break; }
      }
    }
    // Switch to gamepad on new pad activity only (a held button must not fight the mouse every frame).
    if (this.padDown.size > before || (before === 0 && (this.stick.x !== 0 || this.stick.y !== 0))) this.setMode('gamepad');
  }

  private setMode(m: InputMode): void {
    if (this._mode === m) return;
    const before = this.mode;
    this._mode = m;
    if (this.mode !== before) this.fireMode();
  }
  private fireMode(): void {
    for (const fn of [...this.modeFns]) { try { fn(this.mode); } catch (e) { console.error('[input] onModeChange listener failed', e); } }
  }
  private reindex(): void {
    this.codeToActions = new Map();
    for (const a of INPUT_ACTIONS) for (const c of this.binds[a]) this.codeToActions.set(c, [...(this.codeToActions.get(c) ?? []), a]);
  }
  /** Is this code bound to any action? (the DOM layer prevents browser defaults for bound keys) */
  isBound(code: string): boolean { return this.codeToActions.has(code) || HOTBAR_KEYS.includes(code); }
}

const EMPTY_PADS: PadSnapshot[] = [];
const PAD_CODES: string[] = Array.from({ length: 20 }, (_, i) => `Pad${i}`);
const tmpWorld: Vec2 = { x: 0, y: 0 };

function newRec(): TouchRec {
  return {
    id: 0, ui: { x: 0, y: 0 }, world: { x: 0, y: 0 }, client: { x: 0, y: 0 }, startUi: { x: 0, y: 0 }, startClient: { x: 0, y: 0 },
    phase: 'start', claimed: false, primary: false, age: 0, began: false, moved: false, ended: 0, reported: false, mapped: false,
  };
}

function clampLen(v: Vec2): Vec2 {
  const l = Math.hypot(v.x, v.y);
  return l > 1 ? { x: v.x / l, y: v.y / l } : { x: v.x, y: v.y };
}
