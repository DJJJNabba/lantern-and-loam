/**
 * The UI runtime (IUi): screen stack, HUD registry, dialogue, toasts, prompt, touch overlay, input capture.
 *
 * Frame flow (see README): `update(dt)` snapshots input BEFORE consuming it for gameplay, finds the widget under the
 * pointer from last frame's hit list, consumes what the UI will handle, ticks screens; `drawUi()` draws HUD -> prompt
 * -> screens -> dialogue -> toasts -> touch overlay -> tooltip -> drag ghost, resolving widget interactions as it goes.
 */
import type { Game } from '@/core/game';
import type { InputAction } from '@/core/services';
import type { ItemStack, Rect, RGBA, Unsub } from '@/core/types';
import type { HudElement, IUi, SayOpts, TextOpts, UiScreen } from '@/core/ui';
import type { TextLayout, TokenResolver } from '@/engine/ui/font';
import { screenEnvelope } from './anim';
import { ColorTable } from './colors';
import { Dialogue } from './dialogue';
import { DragMachine } from './drag';
import { firstInReadingOrder, pickNext } from './focus';
import { insetScreen, placeAtPointer, placeAvoiding, safeBox } from './geom';
import { UiInput } from './input-snap';
import { Layer } from './layer';
import { PromptBubble } from './prompt';
import { HIT_SCROLL, HIT_SFX, type HitRec, type UiRuntime } from './runtime';
import type { ScrollState } from './scroll';
import { Skin } from './skin';
import { TransformDraw } from './tdraw';
import { NativeTextInput } from './text-native';
import { Toasts, type ToastKind } from './toasts';
import { TouchOverlay, type TouchLayout } from './touch';
import { UiFrameImpl } from './widgets';
import { UiCache } from './cache';

interface Inst {
  screen: UiScreen<unknown>;
  layer: Layer;
  closing: number; // -1 = open, else seconds since close
  openFrame: number;
  promise: Promise<unknown>;
  resolve: (v: unknown) => void;
}
interface HudEntry { el: HudElement; layer: Layer; seq: number }

const ALL_ACTIONS: readonly InputAction[] = ['up', 'down', 'left', 'right', 'use', 'interact', 'menu', 'cancel', 'pause',
  'journal', 'map', 'hotbar_next', 'hotbar_prev', 'tab_next', 'tab_prev', 'chat', 'emote', 'dodge' as InputAction];

/** Safe-area insets (notched phones) in UI px. */
export interface SafeInsets { top: number; right: number; bottom: number; left: number }
const NULL_DRAW = { w: 480, h: 270, sprite() {}, nine() {}, rect() {}, pushClip() {}, popClip() {} };

export class Ui implements IUi, UiRuntime {
  // ---- runtime state read by frames
  readonly inp = new UiInput();
  readonly drag = new DragMachine();
  readonly colors: ColorTable;
  readonly skin: Skin;
  frameNo = 0;
  hotKey: string | null = null;
  activeKey: string | null = null;
  suppressClick = false;
  tipKey: string | null = null;
  wheelTarget: string | null = null;
  focusVisible = false;
  confirmKey: string | null = null;
  scrollCandidate: ScrollState | null = null;
  scrollPressY = 0;
  editKey: string | null = null;
  readonly safe: Rect = { x: 0, y: 0, w: 400, h: 216 };

  // ---- internals
  private readonly screens = new Map<string, UiScreen<unknown>>();
  private readonly stack: Inst[] = [];
  private readonly hudList: HudEntry[] = [];
  private hudSeq = 0;
  private hudVisible = true;
  private readonly dialogue: Dialogue;
  private readonly toasts: Toasts;
  private readonly promptBubble: PromptBubble;
  private readonly touchOv: TouchOverlay;
  private readonly frame: UiFrameImpl;
  private readonly td = new TransformDraw(NULL_DRAW);
  private readonly overlayLayer = new Layer('ov', 'overlay');
  private hits: HitRec[] = [];
  private hitCount = 0;
  private prevHits: HitRec[] = [];
  private prevHitCount = 0;
  private prevHot: string | null = null;
  private uiW = 480;
  private uiH = 270;
  private dt = 0;
  private time = 0;
  private seq = 0;
  private tipText: string | null = null;
  private tipLayer: Layer | null = null;
  private readonly tipAnchor: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private tipHasAnchor = false;
  private editBuf = '';
  private editMax = 64;
  private readonly native = new NativeTextInput();
  private readonly cache: UiCache;
  private atlasRef: unknown = null;
  private atlasStamp = 0;
  private readonly toastOrigin: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private readonly envOut = { k: 0, alpha: 0 };
  private farmName: string | null = null;
  private cursorHidden = false;
  /** Tooltip keep-out rects collected this frame (screen titles). */
  private readonly avoid: Rect[] = [];
  private avoidCount = 0;
  private readonly avoidView: Rect[] = [];
  /** Rects HUD elements published: id -> rect + frame. */
  private readonly hudRects = new Map<string, { rect: Rect; frame: number }>();
  /** Safe-area insets in UI px (CSS env(safe-area-inset-*) on notched phones). */
  readonly insets: SafeInsets = { top: 0, right: 0, bottom: 0, left: 0 };
  private insetProbe: HTMLElement | null = null;
  private insetAt = -1;
  private readonly screenBox: Rect = { x: 0, y: 0, w: 480, h: 270 };

