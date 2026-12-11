/**
 * Paddy Splash rules (pure).
 *
 * Planting race: twelve seedlings down your lane, one per step, in time with your wading. Plant when the beat comes
 * round: on the beat = straight (and you speed up, "in the groove"); a little off = one tile off the lane line; badly
 * off or missed = two tiles. Race time = wading time ×11 (judge's seconds) + 2 s for every tile off the line.
 *
 * Duck herding: eleven ducks flee the herder at walking pace and keep together; three bamboo fences with one gap each
 * stand between the meadow and the pen. Captain (duck 0) is stubborn and always goes in last. Time to pen all eleven.
 *
 * Mud tug: best of three; tap as the pulse reaches the knot. Frog catch: frogs pop up on lily pads; catch and release.
 */
import { rand } from '../../core/rand';

// ================================================================ planting race
export const PLANTS = 12;
export const RACE_LIMIT = 30;
export const SCALE = 11;
export const FIRST_BEAT = 1.0;
export const MISS_AFTER = 0.42;
export const beatLen = (streak: number): number => Math.max(0.5, 0.9 - 0.05 * streak);

export interface PlantRun { seed: number; plants: { t: number; off: number }[]; next: number; streak: number }
export const newPlantRun = (seed: number): PlantRun => ({ seed, plants: [], next: FIRST_BEAT, streak: 0 });

export function classify(err: number): 0 | 1 | 2 {
  const e = Math.abs(err);
  return e <= 0.2 ? 0 : e <= 0.36 ? 1 : 2;
}

/** Plant at time t (or a forced miss). Returns the tiles off the line, or null if ignored (far too early / done). */
export function applyPlant(run: PlantRun, t: number, miss = false): number | null {
  if (run.plants.length >= PLANTS) return null;
  if (miss) {
    if (t < run.next + MISS_AFTER - 0.25) return null;
    const at = run.next + MISS_AFTER;
    run.plants.push({ t: Math.round(at * 100) / 100, off: 2 });
    run.streak = 0;
    run.next = at + beatLen(0);
    return 2;
  }
  const err = t - run.next;
  if (err < -0.45) return null;
  const off = classify(err);
  run.plants.push({ t: Math.round(t * 100) / 100, off });
  run.streak = off === 0 ? run.streak + 1 : 0;
  run.next = t + beatLen(run.streak);
  return off;
}

export function plantScore(run: Readonly<PlantRun>): number {
  const n = run.plants.length;
  const last = n ? run.plants[n - 1]!.t : RACE_LIMIT;
  const off = run.plants.reduce((s, p) => s + p.off, 0);
  return Math.round((last * SCALE + 2 * off + (PLANTS - n) * 12) * 10) / 10;
}

export const plantRivals = (r: () => number): { npc: string; score: number }[] => [
  { npc: 'anselm', score: 95 },
  { npc: 'ilka', score: 100 },
  { npc: 'linnet', score: Math.round(118 + r() * 10) },
  { npc: 'pim', score: Math.round(150 + r() * 30) },
];

// ================================================================ duck herding
export const DUCKS = 11;
export const HERD_LIMIT = 150;
export const ASPECT = 2.2;
export interface Fence { x: number; gap: [number, number] }
export interface Duck { x: number; y: number; vx: number; vy: number; stage: number; penned: boolean }
export interface Flock { ducks: Duck[]; fences: Fence[]; penX: number; pen: [number, number]; r: number }

export function makeFlock(seed: number): Flock {
  const r = rand(seed ^ 0xd0c4);
  const ducks: Duck[] = [];
  for (let i = 0; i < DUCKS; i++) ducks.push({ x: 0.08 + r() * 0.14, y: 0.3 + r() * 0.4, vx: 0, vy: 0, stage: 0, penned: false });
  const fences: Fence[] = [0.32, 0.52, 0.72].map((x) => { const c = 0.25 + r() * 0.5; return { x, gap: [c - 0.12, c + 0.12] as [number, number] }; });
  const pc = 0.3 + r() * 0.4;
  return { ducks, fences, penX: 0.88, pen: [pc - 0.12, pc + 0.12], r: Math.floor(r() * 1e9) };
}

