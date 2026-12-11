/**
 * Smoke-test a BUILT game in headless Edge/Chrome (owner: release).
 *
 *   npx tsx tools/smoke/run.ts [--dist <dir>] [--url <http://host:port>] [--flows boot,play,maps,coop]
 *                              [--maps farm,kettlewick] [--json <out.json>] [--shots <dir>] [--timeout <ms>]
 *
 *   --dist     built game to serve (default: dist). Served by the PRODUCTION host server (server/host.ts) on an
 *              ephemeral 127.0.0.1 port, so the co-op flow goes through the real /relay.
 *   --url      test an already-running server instead (e.g. `npm run preview` or `npm run host`).
 *   --flows    which flows to run (default: all). See tools/smoke/flows.ts for what each asserts.
 *   --json     write every result (checks, metrics, console, per-map visits) as JSON.
 *   --shots    save screenshots there (default .scratch/release/smoke).
 *   --timeout  hard limit for the whole run (default 300000 ms); each flow also has its own limit.
 *
 * Flaky browser boots are retried once (a flow whose page never became ready). Exit code: 0 all flows passed,
 * 1 a flow failed, 2 the harness itself failed (no browser, no dist, timeout).
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { startHost } from '../../server/host.ts';
import { launchBrowser, withTimeout } from './browser.ts';
import { bootFlow, coopFlow, mapsFlow, playFlow, type FlowResult } from './flows.ts';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const opt = (n: string): string | undefined => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : undefined; };

const FLOW_LIMIT: Record<string, number> = { boot: 90_000, play: 120_000, maps: 240_000, coop: 120_000 };

async function main(): Promise<number> {
  const flows = (opt('flows') ?? 'boot,play,maps,coop').split(',').map((s) => s.trim()).filter(Boolean);
  const shots = resolve(opt('shots') ?? '.scratch/release/smoke');
  mkdirSync(shots, { recursive: true });
  let origin = opt('url')?.replace(/\/$/, '') ?? '';
  let close: (() => Promise<void>) | undefined;
  if (!origin) {
    const dist = resolve(opt('dist') ?? 'dist');
    if (!existsSync(resolve(dist, 'index.html'))) { console.error(`smoke: ${dist}/index.html not found (build first)`); return 2; }
    const h = await startHost({ dist, port: 0, host: '127.0.0.1' });
    origin = `http://127.0.0.1:${h.port}`; close = h.close;
    console.log(`smoke: serving ${dist} with the production host at ${origin}`);
  }
  const browser = await launchBrowser();
  const results: FlowResult[] = [];
  try {
    for (const f of flows) {
      const run = (): Promise<FlowResult> => {
        if (f === 'boot') return bootFlow(browser, origin, { shotDir: shots });
        if (f === 'play') return playFlow(browser, origin, { shotDir: shots });
        if (f === 'maps') return mapsFlow(browser, origin, { shotDir: shots, only: opt('maps')?.split(',') });
        if (f === 'coop') return coopFlow(browser, origin, { shotDir: shots });
        throw new Error(`unknown flow ${f}`);
      };
      const guarded = async (): Promise<FlowResult> => {
        try { return await withTimeout(run(), FLOW_LIMIT[f] ?? 120_000, `flow ${f}`); }
        catch (e) {
          return { flow: f, ok: false, ms: FLOW_LIMIT[f] ?? 0, checks: [{ name: 'flow completed', ok: false, detail: (e as Error).message }],
            metrics: {}, console: { errors: [], warnings: [], pageErrors: [], gameErrors: [], external: [] }, shots: [] };
        }
      };
      let r = await guarded();
      const neverReady = !r.ok && (r.checks[0]?.ok === false || r.checks.some((c) => c.name === 'flow completed' && !c.ok));
      if (neverReady) { console.log(`smoke: ${f} failed early - retrying once`); r = await guarded(); r.metrics.retried = true; }
      results.push(r);
      console.log(`${r.ok ? 'PASS' : 'FAIL'} ${f} (${(r.ms / 1000).toFixed(1)} s)`);
      for (const c of r.checks) console.log(`   ${c.ok ? 'ok  ' : c.warn ? 'warn' : 'FAIL'} ${c.name}${c.detail && (!c.ok || c.warn) ? ` - ${c.detail.slice(0, 300)}` : ''}`);
    }
  } finally {
    await browser.close().catch(() => {});
    await close?.().catch(() => {});
  }
  const json = opt('json');
  if (json) { const p = resolve(json); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, JSON.stringify({ origin, results }, null, 1)); }
  return results.every((r) => r.ok) ? 0 : 1;
}

const limit = Number(opt('timeout') ?? 300_000);
withTimeout(main(), limit, 'smoke run')
  .then((code) => process.exit(code))
  .catch((e) => { console.error(`smoke: ${(e as Error).message}`); process.exit(2); });
