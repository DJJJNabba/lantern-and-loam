/**
 * Touch overlay (maintained by the players agent): floating virtual stick + Use / Interact / Menu buttons and a
 * "rotate your device" notice in portrait. Fingers come from the kernel's multi-touch list (`input.touches`) every
 * frame, right after `input.poll` and before the UI snapshot: a finger that lands on a button is claimed at once
 * (`input.claimTouch`), a finger in the stick zone becomes the stick only once it drags or rests (a quick tap there
 * stays a world tap: tap-to-walk works anywhere that is not a control). Fingers over HUD widgets are never taken.
 * Buttons label themselves from `labels` (the players service sets the held item's verb and the current prompt);
 * Interact hides while there is nothing to interact with. `side` = 'right' puts the stick on the right (setting
 * `touch.stickSide`). Never covers the hotbar strip (bottom centre).
 */
import type { IInput, InputAction } from '@/core/services';
import type { Rect, Vec2 } from '@/core/types';
import { contains } from './geom';
import type { UiFrameImpl } from './widgets';
import type { Skin } from './skin';

export interface TouchLayout {
  /** A thumb landing here starts the floating stick. */
  stickZone: Rect;
  /** Resting stick base (drawn faintly while idle). */
  stick: Rect;
  use: Rect;
  interact: Rect;
  menu: Rect;
  /** Kept free for the hotbar (bottom centre); touch controls never cover it. */
  hotbar: Rect;
  /** Every rect the touch controls occupy (other HUD elements should avoid these). */
  reserved: Rect[];
  /** Slots for `addButton` extras (only the used ones are added to `reserved`). */
  extras?: Rect[];
}

/** What the buttons say (set every frame by the players service). */
export interface TouchLabels {
  /** Verb of the held item on the aim tile ('Water', 'Plant'), or null = 'Use'. */
  use: string | null;
  /** False = the held item cannot act on the aim tile (button dims). */
  useOk: boolean;
  /** Current interaction verb ('Talk', 'Open'), or null = hide the Interact button. */
  interact: string | null;
}

/**
 * An extra round touch button added by a system (`game.ui.touchControls.addButton`), e.g. combat's Dodge. Up to
 * three extras sit in fixed slots around the right-hand cluster (mirrored with `touch.stickSide`).
 */
export interface TouchButtonSpec {
  id: string;
  /** Logical action held while the finger is down (`input.setVirtual`), e.g. 'dodge'. */
  action?: string;
  /** Called once when a finger lands on the button. */
  onPress?(): void;
  /** Short verb drawn in the disc (or `icon`). */
  label?: string;
  icon?: string;
  /** Hidden when this returns false (no finger is claimed then). */
  visible?(): boolean;
  /** 0..1: draws a cooldown sweep / dims the button while > 0. */
  cooldown?(): number;
}

export const EXTRA_R = 13;
/** Extra button centres relative to the bottom-right corner (dx from the right edge, dy from the bottom). */
const EXTRA_SLOTS: readonly [number, number][] = [[64, 94], [106, 66], [96, 126]];

export const STICK_R = 24;
const KNOB_R = 11;
const BTN: Record<'use' | 'interact' | 'menu', number> = { use: 19, interact: 15, menu: 11 };
/** Extra hit margin around round buttons (thumbs are big). */
const SLOP = 7;
/** A stick-zone finger becomes the stick after moving this far (UI px) or resting this long. */
const STICK_DRAG = 6;
const STICK_REST = 0.16;

const circleRect = (cx: number, cy: number, r: number, out: Rect): Rect => { out.x = cx - r; out.y = cy - r; out.w = r * 2; out.h = r * 2; return out; };

/** Safe-area insets in UI px (notch / home indicator), see `IUi.insets`. */
export interface TouchInsets { top: number; right: number; bottom: number; left: number }
const NO_INSETS: TouchInsets = { top: 0, right: 0, bottom: 0, left: 0 };

/**
 * Pure layout for a UI size (UI virtual px). `side` = where the stick lives. `ins` = safe-area insets: the stick,
 * buttons and hotbar strip stay out of the notch and the home-indicator band (qa-mobile); the stick ZONE still
 * reaches the screen edge (a thumb landing near the notch still drives the stick).
 */
