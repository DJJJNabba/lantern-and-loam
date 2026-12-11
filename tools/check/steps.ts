/**
 * The health-check steps (owner: release). Each step runs a project command in a child process with a hard timeout
 * and turns its output into a `StepResult`: status, one-line summary, defect lines (file - error - owner hint) and
 * metrics for docs/STATUS.md. A step never throws; a crash is a failed step.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, relative, resolve, sep } from 'node:path';
import { runCommand } from './run-step';
import { ownerHint } from './owners';

export type Status = 'pass' | 'warn' | 'fail' | 'skip';
export interface Defect { file: string; error: string; owner: string }
export interface StepResult {
  id: string;
  title: string;
  status: Status;
  ms: number;
  summary: string;
  defects: Defect[];
  metrics: Record<string, unknown>;
}

export interface CheckOpts { root: string; work: string; dist: string; fast: boolean; bake: boolean; echo: boolean }

const res = (id: string, title: string): StepResult => ({ id, title, status: 'pass', ms: 0, summary: '', defects: [], metrics: {} });
/** Remove a previous report so a crashed run is never read as a fresh one. */
const fresh = (...p: string[]) => { for (const f of p) rmSync(f, { force: true, recursive: true }); };
const tail = (s: string, n = 12) => s.trim().split('\n').slice(-n).join('\n');

/* ---------------------------------------------------------------- typecheck */
export async function typecheck(o: CheckOpts): Promise<StepResult> {
  const r = res('typecheck', 'Typecheck (tsc --noEmit)');
  const run = await runCommand('npx tsc --noEmit', { cwd: o.root, timeoutMs: 240_000, echo: o.echo });
  r.ms = run.ms;
  const errs = [...run.out.matchAll(/^(.+?\.tsx?)\((\d+),(\d+)\): error (TS\d+): (.*)$/gm)];
  for (const m of errs) r.defects.push({ file: `${m[1].replace(/\\/g, '/')}:${m[2]}`, error: `${m[4]} ${m[5].slice(0, 160)}`, owner: ownerHint(o.root, m[1]) });
  const files = new Set(errs.map((m) => m[1]));
  r.metrics = { errors: errs.length, files: files.size };
  if (run.timedOut) { r.status = 'fail'; r.summary = 'timed out'; }
  else if (errs.length) { r.status = 'fail'; r.summary = `${errs.length} errors in ${files.size} files`; }
  else if (run.code !== 0) { r.status = 'fail'; r.summary = `exit ${run.code}: ${tail(run.out, 3)}`; }
  else r.summary = '0 errors';
  return r;
}

/* ---------------------------------------------------------------- unit tests */
interface VitestJson {
  numTotalTests: number; numPassedTests: number; numFailedTests: number; numPendingTests: number; numTodoTests?: number;
  testResults: { name: string; status: string; message: string; startTime: number; endTime: number;
    assertionResults: { fullName: string; status: string; failureMessages: string[] }[] }[];
}
export async function unitTests(o: CheckOpts): Promise<StepResult> {
  const r = res('tests', o.fast ? 'Unit tests (fast set: no tests/qa, tests/integration)' : 'Unit tests (vitest, all)');
  const out = join(o.work, 'vitest.json');
  fresh(out);
  const exclude = o.fast ? ' --exclude "tests/qa/**" --exclude "tests/integration/**"' : '';
  const run = await runCommand(`npx vitest run --reporter=json --outputFile="${out}"${exclude}`, { cwd: o.root, timeoutMs: o.fast ? 480_000 : 720_000, echo: o.echo });
  r.ms = run.ms;
  let j: VitestJson | null = null;
  try { j = JSON.parse(readFileSync(out, 'utf8')) as VitestJson; } catch { /* no report */ }
  if (!j) { r.status = 'fail'; r.summary = run.timedOut ? 'timed out' : `no report (exit ${run.code}): ${tail(run.out, 4)}`; return r; }
  const fileFails = j.testResults.filter((t) => t.status !== 'passed');
  for (const t of fileFails) {
    const rel = relative(o.root, t.name).replace(/\\/g, '/');
    const failed = t.assertionResults.filter((a) => a.status === 'failed');
    if (!failed.length) r.defects.push({ file: rel, error: `suite failed: ${t.message.split('\n')[0].slice(0, 200)}`, owner: ownerHint(o.root, rel) });
    for (const a of failed) {
      r.defects.push({ file: rel, error: `${a.fullName}: ${(a.failureMessages[0] ?? '').split('\n')[0].slice(0, 200)}`, owner: ownerHint(o.root, rel) });
    }
  }
  const slow = j.testResults.map((t) => ({ file: relative(o.root, t.name).replace(/\\/g, '/'), ms: Math.round(t.endTime - t.startTime) }))
    .sort((a, b) => b.ms - a.ms).slice(0, 5);
  r.metrics = { files: j.testResults.length, total: j.numTotalTests, passed: j.numPassedTests, failed: j.numFailedTests,
    skipped: j.numPendingTests + (j.numTodoTests ?? 0), failedFiles: fileFails.length, slowest: slow };
  r.summary = `${j.numPassedTests}/${j.numTotalTests} passed, ${j.numFailedTests} failed, ${j.numPendingTests} skipped in ${j.testResults.length} files`;
  if (j.numFailedTests || fileFails.length) r.status = 'fail';
  if (run.timedOut) { r.status = 'fail'; r.summary += ' (timed out)'; }
  return r;
}

