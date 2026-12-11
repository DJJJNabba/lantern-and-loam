# art/fx — particle and screen-effect sprites (`fx.*`)

Small, bold, palette-indexed strips used by `src/engine/fx` presets (see that README for how they are emitted).
Anchors are centre (`'c'`) except `fx.splash` (bottom-centre, sits on the water) and `fx.px` (top-left, overlays).
`util.ts` has `asciiSheet()` — ASCII frames of any size centred (or bottom-aligned) in a fixed cell.

| File | Sprites |
|---|---|
| `shapes.art.ts` | white masks tinted at draw time: `fx.px` (overlay), `fx.shape.px/px2/dot/disc/streak`, `fx.shape.ball` (soft alpha glow), `fx.shape.ring` (5 frames) |
| `debris.art.ts` | `fx.clod` ×4, `fx.drop` ×3, `fx.splash` (5-frame crown), `fx.ripple` (5 frames), `fx.chip` ×4, `fx.shard` ×4, `fx.leaf` (4 tumble frames, **seasonal**), `fx.petal` ×3, `fx.seed` ×3, `fx.feather` ×2 |
| `bursts.art.ts` | `fx.puff` / `fx.smoke` (5-frame grow+dissolve), `fx.sparkle` (5, emissive amber), `fx.glint` (white), `fx.star` ×2, `fx.heart`, `fx.note` ×2, `fx.coin` (4-frame spin), `fx.ember` (3, emissive), `fx.mote` (3, spirit emissive), `fx.firefly` (3 blink), `fx.bubble` (3, pops), `fx.zzz` ×2, `fx.hit` (3), `fx.crit` (3), `fx.heal` ×2 |

Conventions: variants are frames (presets pick one at random) and lifetime strips are frames played by `frames:
'life'`. Light from the upper-left, coloured outlines on debris so it reads on grass and soil; emissive ramps only
for things that glow. Puffs are drawn in `mist`/`snow` so presets can tint them (dust = paper/earth).

Verify: `npx vite-node tools/art-preview.ts -- fx. --out .scratch/fx/sheet.png --scale 8 --bg grass --anim`
(also `--night` and `--row season.autumn` for leaves), then the gallery `dev/fx/index.html`.
