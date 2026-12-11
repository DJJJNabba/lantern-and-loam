# Lantern & Loam — Farm & Economy Balance Model

Owner: `farmdata`. Data lives in `src/content/{crops,machines}/_data`, `src/content/items/farm_*.ts`,
`src/content/trees/fruit.ts`, `src/content/animals/livestock.ts`, `src/content/objects/farm_*.ts`,
`src/content/buildings/farm.ts`. Every number below is computed from those files by
`npx tsx .scratch/farmdata/econ.ts` (last output: `.scratch/farmdata/econ-output.txt`; scratch is git-ignored, so
re-run it after any change). Tests: `npx vitest run tests/content/farm.test.ts`.

## 1. Principles and constants

- **Currency** is chimes. Assumed new-game purse: **500 chimes** + **15 Hillside Radish Seeds** (Granny Posy's welcome
  gift). Quest/mail agents: please give exactly this.
- **Season** = 28 days. A crop planted on day *d* with growth *g* days is ripe on day *d + g*. A crop dies at the end of
  a season not in its `seasons`; multi-season crops survive the change.
- **Sell price** (`ItemDef.price`) is the shipping-crate price for plain quality. Shops sell at `buyPrice`
  (default `price × 2`). **Seed sell price = min(buy / 2, 40% of one produce)**, so the Seed Sorter can never mint money.
- **Quality** multiplies price by `QUALITY_PRICE_MULT = [1, 1.25, 1.5, 2]` (plain/fine/superb/radiant).
- **Design bands (gold per tile per day, raw, best single season):**
  | Band | g/tile/day | Role |
  |---|---|---|
  | Staple | 3–5 | cheap, fast, low risk, feeds machines/cooking |
  | Solid | 5–8 | regrowers and trellis crops; the backbone of a field |
  | Showcase | 10–16 | one slow, expensive single-harvest crop per season; glasshouse crops |
  | Rare | 30–45 | late-game seeds limited to a few per week (Night Market / Fen / lantern rewards) |
- Paddy crops and mushroom logs **never need watering**; their low g/day is paid back in energy and in the artisan
  chain (rice wine ×3.4).
- Processing should roughly **double to triple** raw value; long, slow machines (casks, cellar) have the biggest
  multiplier but the lowest per-day throughput.

## 2. Crop table (annuals)

Planted day 1 of the first listed season; single-harvest crops replanted the day they are picked; window = all
consecutive listed seasons (glasshouse = 112 days). `E[y]` = (min + max)/2 + extraChance. "Processed" uses the best
simple route (pickles ×2+30, fruit wine ×2.5+20, dried, rice wine, oil, miso, incense).