/* ---------------------------------------------------------------- validate */
interface Finding { sev: string; domain: string; check: string; file: string; subject: string; msg: string }
export async function validate(o: CheckOpts): Promise<StepResult> {
  const r = res('validate', 'Content validation (tools/validate.ts)');
  const json = join(o.work, 'validate.json');
  fresh(json);
  const run = await runCommand(`npx vite-node tools/validate.ts -- --json "${json}" --md "${join(o.work, 'validate.md')}"`, { cwd: o.root, timeoutMs: 240_000, echo: o.echo });
  r.ms = run.ms;
  let j: { counts: Record<string, number>; findings: Finding[] } | null = null;
  try { j = JSON.parse(readFileSync(json, 'utf8')); } catch { /* none */ }
  const line = /(\d+) definitions in (\d+) content files · (\d+) sprites in (\d+) art files.*?(\d+)\/(\d+) maps built · sprite coverage (\d+)\/(\d+)/.exec(run.out);
  if (!j) { r.status = 'fail'; r.summary = run.timedOut ? 'timed out' : `no report: ${tail(run.out, 4)}`; return r; }
  const by = new Map<string, number>();
  for (const f of j.findings) if (f.sev === 'warning') by.set(`${f.domain}/${f.check}`, (by.get(`${f.domain}/${f.check}`) ?? 0) + 1);
  for (const f of j.findings.filter((x) => x.sev === 'error')) r.defects.push({ file: f.file, error: `${f.check}: ${f.msg}`.slice(0, 220), owner: ownerHint(o.root, f.file) });
  r.metrics = {
    counts: j.counts, warningsByCheck: Object.fromEntries([...by].sort((a, b) => b[1] - a[1])),
    defs: line ? +line[1] : undefined, contentFiles: line ? +line[2] : undefined, sprites: line ? +line[3] : undefined,
    artFiles: line ? +line[4] : undefined, mapsBuilt: line ? `${line[5]}/${line[6]}` : undefined,
    artFindings: j.findings.filter((f) => f.domain === 'art').length,
    artErrors: j.findings.filter((f) => f.domain === 'art' && f.sev === 'error').length,
  };
  const c = j.counts;
  r.summary = `${c.error ?? 0} errors · ${c.warning ?? 0} warnings · ${c.gap ?? 0} gaps · ${c.info ?? 0} info${line ? ` · ${line[1]} defs · maps built ${line[5]}/${line[6]}` : ''}`;
  if (c.error) r.status = 'fail'; else if (c.warning) r.status = 'warn';
  if (line && line[5] !== line[6]) r.metrics.mapsNote = 'validator builds maps headlessly; "built" < total means some MapDefs (dev/templates) are skipped or failed - see validate.md';
  return r;
}

