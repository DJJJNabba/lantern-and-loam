/** Drawing helpers for the almanac pages: chips, completion bars, silhouettes, page arrows, item lookups. */
import type { Game } from '@/core/game';
import type { Rect, RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { captionFont } from '@/systems/menu/item-grid';

export function col(game: Game, name: string, alpha = 1): RGBA {
  try { const c = game.ui.color(name); return [c[0], c[1], c[2], c[3] * alpha]; } catch { return [0.5, 0.5, 0.5, alpha]; }
}

export function sfx(game: Game, id: string, pitch = 1): void {
  try { game.audio?.sfx(id, { local: true, pitch }); } catch { /* audio optional */ }
}

export function clip(f: UiFrame, s: string, w: number, font = 'small'): string {
  if (f.measure(s, { font }).w <= w) return s;
  let t = s;
  while (t.length > 1 && f.measure(`${t}…`, { font }).w > w) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/** A rounded-ish chip button. Returns true when tapped. */
/**
 * Font for a whole strip of chips (M-17): `body` on phones where `small` is under ~9 CSS px, but only when every label
 * fits its chip in body (one size per strip, never mixed). `extra` = px each chip spends on an icon.
 */
export function chipFont(f: UiFrame, game: Game, labels: readonly string[], chipW: number, extra = 0): 'small' | 'body' {
  if (captionFont(game, f) !== 'body') return 'small';
  return labels.every((l) => f.measure(l).w + extra <= chipW - 4) ? 'body' : 'small';
}

export function chip(f: UiFrame, game: Game, id: string, r: Rect, label: string, on: boolean, opts: { icon?: string | null; tip?: string; accent?: string; font?: 'small' | 'body' } = {}): boolean {
  const h = f.hit(id, r, { focusable: true, tip: opts.tip ?? label });
  const d = f.draw;
  const accent = opts.accent ?? 'amber';
  const bg = on ? col(game, `${accent}.2`) : h.hovered || h.focused ? col(game, 'paper.3') : col(game, 'paper.2', 0.9);
  d.rect(r.x + 1, r.y, r.w - 2, r.h, bg);
  d.rect(r.x, r.y + 1, r.w, r.h - 2, bg);
  d.rect(r.x + 1, r.y + r.h - 1, r.w - 2, 1, col(game, 'ink.0', on ? 0.5 : 0.25));
  let tx = r.x + r.w / 2;
  const iconOn = !!opts.icon && !!game.sprites?.has(opts.icon);
  // phones: the body font when the small one would be under ~9 CSS px and the label still fits (M-17)
  const font = opts.font ?? 'small';
  if (iconOn && opts.icon) {
    const lw = label ? f.measure(label, { font }).w : 0;
    const total = 12 + (label ? lw + 2 : 0);
    const ix = Math.round(r.x + (r.w - total) / 2);
    f.sprite(opts.icon, ix, r.y + Math.round((r.h - 12) / 2), { scale: 1 });
    tx = ix + 14 + lw / 2;
  }
  // ink on amber: paper.4 on amber.2 was unreadable (qa-ui)
  if (label) f.text(label, Math.round(tx), r.y + Math.round((r.h - (font === 'body' ? 10 : 8)) / 2), { font, color: on ? (accent === 'amber' ? 'ink.0' : 'paper.4') : 'ink.0', align: 'center' });
  if (h.clicked && !on) sfx(game, 'ui.tab');
  return h.clicked;
}

/** Completion bar: a twine with tea-green fill and percent. */
export function pctBar(f: UiFrame, game: Game, r: Rect, frac: number, accent = 'tea'): void {
  const d = f.draw;
  d.rect(r.x, r.y, r.w, r.h, col(game, 'ink.0', 0.55));
  d.rect(r.x + 1, r.y + 1, r.w - 2, r.h - 2, col(game, 'paper.1'));
  const w = Math.round((r.w - 2) * Math.max(0, Math.min(1, frac)));
  if (w > 0) {
    d.rect(r.x + 1, r.y + 1, w, r.h - 2, col(game, `${accent}.2`));
    d.rect(r.x + 1, r.y + 1, w, 1, col(game, `${accent}.3`));
  }
  if (frac >= 1) d.rect(r.x + r.w - 3, r.y - 1, 2, r.h + 2, col(game, 'amber.3'));
}

/** Item icon, or a dark silhouette for unknown items. */
export function itemIcon(f: UiFrame, game: Game, id: string, x: number, y: number, known: boolean, scale = 1): void {
  const def = game.content.items.find(id);
  const spr = def?.sprite ?? `item.${id}`;
  if (known) { f.item({ id, qty: 1 }, x, y, { scale, qty: false }); return; }
  if (game.sprites?.has(spr)) f.draw.sprite(spr, x, y, { tint: [0.12, 0.1, 0.18], alpha: 0.55, scale, topLeft: true });
  else f.text('?', x + 8 * scale, y + 4 * scale, { align: 'center', color: 'ink.1' });
}

/** Left/right page arrows (≥ 18 px on touch). Returns -1 / +1 / 0. */
export function pager(f: UiFrame, game: Game, id: string, x: number, y: number, w: number, page: number, pages: number): number {
  if (pages <= 1) return 0;
  const s = f.touch ? 18 : 14;
  let out = 0;
  const L = game.sprites?.has('ui.arrow.left'), R = game.sprites?.has('ui.arrow.right');
  if (f.button(`${id}.prev`, { x, y, w: s, h: s }, L ? '' : '<', { disabled: page <= 0, tip: 'Previous page', ...(L ? { icon: 'ui.arrow.left' } : {}) })) out = -1;
  if (f.button(`${id}.next`, { x: x + w - s, y, w: s, h: s }, R ? '' : '>', { disabled: page >= pages - 1, tip: 'Next page', ...(R ? { icon: 'ui.arrow.right' } : {}) })) out = 1;
  const dots = Math.min(pages, 12);
  const dw = 6, start = Math.round(x + w / 2 - (dots * dw) / 2);
  for (let i = 0; i < dots; i++) {
    const on = i === Math.min(page, dots - 1);
    f.draw.rect(start + i * dw + 1, y + Math.floor(s / 2) - 1, on ? 4 : 2, on ? 3 : 2, col(game, on ? 'amber.2' : 'ink.1', on ? 1 : 0.5));
  }
  if (out) sfx(game, 'ui.page');
  return out;
}

export function spriteOr(game: Game, ids: string[]): string | null {
  for (const id of ids) if (game.sprites?.has(id)) return id;
  return null;
}
