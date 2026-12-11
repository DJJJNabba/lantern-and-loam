/**
 * The story overlay (local, cosmetic): a non-modal UI screen drawn above the cutscene stage that shows a letter read
 * in voice-over, the epilogue card and the paper-scroll credits. State lives in one object per game instance (a
 * WeakMap, never module gameplay state); the custom steps in steps.ts drive it.
 */
import type { Game } from '@/core/game';
import type { UiFrame } from '@/core/ui';
import type { RGBA } from '@/core/types';
import { creditRows, type CreditRow } from './credits';

export const OVERLAY = 'story.overlay';

export interface VoState { lines: string[]; hand: 'ottilie' | 'posy'; shown: number; lineT: number[]; alpha: number }
export interface CardState { title: string; text: string; alpha: number }
export interface CreditsState { y: number; alpha: number; rows: CreditRow[]; height: number; speed: number; boost: number; done: boolean }
export interface Overlay { vo: VoState | null; card: CardState | null; credits: CreditsState | null; open: boolean }

const STATE = new WeakMap<Game, Overlay>();
export function overlayOf(game: Game): Overlay {
  let o = STATE.get(game);
  if (!o) STATE.set(game, (o = { vo: null, card: null, credits: null, open: false }));
  return o;
}

/** Open the overlay screen if the UI exists (idempotent). */
export function showOverlay(game: Game): void {
  const g = game as Partial<Game>;
  const o = overlayOf(game);
  if (!g.ui || o.open) return;
  o.open = true;
  if (!g.ui.isOpen(OVERLAY)) void g.ui.open(OVERLAY);
}

/** Close it when nothing is left to draw. */
export function idleOverlay(game: Game): void {
  const g = game as Partial<Game>;
  const o = overlayOf(game);
  if (o.vo || o.card || o.credits || !o.open) return;
  o.open = false;
  try { if (g.ui?.isOpen(OVERLAY)) g.ui.close(OVERLAY); } catch { /* optional */ }
}

export function registerOverlay(game: Game): void {
  const g = game as Partial<Game>;
  if (!g.ui) return;
  const col = (name: string, a = 1): RGBA => { const c = g.ui!.color(name); return [c[0], c[1], c[2], (c[3] ?? 1) * a]; };
  g.ui.register({
    id: OVERLAY, modal: false, dim: false,
    onBack: () => true,
    draw: (f: UiFrame) => {
      const o = overlayOf(game);
      if (o.vo) drawVo(f, o.vo, col);
      if (o.card) drawCard(f, o.card, col);
      if (o.credits) drawCredits(f, o.credits, col, game);
    },
  });
}

/** A letter in voice-over: her lines appear one by one over a soft dark band; '~' lines are in Posy's hand. */
function drawVo(f: UiFrame, v: VoState, col: (n: string, a?: number) => RGBA): void {
  const s = f.safe;
  const ww = Math.min(320, s.w - 40), x = Math.round(s.x + (s.w - ww) / 2);
  const lh = 14;
  const h = v.lines.length * lh;
  const y0 = Math.round(s.y + s.h * 0.42 - h / 2);
  for (let i = 0; i < 7; i++) {
    const k = 1 - i / 7;
    f.draw.rect(0, y0 - 10 - i * 3, f.w, h + 18 + i * 6, col('ink.0', 0.1 * k * v.alpha));
  }
  for (let i = 0; i < Math.min(v.shown, v.lines.length); i++) {
    const raw = v.lines[i];
    const posy = raw.startsWith('~') !== (v.hand === 'posy');
    const text = raw.replace(/^~/, '');
    const a = Math.min(1, (v.lineT[i] ?? 0) / 0.9) * v.alpha;
    f.text(text, x, y0 + i * lh, { align: 'center', wrap: ww, color: posy ? 'amber.3' : 'paper.4', shadow: 'ink.0', alpha: a, font: posy ? 'small' : undefined });
  }
}

