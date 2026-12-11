import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import { relayPlugin } from './server/vite-plugin.ts';

// NOTE: owned by the orchestrator. Agents must not edit this file; request changes in your report.
// (fix-perf, final wave: the production chunking below was granted for build configuration.)

/** Normalised module path relative to the repo ('src/content/items/tea.ts'), or null outside src/. */
const rel = (id: string): string | null => {
  const m = /[\\/](src[\\/].*)$/.exec(id.split('?')[0]);
  return m ? m[1].replace(/\\/g, '/') : null;
};

/**
 * The title phase (keep in sync with EARLY_REGISTRIES / EARLY_SYSTEMS in src/kernel/loader.ts): everything else is
 * fetched right after the title is interactive.
 */
const EARLY_CONTENT = /^src\/content\/(sfx|music|ambience|terrains|objects|buildings|trees|crops)\//;
const EARLY_SYSTEMS = /^src\/systems\/(player-basics|menu|title)\//;
const isLate = (p: string): boolean => (p.startsWith('src/content/') && !EARLY_CONTENT.test(p)) || (p.startsWith('src/systems/') && !EARLY_SYSTEMS.test(p));

interface Info { importers: readonly string[] }
type Ctx = { getModuleInfo(id: string): Info | null };

/** True when `id` matches `test` and every module that statically imports it (transitively) does too. */
function onlyReachedVia(id: string, ctx: Ctx, test: (p: string) => boolean, memo: Map<string, boolean>, depth = 0): boolean {
  const hit = memo.get(id);
  if (hit !== undefined) return hit;
  const p = rel(id);
  if (!p || !test(p) || depth > 40) return false;
  memo.set(id, true); // cycles: assume yes until disproved
  const ok = (ctx.getModuleInfo(id)?.importers ?? []).every((imp) => onlyReachedVia(imp, ctx, test, memo, depth + 1));
  memo.set(id, ok);
  return ok;
}

/**
 * Production chunks (ARCHITECTURE §2). The loaders keep their lazy `import.meta.glob`s (dev: one module per request,
 * a broken file is reported and skipped), but the build puts each area into ONE chunk, so a cold start is a handful of
 * requests instead of ~440:
 *   engine        providers + the engine/net/art runtime they pull in          title
 *   systems       the title's systems (players, menu, title)                    title
 *   content       the registries providers read (audio, terrain, objects)       title
 *   systems-late  every other system                                            right after the title is interactive
 *   content-late  every other registry (dialogue, cutscenes, maps, items ...)   right after the title is interactive
 *   art-fallback  *.art.ts sprite sources                                       only for a live atlas bake
 * A module statically imported from title-phase code never goes to a late chunk (that would pull it into the boot).
 * `strictExecutionOrder` keeps module evaluation lazy and ordered inside merged chunks.
 */
function chunkName(id: string, ctx: Ctx, memo: { late: Map<string, boolean>; art: Map<string, boolean> }): string | null {
  const p = rel(id);
  if (!p) return null;
  if (p.endsWith('.art.ts')) return onlyReachedVia(id, ctx, (q) => q.endsWith('.art.ts'), memo.art) ? 'art-fallback' : 'engine';
  const late = isLate(p) && onlyReachedVia(id, ctx, isLate, memo.late);
  if (p.startsWith('src/content/')) return late ? 'content-late' : 'content';
  if (p.startsWith('src/systems/')) return late ? 'systems-late' : 'systems';
  if (/^src\/(engine|net|art)\//.test(p)) return 'engine';
  return null;
}

export default defineConfig(() => {
  const memo = { late: new Map<string, boolean>(), art: new Map<string, boolean>() };
  return {
    base: process.env.BASE ?? '/',
    plugins: [relayPlugin()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: { host: true },
    build: {
      target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 4000,
      rolldownOptions: {
        output: {
          strictExecutionOrder: true,
          codeSplitting: {
            includeDependenciesRecursively: false,
            groups: [{ debugName: 'areas', name: (id: string, ctx: Ctx) => chunkName(id, ctx, memo) }],
          },
        },
      },
    },
    test: { environment: 'node', include: ['src/**/*.test.ts', 'tests/**/*.test.ts', 'server/**/*.test.ts'] },
  };
});