| crop (id) | seasons | days | regrow | E[y] | seed | sell | harvests | profit/tile | **g/tile/day** | best route | processed g/day |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Hillside Radish (`radish`) | spring | 4 | – | 1 | 20 | 40 | 6 | 120 | **4.3** | pickles | 19.3 |
| Pepperleaf Mustard (`mustard_greens`) | spring | 5 | 3 | 1 | 40 | 22 | 8 | 136 | **4.9** | pickles | 19.7 |
| Buckwheat | spring+summer | 6 | – | 1.7 | 10 | 18 | 9 | 185 | **3.3** | flour / honey | 3.3 |
| Cloudtip Scallion (`scallion`) | spring | 7 | 3 | 1 | 50 | 28 | 7 | 146 | **5.2** | pickles | 19.7 |
| Snow Pea (trellis) | spring | 9 | 3 | 1.3 | 60 | 30 | 7 | 213 | **7.6** | pickles | 27.1 |
| Mistheart Cabbage (`cabbage`) | spring | 12 | – | 1 | 70 | 210 | 2 | 280 | **10.0** | ember kraut | 27+ |
| Broad Bean | spring | 10 | 4 | 2 | 60 | 26 | 5 | 200 | **7.1** | pickles | 27.1 |
| Lantern Poppy (`poppy`, flower) | spring | 7 | – | 1 | 30 | 60 | 3 | 90 | **3.2** | incense / honey | 6.3 |
| Terrace Rice (`rice`, paddy) | spring+summer | 12 | – | 3 | 30 | 25 | 4 | 180 | **3.2** | rice wine | 16.1 |
| Streamroot (paddy) | autumn→spring | 24 | – | 1 | 200 | 540 | 3 | 1020 | **12.1** | pickles | 32.5 |
| Cedar Cap (log) | spring–autumn | 10 | 5 | 1.5 | 120 | 40 | 15 | 780 | **9.3** | dried | 19.5 |
| Foxtail Millet (`millet`) | summer+autumn | 8 | – | 2.2 | 20 | 24 | 6 | 197 | **3.5** | grain mash | 3.5 |
| Ember Pepper (`chili`) | summer | 9 | 3 | 1.5 | 50 | 20 | 7 | 160 | **5.7** | pickles | 24.5 |
| Bottle Gourd (trellis) | summer | 11 | 4 | 1 | 80 | 55 | 5 | 195 | **7.0** | pickles | 22.1 |
| Knotted Cucumber (`cucumber`, trellis) | summer | 7 | 3 | 1 | 40 | 24 | 7 | 128 | **4.6** | pickles | 18.1 |
| Dusk Eggplant (`eggplant`) | summer | 10 | 4 | 1 | 50 | 38 | 5 | 140 | **5.0** | pickles | 17.1 |
| Tassel Corn (`corn`) | summer+autumn | 12 | 5 | 1 | 120 | 45 | 9 | 285 | **5.1** | pickles | 17.1 |
| Sesame | summer | 10 | – | 2.5 | 30 | 30 | 2 | 90 | **3.2** | sesame oil | 11.5 |
| Soybean | summer+autumn | 10 | – | 3.5 | 30 | 15 | 5 | 113 | **2.0** | miso | 15.7 |
| Lotus (`lotus_root`, paddy) | summer | 16 | – | 1 | 100 | 280 | 1 | 180 | **6.4** | pickles | 17.5 |
| Water Chestnut (paddy) | summer+autumn | 14 | – | 4 | 60 | 40 | 3 | 300 | **5.4** | pickles | 20.4 |
| Cloudmelon (mist −0.3) | summer | 13 | – | 1 | 150 | 340 | 2 | 380 | **13.6** | wine | 51.4 |
| Night Jasmine (`jasmine`, flower, lit tiles) | summer | 8 | 4 | 1 | 80 | 48 | 5 | 160 | **5.7** | tea blend | 10.4 |
| Pearl Rice (`sticky_rice`, paddy) | summer+autumn | 14 | – | 3 | 40 | 32 | 3 | 168 | **3.0** | pearl wine | 14.7 |
| Ginger | summer+autumn | 16 | – | 2.5 | 80 | 60 | 3 | 210 | **3.8** | pickles / tea blend | 15.8 |
| Perilla | summer+autumn | 6 | 3 | 1.5 | 40 | 16 | 17 | 368 | **6.6** | perilla oil | 6.6+ |
| Lantern Ear (`wood_ear`, log) | summer+autumn | 9 | 4 | 1.5 | 100 | 30 | 12 | 440 | **7.9** | dried | 17.8 |
| Sweet Potato | autumn | 11 | – | 3 | 40 | 32 | 2 | 112 | **4.0** | pickles | 17.3 |
| Hearth Squash (`squash`) | autumn | 13 | – | 1 | 120 | 300 | 2 | 360 | **12.9** | pickles | 36.4 |
| Snow Daikon (`daikon`) | autumn+winter | 10 | – | 1 | 40 | 80 | 5 | 200 | **3.6** | pickles | 13.4 |
| Chrysanthemum (flower) | autumn | 10 | – | 1 | 50 | 95 | 2 | 90 | **3.2** | tea blend / honey | 5.9 |
| Ruby Bean (`red_bean`) | autumn | 12 | 4 | 2.5 | 60 | 18 | 4 | 120 | **4.3** | bean paste | 14.8 |
| Ink Rice (`black_rice`, paddy) | autumn | 13 | – | 2.5 | 60 | 45 | 2 | 105 | **3.8** | ink wine | 22.5 |
| Frost Leek (`leek`) | autumn+winter | 12 | – | 1 | 50 | 120 | 4 | 280 | **5.0** | pickles | 15.7 |
| Taro (paddy) | summer+autumn | 18 | – | 2.5 | 70 | 55 | 3 | 203 | **3.6** | pickles | 15.0 |
| Russet Carrot (`carrot`) | autumn | 8 | – | 1 | 25 | 55 | 3 | 90 | **3.2** | pickles | 12.3 |
| Frostleaf Kale (`kale`) | winter | 7 | 4 | 1 | 60 | 30 | 6 | 120 | **4.3** | pickles | 17.1 |
| Stillsnow Turnip (`turnip`) | winter | 5 | – | 1 | 20 | 38 | 5 | 90 | **3.2** | pickles | 15.4 |
| Frost Enoki (`enoki`, log) | winter | 8 | 4 | 1.5 | 110 | 35 | 5 | 153 | **5.4** | dried | 14.7 |