  readonly hud: {
    add(el: HudElement): Unsub;
    visible: boolean;
    /** Publish (or clear) the rect a HUD element occupies this frame, so others (toasts, feeds) can avoid it. */
    publish(id: string, rect: Rect | null): void;
    /** The rect `id` published this frame or the last one (null when it is not drawn any more). */
    rect(id: string): Rect | null;
  };

  constructor(private readonly game: Partial<Game>) {
    this.colors = new ColorTable(() => this.game.sprites?.atlas?.palette);
    this.skin = new Skin((id) => !!this.game.sprites?.has(id), this.colors, () => this.stamp(), (id) => this.game.sprites?.frame(id, 0).meta);
    this.cache = new UiCache(game, this.resolveToken);
    this.frame = new UiFrameImpl(this);
    this.dialogue = new Dialogue({
      rt: this,
      sprites: () => this.game.sprites,
      voice: (id, pitch) => { try { this.game.audio?.sfx(id, { volume: 0.45, pitch, vary: 0.04, local: true, throttle: 45 }); } catch { /* ignore */ } },
      speed: () => { try { return Math.max(10, Number(this.game.settings?.get('ui.textSpeed', 48)) || 48); } catch { return 48; } },
    });
    this.toasts = new Toasts(this);
    // a burst of toasts right after waking becomes one summary (feel: wake-up noise)
    try { game.events?.on('game:ready', () => this.toasts.markWake()); game.events?.on('day:start', () => this.toasts.markWake()); } catch { /* no events */ }
    this.promptBubble = new PromptBubble(this);
    this.touchOv = new TouchOverlay(() => this.game.input, (x, y) => this.pointOverUi(x, y));
    this.native.onDone = () => this.editEnd();
    const self = this;
    this.hud = {
      add: (el: HudElement) => self.addHud(el),
      get visible() { return self.hudVisible; },
      set visible(v: boolean) { self.hudVisible = !!v; },
      publish: (id: string, rect: Rect | null) => {
        if (!rect) { self.hudRects.delete(id); return; }
        const e = self.hudRects.get(id);
        if (e) { e.rect.x = rect.x; e.rect.y = rect.y; e.rect.w = rect.w; e.rect.h = rect.h; e.frame = self.frameNo; }
        else self.hudRects.set(id, { rect: { x: rect.x, y: rect.y, w: rect.w, h: rect.h }, frame: self.frameNo });
      },
      rect: (id: string) => {
        const e = self.hudRects.get(id);
        return e && self.frameNo - e.frame <= 1 && self.hudVisible ? e.rect : null;
      },
    };
  }

  // ================================================================== IUi

  get w(): number { return this.uiW; }
  get h(): number { return this.uiH; }
  get touch(): boolean { return this.inp.touch || this.game.input?.mode === 'touch'; }
  get blocking(): boolean { return this.dialogue.active || this.topModal() !== null; }
  get top(): string | null { const t = this.topOpen(); return t ? t.screen.id : null; }
  /** Touch control rects (UI px) so HUD elements can avoid them. */
  get touchLayout(): TouchLayout { return this.touchOv.layout; }
  /** The touch overlay itself (the players service sets its button labels). */
  get touchControls(): TouchOverlay { return this.touchOv; }

  register(screen: UiScreen<any>): void {
    if (!screen || typeof screen.id !== 'string' || typeof screen.draw !== 'function') { this.log('register: invalid screen', screen); return; }
    this.screens.set(screen.id, screen as UiScreen<unknown>);
  }

  open<R = unknown>(id: string, args?: unknown): Promise<R> {
    const screen = this.screens.get(id);
    if (!screen) { this.log(`open: unknown screen '${id}'`); return Promise.resolve(undefined as R); }
    for (const s of this.stack) if (s.closing < 0 && s.screen.id === id) return s.promise as Promise<R>;
    let resolve!: (v: unknown) => void;
    const promise = new Promise<unknown>((r) => { resolve = r; });
    const inst: Inst = { screen, layer: new Layer(`s:${id}#${++this.seq}`, 'screen'), closing: -1, openFrame: this.frameNo, promise, resolve };
    this.stack.push(inst);
    this.tipKey = null;
    try { screen.onOpen?.(args); } catch (e) { this.report(`screen:${id}.onOpen`, e); }
    if (screen.pause) { try { this.game.clock?.pause(`ui:${id}`); } catch { /* ignore */ } }
    if (screen.modal !== false) this.sfx('ui.open', 0.6);
    return promise as Promise<R>;
  }

