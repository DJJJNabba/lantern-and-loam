# Flora art (`src/art/flora`)

Trees, wild shrubs, outdoor resource nodes, forage markers and tappers. Owner: art-flora.
All sprites are seasonal where it matters: the base sheet uses seasonal ramps (`leaf`, `moss`, `bamboo`, `tea`) so
the `season.*` palette rows recolour it, and `@spring` / `@summer` / `@autumn` / `@winter` sheets override it.
**Every `@season` sheet has exactly the same frame layout as its base sheet**, so
`game.sprites.frame(id, frame, season)` works for any frame. Pass the season for every id here (even evergreens:
they have `@winter` snow variants). Anchors are bottom-centre unless noted; trunk footprint = 1 tile.

## Trees — `tree.<treeId>` (TreeDef ids in `src/content/trees`)
| Tree | Size | Frames | Variants | Look |
|---|---|---|---|---|
| `cedar` | 48×96 | 5 | `@winter` | tall narrow spire of drooping tiers |
| `pine` | 60×80 | 5 | `@winter` | S-bent red trunk, flat windswept needle pads |
| `maple` | 64×76 | 5 | `@spring` `@autumn` `@winter` | broad, three stacked tiers; autumn = ember red→orange |
| `birch` | 48×84 | 5 | `@autumn` `@winter` | twin white stems, airy masses; autumn = yellow |
| `chestnut` | 64×80 | 5 | `@autumn` `@winter` | massive round dome, thick trunk; autumn = gold + burrs |
| `mistblossom` | 64×64 | 5 | `@spring` `@winter` | low, wide, silver-banded, weeping boughs; spring = full pink blossom with drifting petals |
| `goldfan` | 56×88 | 5 | `@autumn` `@winter` | tiers of fan-shaped leaf clusters; autumn = pure gold; winter = spur shoots |
| `bamboo` | 48×80 | 4 | `@winter` | clump of jointed canes, feathery sprays |
| `plum` | 48×60 | 8 | `@spring` `@winter` | gnarled, pink-white blossom |
| `mulberry` | 56×62 | 8 | `@autumn` `@winter` | broad, big clumps; autumn = yellow |
| `hill_pear` | 44×70 | 8 | `@spring` `@autumn` `@winter` | upright oval; cream blossom; autumn = crimson |
| `persimmon` | 52×64 | 8 | `@autumn` `@winter` | spreading; autumn = crimson crown with orange fruit |
| `sweet_chestnut` | 56×68 | 8 | `@autumn` `@winter` | round; burr fruit |
| `sunfruit` | 44×56 | 8 | `@winter` (snow-dusted, evergreen) | compact glossy citrus (`tea` ramp) |

**Frame layout** (TreeDef: frames `0..stages.length`, last = mature):
- Wild trees (4 stages): `0` seed sprouting · `1` seedling · `2` sapling · `3` young tree · `4` mature.
- Bamboo (3 stages): `0` shoot · `1` two culms · `2` young clump · `3` mature clump.
- Fruit trees: `0..4` as above, then **`5` / `6` / `7` = mature tree bearing 1 / 2 / 3 fruit** (TreeDef stores up to 3).
  Draw frame `4 + min(3, fruitCount)` while bearing. `meta.fruitFrames = [5,6,7]`, `meta.fruitSpots` = the 3 fruit
  positions (px from top-left of the mature frame) if a system prefers to draw the item icon itself.
  Fruit shows in the variant for its season: plum in `@spring`, persimmon in `@autumn`, sunfruit in `@winter`,
  mulberry/pear in the base sheet (summer); sweet chestnut's burrs show in base and `@autumn`.
- `meta`: `{ seasonal: true, sway, shadow: 'cast', stages, mature, evergreen?, festival? (mistblossom) }`.
  Winter variants use half the sway.

**Felled tree leftovers** (one per TreeDef id, incl. bamboo):
- `tree.<id>.stump` 16×16: a cut stump in that tree's own bark (bamboo: cut cane stubs). Use it for the stump left
  after felling (wild maps may still place the generic `obj.node.stump`).
- `tree.<id>.log` 32×14: the felled trunk lying on the ground, for the fall animation or its end frame. Anchor bc;
  draw it offset to the side the tree fell.

