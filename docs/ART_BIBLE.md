# Lantern & Loam — Art Bible

The look in one line: **crisp, lush pixel art on a restrained palette, under soft, modern, living light.**
Pixels are hand-placed and sharp; light, mist, glow and water are smooth and atmospheric. Think of a painted
highland print that someone switched on.

All art is **original** and **generated in code** with the art kit (`src/art/kit`), then rendered to PNG previews that
the artist-agent must look at and iterate on. Never copy the look of a specific existing game's sprites or characters.

## 1. Fundamentals

| Thing | Rule |
|---|---|
| Tile | 16 × 16 world px |
| View | ~30 × 17 tiles on desktop (world scale 4 at 1080p); ~24 tiles wide on phones |
| Projection | Top-down ¾: we see the top and the south face of things. Walls/cliffs face south. Things further "up" the screen are further away. |
| Key light | Baked shading assumes light from the **upper-left**. Highlights top-left, shade bottom-right. Cast shadows are NOT baked (the renderer projects them from the sun). |
| Colour | **Palette-indexed only.** Every pixel is an index into the master palette (`src/art/palette.ts`). No ad-hoc RGB. |
| Outlines | Coloured, never black: use the darkest step of the local ramp, or `ink`. Outer silhouette outline on characters, items, props. **No outlines on terrain tiles.** Interior lines only where forms overlap. |
| Shading | 3–4 tones per material (5 max). Hue-shift along ramps (shadows cooler/plum, lights warmer/yellow). No pillow shading, no banding. Clusters ≥ 2 px; single pixels only for glints. Dither sparingly, only for big soft gradients (mist, tree canopies, water depth). |
| Anti-aliasing | Manual, minimal, only on important curves, using in-between ramp steps. Never semi-transparent edges. |
| Readability | Every sprite must read at 1× on a busy background. Squint test: silhouette first. |

## 2. Palette

One master palette (≤ 255 colours + index 0 transparent), organised as named **ramps** from dark (`.0`) to light.
The art lead tunes exact values against swatch previews; these anchors set the mood. Greens lean jade, shadows lean
indigo/plum, lights lean cream/amber; saturation is moderate so the **glow colours** sing.

