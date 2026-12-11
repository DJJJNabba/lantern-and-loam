/**
 * Toast stack: small transient notifications that slide in with a little overshoot, stack, merge repeats
 * ("Turnip ×3"), and fade out. Purely local; non-interactive (never steals input).
 *
 * Queue rules (F-03, F-22, feel debt 1): at most `MAX_VISIBLE` (2) on screen; the rest wait in order, merging
 * duplicates. While something must not be covered (a modal screen, the morning banner / season card, the day summary,
 * a cutscene, any `ui.holdToasts` predicate) new toasts are HELD and shown after it ends — `bad` toasts excepted
 * (failures are never delayed). Three or more toasts that arrive within 2 s just after waking become ONE summary toast.
 * Visible toasts share one width (a clean column) and pick a wrap that avoids a lone last word.
 */
import type { ItemStack, Rect } from '@/core/types';
import { easeInCubic, easeOutBack, springStep, type Spring } from './anim';
import { numStr } from './frame';
import type { UiRuntime } from './runtime';
import type { UiFrameImpl } from './widgets';

export type ToastKind = 'info' | 'good' | 'bad' | 'item';

interface Toast {
  stack?: ItemStack; text: string; icon?: string; kind: ToastKind; life: number; t: number; count: number; y: Spring;
  label: string; w: number; h: number; wrap: number; mw: number; mh: number;
  /** Runtime seconds when it was pushed (burst detection). */
  at: number;
}

/** Toasts on screen at once. */
export const MAX_VISIBLE = 2;
/** A burst = this many toasts... */
export const BURST_COUNT = 3;
/** ...arriving within this many seconds... */
export const BURST_SPAN = 2;
/** ...at most this long after waking (session start / a new morning) is merged into one summary toast. */
export const WAKE_WINDOW = 6;
/** Seconds a toast waits right after waking so a burst can gather into one summary. */
const WAKE_SETTLE = 0.6;
const MAX_PENDING = 12;
const OUT = 0.3;
const WRAPS = [150, 190] as const;
const ACCENT: Record<ToastKind, string> = { info: 'sky.1', good: 'leaf.4', bad: 'vermilion.2', item: 'amber.2' };

export class Toasts {
  private readonly list: Toast[] = [];
  private readonly pending: Toast[] = [];
  private time = 0;
  private wakeAt = -Infinity;
  private heldNow = false;
  private lastAt = -Infinity;

  constructor(private readonly rt: UiRuntime) {}

  /** Toasts on screen (incl. fading). */
  get count(): number { return this.list.length; }
  /** Toasts waiting for room or for a hold to end. */
  get queued(): number { return this.pending.length; }
  /** Texts on screen, oldest first (tests / tools). */
  visibleTexts(): string[] { return this.list.map((t) => t.text); }

  /** The player just woke (session start, a new morning): a burst in the next WAKE_WINDOW s becomes one summary. */
  markWake(): void { this.wakeAt = this.time; }

  push(text: string, opts?: { icon?: string; kind?: ToastKind; ms?: number }): void {
    const msg = String(text ?? '');
    if (!msg) return;
    const kind = opts?.kind ?? 'info';
    const life = Math.max(0.8, (opts?.ms ?? (kind === 'bad' ? 3200 : 2600)) / 1000);
    // merge repeats: on screen (not fading) or still waiting
    for (const t of this.list) {
      if (t.text === msg && t.icon === opts?.icon && t.t < t.life - OUT) {
        t.count++; t.t = Math.min(t.t, 0.25); t.life = Math.max(t.life, life); t.label = ''; return;
      }
    }
    for (const t of this.pending) {
      if (t.text === msg && t.icon === opts?.icon) { t.count++; t.life = Math.max(t.life, life); t.label = ''; return; }
    }
    this.lastAt = this.time;
    this.pending.push({ text: msg, icon: opts?.icon, kind, life, t: 0, count: 1, y: { x: -1, v: 0 }, label: '', w: 0, h: 0, wrap: WRAPS[0], mw: 0, mh: 0, at: this.time });
    if (this.pending.length > MAX_PENDING) this.pending.splice(this.pending.findIndex((t) => t.kind !== 'bad'), 1);
    this.release();
  }