  close(id?: string, result?: unknown): void {
    for (let i = this.stack.length - 1; i >= 0; i--) {
      const s = this.stack[i];
      if (s.closing >= 0) continue;
      if (id === undefined || s.screen.id === id) { this.closeInst(s, result); return; }
    }
  }

  isOpen(id?: string): boolean {
    for (const s of this.stack) if (s.closing < 0 && (id === undefined || s.screen.id === id)) return true;
    return false;
  }

  say(opts: SayOpts | string | string[]): Promise<number> { return this.dialogue.enqueue(opts); }
  ask(text: string, choices: string[]): Promise<number> { return this.dialogue.enqueue({ text }, choices?.length ? choices : ['OK']); }
  toast(text: string, opts?: { icon?: string; kind?: ToastKind; ms?: number }): void { this.toasts.push(text, opts); }

  /**
   * Hold toasts while `fn()` is true (they queue and show after; `bad` toasts are never held). Modal screens, the
   * day system's morning banner / season card (`day.presenting()`) and a playing cutscene hold them automatically.
   */
  holdToasts(fn: () => boolean): Unsub {
    this.toastHolds.push(fn);
    return () => { const i = this.toastHolds.indexOf(fn); if (i >= 0) this.toastHolds.splice(i, 1); };
  }
  private readonly toastHolds: (() => boolean)[] = [];
  /** Something on screen that toasts must not cover. */
  private toastsHeld(): boolean {
    if (this.topModal() !== null) return true;
    for (const fn of this.toastHolds) { try { if (fn()) return true; } catch { /* ignore */ } }
    const sys = this.game.systems;
    if (!sys) return false;
    try { if (sys.has('day') && (sys.get('day') as unknown as { presenting?(): boolean }).presenting?.()) return true; } catch { /* optional */ }
    try { if (sys.has('cutscenes') && (sys.get('cutscenes') as unknown as { playing?: boolean }).playing) return true; } catch { /* optional */ }
    return false;
  }
  /** Toast queue state (tests / tools). */
  get toastState(): { visible: string[]; queued: number } { return { visible: this.toasts.visibleTexts(), queued: this.toasts.queued }; }
  prompt(text: string | null, worldX?: number, worldY?: number): void { this.promptBubble.set(text, worldX, worldY); }

  /**
   * Dismiss the dialogue box now: the current and every queued `say`/`ask` resolve -1 (skip-hold in cutscenes,
   * rites). `{ screens: true }` also closes every open screen (results undefined).
   */
  dismiss(opts?: { screens?: boolean }): void {
    try { this.dialogue.clear(); } catch (e) { this.report('ui.dismiss', e); }
    if (opts?.screens) for (let i = this.stack.length - 1; i >= 0; i--) if (this.stack[i].closing < 0) this.closeInst(this.stack[i], undefined);
  }

  /** Register a rect tooltips must not cover (screen titles register automatically). */
  addAvoid(x: number, y: number, w: number, h: number): void {
    let r = this.avoid[this.avoidCount];
    if (!r) { r = { x, y, w, h }; this.avoid[this.avoidCount] = r; } else { r.x = x; r.y = y; r.w = w; r.h = h; }
    this.avoidCount++;
  }
  color(name: string): RGBA { return this.colors.get(name); }

  // ================================================================== runtime (UiRuntime)

  readonly resolveToken: TokenResolver = (name) => {
    if (name === 'player') { try { return this.game.player?.name ?? 'Farmer'; } catch { return 'Farmer'; } }
    if (name === 'farm') return this.farm();
    return undefined;
  };

  addHit(key: string, id: string, layer: Layer | null, x: number, y: number, w: number, h: number, flags: number, scroll: ScrollState | null): void {
    let r = this.hits[this.hitCount];
    if (!r) { r = { key, id, layer, x, y, w, h, flags, scroll }; this.hits[this.hitCount] = r; }
    else { r.key = key; r.id = id; r.layer = layer; r.x = x; r.y = y; r.w = w; r.h = h; r.flags = flags; r.scroll = scroll; }
    this.hitCount++;
  }