**Tappers** (`src/content/objects/wild_forage.ts`): `obj.tapper.wood`, `obj.tapper.brass`, 16×24, anchor bc on the
tree's tile (spile and bucket sit 6–16 px above the ground, over the trunk face; draw after the tree). Anims
`idle` = [0] (collecting), `done` = [1] (brimming, ready). `meta.overlay = 'trunk'`.

## Resource nodes — `obj.<nodeId>` (frames = `variants`)
| Id | Size | Frames | Variants |
|---|---|---|---|
| `obj.node.rock_small` | 16×12 | 3 | — |
| `obj.node.rock_large` | 16×14 | 2 | — |
| `obj.node.rock_mossy` | 18×15 | 2 | moss ramp (seasonal row) |
| `obj.node.boulder` (2×2) | 32×28 | 1 | — |
| `obj.node.clay_deposit` | 16×12 | 2 | — |
| `obj.node.twig` | 16×10 | 3 | leaf ramp |
| `obj.node.stump` | 16×18 | 2 | 0 cut+moss, 1 snapped |
| `obj.node.log` (2×1) | 32×18 | 2 | `@autumn` (boletes), `@winter` (snow) |
| `obj.node.charred_stump` | 16×18 | 1 | — |
| `obj.node.bamboo_stand` | 24×44 | 2 | `@winter` |
| `obj.node.weeds` | 16×14 | 4 | leaf ramp (winter row = dry brown) |
| `obj.node.brush` | 18×17 | 3 | leaf ramp |
| `obj.node.bramble` | 24×22 | 2 | base = spring flowers, `@summer` berries, `@autumn` hips, `@winter` bare canes + hips |
| `obj.node.reed_bed` | 18×28 | 2 | bamboo ramp (gold in autumn), `@winter` |

## Forage
- `obj.forage.pickup` 16×8: flat leaf rosette under the item icon (the forage system draws the icon on top;
  `meta.itemOffset = [0,-3]` suggests lifting it 3 px).
- `obj.forage.dig_spot` 16×10, 2 variants (worm in different places), `@winter` = mound in snow.
- `obj.forage.glow` 16×16, 4 frames, anim `idle` (4 fps): emissive `spirit`/`firefly` mote ring + glowing moss
  cushion, drawn under the item icon. Pair with the ObjectDef's light.

## Decorative shrubs (no ObjectDef; for map makers) — all `seasonal`, 2 variants unless noted
`decor.shrub.round` (24×20, `@winter`), `decor.shrub.flowering` (24×22; base = pale blue summer heads, `@spring`
pink, `@autumn` red berries, `@winter` bare), `decor.shrub.berry` (24×22, same art as the bramble node with all four
seasons), `decor.fern` (20×16, moss ramp, `@winter`), `decor.bamboo_shoots` (16×14, 1 frame).
Tea and berry bushes are crops (`crop.<id>`, crops artist), not here.

## Files
`parts.ts` (trunks/bark styles, limbs, bare crowns, snow, layered canopies, fan clusters, growth stages, `treeSprites`
builder) · `bamboo.ts` · `conifers.art.ts` · `broadleaf.art.ts` · `special.art.ts` (mistblossom, goldfan, bamboo) ·
`fruit.art.ts` · `stumps.art.ts` (stumps, logs, tappers) · `nodes.art.ts` · `decor.art.ts`.
To add a tree: write `draw(c, variant)` using `c.w/c.h`-relative coordinates (the young stage reuses it on a
smaller canvas), then `treeSprites({ id, w, h, frames, variants, draw })` with `stageFrame` for frames 0–4.

## Verify
```
npx vite-node tools/art-preview.ts -- tree.maple --anim --bg grass --scale 3 --out .scratch/x.png   # all frames
npx vite-node tools/art-preview.ts -- obj.node --anim --bg grass --row season.winter --out .scratch/y.png
npx tsc --noEmit -p .        # no errors in src/art/flora
```
Proof scenes (forest edge, every species, nodes and shrubs on the reference grass): `.scratch/art-flora/forest-scene.ts`
→ `forest-{spring,summer,autumn,winter}.png`, `forest-summer-night.png`.
