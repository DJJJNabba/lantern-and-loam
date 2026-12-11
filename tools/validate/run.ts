/** Run every validator check (programmatic entry used by tools/validate.ts, tools/coverage.ts and tests). Owner: devtools. */
import { loadAll, type Loaded } from './load';
import { Collector, DOMAINS, SEVERITIES, type Domain, type Finding, type Severity } from './types';
import { walkRefs } from './refs';
import { checkWorld, type MapInfo } from './world';
import { checkSchema } from './schema';
import { checkArt, type Expect } from './art';
import { checkAudio } from './audio';
import { checkEconomy } from './economy';

export interface RunOpts {
  /** Restrict reported findings to these domains (all checks still run where needed for cross-references). */
  only?: Domain[];
  /** Bake sprites for frame/size/palette checks (default true). */
  bake?: boolean;
  /** Skip map instantiation (faster; no spot/warp/reachability checks). */
  maps?: boolean;
}

export interface RunResult {
  data: Loaded;
  findings: Finding[];
  counts: Record<Severity, number>;
  maps: Map<string, MapInfo>;
  expected: Expect[];
  presentSprites: Set<string>;
  ms: Record<string, number>;
}

export async function runValidation(opts: RunOpts = {}): Promise<RunResult> {
  const ms: Record<string, number> = {};
  let t = performance.now();
  const lap = (k: string) => { const n = performance.now(); ms[k] = Math.round(n - t); t = n; };
  const want = (d: Domain) => !opts.only?.length || opts.only.includes(d);
  const needArt = want('art');
  const data = await loadAll({ bake: opts.bake !== false && needArt });
  ms.loadContent = Math.round(data.ms.content); ms.loadArt = Math.round(data.ms.art); ms.bake = Math.round(data.art.bakeMs);
  t = performance.now();
  const c = new Collector(data);
  const guard = async (name: string, fn: () => unknown) => {
    try { await fn(); } catch (e) { c.error('validator-crash', 'tools/validate', `check "${name}" crashed: ${(e as Error).stack ?? e}`); }
    lap(name);
  };

  let graph = walkRefs(new Collector(data)); // muted walk so dependants always have the graph
  if (want('refs') || want('audio')) await guard('refs', () => { graph = walkRefs(c); });
  let maps = new Map<string, MapInfo>();
  if (opts.maps !== false && (want('world') || want('art'))) await guard('world', async () => { maps = await checkWorld(c); });
  if (want('schema') || want('load')) await guard('schema', () => checkSchema(c, graph));
  let expected: Expect[] = []; let presentSprites = new Set<string>();
  if (needArt) await guard('art', async () => { const r = await checkArt(c, maps); expected = r.expected; presentSprites = r.present; });
  if (want('audio')) await guard('audio', () => checkAudio(c, graph));
  if (want('economy')) await guard('economy', () => checkEconomy(c, graph));

  const findings = c.findings.filter((f) => want(f.domain) || f.check === 'validator-crash');
  const order = (f: Finding) => SEVERITIES.indexOf(f.sev) * 100 + DOMAINS.indexOf(f.domain);
  findings.sort((a, b) => order(a) - order(b) || a.file.localeCompare(b.file) || a.check.localeCompare(b.check));
  const counts = Object.fromEntries(SEVERITIES.map((s) => [s, findings.filter((f) => f.sev === s).length])) as Record<Severity, number>;
  return { data, findings, counts, maps, expected, presentSprites, ms };
}
