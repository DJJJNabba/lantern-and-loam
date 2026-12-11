/**
 * Module loaders for content, providers and systems. They take the `import.meta.glob` records (lazy importers keyed
 * by path) so they are testable without Vite; boot.ts passes the real globs. Every failing module is reported with
 * its path and skipped - one broken file never takes the game down.
 */
import type { Content } from '@/core/content';
import type { Game, GameSystem, Mutable, Provider } from '@/core/game';
import type { ErrorLog } from './errors';
import { sortByDeps, type Systems } from './systems';

export type ModuleMap = Record<string, () => Promise<unknown>>;

const defaultOf = (m: unknown): unknown => (m && typeof m === 'object' && 'default' in m ? (m as { default: unknown }).default : undefined);

/** Should a content path be skipped? ('_' files/dirs, tests). Path like '/src/content/items/tea.ts'. */
export function skipContentPath(path: string): boolean {
  if (/\.test\.ts$/.test(path) || /\.d\.ts$/.test(path)) return true;
  const rel = path.replace(/^.*?\/content\//, '');
  return rel.split('/').some((seg) => seg.startsWith('_'));
}

/** Registry name = first directory under src/content. */
export function registryOf(path: string): string | null {
  const m = /\/content\/([^/]+)\/.+\.ts$/.exec(path);
  return m ? m[1] : null;
}

export async function loadContent(mods: ModuleMap, content: Content, errors: ErrorLog, onProgress?: (f: number) => void): Promise<{ files: number; defs: number }> {
  let files = 0; let defs = 0; let done = 0;
  const paths = Object.keys(mods).filter((p) => !skipContentPath(p)).sort();
  // Import in parallel, but define in path order so duplicate-id resolution does not depend on network timing.
  const loaded = await Promise.all(paths.map(async (path) => {
    try { return { path, m: await mods[path]() }; }
    catch (e) { errors.report(path, e, 'load'); return null; }
    finally { onProgress?.(++done / Math.max(1, paths.length)); }
  }));
  for (const r of loaded) {
    if (!r) continue;
    const reg = registryOf(r.path);
    if (!reg) continue;
    try {
      const d = defaultOf(r.m);
      if (d === undefined) throw new Error('content module has no default export');
      const list = Array.isArray(d) ? d : [d];
      content.registry(reg).define(list as { id: string }[]);
      files++; defs += list.length;
    } catch (e) { errors.report(r.path, e, 'load'); }
  }
  return { files, defs };
}

/**
 * Two-phase boot (production load time, wave 6). Before the title only the code and data the title screen needs are
 * loaded: the providers, the EARLY_SYSTEMS (players, menu, title) and the EARLY_REGISTRIES read by providers. Every
 * other system and registry (the bulk: dialogue, cutscenes, maps, festivals ...) loads right after the title is
 * interactive and is initialised BEFORE any session starts (boot.ts wraps every way into a session). Late systems init
 * after the early ones (same relative order as before among themselves), so an early system must not look for a late
 * one in its `init` (title/menu/players do not; they resolve other systems lazily).
 */
export const EARLY_REGISTRIES: readonly string[] = ['sfx', 'music', 'ambience', 'terrains', 'objects', 'buildings', 'trees', 'crops'];
/** System directories initialised before the title (the title and what it depends on). */
export const EARLY_SYSTEMS: readonly string[] = ['player-basics', 'menu', 'title'];

/** Split a content module map into the files needed before the title and the ones that can follow it. */
export function splitContent(mods: ModuleMap, early: readonly string[] = EARLY_REGISTRIES): { early: ModuleMap; late: ModuleMap } {
  const out = { early: {} as ModuleMap, late: {} as ModuleMap };
  for (const [path, load] of Object.entries(mods)) (early.includes(registryOf(path) ?? '') ? out.early : out.late)[path] = load;
  return out;
}

/** Split a system module map ('/src/systems/<dir>/index.ts') into the title's systems and the rest. */
export function splitSystems(mods: ModuleMap, early: readonly string[] = EARLY_SYSTEMS): { early: ModuleMap; late: ModuleMap } {
  const out = { early: {} as ModuleMap, late: {} as ModuleMap };
  for (const [path, load] of Object.entries(mods)) {
    const dir = /\/systems\/([^/]+)\//.exec(path)?.[1] ?? '';
    (early.includes(dir) ? out.early : out.late)[path] = load;
  }
  return out;
}

function isProvider(p: unknown): p is Provider {
  return !!p && typeof p === 'object' && typeof (p as Provider).id === 'string' && typeof (p as Provider).create === 'function';
}

/** Import every provider, sort by `order` (then path) and run `create(game)` sequentially. Returns the created providers. */
export async function loadProviders(mods: ModuleMap, game: Mutable<Game>, errors: ErrorLog): Promise<Provider[]> {
  const found: { p: Provider; path: string }[] = [];
  await Promise.all(Object.keys(mods).map(async (path) => {
    try {
      const p = defaultOf(await mods[path]());
      if (!isProvider(p)) throw new Error('provider module must default-export defineProvider({ id, order, create })');
      found.push({ p, path });
    } catch (e) { errors.report(path, e, 'load'); }
  }));
  found.sort((a, b) => (a.p.order ?? 0) - (b.p.order ?? 0) || a.path.localeCompare(b.path));
  const out: Provider[] = [];
  for (const { p, path } of found) {
    try { await p.create(game); out.push(p); }
    catch (e) { errors.report(path, e, 'load'); }
  }
  return out;
}

function isSystem(s: unknown): s is GameSystem {
  return !!s && typeof s === 'object' && typeof (s as GameSystem).id === 'string' && typeof (s as GameSystem).init === 'function';
}

/** Import every system, topologically sort by deps and `init` each into `systems`. Returns the warnings. */
export async function loadSystems(mods: ModuleMap, game: Game, systems: Systems, errors: ErrorLog, warn: (msg: string) => void = console.warn): Promise<string[]> {
  const found: { s: GameSystem; path: string }[] = [];
  await Promise.all(Object.keys(mods).map(async (path) => {
    try {
      const s = defaultOf(await mods[path]());
      if (!isSystem(s)) throw new Error('system module must default-export defineSystem({ id, init })');
      found.push({ s, path });
    } catch (e) { errors.report(path, e, 'load'); }
  }));
  found.sort((a, b) => a.path.localeCompare(b.path));
  return initSystems(found.map((f) => f.s), game, systems, errors, warn, new Map(found.map((f) => [f.s, f.path])));
}

/** Init already-imported systems in dependency order (used by loadSystems and createTestGame). */
export function initSystems(list: GameSystem[], game: Game, systems: Systems, errors: ErrorLog, warn: (msg: string) => void = console.warn, paths?: Map<GameSystem, string>): string[] {
  const { order, warnings: all } = sortByDeps(list);
  // a dependency initialised in an earlier phase (two-phase boot) is not missing
  const warnings = all.filter((w) => { const m = /depends on missing system "([^"]+)"/.exec(w); return !m || !systems.has(m[1]); });
  for (const w of warnings) warn(`[systems] ${w}`);
  for (const s of order) {
    const missing = (s.deps ?? []).filter((d) => !systems.has(d));
    if (missing.length) warn(`[systems] "${s.id}" starts without: ${missing.join(', ')}`);
    try { systems.add(s, game); }
    catch (e) { errors.report(paths?.get(s) ?? `system:${s.id}`, e, 'load'); }
  }
  return warnings;
}