  setTooltip(layer: Layer, text: string): void {
    if (!layer.active || !text) return;
    this.tipText = text;
    this.tipLayer = layer;
    this.tipHasAnchor = layer.tipAnchorSet;
    if (layer.tipAnchorSet) { const a = layer.tipAnchor; this.tipAnchor.x = a.x; this.tipAnchor.y = a.y; this.tipAnchor.w = a.w; this.tipAnchor.h = a.h; }
  }

  sfx(id: string, volume = 0.6): void {
    try { this.game.audio?.sfx(id, { volume, local: true, throttle: 35 }); } catch { /* audio is optional */ }
  }

  closeLayer(layer: Layer, result: unknown): void {
    for (const s of this.stack) if (s.layer === layer && s.closing < 0) { this.closeInst(s, result); return; }
  }




  layout(text: string, opts: TextOpts | undefined): TextLayout { return this.cache.layout(text, opts); }
  itemIcon(id: string): string { return this.cache.itemIcon(id); }
  itemTip(stack: ItemStack): string { return this.cache.itemTip(stack); }
  spriteSize(id: string): { w: number; h: number } { return this.cache.spriteSize(id); }
  hasSprite(id: string): boolean { return this.skin.hasSprite(id); }

  editBegin(key: string, value: string, r: Rect, max: number): void {
    this.editKey = key; this.editBuf = value.slice(0, max); this.editMax = max;
    if (this.inp.touch) {
      let canvas: HTMLCanvasElement | null = null;
      try { canvas = this.game.renderer?.canvas ?? null; } catch { canvas = null; }
      this.native.open(canvas, this.uiW, this.uiH, r, this.editBuf, max);
    }
  }

  get reduceMotion(): boolean { try { return this.game.settings?.get<boolean>('reduceMotion', false) === true; } catch { return false; } }

  /** Touch: a finger is down on a text field — open it from that finger's own touchend (iOS keyboard, M-07). */
  editArm(key: string, value: string, r: Rect, max: number): void {
    if (!this.inp.touch || this.editKey !== null) return;
    let canvas: HTMLCanvasElement | null = null;
    try { canvas = this.game.renderer?.canvas ?? null; } catch { canvas = null; }
    this.native.arm(canvas, this.uiW, this.uiH, r, value.slice(0, max), max, () => {
      if (this.editKey !== null) return;
      this.editKey = key; this.editBuf = value.slice(0, max); this.editMax = max;
    });
  }

  editEnd(): void {
    if (this.editKey === null) return;
    if (this.inp.touch) this.editBuf = this.native.value.slice(0, this.editMax);
    this.editKey = null;
    this.native.close();
  }

  editValue(): string {
    if (this.inp.touch && this.editKey !== null) this.editBuf = this.native.value.slice(0, this.editMax);
    return this.editBuf;
  }

  // ================================================================== frame: update

  update(dt: number): void {
    this.frameNo++;
    this.dt = dt;
    this.time += dt;
    this.refreshSize();
    const input = this.game.input;
    // a text field with the keyboard pauses gameplay keys globally (letters type, they do not act)
    try { (input as unknown as { setTyping?(o: string, on: boolean): void } | undefined)?.setTyping?.('ui', this.editKey !== null); } catch { /* old input */ }
    // touch controls claim their fingers before the UI (or gameplay) looks at the pointer
    this.touchOverlayState(dt);
    this.inp.snapshot(input, dt, this.editKey !== null);
    const inp = this.inp;
    // focus highlight: on with keys/pad, off when the mouse moves or a finger taps
    if (inp.mode === 'gamepad') this.focusVisible = true;
    else if (inp.keyActivity) this.focusVisible = true;
    else if ((inp.moved && inp.present && !inp.touch) || inp.pressed) this.focusVisible = false;
    this.computeHot();
    this.consume();
    // tick screens
    for (let i = this.stack.length - 1; i >= 0; i--) {
      const s = this.stack[i];
      if (s.closing >= 0) { s.closing += dt; if (s.closing > 0.14) this.stack.splice(i, 1); continue; }
      s.layer.age += dt;
      if (s.screen.update) { try { s.screen.update(dt); } catch (e) { this.report(`screen:${s.screen.id}.update`, e); } }
    }
    for (const h of this.hudList) h.layer.age += dt;
    this.overlayLayer.age += dt;
    try { this.dialogue.update(dt); } catch (e) { this.report('ui.dialogue', e); }
    this.toasts.update(dt, this.toastsHeld());
  }

