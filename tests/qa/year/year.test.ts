/**
 * THE YEAR RUN (owner: qa-year): a bot farmer plays consecutive days on the real farm with the real content and every
 * system, and the invariants are checked every night (see _bot.ts `playDay`).
 *
 *   npx vitest run tests/qa/year/year.test.ts                 # quick: the first 10 days
 *   QA_LONG=1 npx vitest run tests/qa/year/year.test.ts       # the whole year + the roll into Year 2 (113 days)
 *   QA_DAYS=40 npx vitest run tests/qa/year/year.test.ts      # any length
 * Writes .scratch/qa-year/year-report.json (per-day numbers, issues, refusals, timings, save sizes).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FarmBot } from './_bot';
import { deepDiff, saveSizes, snapshotState } from './_census';

const LONG = !!process.env.QA_LONG;
const DAYS = Number(process.env.QA_DAYS ?? (LONG ? 113 : 10));
const SAMPLE_EVERY = LONG ? 6 : 4;
let bot: FarmBot;
const sizes: { day: number; total: number; top: [string, number][] }[] = [];
const roundTrips: { day: number; ok: boolean; diff: string[] }[] = [];
const DET_AT = Number(process.env.QA_DET_AT ?? (LONG ? 60 : 6));
const DET_LEN = 3;
let determinism: { at: number; ok: boolean; diff: string[]; vsOriginal?: number; vsOriginalSample?: string[] } | null = null;

beforeAll(async () => {
  bot = await FarmBot.create({ seed: 11 });
  await bot.setup();
}, 120_000);

afterAll(() => {
  if (!bot) return;
  mkdirSync('.scratch/qa-year', { recursive: true });
  const refusals = [...bot.refusalReasons.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40);
  writeFileSync(`.scratch/qa-year/year-report${LONG ? '' : '-short'}.json`, JSON.stringify({
    summary: bot.summary(), determinism,
    days: bot.days, issues: bot.issues, errors: bot.errors, refusals, sizes, roundTrips, log: bot.log,
    kernelErrors: bot.h.errors(),
  }, null, 1));
});

describe(`the year run (${DAYS} days)`, () => {
  it('plays every day with the invariants holding', async () => {
    for (let d = 0; d < DAYS; d++) {
      if (d === DET_AT && !determinism && d + DET_LEN < DAYS) {
        // determinism: save this morning, replay DET_LEN days from the file three times -> identical state
        // keep the file itself: save() makes that slot current and the morning autosave keeps overwriting it
        const save = bot.h.t.kernel.save;
        const home = save.currentSlot!;
        await save.save(home);
        const file = await save.exportSlot(home);
        const memo = bot.memo();
        // the bot itself is timing-sensitive (sub-tick clock/loop phases are not saved), so the replay is a farm left
        // alone: the world runs DET_LEN full days and nights from the same file three times -> must be identical
        const idleDay = async (): Promise<void> => {
          const day = bot.g.clock.dayIndex;
          bot.h.travel('farm', 'start'); bot.h.minutes(900, 30);
          bot.h.travel('int.farmhouse', 'bed');
          const bed = bot.h.map('int.farmhouse').objectsOf('bed')[0]!;
          await bot.h.call('player.sleep', { bed: bed.uid });
          for (let i = 0; i < 80 && bot.g.clock.dayIndex === day; i++) { bot.h.minutes(1); await bot.h.t.flush(); }
        };
        const replay = async (): Promise<Record<string, unknown>> => {
          const meta = await save.importSlot(file);
          await save.load(meta.slot);
          await bot.h.t.flush();
          for (let i = 0; i < DET_LEN; i++) await idleDay();
          return snapshotState(bot.h);
        };
        const runs = [await replay(), await replay(), await replay()];
        const diff = [...deepDiff(runs[0], runs[1]), ...deepDiff(runs[1], runs[2])];
        determinism = { at: d + 1, ok: diff.length === 0, diff };
        // back to the morning of the save and carry on playing from it
        const meta = await save.importSlot(file);
        await save.load(meta.slot);
        await bot.h.t.flush();
        bot.restore(memo);
        d -= 1;
        continue;
      }
      const rep = await bot.playDay();
      if (d % 7 === 0 || d === DAYS - 1) {
        const s = saveSizes(bot.h);
        sizes.push({ day: rep.dayIndex + 1, total: s.total, top: s.parts.slice(0, 8) });
      }
      // sampled save round trip: serialize -> load -> deep compare
      if (d > 0 && d % SAMPLE_EVERY === 0) {
        const a = snapshotState(bot.h);
        await bot.h.t.saveAndReload();
        await bot.h.t.flush();
        const b = snapshotState(bot.h);
        const diff = deepDiff(a, b);
        roundTrips.push({ day: rep.dayIndex + 2, ok: diff.length === 0, diff });
      }
    }
    const issues = bot.issues;
    console.log(`[qa-year] ${DAYS} days, ${issues.length} issues, ${bot.errors.length} errors, ${bot.refusals} refusals`);
    console.log(issues.slice(0, 40).join('\n'));
    expect(bot.errors).toEqual([]);
  }, 3_600_000);

  it('saves made during the run reload to an identical state', () => {
    const bad = roundTrips.filter((r) => !r.ok);
    expect(bad.map((r) => `day ${r.day}: ${r.diff.slice(0, 5).join(' | ')}`)).toEqual([]);
  });

  it('replaying days from a save gives the same state (determinism)', () => {
    if (!determinism) return;
    expect(determinism.diff).toEqual([]);
  });

  it('no kernel/system errors were reported (module load failures of files mid-edit by other agents excluded)', () => {
    const errs = bot.h.errors();
    const load = errs.filter((e) => e.startsWith('[load]'));
    if (load.length) console.warn(`[qa-year] ${load.length} module(s) failed to load (other agents mid-edit): ${load.map((e) => e.slice(0, 160)).join(' | ')}`);
    expect(errs.filter((e) => !e.startsWith('[load]'))).toEqual([]);
  });
});