/* ---------------------------------------------------------------- art + coverage */
interface CovRow { domain: string; needed: number; present: number; missing: string[]; pct: number }
export async function coverage(o: CheckOpts, art: { errors: number; findings: number } | undefined): Promise<StepResult> {
  const r = res('art', 'Art validation + sprite coverage (tools/coverage.ts)');
  const json = join(o.work, 'coverage.json'); const md = join(o.work, 'coverage.md');
  fresh(json, md);
  const run = await runCommand(`npx vite-node tools/coverage.ts -- --json "${json}" --out "${md}"`, { cwd: o.root, timeoutMs: 180_000, echo: o.echo });
  r.ms = run.ms;
  let rows: CovRow[] = [];
  try { rows = JSON.parse(readFileSync(json, 'utf8')) as CovRow[]; } catch { /* none */ }
  if (!rows.length) { r.status = 'fail'; r.summary = run.timedOut ? 'timed out' : `no report: ${tail(run.out, 4)}`; return r; }
  let text = '';
  try { text = readFileSync(md, 'utf8'); } catch { /* none */ }
  const overall = /Sprites overall: (\d+)\/(\d+) \((\d+)%\)/.exec(text);
  const regLine = /Registries: (.*)/.exec(text)?.[1] ?? '';
  const registries: Record<string, number> = {};
  for (const m of regLine.matchAll(/([a-z]+) (\d+)/g)) registries[m[1]] = +m[2];
  const gaps = rows.filter((x) => x.present < x.needed);
  for (const g of gaps) r.defects.push({ file: g.domain, error: `${g.needed - g.present} missing: ${g.missing.slice(0, 8).join(' ')}`, owner: g.domain.startsWith('sprites') ? 'art-*' : 'content' });
  r.metrics = { rows, registries, spritesPresent: overall ? +overall[1] : undefined, spritesNeeded: overall ? +overall[2] : undefined, spritePct: overall ? +overall[3] : undefined, art };
  const pct = overall ? (100 * +overall[1] / Math.max(1, +overall[2])).toFixed(1) : '?';
  r.summary = `sprite coverage ${overall ? `${overall[1]}/${overall[2]} (${pct}%)` : '?'} · art findings ${art?.findings ?? '?'} (${art?.errors ?? '?'} errors)`;
  if ((art?.errors ?? 0) > 0) r.status = 'fail';
  else if (gaps.length) r.status = 'warn';
  return r;
}

/* ---------------------------------------------------------------- bake --check */
export async function bakeCheck(o: CheckOpts): Promise<StepResult> {
  const r = res('bake', 'Prebaked atlas matches art sources (bake-atlas --check)');
  const run = await runCommand('npx vite-node tools/bake-atlas.ts -- --check', { cwd: o.root, timeoutMs: 180_000, echo: o.echo });
  r.ms = run.ms;
  const line = run.out.split('\n').find((l) => /bake-atlas:/.test(l)) ?? tail(run.out, 1);
  r.summary = line.trim().slice(0, 200);
  if (run.code !== 0 || /STALE|missing/i.test(line)) {
    r.status = 'fail';
    r.defects.push({ file: 'public/atlas/', error: 'prebaked atlas is stale or missing (run `npm run bake`; `npm run build` bakes first)', owner: 'whoever changed src/art last (bootperf owns the baker)' });
  }
  return r;
}

/* ---------------------------------------------------------------- build */
function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) walk(p, out); else out.push(p); }
  return out;
}

export function distSizes(dist: string): Record<string, unknown> {
  const files = walk(dist);
  const kinds: Record<string, { n: number; bytes: number }> = {};
  let jsGz = 0; let entry: { file: string; bytes: number; gz: number } | null = null;
  const html = existsSync(join(dist, 'index.html')) ? readFileSync(join(dist, 'index.html'), 'utf8') : '';
  const entryName = /<script[^>]+src="\/?([^"]+\.js)"/.exec(html)?.[1];
  for (const f of files) {
    const rel = relative(dist, f).replace(/\\/g, '/');
    const kind = rel.endsWith('.map') ? 'sourcemaps' : rel.endsWith('.js') ? 'js' : rel.startsWith('atlas/') ? 'atlas' : rel.endsWith('.css') ? 'css' : /\.(png|webmanifest|ico|svg)$/.test(rel) ? 'icons' : 'other';
    const bytes = statSync(f).size;
    const k = kinds[kind] ?? (kinds[kind] = { n: 0, bytes: 0 });
    k.n++; k.bytes += bytes;
    if (kind === 'js') {
      const gz = gzipSync(readFileSync(f)).length; jsGz += gz;
      if (entryName && rel === entryName) entry = { file: rel, bytes, gz };
    }
  }
  const shipped = Object.entries(kinds).filter(([k]) => k !== 'sourcemaps').reduce((s, [, v]) => s + v.bytes, 0);
  return { kinds, jsGz, entry, shipped };
}

/** Art modules the production build globs (every src/art .art.ts file), as the atlas manifest lists them. */
export function artModules(root: string): string[] {
  const out: string[] = [];
  const dir = join(root, 'src/art');
  for (const f of walk(dir)) if (f.endsWith('.art.ts')) out.push('/' + relative(root, f).split(sep).join('/'));
  return out.sort();
}

