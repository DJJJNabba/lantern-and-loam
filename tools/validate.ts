/**
 * Content + art + audio + world validator.
 *
 *   npx vite-node tools/validate.ts -- [--only <domain[,domain]>] [--json out.json] [--md out.md] [--strict] [--no-bake] [--no-maps] [--quiet]
 *
 *   domains   load | refs | world | schema | art | audio | economy   (default: all)
 *   --json    also write every finding as JSON ({ counts, findings, ms })
 *   --md      markdown report path (default .scratch/devtools/validate.md)
 *   --strict  exit 1 when there are errors (default: always exit 0)
 *   --no-bake skip baking sprites (ids only: no frame/size/palette checks)
 *   --no-maps skip instantiating maps (no spot/warp/reachability checks)
 *
 * Severities: error (broken now) · warning (probably wrong) · gap (referenced, not authored yet) · info (smells).
 * A module that fails to load is a finding, never a crash. See tools/README.md.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { runValidation } from './validate/run';
import { consoleSummary, markdownReport } from './validate/report';
import { DOMAINS, type Domain } from './validate/types';
import { ROOT } from './validate/known';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : undefined; };

async function main(): Promise<void> {
  const t0 = performance.now();
  const only = (opt('only') ?? '').split(',').map((s) => s.trim()).filter(Boolean) as Domain[];
  const bad = only.filter((d) => !DOMAINS.includes(d));
  if (bad.length) { console.error(`validate: unknown domain ${bad.join(', ')} (use ${DOMAINS.join(' | ')})`); process.exit(2); }

  // Registry duplicate warnings and module chatter would drown the summary.
  const warn = console.warn; const log = console.log;
  console.warn = () => {}; console.log = () => {};
  let r;
  try { r = await runValidation({ only, bake: !flag('no-bake'), maps: !flag('no-maps') }); }
  finally { console.warn = warn; console.log = log; }
  const total = performance.now() - t0;

  const md = resolve(ROOT, opt('md') ?? '.scratch/devtools/validate.md');
  mkdirSync(dirname(md), { recursive: true });
  writeFileSync(md, markdownReport(r, total, argv.join(' ')));
  const json = opt('json');
  if (json) {
    const p = resolve(ROOT, json); mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, JSON.stringify({ counts: r.counts, ms: r.ms, findings: r.findings }, null, 1));
  }
  if (!flag('quiet')) console.log(consoleSummary(r, total));
  console.log(`\n  report: ${md.replace(/\\/g, '/')}${json ? `\n  json:   ${resolve(ROOT, json).replace(/\\/g, '/')}` : ''}`);
  process.exit(flag('strict') && r.counts.error > 0 ? 1 : 0);
}

main().catch((e) => { console.error('validate: crashed', e); process.exit(3); });