### 2.4 Glasshouse-only and rare
Glasshouse crops have `seasons: []` and the crop tag `glasshouse_only` (grow only in the glasshouse, any season).

| crop | where | days | regrow | seed | sell | g/tile/day | notes |
|---|---|---|---|---|---|---|---|
| Goldthread Crocus → `saffron` | glasshouse | 9 | 6 | 300 | 120 | 16.6 | 112-day window |
| Paper Orchid (`orchid`) | glasshouse | 20 | 7 | 400 | 160 | 16.4 | incense / gift |
| Wardenroot | spring→autumn, mist 0.6 | 40 | – | 1000 | 2800 | 42.9 | rare; 1 seed/week max |
| Lantern Gourd (trellis) | summer | 20 | – | 600 | 1600 | 35.7 | rare; glows at night (art) |
| Moonpetal (flower, mist 0.8) | winter | 16 | – | 500 | 1400 | 32.1 | rare; Moon lantern offering |

**Rare seed supply (shop agent):** Wardenroot via Fen's cart (1 per visit, year 2+) and the Grove lantern; Lantern
Gourd via the Night Market (2 per week); Moonpetal via Sister Yew after the 8th lantern (1 per week). The Seed Sorter
returns only **1** seed for rare crops.

**Mist.** `CropDef.mist` > 0: on a mist day the crop grows +1 extra day of progress with probability `mist × 0.5`
and gets `mist × 0.5` extra quality-roll steps on harvest. `mist` < 0 (Cloudmelon): a mist day has `|mist|` chance
of no growth. Mist Tonic (fertilizer) makes every day count as mist for that tile.

## 3. Target income curve (one player; co-op shares the purse but adds hands)

| When | Typical player | Strong player | What drives it | Big purchases it pays for |
|---|---|---|---|---|
| Spring Y1 (days 1–28) | 5–7k | ~11k (sim §11) | radish → cabbage, snow pea, broad bean; forage | watering-can upgrade, coop (4k) |
| Summer Y1 | 12–18k | 30k | 60–90 tiles, flumes, first paddies, hens, pickling crocks | barn (6k), casks, first tea cuttings |
| Autumn Y1 | 20–30k | 60k | squash, corn, ink rice, tea shed after Leaf lantern, casks | tea machines, kitchen (10k), fruit saplings |
| Winter Y1 | 8–15k | 25k | animals, artisan backlog, logs, winter greens, glasshouse if Loam lit | cellar (50k) saved toward |
| Year 2 per season | 35–60k | 100k+ | tea (3.5k/bush/yr), orchards as wine, silk, glasshouse saffron | loft (100k), big coop/barn, rare seeds |

Daily income target: **~200/day** in week 1, **~500/day** by summer Y1, **~1,500/day** by autumn Y1,
**3,000+/day** in year 2.

## 4. Orchard and berry bushes

Fruit trees mature in 28 days and then give 1 fruit/day in their season (3 max on the tree).

| tree | season | sapling | fruit | raw/yr | payback (fruiting days) | as fruit wine/yr |
|---|---|---|---|---|---|---|
| Mist Plum (`plum`) | spring | 900 | 70 | 1,960 | 12.9 | 5,460 |
| White Mulberry (`mulberry`) | summer | 600 | 40 | 1,120 | 15.0 | 3,360 (+ `mulberry_leaves` shake for silk moths) |
| Hill Pear (`hill_pear`) | summer | 1,000 | 75 | 2,100 | 13.3 | 5,810 |
| Persimmon | autumn | 1,100 | 80 | 2,240 | 13.8 | 6,160 (or Amber Persimmon ×2.17) |
| Sweet Chestnut (`sweet_chestnut`) | autumn | 800 | 60 | 1,680 | 13.3 | nut; chestnut honey |
| Sunfruit (evergreen citrus) | winter | 1,400 | 90 | 2,520 | 15.6 | 6,860 |

Berry bushes (`bush`, never need water): Thimbleberry (spring+summer, 720 raw/yr), Lantern Gooseberry (summer+autumn,
936), Frost Currant (autumn+winter, 924); canes 150–250. Wine roughly triples them.

## 5. Tea-craft

