# Wild item icons (`src/art/items/wild`)

16x16 `item.<itemId>` icons for every ItemDef in `src/content/items/wild_*.ts`: fish, trap catches and junk, bait and
tackle, forage, tree products, resources and critters (144 sprites). Owner: art-items-wild.

| File | Covers |
|---|---|
| `fish.art.ts` | river, lake, pond and paddy fish (parametric body plans + hand-placed details) |
| `fish_deep.art.ts` | ricefield eel, the two newts, hot-spring and cave fish, Mirror Tarn deeps, the five legends |
| `catch.art.ts` | trap catches (snails, crayfish, crab, shrimp, mussel) and junk |
| `gear.art.ts` | bait (`wild_fishing` bait) and tackle (floats, sinker, leader, spinner, knot) |
| `forage.art.ts` | all `wild_forage` items |
| `trees.art.ts` | cones, keys, catkins, nuts, seeds, syrup, balm, petal, leaf |
| `resources.art.ts` | wood, hardwood, stone, fiber, clay, bamboo, resin, coal, sap, reed, moss |
| `critters.art.ts` | the 16 bug-net critters |
| `lib.ts` | shared helpers (not an art module: no `.art.ts` suffix) |

## Conventions
- 16x16, anchor top-left, drawn inside the central 14x14, 1 px coloured outline (darkest step of the local ramp,
  `ink.1` for pale ramps), light from the upper-left, 3-4 tones per material. Palette names only.
- Fish face **left** with a slight upward tilt (head up-left, tail down-right) and a bright eye (iris + pupil + glint),
  except the eyeless cave fry. Size follows the fish: minnows are small, pike, carp and legends fill the frame.
- Emissive ramps only where something glows: firefly tail (`amber`), glowgill (`firefly`), cave fish / spirit
  forage / dewcap bead / veilbloom (`spirit`), legend accents (ember whiskers, lantern spots, ice-crown tips,
  moonstone eyes, petal sparks). Resin and maple syrup are deliberately **unlit** (`autumn`/`straw`, not `amber`).
- Outline pixels never glow: `wildOutline` swaps an emissive outline step for a quiet ramp.
- Thin things that must stay 1 px (fishing line, steam wisps, pollen, drips) are drawn in the `after` hook, i.e. after
  the outline pass.

## Helpers (`./lib`)
```ts
import { fish, pix, sym, wicon, blob, oval, stroke, poly, path, dots, R } from './lib';

wicon('item.x', (c) => { blob(c, oval(8, 8, 5, 4), 'clay'); }, (c) => path(c, [[1, 1], [3, 3]], 'paper.2'));
pix('item.y', `
  .ab.
  abbc
`, { a: 'leaf.4', b: 'leaf.3', c: 'leaf.2' });                 // ASCII, centred in 16x16
sym(leftHalfRows, { a: 'b', b: 'c' }, true)                    // mirror a left half into shadow (odd = shared centre column)
fish(c, { len: 10, depth: 5, tail: 'fork', dorsal: [{ a: 0.35, b: 0.55, h: 2 }],
  colours: { back: [...], flank: [...], belly: [...], fin: [...] },
  mark: (u, t, x, y) => (t < 0 && x % 3 === 0 ? 'moss.1' : undefined),   // u: snout 0 -> tail root 1, t: back -1 -> belly 1
  post: (c, P) => { const [x, y] = P(0, 0.4); dots(c, 'straw.1', [x - 1, y + 1]); } });
```
`fish()` options: body `len/depth/peak/belly/snout/ped/tilt/curve` (eels use `curve`), `tail` =
`fork|deepfork|round|square|notch|ragged|fan|veil|eel`, `dorsal/anal` fins (`tri|sail|flat|spiny`), `pelvic`,
`pectoral`, `eye` (or `false`), `gill`, `mark`, `post`. Other helpers: `oval` (rotated ellipse mask), `stroke`
(thick polyline mask), `poly`, `blob` (lit form on a ramp), `path`, `dots`, `dotsOn`, `hash`.

## Adding an icon
Add it to the file of its category with id `item.<itemId>` (the id must match `src/content/items/wild_*.ts`).
Ids are unique across the whole of `src/art`; the preview tool warns about duplicates.

## Verify
```
npx vite-node tools/art-preview.ts -- item. --out .scratch/art-items-wild/all.png --scale 6 --bg paper   # also --bg dark, --night
npx vite-node .scratch/art-items-wild/proof.ts -- fish|trap|gear|forage|trees|resources|critters --scale 6 --bg paper|dark
npx vite-node .scratch/art-items-wild/proof.ts -- almanac | inventory | coverage
npm run typecheck
```
`coverage` diffs sprite ids against the item list (`.scratch/art-items-wild/items.json`, made from
`npx vite-node tools/list-ids.ts -- items wild_ --full`, keeping only `wild_*` files).

## Known limits
- Coloured outlines on very dark icons (coal, lacquer stag, lampjaw, tarn mussel, deepmother) are close to `ink`
  and lose some silhouette on a dark background; on paper UI and in the world they read fine.
- One frame each; no animated or world-drop variants.
