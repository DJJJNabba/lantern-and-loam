# Art kit (`@/art/kit`)

Pure-TypeScript pixel-art toolkit (Node + browser, no DOM). Produces `SpriteSource`s for `*.art.ts` modules, packs
atlases, renders previews. How to *use* it well: `src/art/README.md` (the handbook). Owner: art lead (artkit).

## Palette (`@/art/palette`, re-exported here)
`pal('grass.3')` → index · `ramp('grass')` → indices dark→light · `shade(i, ±n)` moves along i's ramp (clamped) ·
`darkest(i)` · `rampOf(i)` · `nameOf(i)` · `palette` (PaletteData: base + rows) · `rowIndex('season.autumn')` ·
`dyeRow(id, colors)` / `RowBuilder` to make extra rows. Reserved: 0 transparent, 1 `white`, 2 `ink.0`.
Rows: `base`, `season.*`, `windows.lit` (glass→amber), `tier.*` (tool→metal), `wet` (earth darker), `dye.*` (cloth).

## Drawing
- `PixelCanvas(w, h)`: `set/get/px`, `rect/strokeRect/hline/vline/line/ellipse/circle/polygon/floodFill`,
  `paintMask(mask, ink | (x,y)=>ink)`, `blit(src, x, y, { flipX, flipY, mask, onlyOpaque, remap })`, `sub`, `clone`,
  `flipped`, `mirrorX`, `mask(pred?)`, `map`, `replace`, `within(mask, fn)` (clip), `toImage()`. Inks are indices or
  names. Shapes use continuous coords (pixel centre test): `ellipse(8, 8, 8, 8)` fills a 16 px disc symmetrically.
- `Mask`: `ellipse/rect/fromFn`, `addEllipse/addRect/addPolygon`, `union/intersect/subtract/invert`, `grow/shrink/edge`,
  `shift/flipX`, `distance()` (chamfer), `bounds`, `each`.
- `ascii(rows, legend)` → canvas. `.`/space transparent; errors give row/col.

## Shading (light = `KEY_LIGHT`, upper-left, towards viewer)
`shadeBlob(c, mask, { ramp, from?, to?, ambient?, bias?, contrast?, dither?, rim?, ao?, flat? })` ellipsoid normals ·
`shadeSphere` · `shadeCylinder(c, x, y, w, h, opts)` · `shadeRelief` (distance-field; soft forms only) ·
`shadeFlat(c, mask, normal, opts)` · `shadeFn(c, mask, value(x,y), opts)` (custom) · `box3q(c, x, y, w, top, front,
{ ramp })` ¾ block · `rimLight` · `ambientOcclusion(c, mask, rows)` · `ditherBlend(c, mask, a, b, t)` ·
`shift(c, mask, ±steps)` · `quantize`, `lightValue` building blocks.

## Textures (seeded, tile when `wrap`; region via `x,y,w,h`, clip via `mask`)
`grass` (flat base + tuft clusters; `tufts`, `margin`, `flowers`) · `soil` · `stoneWall` (`size`, `aspect`, `gap`,
`mortar`, `moss`, `steps`, `period`) · `cobbles` · `planks` (`board`, `dir`, `joints`) · `woodGrain` · `roofTiles`
(`style: 'slate' | 'channel'`) · `thatch` · `leafCluster(c, x, y, r, { level, stretch })` · `canopy(c, shape,
{ ramp, clump, spacing, bias })` · `leafShape(c, ax, ay, bx, by, width)` · `waterSurface({ frame, frames })` ·
`fabric` · `paperFibre` · `noiseFill` · `stamp` + `GRASS_TUFTS` · `scatter`. Noise: `rng(seed)`, `hash3`,
`valueNoise`, `fbm`, `worley` (all with `period` for seamless tiles), `bayer4`.

## Passes
`outline(c, { color?, diagonal?, inside?, lit?, mask? })` coloured outline (darkest step of the neighbour's ramp;
`ink.1` for pale ramps) · `contactLine(c, mask, other)` interior line where forms overlap · `glint(c, x, y)` /
`autoGlint` · `remap(c, { leaf: 'autumn' } | fn)` · `cleanup(c)` orphan pixels · `colorsUsed(c)`.

## Definitions → `SpriteSource`
```ts
sprite({ id, w, h, anchor?: 'bc'|'tl'|'c'|[x,y], meta?, outline?, draw(c) })          // default anchor bottom-centre
sheet({ id, w, h, frames, anims?, anchor?, meta?, outline?, draw(c, frame) })
asciiSprite({ id, rows | frames, legend, anchor?, meta?, anims?, outline?, post? })
icon({ id, draw(c) })                                   // 16x16, top-left, outlined
tileset({ id, fill(c, v), variants?, edge?: { amp, scale, seed, top, bottom, side, lip, connect } })   // dual grid
wallSet({ id, rows?, mids?, draw(c, { left, right, period }) })   // frames row*cols+col, cols left,mid0..,right,single
connects({ id, w?, h?, draw(c, { n, e, s, w, mask }) })  // N=1 E=2 S=4 W=8
seasonId('tree.oak', 'winter')                           // 'tree.oak@winter'
```
Ids are checked (`dotted.lowercase[@season]`). Meta conventions: `seasonal`, `sway`, `shadow`, `slice` (UI),
`autotile: 'dual'`, `variants`, `wall`, `connects`, `light` (suggested LightCmd), `windows`.

## Atlas + previews
`bakeAtlas(baked, palette, { maxPage?, onWarn? })` → `AtlasData` (shelf packing, ≤ 2048² pages, 1 px padding,
identical frames deduped, `debug.missing` checker placeholder always present). `bakeAll(sources, onError)`.
RGBA helpers for tools/tests: `rgbaImage`, `blitIndexed(img, frame, x, y, { scale, row, ambient })`, `darken(img,
NIGHT, lights)`, `bloom`, `litColor`; label font `forEachLabelPixel`, `labelWidth`.

## Verify
`npx vitest run src/art src/engine/sprites` · `npx vite-node tools/art-preview.ts -- ref. --out .scratch/x.png`
