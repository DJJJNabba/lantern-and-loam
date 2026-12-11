# Lantern & Loam — Kitchen, Workbench & Shops

Owner: `craftdata`. Everything here is original to this project. The data files are the source of truth; the long
tables in §2–§4 were generated from them (`npx vite-node .scratch/craftdata/report.ts -- food|craft|curve|tags|skills`,
scratch is git-ignored — re-create from this section if lost). If the data and this document disagree, the data wins.

| What | File |
|---|---|
| Kitchen rows (item + recipe in one row): intermediates, 81 dishes | `src/content/recipes/_data/kitchen.ts` |
| Tea-table rows: 12 brewed teas, 2 special brews, 9 infusions | `src/content/recipes/_data/teapot.ts` |
| Row helpers (`U` unlock shorthands, `craft()`, `foodItem()`, `foodRecipes()`) | `src/content/recipes/_data/lib.ts` |
| Items made from those rows | `src/content/items/food_ingredients.ts`, `food_dishes.ts`, `food_brews.ts` |
| New crafted items (tappers, fish trap, paper, fuel, bait) | `src/content/items/craft_equipment.ts` |
| New charms + festival hat / remedies + festival crafts | `src/content/items/craft_gear.ts`, `craft_goods.ts` |
| Fish-trap object `craft.fish_trap` | `src/content/objects/craft_placeables.ts` |
| Recipes | `src/content/recipes/cooking.ts`, `brewing.ts`, `crafting_farm.ts`, `crafting_home.ts`, `crafting_supplies.ts` |
| Shops | `src/content/shops/village.ts`, `outskirts.ts`, `festivals.ts` |
| Recipe-card prices / forge commissions / shop helpers | `src/content/shops/_recipe_cards.ts`, `_forge.ts`, `_lib.ts` |
| Skills | `src/content/skills/skills.ts` |
| Tests | `tests/content/craft.test.ts` |

## 1. At a glance

| Domain | Count |
|---|---|
| Cooked dishes (tag `dish`) | **81** (incl. 8 festival specialities, 11 travel foods) |
| Kitchen intermediates (tag `ingredient`) | 9: steamed rice, buckwheat & rice noodles, tofu, bun dough, mushroom broth, fish stock, pounded rice, ember paste |
| Brews (tag `brew`) | **23**: a cup for every one of the 12 finished teas and blends, butter tea, lullmoth tea, 9 herbal infusions |
| Recipes | **288**: 91 cook (incl. 1 alternate), 23 brew, 174 craft |
| New items | 113 food/drink + 23 crafted (tapper, brass tapper, fish trap, bark paper, lamp oil, tallow candle, 2 baits, 5 charms, straw hat, 3 remedies, 6 festival crafts) |
| Shops | 11 village/outskirts shops + 8 festival stalls |
| Skills | 6 × 10 levels, 24 perks |

Every craftable-category item in the game (23 machines, 7 farm-equipment pieces, 13 placeable lanterns, all 18 yard
craftables, tappers, fish trap) has a recipe; the tests enforce it.

### Rules for system agents (the contract)

