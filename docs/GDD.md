# Lantern & Loam — Game Design Document

> An original farming-life sim set on misty mountain terraces. Everything here — names, characters, world, art,
> music, mechanics framing — is original to this project. Genre conventions (farm, town, seasons, friendships) are
> welcome; copying specific names, characters, dialogue, maps, art or item designs from any existing game is not.

## 1. Pitch

You inherit **Ninth Step Farm**: the lowest and widest of the ancient **Ninefold Terraces**, cut into the shoulder of
the mountain the locals call **the Grandmother**. Above you sits **Kettlewick**, a lantern-lit tea village whose nine
great stone lanterns have gone dark one by one. The terraces are overgrown, the springs have gone cold, and the
mountain's guardian spirits — the **Wardens** — have fallen silent.

Clear the terraces. Run water down bamboo flumes. Grow tea in the mist and rice in the paddies. Befriend the village.
Descend the **Hollow Stair**. And one offering at a time, relight the **Nine Lanterns**.

**Tone:** warm, unhurried, a little melancholy, quietly magical. Humour is gentle and character-driven. No cynicism.
The mountain is old and kind, and it is glad you came.

## 2. Design pillars

1. **Every action feels good.** Tools have weight, harvests pop, numbers tick, the world reacts. (See §14 Juice.)
2. **The mountain is alive.** Light, mist, wind, water and seasons are always moving. Dusk is an event every day.
3. **Small systems that interlock.** Tea needs mist; mist comes with weather; lanterns push back the dark; water flows
   downhill. Nothing is a standalone minigame.
4. **People worth knowing.** 28 villagers with routines, opinions about each other, and stories that move.
5. **Play together or alone, on anything.** Solo, or up to 4-player co-op. Desktop, tablet or phone.

## 3. World

### 3.1 Calendar and day
- 4 seasons × 28 days, 7-day weeks. Poetic names shown in UI: **Mistbloom** (spring), **Highsun** (summer),
  **Lanternfall** (autumn), **Stillsnow** (winter). Code ids stay `spring|summer|autumn|winter`.
- A day runs 06:00–02:00. 10 game minutes = 7.5 real seconds (a full day ≈ 15 minutes). Staying up past 02:00 or
  hitting 0 energy means collapsing: you wake at home, tired, minus a few chimes.
- **Energy** limits tool use; food, tea and hot springs restore it. **Health** matters only in the Depths.
- Currency: **chimes** (pierced brass coins strung on cord). Shared by all co-op players.

### 3.2 Weather
`clear`, `cloudy`, `mist`, `rain`, `storm`, `snow`, `wind`. Tomorrow's weather is forecast (almanac board, radio-less:
the village **weather-cock crane** by the square, and Sister Yew's morning reading).

**Mist is a mechanic, not just a look:**
- Tea bushes, mushrooms and some herbs gain growth/quality on mist days (`CropDef.mist`).
- **Spirit paths** in Cedarhush and the hidden **Spirit Glade** are only walkable in mist.
- Certain fish, forage ("dewcap", "mistmote lichen") and the mystic **Sable** appear only in mist.
- Lanterns glow with big halos; visibility drops; carrying a lantern matters.

### 3.3 Places (map ids)
| id | Name | Notes |
|---|---|---|
| `farm` | Ninth Step Farm | Terraced. Lower field (sunny), middle step (paddies, spring-fed), upper step (misty, best tea). Upper steps start overgrown with collapsed walls and are restored over time. Farmhouse, shipping crate, old glasshouse (ruined), pond, spring source. |
| `terrace_road` | The Switchback | Zig-zag road farm ↔ village. Broken ropeway station. Roadside shrine, Fen's cart stop. |
| `kettlewick` | Kettlewick | Square with the weather-cock crane and notice board, river with three bridges, shops, homes, lantern posts everywhere. |
| `cedarhush` | Cedarhush | Old cedar forest: ranger's cabin, mushroom logs, spirit paths, woodcutting. |
| `mirror_tarn` | Mirror Tarn | Mountain lake, ferry dock, waterfall, far shore (after the ferry is repaired). |
| `paddies` | Reed's Commons | Shared rice paddies, duck ponds, Anselm's farmstead. |
| `high_pasture` | High Pasture | Bram's goats and shaggy cattle; windy; wildflowers. |
| `whisperstalk` | Whisperstalk Grove | Bamboo forest; shoots in spring; the Moth's lantern. |
| `steamrest` | Steamrest Springs | Hot springs + inn bathhouse terrace (reopened by a lantern). Restores energy. |
| `shrine_ruins` | Lantern Shrine | Sister Yew's shrine, the ruined hall of the terrace-builders, inscriptions. |
| `hollow_stair` | Hollow Stair | Mine mouth, Delvers' Lodge, Garrick. |
| `cloudgate` | Cloudgate Pass | Summit above the clouds; the ninth lantern; finale. |
| `spirit_glade` | Spirit Glade | Hidden; reachable by mist paths; rare forage; Sable. |
| `depths` | The Hollow Stair (template) | 60 generated floors in 6 biomes (see §9). |
| `int.*` | Interiors | farmhouse (3 tiers), pantry, teahouse, smithy, carpenter, inn, apothecary, archive, school, fishmonger, elder_hall, shrine_hall, lodge, family homes, farm buildings. |