  private computeHot(): void {
    const inp = this.inp;
    this.prevHot = this.hotKey;
    this.hotKey = null;
    this.wheelTarget = null;
    const valid = inp.touch ? inp.down || inp.pressed || inp.released : inp.present;
    let hotRec: HitRec | null = null;
    if (valid) {
      for (let i = this.prevHitCount - 1; i >= 0; i--) {
        const h = this.prevHits[i];
        if (inp.px < h.x || inp.py < h.y || inp.px >= h.x + h.w || inp.py >= h.y + h.h) continue;
        if (!hotRec) { hotRec = h; this.hotKey = h.key; }
        if (h.flags & HIT_SCROLL) { this.wheelTarget = h.key; break; }
      }
    }
    if (!inp.touch && this.hotKey !== this.prevHot && hotRec && (hotRec.flags & HIT_SFX)) this.sfx(this.drag.active ? 'ui.drag' : 'ui.hover', 0.3);
  }

  private pointOverUi(x: number, y: number): boolean {
    for (let i = this.prevHitCount - 1; i >= 0; i--) {
      const h = this.prevHits[i];
      if (x >= h.x && y >= h.y && x < h.x + h.w && y < h.y + h.h) return true;
    }
    return false;
  }

  private touchOverlayState(dt: number): void {
    const touch = this.inp.touch || this.game.input?.mode === 'touch';
    const on = touch && this.hudVisible && !this.blocking && this.editKey === null;
    this.touchOv.setActive(on);
    let portrait = false;
    try { portrait = typeof window !== 'undefined' && touch && window.innerHeight > window.innerWidth * 1.05; } catch { portrait = false; }
    this.touchOv.portrait = portrait;
    let side: 'left' | 'right' = 'left';
    try { side = this.game.settings?.get<string>('touch.stickSide', 'left') === 'right' ? 'right' : 'left'; } catch { side = 'left'; }
    this.touchOv.resize(this.uiW, this.uiH, side, this.insets); // controls + hotbar strip stay out of the notch (qa-mobile)
    try { this.touchOv.poll(dt); } catch (e) { this.report('ui.touch', e); }
  }

  /** Consume what the UI handles so gameplay ignores it this frame. */
  private consume(): void {
    const input = this.game.input;
    if (!input) return;
    const inp = this.inp;
    try {
      const blocking = this.blocking;
      const pointerOver = this.hotKey !== null || this.activeKey !== null || this.drag.state !== 'idle' || !!this.scrollCandidate?.dragging;
      if (blocking || this.editKey !== null) {
        for (const a of ALL_ACTIONS) input.consume(a);
        input.consume('pointer');
        return;
      }
      if (pointerOver) {
        input.consume('pointer');
        if (inp.pressed || inp.down) input.consume('use');
        if (inp.altPressed || inp.altDown) input.consume('interact');
      }
      if (this.topOpen()) { input.consume('cancel'); input.consume('pause'); }
    } catch { /* ignore */ }
  }

  // ================================================================== frame: draw

  drawUi(): void {
    let base: UiFrameImpl['draw'] | null = null;
    try { base = this.game.renderer?.ui ?? null; } catch { base = null; }
    if (!base) { this.endFrame(); return; }
    this.td.base = base;
    this.td.set(0, 0, 1);
    try { this.drawAll(); } catch (e) { this.report('ui.draw', e); }
    this.td.resetClips();
    this.endFrame();
  }

