# Art punch list (art direction review, real maps)

Screenshots: `.scratch/art-direction/` (sheets in `sheets/`, before/after in `before/` and `after/`, maps in `maps/`).
Grade sheet = 6 outdoor scenes (farm start, Kettlewick square, Kettlewick south, terrace road, Cedarhush, Mirror Tarn)
+ teahouse, × 05:30 06:15 07:30 12:00 17:30 18:45 19:30 20:15 21:30 24:00. Owners: who should make the fix.

## A. Renderer (owner: engine/render — relay via `world3`)
| # | Where | Problem | Suggested fix |
|---|---|---|---|
| A1 | `after/kw_2300.png`, `after/mobile_kw_2130_snow.png`, `after/tea_2045.png` (teahouse façade, pantry, snow under lamps) | Point lights add linearly; 4–6 lamps on one façade push plaster/snow/tatami to flat white (reads as non-emissive whites glowing). | `shaders-post.ts` composite, after `vec3 lp = ...;` add a soft knee: `lp = lp / (1.0 + 0.45 * max(lp - 0.6, 0.0));` (unchanged below 0.6, ~×0.7 at 1.6). Optionally the same on `light` before multiplying albedo: `light = min(light, 1.0) + max(light - 1.0, 0.0) * 0.4;` |
| A2 | `sheets/v3-mist-summer.png` col 21:30/24:00 row 2 (before my fog-at-night cut) | Halos sum without limit; many lights in fog → white glare. Atmosphere now thins fog at night as a workaround. | Tone-map the halo term: `vec3 halo = texture(uHalo, uv).rgb / uEnc; halo = halo / (1.0 + halo);` |
| A3 | `post-passes.ts:81` | `uPointGain = 1 - 0.5·smoothstep(.6, 1, ambL)` rises as the ambient falls, so dimming an interior (INDOOR_NIGHT) makes lamps relatively stronger — fine — but at dusk lamps jump from 0.5 to 1 gain inside ~40 minutes. | Consider `smoothstep(.5, 1.05, ambL)` for a gentler ramp. |
| A4 | composite `fogC = uFogColor * (amb * 0.92 + 0.06)` | Fog colour is multiplied by ambient, so the keyframe fog colour is applied twice (tinted fog × tinted ambient). Dawn rose fog came out muddy-pink before the retune. | Use `uFogColor * (dot(amb, vec3(0.33)) * 0.92 + 0.06)` (luminance only) so `fogColor` alone sets the hue. |

## B. Lights in content (owners: object/map authors)
| # | Where | Problem | Suggested fix |
|---|---|---|---|
| B1 | `after/kw_2000.png`, Kettlewick square: `struct.ring_leaf` (green `[0.85,1,0.5]`) and `struct.ring_stream` (`[0.5,0.9,1]`), radius 88, `on: 'always'` | Spirit witness lanterns flood grass and the pantry with lime/cyan light at dusk; strongest light source in the frame. | `src/content/objects/struct_lanterns.ts`: radius 56, `intensity: 0.6` (spirit glow should be a hint, amber stays the hero). |
| B2 | teahouse façade / pantry front (Kettlewick) | 4–6 lights of radius 64 within 3 tiles. | Building/map owners: one light per façade bay; radius 48 for eave lanterns. See A1. |
| B3 | `int.teahouse` (`after/tea_2045.png`) | Tatami right half washes to cream-yellow even at night (lamps + bright `paper`/`straw` mat). | `src/content/maps/int_teahouse.ts`: drop `ambient` to `[0.86,0.8,0.72]`; or interiors art: tatami one ramp step darker. |

