/** Small drawing helpers shared by the title screens (immediate mode, UiFrame only). */
import type { Rect, RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { CLOTH, HAIR_COLORS } from '@/art/characters/rig';

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const easeOut = (t: number): number => 1 - (1 - clamp01(t)) ** 3;
export const easeBack = (t: number): number => { const c = 1.6, x = clamp01(t) - 1; return 1 + (c + 1) * x * x * x + c * x * x; };

export const R = (x: number, y: number, w: number, h: number): Rect => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });

/** Standard sub-screen frame: a lacquer panel inside the safe box with a hanging title board. Returns the content rect. */
export function screenFrame(f: UiFrame, title: string, opts: { w?: number; h?: number } = {}): Rect {
  const s = f.safe;
  const w = Math.min(s.w - 8, opts.w ?? 392), h = Math.min(s.h - 10, opts.h ?? 206);
  const rise = Math.round((1 - easeOut(f.age / 0.28)) * 10);
  const p = R(s.x + (s.w - w) / 2, s.y + (s.h - h) / 2 + 6 + rise, w, h);
  f.panel(p, 'panel');
  const tw = f.measure(title, { font: 'title' }).w + 28;
  const hr = R(p.x + (p.w - tw) / 2, p.y - 9, tw, 20);
  f.panel(hr, 'summary.header');
  f.text(title, hr.x + hr.w / 2, hr.y + 5, { font: 'title', color: 'paper.4', align: 'center', outline: 'ink.0' });
  return R(p.x + 9, p.y + 13, p.w - 18, p.h - 21);
}

/** A "< value >" stepper row. Returns -1 / +1 when an arrow (or the value, = +1) is activated, else 0. */
export function stepRow(f: UiFrame, id: string, r: Rect, label: string, value: string, opts: { swatch?: RGBA | null; labelW?: number } = {}): number {
  const lw = opts.labelW ?? 62;
  const bw = f.touch ? 18 : 14;
  f.text(label, r.x, r.y + Math.floor((r.h - 9) / 2), { color: 'ink.1' });
  const ax = r.x + lw, aw = r.w - lw;
  let out = 0;
  const left = R(ax, r.y, bw, r.h), right = R(ax + aw - bw, r.y, bw, r.h), mid = R(ax + bw + 1, r.y, aw - bw * 2 - 2, r.h);
  const hl = f.hit(`${id}.l`, left, { focusable: true }), hr = f.hit(`${id}.r`, right, { focusable: true }), hm = f.hit(`${id}.m`, mid, { focusable: false });
  const glow = (h: { hovered: boolean; focused: boolean; down: boolean }, b: Rect) => {
    if (h.hovered || h.focused) f.draw.rect(b.x, b.y, b.w, b.h, f.focused(`${id}.l`) || f.focused(`${id}.r`) ? colour(f, 'amber.3', 0.55) : colour(f, 'amber.4', 0.35));
  };
  f.panel(mid, 'slot');
  glow(hl, left); glow(hr, right);
  f.sprite('ui.arrow.left', left.x + Math.floor((bw - 8) / 2), left.y + Math.floor((r.h - 11) / 2) + (hl.down ? 1 : 0));
  f.sprite('ui.arrow.right', right.x + Math.floor((bw - 8) / 2), right.y + Math.floor((r.h - 11) / 2) + (hr.down ? 1 : 0));
  let tx = mid.x + mid.w / 2;
  if (opts.swatch) {
    const sw = R(mid.x + 4, mid.y + Math.floor((mid.h - 8) / 2), 8, 8);
    f.draw.rect(sw.x - 1, sw.y - 1, sw.w + 2, sw.h + 2, colour(f, 'ink.0', 1));
    f.draw.rect(sw.x, sw.y, sw.w, sw.h, opts.swatch);
    tx += 6;
  }
  f.text(value, tx, r.y + Math.floor((r.h - 9) / 2), { color: 'ink.0', align: 'center' });
  if (hl.clicked) out = -1;
  if (hr.clicked || hm.clicked) out = 1;
  if (out) f.anim(`${id}.k`, out, 1);
  return out;
}

const cache = new Map<string, RGBA>();
export function colour(f: UiFrame, name: string, alpha = 1): RGBA {
  void f;
  const key = `${name}@${alpha}`;
  let c = cache.get(key);
  if (!c) { c = withAlpha(resolve(name), alpha); cache.set(key, c); }
  return c;
}
let resolver: ((name: string) => RGBA) | null = null;
export function setColourResolver(fn: (name: string) => RGBA): void { resolver = fn; cache.clear(); }
const resolve = (name: string): RGBA => (resolver ? resolver(name) : [1, 1, 1, 1]);
const withAlpha = (c: RGBA, a: number): RGBA => [c[0], c[1], c[2], (c[3] ?? 1) * a];

/** Swatch colour for a cloth or hair colour option. */
export function swatchFor(f: UiFrame, kind: 'cloth' | 'hair' | 'skin', v: string): RGBA | null {
  if (kind === 'skin') return colour(f, `${v}.2`);
  const t = kind === 'hair' ? HAIR_COLORS[v] : CLOTH[v];
  if (!t) return null;
  return colour(f, `${t[0]}.${t[1][2]}`);
}

/** Paper card with an optional portrait at the left. Returns the text area. */
export function card(f: UiFrame, r: Rect, portrait: string | null, frame = 0): Rect {
  f.panel(r, 'paper');
  if (portrait) {
    const pr = R(r.x + 4, r.y + Math.floor((r.h - 54) / 2), 54, 54);
    f.panel(pr, 'dialogue.portrait');
    f.sprite(portrait, pr.x + 3, pr.y + 3, { frame });
    return R(pr.x + pr.w + 5, r.y + 4, r.w - pr.w - 13, r.h - 8);
  }
  return R(r.x + 6, r.y + 4, r.w - 12, r.h - 8);
}

/** Dim full-screen veil (fades). */
export function veil(f: UiFrame, alpha: number, name = 'ink.0'): void {
  if (alpha <= 0.001) return;
  f.draw.rect(0, 0, f.w, f.h, colour(f, name, Math.min(1, alpha)));
}

/** A small hint line for the current input mode. */
export function hint(f: UiFrame, mode: 'kbm' | 'gamepad' | 'touch', parts: { kbm: string; pad: string; touch: string }): string {
  return mode === 'touch' ? parts.touch : mode === 'gamepad' ? parts.pad : parts.kbm;
}