export function computeTouchLayout(w: number, h: number, out?: TouchLayout, side: 'left' | 'right' = 'left', ins: TouchInsets = NO_INSETS): TouchLayout {
  const o: TouchLayout = out ?? {
    stickZone: { x: 0, y: 0, w: 0, h: 0 }, stick: { x: 0, y: 0, w: 0, h: 0 }, use: { x: 0, y: 0, w: 0, h: 0 },
    interact: { x: 0, y: 0, w: 0, h: 0 }, menu: { x: 0, y: 0, w: 0, h: 0 }, hotbar: { x: 0, y: 0, w: 0, h: 0 }, reserved: [],
  };
  const il = Math.max(0, Math.round(ins.left)), ir = Math.max(0, Math.round(ins.right));
  const iw = Math.max(1, w - il - ir);
  h = Math.max(1, h - Math.max(0, Math.round(ins.bottom)));
  const hbW = Math.min(250, Math.max(0, iw - 2 * 112));
  o.hotbar.x = Math.round(il + iw / 2 - hbW / 2); o.hotbar.y = h - 26; o.hotbar.w = Math.round(hbW); o.hotbar.h = 26;
  const zw = Math.round(w * 0.4);
  o.stickZone.x = side === 'left' ? 0 : w - zw; o.stickZone.y = Math.round(h * 0.28); o.stickZone.w = zw; o.stickZone.h = h - o.stickZone.y;
  // positions computed for the right-hand cluster inside the inset area, mirrored for a left-handed layout
  w = iw;
  const mx = (x: number): number => il + (side === 'left' ? x : w - x);
  circleRect(mx(STICK_R + 16), h - STICK_R - 18, STICK_R, o.stick);
  circleRect(mx(w - BTN.use - 10), h - BTN.use - 12, BTN.use, o.use);
  circleRect(mx(w - BTN.use * 2 - BTN.interact - 14), h - BTN.interact - 40, BTN.interact, o.interact);
  circleRect(mx(w - BTN.menu - 12), h - BTN.use * 2 - BTN.menu - 30, BTN.menu, o.menu);
  o.reserved.length = 0;
  o.reserved.push(o.stick, o.use, o.interact, o.menu);
  o.extras ??= EXTRA_SLOTS.map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
  EXTRA_SLOTS.forEach(([dx, dy], i) => circleRect(mx(w - dx), h - dy, EXTRA_R, o.extras![i]!));
  return o;
}

type Role = 'stick' | 'use' | 'interact' | 'menu' | `x:${number}`;
interface Finger { role: Role | 'pending'; x: number; y: number; sx: number; sy: number; age: number }

/** The kernel Input's multi-touch surface (not on the IInput contract). */
interface TouchPointLike { readonly id: number; readonly ui: Vec2; readonly phase: string; readonly claimed: boolean; readonly primary: boolean; readonly age: number }
interface MultiTouch { readonly touches?: readonly TouchPointLike[]; claimTouch?(id: number): boolean }

export class TouchOverlay {
  readonly layout: TouchLayout = computeTouchLayout(480, 270);
  active = false;
  portrait = false;
  readonly labels: TouchLabels = { use: null, useOk: true, interact: 'Act' };
  private side: 'left' | 'right' = 'left';
  private readonly fingers = new Map<number, Finger>();
  private origin: Vec2 = { x: 0, y: 0 };
  private stickId = -1;
  private readonly held: Record<'use' | 'interact' | 'menu', number> = { use: 0, interact: 0, menu: 0 };
  /** Seconds each button has been visible (pop-in) / its label width cache. */
  private readonly shownT: Record<'use' | 'interact' | 'menu', number> = { use: 1, interact: 0, menu: 1 };
  private w = 480;
  private h = 270;
  private readonly moveV: Vec2 = { x: 0, y: 0 };
  private readonly extraList: TouchButtonSpec[] = [];
  private readonly extraHeld: number[] = [];

  /**
   * Add a round touch button (max 3 extras; later ones are ignored with a log). -> remove function.
   *   game.ui.touchControls.addButton({ id: 'dodge', action: 'dodge', label: 'Dodge', visible: () => inDepths() })
   */
  addButton(spec: TouchButtonSpec): () => void {
    if (this.extraList.some((b) => b.id === spec.id) || this.extraList.length >= EXTRA_SLOTS.length) return () => {};
    this.extraList.push(spec);
    this.extraHeld.push(0);
    this.syncReserved();
    return () => {
      const i = this.extraList.indexOf(spec);
      if (i < 0) return;
      for (const [id, f] of [...this.fingers]) if (f.role === `x:${i}`) this.fingerUp(id);
      this.extraList.splice(i, 1); this.extraHeld.splice(i, 1);
      this.syncReserved();
    };
  }
  /** Extra buttons currently registered (tests / layout). */
  get extras(): readonly TouchButtonSpec[] { return this.extraList; }

