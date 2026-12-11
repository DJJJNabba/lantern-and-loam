# art/animals + art/wildlife — creatures and animal-yard props

Owner: art-animals. Livestock `animal.*`, wildlife and village creatures `wild.*` (in `../wildlife/`), yard props
`obj.yard.*`, building-site structures `obj.struct.*`, icons `item.yard_*`. ObjectDefs: `content/objects/yard_animals.ts`;
placing items: `content/items/yard_animals.ts`. All original designs, palette-indexed, light upper-left.

## Standard creature layout (`_lib.ts` STD_POSES) — every livestock sheet, babies, coats and most `wild.*` mammals
Anchor bottom-centre, `meta.shadow: 'blob'`, `meta.coat` names the coat. Left = mirrored GEOMETRY, re-shaded.

| frames | anim | fps | notes |
|---|---|---|---|
| 0-1 / 2-3 / 4-5 / 6-7 | `idle.down|up|right|left` (`idle` = down) | 2 | breathing, ear/tail flick on frame 1 |
| 8-11 / 12-15 / 16-19 / 20-23 | `walk.<dir>` (`walk` = down) | 8 (cow 6, rabbit hop 8) | events `{0:'step', 2:'step'}`, passing frames bob 1 px |
| 24-27 / 28-31 | `eat` (= `eat.right`), `eat.left` | 4 | head down to the ground, pecks/chews |
| 32-33 | `sleep` | 1 | curled / lying, slow breath; zzz is `fx.zzz` |
| 34-37 | `happy` | 8, **loop:false** | hop (crouch, up, top, land), used on petting |

In-place cycles: move the entity at ≈ stride × fps/2 so feet don't slide — hen/duck 10 px/s, rabbit 14, goat 16,
cow 14, dog/fox 22 (trot 28), cat 16.

## Livestock sheets
| id | frame | coats (`<id>.<coat>`) | baby | product-state |
|---|---|---|---|---|
| `animal.hen` | 16×16 | base Terrace Russet · `.v2` Mist Cream · `.v3` Inkfeather | `animal.hen.baby` chick | — |
| `animal.duck` | 16×16 | base brown-and-white · `.v2` moss-head drake · `.v3` Dun | `.baby` duckling | — |
| `animal.angora_rabbit` | 16×16 | base Cream · `.v2` Mist Grey · `.v3` Cinnamon | `.baby` kit | **shorn**: `animal.angora_rabbit.shorn`, `.v2.shorn`, `.v3.shorn` (sleek, one tuft left) |
| `animal.goat` | 24×24 | base Cream · `.v2` Russet · `.v3` Slate Pied | `.baby` kid (horn buds) | milked, never shorn; "full" not shown |
| `animal.shaggy_cow` | 32×32 | base Russet · `.v2` Oat · `.v3` Peat | `.baby` calf (no horns) | "full" not shown |

Coats are separate sheets (ramp remaps of the base drawing), not palette rows — pick one per animal at purchase, e.g.
`` `animal.${id}${coat ? '.' + coat : ''}${shorn ? '.shorn' : ''}` ``; babies have no coats.

Small livestock (own layouts):
- `animal.koi` 16×16 **centre** anchor, no shadow, `meta.layer: 'water'` (draw on the water layer). Morphs `.v2` gold,
  `.v3` black-gold, `.baby` fry. Frames `swim.right` 0-3, `swim.left` 4-7, `swim.up` 8-11, `swim.down` 12-15 (6 fps),
  `idle` (swim.right 3 fps), `rise` 16-17 (mouth at surface). `animal.koi.ripple` 16×10, `idle` 4 f no loop.
  The outline is `water.1`, so fish read as submerged.
- `animal.bee_colony` 16×16 centre, mostly transparent swirl of 6 bees, `idle` 4 f 10 fps; `.baby` = 2 bees.
- `animal.silk_moth` 16×16: `rest`/`idle` 0-1 (antenna twitch, 1 fps), `flutter` 2-5 (12 fps).
  `animal.silk_moth.baby` silkworm inching (`idle`/`walk` 2 f). `animal.silk_moth.tray` 24×16 prop (2 f wriggle),
  placed as object `yard.silkworm_tray`.

