/**
 * Sound-wiring coverage: which sfx ids are referenced anywhere outside their own definitions.
 *   npx vite-node dev/audio/wiring-coverage.ts -- [--out .scratch/audio-wiring/coverage.md] [--list] [--prefixes]
 * A reference is a quoted literal of the id in src/** (except src/content/sfx + src/engine/audio, which define and
 * play them generically, and src/art + src/content/maps whose dotted strings are sprite/spot ids), or a template
 * prefix (`harvest.pop.${n}`, 'voice.' + x) on a line that is clearly about sound (mentions sfx/audio/sound/voice/
 * footstep), or an ambience event that names the id.
 */
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import type { SfxDef } from '@/core/schema/audio';

const ROOT = process.cwd();
const collect = <T>(mods: Record<string, unknown>): T[] => Object.values(mods).flatMap((m) => {
  const d = (m as { default?: T | T[] }).default; return d ? (Array.isArray(d) ? d : [d]) : [];
});
const sfx = collect<SfxDef>(import.meta.glob(['/src/content/sfx/*.ts', '!**/_*'], { eager: true }));
const ids = [...new Set(sfx.map((d) => d.id))].sort();

function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (/\.ts$/.test(e) && !/\.test\.ts$/.test(e)) out.push(p);
  }
  return out;
}
const SKIP = [/[\\/]src[\\/]content[\\/]sfx[\\/]/, /[\\/]src[\\/]engine[\\/]audio[\\/]/, /[\\/]src[\\/]art[\\/]/, /[\\/]src[\\/]content[\\/]maps[\\/]/];
const files = walk(join(ROOT, 'src')).filter((f) => !SKIP.some((r) => r.test(f)));

const refs = new Map<string, Set<string>>();
const prefixes = new Map<string, Set<string>>();
const add = (m: Map<string, Set<string>>, k: string, f: string) => (m.get(k) ?? m.set(k, new Set()).get(k)!).add(f);
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  const rel = relative(ROOT, f).replace(/\\/g, '/');
  for (const m of text.matchAll(/['"`]([a-z][a-z0-9_]*(?:\.[a-z0-9_]+)+)['"`]/g)) add(refs, m[1], rel);
  for (const line of text.split(/\r?\n/)) {
    if (!/sfx|audio|sound|voice|footstep/i.test(line)) continue;
    for (const m of line.matchAll(/['"`]([a-z][a-z0-9_]*)['"`]/g)) add(refs, m[1], rel); // dot-less ids (achievement)
    for (const m of line.matchAll(/[`'"]([a-z][a-z0-9_.]*\.)(?:\$\{|['"]\s*\+)/g)) add(prefixes, m[1], rel);
  }
}
const where = (id: string): string[] => {
  const out = new Set(refs.get(id) ?? []);
  for (const [p, fs] of prefixes) if (id.startsWith(p) && id.length > p.length) for (const f of fs) out.add(f);
  return [...out];
};
const used = ids.filter((id) => where(id).length);
const unused = ids.filter((id) => !where(id).length);
const lines = [
  '# sfx wiring coverage', '',
  `${ids.length} sfx defined, ${used.length} referenced, **${unused.length} unreferenced**`, '',
  '## Unreferenced', '', ...unused.map((id) => `- \`${id}\``), '',
];
const argv = process.argv.slice(2).filter((a) => a !== '--');
const oi = argv.indexOf('--out');
if (oi >= 0) { const out = join(ROOT, argv[oi + 1]); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, lines.join('\n')); }
console.log(`${ids.length} sfx defined, ${used.length} referenced, ${unused.length} unreferenced`);
if (argv.includes('--list')) console.log(unused.join(' '));
if (argv.includes('--prefixes')) {
  for (const [p, fs] of prefixes) {
    const n = ids.filter((i) => i.startsWith(p) && i.length > p.length).length;
    if (n) console.log(`${p} (${n}) <- ${[...fs].join(', ')}`);
  }
}
