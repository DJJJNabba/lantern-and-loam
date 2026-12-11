# Farm item icons (`src/art/items/crops`)

16×16 `item.<itemId>` icons for every farm item in categories **seed (58), crop (48), flower (11), sapling (7),
fertilizer (8), feed (5)** — 137 icons. Owner: art-items-crops. Discovered automatically (`*.art.ts`, default export
`SpriteSource[]`); nothing to register.

## Files
| File | Contents |
|---|---|
| `shared.ts` | Helpers (not an art module): `px` (ASCII icon), `drawn` (procedural icon), `R` (ramp legend), `stamp`, `dots`, `recolor`, `blob`, `taper`, `leaf`, `leafBunch`, `pod`, `serrate`, `sheaf`, `packet`, `twist`, `sack`, `bottle`, `rootBall`, `SEASON_BAND` |
| `crops-roots.art.ts` | radish, turnip, daikon, carrot, sweet potato, ginger, taro, lotus root, water chestnut, streamroot, wardenroot |
| `crops-greens.art.ts` | mustard, cabbage, kale, perilla, scallion, leek, snow pea, broad bean, soybean, ruby bean, sesame |
| `crops-fields.art.ts` | rice / pearl rice / ink rice, buckwheat, millet, corn, chili, eggplant, cucumber, gourds, squash, cloudmelon |
| `crops-orchard.art.ts` | mushrooms (cedar cap, lantern ear, enoki), saffron, berries, orchard fruit |
| `flowers.art.ts` | all 11 flowers (cut + forage) |
| `seeds-packets.art.ts` | 22 folded packets + 2 paper twists (radish, sesame) |
| `seeds-starts.art.ts` | paddy seedling bundles, tea cuttings, berry canes, mushroom spawn, slips/sets/corms/crowns, cuttings, plantlet |
| `seeds-special.art.ts` | poppy pod, lotus head, bead string, lacquer box, leaf parcel, moon envelope, tree seeds |
| `saplings.art.ts` | 6 fruit saplings in burlap root balls + bamboo rhizome |
| `supplies.art.ts` | fertilizers and feeds |

## Conventions
- Icon canvas 16×16, anchor top-left, body inside ~14×14 (cols/rows 1..14) so the auto outline fits. Every icon is
  finished by the kit's **coloured outline** (`icon()` / `asciiSprite({ outline: true })`) — never draw it by hand.
- Palette names only (`'autumn.3'`). Light from the upper-left: lit step top-left, darkest step bottom-right,
  one or two glints max. Emissive ramps only where the item emits light: lantern gourd (+ its seeds, faintly),
  veilbloom, spirit loam glitter, moonpetal heart.
- Silhouette first: each crop family has its own shape — round roots, long roots, frilled bunches, heads, stalks,
  pods, sheaves, ears, bells, stars — so no two icons read alike at 1×.
- **Seed families** (pick the one that matches the item description, never a 59th identical packet):
  - *Folded packet* (`packet()`): label band = first planting season (`SEASON_BAND`: spring rose, summer leaf,
    autumn amber, winter sky, `any` plain); painted crop glyph (≤ 8×7 ASCII) in the crop's key colours; a small heap
    of the actual seed to the lower right; `kraft: true` for grains and beans.
  - *Paper twist* (`twist()`), *seedling bundle*, *tea cutting in a clay plug*, *rooted cane*, *spawn*
    (plugs / pellet cup / jar), *slips / sets / corms / crown*, and one-off objects for rare seeds.
- **Fertilizer colour code**: quality = burlap loam sacks with a label patch (copper → silver → spirit-indigo);
  speed = corked tonic bottles (green-brown → bright green with red seal); retain = moss cushions with water beads;
  mist = cloudy white bottle breathing mist.
- Ids are `item.<itemId>` exactly as in `src/content` (`tools/list-ids.ts`). Never rename.

## Adding an icon
1. Find the item: `npx vite-node tools/list-ids.ts -- items category:crop --full` and read its description.
2. Pick the file by family. Hand-placed: `px('my_item', { ...R('autumn', 'abcdef'), g: 'leaf.2' }, \`16 rows of 16\`)`.
   Procedural: `drawn('my_item', (c) => { blob(c, 8, 9, 5, 4.5, 'autumn'); leaf(c, 8, 4, 12, 1.5, 3); })`.
   Seed packet: add a `pk('crop', 'summer', glyph, legend, seeds)` line in `seeds-packets.art.ts`.
3. Preview and look (at least three passes):
   ```
   npx vite-node tools/art-preview.ts -- item.my_item --out .scratch/<you>/a.png --scale 6 --bg paper
   ```
   Also check `--bg dark` and `--scale 1`, and next to its neighbours in an inventory grid.

## Verify
```
npx vite-node tools/art-preview.ts -- item. --out .scratch/x.png --scale 6 --bg paper
npm run typecheck
```
`px()` throws if an ASCII icon is not exactly 16×16 (the preview tool lists the failing id).