### 5.1 Cultivars (perennial `bush`, 28 days to mature, survive all seasons, flush only in listed seasons)

| cultivar (crop id) | leaf grade item | flushes | regrow | E[y] | mist | cutting | leaves/yr | raw/yr | processed/yr |
|---|---|---|---|---|---|---|---|---|---|
| Kettlewick Common (`tea_kettlewick`) | `tea_leaf` (30) | sp/su/au | 3 | 1.5 | 0.4 | 300 | 40 | 1,215 | ~3,500 |
| Cloud Needle (`tea_cloud_needle`) | `tea_leaf_first_flush` (90) | spring | 4 | 1.5 | 0.9 | 800 | 10 | 945 | ~2,700 (+quality) |
| Red Terrace (`tea_red_terrace`) | `tea_leaf_bold` (30) | su/au | 3 | 2.5 | 0.2 | 500 | 45 | 1,350 | ~3,900 |
| Grandmother's Broadleaf (`tea_broadleaf`) | `tea_leaf_broad` (24) | sp/su/au | 3 | 1.5 | 0.3 | 400 | 40 | 972 | ~4,250 as brick (slow) |
| Silvertip (`tea_silvertip`) | `tea_bud` (60) | sp/au | 4 | 1.5 | 0.6 | 700 | 21 | 1,260 | ~2,800 |
| Shade Jade (`tea_shade_jade`) | `tea_leaf_shade` (40) | sp/su | 4 | 1.5 | 0.7 | 900 | 21 | 840 | ~2,900 |

High-mist cultivars earn less on paper and make it back through quality (mist days add quality steps; superb/radiant
×1.5/×2). The first flush of the year (Cloud Needle) is the prestige leaf for the First Flush festival.

### 5.2 Grade → batch size (why grades are worth different amounts)
One **Withered Leaf** (95) always holds ~90 chimes of fresh leaf: **1** first-flush leaf, **3** common, **3** bold;
broad leaf goes **4 → 1 Withered Broad Leaf** (brick route); **2** silver buds → White Tea directly (1-day wither);
**2** shade leaves → Shade Flakes at the firing pan. Quality is kept through the chain (`keepQuality`).

### 5.3 Chain, times and value (per withered unit)

| step | machine | time | in → out value |
|---|---|---|---|
| wither | Withering Rack | 6 h (broad 8 h; buds 24 h → white) | 90 → 95 |
| roll | Rolling Table | 2 h (broad → leaf cake 3 h) | 95 → 110 |
| oxidise | Oxidation Basket | **3 h → half (oolong), 15 h → full (black)** | 110 → 125 / 135 |
| fire | Firing Pan (1 wood fuel) | 2 h | → green 220 · oolong 290 · black 260 |
| mill | Stone Tea Mill | 4 h | shade flakes 120 → powdered 280 |
| age | Tea Cellar Shelf | 10 days | leaf cake 140 → dark brick 420 |
| blend | Tea Cellar Shelf | 1 day | flower/fruit + tea → blend 340–470 |

Total: ~90 chimes of leaf → 220–290 finished in under a day (**×2.4–3.2**), the best throughput-per-machine in the game,
as befits the signature chain. Brick tea is ×4.4 but ties up a shelf for 10 days.

**Oxidation basket selection rule** (`props.pick = 'elapsed'`): both processes take `rolled_leaf`. The basket starts
the longest; on collection it yields the process with the largest `minutes` ≤ elapsed. Collect between 3 h and 15 h →
Half-Oxidised (oolong); leave overnight → Full-Oxidised (black); before 3 h → the rolled leaf comes back.

Blends (input + extra tea from the bag): Night Jasmine ×2 + green → **Night Jasmine Green** 400; Mist Plum + oolong →
**Mist Plum Oolong** 430; Ginger + black → **Ginger Black** 390; Chrysanthemum + white → **Chrysanthemum White** 470;
Roasted Rice + green → **Toasted Rice Tea** 340; Sunfruit + black → **Sunfruit Black** 430.

## 6. Animals

Product value/day vs. feed. Grazers eat nothing on fair days (assumed 60% of days), so feed ≈ 40% of daily price.

