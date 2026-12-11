# Kitchen item icons (`src/art/items/food`)

16x16 `item.<itemId>` icons for every ItemDef in `src/content/items/food_*.ts`: 81 cooked dishes, 9 ingredients and
23 brews (113 sprites). Owner: art-items-new. Discovered automatically (`*.art.ts`, default export `SpriteSource[]`).

| File | Covers |
|---|---|
| `lib.ts` | helpers (not an art module): `dish`, `vessel` + `VESSEL` templates, `GLAZE` / `BROTH` / `LIQUOR` inks, `stampIn`, `front`, `riceMound`, `dome`, `sticksOut`, `spoon`, `steam`, `brazier`, `potFoot`, `skewer`, `egg`, `surface`, `R`/`L` legends; re-exports `stamp`, `blob`, `cyl`, `leaf`, `INK` from `../goods/vessels` |
| `noodles.art.ts` | noodle soups (deep bowl + chopsticks standing out), sesame noodles, splash-day cold noodles |
| `soups.art.ts` | soups, stews, porridges, festival soups |
| `pots.art.ts` | hotpots on a charcoal brazier, pot rice, crayfish pot |
| `rice.art.ts` | rice bowls (mound above the rim), eel box, fried rice pan, rolls, rice balls, pickle plate, steamed rice |
| `buns.art.ts` | buns in bamboo steamers, torn buns, crescent dumplings |
| `fish.art.ts` | grilled / smoked / salted fish, crab, smelt, loaches, mushroom and tofu skewers |
| `plates.art.ts` | tofu, mushrooms, cucumber, fritters on oil paper, bamboo shoots, ember-roast sweet potato |
| `sweets.art.ts` | rice cakes, candied chestnuts, pastries, jelly, cakes, cloudmelon, brittle, leaf parcels |
| `travel.art.ts` | toasted nuts, delver's loaf, rice crackers, hot-spring eggs, tea-smoked eggs |
| `ingredients.art.ts` | raw noodles on a board, tofu in its cedar box, dough, broths, pounded rice, ember paste |
| `brews.art.ts` | tea cups, whisked tea, butter tea, infusions |

## Visual language
- **Vessel = dish family** (silhouette first): deep noodle bowl with chopsticks out of it; wide shallow soup plate;
  small rice bowl with the rice mound standing above the rim; ear-lugged pot on a glowing brazier (hotpots); round
  bamboo steamer; round plate / long platter / square dish; open lacquer box; skewers; oil-paper sheet (fritters);
  wooden board (raw ingredients); leaf wraps. Glaze varies per dish so a row of soups never repeats.
- **Toppings**: 2-3 clearly coloured things per dish (scallion `tea.4/2`, tofu `snow/paper`, chili `vermilion`/`autumn`).
  Stacked pieces use `front()` so each gets a contact line.
- **Steam** (2 px `mist` curls, drawn after the outline) only on signature hot dishes: steamed rice, kettle buns, miso
  noodle soup, ninefold hotpot, ember pot, salt-crust fish, ember-roast sweet potato, snow-fair ginger soup, orchid steep.
- **Brews**: every tea drink is the same porcelain cup on a saucer (indigo foot line); the liquor colour carries the
  tea (`LIQUOR.green / oolong / black / white / brick`); blends float a tiny ingredient. Whisked tea = tenmoku bowl
  with froth + whisk; butter tea = wooden bowl. Infusions change the vessel: clay or wooden mug, glass tumbler,
  stemmed cup, small slate bowl.
- **Emissive** only where light is given: brazier coals (`ember`), the cave stew shimmer and dewcap glow (`spirit`),
  glimmerfern tea (`firefly`), the paper lantern floating on the Lanternfall soup (`amber`). Chili is never `ember`.

## Adding a dish
```ts
import { BROTH, GLAZE, dish, stampIn, sticksOut, vessel } from './lib';
dish('my_noodles', (c) => {
  vessel(c, 'deep', { glaze: GLAZE.celadon, band: [11, 'moss.4', 'moss.2'], liquid: BROTH.miso }, (c, m) => {
    stampIn(c, m, 2, 4, `
      ..ab....cd..
      .abb...cdd..
    `, { a: 'snow.3', b: 'paper.3', c: 'tea.4', d: 'tea.2' });   // clipped to the surface mask m
  });
  sticksOut(c);
}, (c) => steam(c, 7, 2, 3));   // optional `after`: crisp pixels over the outline
```
Vessel surfaces (for stamp offsets): `deep` x 2..13 y 4..8 · `shallow` y 7..10 · `pot` x 3..12 y 5..8 ·
`rice` y 8..9 (draw the mound freely; the front lip is repainted over it) · `cup` x 4..11 y 5..6 · `box` y 6..9.

## Verify
```
npx vite-node tools/art-preview.ts -- item.miso_noodle_soup --out .scratch/x.png --scale 8 --bg paper
npx vite-node .scratch/art-items-new/proof.ts -- [noodles soups ...] [--quick] [--zoom] [--inv] [--menu]
npx vite-node tools/validate.ts -- --only art      # no duplicate ids
```