  private syncReserved(): void {
    const L = this.layout;
    L.reserved.length = 4;
    for (let i = 0; i < this.extraList.length; i++) if (L.extras?.[i]) L.reserved.push(L.extras[i]!);
  }
  private extraVisible(i: number): boolean {
    const b = this.extraList[i];
    if (!b) return false;
    try { return b.visible ? b.visible() !== false : true; } catch { return false; }
  }

  constructor(private readonly input: () => IInput | undefined, private readonly overUi: (x: number, y: number) => boolean) {}

  /** True while a finger is on a control. */
  get busy(): boolean { for (const f of this.fingers.values()) if (f.role !== 'pending') return true; return false; }
  get stickSide(): 'left' | 'right' { return this.side; }

  resize(w: number, h: number, side: 'left' | 'right' = this.side, ins: TouchInsets = NO_INSETS): void {
    const I = this.ins;
    if (w === this.w && h === this.h && side === this.side && ins.top === I.top && ins.right === I.right && ins.bottom === I.bottom && ins.left === I.left) return;
    this.w = w; this.h = h; this.side = side;
    I.top = ins.top; I.right = ins.right; I.bottom = ins.bottom; I.left = ins.left;
    computeTouchLayout(w, h, this.layout, side, I);
    this.syncReserved();
  }
  private readonly ins: TouchInsets = { ...NO_INSETS };

  setActive(on: boolean): void {
    if (this.active === on) return;
    this.active = on;
    if (!on) this.releaseAll();
  }

  private interactShown(): boolean { return !!this.labels.interact; }

  /** Decide what a new finger at UI (x, y) controls: a button, 'pending' (stick zone), or null (UI / world). */
  classify(x: number, y: number): Role | 'pending' | null {
    if (!this.active || this.portrait) return null;
    const L = this.layout;
    for (const role of ['use', 'interact', 'menu'] as const) {
      if (role === 'interact' && !this.interactShown()) continue;
      const r = L[role];
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2, rad = r.w / 2 + SLOP;
      if ((x - cx) ** 2 + (y - cy) ** 2 <= rad * rad) return role;
    }
    for (let i = 0; i < this.extraList.length; i++) {
      const r = L.extras?.[i];
      if (!r || !this.extraVisible(i)) continue;
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2, rad = r.w / 2 + SLOP - 2;
      if ((x - cx) ** 2 + (y - cy) ** 2 <= rad * rad) return `x:${i}`;
    }
    if (contains(L.hotbar, x, y)) return null;
    if (this.overUi(x, y)) return null;
    if (contains(L.stickZone, x, y) && this.stickId < 0) return 'pending';
    return null;
  }

  /**
   * Read this frame's fingers (call right after `input.poll`, before anything reads the pointer). Claims fingers on
   * controls; a claimed primary finger also consumes this frame's pointer press so it never reaches the UI or the world.
   */
  poll(dt: number): void {
    const inp = this.input() as (IInput & MultiTouch) | undefined;
    const touches = inp?.touches;
    if (!inp || !touches) return;
    for (const t of touches) {
      const f = this.fingers.get(t.id);
      if (t.phase === 'start' && !f) {
        const role = this.classify(t.ui.x, t.ui.y);
        if (!role) continue;
        this.fingers.set(t.id, { role, x: t.ui.x, y: t.ui.y, sx: t.ui.x, sy: t.ui.y, age: 0 });
        if (role !== 'pending') this.claim(inp, t, role);
        continue;
      }
      if (!f) continue;
      if (t.phase === 'end' || t.phase === 'cancel') { this.fingerUp(t.id); continue; }
      f.x = t.ui.x; f.y = t.ui.y; f.age += dt;
      if (f.role === 'pending') {
        if (Math.hypot(f.x - f.sx, f.y - f.sy) > STICK_DRAG || f.age >= STICK_REST) {
          if (this.stickId >= 0) { this.fingers.delete(t.id); continue; }
          this.claim(inp, t, 'stick');
        }
        continue;
      }
      if (f.role === 'stick') this.feedStick(f.x, f.y);
    }
    // fingers the kernel dropped without an end (blur / releaseAll)
    if (this.fingers.size) {
      for (const id of [...this.fingers.keys()]) if (!touches.some((t) => t.id === id)) this.fingerUp(id);
    }
  }