  /** `held` = something on screen must not be covered: only `bad` toasts come out meanwhile. */
  update(dt: number, held = false): void {
    this.time += dt;
    this.heldNow = held;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const t = this.list[i]!;
      t.t += dt;
      if (t.t >= t.life) this.list.splice(i, 1);
    }
    this.release();
  }

  private live(): number { let n = 0; for (const t of this.list) if (t.t < t.life - OUT) n++; return n; }

  /** Move waiting toasts on screen while there is room (and no hold). */
  private release(): void {
    if (!this.pending.length) return;
    this.mergeBurst();
    // just after waking, let a burst gather for a moment before the first of it shows
    const head = this.pending[0]!;
    // (wait while more keep coming: until WAKE_SETTLE s pass without a new one, at most BURST_SPAN s)
    if (this.time - this.wakeAt <= WAKE_WINDOW && head.kind !== 'bad' && this.time - this.lastAt < WAKE_SETTLE && this.time - head.at < BURST_SPAN) return;
    while (this.pending.length && this.live() < MAX_VISIBLE) {
      const i = this.heldNow ? this.pending.findIndex((t) => t.kind === 'bad') : 0;
      if (i < 0) return;
      const t = this.pending.splice(i, 1)[0]!;
      t.t = 0;
      this.list.push(t);
      this.rt.sfx(t.kind === 'bad' ? 'toast.bad' : t.kind === 'good' ? 'toast.good' : t.kind === 'item' ? 'ui.toast' : 'toast.info', 0.5);
    }
  }

  /** Just after waking, three or more toasts within BURST_SPAN s become one summary (shown when room/hold allows). */
  private mergeBurst(): void {
    const p = this.pending;
    if (p.length < BURST_COUNT || this.time - this.wakeAt > WAKE_WINDOW) return;
    const group = p.filter((t) => t.kind !== 'bad' && t.at - p[0]!.at <= BURST_SPAN && !t.text.includes('\n'));
    if (group.length < BURST_COUNT) return;
    const lines = group.map((t) => (t.count > 1 ? `${t.text} ×${numStr(t.count)}` : t.text));
    const first = group[0]!;
    const sum: Toast = {
      text: lines.join('\n'), icon: first.icon, kind: group.some((t) => t.kind === 'good') ? 'good' : first.kind,
      life: Math.max(4, ...group.map((t) => t.life)) + 0.6 * (group.length - 1), t: 0, count: 1, y: { x: -1, v: 0 },
      label: '', w: 0, h: 0, wrap: WRAPS[0], mw: 0, mh: 0, at: first.at,
    };
    const idx = p.indexOf(first);
    for (const t of group) p.splice(p.indexOf(t), 1);
    p.splice(Math.min(idx, p.length), 0, sum);
  }

  /** Frame must be bound to a (non-interactive) overlay layer. Toasts stack downward from origin (x = centre). */
  draw(f: UiFrameImpl, origin: Rect): void {
    let y = origin.y;
    const dt = f.dt;
    // measure: one shared width for the column; the wider wrap when it saves a line (no lone last word)
    let colW = 48;
    for (const t of this.list) {
      if (!t.label) {
        t.label = t.count > 1 ? `${t.text} {c:wood.1}×${numStr(t.count)}{/c}` : t.text;
        let best = f.measure(t.label, { wrap: WRAPS[0] });
        t.wrap = WRAPS[0];
        for (let k = 1; k < WRAPS.length && !t.text.includes('\n'); k++) {
          const m = f.measure(t.label, { wrap: WRAPS[k] });
          if (m.h < best.h) { best = m; t.wrap = WRAPS[k]; }
        }
        t.mw = best.w; t.mh = best.h;
      }
      const icon = t.icon ? this.iconId(t.icon, t.kind) : null;
      const isz = icon ? Math.min(16, this.rt.spriteSize(icon).h) : 0;
      t.w = Math.max(48, t.mw + (icon ? isz + 4 : 0) + 14);
      t.h = Math.max(isz + 6, t.mh + 7);
      if (t.w > colW) colW = t.w;
    }
    for (const t of this.list) {
      const icon = t.icon ? this.iconId(t.icon, t.kind) : null;
      const isz = icon ? Math.min(16, this.rt.spriteSize(icon).h) : 0;
      if (t.y.x < 0) t.y.x = y;
      const ty = springStep(t.y, y, 16, dt);
      const kin = easeOutBack(Math.min(1, t.t / 0.28));
      const kout = t.t > t.life - OUT ? easeInCubic((t.t - (t.life - OUT)) / OUT) : 0;
      // one centred column of equal-width toasts; drops in from above with a little overshoot, floats up as it fades
      const x = Math.round(origin.x - colW / 2);
      const dy = -Math.round((1 - kin) * (t.h + 6)) - Math.round(kout * 8);
      const alpha = Math.min(1, t.t / 0.12) * (1 - kout);
      const td = f.draw as unknown as { alpha: number };
      const a0 = td.alpha;
      td.alpha = a0 * alpha;
      const sk = this.rt.skin;
      const yy = Math.round(ty) + dy;
      sk.panel(f.draw, x, yy, colW, t.h, 'toast');
      if (!sk.isArt('toast')) f.draw.rect(x + 2, yy + 2, 2, t.h - 4, sk.c(ACCENT[t.kind]));
      else f.draw.rect(x + 3, yy + t.h - 3, 4, 1, sk.c(ACCENT[t.kind]));
      let tx = x + 7;
      if (icon) {
        const iy = yy + Math.floor((t.h - isz) / 2);
        if (this.rt.hasSprite(icon)) f.sprite(icon, tx, iy);
        else f.item(t.stack ??= { id: t.icon!.replace(/^item\./, ''), qty: 1 }, tx, iy);
        tx += isz + 4;
      }
      f.text(t.label, tx, yy + Math.floor((t.h - t.mh) / 2) + 1, { wrap: t.wrap, color: 'ink.0' });
      td.alpha = a0;
      y += t.h + 3;
    }
  }

  private iconId(icon: string, kind: ToastKind): string {
    if (icon.includes('.')) return icon;
    return kind === 'item' || !this.rt.hasSprite(`ui.icon.${icon}`) ? this.rt.itemIcon(icon) : `ui.icon.${icon}`;
  }
}