/** Does the built atlas belong to this build? (production keeps the prebaked atlas only when the module lists match) */
function atlasMatches(root: string, dist: string): { ok: boolean; why: string; hash?: string } {
  const f = join(dist, 'atlas/manifest.json');
  if (!existsSync(f)) return { ok: false, why: 'dist/atlas/manifest.json missing (a concurrent bake was rewriting public/atlas?)' };
  try {
    const m = JSON.parse(readFileSync(f, 'utf8')) as { hash: string; modules: string[]; pages: { file: string }[] };
    const want = artModules(root);
    const have = [...m.modules].sort();
    const missingPages = m.pages.filter((p) => !existsSync(join(dist, 'atlas', p.file))).length;
    if (missingPages) return { ok: false, why: `${missingPages} atlas page files missing`, hash: m.hash };
    if (want.join('|') !== have.join('|')) return { ok: false, why: `module list differs (atlas ${have.length}, art ${want.length})`, hash: m.hash };
    return { ok: true, why: '', hash: m.hash };
  } catch (e) { return { ok: false, why: `unreadable manifest: ${(e as Error).message}` }; }
}

export async function build(o: CheckOpts, atlasStale: boolean): Promise<StepResult> {
  const r = res('build', 'Production build (vite build)');
  let ms = 0;
  let attempt = 0;
  let run: Awaited<ReturnType<typeof runCommand>> | null = null;
  let atlas = { ok: false, why: '' } as ReturnType<typeof atlasMatches>;
  // public/atlas is shared and git-ignored: other agents re-bake it while we build. Bake (when stale), build, then
  // confirm the copied atlas matches the art module list; retry once if a concurrent bake got in between.
  while (attempt < 2) {
    attempt++;
    if ((atlasStale || attempt > 1) && o.bake) {
      const b = await runCommand('npx vite-node tools/bake-atlas.ts', { cwd: o.root, timeoutMs: 300_000, echo: o.echo });
      ms += b.ms;
      r.metrics.baked = b.code === 0;
      if (b.code !== 0) { r.status = 'fail'; r.summary = `bake failed: ${tail(b.out, 3)}`; r.ms = ms; return r; }
    }
    mkdirSync(o.dist, { recursive: true });
    run = await runCommand(`npx vite build --outDir "${o.dist}" --emptyOutDir`, { cwd: o.root, timeoutMs: 300_000, echo: o.echo });
    ms += run.ms;
    // A file caught mid-edit by another agent fails the build: retry once before reporting it.
    if (run.code !== 0 || !existsSync(join(o.dist, 'index.html'))) { if (attempt < 2 && !run.timedOut) continue; break; }
    atlas = atlasMatches(o.root, o.dist);
    if (atlas.ok || !o.bake) break;
  }
  r.ms = ms;
  r.metrics.attempts = attempt;
  if (!run || run.code !== 0 || !existsSync(join(o.dist, 'index.html'))) {
    r.status = 'fail';
    const out = run?.out ?? '';
    // rolldown/vite: "[builtin:vite-transform] <message>" then " ╭─[ src/x.ts:39:3 ]"; fall back to any error line.
    const lines = out.split('\n').map((l) => l.trim()).filter(Boolean);
    const at = lines.findIndex((l) => /error during build/i.test(l));
    const after = at >= 0 ? lines.slice(at + 1).filter((l) => !/^at |node_modules|Build failed with/.test(l)).slice(0, 3).join(' ') : '';
    const msg = /\[[\w:-]+\] (.+)/.exec(out)?.[1] ?? (after || lines.find((l) => /error|Error|failed/.test(l) && !/node_modules/.test(l)) || tail(out, 2));
    const loc = /╭─\[\s*([^\]]+?):(\d+):(\d+)\s*\]/.exec(out) ?? /((?:src|tools|server|dev)\/[\w./-]+\.ts)(?::(\d+))?/.exec(out);
    r.summary = run?.timedOut ? 'timed out' : `build failed: ${loc ? `${loc[1]}:${loc[2] ?? ''} ` : ''}${msg.trim().slice(0, 200)}`;
    r.defects.push({ file: loc ? `${loc[1].split(sep).join('/')}${loc[2] ? ':' + loc[2] : ''}` : '(build)', error: msg.trim().slice(0, 220), owner: loc ? ownerHint(o.root, loc[1]) : '?' });
    return r;
  }
  const s = distSizes(o.dist) as { kinds: Record<string, { n: number; bytes: number }>; jsGz: number; entry: { bytes: number; gz: number } | null; shipped: number };
  r.metrics = { ...r.metrics, ...s, atlasHash: atlas.hash, warnings: (run.out.match(/\(!\)|warning/gi) ?? []).length };
  const kb = (b: number) => `${(b / 1024).toFixed(0)} KB`;
  r.summary = `JS ${s.kinds.js?.n ?? 0} files ${kb(s.kinds.js?.bytes ?? 0)} (${kb(s.jsGz)} gz) · atlas ${kb(s.kinds.atlas?.bytes ?? 0)} · shipped total ${kb(s.shipped)}${s.entry ? ` · entry ${kb(s.entry.bytes)} (${kb(s.entry.gz)} gz)` : ''}`
    + (attempt > 1 ? ` · rebuilt (attempt ${attempt})` : '');
  if (!atlas.ok) {
    r.status = 'warn';
    r.summary += ` · atlas in the build does not match the art (${atlas.why}): the game will bake sprites live at boot`;
    r.defects.push({ file: 'public/atlas/', error: atlas.why, owner: 'tree in motion (re-run), or bootperf if it persists' });
  }
  return r;
}