| animal | home | price | product (deluxe) | every | value/day | feed/day | net/day | payback (days incl. maturing) |
|---|---|---|---|---|---|---|---|---|
| Hen | coop | 800 | hen_egg 40 (double_yolk_egg 75) | 1 d | 40 | ~8 | 32 | **28** |
| Paddy Duck | coop | 1,100 | duck_egg 70 (duck_down 180) | 2 d | 35 | ~8 | 27 | **45** (+paddy quality bonus) |
| Angora Rabbit | coop | 4,000 | angora_wool 260 (cloud_angora 420) | 4 d | 65 | ~8 | 57 | **76** (yarn doubles it → ~40) |
| Mountain Goat | barn | 3,000 | goat_milk 140 (rich_goat_milk 210) | 2 d | 70 | ~10 | 60 | **55** (cheese → ~30) |
| Shaggy Cow | barn | 2,200 | milk 90 (cream_top_milk 150) | 1 d | 90 | ~10 | 80 | **33** |
| Bee Colony | hive stand | 600 | wild_honey 90 (comb_honey 200) | 4 d | 23 | ~3 (winter syrup) | 20 | **37** |
| Silk Moth Tray | silkhouse | 1,200 | silk_cocoon 110 (moonsilk_cocoon 260) | 3 d | 37 | ~5 | 32 | **45** (silk bolt ×2.2) |
| Koi | koi pond | 900 | koi_scale 60 (koi_pearl 400) | 2 d | 30 | ~8 | 22 | **48** |

Deluxe chance = affection fraction × 0.5. Housing: coop 4,000 + 300 wood + 100 stone for 6 animals → a full coop of
hens pays for itself and its animals in ~2 seasons; a cow barn in ~1.5 seasons.

## 7. Artisan price ladder

| machine | recipe | time | value ratio | notes |
|---|---|---|---|---|
| Pickling Crock | any `vegetable` → Pickled {0} = price×2+30 | 2 d | ×2–2.9 | cabbage + 2 ember pepper → Ember Kraut 560 (3 d); duck egg → Salted Duck Egg 160 |
| Preserves Pot | any `fruit` → {0} Preserve = ×2+40 | 2 d | ×2.2–3 | 4 ruby beans → Sweet Bean Paste 190 (1 d) |
| Fermenting Cask | `fruit` → {0} Wine = ×2.5+20 · 2 rice → Rice Wine 170 · 2 polished → Clear 260 · 2 pearl → 210 · 2 ink → 300 · honey → Hill Mead 260 | 4–6 d | ×2.6–3.8 | the slow, big multiplier |
| Vinegar Jar | rice wine → Rice Vinegar 300 · fruit → {0} Vinegar ×2.4+20 | 5 d | ×1.8–2.6 | |
| Miso Vat | 4 soy + 1 rice → Miso 260 (7 d) · 3 roasted soy → Soy Sauce 280 (10 d) | | ×2.3–3 | |
| Cheese Press | milk → Wheel Cheese 230 · goat milk → Goat Cheese 330 · deluxe → ×2 output | 2 d | ×2.4–3.1 | |
| Butter Churn | milk → Butter 160 · cream-top → 2 butter | 3 h | ×1.8–2.1 | fast, low ratio |
| Oil Press | 3 sesame → 230 · 4 perilla → 190 | 12 h | ×2.6–3 | |
| Loom | 3 cocoons → Silk Bolt 720 · 2 moonsilk → 1,300 · wool → yarn ×2 | 12–24 h | ×2–2.5 | |
| Drying Rack | 2 mushrooms → Dried {0} ×3.4+20 · 3 fruit → ×4.5+20 · 3 herbs → ×4.2+10 · 3 persimmon → Amber Persimmon 520 | 0.5–3 d | ×1.4–2.2 | |
| Grain Mill | 2 buckwheat → flour 70 · 2 rice → rice flour 90 · 2 millet → 5 grain mash | 1 h | ×1.8–2 | feeds cooking and coops |
| Rice Polisher | rice → Polished Rice 34 | 2 h | ×1.36 | step toward Clear Rice Wine |
| Incense Roller | 2 `flower`/`herb` + 1 resin → {0} Incense ×2.5+40 | 12 h | ×1.3–1.7 | gifts, shrine offerings |
| Bee Hive (craftable) | producer: every 4 d (sp–au) honey of nearest grown flower within 5 tiles ({0} Honey = flower+80); buckwheat → Buckwheat Honey 150; sweet chestnut → Chestnut Honey 170; else Wild Honey 90 | 4 d | — | |
| Seed Sorter | produce → 2 seeds (rare: 1) | 1 d | ≤ ×0.8 sell | saves seed money, never profits by selling |
| Furnace | 5 ore + coal → bar (mirrors depthsdata SMELTING; moonsteel +1 coal) | 0.5–8 h | — | |
| Charcoal Kiln | 10 wood → 1 coal | 12 h | — | |