## C. Sprites and terrain
| # | Screenshot | Map / tile | Sprite id | Problem | Suggested fix | Owner |
|---|---|---|---|---|---|---|
| C1 | `maps/farm_s.png` (top band, left column) | farm edges | `terrain.cliff`, `terrain.mud` | No art: flat colour bands. | Draw dual/wall sets (cliff = taller variant of terrace wall; mud = darker wet earth dual set). | art/terrain |
| C2 | `maps/farm_s.png` | farm lower meadow | `terrain.grass_lush` over `terrain.grass` | Lush patches read as hard staircase rectangles (big blocky noise cells). | Map: smaller noise scale / threshold jitter for the lush patch; terrain: wider, more irregular dual edge (`edge.amp`). | maps/farm + art/terrain |
| C3 | `maps/kw_c1.png` (square, centre bottom) | kettlewick square | water patch in `path_cobble` | A small pond cut into the cobbles has no kerb: reads as a hole. | Map: ring it with `struct.spring_rocks`/stone kerb decor, or remove. | maps/kettlewick |
| C4 | `maps/kw_c1.png` | kettlewick square vs streets | `terrain.path_cobble` vs `terrain.path_stone` | Two cobble textures meet with a hard seam; square cobbles are darker and larger. | Use one cobble set for the square and streets, or add a kerb row of `path_stone` between them. | maps/kettlewick (+ art/terrain) |
| C5 | `maps/kw_c1.png` bottom right | kettlewick market | tree over `struct.stall_*` | Tree canopy overlaps the stall awning. | Move tree ≥ 2 tiles from stalls. | maps/kettlewick |
| C6 | `sheets/v4-clear-autumn.png` (all outdoor rows) | all | palette row `season.autumn` (grass) | Autumn meadow is saturated mustard at every hour; competes with the red/orange canopies. | Palette row: grass → olive/khaki (≈ 15 % less saturation, a step darker). | art lead (palette.ts) |
| C7 | `sheets/v4-clear-summer.png` farm/cedarhush rows | farm, cedarhush | `terrain.dirt`, `earth` ramp | Dirt paths read orange-red even at noon (earth.3–4 are warm and saturated). | Palette: earth.3/earth.4 ~10 % less saturation, hue 3–5° towards yellow-brown. | art lead (palette.ts) |
| C8 | `after/kw_2300.png` | kettlewick | `build.teahouse` door curtain | Under `windows.lit` the purple door curtain turns solid amber at night (curtain pixels share the `glass` ramp?). | If unintended, draw the curtain with `plum`/`vermilion`, not `glass`. | art/buildings |
| C9 | `after/kw_1930.png` | kettlewick | `obj.struct.ring_*` (bamboo pole lanterns) | Lit by day (`on: 'always'`) with full bloom at noon. | `on: 'dark'` or a lower day intensity. | content/objects (rites) |
| C10 | `before/kw_1930.png` vs `after/` | Mirror Tarn edge | water | At dusk/night the tarn reads flat grey-lavender; few reflections of the lanterns on the bridge. | Renderer reflection strength is fine; place 1–2 lights at the bridge posts so the water has something to mirror. | maps/kettlewick |
| C11 | `.scratch/art-direction/tea2300.png` | int.teahouse | `furn.candle_stand` (centre right) | Tall white post with a cross bar reads like a sword stuck in the floor. | Shorter stand, wax-coloured candle (`paper.3`), amber flame on top. | art/interiors |

## D. Title diorama (owner: systems/title — report only)
`src/systems/title/cycle.ts` keys still use the old green-starved grades (e.g. K(0) ambient `[1.0,0.7,0.8]` tint
`[1.04,0.96,1.0]`; night tint `[0.96,0.92,1.12]`; dawn ambient `[0.98,0.78,0.86]`). Suggested, matching the game:
golden open K(0) ambient `[1.04,0.84,0.74]` tint `[1.02,0.99,0.98]` sat 1.02; dusk K(0.11) ambient `[0.6,0.52,0.8]`
tint `[0.99,1,1.03]` sat 0.9; night K(0.22/0.56) ambient `[0.32,0.33,0.66]` tint `[0.98,1,1.04]` sat 0.8 contrast 0.98;
dawn K(0.76) ambient `[1.0,0.83,0.78]` tint `[1.03,0.99,0.98]` sat 1.02 with fog `[1,0.86,0.84]`. Keep tint within ±5 %.