/* ---------------------------------------------------------------- smoke */
interface SmokeJson { results: { flow: string; ok: boolean; ms: number; checks: { name: string; ok: boolean; warn?: boolean; detail?: string }[]; metrics: Record<string, unknown>; console: Record<string, string[]> }[] }
export async function smoke(o: CheckOpts, flows = 'boot,play,maps,coop'): Promise<StepResult> {
  const r = res('smoke', 'Smoke test of the BUILT game (production host server + headless browser)');
  const json = join(o.work, 'smoke.json');
  fresh(json, join(o.work, 'smoke'));
  const run = await runCommand(`npx tsx tools/smoke/run.ts --dist "${o.dist}" --flows ${flows} --json "${json}" --shots "${join(o.work, 'smoke')}" --timeout 480000`,
    { cwd: o.root, timeoutMs: 540_000, echo: o.echo });
  r.ms = run.ms;
  let j: SmokeJson | null = null;
  try { j = JSON.parse(readFileSync(json, 'utf8')) as SmokeJson; } catch { /* none */ }
  if (!j || run.code === 2) { r.status = 'fail'; r.summary = run.timedOut ? 'timed out' : `harness failed: ${tail(run.out, 4)}`; return r; }
  const parts: string[] = [];
  let warn = false;
  for (const f of j.results) {
    const bad = f.checks.filter((c) => !c.ok && !c.warn);
    if (f.checks.some((c) => !c.ok && c.warn)) warn = true;
    parts.push(`${f.flow} ${f.ok ? 'ok' : `FAIL(${bad.length})`}`);
    for (const c of bad) r.defects.push({ file: `smoke:${f.flow}`, error: `${c.name}${c.detail ? ` - ${c.detail}` : ''}`.slice(0, 300), owner: smokeOwner(f.flow, c.name, c.detail) });
    for (const c of f.checks.filter((x) => !x.ok && x.warn)) r.defects.push({ file: `smoke:${f.flow} (warning)`, error: `${c.name}${c.detail ? ` - ${c.detail}` : ''}`.slice(0, 300), owner: smokeOwner(f.flow, c.name, c.detail) });
  }
  const byFlow = Object.fromEntries(j.results.map((f) => [f.flow, f]));
  r.metrics = {
    flows: j.results.map((f) => ({ flow: f.flow, ok: f.ok, ms: f.ms, failed: f.checks.filter((c) => !c.ok).map((c) => c.name) })),
    bootMs: byFlow.boot?.metrics.bootMs, transfer: byFlow.boot?.metrics.transfer, atlasSource: byFlow.boot?.metrics.atlas,
    maps: byFlow.maps?.metrics.mapCount, mapsBad: ((byFlow.maps?.metrics.visits ?? []) as { ok: boolean }[]).filter((v) => !v.ok).length,
    external: j.results.flatMap((f) => f.console.external ?? []),
  };
  r.summary = parts.join(' · ') + (byFlow.boot?.metrics.bootMs ? ` · cold boot to title ${byFlow.boot.metrics.bootMs} ms` : '');
  r.status = j.results.every((f) => f.ok) ? (warn ? 'warn' : 'pass') : 'fail';
  return r;
}

function smokeOwner(flow: string, name: string, detail = ''): string {
  if (/sprite/.test(name)) return 'art-* (see ids)';
  if (/audio/.test(name)) return 'audio / sfx / music';
  if (flow === 'coop') return 'net / players';
  if (/menu/.test(name)) return 'menu';
  if (/walk/.test(name)) return 'players / player-basics';
  if (/save|Continue|quit/i.test(name)) return 'kernel (save/session) / title';
  if (/map/.test(name)) return detail.match(/(\b[a-z_.]+):/)?.[1] ? `map owner of ${detail.match(/(\b[a-z_.]+):/)![1]}` : 'map-*';
  return 'kernel / boot';
}

export const resolveWork = (root: string, p: string) => resolve(root, p);
