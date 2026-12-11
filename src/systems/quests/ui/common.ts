/** Drawing helpers shared by the journal, letters, board and fanfare (paper, wax seals, parcels, reward cards). */
import type { Game } from '@/core/game';
import type { Reward } from '@/core/schema/common';
import type { Rect, RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { rewardIcon, rewardLabel } from '../rewards';

export const col = (game: Game, name: string, a = 1): RGBA => {
  const c = game.ui?.color?.(name) ?? [0, 0, 0, 1];
  return [c[0], c[1], c[2], (c[3] ?? 1) * a];
};

/** Filled disc made of rects (pixel-art friendly). */
export function disc(f: UiFrame, cx: number, cy: number, r: number, c: RGBA): void {
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.8));
    f.draw.rect(Math.round(cx - half), Math.round(cy + dy), half * 2 + 1, 1, c);
  }
}

/** A vermilion wax seal with a tiny lantern mark. */
export function waxSeal(f: UiFrame, game: Game, cx: number, cy: number, r = 6, alpha = 1): void {
  disc(f, cx + 1, cy + 1, r, col(game, 'vermilion.0', 0.6 * alpha));
  disc(f, cx, cy, r, col(game, 'vermilion.1', alpha));
  disc(f, cx - 0.5, cy - 0.5, r - 2, col(game, 'vermilion.2', alpha));
  // lantern glyph: body + cap
  f.draw.rect(cx - 1, cy - 2, 3, 4, col(game, 'vermilion.4', alpha));
  f.draw.rect(cx - 2, cy - 3, 5, 1, col(game, 'vermilion.4', alpha));
  f.draw.rect(cx, cy + 2, 1, 1, col(game, 'vermilion.4', alpha));
}

/** A paper-wrapped parcel tied with string and sealed; the content icon peeks when `open`. */
export function parcel(f: UiFrame, game: Game, r: Rect, opts: { taken?: boolean; pressed?: boolean; bob?: number } = {}): void {
  const y = r.y + (opts.pressed ? 1 : 0) + (opts.bob ?? 0);
  const a = opts.taken ? 0.35 : 1;
  f.draw.rect(r.x + 1, y + 2, r.w, r.h, col(game, 'ink.0', 0.25 * a));
  f.draw.rect(r.x, y, r.w, r.h, col(game, 'wood.4', a));
  f.draw.rect(r.x, y, r.w, 2, col(game, 'wood.5', a));
  f.draw.rect(r.x, y + r.h - 2, r.w, 2, col(game, 'wood.3', a));
  // string
  const sx = r.x + Math.floor(r.w / 2), sy = y + Math.floor(r.h / 2);
  f.draw.rect(sx, y, 1, r.h, col(game, 'paper.4', a));
  f.draw.rect(r.x, sy, r.w, 1, col(game, 'paper.4', a));
  if (!opts.taken) waxSeal(f, game, sx, sy, 5);
}

/** Portrait in a postage-stamp frame (falls back to an initial). */
export function stamp(f: UiFrame, game: Game, npc: string | undefined, x: number, y: number, size = 28, name = '?'): void {
  f.draw.rect(x - 2, y - 2, size + 4, size + 4, col(game, 'paper.4'));
  // perforations
  for (let i = 0; i < size + 4; i += 4) {
    f.draw.rect(x - 2 + i, y - 3, 2, 1, col(game, 'paper.4'));
    f.draw.rect(x - 2 + i, y + size + 2, 2, 1, col(game, 'paper.4'));
  }
  f.draw.rect(x, y, size, size, col(game, 'mist.2'));
  const pid = npc ? (game.content.npcs.find(npc)?.portrait ?? `portrait.${npc}`) : '';
  if (pid && game.sprites?.has?.(pid)) {
    f.draw.pushClip(x, y, size, size);
    f.sprite(pid, x + size / 2 - 24 * (size / 48), y, { scale: size / 48 });
    f.draw.popClip();
  } else {
    f.text(name.charAt(0).toUpperCase(), x + size / 2, y + size / 2 - 8, { font: 'title', align: 'center', color: 'ink.1' });
  }
}

/** Width a row of reward cards will take. */
export function rewardCardsWidth(f: UiFrame, game: Game, rewards: readonly Reward[]): number {
  let w = 0;
  for (const r of rewards) {
    if (r.type === 'flag') continue;
    w += 20 + Math.min(90, f.measure(rewardLabel(game, r), { font: 'small' }).w) + 4 + 3;
  }
  return Math.max(0, w - 3);
}

/** A row of reward cards; returns the width used. */
export function rewardCards(f: UiFrame, game: Game, rewards: readonly Reward[], x: number, y: number, maxW: number, opts: { h?: number; alpha?: number } = {}): number {
  const h = opts.h ?? 18;
  let cx = x;
  for (const r of rewards) {
    if (r.type === 'flag') continue;
    const label = rewardLabel(game, r);
    const tw = Math.min(90, f.measure(label, { font: 'small' }).w);
    const w = 20 + tw + 4;
    if (cx + w > x + maxW) break;
    f.panel({ x: cx, y, w, h }, 'paper');
    const icon = rewardIcon(game, r);
    if (r.type === 'item') f.item({ id: r.id, qty: 1, ...(r.quality ? { quality: r.quality } : {}) }, cx + 2, y + (h - 16) / 2, { qty: false, alpha: opts.alpha ?? 1 });
    else f.sprite(icon, cx + 4, y + (h - 12) / 2, { alpha: opts.alpha ?? 1 });
    f.text(label, cx + 19, y + (h - 7) / 2 + 1, { font: 'small', color: r.type === 'money' ? 'straw.0' : 'ink.0', alpha: opts.alpha ?? 1 });
    cx += w + 3;
  }
  return cx - x;
}

/** Marker sprite of a quest kind. */
export const kindIcon = (kind: string): string => (kind === 'main' ? 'ui.icon.lantern' : kind === 'request' ? 'ui.icon.mail' : 'ui.icon.quest');

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
