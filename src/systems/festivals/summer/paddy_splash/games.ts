/** Paddy Splash minigames (client): planting race, duck herding, frog catch, mud tug. */
import type { Rect, RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { C, alpha, disc, frame, glow, reduceMotion } from '../../core/draw';
import type { Minigame, PlayView } from '../../core/types';
import {
  ASPECT, DUCKS, FROG_SECONDS, HERD_LIMIT, MISS_AFTER, PADS, PLANTS, PULSE, RACE_LIMIT, applyFrog, applyPlant, beatLen,
  frogs, makeFlock, newPlantRun, penned, plantScore, stepFlock, tugStep, tugTap,
  type Flock, type Frog, type FrogRun, type HerdRun, type PlantRun, type TugRun,
} from './logic';

interface Float { x: number; y: number; text: string; color: RGBA; t: number }
interface Drop { x: number; y: number; vx: number; vy: number; t: number }

const SKIN: RGBA[] = [[0.86, 0.66, 0.5, 1], [0.7, 0.5, 0.4, 1], [0.92, 0.78, 0.36, 1]];
const SHIRT: RGBA[] = [[0.3, 0.42, 0.62, 1], [0.7, 0.3, 0.3, 1], [0.4, 0.55, 0.35, 1]];
const WATER: RGBA = [0.42, 0.55, 0.45, 1], WATER_HI: RGBA = [0.55, 0.68, 0.56, 1], MUD: RGBA = [0.44, 0.33, 0.24, 1];

function floats(f: UiFrame, list: Float[]): void {
  for (const fl of list) {
    const k = fl.t / 0.9;
    f.text(fl.text, fl.x, fl.y - k * 14, { font: 'body', color: fl.color, outline: 'ink.0', align: 'center', alpha: 1 - k * k });
  }
}
function drops(f: UiFrame, list: Drop[]): void {
  for (const d of list) f.draw.rect(Math.round(d.x), Math.round(d.y), 2, 2, alpha(MUD, 1 - d.t));
}
function splash(list: Drop[], x: number, y: number, n = 8): void {
  for (let i = 0; i < n; i++) list.push({ x, y, vx: (Math.random() - 0.5) * 70, vy: -30 - Math.random() * 50, t: 0 });
}
function stepDrops(list: Drop[], dt: number): Drop[] {
  for (const d of list) { d.t += dt * 1.6; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 160 * dt; }
  return list.filter((d) => d.t < 1);
}

/** A wading figure seen from above: straw hat, shoulders, arms. */
function wader(f: UiFrame, x: number, y: number, bob: number, hat: RGBA = [0.92, 0.78, 0.36, 1]): void {
  f.draw.rect(x - 6, y - 2 + bob, 12, 7, [0.32, 0.42, 0.62, 1]);
  f.draw.rect(x - 8, y + 1 + bob, 3, 4, [0.86, 0.66, 0.5, 1]); f.draw.rect(x + 5, y + 1 + bob, 3, 4, [0.86, 0.66, 0.5, 1]);
  disc(f, x, y - 3 + bob, 7, alpha(hat, 1)); disc(f, x, y - 4 + bob, 3, [0.78, 0.6, 0.26, 1]);
  f.draw.rect(x - 7, y - 3 + bob, 14, 1, [0.78, 0.2, 0.16, 1]);
}

// ================================================================ planting race
export class PlantGame implements Minigame {
  private readonly local: PlantRun;
  private floats: Float[] = [];
  private drops: Drop[] = [];
  private last = 0;
  constructor(private readonly v: PlayView<PlantRun>) { this.local = newPlantRun(v.run()?.seed ?? 1); }
  hint(): string { return this.v.touch ? 'Tap anywhere as the beat reaches the line: plant one seedling per step.' : 'Click or press Use as the beat reaches the line.'; }
  status(): string {
    const n = this.local.plants.length;
    const time = n >= PLANTS ? plantScore(this.local) : Math.max(0, this.v.elapsed()) * 11 + 2 * this.local.plants.reduce((s, p) => s + p.off, 0);
    return `Planted ${n} / ${PLANTS}   ${time.toFixed(1)} s`;
  }
  update(dt: number): void {
    for (const fl of this.floats) fl.t += dt;
    this.floats = this.floats.filter((fl) => fl.t < 0.9);
    this.drops = stepDrops(this.drops, dt);
    const t = this.v.elapsed();
    if (t > this.local.next + MISS_AFTER && this.local.plants.length < PLANTS) {
      applyPlant(this.local, t, true);
      void this.v.send({ miss: true });
      this.floats.push({ x: 0, y: 0, text: 'Missed!', color: C.red, t: 0 });
    }
    if ((this.local.plants.length >= PLANTS && t > this.last + 0.6) || t > RACE_LIMIT) this.v.finish();
  }
  draw(f: UiFrame, area: Rect): void {
    const t = this.v.elapsed();
    const g = this.v.game;
    // Flooded paddy with grassy dykes; neighbouring lanes with Anselm's and Ilka's rows racing.
    f.draw.rect(area.x, area.y, area.w, area.h, [0.42, 0.6, 0.3, 1]);
    for (let i = 0; i < 30; i++) f.draw.rect(area.x + ((i * 89) % area.w), area.y + ((i * 41) % area.h), 4, 2, [0.5, 0.68, 0.34, 1]);
    const lx = area.x + 40, lw = area.w - 80;
    f.draw.rect(lx, area.y, lw, area.h, WATER);
    f.draw.rect(lx, area.y, lw, 3, [0.3, 0.42, 0.3, 1]);
    for (let i = 0; i < 26; i++) {
      const yy = area.y + ((i * 23 + g.now * 5) % area.h);
      f.draw.rect(lx + ((i * 37) % (lw - 20)) + 4, Math.round(yy), 10 + (i % 3) * 4, 1, WATER_HI);
    }
    for (const lane of [-1, 1]) f.draw.rect(area.x + area.w / 2 + lane * 64 - 1, area.y, 2, area.h, [0.36, 0.5, 0.36, 1]);
    const rivalPace = [0.1, 0.095];
    [-128, 128].forEach((ox, j) => {
      const lane = area.x + area.w / 2 + ox;
      const n = Math.min(12, Math.floor(Math.max(0, t) * rivalPace[j]! * 12 / 1.1));
      for (let k = 0; k < n; k++) {
        const yy = area.y + area.h - 16 - k * ((area.h - 34) / 12);
        f.draw.rect(lane - 1, Math.round(yy) - 6, 2, 7, [0.32, 0.56, 0.22, 1]); f.draw.rect(lane - 3, Math.round(yy) - 4, 2, 4, [0.44, 0.7, 0.3, 1]); f.draw.rect(lane + 1, Math.round(yy) - 5, 2, 4, [0.44, 0.7, 0.3, 1]);
      }
      wader(f, lane + 10, Math.round(area.y + area.h - 8 - n * ((area.h - 34) / 12)), 0, j ? [0.6, 0.4, 0.3, 1] : [0.86, 0.72, 0.4, 1]);
      f.text(j ? 'Ilka & Tobin' : 'Anselm', lane, area.y + 6, { font: 'small', color: 'paper.4', outline: 'ink.0', align: 'center' });
    });
    // Lane string between the stakes.
    const cx = area.x + area.w / 2;
    f.draw.rect(cx, area.y + 4, 1, area.h - 10, [0.9, 0.86, 0.72, 0.8]);
    f.draw.rect(cx - 2, area.y + 2, 4, 6, [0.78, 0.2, 0.16, 1]); f.draw.rect(cx - 2, area.y + area.h - 8, 4, 6, [0.78, 0.2, 0.16, 1]);
    // Seedlings planted so far, offset by how crooked they went in.
    const step = (area.h - 34) / PLANTS;
    const run = this.local;
    run.plants.forEach((p, k) => {
      const side = k % 2 ? 1 : -1;
      const x = cx + side * p.off * 6, y = area.y + area.h - 16 - k * step;
      f.draw.rect(Math.round(x) - 1, Math.round(y) - 6, 2, 7, [0.32, 0.56, 0.22, 1]);
      f.draw.rect(Math.round(x) - 3, Math.round(y) - 4, 2, 4, [0.44, 0.7, 0.3, 1]);
      f.draw.rect(Math.round(x) + 1, Math.round(y) - 5, 2, 4, [0.44, 0.7, 0.3, 1]);
      disc(f, Math.round(x), Math.round(y) + 1, 2, alpha(MUD, 0.6));
    });
    // The planter, wading up the lane.
    const k = run.plants.length;
    const py = area.y + area.h - 16 - k * step + 10;
    const bob = reduceMotion(g) ? 0 : Math.round(Math.sin(g.now * 7) * 1);
    wader(f, cx + 12, Math.round(Math.max(area.y + 14, py)), bob);
    // The beat: a ring closing on the next planting spot.
    if (t >= 0 && run.plants.length < PLANTS) {
      const ny = Math.round(area.y + area.h - 16 - run.plants.length * step);
      const left = Math.max(0, run.next - t), rr = Math.round(6 + Math.min(1, left / beatLen(run.streak)) * 30);
      const col = Math.abs(run.next - t) <= 0.2 ? C.gold : C.paper;
      for (let a = 0; a < 28; a++) { const an = (a / 28) * Math.PI * 2; f.draw.rect(Math.round(cx + Math.cos(an) * rr), Math.round(ny + Math.sin(an) * rr * 0.6), 2, 2, alpha(col, 0.9)); }
      f.draw.rect(cx - 3, ny, 7, 1, alpha(C.paper, 0.6));
    }
    drops(f, this.drops);
    // Rhythm bar.
    const bw = 120, bx = Math.round(cx - bw / 2), by = area.y + 22;
    f.draw.rect(bx - 2, by - 4, bw + 4, 12, alpha(C.ink, 0.55));
    const prevLen = beatLen(run.streak);
    const prog = Math.max(0, Math.min(1.2, 1 - (run.next - t) / prevLen));
    const tx = bx + bw - 14;
    f.draw.rect(tx - 4, by - 3, 9, 10, alpha(C.greenLt, 0.5));
    f.draw.rect(tx, by - 3, 1, 10, C.paper);
    const mx = bx + Math.round(prog * (bw - 14));
    disc(f, mx, by + 2, 4, run.streak >= 3 ? C.gold : C.paper);
    f.text(run.streak >= 3 ? `In the groove x${run.streak}` : 'Feet in, back bent, rows straight!', cx, by + 10, { font: 'small', color: run.streak >= 3 ? 'amber.3' : 'paper.4', outline: 'ink.0', align: 'center' });
    // Input: any tap / Use.
    const hit = f.hit('field', area, { focusable: true });
    if (hit.clicked && t >= 0 && run.plants.length < PLANTS) {
      const off = applyPlant(run, t);
      if (off !== null) {
        this.last = t;
        void this.v.send({ t });
        const label = off === 0 ? (Math.abs(t - (run.plants.at(-1)?.t ?? t)) < 0.1 ? 'Straight!' : 'Straight!') : off === 1 ? 'A bit off' : 'Crooked!';
        this.floats.push({ x: cx + 30, y: py - 10, text: label, color: off === 0 ? C.green : off === 1 ? C.amber : C.red, t: 0 });
        splash(this.drops, cx, py - 4, off === 0 ? 5 : 10);
        try { g.audio?.sfx(off === 0 ? `harvest.pop.${Math.min(7, run.streak)}` : 'splash.small', { local: true }); g.audio?.sfx('step.water', { local: true, volume: 0.5 }); } catch { /* */ }
      }
    }
    for (const fl of this.floats) if (fl.x === 0) { fl.x = cx + 30; fl.y = py - 10; }
    floats(f, this.floats);
  }
}

// ================================================================ duck herding
export class HerdGame implements Minigame {
  private readonly flock: Flock;
  private hx = 0.05;
  private hy = 0.5;
  private acc = 0;
  private wave = 0;
  private waveQueued = false;
  private sent = 0;
  private done = false;
  private quack = 0;
  constructor(private readonly v: PlayView<HerdRun>) { this.flock = makeFlock(v.run()?.seed ?? 1); }
  hint(): string { return this.v.touch ? 'Hold to walk behind the ducks; tap to wave the pole. Captain goes last.' : 'Hold the mouse (or move) to walk behind the ducks; click to wave. Captain goes last.'; }
  status(): string { return `Penned ${penned(this.flock)} / ${DUCKS}`; }
  private area: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private target: { x: number; y: number } | null = null;
  update(dt: number): void {
    const t = this.v.elapsed();
    if (t < 0 || this.done) return;
    const g = this.v.game;
    // Herder movement: towards the held pointer, or the move stick/keys.
    let mx = 0, my = 0;
    if (this.target) { const dx = (this.target.x - this.hx) * ASPECT, dy = this.target.y - this.hy, d = Math.hypot(dx, dy); if (d > 0.01) { mx = dx / d; my = dy / d; } }
    else { try { const m = g.input.move(); mx = m.x; my = m.y; } catch { /* */ } }
    this.hx = Math.max(0.01, Math.min(0.87, this.hx + (mx * 0.32 / ASPECT) * dt));
    this.hy = Math.max(0.04, Math.min(0.96, this.hy + my * 0.32 * dt));
    this.wave = Math.max(0, this.wave - dt * 3);
    this.acc += dt;
    while (this.acc >= 1 / 60) {
      this.acc -= 1 / 60;
      stepFlock(this.flock, this.hx, this.hy, this.waveQueued, 1 / 60);
      this.waveQueued = false;
    }
    const n = penned(this.flock);
    if (n > this.sent) {
      this.sent = n;
      void this.v.send({ penned: n, t: Math.round(t * 10) / 10 });
      try { g.audio?.sfx(n === DUCKS ? 'festival.cheer' : 'animal.duck', { local: true }); } catch { /* */ }
      if (n >= DUCKS) { this.done = true; setTimeout(() => this.v.finish(), 600); }
    }
    this.quack -= dt;
    if (this.quack <= 0) { this.quack = 1.5 + Math.random() * 2.5; try { g.audio?.sfx('animal.duck', { local: true, volume: 0.35, vary: 0.2 }); } catch { /* */ } }
    if (t > HERD_LIMIT) this.v.finish();
  }
  draw(f: UiFrame, area: Rect): void {
    this.area = area;
    const g = this.v.game;
    const X = (x: number): number => area.x + x * area.w, Y = (y: number): number => area.y + y * area.h;
    f.draw.rect(area.x, area.y, area.w, area.h, [0.47, 0.66, 0.36, 1]);
    for (let i = 0; i < 40; i++) f.draw.rect(area.x + ((i * 97) % area.w), area.y + ((i * 53) % area.h), 3, 2, [0.55, 0.74, 0.4, 1]);
    // Fences: a bamboo rail with posts, one opening each, a ribboned arch over the opening.
    const rail: RGBA = [0.5, 0.42, 0.2, 1], post: RGBA = [0.36, 0.28, 0.14, 1], ribbon: RGBA = [0.8, 0.22, 0.18, 1];
    const fence = (x: number, gap: [number, number], label?: string): void => {
      const g0 = Math.round(Y(gap[0])), g1 = Math.round(Y(gap[1]));
      f.draw.rect(x - 1, area.y, 3, g0 - area.y, rail); f.draw.rect(x - 1, g1, 3, area.y + area.h - g1, rail);
      for (let yy = area.y + 4; yy < area.y + area.h; yy += 12) if (yy < g0 - 2 || yy > g1 + 2) f.draw.rect(x - 2, yy, 5, 4, post);
      f.draw.rect(x - 3, g0 - 6, 6, 8, post); f.draw.rect(x - 3, g1 - 2, 6, 8, post);
      f.draw.rect(x - 10, g0 + 2, 20, g1 - g0 - 4, [0.72, 0.62, 0.38, 0.55]);
      f.draw.rect(x - 5, g0 - 8, 10, 2, ribbon); f.draw.rect(x - 5, g1 + 6, 10, 2, ribbon);
      if (label) f.text(label, x, g0 - 18, { font: 'small', color: 'paper.4', outline: 'ink.0', align: 'center' });
    };
    this.flock.fences.forEach((fe, k) => fence(Math.round(X(fe.x)), fe.gap, `${k + 1}`));
    // The pen.
    const px = Math.round(X(this.flock.penX));
    f.draw.rect(px, area.y, area.x + area.w - px, area.h, [0.62, 0.5, 0.3, 1]);
    for (let i = 0; i < 30; i++) f.draw.rect(px + 4 + ((i * 13) % (area.x + area.w - px - 8)), area.y + ((i * 29) % area.h), 3, 1, [0.82, 0.7, 0.36, 1]);
    fence(px, this.flock.pen);
    f.text('Pen', px + (area.x + area.w - px) / 2, area.y + 4, { font: 'small', color: 'paper.4', outline: 'ink.0', align: 'center' });
    // Ducks.
    this.flock.ducks.forEach((d, i) => {
      const moving = Math.hypot(d.vx, d.vy) > 0.01;
      const dir = Math.abs(d.vx * ASPECT) > Math.abs(d.vy) ? (d.vx > 0 ? 2 : 3) : (d.vy > 0 ? 0 : 1);
      const frame = moving ? 8 + dir * 4 + (Math.floor(g.now * 8 + i) % 4) : dir * 2 + (Math.floor(g.now * 2 + i) % 2);
      const x = Math.round(X(d.x)) - 8, y = Math.round(Y(d.y)) - 14;
      f.draw.rect(x + 3, y + 13, 10, 3, [0, 0, 0, 0.18]);
      f.draw.sprite(i === 0 && g.sprites?.has('animal.duck.v2') ? 'animal.duck.v2' : 'animal.duck', x, y, { frame, topLeft: true });
      if (i === 0) f.text('Captain', x + 8, y - 6, { font: 'small', color: 'paper.4', outline: 'ink.0', align: 'center' });
    });
    // Herder with the bamboo pole.
    const hx = Math.round(X(this.hx)), hy = Math.round(Y(this.hy));
    if (this.wave > 0) glow(f, hx, hy, Math.round(28 * this.wave + 6), [1, 1, 0.9, 1], 0.6);
    wader(f, hx, hy, 0);
    const ang = -0.8 + Math.sin(this.wave * 9) * 0.8;
    for (let i = 4; i < 22; i += 2) f.draw.rect(Math.round(hx + Math.cos(ang) * i), Math.round(hy - 4 + Math.sin(ang) * i), 2, 2, [0.6, 0.66, 0.32, 1]);
    // Input: hold = walk to the pointer, release/tap = wave.
    const hit = f.hit('field', area, { focusable: true });
    const p = g.input.pointer;
    if (hit.down && p.ui.x >= area.x && p.ui.y >= area.y) this.target = { x: (p.ui.x - area.x) / area.w, y: (p.ui.y - area.y) / area.h };
    else this.target = null;
    if (hit.clicked && this.v.elapsed() >= 0) { this.wave = 1; this.waveQueued = true; try { g.audio?.sfx('tool.swing', { local: true, volume: 0.6 }); } catch { /* */ } }
    frame(f, area.x, area.y, area.w, area.h, alpha(C.ink, 0.3));
  }
}

// ================================================================ frog catch
export class FrogGame implements Minigame {
  private readonly all: Frog[];
  private readonly local: FrogRun;
  private floats: Float[] = [];
  constructor(private readonly v: PlayView<FrogRun>) { const s = v.run()?.seed ?? 1; this.all = frogs(s); this.local = { seed: s, caught: [] }; }
  hint(): string { return 'Tap a frog while it sits on its lily pad. Juno counts. Every frog goes back in.'; }
  status(): string { return `Frogs ${this.local.caught.length}`; }
  update(dt: number): void {
    for (const fl of this.floats) fl.t += dt;
    this.floats = this.floats.filter((fl) => fl.t < 0.9);
    if (this.v.elapsed() > FROG_SECONDS + 0.3) this.v.finish();
  }
  draw(f: UiFrame, area: Rect): void {
    const t = this.v.elapsed();
    f.draw.rect(area.x, area.y, area.w, area.h, [0.3, 0.46, 0.4, 1]);
    for (let i = 0; i < 20; i++) f.draw.rect(area.x + ((i * 61) % area.w), area.y + ((i * 37 + Math.round(this.v.game.now * 4)) % area.h), 10, 1, [0.4, 0.56, 0.48, 1]);
    const cols = 3, cw = area.w / cols, rh = area.h / 3;
    const caught = new Set(this.local.caught);
    for (let pad = 0; pad < PADS; pad++) {
      const cx = Math.round(area.x + cw * (pad % cols) + cw / 2), cy = Math.round(area.y + rh * Math.floor(pad / cols) + rh / 2);
      disc(f, cx, cy + 3, 18, [0.22, 0.42, 0.26, 1]); disc(f, cx, cy + 2, 17, [0.33, 0.58, 0.3, 1]);
      f.draw.rect(cx, cy - 14, 2, 16, [0.3, 0.46, 0.4, 1]);
      const frog = this.all.find((fr) => fr.pad === pad && t >= fr.t0 - 0.1 && t <= fr.t1 && !caught.has(fr.i));
      const hit = f.hit(`pad${pad}`, { x: cx - 20, y: cy - 18, w: 40, h: 38 }, { focusable: true });
      if (frog) {
        const up = Math.min(1, (t - frog.t0 + 0.1) / 0.15);
        const y = cy - Math.round(up * 4);
        disc(f, cx, y, 8, [0.42, 0.66, 0.24, 1]); disc(f, cx, y - 1, 6, [0.54, 0.76, 0.3, 1]);
        disc(f, cx - 4, y - 6, 3, [0.54, 0.76, 0.3, 1]); disc(f, cx + 4, y - 6, 3, [0.54, 0.76, 0.3, 1]);
        f.draw.rect(cx - 5, y - 7, 2, 2, C.ink); f.draw.rect(cx + 3, y - 7, 2, 2, C.ink);
        if (hit.clicked && applyFrog(this.local, this.all, frog.i, Math.max(0, t))) {
          void this.v.send({ i: frog.i });
          this.floats.push({ x: cx, y: cy - 16, text: 'Got it! (back you go)', color: C.green, t: 0 });
          try { this.v.game.audio?.sfx('animal.frog', { local: true }); } catch { /* */ }
        }
      }
    }
    floats(f, this.floats);
  }
}

// ================================================================ mud tug
export class TugGame implements Minigame {
  private readonly local: TugRun = { round: 0, pos: 0, wins: 0, losses: 0, taps: [], started: 0 };
  private drops: Drop[] = [];
  private pause = 0;
  private msg = '';
  private ended = false;
  private kx = 0;
  private ky = 0;
  constructor(private readonly v: PlayView<{ wins: number; losses: number; rounds: string[] }>) {}
  hint(): string { return 'Tap as the ring closes on the knot. Off the beat, you slip.'; }
  status(): string { return `Round ${Math.min(3, this.local.round + 1)}   You ${this.local.wins} - ${this.local.losses} Tobin`; }
  update(dt: number): void {
    this.drops = stepDrops(this.drops, dt);
    const t = this.v.elapsed();
    if (t < 0 || this.ended) return;
    if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0) { this.local.pos = 0; this.local.started = t; this.msg = ''; } return; }
    const r = tugStep(this.local, dt);
    if (r) {
      if (r === 'win') this.local.wins++; else this.local.losses++;
      this.local.round++;
      void this.v.send({ result: r });
      this.msg = r === 'win' ? 'Tobin goes in the mud!' : 'In you go!';
      try { this.v.game.audio?.sfx('splash.large', { local: true }); } catch { /* */ }
      splash(this.drops, this.kx, this.ky, 16);
      this.pause = 1.6;
      if (this.local.wins >= 2 || this.local.losses >= 2) { this.ended = true; setTimeout(() => this.v.finish(), 1400); }
    }
  }
  draw(f: UiFrame, area: Rect): void {
    const g = this.v.game, t = this.v.elapsed();
    const midX = area.x + area.w / 2, y = area.y + area.h / 2 + 10;
    f.draw.rect(area.x, area.y, area.w, area.h, [0.47, 0.66, 0.36, 1]);
    f.draw.rect(midX - 24, area.y, 48, area.h, MUD);
    for (let i = 0; i < 8; i++) disc(f, midX - 14 + (i * 17) % 30, area.y + 10 + i * 20, 4, [0.5, 0.38, 0.28, 1]);
    const off = -Math.round(this.local.pos * (area.w / 2 - 90));
    const kx0 = midX + off;
    // A cheering crowd along the far dyke.
    for (let i = 0; i < 22; i++) {
      const hx = area.x + 10 + i * ((area.w - 20) / 21), hy = area.y + 22 + (i % 2) * 4 + Math.round(Math.sin(g.now * 6 + i) * (this.pause > 0 ? 2 : 0.6));
      disc(f, hx, hy, 5, SKIN[i % 3]!);
      f.draw.rect(hx - 5, hy + 5, 10, 8, SHIRT[i % 3]!);
    }
    // Rope and teams, both following the knot.
    f.draw.rect(kx0 - 140, y, 280, 2, [0.8, 0.68, 0.42, 1]);
    for (let k = 0; k < 3; k++) wader(f, kx0 - 52 - k * 24, y + 2, Math.round(Math.sin(g.now * 9 + k)), k === 0 ? [0.92, 0.78, 0.36, 1] : [0.8, 0.7, 0.5, 1]);
    for (let k = 0; k < 3; k++) wader(f, kx0 + 52 + k * 24, y + 2, Math.round(Math.sin(g.now * 9 + k + 2)), [0.6, 0.4, 0.3, 1]);
    f.text('You', kx0 - 76, y - 26, { font: 'small', color: 'paper.4', outline: 'ink.0', align: 'center' });
    f.text('Tobin & co.', kx0 + 76, y - 26, { font: 'small', color: 'paper.4', outline: 'ink.0', align: 'center' });
    // The knot and the pulse ring.
    const kx = kx0;
    this.kx = kx; this.ky = y;
    disc(f, kx, y + 1, 4, C.red);
    if (this.pause <= 0 && t >= 0) {
      const ph = ((t - this.local.started) % PULSE) / PULSE;
      const r = Math.round(4 + (1 - ph) * 26);
      for (let a = 0; a < 24; a++) { const an = (a / 24) * Math.PI * 2; f.draw.rect(Math.round(kx + Math.cos(an) * r), Math.round(y + Math.sin(an) * r), 2, 2, alpha(C.paper, 0.9)); }
    }
    const hit = f.hit('field', area, { focusable: true });
    if (hit.clicked && this.pause <= 0 && t >= 0 && !this.ended) {
      const d = tugTap(this.local, t);
      try { g.audio?.sfx(d > 0.1 ? 'tool.till' : d > 0 ? 'ui.click' : 'ui.invalid', { local: true }); } catch { /* */ }
    }
    drops(f, this.drops);
    if (this.msg) f.text(this.msg, midX, area.y + 14, { font: 'title', color: 'paper.4', outline: 'ink.0', align: 'center' });
  }
}
