# Art handbook — how to draw Lantern & Loam

Everything you draw is **code** that paints palette indices with the kit (`@/art/kit`), lives in a `*.art.ts` file
under `src/art/<domain>/`, and default-exports `SpriteSource[]`. The sprite store bakes them into the atlas at boot.
Read `docs/ART_BIBLE.md` first, then look at `reference/preview/*.png` — **the golden set you must match** — and read
the code in `reference/*.art.ts` (each file is a worked, commented example). Kit API: `kit/README.md`.

## Preview loop (do it at least 3 times per sprite)
```
npx vite-node tools/art-preview.ts -- obj.lantern --out .scratch/<you>/a.png --scale 6 --bg grass
  --anim  all frames   --night  dark ambient + bloom   --row season.winter | windows.lit | tier.silver | dye.indigo
  --bg grass|dirt|dark|checker|paper   --palette  swatch sheet of every ramp and row
npx vite-node src/art/reference/mock-scene.ts -- day|night [season=autumn]   # the reference scene
```
Then **open the PNG and look**. Squint: silhouette first. Compare against `reference/preview/reference-sheet.png`.
Broken modules are skipped with a warning, so a neighbour's bug never blocks your preview.

## 10-minute tutorial
**1 · ASCII sprite** — best for icons, faces, small crisp things (facets, glints):
```ts
import { asciiSprite } from '@/art/kit';
export default [asciiSprite({ id: 'item.plum', anchor: 'tl', outline: true,   // outline = coloured, auto
  legend: { a: 'plum.4', b: 'plum.3', c: 'plum.2', d: 'plum.1', l: 'leaf.3', s: 'wood.1' },
  rows: `
    ................
    .......sl.......
    ......abbc......
    .....abbbcd.....
    .....bbbccd.....
    ......bccd......
  ` })];
```
**2 · Procedural prop** — draw shapes, shade them, finish with an outline (`reference/props.art.ts`):
```ts
sprite({ id: 'obj.jar', w: 16, h: 18, draw(c) {
  const body = new Mask(16, 18).addEllipse(8, 11, 5.5, 5);
  shadeBlob(c, body, { ramp: 'clay' });           // light from the upper-left, quantised onto the ramp
  box3q(c, 5, 3, 6, 1, 2, { ramp: 'clay' });      // ¾ block: lit top face + front face
  glint(c, 5, 8);  outline(c);                    // one glint, then the coloured outline (leave a 1 px margin)
} })
```
**3 · Seasonal tree** — paint the interior dark, then `canopy()` fills a lobed mask with leaf clumps whose light
level comes from the whole form (`reference/nature.art.ts`). Mark `meta: { seasonal: true }`: the `season.*` palette
rows recolour `grass/leaf/moss/bamboo` for free (autumn is just a row!). Add `id@winter` (bare + snow) and optional
`id@spring` sprites; the store picks them automatically.
**4 · Dual-grid terrain** — `tileset({ id, variants, fill(c, v), edge })` makes 16 corner-mask frames per variant
(frame = variant*16 + mask, TL=1 TR=2 BL=4 BR=8). `fill` must tile: keep details ≥ 2 px from the border (generators
take `margin`). `edge.top` = lit lip on north edges, `edge.bottom` = dark rim on south edges, `edge.lip` = colours
*below* a south edge (turf/bank thickness — the ¾ cue). Seams between neighbours are guaranteed by the kit.
Walls/terraces: `wallSet` (cols `left, mid0..n, right, single`; pick mid `tx % mids`). Fences/flumes: `connects`.

## Style rules (with lessons from the reference iterations)
1. **Palette only.** Names like `'grass.3'`; never RGB. Need a colour? Ask the art lead to extend a ramp.
2. **Light from the upper-left.** Lit top-left, shade bottom-right. Never bake cast shadows (`meta.shadow` instead).
   Never mirror a finished shaded sprite for the other facing: mirror the *geometry*, then shade (`character.art.ts`).
3. **¾ view = tops are lit, south faces are darker.** Walls, rocks and boxes read through a bright top face over a
   darker front face (`box3q`, `reference/nature.art.ts` rock). Distance-field "pillow" shading reads as a blob — the
   first rock looked like a grey helmet until it got a top face and a south face.
4. **Clusters, not noise.** Every texture detail is a deliberate 3–6 px cluster (tuft, clod, pebble, clump). The first
   grass (`preview/lesson-terrain-before.png`) used per-tile noise blotches: the 16 px grid showed everywhere. Now the
   base is flat and tufts come in small groups — calm, and it tiles invisibly.
5. **Canopies are lit forms made of clumps.** First trees (`lesson-trees-before.png`): smooth dithered pillow, plates
   on the cedar. After (`lesson-trees-after.png`): each clump has a base step from the whole canopy's light, a lit
   crescent and a dark lower rim. The lightest step is reserved for crescents and a few tips — when clump bodies used
   it, the canopy went lime and washed out.
6. **3–4 tones per material, hue-shifted ramps.** Dither only for big soft gradients, inside a narrow band.
7. **Outlines are coloured** (`outline()` picks the darkest step of the neighbouring ramp; `ink.1` for pale ramps). Props,
   items and characters get a silhouette outline; **terrain never does**; interior lines only where forms overlap
   (`contactLine`). Don't outline 1 px twigs (it turned the winter crown into blobs) — restrict with `mask`.
8. **Emissive = light sources only** (`amber`, `ember`, `spirit`, `firefly`). Ship lit and unlit frames; check `--night`.
   Window glass uses the `glass` ramp so the `windows.lit` row lights it at dusk.
9. **Recolour through rows**: tool heads in `tool` (→ `tier.*`), dyeable clothes in `cloth` (→ `dye.*`), soil in
   `earth` (→ `wet`).
10. **Original designs only.** Invent shapes and motifs (the paper lantern's ring-and-dot crest, the upturned stone
    roof); never trace or imitate another game's sprites.

## Sizes and anchors (bible §4)
Tiles/icons/UI: top-left (`anchor: 'tl'`, `icon()` does it). World sprites: bottom-centre (default). Icons 16×16 drawn
in 14×14. Characters 24×32 (body ~14×26, 12 px head). Trees 48–64 wide. Leave 1 px for the outline.
Ids: `terrain.*`, `obj.*`, `tree.*`, `crop.*`, `item.*`, `char.*`, `ui.*`, `fx.*`… dotted lowercase, `@season` suffix.

## Checklist before you report
- [ ] Rendered a contact sheet and looked at it at least 3 times; fixed what read badly (write down what you changed).
- [ ] Side by side with `reference/preview/reference-sheet.png`: same scale, saturation, outline weight, light direction.
- [ ] Seasonal sprites checked with `--row season.spring|summer|autumn|winter`; lit things checked with `--night`.
- [ ] No stray single pixels except glints; no banding; no pillow shading; clusters ≥ 2 px.
- [ ] Ids, sizes, anchors, frame counts match the bible and `src/content`; `npm run typecheck` clean for your files.
