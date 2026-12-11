/**
 * List content ids for art/data work.
 *   npx vite-node tools/list-ids.ts -- <registry> [filter] [--full]
 * registry = directory name under src/content (items, objects, crops, trees, animals, monsters, npcs, buildings ...)
 * filter   = substring matched against the source file name, the id, or (items) the category, e.g. "farm_", "category:fish"
 * --full   = print each definition as one JSON line (functions omitted)
 * Example: npx vite-node tools/list-ids.ts -- items category:seed
 */
const mods = import.meta.glob('/src/content/*/**/*.ts');
const [registry, ...rest] = process.argv.slice(2).filter((a) => a !== '--');
const full = rest.includes('--full');
const filter = rest.find((a) => !a.startsWith('--'));
if (!registry) { console.log('usage: npx vite-node tools/list-ids.ts -- <registry> [filter] [--full]'); process.exit(0); }
const out: string[] = [];
for (const [path, load] of Object.entries(mods)) {
  const m = path.match(/^\/src\/content\/([^/]+)\/(.+)\.ts$/);
  if (!m || m[1] !== registry) continue;
  if (m[2].split('/').some((p) => p.startsWith('_')) || m[2].endsWith('.test')) continue;
  let def: unknown;
  try { def = ((await load()) as { default?: unknown }).default; } catch (e) { console.error(`! failed to load ${path}: ${(e as Error).message}`); continue; }
  for (const d of (Array.isArray(def) ? def : def ? [def] : []) as Record<string, unknown>[]) {
    if (!d || typeof d.id !== 'string') continue;
    const cat = typeof d.category === 'string' ? `category:${d.category}` : '';
    if (filter && !(m[2].includes(filter) || d.id.includes(filter) || cat === filter)) continue;
    out.push(full ? JSON.stringify({ file: m[2], ...d }) : `${d.id}${d.name ? `\t${d.name}` : ''}${d.category ? `\t[${d.category}]` : ''}\t(${m[2]})`);
  }
}
console.log(out.join('\n'));
console.error(`${out.length} ${registry}${filter ? ` matching "${filter}"` : ''}`);
