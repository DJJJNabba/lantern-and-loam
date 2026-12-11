/** Steam & Snow Fair minigames (client): the snow sculpture plot. (The egg race reuses the roast engine.) */
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { Minigame, PlayView } from '../../core/types';
import { C, alpha, frame } from '../../core/draw';
import { sfx } from '../../autumn/stage';
import { CARDS, cardGrid, gridFromTaps, likeness, GW, GH, type Cell } from './sculpture';

export interface SculptRun { seed: number; card: string; taps: number[]; [k: string]: unknown }

function drawCell(f: UiFrame, c: Cell, x: number, y: number, size: number, ghost = false): void {
  if (!c) return;
  if (ghost) {
    // the silhouette card: ink shapes on paper
    const ink: [number, number, number, number] = [0.16, 0.13, 0.22, 1];
    for (let yy = 0; yy < size; yy++) {
      const t = yy / size;
      let x0 = 0, x1 = size;
      if (c === 2 && t < 0.5) { const w = Math.sqrt(Math.max(0, 0.25 - (0.5 - t) ** 2)) * 2 * size; x0 = (size - w) / 2; x1 = x0 + w; }
      if (c === 3) x0 = size * (1 - t);
      if (c === 4) x1 = size * t;
      f.draw.rect(Math.round(x + x0), y + yy, Math.max(0, Math.round(x1 - x0)), 1, ink);
    }
    return;
  }
  f.sprite('ui.festb.snow', x, y, { frame: c - 1, scale: Math.max(1, Math.round(size / 16)) });
}

export class SculptureGame implements Minigame {
  private local: number[] | null = null;
  private t = 0;
  constructor(private readonly v: PlayView<SculptRun>) {}
  update(dt: number): void { this.t += dt; }
  private taps(): number[] {
    const remote = this.v.run()?.taps ?? [];
    if (!this.local || remote.length > this.local.length) this.local = [...remote];
    return this.local;
  }
  status(): string {
    const r = this.v.run(); if (!r) return '';
    const l = likeness(gridFromTaps(this.taps()), cardGrid(r.card));
    return `${CARDS[r.card]?.name ?? 'Warden'}: ${Math.round(l * 100)}% like`;
  }
  hint(): string { return 'Tap a square to stack snow: block, round, slope, slope, clear. Copy the card.'; }
  draw(f: UiFrame, a: Rect): void {
    const r = this.v.run(); if (!r) return;
    const g = this.v.game;
    // snowy ground and a winter sky strip
    f.draw.rect(a.x, a.y, a.w, a.h, [0.78, 0.84, 0.92, 1]);
    f.draw.rect(a.x, a.y, a.w, 26, [0.55, 0.65, 0.8, 1]);
    for (let k = 0; k < 24; k++) {
      const sx = a.x + ((k * 53 + Math.round(this.t * 9 * (1 + (k % 3)))) % a.w), sy = a.y + ((k * 29 + Math.round(this.t * 14 * (1 + (k % 2)))) % a.h);
      f.draw.rect(sx, sy, 1 + (k % 2), 1 + (k % 2), [1, 1, 1, 0.8]);
    }
    // the card (left)
    const cs = 12;
    const cardW = GW * cs + 16, cardH = GH * cs + 34;
    const cx = a.x + 10, cy = a.y + 30;
    f.panel({ x: cx, y: cy, w: cardW, h: cardH }, 'paper');
    f.text(CARDS[r.card]?.name ?? 'Warden', cx + cardW / 2, cy + 5, { font: 'small', align: 'center', color: 'ink.0' });
    const card = cardGrid(r.card);
    card.forEach((c, i) => drawCell(f, c, cx + 8 + (i % GW) * cs, cy + 18 + Math.floor(i / GW) * cs, cs, true));
    // the plot (right)
    const size = Math.min(30, Math.floor((a.h - 24) / GH));
    const px = a.x + cardW + 40, py = a.y + 14;
    const grid = gridFromTaps(this.taps());
    f.draw.rect(px - 4, py - 4, GW * size + 8, GH * size + 8, [0.3, 0.37, 0.52, 1]);
    f.draw.rect(px - 4, py + GH * size, GW * size + 8, 6, [0.22, 0.26, 0.38, 1]);
    for (let i = 0; i < GW * GH; i++) {
      const x = px + (i % GW) * size, y = py + Math.floor(i / GW) * size;
      f.draw.rect(x, y, size, size, alpha(C.ink, ((i % GW) + Math.floor(i / GW)) % 2 ? 0.1 : 0.18));
      drawCell(f, grid[i]!, x, y, size);
      const hit = f.hit(`cell${i}`, { x, y, w: size, h: size }, { focusable: true });
      if (hit.focused || hit.hovered) frame(f, x, y, size, size, alpha(C.indigo, 0.6));
      if (hit.clicked && this.v.elapsed() >= 0) {
        this.taps().push(i);
        sfx(g, 'step.snow');
        void this.v.send({ cell: i });
      }
    }
    frame(f, px - 1, py - 1, GW * size + 2, GH * size + 2, alpha(C.ink, 0.25));
  }
}