### 3.4 Lore in one breath
Centuries ago the **terrace-builders** carved nine steps into the Grandmother and struck a bargain with nine animal
spirits, the **Wardens**: the people would keep nine lanterns burning; the Wardens would keep water running, soil
sweet and mist gentle. As families left for the lowland cities the lanterns went out, and the Wardens fell asleep.
Your grandmother was the last keeper of the Ninth Lantern. Her letter asks you to finish what she could not.
(The lore agent expands this into the full bible: `docs/design/lore.md`.)

## 4. The Nine Lanterns (main progression)

Each lantern stands somewhere in the world with an **offering stone**. It asks for several themed **offering sets**
(`RiteDef`). Completing every set relights it: a short cutscene, the Warden appears as a large luminous spirit animal,
and a **boon** restores part of the valley. Any player can contribute; progress is shared.

| # | Lantern | Warden | Theme of offerings | Boon |
|---|---|---|---|---|
| 1 | Loam | Brumble, the Loam Toad | Crops by season, quality crops | The farm's old **glasshouse** is restored (year-round growing) |
| 2 | Leaf | Pekoe, the Tea Macaque | Tea leaves and finished teas | **Tea shed** blueprints; upper terrace mist becomes gentler; rare cultivars |
| 3 | Stream | Sill, the Grey Heron | River, lake and paddy fish | The **ferry** is repaired: Mirror Tarn's far shore and island |
| 4 | Grove | Russet, the Cedar Fox | Forage, mushrooms, wood | **Spirit paths** open in mist; the Spirit Glade |
| 5 | Hearth | Oben, the Honey Bear | Cooked dishes | **Steamrest Springs** flow hot again; the inn bathhouse reopens |
| 6 | Stone | Dolm, the Delving Badger | Ores, gems, relics | The **lower Hollow Stair** (floors 31–60) is unsealed |
| 7 | Herd | Tuft, the Cliff Serow | Animal products | **Upper meadow** opens; silk moths and deluxe breeds |
| 8 | Craft | Vesper, the Lantern Moth | Artisan goods, crafted lanterns | The weekly **Night Market** in Kettlewick square |
| 9 | Moon | Hush, the Snow Owl | One rare thing from each domain | **Cloudgate Pass** opens; the finale on the summit |

Lanterns 1–8 can be done in any order; the ninth needs all eight. The village visibly changes as lanterns return:
more lights at night, new stalls, NPC dialogue, music layers.

## 5. Farming

- **Soil**: hoe tills `tillable` ground. Seeds go in tilled soil. Most crops need water daily; rain waters everything.
- **Crops**: ~40 across seasons (`CropDef`): single-harvest, regrowing, trellis, paddy rice, perennial tea bushes,
  mushroom logs. Multi-stage sprites. Quality (plain/fine/superb/radiant) from fertilizer, skill, mist and care.
- **Terrace irrigation (signature)**: craft **bamboo flumes**. A flume network connected to a water source (the
  spring, pond, river, a well) waters all tilled soil orthogonally adjacent to any flume segment every morning.
  **Drip heads** extend reach to a 3×3. Water flows from sources through connected segments; a broken link is visible
  (dry flume sprite). **Paddies**: dig paddy tiles next to water or flumes; they stay flooded; rice and lotus grow in
  them, ducks keep pests off (bonus quality).
- **Terrace restoration**: upper farm steps begin choked with brush, boulders and collapsed retaining walls. Clearing
  costs effort and materials; Ilka rebuilds walls for stone + chimes. Each step has a character: lower = sunny and
  fast; middle = wet, paddies; upper = misty, tea and mushrooms thrive.
- **Fruit and tea**: fruit trees (plum, persimmon, pear, yuzu-like "sunfruit", chestnut, mulberry) and tea bushes are
  perennials that mature over a season or more.
