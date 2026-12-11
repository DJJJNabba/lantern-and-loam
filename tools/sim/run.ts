/**
 * Balance simulator CLI. `npx vite-node tools/sim/run.ts [-- --only farmer,casual] [--out .scratch/balance/report.md]`
 * `--pre-final` replays the final wave's numeric changes backwards (changelog.ts FINAL_WAVE).
 * Plays every archetype through year one (and two), prints curves, milestones and bottlenecks, and runs the static
 * audits (audit.ts). Owner: balance.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { YEAR, dateLabel, fmt, loadData, pct } from './data';
import { ARCHETYPES } from './archetypes';
import { playArchetype, SKILLS, type YearResult } from './year';
import { runAudits } from './audit';
import { NEVER } from './avail';
import { applyBaseline, applyPreFinal, applyProposed } from './changelog';

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1]!.split(',') : null;
const out = args.includes('--out') ? args[args.indexOf('--out') + 1]! : '.scratch/balance/report.md';
const noAudit = args.includes('--no-audit');
const baseline = args.includes('--baseline');
const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1]! : null;

const D = await loadData();
if (args.includes('--proposed')) { applyProposed(D); console.log('PROPOSED: rule-level changes applied in memory'); }
if (args.includes('--pre-final')) { applyPreFinal(D); console.log('PRE-FINAL: the final wave numbers written back (structural changes stay: Loam sets, the rooted cutting)'); }
if (baseline) { applyBaseline(D); console.log('BASELINE: content numbers as they were before the balance pass (tools/sim/changelog.ts)'); }
const lines: string[] = [];
const say = (s = '') => { lines.push(s); console.log(s); };
const when = (d: number | undefined) => (d === undefined || d >= NEVER ? '—' : dateLabel(d));

const KEY_MILESTONES = ['first tool upgrade', 'coop', 'kitchen', 'floor 10', 'floor 30', 'floor 60', 'terrace.2', 'terrace.3', 'all eight lanterns'];
const LANTERNS = ['loam', 'leaf', 'stream', 'grove', 'hearth', 'stone', 'herd', 'craft', 'moon'];

const results: YearResult[] = [];
for (const A of ARCHETYPES) {
  if (only && !only.includes(A.id)) continue;
  const t0 = Date.now();
  const r = playArchetype(D, A);
  results.push(r);
  say(`\n## ${A.label}  (${Date.now() - t0} ms)`);
  const at = (d: number) => r.days[Math.min(d, r.days.length - 1)]!;
  say(`chimes (cash) by week: ${[6, 13, 20, 27, 41, 55, 69, 83, 97, 111].map((d) => `${dateLabel(d)}:${fmt(at(d).cash)}`).join('  ')}`);
  say(`net worth: end spring ${fmt(at(27).netWorth)} · summer ${fmt(at(55).netWorth)} · autumn ${fmt(at(83).netWorth)} · winter ${fmt(at(111).netWorth)} · Y2 end ${fmt(at(223).netWorth)}`);
  const inc = (a: number, b: number) => r.days.slice(a, b).reduce((s, x) => s + x.income, 0) / (b - a);
  say(`income/day: wk1 ${fmt(inc(0, 7))} · spring ${fmt(inc(0, 28))} · summer ${fmt(inc(28, 56))} · autumn ${fmt(inc(56, 84))} · winter ${fmt(inc(84, 112))} · Y2 ${fmt(inc(112, 224))}`);
  say(`income Y1 by source: ${Object.entries(r.incomeBySeason).filter(([k]) => !k.startsWith('y2')).map(([s, m]) => `${s}[${Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${fmt(v)}`).join(', ')}]`).join(' ')}`);
  say(`skills by week (fa/fo/fi/de/co/te): ${[6, 27, 55, 83, 111, 223].map((d) => `${dateLabel(d)} ${SKILLS.map((s) => at(d).levels[s]).join('/')}`).join(' · ')}`);
  say(`deepest floor: ${[27, 55, 83, 111, 223].map((d) => `${dateLabel(d)} ${at(d).deepest}`).join(' · ')}`);
  say(`first-week energy left: ${r.firstWeekEnergy.map(pct).join(' ')}`);
  say(`milestones: ${KEY_MILESTONES.map((k) => `${k} ${when(r.milestones[k])}`).join(' · ')}`);
  say(`lanterns first set / lit: ${LANTERNS.map((l) => `${l} ${when(r.milestones[`lantern ${l} first set`])}/${when(r.milestones[`lantern ${l} lit`])}`).join(' · ')}`);
  const litY1 = LANTERNS.filter((l) => (r.milestones[`lantern ${l} lit`] ?? NEVER) < YEAR).length;
  say(`lanterns lit in year one: ${litY1}`);
  const late = r.bottlenecks.filter((b) => b.day >= YEAR).sort((a, b) => b.day - a.day).slice(0, 8);
  say(`bottlenecks (sets completable only in Y2+): ${late.map((b) => `${b.set} ← ${b.item} ${when(b.day)} (${b.via})`).join('; ') || 'none'}`);
  if (r.notes.length) say(`notes: ${r.notes.slice(0, 3).join(' | ')}`);
}

if (!noAudit) {
  say('\n# Audits');
  const audits = runAudits(D, results);
  for (const a of audits) {
    say(`\n## ${a.title} — ${a.findings.length} finding(s)`);
    for (const row of a.table.slice(0, 60)) say(`  ${row}`);
    for (const f of a.findings) say(`  ! ${f}`);
  }
}

if (jsonOut) {
  const summary = results.map((r) => {
    const at = (d: number) => r.days[Math.min(d, r.days.length - 1)]!;
    const inc = (a: number, b: number) => Math.round(r.days.slice(a, b).reduce((s, x) => s + x.income, 0));
    return {
      id: r.arch.id,
      income: { spring: inc(0, 28), summer: inc(28, 56), autumn: inc(56, 84), winter: inc(84, 112), y2: inc(112, 224), week1: inc(0, 7) },
      cash: [6, 13, 20, 27, 55, 83, 111].map((d) => Math.round(at(d).cash)),
      netWorth: [27, 55, 83, 111, 223].map((d) => Math.round(at(d).netWorth)),
      levels: { w4: at(27).levels, w8: at(55).levels, w12: at(83).levels, y1: at(111).levels, y2: at(223).levels },
      deepest: [27, 55, 83, 111, 223].map((d) => at(d).deepest),
      energyWeek1: r.firstWeekEnergy.map((e) => Math.round(e * 100)),
      milestones: Object.fromEntries(Object.entries(r.milestones).map(([k, v]) => [k, v < NEVER ? v : null])),
      litY1: LANTERNS.filter((l) => (r.milestones[`lantern ${l} lit`] ?? NEVER) < YEAR).length,
    };
  });
  mkdirSync(dirname(jsonOut), { recursive: true });
  writeFileSync(jsonOut, JSON.stringify(summary, null, 1));
}

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, lines.join('\n') + '\n');
console.log(`\nreport: ${out}`);
