/**
 * Audio coverage beyond content refs (those are checked in refs.ts): string-literal sfx/music/ambience ids used by
 * code under src/ (`.sfx('id'`, `.music('id'`, `ambience({ id: n })`) that have no definition. Owner: devtools.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { Collector } from './types';
import { ROOT } from './known';
import type { ItemGraph } from './refs';

function walk(dir: string, out: string[] = []): string[] {
  let entries: string[] = [];
  try { entries = readdirSync(dir); } catch { return out; }
  for (const e of entries) {
    const p = join(dir, e);
    let st; try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) { if (e !== 'node_modules' && e !== 'content') walk(p, out); }
    else if (e.endsWith('.ts') && !e.endsWith('.test.ts') && !e.endsWith('.d.ts')) out.push(p);
  }
  return out;
}

export interface CodeAudioRefs { sfx: Map<string, Set<string>>; music: Map<string, Set<string>>; ambience: Map<string, Set<string>> }

/** Scan src/ (except src/content) for literal audio ids. */
export function scanCodeAudio(): CodeAudioRefs {
  const out: CodeAudioRefs = { sfx: new Map(), music: new Map(), ambience: new Map() };
  const add = (m: Map<string, Set<string>>, id: string, file: string) => (m.get(id) ?? m.set(id, new Set()).get(id)!).add(file);
  for (const f of walk(join(ROOT, 'src'))) {
    let text = ''; try { text = readFileSync(f, 'utf8'); } catch { continue; }
    if (!/\.(sfx|music|ambience)\(/.test(text)) continue;
    const file = relative(ROOT, f).replace(/\\/g, '/');
    for (const m of text.matchAll(/\.sfx\(\s*['"]([a-z][a-z0-9_.]*)['"]/g)) add(out.sfx, m[1], file);
    for (const m of text.matchAll(/\.music\(\s*['"]([a-z][a-z0-9_.]*)['"]/g)) add(out.music, m[1], file);
    for (const m of text.matchAll(/\.ambience\(\s*\{([^}]*)\}/g)) {
      for (const k of m[1].matchAll(/['"]?([a-z][a-z0-9_.]*)['"]?\s*:/g)) add(out.ambience, k[1], file);
    }
  }
  return out;
}

export function checkAudio(root: Collector, graph: ItemGraph): void {
  const c = root.in('audio');
  const { content } = c.data;
  const code = scanCodeAudio();
  const reg = { sfx: content.sfx, music: content.music, ambience: content.ambience } as const;
  for (const kind of ['sfx', 'music', 'ambience'] as const) {
    const byFile = new Map<string, string[]>();
    for (const [id, files] of code[kind]) {
      if (reg[kind].has(id)) continue;
      for (const f of files) (byFile.get(f) ?? byFile.set(f, []).get(f)!).push(id);
    }
    for (const [f, ids] of byFile) c.gap(`missing-${kind}`, f, `code plays ${ids.length} undefined ${kind} id${ids.length === 1 ? '' : 's'}: ${ids.join(', ')}`);
  }
  const used = new Set([...graph.sfxRefs.keys(), ...code.sfx.keys()]);
  const unused = content.sfx.ids().filter((id) => !used.has(id));
  if (unused.length) c.info('sfx-unreferenced', 'src/content/sfx', `${unused.length}/${content.sfx.size} sfx are not referenced by content or code yet: ${unused.slice(0, 12).join(', ')}${unused.length > 12 ? ' …' : ''}`);
}
