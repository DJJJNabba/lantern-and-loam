/**
 * Project health check (owner: release). One command that tells the orchestrator whether the game is healthy.
 *
 *   npx vite-node tools/check.ts [-- options]          (proposed: npm run check)
 *
 * Runs, in order, each in a child process with a hard timeout:
 *   1 typecheck       tsc --noEmit                                     fail on any error
 *   2 tests           vitest fast set (skips tests/qa + tests/integration; --full runs all)   fail on any failed test
 *   3 validate        tools/validate.ts                                fail on errors, warn on warnings
 *   4 art             validator art domain + tools/coverage.ts         fail on art errors, warn on coverage gaps
 *   5 bake            tools/bake-atlas.ts --check                      fail when public/atlas is stale
 *   6 build           (bake if stale) + vite build -> .scratch/release/dist (private: never touches dist/)
 *   7 smoke           tools/smoke/run.ts on the build through the production host server: boot, play, maps, coop
 * then prints a summary and writes docs/STATUS.md.
 *
 * Options
 *   --full            run every test (default: the fast set, without tests/qa and tests/integration)
 *   --only <ids>      run only these steps (typecheck,tests,validate,art,bake,build,smoke); smoke needs a build
 *   --skip <ids>      skip steps
 *   --no-bake         never write public/atlas (build with whatever atlas is there; flagged as a warning when stale)
 *   --flows <list>    smoke flows (default boot,play,maps,coop)
 *   --no-status       do not write docs/STATUS.md
 *   --verbose         stream every child's output
 * Exit code: 0 when no step failed, 1 otherwise. Artifacts: .scratch/release/check/ (reports, screenshots, dist).
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { snapshot } from './check/snapshot';
import { statusMarkdown } from './check/status';
import { bakeCheck, build, coverage, smoke, typecheck, unitTests, validate, type CheckOpts, type StepResult } from './check/steps';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : undefined; };

const ROOT = resolve(import.meta.dirname ?? '.', '..');
const STEPS = ['typecheck', 'tests', 'validate', 'art', 'bake', 'build', 'smoke'] as const;

async function main(): Promise<number> {
  const started = new Date();
  const t0 = performance.now();
  const work = join(ROOT, '.scratch/release/check');
  mkdirSync(work, { recursive: true });
  const o: CheckOpts = { root: ROOT, work, dist: join(work, 'dist'), fast: !flag('full'), bake: !flag('no-bake'), echo: flag('verbose') };
  const only = opt('only')?.split(',').map((s) => s.trim());
  const skip = new Set(opt('skip')?.split(',').map((s) => s.trim()) ?? []);
  const want = (id: string) => (!only || only.includes(id)) && !skip.has(id);

  const steps: StepResult[] = [];
  const report = (r: StepResult) => {
    steps.push(r);
    const tag = r.status === 'pass' ? 'PASS' : r.status === 'warn' ? 'WARN' : r.status === 'skip' ? 'SKIP' : 'FAIL';
    console.log(`${tag}  ${r.id.padEnd(9)} ${(r.ms / 1000).toFixed(1).padStart(6)} s  ${r.summary}`);
    for (const d of r.defects.slice(0, r.status === 'fail' ? 8 : 3)) console.log(`        - ${d.file}: ${d.error.slice(0, 150)} [${d.owner}]`);
    if (r.defects.length > 8) console.log(`        … ${r.defects.length - 8} more (docs/STATUS.md)`);
  };
  const skipped = (id: string, title: string, why: string): StepResult => ({ id, title, status: 'skip', ms: 0, summary: why, defects: [], metrics: {} });

  console.log(`Lantern & Loam health check - ${started.toISOString().slice(0, 16).replace('T', ' ')} UTC\n`);
  if (want('typecheck')) report(await typecheck(o));
  if (want('tests')) report(await unitTests(o));
  let artInfo: { errors: number; findings: number } | undefined;
  if (want('validate') || want('art')) {
    const v = await validate(o);
    artInfo = { errors: Number(v.metrics.artErrors ?? 0), findings: Number(v.metrics.artFindings ?? 0) };
    if (want('validate')) report(v);
  }
  if (want('art')) report(await coverage(o, artInfo));
  let stale = false;
  if (want('bake')) { const b = await bakeCheck(o); stale = b.status === 'fail'; report(b); }
  let built = existsSync(join(o.dist, 'index.html'));
  if (want('build')) { const b = await build(o, stale); built = b.status !== 'fail'; report(b); }
  if (want('smoke')) {
    if (!built) report(skipped('smoke', 'Smoke test of the BUILT game', 'skipped: no build'));
    else report(await smoke(o, opt('flows') ?? 'boot,play,maps,coop'));
  }
  for (const id of STEPS) if (!steps.some((s) => s.id === id)) steps.push(skipped(id, id, 'not run (--only/--skip)'));
  steps.sort((a, b) => STEPS.indexOf(a.id as typeof STEPS[number]) - STEPS.indexOf(b.id as typeof STEPS[number]));

  const totalMs = performance.now() - t0;
  const failed = steps.filter((s) => s.status === 'fail');
  console.log(`\n${failed.length ? `UNHEALTHY: ${failed.length} failing (${failed.map((s) => s.id).join(', ')})` : 'HEALTHY: no failing checks'}`
    + ` · ${steps.filter((s) => s.status === 'warn').length} warnings · ${(totalMs / 1000).toFixed(0)} s`);
  if (!flag('no-status')) {
    const md = statusMarkdown(steps, snapshot(ROOT), { started, totalMs, args: argv.join(' ') });
    writeFileSync(join(ROOT, 'docs/STATUS.md'), md);
    writeFileSync(join(work, 'check.json'), JSON.stringify(steps, null, 1));
    console.log('wrote docs/STATUS.md and .scratch/release/check/check.json');
  }
  return failed.length ? 1 : 0;
}

// Global hard limit: nothing in here may hang the orchestrator.
const LIMIT = 40 * 60_000;
const timer = setTimeout(() => { console.error(`check: exceeded ${LIMIT / 60000} min - aborting`); process.exit(1); }, LIMIT);
main().then((c) => { clearTimeout(timer); process.exit(c); }).catch((e) => { console.error('check: crashed', e); process.exit(1); });
