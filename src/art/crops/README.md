# art/crops — crop growth sheets (`crop.<cropId>`, `crop._dead`)

Owner: art-crops. One sheet per CropDef row in `@/content/crops/_data` (53 today), built in `crops.art.ts`.
Frame counts come from the row itself, so changing `stages`/`regrowDays` in content re-lays the sheet automatically.

## Frame conventions (every `crop.<id>`)
- 16×32 frames, anchor bottom-centre `[8, 32]` → place at the tile's bottom-centre. Stem base sits on row 27.
- Frames: `0` = just planted · `1 .. n-1` = growth · `n = stages.length` = **ripe** · `n+1` = **picked** (only if
  `regrowDays`) · last = **dormant** (only `kind: 'bush'`).
- The indices are published in `meta.crop = { ripe, picked?, dormant?, kind }` — read them instead of computing.
- `meta.sway` (renderer wind), `meta.shadow: 'blob'` on bushes / trellis / logs.
- Kind bases are drawn **inside** the sheet: field/trellis/bush frame 0 = seed mound; trellis frames include the bamboo
  trellis; paddy frames have no soil and carry water ripples (draw them over the paddy water); log frames include the
  mushroom log (so `farm.mushroom_log`'s behaviour should draw `crop.<id>` instead of its own sprite while planted).
- Lantern Gourd (ripe) uses emissive `amber`; Wardenroot motes `spirit`; Moonpetal heart `moonsteel` — glow at night.

## How the farming system should pick a frame
```ts
const sp = game.sprites.get(`crop.${def.id}`);            // or def.sprite
const m = sp.meta.crop as { ripe: number; picked?: number; dormant?: number };
let f: number;
if (bush && !inSeason(def))      f = m.dormant!;           // off-season perennial
else if (justHarvested && m.picked !== undefined) f = m.picked; // regrowing, until ripe again
else f = Math.min(m.ripe, stageIndex);                     // 0 planted, 1..n-1 per completed stage, n ripe
draw(sp, f, { row: tileWatered ? 'wet' : undefined });     // crops only use `earth` for grounding → `wet` row matches wet soil
```
`stageIndex` = number of completed stages (0 on the planting day). A regrowing crop shows `picked` until its regrow
days elapse, then `ripe` again. Dead crops: `crop._dead`, frames 0–1 (pick `(tx * 7 + ty) % 2`).

## Soil (`src/art/soil/soil.art.ts`)
| id | what | frames |
|---|---|---|
| `soil.tilled` | ridged freshly-turned earth, dual grid | `variant*16 + mask` (3 variants, TL=1 TR=2 BL=4 BR=8) |
| `soil.tilled.wet` | watered look (darker + glints); `soil.tilled` drawn with row `wet` also works | same |
| `soil.paddy_bund` | mud bank overlay along paddy edges (interior transparent: water shows) | `variant*16 + mask`, 2 variants |
| `soil.seed_mound` | standalone seed mound (16×16, bottom-centre) | 1 |
| `soil.fert.quality` | 0 loam · 1 rich loam · 2 spirit loam (16×16, top-left overlay) | 3 |
| `soil.fert.speed` / `.retain` / `.mist` | tonic specks / moss tufts / mist patches | 2 / 2 / 1 |

## Helper API (`lib/`, not art modules)
- `lib/sheet.ts` — `cropSheet(art, row)`, `frameLayout(row)`, `growthOf(row, f)`. A `CropArt` is
  `{ id, draw({ back, plant, front }, g), seed?, heap?, sway?, noOutline?, drawSeed? }`; `g = { f, n, t, k, stage, R }`
  with `stage` ∈ seed | grow | ripe | picked | dormant. `plant` gets the coloured outline; `back`/`front` do not.
- `lib/draw.ts` — `GY`, `CX`, `curve`, `poly`, `stem`, `blade`, `tube` (2 px hollow leaf), `lance` (ribbon leaf),
  `leaf` / `leafAt` (lens leaf, kit `leafShape`), `pad` (tiny round leaf), `blobLeaf`, `fruit` / `fruitMask` (shaded +
  glint), `pod` (hanging pod), `bloom`, `moundBase`, `ripple`, `stamp(c, x, y, rows, map)` + `tones(ramp)`.
- `lib/seedlings.ts` — 9 seedling archetypes: `dicot`, `bladeSprout`, `hook`, `feather`, `spear`, `rosette`,
  `trefoil`, `cutting` (+ log `pins` in `defs/logs.ts`).
- `lib/props.ts` — `drawSeedMound`, `drawTrellis`, `drawLog`.
- `defs/*.ts` — one file per group (roots, leafy, grains, fruiting, flowers, trellis, paddy, logs, bushes); each export
  is a `CropArt`; `defs/index.ts` collects them. A row with no drawing falls back to `defs/generic.ts` (the unit test
  fails if that happens, so add a drawing).

## Adding a crop
Add a `CropArt` export to the matching `defs/*.ts` (id = crop id), pick a seedling archetype that fits its real habit,
grow the silhouette with `g.k`, hand-tune `stage === 'ripe'` so the produce is obvious, add `picked` if it regrows.

## Verify
```
npx vitest run src/art/crops
npx vite-node tools/art-preview.ts -- crop.rice --anim --scale 6 --out .scratch/<you>/rice.png
```
Proof scenes used while drawing live in `.scratch/art-crops/` (`grid.ts`, `scenes.ts`).
