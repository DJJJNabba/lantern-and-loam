/** Summer festival rules: deterministic scoring for Paddy Splash and the Firefly Vigil count. */
import { describe, expect, it } from 'vitest';
import {
  DUCKS, FIRST_BEAT, HERD_LIMIT, PLANTS, applyFrog, applyPlant, beatLen, classify, frogs, herdScore, makeFlock, newPlantRun,
  penned, plantScore, stepFlock, tugStep, tugTap, type Flock, type TugRun,
} from './paddy_splash/logic';
import { ENOUGH, MOMENTS, countScore, glowAt, moments, trueCount } from './firefly_vigil/logic';

describe('paddy splash: planting race', () => {
  it('on-beat planting is straight and speeds you up; a perfect row beats Anselm (95)', () => {
    const run = newPlantRun(1);
    let t = FIRST_BEAT;
    for (let i = 0; i < PLANTS; i++) { expect(applyPlant(run, t)).toBe(0); t = run.next; }
    expect(run.streak).toBe(PLANTS);
    expect(plantScore(run)).toBeLessThan(95);
    expect(beatLen(PLANTS)).toBe(0.5);
  });

  it('sloppy timing costs tiles off the line and resets the groove; misses are two tiles', () => {
    const run = newPlantRun(1);
    expect(applyPlant(run, FIRST_BEAT + 0.3)).toBe(1);
    expect(run.streak).toBe(0);
    expect(applyPlant(run, run.next - 0.7)).toBeNull(); // far too early: ignored
    expect(applyPlant(run, run.next + 0.5, true)).toBe(2);
    expect(classify(0.05)).toBe(0); expect(classify(0.3)).toBe(1); expect(classify(0.5)).toBe(2);
    while (run.plants.length < PLANTS) applyPlant(run, run.next + 0.5, true);
    expect(plantScore(run)).toBeGreaterThan(120);
    expect(plantScore(newPlantRun(1))).toBeGreaterThan(plantScore(run)); // planting nothing is worst
  });

  it('same taps, same time (deterministic)', () => {
    const a = newPlantRun(3), b = newPlantRun(3);
    for (const r of [a, b]) { let t = 1.05; for (let i = 0; i < PLANTS; i++) { applyPlant(r, t); t = r.next + 0.08; } }
    expect(plantScore(a)).toBe(plantScore(b));
  });
});

/** A simple shepherd: stand behind the flock, opposite the next opening, and walk them through. */
function shepherd(f: Flock, seconds: number): number | null {
  let hx = 0.02, hy = 0.5;
  for (let s = 0; s < seconds * 60; s++) {
    const out = f.ducks.filter((d) => !d.penned);
    if (!out.length) return s / 60;
    // Herd the stragglers first: the free duck furthest behind (Captain only once the others are in).
    const pool = out.length > 1 ? out.filter((d) => d !== f.ducks[0]) : out;
    const minStage = Math.min(...pool.map((d) => d.stage));
    const group = pool.filter((d) => d.stage === minStage);
    const gate = minStage < f.fences.length ? f.fences[minStage]! : { x: f.penX, gap: f.pen };
    const gy = (gate.gap[0] + gate.gap[1]) / 2;
    // Fetch the duck furthest from the opening, from behind.
    let far = group[0]!, fd = -1;
    for (const d of group) { const dd = Math.hypot((gate.x - d.x) * 2.2, gy - d.y); if (dd > fd) { fd = dd; far = d; } }
    const cx = far.x, cy = far.y;
    const dx = gate.x - cx, dy = gy - cy, len = Math.hypot(dx * 2.2, dy) || 1;
    const tx = cx - (dx * 2.2 / len) * 0.07 / 2.2, ty = cy - (dy / len) * 0.07;
    const mx = tx - hx, my = ty - hy, ml = Math.hypot(mx * 2.2, my) || 1;
    hx += (mx / ml) * Math.min(ml, 0.32 / 60) / 2.2 * 2.2; hy += (my / ml) * Math.min(ml, 0.32 / 60);
    stepFlock(f, hx, hy, false, 1 / 60);
  }
  return null;
}

