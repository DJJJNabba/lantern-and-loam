/**
 * Tree snapshot for docs/STATUS.md (owner: release): files and lines of code by area, tests, art modules, docs,
 * large files and TODO/FIXME counts. Pure filesystem walk (no git), so it works on an uncommitted tree in motion.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export interface AreaCount { area: string; files: number; lines: number }
export interface Snapshot {
  areas: AreaCount[];
  totals: { tsFiles: number; tsLines: number; testFiles: number; artFiles: number; docs: number; docLines: number };
  bigFiles: { file: string; lines: number }[];
  todo: { file: string; n: number }[];
}

const SKIP = new Set(['node_modules', '.scratch', 'dist', '.git', '.vite', 'atlas']);

function walk(dir: string, out: string[]): void {
  let names: string[] = [];
  try { names = readdirSync(dir); } catch { return; }
  for (const n of names) {
    if (SKIP.has(n)) continue;
    const p = join(dir, n);
    let st; try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) walk(p, out); else out.push(p);
  }
}

function areaOf(rel: string): string {
  const p = rel.split('/');
  if (p[0] === 'src' && p.length > 2) return `src/${p[1]}`;
  if (p[0] === 'src') return 'src';
  return p[0];
}

export function snapshot(root: string, bigLimit = 800): Snapshot {
  const files: string[] = [];
  for (const top of ['src', 'tools', 'server', 'dev', 'tests', 'docs']) walk(join(root, top), files);
  const areas = new Map<string, AreaCount>();
  const totals = { tsFiles: 0, tsLines: 0, testFiles: 0, artFiles: 0, docs: 0, docLines: 0 };
  const bigFiles: Snapshot['bigFiles'] = [];
  const todo: Snapshot['todo'] = [];
  for (const abs of files) {
    const rel = relative(root, abs).replace(/\\/g, '/');
    if (rel.endsWith('.md')) {
      totals.docs++;
      try { totals.docLines += readFileSync(abs, 'utf8').split('\n').length; } catch { /* ignore */ }
      continue;
    }
    if (!/\.(ts|html)$/.test(rel)) continue;
    let text = '';
    try { text = readFileSync(abs, 'utf8'); } catch { continue; }
    const lines = text.split('\n').length;
    const generated = /\.generated\.ts$/.test(rel);
    totals.tsFiles++; totals.tsLines += lines;
    if (rel.endsWith('.test.ts')) totals.testFiles++;
    if (rel.endsWith('.art.ts')) totals.artFiles++;
    const a = areaOf(rel);
    const ac = areas.get(a) ?? { area: a, files: 0, lines: 0 };
    ac.files++; ac.lines += lines; areas.set(a, ac);
    if (lines > bigLimit && !generated) bigFiles.push({ file: rel, lines });
    // Markers right after a comment opener (ASCII-art rows full of 'XXX' are not markers).
    const n = (text.match(/(?:\/\/|\/\*+|^\s*\*)\s*(?:TODO|FIXME|XXX|HACK)\b/gm) ?? []).length;
    if (n) todo.push({ file: rel, n });
  }
  return {
    areas: [...areas.values()].sort((x, y) => y.lines - x.lines),
    totals, bigFiles: bigFiles.sort((x, y) => y.lines - x.lines), todo: todo.sort((x, y) => y.n - x.n),
  };
}