## Status — art-polish wave (art entries ticked; renderer/map/content rows are for their owners)
- [x] **C1** `terrain.cliff` (3-row wall set + `@winter`) and `terrain.mud` (6-variant dual set) exist and render; verified in `.scratch/art-polish/c11.png`.
- [x] **C2 (art side)** `terrain.grass_lush` dual edge widened and made more irregular (`edge.amp` 0.46 → 0.52, `scale` 5 → 4, `src/art/terrain/ground.art.ts`). The staircase that remains is the map's patch noise scale (maps/high_pasture, farm, mirror_tarn: `m.patches(... scale: 8)`) — map owners.
- [ ] **C3, C4, C5, C10** map placement — not art (C4: the two cobble sets are intentional; a `path_stone` kerb row between them is the map fix).
- [x] **C8** `build.teahouse` door curtain is painted in `plum`, not `glass`; at night only the doorway gap behind it warms (amber). Verified `.scratch/art-polish/teahouse_night.png`; no change needed.
- [ ] **C9, B1–B3** light definitions in content — not art.
- [x] **C11** `furn.candle_stand` redrawn low and domestic: turned-wood foot, knopped stem, brass drip dish, fat wax candle with a drip, amber flame only on lit frames (`src/art/interiors/light.art.ts`; `.scratch/art-polish/c11b.png`, `c11n.png`).
- [x] **D** title keys retuned to the values above (`src/systems/title/cycle.ts`: K(0) golden, K(0.11) dusk, K(0.22/0.56) night, K(0.67) pre-dawn blend, K(0.76) dawn + fog `[1,0.86,0.84]`). Before/after: `.scratch/art-polish/title/cmp1.png`.

## Status — fix-polish wave (final)
Sheets/shots in `.scratch/fix-polish/` (before → after).
- [x] **Stiff crops**: `crop.buckwheat` (leaning red-footed stems, tapering heart leaves, loose froth/grain heads),
  `crop.broad_bean` (stems lean apart, leaflets shrink upwards, ripe pods jut out bright `leaf` green, readable against the
  `moss` foliage), `crop.wardenroot` (2-3 stalks with drooping whorls instead of one "palm"). `crops-before.png` →
  `crops-after.png`, `crops-after2.png`. (+ `crop.tea_kettlewick_rooted` alias so every row keeps a drawing.)
- [x] **Wet/dry soil lip**: `soil.tilled.wet` edge no longer draws a lit crest or a 2 px dark lip over dry tilled soil
  (one `earth.1` furrow line, calmer wobble). `soil-before-zoom.png` → `soil-after-zoom.png`.
- [x] **Young goldfan** (frame 3): its own sparse, lopsided sapling (leader + four uneven limbs, fans at the tips)
  instead of the scaled mature tiers; winter young/mature: no floating dark leader post. `goldfan-before.png` →
  `goldfan-after.png`, `goldfan-winter.png`.
- [x] **Winter bramble** (`obj.node.bramble@winter`): a dense dormant tangle with woody bases, clinging dead leaves, a
  snow cap on the top pixels and a drift at the foot (was four bare legs + speckle). `winter-before.png` → `bramble-after.png`.
- [x] **Icicles on eaves**: every `build.*@winter` (buildings kit) hangs 2-4 px icicles under the eave board.
  `icicles.png`, in game `pond-winter-before.png` (hut).
- [ ] **Frozen pond edge @winter**: needs the engine first — water shores are drawn from a runtime-derived edge copy of
  the BASE set (`wv.edge.<set>`, worldview `water-edges.ts`) and water sets carry no `meta.seasonal`, so a
  `terrain.water@winter` set would never be picked for the shore. Request to fix-engine: derive edges for
  `<set>@<season>` too and resolve the seasonal id in `terrain-layer.ts`; then art adds an ice-shelf edge profile.
- [x] **Dim monsters in dark biomes** (QD-12): `monster.stone_crab` glow-lichen (`spirit`), `monster.drip_eft` dorsal
  spots now `ember` (emissive), `monster.drip_bat` open eyes `ember.2`. `monsters-night.png`.
- [x] **Stairs down** (QD-10): brighter dressed rim (`stone.5` lip) and three faint `spirit` glints (corners + the
  carved spiral). `monsters-night.png` (top-left), `depths-galleries-after.png`.
- [x] **New**: `ui.button.secondary` (+ hover/down/disabled), `ui.icon.tap`, buff icons `ui.icon.boot|sprout|mushroom|shield`,
  `char.sable.unmasked`, `portrait.sable.unmasked` (`sable.png`).