Rule of thumb: **fast machines ×1.5–2, day machines ×2–2.5, week machines ×3–4.**

## 8. Buildings (Ilka)

| building | cost | capacity | unlock |
|---|---|---|---|
| Coop → Big Coop | 4,000 + 300 wood + 100 stone → 10,000 + 400 wood + 150 stone + 40 clay | 6 → 12 | – |
| Barn → Big Barn | 6,000 + 350 wood + 150 stone → 12,000 + 450 wood + 200 stone + 20 hardwood | 6 → 12 | – |
| Tea Shed | 5,000 + 300 wood + 100 bamboo + 50 clay | 12 machine slots | flag `lantern.leaf` |
| Silkhouse | 8,000 + 200 wood + 150 bamboo + 60 clay | 8 trays | flag `lantern.herd` |
| Hive Stand | 1,500 + 80 wood + 10 resin | 4 colonies | – |
| Koi Pond | 5,000 + 200 stone + 60 clay | 8 koi | – |
| Well | 1,000 + 75 stone | water source for flumes | – |
| Storage Shed | 3,000 + 250 wood | 16 chest slots | – |
| Farmhouse → Kitchen → Cellar → Second Room | 0 → 10,000 + 450 wood → 50,000 + 150 hardwood + 300 stone → 100,000 + 300 hardwood + 10 iron bars | – | – |
| Glasshouse | free (restored) | – | flag `lantern.loam` |

## 9. Suggested crafting recipes (for the recipe agent; prices assume these)

| item | inputs | unlock |
|---|---|---|
| bamboo_flume ×5 | 5 bamboo, 2 fiber | default |
| flume_gate | 2 bamboo, 5 wood | default |
| drip_head | 2 clay, 1 bamboo, 1 copper_bar | Farming 3 |
| paddy_sluice | 10 stone, 5 wood, 2 bamboo | Anselm 2 hearts |
| scare_chime | 10 bamboo, 2 fiber, 1 stone | default |
| bronze_scare_chime | 2 copper_bar, 10 wood | Tobin 3 hearts |
| mushroom_log | 10 hardwood, 1 moss | Sorrel 2 hearts |
| loam_fertilizer ×2 | 2 fiber, 1 moss | default |
| rich_loam | 2 loam_fertilizer, 1 clay, 1 coal | Farming 4 |
| quickroot_tonic | 2 fiber, 1 sap | Farming 2 |
| swiftroot_tonic | 1 quickroot_tonic, 1 resin, 1 iron_bar | Farming 7 |
| dew_moss / deep_dew_moss | 3 moss + 1 clay / 2 dew_moss + 1 clay | Farming 2 / 6 |
| mist_tonic | 1 mistblossom_petal, 1 moss, 1 clay | Teacraft 4 |
| withering_rack · rolling_table · oxidation_basket | 20 bamboo + 5 fiber · 30 wood + 1 hardwood · 15 bamboo + 10 fiber | Posy's tea quest |
| firing_pan · stone_mill · tea_cellar_shelf | 1 iron_bar + 10 clay · 30 stone + 2 hardwood · 20 wood + 10 clay + 2 hardwood | Teacraft 2 / 5 / 6 |
| pickling_crock · preserves_pot · vinegar_jar | 20 clay + 5 stone · 1 copper_bar + 15 clay · 15 clay + 1 resin | Farming 2 / 3 / 5 |
| fermenting_cask · miso_vat | 30 wood + 5 bamboo + 1 hardwood · 25 wood + 10 stone + 2 hardwood | Farming 6 / 5 |
| cheese_press · churn · oil_press · loom | 25 wood + 1 copper_bar · 20 wood · 20 wood + 1 iron_bar · 40 wood + 5 hardwood | ranching milestones |
| drying_rack · mill · rice_polisher | 15 bamboo + 10 fiber · 40 stone + 10 wood · 20 wood + 5 bamboo | default / Farming 3 / Anselm 3 |
| bee_hive · incense_roller · seed_maker | 25 wood + 2 resin · 10 wood + 5 resin · 20 wood + 1 iron_bar + 5 fiber | Farming 3 / Yew 2 / Farming 8 |
| furnace · charcoal_kiln | 25 stone + 10 clay + 5 copper_ore · 20 clay + 10 stone | Garrick / Farming 4 |

## 10. Quality

