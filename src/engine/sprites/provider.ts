/**
 * Sprites provider (order 20): installs `game.sprites` and uploads the atlas to the renderer. Atlas sources, in order:
 *   1. prebaked  - public/atlas/ written by tools/bake-atlas.ts, used when it matches the art in this build
 *                  (dev: content hash of the art sources; prod: same art module list - `npm run build` bakes first)
 *   2. cache     - IndexedDB copy of the last live bake with the same key (dev: art hash)
 *   3. live bake - Web Workers (or main-thread slices) bake every `src/art/**\/*.art.ts`; result is cached
 * URL param `atlas=live` forces 3 (no cache read), `atlas=bake` skips 1 (what a stale checkout sees: cache, then
 * live bake), `atlas=nocache` skips 2. A module or sprite that fails is logged to
 * `window.__errors` and skipped; it never takes the game down. Progress goes to the boot screen (stage 'atlas').
 *
 * Load time: the prebaked download starts when this module is EVALUATED (boot imports the providers while content
 * loads), and the bake / cache code (art kit, workers, IndexedDB) is imported only when the prebaked atlas cannot be
 * used, so it stays off the critical path.
 */
import { defineProvider, type Game, type Mutable } from '@/core/game';
import type { AtlasData } from '@/core/art';
import { bootScreen } from '@/engine/boot-screen';
import type { ErrorRecord, Loader } from './bake-core';
import { fetchManifest, fetchPages, loadPrebaked, sameModules } from './prebaked';
import type { AtlasManifest } from './atlas-format';
import { SpriteStore } from './store';

export type AtlasSource = 'prebaked' | 'cache' | 'live-worker' | 'live-main';

/** Every art module of this build (lazy: fetched only by a live bake). */
const ART = import.meta.glob('/src/art/**/*.art.ts') as Record<string, Loader>;