- **Lantern light**: lit tiles protect tender crops from late frost and let a few night-blooming crops grow; lanterns
  are also simply beautiful, and decorating with light is encouraged.
- **Scare-chimes** (crafted wind-chime posts) keep crows off seeds within a radius.

## 6. Tea-craft (signature artisan chain)

Pick **tea leaves** (first flush in spring is prized; quality peaks on misty mornings). Process on the farm:

`fresh leaf → [Withering Rack] → withered leaf → [Rolling Table] → rolled leaf → [Oxidation Basket: time decides the style] → [Firing Pan] → finished tea`

- Skip oxidation → **green**; short → **oolong**; long → **black**; shade-grown + stone mill → **powdered**; bud-only
  + sun rack → **white**; aged in the cellar → **dark brick tea**. Blends add flowers/fruit/herbs (jasmine, plum,
  ginger, chrysanthemum, roasted rice).
- Finished teas sell well, are loved gifts, and can be **brewed** (tea table) into drinks with buffs.
- The **Kettle & Crane** teahouse runs tasting requests; Madam Ysolde grades your tea; the Teacraft skill unlocks
  cultivars, blends and the tea shed.

Other artisan goods: rice → rice wine / vinegar / rice cakes; soy → miso / soy sauce; vegetables → pickles;
fruit → preserves / fruit wine; milk → cheese / butter; honey; silk; dried mushrooms; pressed oils; incense.

## 7. Ranching

Animals live in farm buildings built by Ilka: **hens**, **ducks** (also patrol paddies), **mountain goats**,
**shaggy cattle**, **bees** (hives), **silk moths** (silkhouse), **koi** (pond), **angora rabbits**. Daily care (feed,
pet, let out) builds affection → better products. Bram sells livestock at High Pasture.

## 8. Foraging, fishing, cooking

- **Foraging**: seasonal wild plants and mushrooms by region (bamboo shoots, fiddleheads, wild garlic, mountain
  berries, chestnuts, pine nuts, dewcap, snow herbs…). Trees (cedar, pine, maple, birch, bamboo, mistblossom) give
  wood, resin, sap and seeds. Rocks give stone. Everything regrows on its own rhythm.
- **Fishing** — the **tension line** minigame (original): after a bite, the fish alternates **surges** and **rests**
  telegraphed by the float and line. Hold to reel while it rests; ease off during surges. A tension arc snaps the line
  if you reel into a surge too long, and the fish slips away if the line stays slack. Each fish has a `pattern`
  (steady, darter, diver, leaper, bulldog, phantom) and difficulty. ~48 fish across river, lake, pond, hot spring,
  paddy and cave waters, by season, time and weather. **Bamboo fish traps** catch small fry passively. Legendary fish
  tie into the Stream lantern.
- **Cooking**: a kitchen (farmhouse upgrade) and campfire. ~60 dishes — noodle soups, steamed buns, rice bowls,
  pickles, grilled fish, sweets — restore energy and give buffs. Recipes come from friends, shops, skills and the
  Hearth lantern.

## 9. The Hollow Stair (Depths)

A stair the terrace-builders cut into the mountain. 60 floors, generated per visit, in 6 biomes of 10 floors:

1. **Root Cellars** (1–10) — earthen tunnels, old storage jars, copper. Gentle.
2. **Drip Galleries** (11–20) — wet limestone, glow-moss, cave pools (cave fish), iron.
3. **Lantern Vaults** (21–30) — carved halls with dead lanterns you can relight for safety; silver.
4. **Mistglass Seams** (31–40) — fog-filled crystal caves; mistglass; visibility is the hazard.
5. **Ember Roots** (41–50) — warm deep rock, steam vents, gold, embershard.
6. **The Sleeping Deep** (51–60) — the mountain's heart; moonsteel; the last Warden trial.

- Find the stairs down (hidden under rocks or dropped by monsters). **Lantern waypoints** every 5 floors let you
  return there. A boss guards each biome's last floor.
- **Combat** is light action: swing arc, dodge-step, enemy telegraphs. Weapons: blades, staffs, sickles, mallets.
  Monsters are original mountain creatures (mosslings, drip-bats, jar-mimics, gloom wisps, stone crabs, ember
  beetles, hollow stags…). Defeat = wake at the Lodge, lose some items found this run.
- Loot: ores → bars (furnace), gems, relics for Dorian's **Archive**, gear and charms.

## 10. Crafting, building, tools

- **Tools**: hoe, kettle-can (watering), axe, pickaxe, sickle, fishing rod, shears, milk pail, bug net, hand lantern.
  Tiers: worn → copper → iron → silver → moonsteel (Hale upgrades; takes 2 days). Higher tiers charge for area effects.