describe('paddy splash: duck herding', () => {
  it('the flock simulation is deterministic for the same herder path', () => {
    const a = makeFlock(9), b = makeFlock(9);
    for (let i = 0; i < 600; i++) { const hx = 0.05 + i / 3000, hy = 0.5 + Math.sin(i / 50) * 0.2; stepFlock(a, hx, hy, i % 90 === 0, 1 / 60); stepFlock(b, hx, hy, i % 90 === 0, 1 / 60); }
    expect(a.ducks).toEqual(b.ducks);
  });

  it('ducks never cross a fence outside its gap, and Captain goes in last', () => {
    const f = makeFlock(4);
    const t = shepherd(f, HERD_LIMIT);
    for (const d of f.ducks) if (!d.penned) expect(d.x).toBeLessThan(f.penX);
    if (t !== null) expect(penned(f)).toBe(DUCKS);
    // Captain is never penned while another duck is out.
    const g = makeFlock(4);
    for (let s = 0; s < HERD_LIMIT * 60; s++) {
      stepFlock(g, 0.05 + (s / (HERD_LIMIT * 60)) * 0.8, 0.5, false, 1 / 60);
      if (g.ducks[0]!.penned) expect(g.ducks.slice(1).every((d) => d.penned)).toBe(true);
    }
  });

  it('a patient shepherd pens the flock within the limit on most seeds', () => {
    let ok = 0;
    for (const seed of [1, 2, 3, 4, 5]) if (shepherd(makeFlock(seed), HERD_LIMIT) !== null) ok++;
    expect(ok).toBeGreaterThanOrEqual(3);
  });

  it('herding score: time when all eleven are in, else the limit plus a penalty per duck', () => {
    expect(herdScore({ seed: 1, penned: DUCKS, t: 72.34, marks: [] })).toBe(72.3);
    expect(herdScore({ seed: 1, penned: 9, t: null, marks: [] })).toBe(HERD_LIMIT + 12);
  });
});

describe('paddy splash: frogs and the tug', () => {
  it('frogs: caught once, only while sitting', () => {
    const all = frogs(2);
    expect(all).toEqual(frogs(2));
    const run = { seed: 2, caught: [] as number[] };
    expect(applyFrog(run, all, 0, all[0]!.t0 + 0.1)).toBe(true);
    expect(applyFrog(run, all, 0, all[0]!.t0 + 0.1)).toBe(false);
    expect(applyFrog(run, all, 1, all[1]!.t1 + 2)).toBe(false);
  });

  it('tug: taps on the pulse pull you over; doing nothing loses', () => {
    const r: TugRun = { round: 0, pos: 0, wins: 0, losses: 0, taps: [], started: 0 };
    let res: string | null = null;
    for (let i = 0; i < 40 && !res; i++) { tugTap(r, i * 0.8 + 0.01); res = tugStep(r, 0.8); }
    expect(res).toBe('win');
    const idle: TugRun = { round: 0, pos: 0, wins: 0, losses: 0, taps: [], started: 0 };
    let r2: string | null = null;
    for (let i = 0; i < 100 && !r2; i++) r2 = tugStep(idle, 0.5);
    expect(r2).toBe('lose');
  });
});

describe('firefly vigil: the count', () => {
  it('five deterministic moments; a firefly that blinks three times is still one firefly', () => {
    const ms = moments(21);
    expect(ms).toEqual(moments(21));
    expect(ms).toHaveLength(MOMENTS);
    expect(trueCount(21)).toBe(ms.reduce((s, m) => s + m.flies.length, 0));
    const fl = ms.flatMap((m) => m.flies).find((f) => f.blinks.length > 1);
    if (fl) { expect(glowAt(fl, fl.blinks[0]!)).toBeCloseTo(1); expect(glowAt(fl, fl.blinks[0]! + 0.43)).toBe(0); }
  });

  it('score is the distance from the true count; "Enough" is allowed and ranks last', () => {
    const ms = moments(8);
    const exact = { seed: 8, guesses: ms.map((m) => m.flies.length), enough: false };
    expect(countScore(exact)).toBe(0);
    expect(countScore({ ...exact, guesses: exact.guesses.map((g) => g + 1) })).toBe(MOMENTS);
    expect(countScore({ seed: 8, guesses: [], enough: true })).toBe(ENOUGH);
  });
});