Harvest quality roll (farming system): base chances by Farming level L — fine 3%·L, superb 1%·L, radiant only from
fertilizer or mist. Each fertilizer `quality` step shifts the roll one tier up (capped at radiant); mist adds
`mist × 0.5` steps on mist days. Expected price multiplier: **~1.05 day 1, ~1.2 by Farming 5 with Loam, ~1.5 with Rich
Loam late**. Quality is kept through every machine (`keepQuality`), so a radiant leaf makes radiant tea (×2).
Quality must never be the only way to profit: every crop is profitable at plain quality (§2).

## 11. Energy budget and the first spring

Assumed (player/tools agents, please confirm): max energy **270**; hoe / watering (worn) **2** per tile; harvesting free;
axe/pickaxe 4. One player waters ~60 tiles comfortably on a worn can (120 energy) and still forages and fishes; tile
cap in the sim grows from 15 (day 1) by +3/day to 60. Copper can and flumes lift that to 90–150 in summer.

**First-spring greedy simulation** (`econ.ts`, spring field crops only, 40/day of forage/fish income, 15% cash
reserve, ×1.05 average quality):

```
day  1 | cash   500 | tiles 15/15 | plants the 15 gift radishes
day  2 | cash   330 | tiles 18/18 | bought 3 cabbage
day  4 | cash    40 | tiles 24/24 | bought 2 cabbage, 1 radish       ← broke: every chime is in the ground
day  6 | cash   110 | tiles 19/30 | radish money arrives: 8 cabbage, 1 radish
day 12 | cash    28 | tiles 30/48 | still cash-limited, not tile-limited
day 16 | cash   140 | tiles 43/60 | first cabbage wave sold: 11 cabbage
day 20 | cash  2424 | tiles 60/60 | the field is full; money starts to pile up
day 28 | cash  8268 | (final cabbage wave ships)
end of spring: ~10,800 chimes for a perfect greedy player
```

Walkthrough of the feel this produces: week 1 is tight — the gift radishes turn over in four days and every chime
goes straight back into seed, with a hard choice between a fast radish and a slow, valuable Mistheart Cabbage.
Week 2 the field doubles and the Pepperleaf/Snow Pea regrowers start paying daily. Week 3 the cabbages come in and
the purse jumps from tens to thousands (the "first big shipment" moment). Week 4 is choice: save for a coop (4,000),
upgrade the can, or start a crock of Ember Kraut. A typical player (not greedy, some days lost to exploring) ends
spring at 5–7k — enough for one major purchase, not two.

## 12. Item tags used by farm data

Category tags: `crop` (any farm-grown produce, incl. orchard fruit), `seed`, `sapling`, `fruit_tree`, `vegetable`,
`fruit`, `berry`, `nut`, `grain`, `rice`, `bean`, `root`, `greens`, `allium`, `gourd`, `herb`, `spice`, `mushroom`,
`flower`, `oilseed`, `orchard`, `citrus`.
Flavour/use: `sweet`, `sour`, `spicy`, `savory`, `drink`.
Growing: `paddy` (paddy crop/seed), `log` (mushroom-log spawn), `bush` (perennial bush), `glasshouse_only`, `mist`
(mist-loving, mist ≥ 0.5), `season.spring|summer|autumn|winter` (growing/fruiting seasons), crop tag `needs_light`
(only grows on lantern-lit tiles at night: Night Jasmine).
Rarity: `rare`, `spirit`, `deluxe` (deluxe animal product), `aged`.
Tea: `tea_leaf` (any fresh leaf grade), grade tags `tea.first_flush|tea.leaf|tea.bold|tea.broad|tea.bud|tea.shade`,
`tea_intermediate` (withered/rolled/oxidised/flakes/cake), `tea` (finished), `tea.green|oolong|black|white|powdered|dark`,
`tea_blend`, `tea_blend_base`.
Animal: `animal_product`, `egg`, `milk`, `wool`, `silk`, `feather`, `scale`, `pearl`, `honey`, `feed`, `grass`, `leaf`.
Artisan: `artisan`, `pickle`, `preserve`, `preserved`, `wine`, `vinegar`, `ferment`, `cheese`, `dairy`, `oil`,
`cloth`, `dried`, `flour`, `incense`.
Equipment: `craftable`, `machine`, `tea_machine`, `artisan_machine`, `smelter`, `roaster`, `cellar`, `producer`,
`farm_equipment`, `irrigation`, `scare`, `fertilizer`.

