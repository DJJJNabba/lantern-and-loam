/**
 * Load every content module and every art module the same way the game does, but headless and tolerant:
 * a module that throws is recorded, never fatal. Owner: devtools.
 *
 * Content: `import.meta.glob('/src/content/*\/**\/*.ts')`, skipping '_' files/dirs, *.test.ts and *.d.ts, registry =
 * first directory under src/content (same rules as src/kernel/loader.ts; tests/content/integrity.test.ts asserts it).
 * Art: `import.meta.glob('/src/art/**\/*.art.ts')`; ids are read from the SpriteSource lists without baking, then
 * (optionally) each sprite is baked individually so one broken sprite only loses itself.
 */
import { content as coreContent, type Content } from '@/core/content';
import { Registry } from '@/core/registry';
import type { BakedSprite, SpriteSource } from '@/core/art';

export type ModuleMap = Record<string, () => Promise<unknown>>;

export interface DefRec { registry: string; id: string; file: string; def: Record<string, unknown> }
export interface LoadError { file: string; message: string; id?: string }
export interface ArtRec { id: string; file: string; src: SpriteSource }

export interface ArtIndex {
  /** First source per sprite id (the atlas baker keeps the first, too). */
  sources: Map<string, ArtRec>;
  /** Every id declared more than once, with all files. */
  dupes: { id: string; files: string[] }[];
  errors: LoadError[];
  /** Baked sprites (empty when baking was skipped). */
  baked: Map<string, BakedSprite>;
  files: string[];
  bakeMs: number;
}

export interface Loaded {
  content: Content;
  /** Every definition found, duplicates included, in file order. */
  defs: DefRec[];
  files: { file: string; registry: string; count: number }[];
  loadErrors: LoadError[];
  art: ArtIndex;
  /** Owning file of `registry:id` (first definition wins). */
  fileOf(key: string): string | undefined;
  ms: { content: number; art: number };
}