  private claim(inp: IInput & MultiTouch, t: TouchPointLike, role: Role): void {
    const f = this.fingers.get(t.id)!;
    const wasPrimary = t.primary;
    try { inp.claimTouch?.(t.id); } catch { /* ignore */ }
    if (wasPrimary) { try { inp.consume('pointer'); } catch { /* ignore */ } }
    f.role = role;
    if (role === 'stick') {
      this.stickId = t.id;
      const zone = this.layout.stickZone;
      this.origin.x = Math.max(zone.x + STICK_R + 2, Math.min(zone.x + zone.w - STICK_R - 2, f.sx));
      this.origin.y = Math.max(STICK_R + 2, Math.min(this.h - STICK_R - 2, f.sy));
      this.feedStick(f.x, f.y);
    } else if (role.startsWith('x:')) {
      this.pressExtra(Number(role.slice(2)), inp);
    } else {
      this.held[role as 'use'] = 1;
      try { inp.setVirtual(role as InputAction, true); inp.vibrate(8); } catch { /* ignore */ }
    }
  }

  private pressExtra(i: number, inp: IInput | undefined): void {
    const b = this.extraList[i];
    if (!b) return;
    this.extraHeld[i] = 1;
    try { if (b.action) inp?.setVirtual(b.action as InputAction, true); inp?.vibrate(8); } catch { /* ignore */ }
    try { b.onPress?.(); } catch (e) { console.error(`[ui] touch button ${b.id} failed`, e); }
  }

  /** Test / legacy feed: a finger landed on a control (returns false when it is not one). */
  fingerDown(id: number, x: number, y: number): boolean {
    const role = this.classify(x, y);
    if (!role) return false;
    this.fingers.set(id, { role: role === 'pending' ? 'stick' : role, x, y, sx: x, sy: y, age: 0 });
    const inp = this.input();
    if (role === 'pending' || role === 'stick') {
      this.stickId = id;
      this.origin.x = x; this.origin.y = y;
      this.feedStick(x, y);
    } else if (role.startsWith('x:')) {
      this.pressExtra(Number(role.slice(2)), inp);
    } else {
      this.held[role as 'use'] = 1;
      try { inp?.setVirtual(role as InputAction, true); } catch { /* ignore */ }
    }
    return true;
  }

  fingerMove(id: number, x: number, y: number): boolean {
    const f = this.fingers.get(id);
    if (!f) return false;
    f.x = x; f.y = y;
    if (f.role === 'stick') this.feedStick(x, y);
    return true;
  }

  fingerUp(id: number): boolean {
    const f = this.fingers.get(id);
    if (!f) return false;
    this.fingers.delete(id);
    const inp = this.input();
    if (f.role === 'stick') { this.stickId = -1; this.moveV.x = 0; this.moveV.y = 0; try { inp?.setVirtualMove(null); } catch { /* ignore */ } }
    else if (f.role.startsWith('x:')) {
      const i = Number(f.role.slice(2));
      this.extraHeld[i] = 0;
      const a = this.extraList[i]?.action;
      if (a) { try { inp?.setVirtual(a as InputAction, false); } catch { /* ignore */ } }
    } else if (f.role !== 'pending') { this.held[f.role as 'use'] = 0; try { inp?.setVirtual(f.role as InputAction, false); } catch { /* ignore */ } }
    return true;
  }

  releaseAll(): void {
    for (const id of [...this.fingers.keys()]) this.fingerUp(id);
  }

  /** Current stick vector (for tests/debug). */
  get stickVector(): Vec2 { return this.moveV; }

  private feedStick(x: number, y: number): void {
    const dx = (x - this.origin.x) / STICK_R, dy = (y - this.origin.y) / STICK_R;
    const l = Math.hypot(dx, dy);
    if (l < 0.16) { this.moveV.x = 0; this.moveV.y = 0; }
    else {
      // soft response: a gentle walk just past the dead zone, full speed well before the rim
      const mag = Math.min(1, 0.3 + ((Math.min(1, l) - 0.16) / 0.6) * 0.7);
      this.moveV.x = (dx / l) * mag; this.moveV.y = (dy / l) * mag;
    }
    try { this.input()?.setVirtualMove(this.moveV); } catch { /* ignore */ }
  }