## Wildlife (`src/art/wildlife/`)
| id | frame | anims |
|---|---|---|
| `wild.yak_butter` | 32×32 | Fen's Butter with clay blanket, bundles, pot, bell. Standard layout (walk 6 fps). `wild.yak` (+`.v2` dark) untacked |
| `wild.cat` (+`.v2` silver tabby, `.v3` ink) | 16×16 | standard + `sit.right|left|down` (2 f; `sit` = right), `stretch.right|left` (3 f, no loop). Base ginger = Posy's Hob. `sleep` is curled |
| `wild.dog` (+`.v2` black, `.v3` cream) | 24×24 | standard + `sit.<r|l|down>`; `happy` = hop + wag + tongue, `wag` = looping happy; curled sleep |
| `wild.fox` | 24×24 | standard + aliases `stand.*` (= idle), `trot.*` (walk @10), `curl` (= sleep), `bound.right|left` (4 f) |
| `wild.serow` | 24×24 | standard (dark, shaggy, spiky horns) + `stand.*`, `bound.right|left` (4 f leap) |
| `wild.owl` / `wild.owlet` | 16×16 | `idle`/`perch` 0-1 (blink), `turn` 2-5 (left, front, right; `turn.back` = 5), `glide.right` 6-9, `glide.left` 10-13 |
| `wild.heron` | 16×32 | `stand.<right|left>` (2), `step.<dir>` (4), `takeoff.<dir>` (4, no loop), `fly.<dir>` (2); right 0-11, left 12-23 |
| `wild.frog` | 16×16 | `idle` (front, throat pulse), `idle.right|left`, `hop.right|left` (4 f, no loop) |
| `wild.squirrel` | 16×16 | `idle.right|left` (nibbling a nut), `scamper.right|left` (= `walk.*`, 12 fps) |
| `wild.fish_shadow` | 32×16 | centre anchor, water layer, swims right (flip for left): `small` 0-3, `medium`/`idle` 4-7, `large` 8-11 |

## Props catalogue (`obj.<objectId>`, footprint in tiles)
| object id | sprite | footprint | frames / anims |
|---|---|---|---|
| `yard.nest_box` | 16×16 | 1×1 | `empty` 0, `hen_egg` 1, `duck_egg` 2, `double_yolk_egg` 3, `mixed` 4 |
| `yard.hay_rack` | 32×24 | 2×1 | `empty` 0, `full` 1 (behaviour `feed_trough`, accepts hay) |
| `yard.salt_lick` | 16×20 | 1×1 | — |
| `yard.brush_peg` | 16×24 | 1×1 | — |
| `yard.milk_churn_stand` | 32×24 | 2×1 | — |
| `yard.egg_basket` | 16×12 | 1×1 (not solid) | `empty`, `full`, `mixed` |
| `yard.duck_house` | 32×28 | 2×1 | — |
| `yard.rabbit_hutch` | 32×28 | 2×1 | `closed` 0, `open` 1 |
| `yard.cat_cushion` | 16×10 | 1×1 floor | — |
| `yard.owl_perch` | 16×32 | 1×1 | `meta.perch` [8,4] = where an owl's feet go (sprite px) |
| `yard.incubator` | 16×24 | 1×1 | `off`/`idle` 0, `on`/`working` 1 (amber window = emissive; ObjectDef light) |
| `yard.silkworm_tray` | `animal.silk_moth.tray` 24×16 | 1×1 | `idle` 2 f |
| `struct.scaffold_s|m|l` | 32×44 · 48×56 · 64×68 | 2×1 · 3×2 · 4×3 | `idle` 2 f (tarp flap). Bamboo frame, plank walks, indigo tarp, lumber, mason's line |
| `struct.rubble_clearing` | 32×24 | 2×1 | stones, barrow, red rag flag |
| `struct.plot_stake` | 16×24 | 1×1 | `plot` 0 (blank tag), `sold` 1 (vermilion stamp); behaviour `sign` |
| `struct.stone_toad` | 24×20 | 1×1 | mossy smiling guardian toad, spiral on its back (farm spot `stone_toad`); behaviour `sign` |

Kennel is `yard.kennel` (art-farmobjects). `item.yard_<id>` icons are generated from the prop art (`icons.art.ts`).

## Conventions
- `_lib.ts` (Rig, STD_POSES, `creature()` → base sheet + coat sheets + `suffix`), `_quad.ts` (quadruped rig: gait,
  eat, sleep/curl, sit, stretch, bound, front/back ¾ views), `../wildlife/_head.ts` (parametric mammal head),
  `../wildlife/_extra.ts` (extra poses after frame 37). Not art modules (no `.art.ts`).
- `Mask.union` returns a NEW mask — always assign it. Ellipses need radius ≥ 0.8 at integer centres.
- Emissive only in the incubator window. Outlines automatic (`outline()`), koi/fish shadows use a water edge / none.

## Verify
```
npx vite-node tools/art-preview.ts -- animal. --out .scratch/art-animals/a.png --scale 4 --bg grass --anim
npx vite-node tools/art-preview.ts -- wild. obj.yard obj.struct --out .scratch/art-animals/w.png --anim
npx vite-node tools/validate.ts -- --no-maps        # sprite refs / orphans
```
Proofs (art-animals scratch): `barnyard.png`, `sizes.png`, `pond.png`, `sheet-*.png` (compose script: `compose.ts`).