| Ramp | Steps (dark → light) | Use |
|---|---|---|
| `ink` | `#1a1423 #2b2238 #3d3350` | Outlines, deepest shade |
| `grass` | `#1f3b2f #2c5a3c #3f7d4a #5fa055 #8cc063 #c2de82` | Meadow, lawns (seasonal) |
| `moss` | `#17302e #224a41 #2f6a55 #4a8a69 #73ab7f #a8cf9d` | Shade plants, damp stone |
| `leaf` | `#1c3a24 #2a5a2e #3d7d36 #5ea044 #8dc25a #c4e07e` | Deciduous canopies (seasonal) |
| `tea` | `#2a4a1e #3f6b25 #5c8f2e #86b43c #b4d457 #e0ee8e` | Tea bushes, fresh shoots |
| `cedar` | `#132a2e #1c4040 #285a52 #3a7866 #5b9a80` | Conifers (evergreen) |
| `bamboo` | `#3a5a2a #5a8238 #86a94a #b5cc6a #dfe89a` | Bamboo, reeds |
| `autumn` | `#5a1e22 #8a2b25 #b8452a #dd6e30 #f0a040 #f7d268` | Autumn foliage, fruit |
| `blossom` | `#7a3050 #a84a6a #d4748c #eea4b0 #f8d0d4 #fdeeee` | Mistblossom, flowers |
| `water` | `#173a55 #1f5873 #2c7c8f #49a3a8 #7cc7c0 #b8e6d8` | Rivers, paddies |
| `deep` | `#0f2238 #152f4d #1c4266` | Deep water |
| `mist` | `#8fa3ad #b0c2c8 #cfdcdc #e6efec #f6faf6` | Fog, steam, snow shade |
| `stone` | `#2e2a3a #454255 #625f70 #858390 #aaa9ae #cfcfcc` | Rock, walls (purple-tinted shade) |
| `slate` | `#1e2636 #2c3a50 #40546c #5c738a #86a0b0` | Roof tiles, cave rock |
| `earth` | `#2e1d1a #4a2e24 #6b4430 #8f603f #b58658 #d8b480` | Soil, paths |
| `clay` | `#6a2e24 #96462e #c0683c #e0935a` | Terracotta, pots |
| `wood` | `#2f1e1c #4e3226 #724a30 #9a6a40 #c29458 #e2c084` | Timber, furniture |
| `straw` | `#6a4a1c #977024 #c79c30 #eac84c #f8e88c` | Rice, thatch, brass, gold |
| `paper` | `#8a7a66 #b8a888 #dccdaa #f0e6c8 #fbf6e4` | Plaster, paper screens, UI panels |
| `vermilion` | `#5c1420 #8e1e26 #c2302a #e85a36 #f89060` | Shrine lacquer, accents, UI highlights |
| `indigo` | `#10122a #1a1f44 #2a3266 #40508e #6478b8` | Dyed cloth, night accents |
| `plum` | `#2a1838 #44265a #663a80 #8e5aa8 #b88ccc` | Cloth, shadow accents |
| `sky` | `#4a80c0 #78a8dc #a8ccf0 #d8ecfc` | Reflections, glass |
| `snow` | `#a8b8d0 #ccd8e8 #e8f0f8 #ffffff` | Snow, highlights |
| `skin1`…`skin5` | 4 steps each, from pale to deep, all with rosy/plum shadow | Skin |
| `hair_*` | black-blue, brown, chestnut, auburn, straw, grey, white (3 steps each) | Hair |
| `copper` `iron` `silver` `moonsteel` | 4 steps each | Metals, tool tiers (moonsteel = pale lilac-cyan, faintly emissive) |
| **Emissive** `amber` | `#a04a10 #d87818 #f8a830 #fdd060 #fff2a8` | Lantern paper, lit windows, fire |
| **Emissive** `ember` | `#8a1c10 #d03a18 #f87830 #ffc060` | Coals, forge, red lanterns |
| **Emissive** `spirit` | `#2a6a8a #48a6c0 #80dce0 #c8fff0` | Wardens, glow-moss, mistglass |
| **Emissive** `firefly` | `#a8c030 #e0f060 #f8ffb0` | Fireflies, luminous fungi |

**Emissive ramps** carry an emissive strength in the palette. Pixels drawn with them ignore night darkness and feed
bloom, so a lantern is lit simply by being drawn with `amber`. Unlit variants use `paper`/`straw` instead.

**Palette rows** (alternative colour tables, switchable and cross-fadable per sprite at draw time):
- `season.spring | summer | autumn | winter` — remap `grass`, `leaf`, (partly) `moss`/`bamboo` for seasonal sprites.
  Spring: fresh yellow-green. Summer: deep saturated. Autumn: `grass` → olive/ochre, `leaf` → `autumn`. Winter:
  `grass` → `snow`/`mist`, `leaf` → bare-branch browns (plus `@winter` sprite variants with snow caps where needed).
- `windows.lit` — swaps dark glass for `amber` at dusk.
- `tier.copper | iron | silver | moonsteel` — tool heads. `dye.*` — clothing recolours. `wet` — darkened soil.

## 3. Light and atmosphere (renderer + atmosphere director)

| Time | Ambient | Notes |
|---|---|---|
| Dawn 06:00 | rose-gold, low | long shadows to the west, lingering ground mist, dew sparkle |
| Morning | cool, fresh | cloud shadows drifting on clear days |
| Noon | neutral, bright | short shadows |
| Golden hour 17–19 | amber | long shadows to the east, warm rim on everything |
| Dusk 19–20:30 | violet-rose | windows and lanterns come on one by one; first fireflies (summer) |
| Night | deep indigo, never black (≈ ×0.30, 0.36, 0.62) | moonlit; pools of lantern light; glow-moss; stars reflected in still water |

Weather grades: **mist** — desaturated, fog 0.5–0.8, lights get wide halos, distant things fade; **rain** — cool grey,
streaks, puddle ripples, wet-dark soil; **storm** — dark, lightning flashes; **snow** — bright diffuse, blue shadows,
soft flakes; **wind** — clear, strong sway, streaks of petals (spring) or leaves (autumn).