  /** Kept for callers of the old capture-phase wiring: fingers now come from `input.touches` (see `poll`). */
  attach(_canvas: unknown, _toUi: unknown): void { /* no DOM listeners needed any more */ }

  // ------------------------------------------------------------------ drawing

  draw(f: UiFrameImpl, sk: Skin): void {
    if (!this.active || this.portrait) return;
    const d = f.draw, L = this.layout;
    // stick
    const held = this.stickId >= 0;
    const bx = held ? this.origin.x : L.stick.x + STICK_R, by = held ? this.origin.y : L.stick.y + STICK_R;
    let kx = bx, ky = by;
    if (held) { kx = bx + this.moveV.x * STICK_R; ky = by + this.moveV.y * STICK_R; }
    const baseA = held ? 0.55 : 0.28;
    if (sk.hasSprite('ui.touch.stick.base')) f.sprite('ui.touch.stick.base', bx, by, { center: true, alpha: baseA + 0.2 });
    else { disc(d, sk, bx, by, STICK_R, 'ink.1', baseA * 0.8); ring(d, sk, bx, by, STICK_R, 'paper.4', baseA); }
    if (sk.hasSprite('ui.touch.stick.knob')) f.sprite('ui.touch.stick.knob', kx, ky, { center: true, alpha: held ? 0.95 : 0.5 });
    else { disc(d, sk, kx, ky, KNOB_R, held ? 'paper.4' : 'paper.3', held ? 0.85 : 0.4); ring(d, sk, kx, ky, KNOB_R, 'wood.1', held ? 0.8 : 0.35); }
    // buttons
    const dt = Math.min(0.1, f.dt || 0);
    this.shownT.interact = this.interactShown() ? Math.min(1, this.shownT.interact + dt * 7) : Math.max(0, this.shownT.interact - dt * 9);
    this.button(f, sk, 'use', this.labels.use ?? 'Use', this.labels.useOk ? 1 : 0.55, 1);
    if (this.shownT.interact > 0.02) this.button(f, sk, 'interact', this.labels.interact ?? 'Act', 1, this.shownT.interact);
    this.button(f, sk, 'menu', '', 1, 1);
    for (let i = 0; i < this.extraList.length; i++) if (this.extraVisible(i)) this.drawExtra(f, sk, i);
  }

  private drawExtra(f: UiFrameImpl, sk: Skin, i: number): void {
    const b = this.extraList[i]!, r = this.layout.extras?.[i];
    if (!r) return;
    const d = f.draw;
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const down = (this.extraHeld[i] ?? 0) > 0;
    let cd = 0;
    try { cd = Math.max(0, Math.min(1, b.cooldown?.() ?? 0)); } catch { cd = 0; }
    const a = cd > 0 ? 0.55 : 1;
    disc(d, sk, cx, cy, EXTRA_R - (down ? 1 : 0), down ? 'amber.2' : 'ink.1', (down ? 0.85 : 0.5) * a);
    ring(d, sk, cx, cy, EXTRA_R - (down ? 1 : 0), down ? 'amber.4' : 'paper.4', (down ? 0.95 : 0.6) * a);
    if (cd > 0) d.rect(Math.round(cx - EXTRA_R + 3), Math.round(cy + EXTRA_R - 4), Math.round((EXTRA_R * 2 - 6) * (1 - cd)), 1, sk.ca('amber.3', 0.9));
    if (b.icon && sk.hasSprite(b.icon)) { f.sprite(b.icon, cx, cy, { center: true, alpha: a }); return; }
    const label = b.label ?? b.id;
    const font = f.measure(label).w > EXTRA_R * 2 - 4 ? 'small' : undefined;
    f.text(label, Math.round(cx), Math.round(cy) - (font ? 3 : 4), { font, color: down ? 'ink.0' : 'paper.4', align: 'center', alpha: 0.95 * a, shadow: !down });
  }

