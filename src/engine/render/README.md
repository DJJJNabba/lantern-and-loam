# engine/render — WebGL2 renderer

Implements `IRenderer` (`src/core/render.ts`): crisp palette-indexed pixel art under smooth, living light.
Zero dependencies. The provider (`provider.ts`, order 10) creates it on `<canvas id="game">` and sets `game.renderer`.

## Public API

```ts
import { Renderer } from '@/engine/render';            // standalone use (dev pages, tools)
const r = new Renderer(canvas, { quality: { auto: false }, touch: null });
r.setAtlas(atlas);                                       // AtlasData from the sprite store / art kit (re-callable)
r.begin(camera, atmosphere);                             // every frame
r.sprite({ sprite: 'tree.oak', x, y, shadow: 'cast' });  // layer defaults to 'sorted' (stable y-sort by sortY ?? y)
r.light({ x, y: y - 22, radius: 64, color: [1, .7, .35], flicker: .5 });
r.overlay({ sprite: 'fx.rain', x: sx, y: sy });          // screen space, world virtual px, after lighting
r.end();                                                 // renders the world, flushes queued UI
r.ui.nine('ui.panel', 20, 20, 200, 120); r.ui.rect(...); // UI virtual px, unlit, crisp; pushClip/popClip nest
r.present?.();                                           // optional: flush UI now (else a microtask does it)
```

Contract additions (optional): `present()`, `setTouch()`, `missing()`, `destroy()`, `RenderQuality.auto`, `stats.*`.

- **Never crashes on bad input**: unknown sprite ids draw a magenta checker (listed by `missing()`), bad frame
  indices fall back to frame 0, NaN positions are dropped, unknown palette rows resolve to row 0 (base).
- **Seasonal sprites** (`meta.seasonal`, no explicit `pal`) use `seasonRow` -> `seasonRowNext` by `seasonMix`, and
  prefer an `<id>@<season>` variant when the atlas has one. Non-seasonal sprites without `pal` get the
  `windows.lit` row blended in by `windowGlow` (only indices that differ from base change).
- `meta.sway` / `meta.shadow` default `SpriteCmd.sway` / `shadow`; `SpriteCmd.z` lifts a sprite (shadow stays down).
- Coordinates: `screenToWorld(clientX, clientY)`, `screenToUi`, `worldToUi` (use the last `begin()` camera).

## Pipeline (per frame)

World passes render into low-res targets (device px / world scale, +4 px margin), MRT `albedo`, `unlit`, `glow`, `aux`.

| Step | What |
|---|---|
| water layer | water shader: whole-pixel ripple distortion, shallow tint, shimmer bands, writes aux.r |
| ground | normal sprites |
| water resolve | fullscreen low-res: distance-to-shore -> depth tint, animated foam + lapping wave lines, rain rings |
| detail | decals drawn over resolved water |
| shadows | R8 mask, MAX-blended: `cast` = silhouette sheared along `sunDir × shadowLength` from the feet, 3×3 soft, fades with height; `blob` = soft ellipse; layer `shadow` sprites = plain silhouettes. Then albedo is lerped towards a cool shade by the mask. Only ground/detail are shadowed. |
| sorted, overhead, fx | one instanced draw (sorted + overhead are stable-sorted) |
| glow | additive (`ONE, ONE`) into all three colour targets: visible regardless of light, feeds bloom |
| lights | instanced quads into `light` (smooth `(1-r²)²`) and `halo` (wide falloff) targets, RGBA16F when available |
| bloom | dual-Kawase down ×3 / up ×2 from `glow` |
| composite | device res (phones: reduced + blit, see Performance): `albedo × (ambient·clouds + lights) + unlit × max(0, 1 - light)`, water glints/sky/reflections, fog, bloom, grade, vignette, lightning, dither |
| overlay, UI | flat shader straight to the canvas at world / UI integer scale |

Pixel art is sampled with `texelFetch`/NEAREST; light, halo, bloom and noise are LINEAR. The camera offset is
quantised to device pixels, so every world pixel is exactly `scale` device px wide and scrolling is still smooth.

## How atmosphere values affect the image
Composite (wave 5): point light gets a soft knee (`lp/(1+0.45·max(lp−0.6,0))`) and the total light a shoulder
above 1 (stacked lamps never clip plaster/snow to white); halos are tone-mapped (`h/(1+h)`); fog brightness follows
ambient LUMINANCE (fogColor alone sets the hue) and thins where lanterns light a surface; lamp gain ramps over
`smoothstep(0.5, 1.05, ambient)`. `renderer.ambientFloor` (0..0.6) or `atm.ambientFloor` = minimum light (caves).

| Field | Effect |
|---|---|
| `ambient` | multiplies albedo; point lights are attenuated by day (`1 - 0.5·smoothstep(.6, 1, lum)`) |
| `sunDir`, `shadowLength`, `shadowAlpha` | cast shadow direction / length (× sprite height) / strength; blobs keep a minimum strength; when alpha ≈ 0 casts become blobs |
| `tint`, `saturation`, `contrast` | colour grade after lighting (contrast pivots at 0.5) |
| `fogDensity`, `fogColor`, `fogDrift` | domain-warped drifting fog lit by ambient + halos; light radii grow (+30 %) and halos widen as density rises; emissive pixels punch through |
| `cloudShadow`, `cloudDrift` | drifting noise darkening of the ambient term only |
| `wind`, `gust` | vertex sway of sprites with `sway` (anchor fixed, top moves; gust waves travel across x) |
| `bloom`, `vignette`, `flash` | bloom strength, edge darkening, lightning wash |
| `waterShallow`, `waterDeep`, `waterSparkle`, `rain` | water tint by distance to shore, twinkling glints (+ light reflections), rain rings |
| `fogColor` × long `shadowLength` | dawn/dusk sky colour lies on still water in soft bands (`skyReflection`, faded by rain/wind) |
| `windowGlow` | blends the `windows.lit` palette row into non-seasonal sprites |
| `indoor` | no fog/clouds; cast shadows become short soft contact shadows |