- **Unlock semantics.** `RecipeDef.unlock` fields are alternatives: **any one** of them teaches the recipe. Several
  recipes rely on this (`{ quest: 'posy_first_tea', hearts: { npc: 'posy', min: 2 } }`, `{ hearts: bram 5, flag:
  'lantern.herd' }`). `default` = known from the start. `skill` = learned on reaching that level (also listed on the
  SkillDef level). `hearts` = learned when that bond is reached (the npc system should mail a recipe card: "From the
  kitchen of …"). `shop` = a recipe card that shop sells (price: `RECIPE_CARD_PRICE`). `flag` = learned when the shared
  flag is set (all players).
- **Stations.** `kitchen` (kitchen stove, `furn.stove`), `campfire` (`yard.campfire`; campfire recipes are also
  cookable at a kitchen), `tea_table` (`furn.tea_table`), `workbench` (`furn.workbench`); station omitted = hand-craft
  anywhere from the backpack. Cook = kind `cook`, brew = kind `brew`, everything else `craft`.
- **Tags as ingredients** accept any item with the tag; the crafting UI should prefer the cheapest matching stack and
  let the player swap. Dish tags never reuse ingredient tags (`fish_dish`, `egg_dish`, `rice_dish`, `mushroom_dish`,
  never `fish`/`egg`/`rice`/`mushroom`), so dishes can't be fed back into recipes or rites by accident.
- **Quality.** Cooked/brewed output has no quality tier. (Quality inputs are allowed and simply consumed.)
- **One food buff + one drink buff.** Eating a dish replaces the previous food buff set; a drink (`edible.drink`)
  replaces the previous drink buff set. They stack with each other and with gear.
- Emit `item:crafted` with `kind` = `craft|cook|brew`. Cooking and crafting award **no skill xp** except brewing
  (Teacraft, §9). This keeps the six skills about the field, the water and the dark.

## 2. Cooking (kitchen and campfire)

Columns: *Makes* = units per cook; *In (typ / min)* = ingredient value with tags at their median / cheapest item; *× typ* = output value ÷ typical input value. Station `campfire` recipes also cook at a kitchen.

[relay] co-op relay mounted at /relay (dev)


| Dish | Makes | Inputs | Station | Learn | Energy/HP | Buffs | Sell ea. | In (typ / min) | Out total | × typ |
|---|---|---|---|---|---|---|---|---|---|---|
| Steamed Rice `steamed_rice` | 1 | 2 Terrace Rice | campfire | start | 30/14 | — | 60 | 50 / 50 | 60 | 1.20 |
| Steamed Rice (alt) `steamed_rice_polished` | 1 | 1 Polished Rice | kitchen | start | 30/14 | — | 60 | 34 / 34 | 60 | 1.76 |
| Buckwheat Noodles `buckwheat_noodles` | 2 | 1 Buckwheat Flour | kitchen | start | 15/7 | — | 40 | 70 / 70 | 80 | 1.14 |
| Rice Noodles `rice_noodles` | 2 | 1 Rice Flour | kitchen | maribel ♥2 | 15/7 | — | 50 | 90 / 90 | 100 | 1.11 |
| Tofu `tofu` | 1 | 3 Soybean | kitchen | start | 20/9 | — | 60 | 45 / 45 | 60 | 1.33 |
| Bun Dough `bun_dough` | 2 | 1 any flour | kitchen | start | 10/5 | — | 45 | 90 / 70 | 90 | 1.00 |
| Mushroom Broth `mushroom_broth` | 1 | 2 any mushroom | kitchen | start | 25/11 | — | 100 | 90 / 60 | 100 | 1.11 |
| Fish Stock `fish_stock` | 1 | 2 any fish.small | kitchen | start | 20/9 | — | 85 | 80 / 30 | 85 | 1.06 |
| Pounded Rice `pounded_rice` | 1 | 2 Pearl Rice | kitchen | start | 30/14 | — | 80 | 64 / 64 | 80 | 1.25 |
| Ember Paste `chili_paste` | 1 | 4 Ember Pepper | kitchen | start | 5/2 | — | 100 | 80 / 80 | 100 | 1.25 |
| Ninth-Furrow Porridge `ninth_furrow_porridge` | 1 | 1 Terrace Rice, 1 any vegetable | campfire | start | 70/32 | — | 75 | 63 / 45 | 75 | 1.19 |
| Ember-Roast Sweet Potato `ember_roast_sweet_potato` | 1 | 2 Sweet Potato | campfire | start | 80/36 | warmth +1 4h | 85 | 64 / 64 | 85 | 1.33 |
| Stick-Grilled Fish `stick_grilled_fish` | 1 | 2 any fish.small | campfire | start | 75/34 | fishing +1 3h | 90 | 80 / 30 | 90 | 1.13 |
| Mushroom Skewers `mushroom_skewers` | 1 | 2 any mushroom | campfire | start | 80/36 | foraging +1 4h | 110 | 90 / 60 | 110 | 1.22 |
| Hot Toasted Nuts `hot_toasted_nuts` | 1 | 3 any nut | campfire | start | 60/27 | warmth +1 5h | 90 | 90 / 54 | 90 | 1.00 |
| Heron's Share `herons_share` | 1 | 1 any water.river, 1 any sour | campfire | kesh ♥2 | 100/45 | fishing +2 6h | 140 | 125 / 27 | 140 | 1.12 |
| Morning Rice Bowl `morning_rice_bowl` | 1 | 1 Steamed Rice, 1 Hen Egg | kitchen | start | 110/50 | speed +1 4h | 130 | 100 / 100 | 130 | 1.30 |
| Plain Broth Noodles `plain_broth_noodles` | 1 | 1 Buckwheat Noodles, 1 Mushroom Broth | kitchen | start | 120/54 | maxEnergy +20 8h | 175 | 140 / 140 | 175 | 1.25 |
| Switchback Noodles `switchback_noodles` | 1 | 1 Buckwheat Noodles, 1 Mushroom Broth, 1 any greens | kitchen | maribel ♥3 | 150/68 | speed +1 8h, foraging +1 8h | 220 | 170 / 156 | 220 | 1.29 |
| Ember Pepper Noodles `ember_noodles` | 1 | 1 Rice Noodles, 1 Ember Paste, 1 Cloudtip Scallion | kitchen | maribel ♥5 | 140/63 | attack +2 8h, warmth +1 8h | 230 | 178 / 178 | 230 | 1.29 |
| Miso Noodle Soup `miso_noodle_soup` | 2 | 2 Buckwheat Noodles, 1 Miso, 1 Tofu | kitchen | card: inn | 140/63 | maxEnergy +30 10h | 240 | 400 / 400 | 480 | 1.20 |
| Bridge Noodles `bridge_noodles` | 1 | 1 Rice Noodles, 1 Fish Stock, 1 Cloudtip Scallion | kitchen | thessaly ♥2 | 130/59 | fishing +2 8h | 200 | 163 / 163 | 200 | 1.23 |
| Sesame-Oil Noodles `sesame_noodles` | 2 | 2 Buckwheat Noodles, 1 Sesame Oil, 2 Perilla | kitchen | Farming 4 | 120/54 | farming +1 8h, speed +1 8h | 210 | 342 / 342 | 420 | 1.23 |
| Radish and Greens Soup `radish_greens_soup` | 1 | 1 Hillside Radish, 1 Pepperleaf Mustard | kitchen | start | 75/34 | farming +1 5h | 85 | 62 / 62 | 85 | 1.37 |
| Plain Miso Soup `plain_miso_soup` | 3 | 1 Miso, 1 Tofu, 1 Cloudtip Scallion | kitchen | start | 70/32 | defense +1 6h | 130 | 348 / 348 | 390 | 1.12 |
| Crayfish Pot `crayfish_pot` | 1 | 2 Stone Crayfish, 1 Fish Stock, 1 any allium | kitchen | Fishing 3 | 140/63 | fishing +1 8h, defense +1 8h | 200 | 169 / 161 | 200 | 1.18 |
| Hearth Squash Soup `hearth_squash_soup` | 2 | 1 Hearth Squash, 1 Butter | kitchen | berto ♥3 | 170/77 | maxEnergy +40 10h, warmth +1 10h | 290 | 460 / 460 | 580 | 1.26 |
| Snowroot Broth `snowroot_broth` | 1 | 2 Snowroot, 1 Frostcress | kitchen | Foraging 3 | 120/54 | warmth +2 10h | 150 | 110 / 110 | 150 | 1.36 |
| Lotus and Bean Soup `lotus_bean_soup` | 2 | 1 Lotus Root, 3 Ruby Bean | kitchen | anselm ♥4 | 140/63 | calm +1 8h | 210 | 334 / 334 | 420 | 1.26 |
| Rimecap Stew `rimecap_stew` | 1 | 2 Rimecap, 1 Snow Daikon | kitchen | Foraging 5 | 160/72 | warmth +2 10h | 240 | 190 / 190 | 240 | 1.26 |
| Kettle Buns `kettle_buns` | 4 | 2 Bun Dough, 1 Miso, 1 Frost Leek | kitchen | maribel ♥6 | 110/50 | speed +1 8h, maxEnergy +20 8h | 150 | 470 / 470 | 600 | 1.28 |
| Leek-and-Egg Buns `leek_egg_buns` | 2 | 1 Bun Dough, 1 any egg, 1 Hollow Leek | kitchen | maribel ♥2 | 80/36 | — | 75 | 140 / 105 | 150 | 1.07 |
| Sweet Bean Buns `sweet_bean_buns` | 2 | 1 Bun Dough, 1 Sweet Bean Paste | kitchen | card: pantry | 90/41 | luck +1 6h | 150 | 235 / 235 | 300 | 1.28 |
| Cedar-Cap Buns `cedar_cap_buns` | 2 | 1 Bun Dough, 2 Cedar Cap | kitchen | Foraging 2 | 80/36 | foraging +1 5h | 85 | 125 / 125 | 170 | 1.36 |
| Golden Squash Buns `golden_squash_buns` | 4 | 2 Bun Dough, 1 Hearth Squash | kitchen | card: inn | 100/45 | maxEnergy +20 8h | 125 | 390 / 390 | 500 | 1.28 |
| Glazed Eel Rice `glazed_eel_rice` | 2 | 1 Steamed Rice, 1 any eel, 1 Soy Sauce | kitchen | Fishing 6 | 200/90 | maxEnergy +50 12h, speed +1 12h | 260 | 520 / 400 | 520 | 1.00 |
| Chestnut Rice `chestnut_rice` | 1 | 2 Pearl Rice, 2 Sweet Chestnut | kitchen | posy ♥3 | 150/68 | luck +1 8h | 240 | 184 / 184 | 240 | 1.30 |
| Simmered Tofu Bowl `tofu_rice_bowl` | 2 | 1 Steamed Rice, 1 Tofu, 1 Soy Sauce | kitchen | card: pantry | 150/68 | defense +1 10h, maxHealth +10 10h | 250 | 400 / 400 | 500 | 1.25 |
| Mushroom Rice Pot `mushroom_rice_pot` | 1 | 1 Steamed Rice, 2 any mushroom | kitchen | sorrel ♥3 | 140/63 | foraging +2 8h | 180 | 150 / 120 | 180 | 1.20 |
| Ink Rice Porridge `ink_rice_porridge` | 1 | 2 Ink Rice, 1 any egg | kitchen | Farming 6 | 120/54 | luck +1 8h, calm +1 8h | 170 | 165 / 130 | 170 | 1.03 |
| Salted-Egg Porridge `salted_egg_porridge` | 1 | 1 Salted Duck Egg, 2 Terrace Rice | kitchen | posy ♥5 | 140/63 | defense +1 8h | 270 | 210 / 210 | 270 | 1.29 |
| Kraut Fried Rice `kraut_fried_rice` | 3 | 1 Ember Kraut, 2 Steamed Rice, 1 Hen Egg | kitchen | Combat 4 | 170/77 | attack +2 10h, warmth +1 10h | 300 | 720 / 720 | 900 | 1.25 |
| Perilla Rice Rolls `perilla_rice_rolls` | 2 | 1 Steamed Rice, 2 Perilla, 1 Pickles | kitchen | Farming 3 | 90/41 | speed +1 6h | 130 | 202 / 202 | 260 | 1.29 |
| Pleated Leek Dumplings `pleated_leek_dumplings` | 3 | 1 Bun Dough, 1 Frost Leek, 1 Tofu | kitchen | maribel ♥4 | 80/36 | maxEnergy +10 6h | 100 | 225 / 225 | 300 | 1.33 |
| Glass Shrimp Dumplings `glass_shrimp_dumplings` | 2 | 1 Bun Dough, 3 Glass Shrimp, 1 Cloudtip Scallion | kitchen | Fishing 2 | 70/32 | fishing +1 5h | 80 | 115 / 115 | 160 | 1.39 |
| Mistheart Dumplings `mistheart_dumplings` | 4 | 2 Bun Dough, 1 Mistheart Cabbage | kitchen | odessa ♥3 | 85/38 | farming +1 6h | 100 | 300 / 300 | 400 | 1.33 |
| Dumpling Broth `dumpling_broth` | 1 | 2 Pleated Leek Dumplings, 1 Mushroom Broth | kitchen | card: inn | 220/99 | maxEnergy +30 10h, warmth +1 10h | 380 | 300 / 300 | 380 | 1.27 |
| Salt-Crust Fish `salt_crust_fish` | 1 | 1 any fish.large, 1 Spring Salt | kitchen | Fishing 4 | 180/81 | maxEnergy +40 10h | 290 | 270 / 160 | 290 | 1.07 |
| Cedar-Smoked Trout `cedar_smoked_trout` | 1 | 1 Copperback Trout, 1 Hardwood | kitchen | hollis ♥2 | 110/50 | defense +1 10h | 130 | 90 / 90 | 130 | 1.44 |
| Miso-Glazed Carp `miso_glazed_carp` | 2 | 1 Moonscale Carp, 1 Miso | kitchen | card: fishmonger | 140/63 | defense +1 10h, maxEnergy +20 10h | 200 | 315 / 315 | 400 | 1.27 |
| Hung Smelt `hung_smelt` | 3 | 3 Snowmelt Smelt, 1 Spring Salt | kitchen | card: fishmonger | 70/40 | warmth +1 6h | 85 | 200 / 200 | 255 | 1.27 |
| Crisp-Fried Loaches `crisp_loaches` | 2 | 3 any fish.small, 1 Rice Flour | kitchen | thessaly ♥4 | 90/41 | speed +1 6h, fishing +1 6h | 110 | 210 / 135 | 220 | 1.05 |
| Chili Bank Crab `chili_bank_crab` | 1 | 2 Bank Crab, 1 Ember Paste | kitchen | Combat 3 | 130/59 | attack +2 8h, crit +2 8h | 210 | 160 / 160 | 210 | 1.31 |
| Lamplit Cave Stew `lamplit_cave_stew` | 1 | 1 any water.cave, 1 any root, 1 Mushroom Broth | kitchen | Delving 4 | 170/77 | glow +2 10h, defense +1 10h | 260 | 255 / 177 | 260 | 1.02 |
| Ninefold Hotpot `ninefold_hotpot` | 2 | 1 Mushroom Broth, 1 Tofu, 1 any greens, 1 any mushroom | kitchen | berto ♥5 | 150/68 | attack +1 10h, defense +1 10h | 150 | 235 / 206 | 300 | 1.28 |
| Ferryman's Hotpot `ferryman_hotpot` | 1 | 1 Fish Stock, 1 any fish, 1 Snow Daikon | kitchen | kesh ♥4 | 170/77 | fishing +2 10h, warmth +1 10h | 250 | 230 / 180 | 250 | 1.09 |
| Ember Pot `ember_pot` | 1 | 1 Ember Paste, 1 Tofu, 1 any mushroom, 1 Cloudtip Scallion | kitchen | Combat 6 | 170/77 | attack +2 10h, warmth +2 10h | 300 | 233 / 218 | 300 | 1.29 |
| Crock-Shelf Plate `crock_shelf_plate` | 1 | 2 Pickles, 1 Steamed Rice | kitchen | posy ♥4 | 130/59 | farming +1 8h, luck +1 8h | 340 | 280 / 280 | 340 | 1.21 |
| Smashed Cucumber `smashed_cucumber` | 2 | 2 Knotted Cucumber, 1 any sour | kitchen | Farming 1 | 60/27 | speed +1 4h | 70 | 138 / 74 | 140 | 1.01 |
| Ember Tofu `ember_tofu` | 1 | 2 Tofu, 1 Ember Paste | kitchen | tobin ♥3 | 140/63 | attack +1 8h, warmth +1 8h | 280 | 220 / 220 | 280 | 1.27 |
| Miso Tofu Skewers `miso_tofu_skewers` | 3 | 2 Tofu, 1 Miso | campfire | Farming 3 | 100/45 | defense +1 6h | 160 | 380 / 380 | 480 | 1.26 |
| Chilled Tofu `chilled_tofu` | 3 | 1 Tofu, 1 Perilla, 1 Soy Sauce | kitchen | wren ♥3 | 80/36 | calm +1 6h, focus +1 6h | 150 | 356 / 356 | 450 | 1.26 |
| Butter-Fried Boletes `butter_boletes` | 1 | 2 Russet Bolete, 1 Butter | kitchen | sorrel ♥5 | 160/72 | foraging +2 8h | 320 | 250 / 250 | 320 | 1.28 |
| Dewcap Custard `dewcap_custard` | 1 | 1 Dewcap, 2 any egg | kitchen | sable ♥3 | 110/50 | mistsight +1 10h, luck +1 10h | 230 | 210 / 140 | 230 | 1.10 |
| Wood-Ear Salad `wood_ear_salad` | 1 | 2 Lantern Ear, 1 any sour | kitchen | card: apothecary | 90/41 | speed +1 6h | 150 | 150 / 86 | 150 | 1.00 |
| Fiddlehead Fritters `fiddlehead_fritters` | 3 | 2 Fiddlehead, 1 Buckwheat Flour, 1 any oil | kitchen | Foraging 2 | 100/45 | foraging +1 6h, speed +1 6h | 130 | 350 / 310 | 390 | 1.11 |
| Hillside Fritters `hillside_fritters` | 3 | 3 any vegetable, 1 Rice Flour, 1 any oil | kitchen | Foraging 6 | 110/50 | maxEnergy +20 8h | 150 | 434 / 340 | 450 | 1.04 |
| Perilla Leaf Fritters `perilla_leaf_fritters` | 2 | 3 Perilla, 1 Rice Flour | kitchen | Farming 4 | 70/32 | luck +1 5h | 95 | 138 / 138 | 190 | 1.38 |
| Bamboo Shoot Simmer `bamboo_shoot_simmer` | 3 | 2 Bamboo Shoot, 1 Soy Sauce | kitchen | Foraging 1 | 90/41 | foraging +1 6h | 145 | 350 / 350 | 435 | 1.24 |
| Kettlewick Rice Cakes `rice_cakes` | 2 | 1 Pounded Rice | kitchen | start | 60/27 | — | 55 | 80 / 80 | 110 | 1.38 |
| Candied Chestnuts `candied_chestnuts` | 1 | 3 Sweet Chestnut, 1 any honey | kitchen | fen ♥3 | 120/54 | luck +1 8h | 340 | 330 / 270 | 340 | 1.03 |
| Honeycomb Pastries `honeycomb_pastries` | 3 | 1 any flour, 1 any honey, 1 Butter | kitchen | card: inn | 100/45 | maxEnergy +20 8h, luck +1 8h | 140 | 400 / 320 | 420 | 1.05 |
| Berry Jelly `berry_jelly` | 2 | 3 any berry, 1 any syrup | kitchen | pim ♥3 | 80/36 | calm +1 6h | 120 | 198 / 168 | 240 | 1.21 |
| Persimmon Cake `persimmon_cake` | 1 | 2 Persimmon, 1 Rice Flour, 1 any egg | kitchen | odessa ♥5 | 160/72 | luck +1 10h, farming +1 10h | 360 | 325 / 290 | 360 | 1.11 |
| Nine-Dot Honey Cakes `nine_dot_honey_cakes` | 3 | 1 any flour, 2 any honey | kitchen | yew ♥4 | 90/41 | luck +2 8h | 145 | 390 / 250 | 435 | 1.12 |
| Chilled Cloudmelon `chilled_cloudmelon` | 4 | 1 Cloudmelon | kitchen | Farming 5 | 70/32 | speed +1 5h | 105 | 340 / 340 | 420 | 1.24 |
| Sweet Red Bean Soup `red_bean_soup` | 2 | 4 Ruby Bean, 1 any honey | kitchen | card: pantry | 90/41 | calm +1 6h | 130 | 222 / 162 | 260 | 1.17 |
| Sesame Brittle `sesame_brittle` | 3 | 3 Sesame, 1 any syrup | kitchen | juno ♥3 | 60/27 | speed +1 4h | 90 | 210 / 210 | 270 | 1.29 |
| Miso Rice Balls `miso_rice_balls` | 4 | 2 Steamed Rice, 1 Miso | kitchen | card: lodge | 100/60 | maxHealth +10 10h | 120 | 380 / 380 | 480 | 1.26 |
| Delver's Loaf `delvers_loaf` | 3 | 1 Buckwheat Flour, 2 any nut, 1 Dried Fruit | kitchen | garrick ♥3 | 120/80 | defense +1 12h, mining +1 12h | 140 | 330 / 306 | 420 | 1.27 |
| Lantern Rice Crackers `rice_crackers` | 6 | 1 Rice Flour, 1 Soy Sauce | kitchen | card: lodge | 45/20 | — | 75 | 370 / 370 | 450 | 1.22 |
| Steamrest Eggs `steamrest_eggs` | 3 | 3 any egg | kitchen | card: inn | 70/32 | regen +1 2h | 70 | 225 / 120 | 210 | 0.93 |
| Tea-Smoked Eggs `tea_smoked_eggs` | 3 | 3 any egg, 1 any tea_leaf | kitchen | Teacraft 3 | 70/32 | focus +1 5h | 85 | 255 / 129 | 255 | 1.00 |
| First Flush Tea Rice `first_flush_rice` | 1 | 1 Steamed Rice, 1 First Flush Leaf, 1 Hen Egg | kitchen | card: festival_first_flush | 130/59 | teacraft +2 10h, focus +1 10h | 250 | 190 / 190 | 250 | 1.32 |
| Mistblossom Dumplings `mistblossom_dumplings` | 3 | 1 Pounded Rice, 3 Mistblossom Petal | kitchen | card: festival_mistblossom_viewing | 70/32 | luck +2 10h, calm +1 10h | 70 | 155 / 155 | 210 | 1.35 |
| Splash-Day Cold Noodles `splash_day_noodles` | 1 | 1 Buckwheat Noodles, 1 Knotted Cucumber, 1 Tassel Corn, 1 any sour | kitchen | card: festival_paddy_splash | 130/59 | speed +2 8h | 230 | 199 / 135 | 230 | 1.16 |
| Firefly Leaf Parcels `firefly_parcels` | 3 | 1 Pounded Rice, 1 any honey, 2 Mulberry Leaves | kitchen | card: festival_firefly_vigil | 70/32 | calm +2 10h, luck +1 10h | 80 | 240 / 180 | 240 | 1.00 |
| Oben's Pot `obens_pot` | 1 | 2 any root, 1 Sweet Chestnut, 1 any honey | kitchen | card: festival_harvest_table | 200/90 | maxEnergy +50 12h, luck +1 12h | 340 | 320 / 214 | 340 | 1.06 |
| Lanternfall Chestnut Soup `lanternfall_chestnut_soup` | 1 | 3 any nut, 1 Shaggy Milk | kitchen | card: festival_lanternfall | 160/72 | warmth +2 10h, luck +1 10h | 260 | 180 / 144 | 260 | 1.44 |
| Snow Fair Ginger Soup `snowfair_ginger_soup` | 1 | 2 Ginger, 1 any honey | kitchen | card: festival_steam_snow_fair | 120/54 | warmth +3 12h | 300 | 270 / 210 | 300 | 1.11 |
| Long Night Soup `long_night_soup` | 3 | 1 any vegetable, 1 any tea_leaf, 1 any fish, 1 any mushroom, 1 any egg, 1 any herb, 1 any bean, 1 any nut, 1 Spring Salt | kitchen | card: festival_long_night_kindling | 180/81 | luck +2 20h, warmth +2 20h, maxEnergy +40 20h | 150 | 418 / 213 | 450 | 1.08 |

## 3. Brewing (tea table)

Every finished tea and blend brews into two cups. Cups carry `tea_drink`, never `tea`.

| Dish | Makes | Inputs | Station | Learn | Energy/HP | Buffs | Sell ea. | In (typ / min) | Out total | × typ |
|---|---|---|---|---|---|---|---|---|---|---|
| Cup of Green Tea `brewed_green_tea` | 2 | 1 Green Tea | tea_table | start | 40/18 | focus +2 8h, speed +1 8h | 135 | 220 / 220 | 270 | 1.23 |
| Cup of Oolong `brewed_oolong_tea` | 2 | 1 Oolong Tea | tea_table | start | 45/20 | foraging +2 10h, calm +1 10h | 175 | 290 / 290 | 350 | 1.21 |
| Cup of Black Tea `brewed_black_tea` | 2 | 1 Black Tea | tea_table | start | 55/25 | maxEnergy +40 10h, focus +1 10h | 160 | 260 / 260 | 320 | 1.23 |
| Cup of White Tea `brewed_white_tea` | 2 | 1 White Tea | tea_table | Teacraft 3 | 35/16 | luck +2 10h, calm +1 10h | 165 | 270 / 270 | 330 | 1.22 |
| Bowl of Whisked Tea `brewed_powdered_tea` | 2 | 1 Powdered Tea | tea_table | Teacraft 5 | 45/20 | farming +2 6h, focus +2 6h | 170 | 280 / 280 | 340 | 1.21 |
| Cup of Brick Tea `brewed_dark_brick_tea` | 2 | 1 Dark Brick Tea | tea_table | Teacraft 7 | 60/27 | warmth +2 12h, defense +2 12h | 255 | 420 / 420 | 510 | 1.21 |
| Cup of Night Jasmine Green `brewed_jasmine_green_tea` | 2 | 1 Night Jasmine Green | tea_table | Teacraft 3 | 45/20 | calm +2 8h, luck +1 8h | 240 | 400 / 400 | 480 | 1.20 |
| Cup of Mist Plum Oolong `brewed_plum_oolong` | 2 | 1 Mist Plum Oolong | tea_table | Teacraft 4 | 48/22 | foraging +2 10h, luck +1 10h | 260 | 430 / 430 | 520 | 1.21 |
| Cup of Ginger Black `brewed_ginger_black_tea` | 2 | 1 Ginger Black | tea_table | Teacraft 4 | 60/27 | warmth +2 10h, maxEnergy +30 10h | 235 | 390 / 390 | 470 | 1.21 |
| Cup of Chrysanthemum White `brewed_chrysanthemum_white_tea` | 2 | 1 Chrysanthemum White | tea_table | Teacraft 6 | 38/17 | luck +3 10h | 285 | 470 / 470 | 570 | 1.21 |
| Cup of Toasted Rice Tea `brewed_toasted_rice_tea` | 2 | 1 Toasted Rice Tea | tea_table | Teacraft 2 | 50/23 | maxEnergy +30 8h, farming +1 8h | 205 | 340 / 340 | 410 | 1.21 |
| Cup of Sunfruit Black `brewed_sunfruit_black_tea` | 2 | 1 Sunfruit Black | tea_table | Teacraft 6 | 52/23 | speed +1 10h, fishing +2 10h | 260 | 430 / 430 | 520 | 1.21 |
| Butter Tea `butter_tea` | 2 | 1 Black Tea, 1 Butter, 1 Spring Salt | tea_table | bram ♥3 | 90/41 | warmth +3 12h, maxEnergy +40 12h | 280 | 470 / 470 | 560 | 1.19 |
| Lullmoth Tea `lullmoth_tea` | 2 | 1 Chrysanthemum, 1 Lull Dust | tea_table | Teacraft 7 | 30/14 | regen +2 10h, calm +1 10h | 95 | 155 / 155 | 190 | 1.23 |
| Roasted Buckwheat Tea `roasted_buckwheat_tea` | 3 | 4 Buckwheat | tea_table | start | 30/14 | maxEnergy +15 6h, focus +1 6h | 30 | 72 / 72 | 90 | 1.25 |
| Brookmint Infusion `brookmint_infusion` | 2 | 2 Brookmint | tea_table | Foraging 1 | 25/11 | fishing +1 5h, focus +1 5h | 30 | 48 / 48 | 60 | 1.25 |
| Goatsthyme Infusion `goatsthyme_infusion` | 2 | 3 Goatsthyme | tea_table | bram ♥2 | 25/11 | defense +1 5h, warmth +1 5h | 35 | 60 / 60 | 70 | 1.17 |
| Wardwort Tisane `wardwort_tisane` | 2 | 2 Wardwort | tea_table | maren ♥2 | 20/40 | maxHealth +15 6h, regen +1 6h | 55 | 90 / 90 | 110 | 1.22 |
| Thornhip Infusion `thornhip_infusion` | 2 | 3 Thornhip | tea_table | Foraging 3 | 30/14 | maxEnergy +20 8h, warmth +1 8h | 45 | 78 / 78 | 90 | 1.15 |
| Mist Sorrel Cooler `mist_sorrel_cooler` | 2 | 2 Mist Sorrel, 1 any honey | tea_table | sorrel ♥2 | 35/16 | speed +2 5h | 120 | 230 / 170 | 240 | 1.04 |
| Hushberry Cordial `hushberry_cordial` | 2 | 3 Hushberry | tea_table | yew ♥2 | 30/14 | calm +2 8h | 60 | 105 / 105 | 120 | 1.14 |
| Glimmerfern Night Tea `glimmerfern_night_tea` | 2 | 2 Glimmerfern | tea_table | lune ♥3 | 25/11 | glow +2 8h, calm +1 8h | 65 | 110 / 110 | 130 | 1.18 |
| Kettle Orchid Steep `kettle_orchid_steep` | 2 | 1 Kettle Orchid | tea_table | Teacraft 5 | 25/11 | luck +1 6h, calm +1 6h | 45 | 70 / 70 | 90 | 1.29 |

## 4. Crafting (workbench and hand)

`hand` = no station needed.

[relay] co-op relay mounted at /relay (dev)

### 4.1 Farm: machines, irrigation, scare, tapping, traps, fertilizer
| Recipe | Makes | Inputs | Station | Learn | Group |
|---|---|---|---|---|---|
| Withering Rack `withering_rack` | 1 | 20 Bamboo, 5 Fiber | workbench | posy ♥2 / quest posy_first_tea | tea_machines |
| Rolling Table `rolling_table` | 1 | 30 Wood, 1 Hardwood | workbench | posy ♥2 / quest posy_first_tea | tea_machines |
| Oxidation Basket `oxidation_basket` | 1 | 15 Bamboo, 10 Fiber | workbench | posy ♥2 / quest posy_first_tea | tea_machines |
| Firing Pan `firing_pan` | 1 | 1 Copper Bar, 10 Clay | workbench | posy ♥2 / quest posy_first_tea | tea_machines |
| Stone Tea Mill `stone_mill` | 1 | 30 Stone, 2 Hardwood | workbench | Teacraft 5 | tea_machines |
| Tea Cellar Shelf `tea_cellar_shelf` | 1 | 20 Wood, 10 Clay, 2 Hardwood | workbench | Teacraft 6 | tea_machines |
| Drying Rack `drying_rack` | 1 | 15 Bamboo, 10 Fiber | workbench | start | machines |
| Pickling Crock `pickling_crock` | 1 | 20 Clay, 5 Stone | workbench | Farming 2 | machines |
| Preserves Pot `preserves_pot` | 1 | 1 Copper Bar, 15 Clay | workbench | Farming 3 | machines |
| Grain Mill `mill` | 1 | 40 Stone, 10 Wood | workbench | Farming 3 | machines |
| Bee Hive `bee_hive` | 1 | 25 Wood, 2 Resin | workbench | Farming 3 | machines |
| Oil Press `oil_press` | 1 | 20 Wood, 1 Iron Bar | workbench | Farming 4 | machines |
| Charcoal Kiln `charcoal_kiln` | 1 | 20 Clay, 10 Stone | workbench | Farming 4 | machines |
| Vinegar Jar `vinegar_jar` | 1 | 15 Clay, 1 Resin | workbench | Farming 5 | machines |
| Miso Vat `miso_vat` | 1 | 25 Wood, 10 Stone, 2 Hardwood | workbench | Farming 5 | machines |
| Fermenting Cask `fermenting_cask` | 1 | 30 Wood, 5 Bamboo, 1 Hardwood | workbench | Farming 6 | machines |
| Seed Sorter `seed_maker` | 1 | 20 Wood, 1 Iron Bar, 5 Fiber | workbench | Farming 8 | machines |
| Rice Polisher `rice_polisher` | 1 | 20 Wood, 5 Bamboo | workbench | anselm ♥3 | machines |
| Incense Roller `incense_roller` | 1 | 10 Wood, 5 Resin | workbench | yew ♥2 | machines |
| Butter Churn `churn` | 1 | 20 Wood | workbench | bram ♥2 | machines |
| Cheese Press `cheese_press` | 1 | 25 Wood, 1 Copper Bar | workbench | bram ♥3 | machines |
| Loom `loom` | 1 | 40 Wood, 5 Hardwood | workbench | bram ♥5 / flag lantern.herd | machines |
| Furnace `furnace` | 1 | 25 Stone, 10 Clay, 5 Copper Ore | workbench | Delving 1 | machines |
| Bamboo Flume `bamboo_flume` | 5 | 5 Bamboo, 2 Fiber | workbench | start | irrigation |
| Flume Gate `flume_gate` | 1 | 2 Bamboo, 5 Wood | workbench | start | irrigation |
| Drip Head `drip_head` | 1 | 2 Clay, 1 Bamboo, 1 Copper Bar | workbench | Farming 3 | irrigation |
| Paddy Sluice `paddy_sluice` | 1 | 10 Stone, 5 Wood, 2 Bamboo | workbench | anselm ♥2 | irrigation |
| Scare-Chime `scare_chime` | 1 | 10 Bamboo, 2 Fiber, 1 Stone | workbench | start | scare |
| Bronze Scare-Chime `bronze_scare_chime` | 1 | 2 Copper Bar, 10 Wood | workbench | tobin ♥3 | scare |
| Straw Watcher `yard_scarecrow_post` | 1 | 3 Wood, 8 Fiber | workbench | start | scare |
| Mushroom Log `mushroom_log` | 1 | 10 Hardwood, 1 Moss | workbench | sorrel ♥2 | farm |
| Tapper `tapper` | 1 | 30 Wood, 1 Copper Bar | workbench | Foraging 3 | farm |
| Brass Tapper `brass_tapper` | 1 | 10 Hardwood, 3 Copper Bar, 1 Iron Bar | workbench | Foraging 8 | farm |
| Bamboo Fish Trap `fish_trap` | 1 | 15 Bamboo, 10 Fiber, 5 Reed | workbench | Fishing 3 | farm |
| Loam Fertilizer `loam_fertilizer` | 2 | 2 Fiber, 1 Moss | workbench | start | fertilizer |
| Loam Fertilizer `loam_fertilizer_pondweed` | 2 | 3 Clump of Pondweed | workbench | start | fertilizer |
| Loam Fertilizer `loam_fertilizer_moss_tuft` | 3 | 3 Moss Tuft, 1 Fiber | workbench | Delving 2 | fertilizer |
| Quickroot Tonic `quickroot_tonic` | 1 | 2 Fiber, 1 Sap | workbench | Farming 2 | fertilizer |
| Dew Moss `dew_moss` | 1 | 3 Moss, 1 Clay | workbench | Farming 2 | fertilizer |
| Rich Loam `rich_loam` | 1 | 2 Loam Fertilizer, 1 Clay, 1 Coal | workbench | Farming 4 | fertilizer |
| Rich Loam `rich_loam_ash` | 2 | 2 Loam Fertilizer, 1 Ash Down | workbench | Farming 4 | fertilizer |
| Deep Dew Moss `deep_dew_moss` | 1 | 2 Dew Moss, 1 Clay | workbench | Farming 6 | fertilizer |
| Swiftroot Tonic `swiftroot_tonic` | 1 | 1 Quickroot Tonic, 1 Resin, 1 Iron Bar | workbench | Farming 7 | fertilizer |
| Swiftroot Tonic `swiftroot_tonic_slime` | 2 | 2 Quickroot Tonic, 1 Glow Slime | workbench | Farming 7 | fertilizer |
| Mist Tonic `mist_tonic` | 1 | 1 Mistblossom Petal, 1 Moss, 1 Clay | workbench | Teacraft 4 | fertilizer |
| Spirit Loam `spirit_loam` | 1 | 2 Rich Loam, 1 Mistmote Lichen | workbench | flag lantern.grove | fertilizer |

### 4.2 Home and yard: stations, storage, fences, paths, lanterns, decor, furniture
| Recipe | Makes | Inputs | Station | Learn | Group |
|---|---|---|---|---|---|
| Workbench `workbench` | 1 | 30 Wood, 15 Stone | workbench | start | stations |
| Chest `chest` | 1 | 40 Wood, 5 Fiber | workbench | start | storage |
| Campfire `yard_campfire` | 1 | 10 Stone, 10 Wood | workbench | start | stations |
| Tea Table `tea_table` | 1 | 20 Wood, 2 Hardwood, 5 Clay | workbench | Teacraft 1 | stations |
| Kitchen Stove `kitchen_stove` | 1 | 30 Clay, 20 Stone, 1 Iron Bar | workbench | berto ♥4 | stations |
| Shipping Crate `yard_shipping_crate` | 1 | 30 Wood, 5 Fiber | workbench | start | storage |
| Compost Bin `yard_compost_bin` | 1 | 20 Wood, 10 Fiber | workbench | start | storage |
| Feed Trough `yard_feed_trough` | 1 | 15 Wood | workbench | bram ♥1 | storage |
| Water Trough `yard_water_trough` | 1 | 15 Stone, 5 Wood | workbench | bram ♥1 | storage |
| Rope Fence `fence_rope` | 4 | 4 Fiber, 1 Wood | workbench | start | fences |
| Bamboo Fence `fence_bamboo` | 4 | 3 Bamboo | workbench | start | fences |
| Cedar Fence `fence_wood` | 4 | 5 Wood | workbench | start | fences |
| Dry-Stone Wall `fence_stone` | 4 | 6 Stone | workbench | ilka ♥2 | fences |
| Bamboo Gate `gate_bamboo` | 1 | 6 Bamboo, 2 Fiber | workbench | start | fences |
| Cedar Gate `gate_wood` | 1 | 10 Wood | workbench | start | fences |
| Gravel Path `path_gravel` | 4 | 2 Stone | workbench | start | paths |
| Stepping Stones `path_stepping_stone` | 2 | 2 Stone | workbench | start | paths |
| Plank Walk `path_plank` | 2 | 2 Wood | workbench | start | paths |
| Flagstone Path `path_flagstone` | 2 | 4 Stone | workbench | ilka ♥1 | paths |
| Brick Path `path_brick` | 2 | 3 Clay, 1 Coal | workbench | stellan ♥2 | paths |
| Candle Cluster `lantern_candle_cluster` | 1 | 2 Resin, 1 Fiber | workbench | start | lighting |
| Candle Cluster `lantern_candle_cluster_tallow` | 2 | 1 Tallow Lump, 1 Fiber | workbench | start | lighting |
| Amber Paper Lantern `lantern_paper_amber` | 1 | 2 Bark Paper, 2 Bamboo, 1 Resin | workbench | start | lighting |
| Red Paper Lantern `lantern_paper_red` | 1 | 2 Bark Paper, 2 Bamboo, 1 Resin, 2 Ember Pepper | workbench | lune ♥2 | lighting |
| Blossom Lantern `lantern_paper_pink` | 1 | 2 Bark Paper, 2 Bamboo, 1 Resin, 2 Mistblossom Petal | workbench | lune ♥2 | lighting |
| Tea-green Lantern `lantern_paper_green` | 1 | 2 Bark Paper, 2 Bamboo, 1 Resin, 2 any herb | workbench | lune ♥3 | lighting |
| Spirit-blue Lantern `lantern_paper_blue` | 1 | 2 Bark Paper, 2 Bamboo, 1 Resin, 1 Mistglass | workbench | lune ♥6 / flag lantern.craft | lighting |
| Floating Lantern `lantern_floating` | 2 | 1 Bark Paper, 1 Bamboo, 1 Resin | workbench | card: festival_lanternfall | lighting |
| Hanging Lantern Pole `lantern_hanging_pole` | 1 | 6 Bamboo, 2 Bark Paper, 1 Resin | workbench | Foraging 2 | lighting |
| Paper Floor Lamp `lantern_floor_lamp` | 1 | 6 Wood, 2 Bark Paper, 1 Resin | workbench | card: carpentry | lighting |
| Lantern Post `lantern_post` | 1 | 10 Wood, 1 Copper Bar, 1 Bark Paper | workbench | Farming 1 | lighting |
| Lantern String Post `lantern_string_post` | 1 | 8 Wood, 3 Bark Paper, 1 Copper Bar | workbench | lune ♥4 | lighting |
| Small Stone Lantern `lantern_stone_small` | 1 | 20 Stone, 1 Coal | workbench | stellan ♥2 | lighting |
| Tall Stone Lantern `lantern_stone_tall` | 1 | 40 Stone, 1 Iron Bar, 1 Coal | workbench | stellan ♥5 | lighting |
| Wooden Sign `yard_sign` | 1 | 5 Wood | workbench | start | yard |
| Hay Bale `yard_hay_bale` | 1 | 2 Hay | workbench | start | yard |
| Wood Pile `yard_wood_pile` | 1 | 15 Wood | workbench | start | yard |
| Rain Barrel `yard_barrel` | 1 | 12 Wood, 1 Copper Bar | workbench | Farming 2 | yard |
| Cedar Bench `yard_bench` | 1 | 15 Wood | workbench | ilka ♥1 | yard |
| Flower Box `yard_flower_box` | 1 | 8 Wood, 2 any flower | workbench | Farming 2 | yard |
| Trellis Arch `yard_trellis_arch` | 1 | 12 Bamboo, 6 Fiber | workbench | Farming 5 | yard |
| Bird Bath `yard_bird_bath` | 1 | 20 Stone | workbench | juno ♥2 | yard |
| Stone Basin `yard_stone_basin` | 1 | 25 Stone, 2 Moss | workbench | stellan ♥3 | yard |
| Wind Chime `yard_wind_chime` | 1 | 1 Copper Bar, 4 Bamboo | workbench | tobin ♥2 | yard |
| Wind Chime `yard_wind_chime_bell` | 2 | 1 Bell Shard, 4 Bamboo | workbench | tobin ♥2 | yard |
| Picnic Mat `yard_picnic_mat` | 1 | 15 Fiber, 5 Reed | workbench | card: festival_mistblossom_viewing | yard |
| Straw Skep `yard_bee_skep_decor` | 1 | 12 Fiber, 4 Reed | workbench | Farming 3 | yard |
| Kennel `yard_kennel` | 1 | 30 Wood, 2 Hardwood | workbench | hollis ♥3 | yard |
| Stool `furn_stool` | 1 | 8 Wood | workbench | start | furniture |
| Low Table `furn_low_table` | 1 | 20 Wood, 1 Hardwood | workbench | ilka ♥2 | furniture |
| Side Table `furn_side_table` | 1 | 12 Wood | workbench | start | furniture |
| Bench `furn_bench` | 1 | 18 Wood | workbench | ilka ♥1 | furniture |
| Vermilion Cushion `furn_cushion_red` | 1 | 6 Fiber, 1 Ember Pepper | workbench | start | furniture |
| Indigo Cushion `furn_cushion_indigo` | 1 | 6 Fiber, 1 Hushberry | workbench | start | furniture |
| Tea-Green Cushion `furn_cushion_green` | 1 | 6 Fiber, 1 any herb | workbench | start | furniture |
| Gold Cushion `furn_cushion_gold` | 1 | 6 Fiber, 1 Chrysanthemum | workbench | start | furniture |
| Plum Cushion `furn_cushion_plum` | 1 | 6 Fiber, 1 Climbing Grape | workbench | start | furniture |
| Produce Basket `furn_basket` | 1 | 6 Bamboo | workbench | start | furniture |
| Rice Sack `furn_sack_rice` | 1 | 8 Fiber, 5 Terrace Rice | workbench | start | furniture |
| Crate `furn_crate` | 1 | 8 Wood | workbench | start | furniture |
| Barrel `furn_barrel` | 1 | 15 Wood, 1 Copper Bar | workbench | Farming 2 | furniture |
| Storage Crock `furn_crock` | 1 | 12 Clay | workbench | Farming 2 | furniture |
| Tea Chest `furn_tea_chest` | 1 | 10 Wood, 2 Bark Paper | workbench | Teacraft 2 | furniture |
| Drying Herbs `furn_hanging_herbs` | 1 | 4 any herb, 2 Fiber | workbench | sorrel ♥1 | furniture |
| Wall Shelf `furn_wall_shelf` | 1 | 10 Wood | workbench | start | furniture |
| Striped Rug `furn_rug_woven` | 1 | 20 Reed, 10 Fiber | workbench | Foraging 4 | furniture |
| Small Lantern Rug `furn_rug_small` | 1 | 1 Angora Yarn | workbench | bram ♥4 | furniture |
| Potted Fern `furn_plant_fern` | 1 | 2 Fiddlehead, 4 Clay | workbench | Foraging 2 | furniture |
| Potted Bamboo `furn_plant_bamboo` | 1 | 1 Bamboo Rhizome, 6 Clay | workbench | Foraging 4 | furniture |
| Bonsai Pine `furn_bonsai_pine` | 1 | 1 Pine Cone, 10 Clay, 3 Moss | workbench | Foraging 8 | furniture |
| Bonsai Maple `furn_bonsai_maple` | 1 | 1 Maple Key, 10 Clay, 3 Moss | workbench | Foraging 8 | furniture |
| Wave Vase `furn_vase_round` | 1 | 10 Clay | workbench | ilka ♥3 | furniture |
| Seasonal Branches `furn_vase_branches` | 1 | 1 Wave Vase, 3 Ember Leaf | workbench | ilka ♥3 | furniture |
| Candle Stand `furn_candle_stand` | 1 | 1 Copper Bar, 2 Resin | workbench | lune ♥1 | furniture |
| Table Lantern `furn_lantern_table` | 1 | 4 Wood, 2 Bark Paper, 1 Resin | workbench | lune ♥2 | furniture |
| Paper Floor Lamp `furn_lamp_paper` | 1 | 5 Bamboo, 3 Bark Paper, 1 Resin | workbench | lune ♥3 | furniture |
| Red Hanging Lantern `furn_lantern_hanging_red` | 1 | 2 Bark Paper, 2 Ember Pepper, 1 Resin | workbench | lune ♥5 | furniture |
| Mistglass Lamp `furn_spirit_lamp` | 1 | 3 Mistglass, 1 Veilbloom, 1 Silver Bar | workbench | flag lantern.moon | furniture |
| Sunken Hearth `furn_hearth_pit` | 1 | 40 Stone, 10 Clay, 2 Embershard | workbench | stellan ♥6 | furniture |

### 4.3 Supplies: paper, bait, tackle, recycling, fuel, remedies, gear, charms, festival crafts
| Recipe | Makes | Inputs | Station | Learn | Group |
|---|---|---|---|---|---|
| Bark Paper `bark_paper` | 2 | 4 Fiber, 1 Sap | workbench | start | materials |
| Bark Paper `bark_paper_mulberry` | 3 | 4 Mulberry Leaves, 1 Sap | workbench | start | materials |
| Bran Ball `bran_ball` | 4 | 1 Grain Mash | workbench | Fishing 2 | bait |
| Hopper Bait `hopper_bait` | 3 | 1 any bug | workbench | juno ♥2 | bait |
| Glowmoss Bait `glowmoss_bait` | 3 | 2 Moss Tuft, 1 Fiber | workbench | Fishing 4 | bait |
| Glowmoss Bait `glowmoss_bait_slime` | 5 | 1 Glow Slime, 1 Fiber | workbench | Fishing 4 | bait |
| Dewcap Paste `dewcap_paste` | 3 | 1 Dewcap, 1 Rice Flour | workbench | Fishing 6 / sorrel ♥4 | bait |
| Sinker Dough `sinker_dough` | 4 | 1 Rice Flour, 2 Stone | workbench | Fishing 7 | bait |
| Rootnose Bait `root_bait` | 5 | 2 Rootnose Whisker | workbench | Fishing 1 | bait |
| Seam-Fin Lure `fin_bait` | 4 | 1 Seam-Eel Fin | workbench | Fishing 8 | bait |
| Cork Float `cork_float` | 1 | 3 Wood, 1 Resin | workbench | Fishing 1 | tackle |
| Split Sinker `split_sinker` | 3 | 1 Copper Bar | workbench | Fishing 3 | tackle |
| Brass Spinner `brass_spinner` | 1 | 2 Copper Bar, 1 Cave Pearl | workbench | Fishing 5 | tackle |
| Silk Leader `silk_leader` | 2 | 1 Silk Cocoon | workbench | Fishing 6 | tackle |
| Bell Float `bell_float` | 1 | 1 Bell Shard, 2 Wood | workbench | tobin ♥4 | tackle |
| Red Cord Knot `red_cord_knot` | 1 | 5 Fiber, 1 Ochre Nodule, 1 Silk Cocoon | workbench | Fishing 9 | tackle |
| Wood `recycle_driftwood` | 3 | 1 Driftwood | workbench | start | recycling |
| Fiber `recycle_tangled_line` | 3 | 1 Tangled Line | workbench | start | recycling |
| Fiber `recycle_sandal` | 2 | 1 Waterlogged Sandal | workbench | start | recycling |
| Bark Paper `recycle_lantern_paper` | 1 | 2 Soggy Lantern Paper | workbench | start | recycling |
| Clay `recycle_teacup` | 2 | 1 Cracked Teacup | workbench | start | recycling |
| Lamp Oil `lamp_oil` | 4 | 1 any oil | workbench | lune ♥1 | fuel |
| Tallow Candle `tallow_candle` | 2 | 1 Tallow Lump, 1 Fiber | workbench | Delving 3 | fuel |
| Wardwort Salve `wardwort_salve` | 2 | 2 Wardwort, 1 Moss | workbench | maren ♥1 | remedies |
| Ember Salve `ember_salve` | 2 | 1 Wyrm Scale, 1 Wardwort | workbench | maren ♥4 | remedies |
| Dreamless Draught `dreamless_draught` | 1 | 1 Gloom Essence, 2 Hushberry | workbench | sorrel ♥6 | remedies |
| Moss Knot `charm_moss_knot` | 1 | 10 Moss Tuft, 3 Fiber | workbench | Combat 1 | gear |
| Wick Bead `charm_wick_bead` | 1 | 6 Wick Dust, 1 Cellar Quartz | workbench | Delving 2 | gear |
| Bat-Felt Hood `hat_felt_hood` | 1 | 8 Bat Felt, 5 Fiber | workbench | Combat 2 | gear |
| Eft-Skin Boots `boots_eft_skin` | 1 | 6 Eft Tail, 4 Fiber | workbench | Combat 3 | gear |
| Crab-Plate Helm `hat_crab_helm` | 1 | 6 Crab Plate, 1 Copper Bar | workbench | Combat 4 | gear |
| Crab-Claw Charm `charm_crab_claw` | 1 | 4 Crab Plate, 2 Fiber | workbench | Combat 5 | gear |
| Echo Bell `charm_echo_bell` | 1 | 5 Bell Shard, 1 Copper Bar | workbench | tobin ♥5 | gear |
| Mistglass Visor `hat_mistglass_visor` | 1 | 4 Mistglass, 3 Lurcher Fur, 1 Silver Bar | workbench | Delving 6 | gear |
| Glasswing Boots `boots_glasswing` | 1 | 6 Glasswing Scale, 1 Silver Bar | workbench | Combat 6 | gear |
| Leveret-Fur Boots `boots_leveret` | 1 | 6 Leveret Tuft, 1 Angora Yarn | workbench | Combat 8 | gear |
| Ember Heart `charm_ember_heart` | 1 | 5 Embershard, 4 Ember Carapace, 1 Gold Bar | workbench | Combat 9 | gear |
| Seed-Knot Cord `charm_seed_knot` | 1 | 10 Fiber, 9 any seed | workbench | Farming 5 | charms |
| Cedar Token `charm_cedar_token` | 1 | 3 Hardwood, 1 Cedar Balm | workbench | Foraging 5 | charms |
| Carved Float Bead `charm_float_bead` | 1 | 2 Wood, 1 Cork Float, 1 Ochre Nodule | workbench | kesh ♥3 | charms |
| Tea-Bud Pendant `charm_tea_bud` | 1 | 3 Silver Bud, 2 Resin, 1 Silver Bar | workbench | ysolde ♥4 | charms |
| Hearth Pebble `charm_hearth_pebble` | 1 | 1 Embershard, 5 Stone | workbench | Delving 5 | charms |
| Flag Ribbon `flag_ribbon` | 2 | 3 Fiber, 1 any herb | workbench | card: festival_first_flush | festival |
| Petal Garland `petal_garland` | 1 | 5 Mistblossom Petal, 2 Fiber | workbench | card: festival_mistblossom_viewing | festival |
| Ribboned Straw Hat `ribboned_straw_hat` | 1 | 10 Reed, 5 Fiber | workbench | card: festival_paddy_splash | festival |
| Vigil Lantern Hood `vigil_lantern_hood` | 1 | 1 Bark Paper, 1 Hushberry | workbench | card: festival_firefly_vigil | festival |
| Rice Sheaf Bundle `rice_sheaf_bundle` | 1 | 5 any grain, 2 Fiber | workbench | card: festival_harvest_table | festival |
| Steamrest Bath Salts `bath_salts` | 2 | 2 Spring Salt, 1 any herb | workbench | card: festival_steam_snow_fair | festival |
| Nine-Dot Paper Cut `nine_dot_cutout` | 3 | 1 Bark Paper | workbench | card: festival_long_night_kindling | festival |

## 4b. Crafting notes

- **Smelting needs no recipes.** The furnace (`machine.furnace`, farmdata) already carries one process per row of
  `SMELTING` (depths.md §2.1: 5 ore + coal → bar, moonsteel 2 coal). The charcoal kiln makes coal from 10 wood.
- **Deviations from economy.md §9:** firing pan costs 1 copper bar (not iron) and comes with Posy's tea lesson with
  the other three tea machines — without it the tea chain makes no finished tea until floor 11. Cheese press, churn
  and loom are tied to Bram's friendship (he sells the animals); the loom is also taught by the Herd lantern.
- **Alternate recipes** use the Depths and the junk table: loam fertilizer from pondweed or moss tufts, rich loam with
  ash down, swiftroot with glow slime, glowmoss bait from glow slime, candles from tallow, wind chimes from bell
  shards, bark paper from mulberry leaves, and five junk-recycling recipes (driftwood → wood, tangled line and sandals
  → fiber, soggy lantern paper → bark paper, cracked teacup → clay).
- **Lantern colours** are the dye you fold into the bark paper: amber (none), red (ember pepper), pink (mistblossom
  petals), green (any herb), blue (mistglass; Lune 6 bonds or the Craft lantern).
- **Forge commissions** (`shops/_forge.ts` `FORGE_COMMISSIONS`): moonsteel helm (3 moonsteel bars + vein core, 4,000,
  2 days), moonsteel sabatons (2 bars + vein core, 3,500, 2 days), moonsteel longblade (3 bars + dreamstone, 6,000,
  3 days), all after `lantern.stone`. Tool upgrades stay in `TOOL_UPGRADES` (tools.ts). Geode cracking is 25 chimes
  (`GEODE_CRACK_PRICE`) at the forge or the Lodge.
- **Hand-lantern fuel.** `lamp_oil` (4 from any oil, Lune 1) and `tallow_candle` (2 from a tallow lump) carry effect
  `lantern_fuel` with `value` = minutes of light. Whether the hand lantern burns fuel at all is the player/delving
  system's call (open question §11); if it does, 240/180 minutes per unit is the intended budget and both also relight
  dead vault lanterns.

## 5. The unlock curve (one player, typical pace)

| When | What opens | Why it feels good |
|---|---|---|
| **Day 1** | Workbench, chest, campfire, shipping crate, compost bin, fences/gates/basic paths, scare chime, bamboo flumes and flume gates, drying rack, loam fertilizer, bark paper, amber paper lantern, candle cluster, stool/cushions/basket/shelves, junk recycling. Campfire cooking: porridge, roast sweet potato, stick-grilled fish, mushroom skewers, toasted nuts; steamed rice. | Day one you can water by flume, light the yard, cook over a fire and furnish a room. |
| **Week 1–2** | Farming 1–2 (crock, quickroot, dew moss, lantern post), Foraging 1–2, Fishing 1–2 (root bait, cork float, bran balls), Delving 1 → furnace. First hearts: Maribel 2 (rice noodles, leek-and-egg buns), Ilka 1–2, Lune 1–2 (red/pink lanterns), Bram 1 (troughs), Kesh 2 (Heron's Share), Posy 2 → the tea machines. Recipe cards at the Pantry (sweet bean buns, tofu bowl, red bean soup). | Every villager you get to know teaches you something from their own trade. |
| **Spring 13 / 26** | First Flush and Mistblossom stalls: first-flush rice, flag ribbon, mistblossom dumplings, petal garland, picnic mat. | Festivals are where speciality recipes live. |
| **Summer Y1** | Farming 3–4 (preserves, mill, bee hive, drip heads, oil press, kiln, rich loam), Foraging 3 (tappers), Fishing 3 (fish traps), Teacraft 1–3 (tea table, cups, white/jasmine), Anselm 2–3 (paddy sluice, rice polisher), Bram 2–3 (churn, cheese press, butter tea), the inn's cards once Steamrest is visited. | Machines arrive as the money to fill them does (economy.md §3). |
| **Autumn Y1** | Farming 5–6 (vinegar, miso vat, cask), Teacraft 4–6 (mist tonic, stone mill, cellar shelf, blends), Combat/Delving 3–5 (crab helm, eft boots, tallow candles, cave stew), Maribel 4–6 (dumplings, ember noodles, Kettle Buns), Harvest Table and Lanternfall cards. | The slow, high-multiplier machines line up with the first big cash. |
| **Winter Y1** | The delving season: Combat/Delving 5–6 (crab claw, hearth pebble, visor, glasswing boots), Lodge travel food (rice balls, crackers), Garrick 3 (Delver's Loaf), Steam & Snow and Long Night cards, Stellan 5 (tall stone lantern). | Winter food is warmth and travel food for the Stair. |
| **Year 2** | Farming 7–8 (swiftroot, seed sorter), Foraging 8 (brass tapper, bonsai), Fishing 6–9 (dewcap paste, sinker dough, seam-fin lure, red cord knot), Combat 8–9 (leveret boots, ember heart), Teacraft 7 (brick tea, lullmoth tea), lantern-gated recipes (spirit loam, blue lanterns, spirit lamp), Fen's wardenroot, Night Market. | The long tail is mastery and decoration. |

### Who teaches what (friendship unlocks, 86 recipes)

| Villager | Bonds → recipe |
|---|---|
| Maribel | 2 rice noodles, leek-and-egg buns · 3 Switchback noodles · 4 pleated leek dumplings · 5 ember pepper noodles · 6 **Kettle Buns** |
| Posy | 2 the four tea machines (or her quest `posy_first_tea`) · 3 chestnut rice · 4 crock-shelf plate · 5 salted-egg porridge |
| Berto | 3 hearth squash soup · 4 kitchen stove · 5 Ninefold hotpot (and five recipe cards at the inn) |
| Sorrel | 1 hanging herbs · 2 mist sorrel cooler, mushroom log · 3 mushroom rice pot · 4 dewcap paste (alt) · 5 butter-fried boletes · 6 dreamless draught |
| Lune | 1 candle stand, lamp oil · 2 red & pink lanterns, lantern table · 3 green lantern, paper lamp, glimmerfern tea · 4 string post · 5 red hanging lantern · 6 blue lantern |
| Stellan | 2 brick path, small stone lantern · 3 stone basin · 5 tall stone lantern · 6 hearth pit |
| Ilka | 1 flagstone path, benches · 2 stone fence, low table · 3 vases |
| Tobin | 2 wind chimes · 3 bronze scare chime, ember tofu · 4 bell float · 5 echo bell charm |
| Bram | 1 troughs · 2 churn, goatsthyme infusion · 3 cheese press, butter tea · 4 small rug · 5 loom |
| Anselm | 2 paddy sluice · 3 rice polisher · 4 lotus and bean soup |
| Kesh | 2 Heron's Share · 3 carved float bead · 4 Ferryman's hotpot |
| Thessaly | 2 bridge noodles · 4 crisp-fried loaches |
| Maren | 1 wardwort salve · 2 wardwort tisane · 4 ember salve |
| Odessa | 3 Mistheart dumplings · 5 persimmon cake |
| Yew | 2 incense roller, hushberry cordial · 4 nine-dot honey cakes |
| Juno | 2 bird bath, hopper bait · 3 sesame brittle |
| Hollis | 2 cedar-smoked trout · 3 kennel |
| Garrick 3 Delver's Loaf · Fen 3 candied chestnuts · Pim 3 berry jelly · Wren 3 chilled tofu · Sable 3 dewcap custard · Ysolde 4 tea-bud pendant | |

Of all 288 recipes: 67 are known from the start, 102 come from skill levels, 86 from friendship, 31 are recipe cards (§6) and 2 from lantern flags (some have a fallback, see §1).

## 6. Shops

Conventions (`shops/_lib.ts`): hours in minutes, `closed` 0 = Mon; `when` is rolled once a day at restock (so
`chance` = daily rotation; hearts/skill are checked for the browsing player); `stock` = per day, shared in co-op;
default price = `buyPrice ?? price × 2`; **no entry sells below its ship price** (tested). Recipe cards are listed
automatically from `unlock.shop`. Shops buy at `buys.mult` × the item's quality-adjusted sell price.

| Shop | Keeper | Hours / closed | Sells | Buys |
|---|---|---|---|---|
| `pantry` Quince Pantry | Odessa | 09–17, Sun | seeds by season (spring 10, summer 17, autumn 16, winter 5); paddy seeds after Anselm 2 (streamroot Anselm 4); crocus & orchid seeds after `lantern.loam`; six fruit saplings (1/day); flour, tofu, noodles, eggs, spring salt, miso, soy sauce, bark paper, bug net. Cards: sweet bean buns, tofu bowl, red bean soup. | crop, forage, flower, egg ×1 |
| `forge` Hask Forge | Hale | 08–17 (lunch 12:00–12:45 not expressible in ShopDef; the keeper's absence closes it), Fri | copper ore, coal, copper bars; iron after the Brine Crock falls, silver after Old Gutterwhisker, gold after `lantern.stone`; wind chime; anvil at Hale 6. Services: tool upgrades, geodes, forge commissions (§4b). | ore, bar, gem, mineral ×1 |
| `carpentry` Brandt Carpentry | Ilka | 09–17 (Tue/Thu 09–13; Sat 09–13 & 16–18 via the keeper's schedule), Sun | wood, stone, clay, bamboo, hardwood (Ilka 2); chest, workbench, tea table, kitchen stove (Ilka 4), beds; a fixed core of 8 furniture pieces; **the whole furniture catalogue in three rotating sets** (Mon/Thu, Tue/Fri, Wed/Sat; 1 of each per day). Card: floor lamp. Buildings are a service (BuildingDef, farm.ts). | wood tag ×1 |
| `teahouse` Kettle & Crane | Ysolde (Wren Sun/rain) | 09–18, Mon | tea cuttings (common, broadleaf; red terrace at Teacraft 2; cloud needle, silvertip after `lantern.leaf`; shade jade + Ysolde 3); cups of green tea and buckwheat tea daily, oolong Tue/Thu/Sat, black Wed/Fri/Sun, white Sundays after the Leaf lantern; green tea; tea table and teaware. | finished tea ×**1.1** |
| `fishmonger` Orlo's Catch | Thessaly | 08–17, Thu | worms, bran balls, hopper bait (su/au), floats, sinkers, tackle by Fishing level, 2 fish traps/day, cooking fish (loach, perch, glass shrimp, crayfish; carp, trout, smelt by season). Cards: miso-glazed carp, hung smelt. | fish ×1 |
| `apothecary` Vey Apothecary | Sorrel | 09–17 (autumn 09–15 via schedule), Wed | fertilizers by Farming level, mist tonic after `lantern.leaf`, mushroom spawn by season, mushroom logs, salves, draught (Sorrel 4), ember salve after `lantern.stone`. Card: wood-ear salad. | herb, mushroom, flower, medicinal ×1 |
| `pasture` High Pasture | Bram | 08:30–13, Sun | hay, grain mash, koi pellets, bee syrup, mulberry leaves (`lantern.herd`), shears, milk pail, troughs, hay bales, milk. Livestock is a service (AnimalDef, livestock.ts). | animal product ×1 |
| `lodge` Delvers' Lodge | Garrick | 08–17:30, never | starter weapons; better weapons and gear as the **deepest floor reached** passes 5/10/15/20/25 (custom condition `depths.deepest_at_least`); brass chime, stair compass, hand lantern, lamp oil, candles, travel food. Cards: miso rice balls, rice crackers. | monster parts, geodes ×1 |
| `inn` Steamrest Inn | Berto | 08–23, never | Steamrest eggs; **dish of the day** (Mon miso noodle soup, Tue crayfish pot, Wed dumpling broth, Thu Ninefold hotpot, Fri glazed eel rice, Sat butter boletes, Sun honeycomb pastries); squash soup in autumn/winter; black tea, rice wine, mead; bath salts after `lantern.hearth`. Cards: 5. | cooked ×1 |
| `fen_cart` Fen's Cart | Fen | 07:30–18:30, open Tue & Sat only | wardenroot seed (year 2, 1/visit); lichen, veilbloom, mistblossom seed by daily chance; **Tuesday** delicacies (chestnut honey, dried fruit, pine nuts, ginger "lowland spice", saffron, candied chestnuts); **Saturday** oddments (salt, red cord knot, globe, tall clock, blue lantern, lodestone bead, maple bonsai, incense). | artisan ×1 |
| `night_market` Night Market | — | Fri 18–24, after `lantern.craft` | lantern gourd seeds (2, summer), coloured lanterns, rare lamps, spirit lamp, mistglass, incense, jasmine tea, Kettle Buns; Butter's hay (year 2). | artisan ×**1.2** |
| `festival_<id>` ×8 | — (Maribel's food, Fen's goods) | festival hours | the speciality dish, the festival craft, a few seasonal foods and seeds; two recipe cards each. | — |

Gaps the shop system must cover in code: Hale's lunch break and Ilka's/Sorrel's short days come from the keeper
schedules (ShopDef has one window); the forge "commission" tab (`FORGE_COMMISSIONS`, `TOOL_UPGRADES`); the
carpenter's building desk (BuildingDef); Bram's livestock (AnimalDef); geode cracking at forge and Lodge.

## 7. BUFF CATALOGUE (the single list of `BuffSpec.stat` keys)

Buffs are `{ stat, amount, minutes }` (in-game minutes; a day is 1,200). Gear `stats` use the same keys (permanent
while worn). Same-stat buffs from food + drink + gear **add**. This is every key used by any item today (tested).

| Stat | Unit | Intended effect | Used by |
|---|---|---|---|
| `speed` | +5% walk speed per point | movement only, not tool speed | teas, breakfasts, cold dishes, sandals |
| `luck` | +1 per point | +2% per point on every "chance" roll that favours the player (forage doubles, rare drops, fishing junk avoidance, geode rarity) | sweets, white teas, festival food, brass chime |
| `farming` `foraging` `fishing` `teacraft` | +1 effective skill level per point | counts toward that skill's level-based numbers (quality rolls, energy costs, minSkill gates) but never unlocks recipes or perks | themed dishes and teas, skill charms |
| `mining` | +1 effective Delving level | as above for the Delving skill (key kept as `mining` to match the depths gear) | Delver's Loaf, Prospector's Bead, Dolm's Claw |
| `attack` | +1 flat weapon damage per point | | spicy dishes |
| `defense` | +1 defense per point | subtracts from damage taken in the Depths | miso, tofu, brick tea, hats |
| `crit` | +1% critical chance per point | | chili bank crab |
| `maxEnergy` | +N max energy | max raised while active; current energy is not refilled by the buff | noodles, rice bowls, black tea |
| `maxHealth` | +N max health | as above for health | tofu bowl, rice balls, tisane, gear |
| `magnet` | +16 px pickup radius per point | | Lodestone Bead |
| `warmth` | tiers 1–3 | cancels the cold: winter outdoor energy drain (1), snow and icy-water fishing penalties (2), Hoarfrost/ice-fishing contest chill (3) | soups, ginger, butter tea, brick tea |
| `focus` | −5% tool energy cost per point (max 3) | the calm attention of a good cup | green, black, powdered tea, infusions |
| `calm` | +10% friendship gained per point (talk, gifts) | and fishing tension rises 5% slower per point | white/jasmine tea, sweets, cordials |
| `regen` | +1 energy every 10 min per point; in the Depths +1 health every 6 s out of combat | | Steamrest eggs, tisane, lullmoth tea, draught |
| `glow` | +24 px personal light radius per point | counts as a light for wick moths, gloom wisps and dark vault rules (depths.md §6.3) | cave stew, glimmerfern tea |
| `mistsight` | on/off (amount 1) | the gear effect `mistsight` (depths.md §6.3) as a timed buff | dewcap custard |

Durations: snacks 2–5 h, meals 6–10 h, feasts and festival dishes 10–20 h. Brewed cups last as long as a meal and
hit harder than chewing the dry tea (the Steeper perk adds 50%).

## 8. Profitability check

Method: for each recipe, ingredient value = Σ ship price (tags at their **median** non-cooked item; the test also checks
tags at their **cheapest** item never lose money), output value = ship price × qty.

| | n | worst | median | best |
|---|---|---|---|---|
| Cooking (incl. intermediates) | 91 | ×0.93 (Steamrest eggs from median eggs; ×1.75 from hen eggs) | **×1.24** | ×1.76 (rice from polished rice) |
| Brewing | 23 | ×1.04 | **×1.21** | ×1.29 |
| Machines, for comparison (economy.md §7) | | ×1.4 | ×2–2.5 | ×3.8 |

So cooking is never a loss and never a money engine: a dish sells for about a quarter more than its parts, half of
what a machine would add, and it pays mostly in **energy and buffs**. Examples: a radish (26 energy) and mustard greens
(18) eaten raw give 44 energy; as Radish and Greens Soup they give 75 energy, +1 Farming for 5 h, and sell for 85 vs
62. Two mushrooms (52 energy raw) + one flour become Plain Broth Noodles: 120 energy and +20 max energy for 8 h.
Expensive ferments (miso 260, soy sauce 280) always go into multi-serving recipes (2–6 portions) so a bun never costs
a feast. Shop-sold dishes cost ~2× their ship price, so cooking your own is always the frugal choice.


## 9. Skills

Ids: `farming`, `foraging`, `fishing`, **`delving`**, `combat`, `teacraft`. The GDD calls the mining skill *Delving*
and the depths nodes already emit `delving` xp; the wild rock nodes (`nodes/wild.ts`) and `tools/validate/known.ts`
still say `mining`. **The skills system must treat `mining` as an alias of `delving`** (xp events, conditions, gear
stat keys). Requested in the report: switch the wild nodes and the validator's SKILLS list to `delving`.

**XP curve** (total xp to reach the level, same for every skill): 100 · 380 · 770 · 1,300 · 2,150 · 3,300 · 4,800 ·
6,900 · 10,000 · 15,000. With the awards below a player who leans on a skill hits 5 by the end of the first season
spent on it and 10 in the second year.

**Perks** — two entries with the same `level` are a choice; ids `<skill>.<level>a|b`:

| Skill | 5a | 5b | 10a | 10b |
|---|---|---|---|---|
| Farming | Tiller: crops +10% | Herder: animal products +10%, faster affection | Crocksmith: your artisan goods +25% | Terrace Keeper: soil by a flume never dries; 10% double harvest |
| Foraging | Gatherer: 20% double forage | Woodsman: +25% wood and hardwood | Mist-Reader: an extra spirit forage near you on mist days | Tapper: tappers 25% faster, store up to 3 |
| Fishing | Angler: fish +15% | Trapper: traps never catch junk, always catch | Line Singer: tension arc 20% wider | Legend Seeker: legendaries bite ×2; 10% quality bump |
| Delving | Prospector: +1 ore 25% | Stonebreaker: rocks need one fewer swing | Smelter: furnace twice as fast, every 5th bar coal-free | Stairfinder: stairs revealed at half the rocks |
| Combat | Brawler: +15% mallets & staffs | Duelist: +15% blades & sickles | Warden's Guard: +3 defense, half knockback | Lantern-Heart: once a day, survive at 1 HP with a light burst |
| Teacraft | Tea Master: finished tea +20%, Ysolde +20% | Steeper: brewed-cup buffs last 50% longer | Cultivar Keeper: bushes flush a day sooner, 20% extra leaf | Lantern Grade: radiant leaves on any mist morning |

Passive level bonuses are written in each level's `text` (e.g. Combat 1/3/6/8 add max health; Fishing 4 slack grace)
and are implemented by the owning system. Recipe unlocks per level are derived from the recipe data (§5 lists them).

### XP awards (emit `skill:xp` with these amounts and the `source` shown)

| Skill | Action (`source`) | XP |
|---|---|---|
| farming | harvest a crop (`harvest`) | 1 + ⌊sell price / 20⌋ (radish 3, cabbage 11, squash 16) |
| farming | collect an animal product (`animal`) | 5 (deluxe 8) |
| farming | pet / feed an animal for the first time today (`care`) | 1 |
| farming | collect an artisan machine product (`machine`) | 2 |
| farming | till / water a tile | 0 (energy is the cost; xp comes from what grows) |
| foraging | pick up forage (`forage`) | 7 (spirit/mist forage 12) |
| foraging | weeds / twig / brush (`node`) | node `xp` field (1–2) |
| foraging | fell a tree (`tree`) | 12; stump 6; mossy log 15 |
| foraging | collect a tapper (`tapper`) | 5 |
| fishing | land a fish (`catch`) | 3 + ⌊difficulty / 3⌋ (loach 5, mudcat 21); ×2 for fine+ quality; legendary ×5 |
| fishing | empty a fish trap (`trap`) | 3 |
| fishing | land junk (`junk`) | 1 |
| delving | break a rock / vein / gem node (`node`) | the node's `xp` field (depths: 1–12) |
| delving | reach a new deepest floor (`floor`) | 10 × biome (1–6) |
| delving | light a waypoint or vault lantern (`lantern`) | 5 |
| combat | defeat a monster (`slay`) | the monster's `xp` field |
| combat | defeat a boss (`boss`) | the boss's `xp` field (≥ 100) |
| teacraft | pick a tea leaf (`pick`) | 4 (first flush / bud 8) |
| teacraft | collect a tea-machine product (`tea_machine`) | wither 3 · roll 3 · oxidise 4 · fire 8 · mill 8 · age 20 · blend 10 |
| teacraft | brew at the tea table (`brew`) | 3 per recipe made |
| teacraft | tea tasting at the Kettle & Crane (`tasting`) | 25 |
| — | cooking, workbench crafting | 0 |

## 10. Tags used by craftdata items

Dish/food: `dish`, `cooked`, `ingredient`, `brew`, `drink`, `tea_drink`, `tea_blend_drink`, `infusion`, `savory`,
`sweet`, `spicy`, `cold`, `warm`, `soup`, `noodle`, `bun`, `dumpling`, `hotpot`, `porridge`, `breakfast`, `rice_dish`,
`fish_dish`, `egg_dish`, `mushroom_dish`, `tofu_dish`, `tea_dish`, `tofu`, `pickle`, `fritter`, `grilled`, `roast`,
`cured`, `snack`, `travel`, `bread`, `cake`, `pastry`, `jelly`, `rice_cake`, `dough`, `broth`, `seasoning`, `glow`,
`spirit`, `aged`, `medicinal`, `remedy`, `festival`, `festival.first_flush`, `festival.mistblossom_viewing`,
`festival.paddy_splash`, `festival.firefly_vigil`, `festival.harvest_table`, `festival.lanternfall`,
`festival.steam_snow_fair`, `festival.long_night_kindling`.
Equipment/goods: `craftable`, `farm_equipment`, `tapper`, `fish_trap`, `paper`, `craft_material`, `fuel`,
`lantern_fuel`, `light`, `bait`, `gear`, `gear.charm`, `gear.hat`, `obtain.craft`, `gift`, `craft_gift`.

Gift writers can rely on: `tag:dish` (any cooked dish), `tag:sweet`, `tag:spicy`, `tag:soup`, `tag:noodle`, `tag:bun`,
`tag:dumpling`, `tag:travel`, `tag:tea_drink`, `tag:infusion`, `tag:festival`, `tag:spirit`, `category:cooked`.
Ingredient tags this data consumes (all from economy.md §12 / wilds.md §8): `vegetable`, `greens`, `allium`, `root`,
`mushroom`, `nut`, `berry`, `egg`, `honey`, `flour`, `oil`, `syrup`, `sour`, `herb`, `bean`, `grain`, `flower`,
`tea_leaf`, `fish`, `fish.small`, `fish.large`, `eel`, `water.river`, `water.cave`, `bug`, `seed`.

## 11. Open questions

1. **Skill id `delving` vs `mining`** (§9): pick one project-wide. This data uses `delving` for the skill and `mining`
   for the buff/gear stat key.
2. **Unlock OR semantics** (§1) must be implemented exactly; an AND reading would lock the tea machines behind both a
   quest and hearts.
3. **Quest `posy_first_tea`** does not exist yet (validator gap). Quest writers: Posy's "Two Leaves and a Bud" lesson
   should complete it; until then Posy 2 bonds teaches the tea machines.
4. **`depths.deepest_at_least`** custom condition (Lodge stock) is new: the delving system should register it (deepest
   floor reached by anyone; args = floor). `depths.floor_at_least` only knows the *current* floor.
5. **Flags.** Shops read `lantern.<loam|leaf|stone|herd|craft|hearth|grove|moon>` (struct_lanterns.ts) and
   `depths.boss.brine_crock|old_gutterwhisker`. The depths data uses `rite.stone` for the same thing as
   `lantern.stone`; the rites system should set both or the two should be unified.
6. **Hand-lantern fuel**: does the hand lantern burn fuel? If not, lamp oil and candles still light vault lanterns.
7. **Fish trap placement**: `craft.fish_trap` must be placeable on water tiles (`props.water`); the placement code
   currently assumes land.
8. **Sprites**: every new item needs an `item.<id>` icon and `obj.craft.fish_trap` needs a sprite (placeholders until
   then). Brewed cups could share one cup sprite tinted by `price` band.
9. **Recipe-card purchase UI** and the friendship recipe-card mail are not in any contract yet (shops/npc systems).
10. **Moonpetal seeds** (economy.md: Sister Yew after the 8th lantern) are not in a shop; a mail/quest should give them.