const FLEE_R = 0.22, SPEED = 0.22, WAVE_R = 0.3;

/** Advance the flock dt seconds with the herder at (hx, hy); `wave` = the pole was waved this step. Deterministic. */
export function stepFlock(f: Flock, hx: number, hy: number, wave: boolean, dt: number): void {
  const n = f.ducks.length;
  let cx = 0, cy = 0, free = 0;
  for (const d of f.ducks) if (!d.penned) { cx += d.x; cy += d.y; free++; }
  if (free) { cx /= free; cy /= free; }
  const othersIn = f.ducks.slice(1).every((d) => d.penned);
  for (let i = 0; i < n; i++) {
    const d = f.ducks[i]!;
    if (d.penned) { d.vx *= 0.8; d.vy *= 0.8; continue; }
    let ax = 0, ay = 0;
    const dx = (d.x - hx) * ASPECT, dy = d.y - hy, dist = Math.hypot(dx, dy);
    const stubborn = i === 0 ? 0.55 : 1;
    if (dist < FLEE_R && dist > 1e-4) { const k = (0.35 + 0.65 * (1 - dist / FLEE_R)) * 2.4 * stubborn; ax += (dx / dist) * k / ASPECT; ay += (dy / dist) * k; }
    if (wave && dist < WAVE_R && dist > 1e-4) { const k = 30 * (1 - dist / WAVE_R); ax += (dx / dist) * k / ASPECT; ay += (dy / dist) * k; }
    // Local flocking: cohesion and alignment with neighbours on the same side of the fences, separation from all.
    let lx = 0, ly = 0, lvx = 0, lvy = 0, ln = 0;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const o = f.ducks[j]!;
      if (o.penned) continue;
      const sx = (d.x - o.x) * ASPECT, sy = d.y - o.y, sd = Math.hypot(sx, sy);
      if (sd < 0.04 && sd > 1e-5) { ax += (sx / sd) * 0.8 / ASPECT; ay += (sy / sd) * 0.8; }
      if (sd < 0.2 && o.stage === d.stage) { lx += o.x; ly += o.y; lvx += o.vx; lvy += o.vy; ln++; }
    }
    if (ln) { ax += (lx / ln - d.x) * 0.5 + (lvx / ln - d.vx) * 0.6; ay += (ly / ln - d.y) * 0.5 + (lvy / ln - d.vy) * 0.6; }
    void cx; void cy;
    // Near the next opening, a duck finds it (ducks know a gate when they see one; the pen smells of grain).
    const next = d.stage < f.fences.length ? f.fences[d.stage]! : { x: f.penX, gap: f.pen };
    const gapY = (next.gap[0] + next.gap[1]) / 2;
    const away = next.x - d.x;
    if (away > 0 && away < 0.14 && (i !== 0 || d.stage < f.fences.length || othersIn)) {
      const pull = (1 - away / 0.14) * (dist < FLEE_R * 1.3 ? 1 : 0.35);
      ay += (gapY - d.y) * 2.2 * pull; ax += 0.12 * pull;
    }
    // Wander (deterministic hash of the flock seed, duck and step).
    f.r = (Math.imul(f.r ^ (i * 2654435761), 1103515245) + 12345) >>> 0;
    ax += (((f.r >>> 8) & 255) / 255 - 0.5) * 0.12; ay += (((f.r >>> 16) & 255) / 255 - 0.5) * 0.12;
    const damp = Math.pow(0.02, dt);
    d.vx = (d.vx + ax * dt) * damp; d.vy = (d.vy + ay * dt) * damp;
    const sp = Math.hypot(d.vx * ASPECT, d.vy);
    const max = SPEED * (i === 0 ? 0.8 : 1);
    if (sp > max) { d.vx *= max / sp; d.vy *= max / sp; }
    let nx = d.x + d.vx * dt, ny = d.y + d.vy * dt;
    // Fences: cross only through the gap.
    for (let k = 0; k < f.fences.length; k++) {
      const fe = f.fences[k]!;
      const crossing = (d.x < fe.x) !== (nx < fe.x);
      if (crossing && (ny < fe.gap[0] || ny > fe.gap[1])) { nx = d.x; d.vx = -d.vx * 0.3; }
      else if (crossing && nx > fe.x) d.stage = Math.max(d.stage, k + 1);
    }
    // The pen: in through its opening; Captain only once the others are in.
    if (d.x < f.penX && nx >= f.penX) {
      const open = ny >= f.pen[0] && ny <= f.pen[1] && (i !== 0 || othersIn);
      if (!open) { nx = d.x; d.vx = -d.vx * 0.3; }
      else { d.penned = true; d.stage = 4; }
    }
    d.x = Math.max(0.02, Math.min(d.penned ? 0.98 : f.penX - 1e-4, nx));
    if (d.penned) d.x = Math.max(f.penX + 0.01, Math.min(0.98, nx));
    d.y = Math.max(0.05, Math.min(0.95, ny));
  }
}