  private button(f: UiFrameImpl, sk: Skin, role: 'use' | 'interact' | 'menu', label: string, dim: number, pop: number): void {
    const r = this.layout[role];
    const d = f.draw;
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const k = pop < 1 ? 0.6 + 0.4 * easeOut(pop) : 1;
    const rad = (r.w / 2) * k;
    const down = this.held[role] > 0;
    const shrink = down ? 1 : 0;
    const a = Math.min(1, pop * 1.5) * dim;
    if (sk.hasSprite('ui.touch.btn')) {
      // pixel art: whole-pixel scale only (the hit area is larger than the art anyway)
      f.sprite('ui.touch.btn', cx, cy + shrink, { center: true, alpha: (down ? 1 : 0.8) * a, ...(pop < 1 ? { scale: k } : {}) });
    } else {
      disc(d, sk, cx, cy, rad - shrink, down ? 'amber.2' : 'ink.1', (down ? 0.85 : 0.5) * a);
      ring(d, sk, cx, cy, rad - shrink, down ? 'amber.4' : 'paper.4', (down ? 0.95 : 0.6) * a);
    }
    if (role === 'menu') {
      if (sk.hasSprite('ui.touch.btn.menu')) { f.sprite('ui.touch.btn.menu', cx, cy, { center: true, alpha: a }); return; }
      const c = sk.ca('paper.4', 0.9 * a);
      for (let i = -1; i <= 1; i++) d.rect(Math.round(cx) - 4, Math.round(cy) + i * 3 - 1, 9, 1, c);
      return;
    }
    // verb label (falls back to the art glyph only for the generic labels)
    const generic = label === 'Use' || label === 'Act';
    if (generic && sk.hasSprite(`ui.touch.btn.${role}`)) { f.sprite(`ui.touch.btn.${role}`, cx, cy, { center: true, alpha: a }); return; }
    // fit the verb inside the disc: full label, else its first word, else the small font
    const room = rad * 2 - 5;
    let text = label, font: string | undefined;
    if (f.measure(text).w > room) text = label.split(/\s+/)[0] ?? label;
    if (f.measure(text).w > room) font = 'small';
    f.text(text, Math.round(cx), Math.round(cy) - (font ? 3 : 4) + shrink, { font, color: down ? 'ink.0' : 'paper.4', align: 'center', alpha: 0.95 * a, shadow: !down });
  }

  /** "Rotate your device" notice (portrait on touch). */
  drawRotate(f: UiFrameImpl, sk: Skin, t: number): void {
    const d = f.draw;
    d.rect(0, 0, f.w, f.h, sk.ca('ink.0', 0.96));
    const k = Math.max(1, Math.min(3, Math.floor(Math.min(f.w, f.h) / 190)));
    const cx = Math.round(f.w / 2), cy = Math.round(f.h / 2) - 16 * k;
    const landscape = Math.floor(t / 1.2) % 2 === 1;
    const pw = (landscape ? 34 : 20) * k, ph = (landscape ? 20 : 34) * k;
    sk.round(d, cx - pw / 2, cy - ph / 2, pw, ph, sk.c('paper.4'));
    d.rect(cx - pw / 2 + 2 * k, cy - ph / 2 + 2 * k, pw - 4 * k, ph - 4 * k, sk.c(landscape ? 'leaf.3' : 'ink.2'));
    f.text('Turn your device sideways', cx, cy + 26 * k, { color: 'paper.4', align: 'center', scale: k });
    f.text('Lantern & Loam plays in landscape', cx, cy + 40 * k, { font: 'small', color: 'paper.2', align: 'center', scale: k });
  }
}

const easeOut = (t: number): number => 1 - (1 - t) * (1 - t);

function disc(d: UiFrameImpl['draw'], sk: Skin, cx: number, cy: number, r: number, col: string, a: number): void {
  const c = sk.ca(col, a);
  const x0 = Math.round(cx), y0 = Math.round(cy), rr = Math.round(r);
  for (let dy = -rr; dy < rr; dy++) {
    const hw = Math.round(Math.sqrt(Math.max(0, rr * rr - (dy + 0.5) * (dy + 0.5))));
    if (hw > 0) d.rect(x0 - hw, y0 + dy, hw * 2, 1, c);
  }
}

function ring(d: UiFrameImpl['draw'], sk: Skin, cx: number, cy: number, r: number, col: string, a: number): void {
  const c = sk.ca(col, a);
  const x0 = Math.round(cx), y0 = Math.round(cy), rr = Math.round(r);
  let prev = 0;
  for (let dy = -rr; dy < rr; dy++) {
    const hw = Math.round(Math.sqrt(Math.max(0, rr * rr - (dy + 0.5) * (dy + 0.5))));
    const span = Math.max(1, Math.abs(hw - prev));
    d.rect(x0 - hw, y0 + dy, span, 1, c);
    d.rect(x0 + hw - span, y0 + dy, span, 1, c);
    prev = hw;
  }
}
