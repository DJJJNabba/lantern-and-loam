/** Firefly Vigil: the counting minigame (client). Watch, then say how many. No reflexes, no timer on the answer. */
import type { Rect, RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { C, alpha, disc, glow } from '../../core/draw';
import type { Minigame, PlayView } from '../../core/types';
import { MOMENTS, WATCH, glowAt, moments, type CountRun, type Moment } from './logic';

export class CountGame implements Minigame {
  private readonly ms: Moment[];
  private k = 0;
  private start = 0;
  private phase: 'watch' | 'answer' | 'done' = 'watch';
  private guess = 0;
  private said: number[] = [];
  private stars: [number, number, number][] = [];

  constructor(private readonly v: PlayView<CountRun>) {
    this.ms = moments(v.run()?.seed ?? 1);
    for (let i = 0; i < 40; i++) this.stars.push([Math.random(), Math.random() * 0.4, Math.random() * 6]);
  }

  hint(): string { return this.phase === 'watch' ? 'Walk soft. Count the fireflies, not the blinks.' : 'How many? "Enough" is always an allowed answer.'; }
  status(): string { return `Moment ${Math.min(MOMENTS, this.k + 1)} of ${MOMENTS}   Your count ${this.said.reduce((a, b) => a + b, 0)}`; }

  update(): void {
    const t = this.v.elapsed() - this.start;
    if (this.phase === 'watch' && t >= WATCH) { this.phase = 'answer'; this.guess = 0; }
  }

  draw(f: UiFrame, area: Rect): void {
    const g = this.v.game;
    // Night river: indigo sky, stars, far bank, reeds, the water with a broken moon.
    for (let i = 0; i < 6; i++) f.draw.rect(area.x, area.y + (i * area.h) / 6, area.w, Math.ceil(area.h / 6), [0.06 + i * 0.012, 0.07 + i * 0.012, 0.16 + i * 0.02, 1]);
    for (const [sx, sy, ph] of this.stars) f.draw.rect(area.x + Math.round(sx * area.w), area.y + Math.round(sy * area.h), 1, 1, [0.8, 0.84, 1, 0.4 + 0.4 * Math.sin(g.now + ph)]);
    const bank = area.y + Math.round(area.h * 0.58);
    for (let x = 0; x < area.w; x += 3) { const hh = 8 + Math.round(Math.sin(x * 0.05) * 4 + Math.sin(x * 0.13) * 2); f.draw.rect(area.x + x, bank - hh, 3, hh, [0.05, 0.08, 0.1, 1]); }
    f.draw.rect(area.x, bank, area.w, area.h - (bank - area.y), [0.07, 0.11, 0.2, 1]);
    for (let i = 0; i < 9; i++) f.draw.rect(area.x + area.w * 0.7 + Math.sin(g.now * 0.7 + i) * 3, bank + 6 + i * 4, 14 - i, 1, [0.6, 0.64, 0.8, 0.25]);
    for (let x = 4; x < area.w; x += 11) f.draw.rect(area.x + x, area.y + area.h - 14 - (x % 7), 1, 14 + (x % 7), [0.04, 0.07, 0.07, 1]);
    // Hooded lanterns along the near bank: blue smudges.
    for (let i = 0; i < 4; i++) { const x = area.x + 30 + i * (area.w - 60) / 3; glow(f, x, area.y + area.h - 22, 12, [0.4, 0.5, 1, 1], 0.6); f.draw.rect(x - 1, area.y + area.h - 22, 3, 18, [0.1, 0.1, 0.14, 1]); }

    const m = this.ms[Math.min(this.k, MOMENTS - 1)]!;
    const t = this.v.elapsed() - this.start;
    if (this.phase === 'watch' && this.v.elapsed() >= 0) {
      for (const fl of m.flies) {
        const b = glowAt(fl, t);
        if (b <= 0.02) continue;
        const x = area.x + fl.x * area.w, y = area.y + fl.y * (bank - area.y + 20);
        glow(f, x, y, 9, [0.85, 1, 0.45, 1], b);
        disc(f, x, y, 1, alpha([0.97, 1, 0.75, 1] as RGBA, b));
      }
      // A soft timer as a moon crossing.
      const k = Math.min(1, t / WATCH);
      disc(f, area.x + 16 + k * (area.w - 32), area.y + 10, 4, [0.9, 0.92, 1, 0.5]);
    }
    if (this.phase === 'answer') this.drawAnswer(f, area);
    if (this.phase === 'done') {
      f.text('"How many?"', area.x + area.w / 2, area.y + area.h / 2 - 10, { font: 'body', color: 'paper.4', align: 'center' });
    }
  }

  private drawAnswer(f: UiFrame, area: Rect): void {
    const cx = area.x + area.w / 2, cy = area.y + area.h / 2 - 6;
    f.draw.rect(cx - 110, cy - 34, 220, 78, [0.08, 0.08, 0.16, 0.86]);
    f.text('How many fireflies?', cx, cy - 28, { font: 'body', color: 'paper.4', align: 'center' });
    const bh = this.v.touch ? 24 : 20;
    if (f.button('minus', { x: cx - 74, y: cy - 10, w: 30, h: bh }, '-', { disabled: this.guess <= 0 })) this.guess = Math.max(0, this.guess - 1);
    f.text(`${this.guess}`, cx, cy - 8, { font: 'title', color: 'firefly.2', align: 'center' });
    if (f.button('plus', { x: cx + 44, y: cy - 10, w: 30, h: bh }, '+', { disabled: this.guess >= 30 })) this.guess = Math.min(30, this.guess + 1);
    if (f.button('ok', { x: cx - 66, y: cy + 18, w: 70, h: bh }, this.k >= MOMENTS - 1 ? 'Say it' : 'Walk on')) this.answer();
    if (f.button('enough', { x: cx + 8, y: cy + 18, w: 60, h: bh }, 'Enough', { tip: 'The traditional answer when you would rather not say.' })) {
      this.phase = 'done';
      void this.v.send({ enough: true }).then(() => this.v.finish());
    }
  }

  private answer(): void {
    this.said.push(this.guess);
    void this.v.send({ guess: this.guess });
    try { this.v.game.audio?.sfx('insect.firefly', { local: true }); } catch { /* */ }
    this.k++;
    if (this.k >= MOMENTS) { this.phase = 'done'; this.v.finish(); return; }
    this.phase = 'watch';
    this.start = this.v.elapsed() + 0.6;
  }
}

export { C };