- **Crafting** (~70 recipes): flumes, drip heads, fences, paths, chests, scare-chimes, lanterns (many colours and
  shapes), machines (tea-craft set, furnace, pickling crock, cask, press, loom, drying rack, bee hive, mill), bait,
  fertilizers, decor.
- **Buildings** (Ilka): coop, barn, tea shed, silkhouse, hives, koi pond, well, storage shed, farmhouse upgrades
  (kitchen → cellar → second room), terrace wall repairs, bridges.
- **Decoration**: furniture and lanterns can be placed anywhere on the farm and in the farmhouse.

## 11. Village and people

28 villagers. Each has: a home, a job, a daily schedule that changes with season/weather/weekday/festivals, gift
tastes, a birthday, ~60+ contextual talk lines, opinions about other villagers, and friendship events at heart
milestones. Friendship is 0–10 **bonds** (shown as knotted cords). Talking, gifts (2/week, 1/day), quests and
festival moments raise it. Eight villagers can be courted (bouquet at 8 bonds → partner; later a shared home life).
Friendship is tracked per player in co-op.

| id | Name | Role | Romance |
|---|---|---|---|
| `wren` | Wren Aldermoor | Tea apprentice at the Kettle & Crane; precise, shy, quietly competitive | ✔ |
| `tobin` | Tobin Hask | The smith's son; would rather cast bells and wind chimes; big laugh | ✔ |
| `sorrel` | Sorrel Vey | Apothecary and forager; dry wit; knows every mushroom | ✔ |
| `ilka` | Ilka Brandt | Carpenter and terrace mason; practical; proud of a good wall | ✔ |
| `kesh` | Kesh Orlo | Ferryman and fisher of Mirror Tarn; quiet; carves floats | ✔ |
| `maribel` | Maribel Quince | Noodle-and-bun cook; sunny; knows all the gossip | ✔ |
| `dorian` | Dorian Ashgrove | Archivist from the lowland city; brilliant; hopeless outdoors | ✔ |
| `lune` | Lune Tarrow | Lamplighter and lantern painter; night owl; dreamy | ✔ |
| `oriel` | Elder Oriel Thane | Village reeve; keeper of rites; dignified, wry | |
| `posy` | Granny Posy Wick | Retired tea grower; your grandmother's best friend; first mentor | |
| `hale` | Hale Hask | Blacksmith; gruff; tool upgrades | |
| `odessa` | Odessa Quince | Runs the Quince Pantry (general store); brisk and kind | |
| `pim` | Pim Quince | 9; Maribel's brother; a menace | |
| `juno` | Juniper "Juno" Thane | 10; Oriel's granddaughter; bug collector | |
| `fen` | Fennick Lorre | Travelling merchant with a pack-yak named Butter; visits twice a week | |
| `yew` | Sister Yew | Keeper of the Lantern Shrine; serene; terrible at chess | |
| `berto` | Berto Finch | Innkeeper of the Steamrest Inn; theatrical; great cook | |
| `hollis` | Ranger Hollis Marrow | Warden of Cedarhush; few words; rescues owlets | |
| `maren` | Doc Maren Solace | Village healer; Sorrel's mentor; unflappable | |
| `linnet` | Linnet Farrow | Schoolteacher; idealist; amateur astronomer | |
| `garrick` | Old Garrick Stonehand | Retired delver; runs the Delvers' Lodge; tall tales | |
| `sable` | Sable | Masked mist-reader; appears on mist days; knows the Wardens | |
| `bram` | Bram Calloway | Goatherd of High Pasture; sells livestock; sings to goats | |
| `nessa` | Nessa Pike | Mountain courier; brings the mail; restless | |
| `anselm` | Anselm Reed | Paddy farmer; friendly rival; devoted to his ducks | |
| `thessaly` | Thessaly Orlo | Fishmonger; Kesh's aunt; sells bait and tackle | |
| `ysolde` | Madam Ysolde Crane | Tea master, owner of the Kettle & Crane; exacting; secretly sentimental | |
| `stellan` | Stellan Brandt | Retired master mason; Ilka's grandfather; holds court in the square | |

**Shops:** Quince Pantry (seeds, staples), Hask Forge (tools, bars), Brandt Carpentry (buildings, furniture),
Kettle & Crane (teaware, cultivars, brewed tea), Orlo's Catch (bait, tackle, fish), Vey Apothecary (remedies,
fertilizers), High Pasture (livestock, feed), Delvers' Lodge (weapons, gear), Steamrest Inn (meals, recipes),
Fen's cart (rotating rarities), Night Market (after the Craft lantern).