/** Push an error record onto window.__errors (created if absent). */
export function reportError(source: string, error: unknown): void {
  const g = globalThis as unknown as { __errors?: unknown[] };
  (g.__errors ??= []).push({ source, message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
}

function pushRecords(errors: readonly ErrorRecord[]): void {
  const g = globalThis as unknown as { __errors?: unknown[] };
  for (const e of errors) (g.__errors ??= []).push(e);
}

/** Load modules, bake sprites, pack the atlas on the calling thread (tests, tools). */
export async function buildStore(loaders: Record<string, Loader>, log: (...a: unknown[]) => void = () => {}): Promise<SpriteStore> {
  const [{ bakeItems, loadSources, mergeBaked }, { bakeAtlas }, { palette }] = await Promise.all([
    import('./bake-core'), import('@/art/kit/atlas'), import('@/art/palette'),
  ]);
  const errors: ErrorRecord[] = [];
  const items = await loadSources(loaders, errors);
  const baked = mergeBaked([await bakeItems(items, { sliceMs: 0 }, errors)]);
  pushRecords(errors);
  for (const e of errors) log(`art failed: ${e.source}`, e.message);
  const atlas = bakeAtlas(baked, palette, { onWarn: (m) => log(m) });
  log(`atlas: ${atlas.sprites.size} sprites, ${atlas.pages.length} page(s) ${atlas.pages.map((p) => `${p.w}x${p.h}`).join(', ')}`);
  return new SpriteStore(atlas, (id) => log(`missing sprite: ${id}`));
}

/** A prebaked download already in flight (see `prefetchAtlas`). */
export interface AtlasPrefetch { manifest: Promise<AtlasManifest | null>; pages: Promise<Promise<Uint8Array>[] | null> }

/**
 * Start downloading the prebaked atlas now (manifest, then - in production, when it matches this build's art module
 * list - every page). Returns null when not in a browser or when `atlas=live|bake` asks for a bake.
 */
export function prefetchAtlas(loaders: Record<string, Loader> = ART): AtlasPrefetch | null {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
  let mode: string | null = null;
  try { mode = new URLSearchParams(location.search).get('atlas'); } catch { /* no location */ }
  if (mode === 'live' || mode === 'bake') return null;
  const manifest = fetchManifest();
  const modules = Object.keys(loaders).sort();
  const pages = manifest.then((m) => (m && import.meta.env.PROD && sameModules(m.modules, modules)
    ? fetchPages(m).map((p) => { p.catch(() => { /* surfaced by loadPrebaked */ }); return p; }) : null));
  return { manifest, pages };
}

const early = prefetchAtlas();

export interface LoadAtlasOpts {
  log?: (...a: unknown[]) => void;
  /** `atlas` URL param: 'live' | 'bake' | 'nocache' | undefined. */
  mode?: string;
  onProgress?: (f: number) => void;
  /** Downloads started earlier by prefetchAtlas(). */
  prefetched?: AtlasPrefetch | null;
}

/** Resolve the atlas for this build (prebaked -> IndexedDB cache -> live bake). Browser only. */
export async function loadAtlas(loaders: Record<string, Loader>, o: LoadAtlasOpts = {}): Promise<{ atlas: AtlasData; source: AtlasSource }> {
  const log = o.log ?? (() => {});
  const progress = o.onProgress ?? (() => {});
  const modules = Object.keys(loaders).sort();
  let want: string | null = null;
  if (import.meta.env.DEV) {
    try { want = (await import('./art-sources')).artHash(); } catch (e) { log('art hash unavailable', e); }
  }
  progress(0.04);
  if (o.mode !== 'live' && o.mode !== 'bake') {
    const m = await (o.prefetched?.manifest ?? fetchManifest());
    const fresh = !!m && (import.meta.env.DEV ? m.hash === want : sameModules(m.modules, modules));
    if (m && fresh) {
      try {
        const bytes = (await o.prefetched?.pages) ?? undefined;
        const atlas = await loadPrebaked(m, (f) => progress(0.05 + 0.9 * f), bytes);
        return { atlas, source: 'prebaked' };
      } catch (e) { log('prebaked atlas failed to load, baking live', e); }
    } else if (m) log(`prebaked atlas is stale (atlas ${m.hash}, art ${want ?? 'module list changed'}): baking live - run \`npm run bake\``);
    else log('no prebaked atlas (public/atlas/manifest.json): baking live - run `npm run bake`');
  }
  // Fallback: everything below is fetched on demand (IndexedDB cache, art kit, bake workers, the art modules).
  const { cacheGet, cachePut } = await import('./atlas-cache');
  const key = want ?? `build:${import.meta.url}:${modules.length}`;
  if (o.mode !== 'live' && o.mode !== 'nocache') {
    const cached = await cacheGet(key);
    if (cached) { progress(1); return { atlas: cached, source: 'cache' }; }
  }
  const { liveBake } = await import('./live-bake');
  const r = await liveBake(loaders, { log, onProgress: (f) => progress(0.05 + 0.95 * f) });
  pushRecords(r.errors);
  for (const e of r.errors) log(`art failed: ${e.source}`, e.message);
  void cachePut(key, r.atlas, modules).then((ok) => log(ok ? `atlas cached (${key})` : 'atlas cache unavailable'));
  return { atlas: r.atlas, source: r.via === 'worker' ? 'live-worker' : 'live-main' };
}

export default defineProvider({
  id: 'sprites',
  order: 20,
  async create(game: Mutable<Game>) {
    const log = (...a: unknown[]): void => { try { game.debug?.log('sprites', ...a); } catch { /* debug not ready */ } };
    const t0 = performance.now();
    bootScreen.progress('atlas', 0.01);
    const mode = game.debug?.params?.atlas;
    const { atlas, source } = await loadAtlas(ART, {
      log, mode, onProgress: (f) => bootScreen.progress('atlas', f), prefetched: mode === 'nocache' || !mode ? early : null,
    });
    const ms = performance.now() - t0;
    try { performance.measure(`sprites:${source}`, { start: t0, duration: ms }); } catch { /* old browsers */ }
    (globalThis as { __atlasSource?: string }).__atlasSource = source;
    log(`atlas (${source}, ${ms.toFixed(0)} ms): ${atlas.sprites.size} sprites, ${atlas.pages.length} page(s) ${atlas.pages.map((p) => `${p.w}x${p.h}`).join(', ')}`);
    const store = new SpriteStore(atlas, (id) => log(`missing sprite: ${id}`));
    game.sprites = store;
    // runtime sprites (player avatars) re-upload the atlas
    store.onAtlas = (a) => { try { game.renderer?.setAtlas(a); } catch (e) { reportError('sprites:setAtlas', e); } };
    if (game.renderer) game.renderer.setAtlas(store.atlas);
    bootScreen.progress('atlas', 1);
  },
});
