# Sprites provider (`src/engine/sprites`)

Installs `game.sprites` (`ISpriteStore`, see `src/core/art.ts`). Owner: bootperf (was artkit).

## Where the atlas comes from (provider `sprites`, order 20)
1. **Prebaked** - `public/atlas/` (served at `<base>atlas/`), written by `npx vite-node tools/bake-atlas.ts`
   (`npm run bake`). Used when it matches the art in this build:
   - dev: `manifest.hash` == content hash of the art sources (`art-sources.ts`: `src/art/**`, `core/art.ts`, the
     content/font files art imports, `atlas-format.ts`), read with an eager `?raw` glob that only exists in dev;
   - production: same art module list (the build script bakes first, so the hash cannot drift).
2. **IndexedDB cache** (`atlas-cache.ts`) - the last live bake, keyed by the art hash (prod: build URL).
3. **Live bake** (`live-bake.ts`) - the sprite list is sharded over `min(4, cores-1)` Web Workers
   (`bake.worker.ts`), merged back in order and packed on the main thread; if workers fail, it bakes on the main
   thread in ~12 ms slices. The result is written to the cache, so the second load is instant.

So artists editing `*.art.ts` see changes on reload (hash mismatch -> live bake), and everyone else boots from the
prebaked atlas. **Load path (wave 6)**: the download (manifest, then every page in production) starts when
`provider.ts` is EVALUATED (`prefetchAtlas()`; boot imports providers while content loads), and the cache / live-bake
code (IndexedDB, art kit, workers, the `*.art.ts` modules = chunk `art-fallback`) is `import()`ed only when the
prebaked atlas cannot be used. The renderer uploads pages with a GPU repack (no CPU RG8 interleave). Progress is reported to the boot screen as stage `'atlas'` (`src/engine/boot-screen`).
URL param `atlas=live` (skip 1+2), `atlas=bake` (skip 1: what a stale checkout sees), `atlas=nocache` (skip 2).
`window.__atlasSource` = `prebaked | cache | live-worker | live-main`; `performance` measure `sprites:<source>`.

A module that fails to load, a non-array default export, or a sprite whose `bake()` throws is pushed to
`window.__errors` (`{ source: 'art:<path>[:<id>]', message, stack }`) and skipped (live bake; the bake tool prints
them). `bakeAtlas` (art kit): <= 2048^2 indexed pages, 1 px padding, duplicate ids: first wins.

## Prebaked format (`atlas-format.ts`, `ATLAS_FORMAT = 1`)
`manifest.json`: `{ format, hash, modules, pages: [{ file, w, h, alpha, bytes }], sprites: [{ id, w, h, ax, ay,
f: [page,x,y,...], meta?, anims? }], palette: { size, rgba, emissive, names, rows } (typed arrays base64), stats }`.
Pages `p<i>-<hash>.bin`: 16-byte header (`'LLP1'`, w, h, flags) + zlib of `idx` then `alpha XOR (idx?255:0)`;
browsers inflate with `DecompressionStream('deflate')`. Page files carry the hash, so they can be cached forever;
the manifest is fetched with `cache: 'no-cache'`. Bump `ATLAS_FORMAT` when the layout changes (it salts the hash).

## Store API
```ts
game.sprites.frame('tree.oak', 0, 'winter')   // tries 'tree.oak@winter' first, then 'tree.oak'
game.sprites.frames('terrain.grass')          // all frames (dual-grid: variant*16 + mask)
game.sprites.animFrame('char.ilka', 'walk.down', t)   // loops unless anim.loop === false (§9 names: '<anim>.<dir>')
game.sprites.has(id) / anim(id, name) / missing()     // missing() = ids requested but absent (sorted)
```
Unknown ids never throw: they resolve to the `debug.missing` magenta/ink checker frame and are logged once
(`game.debug.log('sprites', ...)`). Frame index out of range wraps.

## Runtime sprites (added by art-characters)
`SpriteStore.add(baked: BakedSprite[])` registers sprites after boot (player avatars, co-op guests): all runtime sprites
are re-packed into their own pages appended after the boot pages, `store.atlas` is replaced and `store.onAtlas(atlas)`
fires (the provider wires it to `renderer.setAtlas`). Same id = replace (runtime ids may override boot ids).
`store.remove(ids)` drops runtime sprites. Works identically on a prebaked atlas (uses the manifest palette).
Use `registerPlayerSprite(game, playerId, look)` / `canAddSprites(game.sprites)` from `src/art/characters/register.ts`.

## Exports for tools/tests
`buildStore(loaders, log?)` (main-thread bake of any `{ path: () => import(...) }` map, async) · `loadAtlas(loaders,
{ mode, onProgress, log, prefetched })` (the provider's decision, fetch-based) · `prefetchAtlas()` · `fetchPages(m)` · `reportError` · `SpriteStore` · `bake-core.ts`
(`loadSources`, `bakeItems` with `shard`/`sliceMs`/`onProgress`, `mergeBaked`) · `atlas-format.ts` (`toManifest`,
`fromManifest`, `encodePage`, `decodePage`) · `art-sources.ts` (`artHash()`, Vite/vite-node only).

## Verify
```
npx vitest run src/engine/sprites            # format round-trip, hash invalidation, prebaked-vs-live decision,
                                             # and public/atlas == live bake of current art (skipped when stale)
npx vite-node tools/bake-atlas.ts -- --check # exit 1 when public/atlas is stale
npm run shot -- --out .scratch/x.png --eval "({src: window.__atlasSource, m: performance.getEntriesByType('measure').map(m => m.name + ' ' + m.duration)})"
```
Not done: hot reload of single art modules (reload the page; the cache makes the re-bake cheap only when nothing
changed). Memory: pages are ~2048x2040 RG8; the renderer pads every layer to the tallest page (see GAPS in report).