/** Same rules as src/kernel/loader.ts `skipContentPath`. */
export function skipContentPath(path: string): boolean {
  if (/\.test\.ts$/.test(path) || /\.d\.ts$/.test(path)) return true;
  const rel = path.replace(/^.*?\/content\//, '');
  return rel.split('/').some((seg) => seg.startsWith('_'));
}
/** Same rules as src/kernel/loader.ts `registryOf`. */
export function registryOf(path: string): string | null {
  const m = /\/content\/([^/]+)\/.+\.ts$/.exec(path);
  return m ? m[1] : null;
}

const rel = (p: string) => p.replace(/^\//, '');
const msgOf = (e: unknown) => (e instanceof Error ? e.message || e.name : String(e));
const defaultOf = (m: unknown): unknown => (m && typeof m === 'object' && 'default' in m ? (m as { default: unknown }).default : undefined);

/** A fresh, empty set of registries shaped like `@/core/content` (never touches the global one). */
export function freshContent(): Content {
  const c: Record<string, unknown> = {};
  for (const k of Object.keys(coreContent)) {
    const v = (coreContent as Record<string, unknown>)[k];
    if (v instanceof Registry) c[k] = new Registry(v.kind);
  }
  const extra = new Map<string, Registry<{ id: string }>>();
  c.registry = <T extends { id: string }>(name: string): Registry<T> => {
    if (c[name] instanceof Registry) return c[name] as Registry<T>;
    let r = extra.get(name);
    if (!r) extra.set(name, (r = new Registry<{ id: string }>(name)));
    return r as unknown as Registry<T>;
  };
  return c as unknown as Content;
}

export const CONTENT_MODULES: ModuleMap = import.meta.glob('/src/content/*/**/*.ts');
export const ART_MODULES: ModuleMap = import.meta.glob('/src/art/**/*.art.ts');

export async function loadContentDefs(mods: ModuleMap = CONTENT_MODULES): Promise<Pick<Loaded, 'content' | 'defs' | 'files' | 'loadErrors'>> {
  const content = freshContent();
  const defs: DefRec[] = [];
  const files: Loaded['files'] = [];
  const loadErrors: LoadError[] = [];
  const paths = Object.keys(mods).filter((p) => !skipContentPath(p)).sort();
  const loaded = await Promise.all(paths.map(async (path) => {
    try { return { path, mod: await mods[path](), err: null }; } catch (e) { return { path, mod: null, err: e }; }
  }));
  const seen = new Set<string>();
  for (const { path, mod, err } of loaded) {
    const registry = registryOf(path);
    if (!registry) continue;
    const file = rel(path);
    if (err) { loadErrors.push({ file, message: msgOf(err) }); continue; }
    const d = defaultOf(mod);
    if (d === undefined) { loadErrors.push({ file, message: 'content module has no default export' }); continue; }
    const list = (Array.isArray(d) ? d : [d]) as unknown[];
    let count = 0;
    const reg = content.registry(registry);
    for (const raw of list) {
      if (!raw || typeof raw !== 'object' || typeof (raw as { id?: unknown }).id !== 'string') {
        loadErrors.push({ file, message: `definition #${count} has no string id` });
        continue;
      }
      const def = raw as Record<string, unknown> & { id: string };
      defs.push({ registry, id: def.id, file, def });
      count++;
      const key = `${registry}:${def.id}`;
      if (seen.has(key)) continue; // duplicate: keep the first, reported by the schema checks
      seen.add(key);
      reg.define(def);
    }
    files.push({ file, registry, count });
  }
  return { content, defs, files, loadErrors };
}

export async function loadArt(opts: { bake?: boolean; mods?: ModuleMap } = {}): Promise<ArtIndex> {
  const mods = opts.mods ?? ART_MODULES;
  const sources = new Map<string, ArtRec>();
  const all = new Map<string, string[]>();
  const errors: LoadError[] = [];
  const paths = Object.keys(mods).sort();
  const loaded = await Promise.all(paths.map(async (path) => {
    try { return { path, mod: await mods[path](), err: null }; } catch (e) { return { path, mod: null, err: e }; }
  }));
  for (const { path, mod, err } of loaded) {
    const file = rel(path);
    if (err) { errors.push({ file, message: msgOf(err) }); continue; }
    const list = defaultOf(mod);
    if (!Array.isArray(list)) { errors.push({ file, message: 'default export is not a SpriteSource[]' }); continue; }
    for (const s of list as SpriteSource[]) {
      if (!s || typeof s.id !== 'string' || typeof s.bake !== 'function') { errors.push({ file, message: 'invalid SpriteSource (needs id + bake())' }); continue; }
      (all.get(s.id) ?? all.set(s.id, []).get(s.id)!).push(file);
      if (!sources.has(s.id)) sources.set(s.id, { id: s.id, file, src: s });
    }
  }
  const dupes = [...all].filter(([, f]) => f.length > 1).map(([id, f]) => ({ id, files: f }));
  const baked = new Map<string, BakedSprite>();
  const t0 = performance.now();
  if (opts.bake !== false) {
    for (const r of sources.values()) {
      try {
        const b = r.src.bake();
        if (!b || !Array.isArray(b.frames)) throw new Error('bake() did not return a BakedSprite');
        baked.set(r.id, b);
      } catch (e) { errors.push({ file: r.file, id: r.id, message: `bake failed: ${msgOf(e)}` }); }
    }
  }
  return { sources, dupes, errors, baked, files: paths.map(rel), bakeMs: performance.now() - t0 };
}

export async function loadAll(opts: { bake?: boolean } = {}): Promise<Loaded> {
  const t0 = performance.now();
  const c = await loadContentDefs();
  const t1 = performance.now();
  const art = await loadArt({ bake: opts.bake });
  const t2 = performance.now();
  const owner = new Map<string, string>();
  for (const d of c.defs) { const k = `${d.registry}:${d.id}`; if (!owner.has(k)) owner.set(k, d.file); }
  for (const a of art.sources.values()) { const k = `sprite:${a.id}`; if (!owner.has(k)) owner.set(k, a.file); }
  return { ...c, art, fileOf: (k) => owner.get(k), ms: { content: t1 - t0, art: t2 - t1 } };
}