/** The epilogue card: a paper slip on black. */
function drawCard(f: UiFrame, c: CardState, col: (n: string, a?: number) => RGBA): void {
  const s = f.safe;
  f.draw.rect(0, 0, f.w, f.h, col('ink.0', c.alpha));
  const cw = Math.min(250, s.w - 40);
  const th = f.measure(c.text, { wrap: cw - 28, lineHeight: 11 }).h;
  const ch = 40 + th;
  const x = Math.round(s.x + (s.w - cw) / 2), y = Math.round(s.y + (s.h - ch) / 2);
  if (c.alpha < 0.05) return;
  f.panel({ x, y, w: cw, h: ch }, 'paper');
  f.text(c.title, x + cw / 2, y + 9, { align: 'center', font: 'title', color: 'ink.0', alpha: c.alpha });
  f.text(c.text, x + 14, y + 30, { align: 'center', wrap: cw - 28, color: 'ink.1', alpha: c.alpha, lineHeight: 11 });
}

/** The paper-scroll credits: rows scroll up inside a scroll held by two lacquered rollers. */
function drawCredits(f: UiFrame, c: CreditsState, col: (n: string, a?: number) => RGBA, game: Game): void {
  const s = f.safe;
  f.draw.rect(0, 0, f.w, f.h, col('ink.0', c.alpha));
  const W = Math.min(300, s.w - 24), H = Math.min(s.h - 6, 210);
  const x = Math.round(s.x + (s.w - W) / 2), y = Math.round(s.y + (s.h - H) / 2);
  f.panel({ x: x + 6, y, w: W - 12, h: H }, 'paper');
  // contents, clipped to the paper
  const top = y + 8, bottom = y + H - 8;
  f.draw.pushClip(x + 8, top, W - 16, bottom - top);
  let ry = Math.round(bottom - c.y);
  const cx = x + W / 2;
  const sprites = (game as Partial<Game>).sprites;
  for (const r of c.rows) {
    if (ry > bottom + 40) break;
    if (ry + r.h >= top - 4) {
      if (r.kind === 'title') f.text(r.text, cx, ry, { align: 'center', font: 'title', color: 'ink.0' });
      else if (r.kind === 'head') f.text(r.text, cx, ry + 2, { align: 'center', color: 'vermilion.1' });
      // wrapped text aligns inside its wrap box (left edge = x), so start the box at the paper's inner margin
      else if (r.kind === 'line') f.text(r.text, x + 24, ry, { align: 'center', wrap: W - 48, color: 'ink.1', lineHeight: 11 });
      else if (r.kind === 'small') f.text(r.text, x + 24, ry, { align: 'center', wrap: W - 48, color: 'ink.1', font: 'small' });
      else if (r.kind === 'cast') {
        const px = x + 34;
        if (r.npc && sprites?.has(`portrait.${r.npc}`)) f.sprite(`portrait.${r.npc}`, px, ry, { scale: 0.5 });
        else f.draw.rect(px, ry, 24, 24, col('paper.2'));
        f.text(r.text, px + 30, ry + 3, { color: 'ink.0' });
        if (r.sub) f.text(r.sub, px + 30, ry + 14, { color: 'ink.1', font: 'small' });
      }
    }
    ry += r.h;
  }
  f.draw.popClip();
  roller(f, x, y - 4, W, col);
  roller(f, x, y + H - 3, W, col);
  if (c.done) return;
}

function roller(f: UiFrame, x: number, y: number, w: number, col: (n: string, a?: number) => RGBA): void {
  f.draw.rect(x + 2, y, w - 4, 7, col('wood.1'));
  f.draw.rect(x + 2, y + 1, w - 4, 2, col('wood.3'));
  f.draw.rect(x + 2, y + 5, w - 4, 2, col('wood.0'));
  for (const cx of [x, x + w - 6]) {
    f.draw.rect(cx, y - 1, 6, 9, col('vermilion.1'));
    f.draw.rect(cx + 1, y, 2, 7, col('vermilion.3'));
  }
}

export { creditRows };
