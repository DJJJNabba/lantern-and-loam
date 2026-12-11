/**
 * A layer = one thing that draws widgets with its own id space: an open screen instance, a HUD element, the dialogue
 * box. It owns focus, animated values and scroll states for its widgets, and caches full widget keys.
 */
import type { Rect } from '@/core/types';
import { type Spring } from './anim';
import type { FocusItem } from './focus';
import { ScrollState } from './scroll';

export interface FocusRec extends FocusItem { claimsH: boolean }

export class Layer {
  /** Input this frame (false for covered/closing layers). */
  active = false;
  /** Receives keyboard/gamepad navigation this frame. */
  focusLayer = false;
  age = 0;
  focusId: string | null = null;
  focusReq: string | null = null;
  /** Focus moved by navigation this frame (scroll regions reveal the new focus). */
  navMoved = false;
  /** Pending close request from f.close(). */
  closeReq: { result: unknown } | null = null;
  tabsHandled = false;

  private focus: FocusRec[] = [];
  focusCount = 0;
  private prevFocus: FocusRec[] = [];
  prevFocusCount = 0;

  readonly anims = new Map<string, Spring & { seen: number }>();
  readonly scrolls = new Map<string, ScrollState>();
  private readonly keys = new Map<string, string>();
  private readonly subKeys = new Map<string, string[]>();
  /** Rect (screen px) of the most recent hovered/focused widget: tooltip anchor on touch/gamepad. */
  readonly tipAnchor: Rect = { x: 0, y: 0, w: 0, h: 0 };
  tipAnchorSet = false;
  /** Panel blocker key. */
  readonly panelKey: string;

  constructor(readonly key: string, readonly kind: 'screen' | 'hud' | 'dialogue' | 'overlay') {
    this.panelKey = key + '/#panel';
  }

  keyFor(id: string): string {
    let k = this.keys.get(id);
    if (k === undefined) { k = this.key + '/' + id; this.keys.set(id, k); }
    return k;
  }

  /** Local id for sub-widget `i` of `id` (tabs, choices): `${id}#${i}`, cached. */
  subId(id: string, i: number): string {
    let arr = this.subKeys.get(id);
    if (!arr) { arr = []; this.subKeys.set(id, arr); }
    let s = arr[i];
    if (s === undefined) { s = id + '#' + i; arr[i] = s; }
    return s;
  }

  /** Start of this layer's draw: rotate focus lists. */
  beginFrame(): void {
    const t = this.prevFocus; this.prevFocus = this.focus; this.focus = t;
    this.prevFocusCount = this.focusCount;
    this.focusCount = 0;
    this.tabsHandled = false;
    this.tipAnchorSet = false;
    this.navMoved = false;
  }

  addFocusable(id: string, x: number, y: number, w: number, h: number, claimsH: boolean): void {
    let r = this.focus[this.focusCount];
    if (!r) { r = { id, x, y, w, h, claimsH }; this.focus[this.focusCount] = r; }
    else { r.id = id; r.x = x; r.y = y; r.w = w; r.h = h; r.claimsH = claimsH; }
    this.focusCount++;
  }

  /** Focusables registered during the previous frame (navigation runs on these). */
  get previous(): readonly FocusRec[] { return this.prevFocus; }

  hasPrevFocusable(id: string): boolean {
    for (let i = 0; i < this.prevFocusCount; i++) if (this.prevFocus[i].id === id) return true;
    return false;
  }

  prevFocusRec(id: string | null): FocusRec | null {
    if (id === null) return null;
    for (let i = 0; i < this.prevFocusCount; i++) if (this.prevFocus[i].id === id) return this.prevFocus[i];
    return null;
  }

  scroll(id: string, frame: number): ScrollState {
    let s = this.scrolls.get(id);
    if (!s) { s = new ScrollState(); this.scrolls.set(id, s); }
    s.seen = frame;
    return s;
  }

  /** Drop animated values / scroll states unused for a while (call occasionally). */
  prune(frame: number, maxAge = 600): void {
    for (const [k, v] of this.anims) if (frame - v.seen > maxAge) this.anims.delete(k);
    for (const [k, v] of this.scrolls) if (frame - v.seen > maxAge) this.scrolls.delete(k);
  }
}