## Performance

- One instance upload per frame (28 floats / sprite, no per-sprite allocations); ~11–15 draw calls for any sprite
  count (ranges drawn by re-pointing attributes). Atlas pages: one `TEXTURE_2D_ARRAY` (RG8: index, alpha).
- **Reduced composite (phones, wave 6)**: when `devicePixelRatio > compositeCap` (2) on auto/low quality, lighting,
  fog, bloom and grade are composited at m = ⌊S·2/dpr⌋ sub-pixels per world pixel (iPhone 14: 3 instead of 5, i.e.
  1.8× instead of 3× CSS px, 36 % of the pixels) and `COMPOSITE_BLIT_FS` scales that to the canvas, sampling each
  world pixel's m×m block bilinearly CLAMPED inside the block: pixel-art edges stay exactly S device px apart (integer
  scale), light stays smooth, nothing bleeds across pixels; dither is added at device res. Screenshot diff vs direct:
  mean 0.4/255, no seams. `reduceComposite` (false on high), `stats.res` = {devW, devH, tw, th, scale, m}.
  Swiftshader (weak-GPU stand-in) kettlewick: composite 72.6 ms → 17.3 + 9.0 blit; frame 108 → 67 ms on low.
- Composite fetches are skipped when their input is zero (no lights: light/halo; bloom off; fog/clouds 0).
- **Quality** (`setQualityMode('auto'|'low'|'high')`, settings `gfx.quality`; `?quality=low|high` forces): low = no
  bloom / fog / cloud passes and no cast shadows. Auto: a ~1 s benchmark (`benchmark()`, run at construction and on
  every `game:ready`) picks the start level from the median frame interval (> 26 ms → 1, > 52 ms → 2); then
  `quality.ts`: > 26 ms for 3 s → one level down, < 18.5 ms for 5 s → one up, relapse doubles the wait. Frames the
  loop throttles on purpose (`isIdle`, wired to `kernel.loop.idling` by the provider) are ignored.
- **Boot cost**: programs are submitted at construction and checked on first use (`Pipeline.finish`; compiles in
  parallel with the atlas download, KHR_parallel_shader_compile); the atlas is repacked into the texture array ON THE
  GPU (`setAtlasPages`: R8 index/alpha planes → RG8 layer via `ATLAS_REPACK_FS`; CPU `buildAtlasLayers` is the
  fallback); only MRT/float FBOs are completeness-checked. Boot main-thread work in render: ~470 → ~165 ms (1×).
- **GPU timing**: `renderer.gpuTiming = true` (or `?gputime=1`) fills `stats.gpu` with per-pass ms (EMA): world,
  shadows, lights, bloom, composite, blit, overlay, ui (EXT_disjoint_timer_query_webgl2; adds sync overhead).
- **Atlas memory**: short / runtime pages and the built-in block are shelf-packed into shared layers
  (`planAtlasLayers().map` = [layer, x, y] per page). `renderer.memory()` = { atlas, atlasLayers, targets, total }.
- **Light budget** (`lights.ts`, `lightBudget` = 64): lights closer than 35 % of their radius merge, then the nearest
  to the view centre win; the last 8 fade by rank. **Paddies**: `terrain.paddy*` / `meta.wet` ground reflects (F_WET).
  Sprites, shadows and lights outside the (margin-padded) view are culled on the CPU.

## Scale policy

`setScale('auto','auto')` follows ARCHITECTURE §5 (`scale.ts`); size/DPR/orientation changes are detected every `begin()`;
context loss/restore rebuilds everything and re-uploads the atlas incl. runtime pages. `setTouch(true)` = `?touch=1`.

## Adding a pass

1. GLSL in `shaders-post.ts` (`FULLSCREEN_VS`; `vUv.y = 1` = top); start it in `Pipeline` (`P(...)`); targets in
   `WorldTargets.ensure`. 2. Draw it in `Renderer.render()` at the right point; never read a texture attached to the bound framebuffer.
3. Gate it behind a `quality` flag if it is optional, and keep the world-resolution full-screen pass count ≤ 4.

## Verify

```
npx vitest run src/engine/render
npm run shot -- --page /dev/render/index.html --params "scene=night" --out .scratch/renderer/night.png
npm run shot -- --page /dev/render/index.html --params "scene=stress" --wait 5000 --eval "window.__stress" --out .scratch/renderer/stress.png
npx tsx tools/smoke/perf.ts --dist <build> --part scenes --rates 1,4,6 [--gpu swiftshader] [--gputime]   # phone fps
```
Scenes: `day golden dusk night mist rain water seasons ui stress`; `off=fog,bloom`, `set=flash:0.7`, `touch=1`.