  private drawAll(): void {
    const inp = this.inp;
    this.tipText = null; this.tipLayer = null;
    this.avoidCount = 0;
    if (this.editKey !== null) this.applyTyping();
    // item drag progress
    if (this.drag.state !== 'idle' && inp.down) {
      const r = this.drag.move(inp.px, inp.py, this.dt, this.frameNo);
      if (r === 'start') { this.suppressClick = true; this.sfx('ui.pick', 0.6); }
    }
    this.handleBack();
    const dlgActive = this.dialogue.active;
    const top = this.topOpen();
    const focusLayer = dlgActive ? this.dialogue.layer : top ? top.layer : null;
    const modalIdx = this.topModalIndex();

    // HUD
    const hudActive = modalIdx < 0 && !dlgActive;
    if (this.hudVisible) {
      for (const h of this.hudList) {
        if (modalIdx >= 0 && h.el.hideInMenus !== false) continue;
        let vis = true;
        if (h.el.visible) { try { vis = h.el.visible(); } catch { vis = false; } }
        if (!vis) continue;
        h.layer.active = hudActive;
        h.layer.focusLayer = false;
        this.runLayer(h.layer, 0, 0, 1, () => h.el.draw(this.frame), `hud:${h.el.id}`);
      }
    }
    // prompt
    this.runLayer(this.overlayLayer, 0, 0, 1, () => {
      const r = this.game.renderer;
      this.promptBubble.draw(this.frame, this.game.input, r ? (x, y) => r.worldToUi(x, y) : null, this.blocking || !this.hudVisible);
    }, 'ui.prompt', false);
    // screens: one dim layer, behind the top-most dimming screen (fading with it when nothing below dims)
    let dimIdx = -1, dimBelow = false;
    for (let i = this.stack.length - 1; i >= 0; i--) {
      const s = this.stack[i];
      if (!(s.screen.dim ?? s.screen.modal !== false)) continue;
      if (dimIdx < 0) dimIdx = i;
      else if (s.closing < 0) { dimBelow = true; break; }
    }
    for (let i = 0; i < this.stack.length; i++) {
      const s = this.stack[i];
      const env = screenEnvelope(s.layer.age, s.closing >= 0 ? s.closing : null, this.envOut);
      if (i === dimIdx) {
        this.td.set(0, 0, 1);
        this.td.rect(0, 0, this.uiW, this.uiH, this.colors.alpha('ink.0', 0.5 * (dimBelow ? 1 : Math.min(1, env.alpha))));
      }
      s.layer.active = s.closing < 0 && i >= modalIdx && !dlgActive;
      s.layer.focusLayer = s.layer === focusLayer;
      const oy = (1 - env.k) * 16;
      this.runLayer(s.layer, 0, oy, env.alpha, () => s.screen.draw(this.frame), `screen:${s.screen.id}`);
      if (s.layer.closeReq) { const r = s.layer.closeReq.result; s.layer.closeReq = null; this.closeInst(s, r); }
    }
    // dialogue
    if (this.dialogue.visible) {
      const L = this.dialogue.layer;
      L.active = dlgActive;
      L.focusLayer = dlgActive;
      this.runLayer(L, 0, 0, 1, () => this.dialogue.draw(this.frame, this.inp), 'ui.dialogue');
    }
    // toasts + touch overlay + tooltip + ghost (non-interactive overlay)
    this.runLayer(this.overlayLayer, 0, 0, 1, () => {
      const s = this.safe;
      this.toastOrigin.x = s.x + Math.floor(s.w / 2); this.toastOrigin.y = s.y + 3;
      if (this.hudVisible) this.toasts.draw(this.frame, this.toastOrigin);   // hud=0: clean screenshots, no toasts
      this.touchOv.draw(this.frame, this.skin);
      this.drawTooltip();
      this.drawGhost();
      if (this.touchOv.portrait) this.touchOv.drawRotate(this.frame, this.skin, this.time);
      this.drawCursor();
    }, 'ui.overlay', false);
  }

  /** Bind the frame to a layer, run focus navigation, call draw, unwind. */
  private runLayer(layer: Layer, ox: number, oy: number, alpha: number, fn: () => void, where: string, interactive = true): void {
    if (!interactive) { layer.active = false; layer.focusLayer = false; }
    layer.beginFrame();
    if (layer.focusLayer) this.navigate(layer);
    this.td.set(ox, oy, alpha);
    this.frame.bind(layer, this.td, this.uiW, this.uiH, this.safe, this.inp.touch, this.dt);
    try { fn(); } catch (e) { this.report(where, e); }
    try { this.frame.unbind(); } catch { /* ignore */ }
    this.td.set(0, 0, 1);
  }

  private navigate(layer: Layer): void {
    const inp = this.inp;
    if (!this.focusVisible) return;
    const prev = layer.previous, n = layer.prevFocusCount;
    if (n === 0) return;
    if (layer.focusId === null || !layer.hasPrevFocusable(layer.focusId)) {
      const req = layer.focusReq !== null && layer.hasPrevFocusable(layer.focusReq) ? layer.focusReq : null;
      const i = firstInReadingOrder(prev, n);
      layer.focusId = req ?? (i >= 0 ? prev[i].id : null);
      layer.navMoved = true;
      if (inp.nav) return; // the first press only reveals the focus
    }
    if (!inp.nav || this.editKey !== null) return;
    const cur = layer.prevFocusRec(layer.focusId);
    if (cur?.claimsH && (inp.nav === 'left' || inp.nav === 'right')) return;
    const next = pickNext(prev, layer.focusId, inp.nav, { count: n });
    if (next !== null && next !== layer.focusId) { layer.focusId = next; layer.navMoved = true; this.sfx(layer === this.dialogue.layer ? 'ui.choice.move' : 'ui.hover', 0.3); }
  }

  private handleBack(): void {
    const inp = this.inp;
    if (this.editKey !== null) {
      if (inp.cancel) this.editEnd();
      else if (inp.pressed && this.hotKey !== this.editKey) this.editEnd();
      return;
    }
    if (this.dialogue.active) return;
    const top = this.topOpen();
    if (!top || top.openFrame === this.frameNo) return;
    if (inp.cancel || (inp.menu && top.screen.modal !== false)) {
      let handled = false;
      try { handled = !!top.screen.onBack?.(); } catch (e) { this.report(`screen:${top.screen.id}.onBack`, e); }
      if (!handled) this.closeInst(top, undefined);
    }
  }