Always-on life: foliage sway, grass ripples in gusts, water shimmer and shoreline foam, chimney smoke, drifting motes
(pollen, petals, leaves, snow) per season, butterflies/dragonflies by day, moths at lanterns by night.

## 4. Sprite standards

| Kind | Frame size | Anchor | Notes |
|---|---|---|---|
| Terrain (dual-grid) | 16×16 × 16 masks (+ variants) | top-left | Frame index = corner mask (TL=1, TR=2, BL=4, BR=8). Organic, irregular edges; lower terrain shows through. |
| Wall / cliff sets | 16×16 pieces | top-left | Cap, face (1–2 rows), left/right ends, inner/outer corners. Terrace walls are mossy dry-stone with a grass lip. |
| Item icons | 16×16 (draw within ~14×14) | top-left | Chunky, clear silhouette, 1 px coloured outline, top-left highlight. |
| Crops | 16×32 per stage | bottom-centre | Seed mound → sprout → … → ripe (fruit clearly visible). |
| Characters | 24×32 | bottom-centre | Body ≈ 14×26, slightly large head, 4 directions, walk 4 frames, idle 2, plus actions. Built by the character rig from a `CharacterLook`. |
| Portraits | 48×48 | top-left | Bust, ¾ view; emotions: neutral, happy, sad, angry, surprised, blush. |
| Trees | 48×64 to 64×96 | bottom-centre | Trunk footprint 1 tile; layered canopy clusters; growth stages; seasonal. |
| Bushes, rocks, props | 16×16 to 32×32 | bottom-centre | |
| Buildings | multiples of 16 | bottom-centre of footprint | Deep eaves, grey tile or thatch roofs, timber frames, plaster, stone footings, paper lanterns, shop signs. |
| Animals / monsters | 16×16 to 32×32 (bosses 48+) | bottom-centre | 2–4 frame loops; clear telegraph poses for monsters. |
| UI | slots 18×18, 9-slice borders 5–6 px | top-left | See §6. |
| FX | 8×8 to 32×32 strips | centre | Few frames, strong shapes. |

Animation timing: walk 8 fps; idle 2 fps; tool swing 4 frames at ~12 fps with an **impact** event on frame 2; water and
flames 6 fps; foliage sway is done by the renderer, not by frames.

## 5. Architecture and props vocabulary (Kettlewick)

Highland village of an invented culture: steep **slate-tile roofs with deep eaves and upturned corners**, dark
timber frames, cream plaster, river-stone footings, sliding paper-screen doors, covered porches, stacked firewood,
tea-drying racks, clay jars, bamboo fences, moss everywhere. **Stone lanterns** and **paper lanterns** (amber, red,
occasionally spirit-blue) are the signature motif: on posts, under eaves, along bridges, floating at festivals.
Shrine structures use vermilion lacquer, heavy rope and bells. The terrace-builders' ruins use larger, older
stonework with spiral and nine-dot carvings.

## 6. UI style — "paper, ink and lacquer"

Cream mulberry-paper panels (`paper` ramp, subtle fibre texture) in dark lacquered-wood frames (`wood.0–2`) with small
brass corner fittings (`straw`). Accents in `vermilion`; selection glows `amber`. Text is `ink` on paper, `paper.4` on
dark. Icons are simple and bold. Bonds are shown as knotted red cords; energy as a tea-leaf gauge; the clock as a
round dial with sun/moon and a weather stamp. Tooltips are small paper tags. Everything eases in with a little
overshoot. Touch layouts use 20 px slot pitch and larger buttons.

**Fonts** (original bitmap fonts): `body` (≈5×7 caps, proportional, 10 px line), `small` (digits/labels), `title`
(tall display face with a brush-cut feel). Full ASCII + common punctuation at minimum.

## 7. Review checklist (every art agent, before reporting)

1. Rendered a contact sheet PNG and **looked at it**, at least twice, fixing what read badly.
2. Only palette indices; emissive ramps used only for things that emit light.
3. Light from upper-left; no baked cast shadows; coloured outlines; no stray pixels; no banding.
4. Sizes, anchors, frame counts and ids match this bible and the content ids.
5. Compared side by side with the reference sheet in `src/art/reference` for scale, saturation and outline weight.
6. Seasonal sprites checked under all four season rows; lit things checked in a night preview.
