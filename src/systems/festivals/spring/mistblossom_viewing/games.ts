/** Mistblossom Viewing: the petal-catch minigame (client). */
import type { Rect, RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { C, alpha, disc, glow, reduceMotion } from '../../core/draw';
import type { Minigame, PlayView } from '../../core/types';
import { PETAL_SECONDS, WISH, applyCatch, nearest, petalAt, petals, type Petal, type PetalRun } from './logic';

interface Spark { x: number; y: number; t: number; text: string; color: RGBA }

export class PetalGame implements Minigame {
  private readonly all: Petal[];
  private readonly local: PetalRun;
  private sparks: Spark[] = [];
  private wished = false;
  private readonly calm: boolean;
  private cursor: number = 0;

  constructor(private readonly v: PlayView<PetalRun>) {
    const r = v.run();
    this.all = petals(r?.seed ?? 1);
    this.local = { seed: r?.seed ?? 1, caught: [], score: 0 };
    this.calm = reduceMotion(v.game);
  }

  hint(): string { return this.v.touch ? 'Tap a petal before it lands. Nine petals, one wish.' : 'Click a petal before it lands (or Use to catch the nearest). Nine petals, one wish.'; }
  status(): string {
    const s = (this.v.run() ?? this.local).score;
    return s >= WISH ? `Petals ${s}  - a wish!` : `Petals ${s} / ${WISH}`;
  }

  update(dt: number): void {
    for (const s of this.sparks) s.t += dt;
    this.sparks = this.sparks.filter((s) => s.t < 1);
    this.cursor += dt;
    const r = this.v.run();
    if (r && this.v.elapsed() >= PETAL_SECONDS + 0.3) this.v.finish();
  }

  draw(f: UiFrame, area: Rect): void {
    const g = this.v.game;
    const t = this.v.elapsed();
    // Sky, mountain, blossom canopy, grass and a blanket.
    for (let i = 0; i < 8; i++) f.draw.rect(area.x, area.y + i * (area.h / 8), area.w, Math.ceil(area.h / 8), [0.86 + i * 0.01, 0.88 - i * 0.004, 0.94 - i * 0.02, 1]);
    for (let x = 0; x < area.w; x += 4) {
      const hgt = 26 + Math.round(Math.sin(x * 0.02) * 10 + Math.sin(x * 0.051) * 6);
      f.draw.rect(area.x + x, area.y + area.h - 30 - hgt, 4, hgt, [0.62, 0.66, 0.78, 1]);
    }
    f.draw.rect(area.x, area.y + area.h - 26, area.w, 26, [0.4, 0.62, 0.34, 1]);
    f.draw.rect(area.x, area.y + area.h - 26, area.w, 2, [0.5, 0.72, 0.38, 1]);
    f.draw.rect(area.x + area.w / 2 - 50, area.y + area.h - 18, 100, 14, [0.84, 0.3, 0.26, 1]);
    for (let x = 0; x < 100; x += 6) f.draw.rect(area.x + area.w / 2 - 50 + x, area.y + area.h - 18, 3, 14, [0.9, 0.42, 0.34, 1]);
    // Two old blossom trees framing the view.
    for (const tx of [area.x + 24, area.x + area.w - 30]) {
      f.draw.rect(tx, area.y + 10, 7, area.h - 36, [0.32, 0.2, 0.2, 1]);
      f.draw.rect(tx + 2, area.y + 10, 2, area.h - 36, [0.42, 0.28, 0.26, 1]);
      f.draw.rect(tx - 8, area.y + area.h - 30, 22, 4, [0.3, 0.2, 0.18, 1]);
    }
    // Canopy: blossom clusters on dark branches.
    const pinks: RGBA[] = [[0.63, 0.29, 0.43, 1], [0.83, 0.45, 0.55, 1], [0.93, 0.64, 0.69, 1], [0.97, 0.82, 0.83, 1]];
    for (let i = 0; i < 7; i++) f.draw.rect(area.x + 20 + i * 58, area.y, 3, 22 + (i % 3) * 5, [0.35, 0.22, 0.2, 1]);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 26; i++) {
      const cx = area.x + ((i * 53 + k * 19) % area.w), cy = area.y + 2 + k * 5 + ((i * 7) % 9);
      disc(f, cx, cy, 11 - k * 2, pinks[k]!);
    }
    // Petals (landed ones rest on the grass a moment).
    const run = this.v.run() ?? this.local;
    const caught = new Set<number>([...run.caught, ...this.local.caught]);
    const W = area.w, H = area.h - 26;
    const toScreen = (x: number, y: number): [number, number] => [area.x + x * W, area.y + y * H];
    for (const p of this.all) {
      if (caught.has(p.i)) continue;
      const q = petalAt(p, Math.max(0, t));
      if (!q) continue;
      if (q.y >= 1) {
        const land = (t - p.t0) / p.fall;
        if (land > 1.35) continue;
        const [x, y] = toScreen(q.x, 1);
        drawPetal(f, x, y + 4, 0, 2, Math.min(1, Math.max(0, 1.35 - land) * 2));
        continue;
      }
      const [x, y] = toScreen(q.x, q.y);
      if (p.double) glow(f, x, y, 9, [1, 0.95, 0.7, 1], 0.6);
      drawPetal(f, x, y, this.calm ? 0 : q.rot, p.double ? 4 : 3);
      if (p.double) drawPetal(f, x + 7, y + 4, this.calm ? 0 : -q.rot, 3);
    }
    // Input: tap/click anywhere in the field catches the nearest petal; Use catches the nearest to centre-bottom.
    const hit = f.hit('field', area, { focusable: true });
    if (hit.clicked && t >= 0) {
      const pt = g.input.pointer.ui;
      const inside = pt.x >= area.x && pt.x <= area.x + area.w && pt.y >= area.y && pt.y <= area.y + area.h;
      const nx = inside ? (pt.x - area.x) / W : 0.5, ny = inside ? (pt.y - area.y) / H : 0.8;
      let p = nearest(this.all, [...caught], t, nx, ny);
      if (!p && !inside) p = nearest(this.all, [...caught], t, 0.5, 0.6);
      if (p) this.catchIt(p, t, area);
      else { try { g.audio?.sfx('tool.swing', { local: true, volume: 0.4 }); } catch { /* */ } }
    }
    // Sparks.
    for (const s of this.sparks) {
      const k = s.t;
      glow(f, s.x, s.y, Math.round(4 + k * 10), [1, 0.9, 0.95, 1], 1 - k);
      f.text(s.text, s.x, s.y - 10 - k * 12, { font: 'body', color: s.color, outline: 'ink.0', align: 'center', alpha: 1 - k * k });
    }
    // Nine-petal wish counter along the top.
    const s = run.score;
    for (let i = 0; i < WISH; i++) {
      const x = area.x + area.w / 2 - WISH * 6 + i * 12, y = area.y + 34;
      if (i === 0) f.draw.rect(x - 8, y - 6, WISH * 12 + 4, 13, alpha(C.paper, 0.75));
      disc(f, x, y, 4, i < s ? [0.93, 0.5, 0.6, 1] : alpha(C.ink, 0.25));
    }
    if (s >= WISH) {
      if (!this.wished) { this.wished = true; try { g.audio?.sfx('item.get.rare', { local: true }); } catch { /* */ } }
      f.text('Nine petals, one wish!', area.x + area.w / 2, area.y + 44, { font: 'body', color: 'vermilion.1', outline: 'paper.4', align: 'center' });
    }
  }

  private catchIt(p: Petal, t: number, area: Rect): void {
    const q = petalAt(p, t)!;
    const pts = applyCatch(this.local, this.all, p.i, t, q.x, q.y);
    if (pts === null) return;
    void this.v.send({ i: p.i, x: q.x, y: q.y });
    const n = this.local.score;
    try { this.v.game.audio?.sfx(`harvest.pop.${Math.min(7, (n - 1) % 8)}`, { local: true, volume: 0.8 }); } catch { /* */ }
    const W = area.w, H = area.h - 26;
    this.sparks.push({ x: area.x + q.x * W, y: area.y + q.y * H, t: 0, text: pts > 1 ? '+2' : `${n}`, color: [0.85, 0.3, 0.45, 1] });
  }
}

/** A petal at (x, y): a small curved oval, tilted by `rot` (−1..1) in three poses; s = pixel size. */
function drawPetal(f: UiFrame, x: number, y: number, rot: number, s: number, a = 1): void {
  const pose = rot > 0.35 ? 1 : rot < -0.35 ? -1 : 0;
  const body: RGBA = [0.93, 0.6, 0.68, a], tip: RGBA = [0.99, 0.86, 0.88, a], edge: RGBA = [0.72, 0.33, 0.47, a];
  const P = (dx: number, dy: number, c: RGBA): void => f.draw.rect(Math.round(x + dx * s), Math.round(y + dy * s), s, s, c);
  const rows = pose === 0 ? [[-2, 0], [-1, 0], [0, 0], [1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]] : [[-1, -pose], [0, 0], [1, pose], [-2, -pose], [0, -pose], [-1, 0], [1, 0], [2, pose]];
  for (const [dx, dy] of rows) P(dx!, dy!, body);
  P(pose === 0 ? 1 : 2, pose === 0 ? 0 : pose, tip);
  P(pose === 0 ? -2 : -2, pose === 0 ? 0 : -pose, edge);
}
