# art/items/goods — tea, artisan, animal-product and machine icons

Owner: `art-items-goods`. 109 item icons (`item.<itemId>`, 16×16, anchor top-left, drawn inside ~14×14, coloured
1 px outline from `icon()`, light from the upper-left). Covers every ItemDef in categories `tea` (25), `artisan` (36),
`animal_product` (18) and the `craftable` placing items of `items/farm_machines.ts` + `items/farm_supplies.ts` (30).
Craftables from other files (`items/yard.ts`: fences, gates, paths, yard_*) are **not** drawn here.

## Files
| file | what |
|---|---|
| `vessels.ts` | shared helpers (not an art module): `INK` material inks, `stamp` (ASCII at an offset), `blob`, `cyl`, `rrect`, `band`, `goldSeal`, `leaf` (bendable, explicit inks), `curlPile` (rolled tea), `tray`, `pouch`, `caddy`, `tin`, `glassJar`, `clothCap`, `wheel`, `bottle`, `twist`, `FLAVORED_BASES` |
| `tea.art.ts` | fresh leaf grades, process intermediates, finished teas, blends |
| `artisan.art.ts` | jars, crocks, bottles, cheeses, oils, cloth, yarn, dried goods, flours |
| `animal.art.ts` | eggs, down, wool, milk, silk, koi, honeys |
| `machines.art.ts` | machine/equipment miniatures; mostly ASCII with one shared material legend `L` |

## Visual language (follow it when adding goods)
- **Tea process reads as colour + form**: fresh = bright `tea` sprigs (first flush small/pale with a dew drop, bold
  dark with a red stem, broad = one huge serrated leaf, silver bud = downy `mist` bud, shade = slender jade `moss`
  blades) → withered = limp olive (`bamboo`) leaves → rolled = dark-green curls in a woven tray → half-oxidised =
  olive curls with copper tips → full = copper-brown curls → finished tea in its own vessel.
- **Finished tea vessels**: green = cream paper pouch + jade cord + leaf stamp; black = kraft pouch + red cord + red
  mark; oolong = clay caddy with celadon band and paper label; white = porcelain caddy with indigo brush sprig;
  powdered = indigo lacquer tin with jade band + spilled powder; dark brick = paper-wrapped brick, torn corner, twine,
  red seal; leaf cake (intermediate) = round cake in bamboo husk.
- **Blends** reuse the base tea's vessel (shifted up-left, smaller) and put the addition in front, lower right:
  jasmine flower, toasted rice grains, green plum, ginger coins, chrysanthemum, citrus wheel.
- **Deluxe** animal products (`deluxe` tag) carry `goldSeal()` in the **top-right** corner (quality stars go
  bottom-left, stack counts bottom-right): double_yolk_egg, duck_down, cloud_angora, cream_top_milk, rich_goat_milk,
  moonsilk_cocoon, koi_pearl, comb_honey.
- Milk = lidded wooden pail (cattle); goat milk = small clay jug. Honeys differ by vessel: honey = glass jar + dipper,
  wild = clay pot + cloth, buckwheat = tall near-black jar + dipper, chestnut = jar + wooden lid + chestnut, comb =
  capped comb on a frame bar.
- Emissive ramps only where light is emitted: stove/furnace/kiln fires (`ember`), incense tips, and the faint glow of
  moonsilk (`spirit`). Honey/syrup use `straw`/`autumn`/`wood`, never `amber`.

## Flavoured bases
`FLAVORED_BASES` (`vessels.ts`): **honey, pickles, preserves, fruit_wine, fruit_vinegar, dried_mushroom, dried_fruit,
dried_herb, incense**. Their contents are neutral (blank paper label on fruit wine, pale chunks in pickle brine, mid
red preserve, neutral-tone fruit slices, brown mushrooms, olive herbs, plain sticks), so any source reads right.
A UI that wants to show the source can overlay the source icon at small scale (e.g. 8×8 in the lower-right) — the
icons do not reserve an empty area for it.

## Usage
```ts
import { icon } from '@/art/kit';
import { pouch, goldSeal } from '@/art/items/goods/vessels';
export default [icon({ id: 'item.my_tea', draw: (c) => { pouch(c, { cord: ['plum.3', 'plum.1'] }); goldSeal(c); } })];
```

## Verify
```
npx vite-node tools/art-preview.ts -- item.green_tea item.black_tea --out .scratch/x.png --scale 6 --bg paper
npx vite-node .scratch/art-items-goods/proof.ts   # contact sheets per category (paper/dark, 6x/1x), inventory
                                                  # mock, tea-process strip, and id coverage vs src/content/items
```