### Festivals (two per season)
| Season day | Festival | Core activity |
|---|---|---|
| Spring 13 | First Flush | Tea-picking contest and blind tasting |
| Spring 26 | Mistblossom Viewing | Picnic under the blossom; gift exchange |
| Summer 11 | Paddy Splash | Rice-planting race and duck herding |
| Summer 27 | Firefly Vigil | Night walk; firefly counting; quiet moments with friends |
| Autumn 14 | Harvest Table | Potluck: bring a dish, be judged kindly |
| Autumn 28 | Lanternfall | Floating lanterns on the river; main story beats |
| Winter 12 | Steam & Snow Fair | Hot-spring fair, snow sculpture, ice-fishing contest |
| Winter 28 | Long Night Kindling | The village relights every lantern; year's reflections |

## 12. Progression systems

- **Skills** (10 levels each, perks at 5 and 10): Farming, Foraging, Fishing, Delving, Combat, Teacraft.
- **Quests**: the main line (grandmother's letters → lanterns), ~40 side quests, daily requests on the notice board.
- **Mail**: letters with gifts, recipes, invitations.
- **The Almanac**: collection log of everything grown, caught, cooked, found and shipped; villager pages; bestiary.
- **The Archive** (Dorian): donate relics and minerals to rebuild the village museum; displays fill in; rewards.
- **Shipping crate** on the farm sells overnight; shops buy matching goods directly.

## 13. Multiplayer and mobile

- **Co-op for up to 4**, optional. One player hosts their save; others join with a room code through the built-in
  relay server (`npm run host`, or the dev server). Shared: farm, world, chimes, lanterns, quests, almanac. Per
  player: backpack, energy/health, skills, friendships, position. Time does not pause in menus while others are
  connected; the day ends when everyone is in bed. Players can be on different maps. Emotes and quick chat.
- **Mobile**: plays in landscape on phones and tablets. Virtual stick + action buttons, tap a tile to use the held
  tool there, tap a distant spot to walk to it, tap a thing to interact, drag items in menus, long-press for details.
  UI scales up for fingers. Installable as a home-screen app. Automatic quality scaling.
- **Desktop**: keyboard + mouse or gamepad, fully rebindable.

## 14. Juice bible (how it must feel)

- **Anticipation → impact → reward** on every tool: 2-frame wind-up, impact frame with particles (dirt clods, water
  droplets, wood chips, stone shards, leaf bursts), a punchy synthesized sound with slight random pitch, 30–60 ms
  hit-stop and a tiny screen kick on heavy hits (axe, pickaxe, final blows).
- **Harvests pop**: the crop squashes, the item arcs up and is magnetised into the player; consecutive harvests climb
  a pitch ladder; quality harvests sparkle.
- **The world reacts**: grass and flowers bend as you pass, birds scatter, butterflies drift, footsteps kick dust or
  splash, bushes shake, lanterns flicker, chimney smoke leans with the wind, wind chimes ring in gusts.
- **UI has spring**: panels ease in, slots bounce on hover, counters tick up with sound, the day summary tallies
  earnings line by line.
- **Dusk is an event**: windows warm up, the lamplighter walks her round, lanterns come on one by one, fireflies in
  summer, music thins to night ambience.
- Respect a **reduce motion** setting (no shake/flash).

## 15. Content targets

| Domain | Target |
|---|---|
| Crops / fruit trees / tea cultivars | 40 / 6 / 6 |
| Forage items | 30 |
| Fish (+ trap catches) | 48 (+8) |
| Ores, bars, gems, minerals / relics | 30 / 30 |
| Cooked dishes / teas & brews / artisan goods | 60 / 14 / 30 |
| Craftables (incl. machines, lanterns, decor) | 70+ |
| Furniture & decor objects | 60+ |
| Monsters / bosses | 24 / 6 |
| Weapons / gear & charms | 24 / 30 |
| Villagers / romanceable | 28 / 8 |
| Talk lines per villager | 60+ |
| Festivals / side quests / lore texts | 8 / 40 / 40 |
| Maps (outdoor / interior) | 13 / 24+ |
| Music tracks / sfx | 16+ / 120+ |

## 16. Writing style

Short lines. Concrete nouns. Villagers talk about work, weather, food and each other. Each has a voice (see the cast
bible). Never explain the joke. No modern slang, no real-world brands, no fourth-wall breaks. Item descriptions are one
sentence with one specific sensory detail.