export const penned = (f: Flock): number => f.ducks.filter((d) => d.penned).length;

export interface HerdRun { seed: number; penned: number; t: number | null; marks: number[] }
/** Score: seconds to pen all eleven; unfinished = limit + 6 s per duck still out. Lower wins. */
export function herdScore(run: Readonly<HerdRun>): number {
  if (run.t !== null && run.penned >= DUCKS) return Math.round(run.t * 10) / 10;
  return HERD_LIMIT + 6 * (DUCKS - run.penned);
}

export const herdRivals = (r: () => number): { npc: string; score: number }[] => [
  { npc: 'anselm', score: Math.round((58 + r() * 8) * 10) / 10 },
  { npc: 'linnet', score: Math.round((84 + r() * 12) * 10) / 10 },
  { npc: 'pim', score: Math.round((120 + r() * 20) * 10) / 10 },
];

// ================================================================ frog catch
export interface Frog { i: number; pad: number; t0: number; t1: number }
export const PADS = 9;
export const FROG_SECONDS = 30;
export function frogs(seed: number): Frog[] {
  const r = rand(seed ^ 0xf0f0);
  const out: Frog[] = [];
  const free = new Array<number>(PADS).fill(0);
  let t = 0.6, i = 0;
  while (t < FROG_SECONDS - 0.5) {
    const pads = free.map((v, k) => (v <= t ? k : -1)).filter((k) => k >= 0);
    if (pads.length) {
      const pad = pads[Math.floor(r() * pads.length)]!;
      const life = 0.75 + r() * 0.7;
      out.push({ i: i++, pad, t0: t, t1: t + life });
      free[pad] = t + life + 0.4;
    }
    t += 0.35 + r() * 0.6;
  }
  return out;
}
export interface FrogRun { seed: number; caught: number[] }
export function applyFrog(run: FrogRun, all: readonly Frog[], i: number, t: number): boolean {
  const f = all[i];
  if (!f || run.caught.includes(i) || t < f.t0 - 0.2 || t > f.t1 + 0.3) return false;
  run.caught.push(i);
  return true;
}

// ================================================================ mud tug
export const TUG_ROUNDS = 3;
export const PULSE = 0.8;
/** Opponent strength per round (Tobin, then Ilka, then both). */
export const TUG_PULL = [0.13, 0.16, 0.2];
export interface TugRun { round: number; pos: number; wins: number; losses: number; taps: number[]; started: number }
/** A tap at t during the current round: on the pulse pulls you +, off it slips you −. */
export function tugTap(run: TugRun, t: number): number {
  const phase = ((t - run.started) % PULSE) / PULSE;
  const near = Math.min(phase, 1 - phase);
  const d = near < 0.12 ? 0.16 : near < 0.22 ? 0.08 : -0.05;
  run.pos += d;
  return d;
}
/** Advance the opponent's pull; returns 'win' | 'lose' when the round ends. */
export function tugStep(run: TugRun, dt: number): 'win' | 'lose' | null {
  run.pos -= (TUG_PULL[Math.min(run.round, TUG_PULL.length - 1)] ?? 0.15) * dt;
  if (run.pos >= 1) return 'win';
  if (run.pos <= -1) return 'lose';
  return null;
}