  private applyTyping(): void {
    if (this.inp.touch) return; // native input supplies the value
    const t = this.inp.text;
    if (!t) return;
    let b = this.editBuf;
    for (const ch of t) {
      if (ch === '\b') b = b.slice(0, -1);
      else if (ch === '\n') { this.editBuf = b; this.editEnd(); return; }
      else if (ch >= ' ' && b.length < this.editMax) b += ch;
    }
    this.editBuf = b;
  }

  private drawTooltip(): void {
    const text = this.tipText;
    if (!text || this.drag.active) return;
    const f = this.frame;
    const lay = this.layout(text, { wrap: 150 });
    const w = lay.w + 10, h = lay.h + 7;
    const r = { x: 0, y: 0, w, h };
    const bounds = { x: 1, y: 1, w: this.uiW - 2, h: this.uiH - 2 };
    const mouse = !this.inp.touch && this.inp.present && !this.focusVisible;
    // never cover a screen title or the focused widget itself
    const avoid = this.avoidView;
    avoid.length = 0;
    for (let i = 0; i < this.avoidCount; i++) avoid.push(this.avoid[i]!);
    if (!mouse && this.tipHasAnchor) placeAvoiding(this.tipAnchor, w, h, bounds, avoid, 3, 'above', r);
    else {
      placeAtPointer(this.inp.px, this.inp.py, w, h, bounds, r);
      if (avoid.some((a) => r.x < a.x + a.w && a.x < r.x + w && r.y < a.y + a.h && a.y < r.y + h)) {
        const pt = { x: this.inp.px - 4, y: this.inp.py - 4, w: 8, h: 12 };
        placeAvoiding(pt, w, h, bounds, avoid, 6, 'below', r);
      }
    }
    this.skin.panel(this.td, r.x, r.y, w, h, 'tooltip');
    f.drawLayout(lay, r.x + 5, r.y + 4);
  }

  private drawGhost(): void {
    if (!this.drag.active || !this.drag.stack) return;
    const lift = this.inp.touch ? 14 : 4;
    const x = Math.round(this.inp.px - 8), y = Math.round(this.inp.py - 8 - lift);
    this.td.rect(x + 2, y + 15, 12, 2, this.colors.alpha('ink.0', 0.25));
    this.frame.item(this.drag.stack, x, y, { alpha: 0.95 });
  }

  private drawCursor(): void {
    const want = !this.inp.touch && this.inp.present && this.skin.hasSprite('ui.cursor');
    const canvas = (() => { try { return this.game.renderer?.canvas ?? null; } catch { return null; } })();
    if (canvas && want !== this.cursorHidden) {
      try { canvas.style.cursor = want ? 'none' : ''; this.cursorHidden = want; } catch { /* ignore */ }
    }
    if (!want) return;
    const hand = this.hotKey !== null && this.skin.hasSprite('ui.cursor.hand');
    this.td.sprite(hand ? 'ui.cursor.hand' : 'ui.cursor', Math.round(this.inp.px), Math.round(this.inp.py), { topLeft: false });
  }

  private endFrame(): void {
    const inp = this.inp;
    if (inp.released || !inp.down) {
      if (this.drag.state !== 'idle') {
        const target = this.hotKey;
        const rec = target ? this.findPrevHit(target) : null;
        if (this.drag.state === 'dragging' && !rec) this.sfx('ui.invalid', 0.45);
        this.drag.release(target, rec?.id ?? null);
      }
      if (inp.released || !inp.down) this.activeKey = null;
    }
    const t = this.prevHits; this.prevHits = this.hits; this.hits = t;
    this.prevHitCount = this.hitCount; this.hitCount = 0;
    if (this.frameNo % 300 === 0) {
      for (const s of this.stack) s.layer.prune(this.frameNo);
      for (const h of this.hudList) h.layer.prune(this.frameNo);
    }
  }

  private findPrevHit(key: string): HitRec | null {
    for (let i = this.prevHitCount - 1; i >= 0; i--) if (this.prevHits[i].key === key) return this.prevHits[i];
    for (let i = this.hitCount - 1; i >= 0; i--) if (this.hits[i].key === key) return this.hits[i];
    return null;
  }

  // ================================================================== helpers

  private addHud(el: HudElement): Unsub {
    if (!el || typeof el.draw !== 'function') return () => {};
    const entry: HudEntry = { el, layer: new Layer(`h:${el.id}`, 'hud'), seq: this.hudSeq++ };
    this.hudList.push(entry);
    this.hudList.sort((a, b) => (a.el.order ?? 0) - (b.el.order ?? 0) || a.seq - b.seq);
    return () => { const i = this.hudList.indexOf(entry); if (i >= 0) this.hudList.splice(i, 1); };
  }

