# art/festivals_b — autumn/winter festival art (owner: festivals-b)

`festivals_b.art.ts`. Drawn by the festival modules (cosmetic world sprites, never placed objects) and minigames.

| id | size / frames | use |
|---|---|---|
| `fx.festb.lantern` | 7×9, 3 (round, square, tall), bc | Lanternfall river lanterns. Paper is drawn near-white: tint at draw time = paper colour; draw unlit on `detail` |
| `fx.festb.lantern.great` | 12×13, bc | one per great lantern lit, on a little raft |
| `fx.festb.lantern.own` | 14×15, 3 frames (frame shapes), bc | a player's lantern; the 10×8 motif is painted over it from (2,2) with `fx.px` |
| `ui.festb.chestnut` / `ui.festb.egg` | 10×8 / 9×8, 5 (raw, shiver, popped/ready, smoking, charred), tl | roast + egg race (drawn ×3) |
| `ui.festb.snow` | 16×16, 4 (block, round, slope ◢, slope ◣), tl | snow sculpture plot |
| `fx.festb.ice_hole` | 16×11, c | holes Kesh cut in the cold pools |
| `fx.festb.brazier` | 16×22, 2 (cold, lit), bc | the Kindling Brazier |
| `fx.festb.snow_plot` | 32×8 | spare dressing |
| `item.maple_ribbon` `item.village_book_page` `item.painted_lantern_charm` `item.snow_warden_figure` `item.kindling_taper` | 16×16 icons | first-place keepsakes (`src/content/items/festival_autumn_winter.ts`) |

Verify: `npx vite-node tools/art-preview.ts -- fx.festb ui.festb item.maple item.village_book item.painted item.snow_w item.kindling --out .scratch/festivals-b/art.png --scale 6`
