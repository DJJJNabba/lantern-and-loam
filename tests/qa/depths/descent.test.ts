/**
 * THE DESCENT (qa-depths). Default: one seed, two sampled floors per band + every boss floor (~1 min).
 * QA_LONG=1: full 1 → 60 descents (QA_SEEDS="1-20" or "3,7"; default 1-20), results in
 * .scratch/qa-depths/descent-<seeds>.json for docs/qa/depths.md.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { runDescent, type DescentResult } from './_descent';

const LONG = process.env.QA_LONG === '1';
function seeds(): number[] {
  const s = process.env.QA_SEEDS ?? '1-20';
  return s.split(',').flatMap((p) => { const [a, b] = p.split('-').map(Number); return b ? Array.from({ length: b - a! + 1 }, (_, i) => a! + i) : [a!]; });
}

function check(r: DescentResult): void {
  expect(r.errors.filter((e) => /systems\/(depths|combat|fishing|resources)|engine\/(players|world)/.test(e)), 'system errors').toEqual([]);
  // every floor visited loads and has a way down the bot actually found (or the Dream was calmed)
  for (const f of r.floors) {
    if (f.defeated) continue;
    if (f.floor === 60) { expect(r.calmed, 'floor 60 completes').toBe(true); continue; }
    expect(f.stuck, `floor ${f.floor} (seed ${r.seed}) soft-locked`).toBeNull();
    expect(Number.isFinite(f.found), `floor ${f.floor}: stairs never appeared`).toBe(true);
  }
  // world invariants (monsters in bounds, out of walls, not stacked; player never inside walls; entity budget)
  expect(r.violations.filter((v) => !v.what.startsWith('band ')), 'invariant violations').toEqual([]);
  // no damage without a telegraph: every melee strike wound up at least its telegraph, nothing unexplained
  const untelegraphed = r.hurts.filter((x) => x.kind.startsWith('melee') && x.telegraph < x.need - 0.02);
  expect(untelegraphed, 'melee damage without a full telegraph').toEqual([]);
  // defeats: Lodge, half health and energy, never protected items
  for (const d of r.defeats) {
    expect(d.at).toBe('int.lodge');
    expect(d.hp).toBe(Math.ceil(d.maxHp / 2));
    expect(d.protectedLost).toEqual([]);
    expect(d.lostStacks).toBeLessThanOrEqual(5);
  }
  // after surfacing, every floor unloads
  expect(r.loadedAtEnd).toEqual([]);
}

describe('qa-depths: the descent', () => {
  it.skipIf(LONG)('one save, sampled floors of every band and all six bosses, competent bot', async () => {
    const r = await runDescent(11, { floors: [1, 4, 10, 12, 17, 20, 23, 27, 30, 33, 38, 40, 42, 47, 50, 53, 57, 60] });
    mkdirSync('.scratch/qa-depths', { recursive: true });
    writeFileSync('.scratch/qa-depths/descent-sampled.json', JSON.stringify(r, null, 1));
    check(r);
    // bosses all fall to a competent bot with the expected gear
    for (const f of r.floors.filter((x) => x.floor % 10 === 0)) expect(f.bossTime, `boss on ${f.floor}`).toBeDefined();
  }, 900_000);

  if (LONG) {
    for (const seed of seeds()) {
      it(`seed ${seed}: floors 1 → 60, six day-long descents`, async () => {
        const r = await runDescent(seed, { log: !!process.env.QA_LOG });
        mkdirSync('.scratch/qa-depths/runs', { recursive: true });
        writeFileSync(`.scratch/qa-depths/runs/descent-${seed}.json`, JSON.stringify(r));
        expect(r.reached).toBe(60);
        check(r);
      }, 3_600_000);
    }
  }
});