  private closeInst(s: Inst, result: unknown): void {
    if (s.closing >= 0) return;
    s.closing = 0;
    if (this.editKey !== null && this.editKey.startsWith(s.layer.key + '/')) this.editEnd();
    if (this.drag.source?.startsWith(s.layer.key + '/')) this.drag.cancel();
    try { s.screen.onClose?.(); } catch (e) { this.report(`screen:${s.screen.id}.onClose`, e); }
    if (s.screen.pause) { try { this.game.clock?.resume(`ui:${s.screen.id}`); } catch { /* ignore */ } }
    if (s.screen.modal !== false) this.sfx('ui.close', 0.5);
    s.resolve(result);
  }

  private topOpen(): Inst | null {
    for (let i = this.stack.length - 1; i >= 0; i--) if (this.stack[i].closing < 0) return this.stack[i];
    return null;
  }
  private topModal(): Inst | null {
    const i = this.topModalIndex();
    return i >= 0 ? this.stack[i] : null;
  }
  private topModalIndex(): number {
    for (let i = this.stack.length - 1; i >= 0; i--) { const s = this.stack[i]; if (s.closing < 0 && s.screen.modal !== false) return i; }
    return -1;
  }

  private refreshSize(): void {
    let w = 480, h = 270;
    try { const r = this.game.renderer; if (r) { w = r.uiView.w || r.ui.w || w; h = r.uiView.h || r.ui.h || h; } } catch { /* default */ }
    if (w !== this.uiW || h !== this.uiH) { this.uiW = Math.max(1, Math.round(w)); this.uiH = Math.max(1, Math.round(h)); }
    this.readInsets();
    // notched phones: the safe box is centred in the screen minus the safe-area insets
    const sb = insetScreen(this.uiW, this.uiH, this.insets, this.screenBox);
    safeBox(sb.w, sb.h, this.safe);
    this.safe.x += sb.x; this.safe.y += sb.y;
  }

  /** CSS env(safe-area-inset-*) -> UI px (measured twice a second; needs `viewport-fit=cover` in the page meta). */
  private readInsets(): void {
    if (this.time - this.insetAt < 0.5 && this.insetAt >= 0) return;
    this.insetAt = this.time;
    const ins = this.insets;
    ins.top = ins.right = ins.bottom = ins.left = 0;
    try {
      if (typeof document === 'undefined' || typeof getComputedStyle === 'undefined') return;
      let el = this.insetProbe;
      if (!el) {
        el = document.createElement('div');
        el.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;'
          + 'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
        document.body?.appendChild(el);
        this.insetProbe = el;
      }
      const cs = getComputedStyle(el);
      const cssW = (typeof window !== 'undefined' ? window.innerWidth : 0) || 1;
      const k = this.uiW / cssW;
      ins.top = Math.ceil((parseFloat(cs.paddingTop) || 0) * k);
      ins.right = Math.ceil((parseFloat(cs.paddingRight) || 0) * k);
      ins.bottom = Math.ceil((parseFloat(cs.paddingBottom) || 0) * k);
      ins.left = Math.ceil((parseFloat(cs.paddingLeft) || 0) * k);
    } catch { /* no DOM */ }
  }

  private stamp(): number {
    const a = this.game.sprites?.atlas ?? null;
    if (a !== this.atlasRef) { this.atlasRef = a; this.atlasStamp++; this.cache.clearSprites(); }
    return this.atlasStamp;
  }

  private farm(): string {
    if (this.farmName !== null) return this.farmName;
    try {
      const st = this.game.state?.shared<{ farm?: string }>('session', () => ({ farm: 'the farm' }));
      return st?.value?.farm ?? 'the farm';
    } catch { return 'the farm'; }
  }

  private report(where: string, e: unknown): void {
    try { this.game.debug?.log('ui', `${where} failed:`, e); } catch { /* ignore */ }
    const w = globalThis as unknown as { __errors?: { path: string; message: string; count: number; kind: string }[] };
    try {
      const msg = e instanceof Error ? e.message : String(e);
      const list = (w.__errors ??= []);
      const hit = list.find((x) => x.path === where && x.message === msg);
      if (hit) hit.count++; else list.push({ path: where, message: msg, count: 1, kind: 'runtime' });
    } catch { /* ignore */ }
  }

  private log(...a: unknown[]): void { try { this.game.debug?.log('ui', ...a); } catch { /* ignore */ } }

  // ---- test/debug helpers
  /** Number of hit rects registered last frame (tests). */
  get debugHits(): readonly HitRec[] { return this.prevHits.slice(0, this.prevHitCount); }
}