Recipe/gift/quest agents can rely on: `tag:vegetable` (pickle-able), `tag:fruit` (wine/preserve/dry-able),
`tag:mushroom`, `tag:herb`, `tag:flower` (honey, incense, bouquets), `tag:tea` (finished teas), `tag:tea_leaf`,
`tag:egg`, `tag:milk`, `tag:honey`, `tag:wine`, `tag:rice`, `tag:grain`.

## 13. Sanity check (how these numbers were produced)

`.scratch/farmdata/econ.ts` imports the real data modules and prints: per-crop g/tile/day (raw and processed), tea
per-bush-year, orchard paybacks, animal paybacks, every machine process's input→output value ratio, and the
first-spring simulation. Fixes it drove during authoring: seed sell price capped at 40% of produce (the Seed Sorter
was a money loop for logs/glasshouse plants); Grandmother's Broadleaf cut from regrow 2/yield 2–3 to 3/1–2 (it made
11k/yr as brick); Ink Rice and Hearth Squash shortened by a day so they fit two harvests; fruit wine ×3 → ×2.5+20.

## 14. Rules settled by the wave-5 integrator (glue2)

These were missing or contradictory; they are now what the code does (tests in `tests/integration/`).

**Farm terraces** (building system, Ilka's catalogue; there were no numbers above):
| Job | Chimes | Materials | Days | Needs |
|---|---|---|---|---|
| `terrace.2` | 2,500 | 150 stone + 60 wood | 2 | — |
| `terrace.3` | 6,000 | 250 stone + 100 wood + 20 hardwood | 3 | `terrace.2` done |
Completion sets `farm.terrace.<n>`, clears that terrace's rubble and relays the slumped wall.

**Animal-yard props** (Bram, High Pasture; every craftable item needs a source): nest box 80 · hay rack 90 ·
salt lick 60 · brush peg 40 · milk-churn stand 110 · egg basket 30 · duck house 180 · rabbit hutch 190 · cat cushion
50 · owl perch 55 · incubator 400 (2+ bonds with Bram) · silkworm tray 70 (Herd lantern). A nest box in a coop takes
that coop's eggs first (4 a box); an incubator hatches a hen/duck egg into a coop with room after 4 nights.

**Sale perks** (Tiller, Herder, Crocksmith, Angler, Tea Master) apply ONCE: at the crate through
`day.addValueModifier` (skills), and at shop counters for what the perk holder sells (`shops.sellUnit(def, stack, by)`).
The day system's own `sell:` perk parser matches no real perk id, so nothing is doubled. Tea Master at the Kettle &
Crane: Ysolde pays a fifth over the crate for tea (×1.2 instead of her usual ×1.1), on top of the Tea Master ×1.2.

**Bees**: there is no live Bee Colony animal or Hive Stand building yet. Bees are *hive-attracted*: a crafted
`bee_hive` (Farming 3) populates itself and produces every 4 days in spring-autumn (crafting `props.producer`).

**Recipe cards**: every recipe with `unlock.shop: '<shop>'` is listed in that shop as `recipe:<id>` at
`RECIPE_CARD_PRICE`, one a day (shops system adds them; a ShopDef may still list a card explicitly).

**Courtship fallbacks** (story.md §7): `bouquet` 300 at the Pantry (8+ bonds with any courtable villager), `keepsake`
1,000 at the Kettle & Crane (courting anyone). One a day each.

**Herd boon** (deluxe breeds): once `rite.herd` / `ranch.deluxe` is set, the deluxe-product chance is ×1.5.
**Hearth boon** (hot springs): wading in the Steamrest `springs` zone restores 12 energy per 10 game minutes.
**Koi pond**: a rod used on your own pond rolls one farm-pond fish a day (`fishing.rollCatch`, never junk), +4 xp.
**Carpentry order book**: while Ilka is away on a farm job, the carpentry counter stays open in shop hours.
**Skill perks** are wired through `skills.modifier(player, key)` at every consumer (perks test:
`tests/integration/perks.test.ts`): Stonebreaker breaks rocks one swing sooner; Smelter halves furnace time and every
5th bar from a furnace needs no coal; Tapper makes tappers 25 % faster and store 3 products; Cultivar Keeper flushes
bushes a day sooner (+20 % extra leaf); Lantern Grade gives a 15 % radiant roll on any mist morning; Steeper stretches
a brewed cup's fresh buffs ×1.5; calm buff ×(1 + 10 %/pt) friendship gained.
