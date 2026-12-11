# QA — the world and its people (qa-town)

Beat: every map, door, spot and route; all 28 villagers' days; talking, gifts, friendship; every shop; requests
delivered through people. Tests: `tests/qa/town/**` (README there). Raw reports: `.scratch/qa-town/**`.
Timelines: [town-schedules.md](town-schedules.md) (generated, spring Tuesday).

## Findings

Severity: **blocker** (game cannot be played as designed) · **major** (a core promise is visibly broken) · **minor**
(wrong but survivable) · **polish**. Owner = who should act on an open item.

| id | sev | area | finding | repro / test | status | owner |
|---|---|---|---|---|---|---|
| QT-N1 | major | npc pace | Villagers strolled 28 px/game-min everywhere; the valley is ~330 tiles Kettlewick→Cedarhush (≈3 game hours). A clear spring week: **116 stops never reached, 67 more >90 min late**; Sorrel opened the apothecary at 11:00 every day, Nessa never finished a round, Hale got home at 23:10. Fix: ×`UNSEEN_PACE` (4) on maps without a player (`agents.ts`, `types.ts`); visible villagers still stroll. After: 91 days, 18 330 stops, **0 missed, 0 > 90 min** | `pace.test.ts`, `village-life.test.ts` | fixed | npc |
| QT-N2 | major | schedules | Sorrel's default/autumn plans left the mushroom logs at 08:30 for a 09:00 counter (46 min even hurrying); mist plan left the spirit path at 09:00 for a 09:00 opening → moved to 08:00 / 08:15 | `routes.test.ts` (late even unseen = 0) | fixed | cast |
| QT-N3 | minor | schedules | Tobin's Sunday stop `hollow_stair/mine.mouth` is the depths **door warp tile**: he stood in the mine door for 3 h → `mine.mouth.edge` | `village-life` "stop on a warp" | fixed | cast |
| QT-S1 | minor | shops | "Back at" notes only looked for stops ON the counter spot: Berto errands (back to the inn stove, 3 tiles from the pass counter) showed "Nobody is minding the counter". `keeperBack` now accepts stops within 3 tiles (same leniency as `npc.isAt`) | `shops.test.ts` QT-S1 | fixed | shops |
| QT-D1 | minor | dialogue | Fallback voice: 6 present-tense rain lines (`It's raining. Again.`, `Rain! The sky weeps!` …) gated on clear/cloudy/wind, a fog line likewise, 6 frost/cold-snap/snow lines all year → rain/storm, mist, autumn–winter. (Dead text today: own lines always qualify.) | `_fallback.ts` | fixed | dialogue |
| QT-D2 | polish | dialogue | Posy "Clear days now. Look south…" spoken on rain/mist days → weather condition | screenplays | fixed | dialogue-b |
| QT-S3 | major | shops/maps | **Fen's cart never appears.** `struct.fen_cart` exists (with `shop: fen_cart` + light) and `terrace_road` documents `fen.cart.pos` "placed on cart days", but nothing places it. Fen trades from a campfire; the shop opens only by talking to him | `shops.test.ts` (keeper shop without counter) | open | shops / map-farm |
| QT-S4 | major | shops × schedules | Open hours vs keepers (91 days, 10-min samples): **inn unstaffed 38 %** of open time (3 047/8 008; bathhouse 10:30–11:30, springs 14:30–16:30, Wed footbath, snow plan never back at the counter after 11:00); apothecary ≈20 % (rain plan opens 09:30 vs ShopDef 09:00; its "Back at 9:50" is optimistic — she walks in ≈10:15); teahouse 11 %, carpentry 12 % (Tue/Thu/Sat rain: no note); forge winter Sundays, fishmonger Sundays, Fen in snow: no note at all. Suggest substitutes (Maribel at the inn on Wednesdays), per-weather hours in `ShopExtras`, or schedule tweaks | `.scratch/qa-town/life/shops.md` | open | cast + shops |
| QT-E1 | major | engine/world | A* walk grids are cached on `walkVersion`, which weather does not bump; spirit-path veils are solid only off mist days, so on a mist day villager paths still treat the veils as closed. Sable never walks into the Spirit Glade while anyone watches (unwatched she snaps there) | `engine-repro.test.ts` (`it.fails`) | open | glue3 |
| QT-Q1 | minor | quests | Notice-board givers exclude only Sable; Fen can post a 2-day request on Wed, Thu or Sun and is absent both days → undeliverable | `requests.test.ts` (`it.fails`) | open | quests |
| QT-G1 | major | gifts | Juno (bug collector) loves 12 items, **10 are bugs with no source** (16 bug items unobtainable); only 2 obtainable loved gifts. Also unobtainable loves: `relic_votive_heron` (Dorian, Oriel, Pim), `honey` (Bram), `ember_firefly` (Lune), Pim's bugs | `.scratch/qa-town/talk/gifts.md` | open | economy / bugs data |
| QT-G2 | polish | gifts | Universal dislikes (seeds, ores, resources, furniture, feed, craftables…) make **~40 % of all items disliked by every villager** (dislike 305–384 vs like 182–295 per villager); a random gift hurts more often than it helps | gifts.md | open | npc / design |
| QT-S2 | minor | maps/shops | Kettlewick zone `shop.noodle_cart` names shop `noodles`, which has no ShopDef: Maribel's noodle cart (her whole role) sells nothing; the zone is a dangling id | `shops.test.ts` | open | map-village + craftdata |
| QT-S5 | minor | shops | `goldthread_crocus_seeds`, `orchid_seeds` (Pantry; crops with no season) and `wardenroot_seeds` (Fen; spring–autumn crop) sold all year | `shops.test.ts` stock | open | craftdata |
| QT-D3 | polish | dialogue | Six "A year since you came" once-lines (Dorian, Kesh, Ilka, Lune, Maribel, Wren) are `year: 2` only: a villager first befriended in autumn Y2 still says it | dialogue files | open | dialogue |
| QT-M1 | polish | maps | `cedarhush` N exit is a 6-tile cliff stair; arrival from Hollow Stair lands at its foot, 7 tiles from the warp (accepted). Spirit Glade's exit lands 12 tiles from the mist path (by design) | `maps.test.ts` KNOWN | accepted | map-wilds-a |
| QT-M2 | polish | maps | 18 walkable pockets nobody reaches: far river banks on the Switchback (5×~45 tiles) and Reed's Commons (166), High Pasture SW (166), Cloudgate snow rim (861); small sealed nooks: `int.apothecary` behind the mortar desk (6), Kettlewick 12,35 (6), Steamrest 3,26 (27), Tarn 87,41 / 88,50, Commons 1,40. Designed/flagged: farm middle step (rubble), Tarn far shore (`rite.stream`), Cedarhush spirit path (mist) | `maps-misc.json` | open | map owners |
| QT-M3 | polish | maps | Spots on water: `farm/pond`, `farm/spring_basin` (not schedule stops); `build.ropeway_station` door has no warp (broken by design) | `maps.test.ts` | open | map-farm |
| QT-U1 | polish | ui/guide | The first-day hint "WASD to walk about. The field is just below the house." shows on any map (Kettlewick, Cedarhush, Tarn) and covers the player at west-edge arrivals | walk shots 005, 007, 009 | open | guide |
| QT-U2 | polish | world-basics | Area title card is drawn over the player at north-edge arrivals (Kettlewick from the shrine gate, the Switchback) | walk 005, 083 | open | world-basics |
| QT-U3 | polish | maps | Spirit Glade arrival `from.cedarhush` sits under a mistblossom canopy — the player arrives hidden | walk 025 | open | map-wilds-a |
| QT-U4 | polish | shops | Counter prompt says "Shop" while the keeper is away (inn at 10:40); E then shows only the note | walk 093 | open | shops |
| QT-U5 | polish | items | "Buckwheat Seed" among "… Seeds" names | walk 098 | open | items |

## Coverage

| area | covered |
|---|---|
| maps | 41 real maps built; 89 warps (target, arrival walkable, return ≤ 2 tiles); 27 building doors (warp + interior + entry + exit back onto the door spot); 309 REQUIRED spots × every arrival spot reachable (2 flagged: `door.glasshouse` on the locked step); pockets, spots on solids, overlaps (0), exits blocked |
| routes | 1 247 schedule legs walked like the agents (findRoute + A*): 1 unroutable (QT-E1), 51 late at the visible stroll, **0 late at the unseen pace** |
| village life | 91 days (4 seasons × 7 weekdays × clear/rain/mist + winter snow), 28 villagers, 10-min samples: 18 330 stops, all reached ≤ 90 min, 0 stuck, 0 out of bed at 01:50, 0 shared tiles ≥ 30 min, 0 stops on warps; Fen Tue/Sat only, Sable mist only, Pim/Juno at school Mon–Fri, Lune awake at 23:00; square vs cast.md 69/90 cells (all differences are one-hour arrival offsets); heat maps for 36 maps |
| conversation | 6 296 pages laid out at the real box wrap (308 px, `{player}`="Bartholomew"): 0 markup errors, 0 pages over 4 lines; 93 408 situations (tier × season × weather × time × weekday, standing where the villager is) → **0** fall to the fallback voice; 531 real `npc.talk` conversations read as screenplays (`talk/screenplays.md`), 114 choices paid correctly, once-lines never repeated; conditions: 0 unknown npc/map/skill/quest/custom, 0 flags nobody sets |
| gifts | 22 960 item × villager tastes resolve; every villager has an obtainable loved gift every season (Juno only 2, QT-G1); daily/weekly limits, birthday ×8, romance cap 8 / friend cap 10 checked through the real actions |
| shops | 10 keeper shops + night market + 8 festival stalls; 389 stock entries (0 missing items, 0 buy-below-sale); bought one item at every real counter headless (9) and in the browser (8 + inn on an errand); forge upgrade, egg cracking (lodge), inn meal; daily stock reset; Fen 8 visits/month, 6 different line-ups, stable within a day; festival stalls shut, night market only with `lantern.craft` (Fridays) |
| browser | 101 screenshots `.scratch/qa-town/walk/` (index.md): 13 outdoor maps + 28 interiors at 11:00 and 19:00, 9 villager talks (E key), 9 counters, the Social tab |

## Fallback voice and content gaps
No situation in the swept space leaves a villager without an own line (`talk/coverage.md`). The fallback voice spoke
2 times in 531 real chats only because two of Dorian's own lines are copied verbatim from it. Missing for writers: the
"A year" lines (QT-D3); four "Snow on …" lines are winter-only rather than snow-only (lying snow — acceptable).

## Schedule violations (what is left)
None at the unseen pace. On the player's own map villagers stroll, so a player who *follows* someone across the valley
still sees them arrive late (51 legs, `routes.md`); `snap` catches them up at the next stop.

## How alive and navigable it feels
The village works now: with the off-screen pace fix everyone is where the schedules say, the square fills and empties
on the cast.md rhythm, shops open on time, children sit at their desks and the lamplighter does her round. The heat
map of Kettlewick shows real life on the streets, the bridges and the noodle stools. What still breaks the spell is
absence where the fiction promises presence: Fen's yak-cart stop is a campfire with no cart (QT-S3); the inn — the
social heart of the evening — has nobody at its counter for long stretches (QT-S4); Maribel's noodle cart is scenery
(QT-S2). Navigation is honest: every door and exit round-trips, every scheduled spot is reachable, but the valley is
big — a farm-to-forest errand is a long walk for the player too. Concrete suggestions: (1) place the cart and Butter
on cart days and make the cart the counter; (2) give the inn a substitute (Maribel Wednesdays, a "ring the bell"
note) and per-weather hours; (3) a noodle ShopDef for Maribel (buns/noodles, eat-here); (4) a short "Back soon —
gone to the springs" note variant naming the errand, which makes absences feel like life rather than bugs; (5) bug
sources (a net) before Juno's heart events can be earned with gifts; (6) let villagers greet each other when they
pass in the square (they already path past one another).

## Verify
```
npx vitest run tests/qa/town                      # ~70 s, 32 tests (2 it.fails repros)
QA_LONG=1 QA_DOCS=1 npx vitest run tests/qa/town/village-life.test.ts   # 91 days, 1–3 min; rewrites town-schedules.md
npx tsx tests/integration/serve.ts <port> &  npx tsx tools/shot.ts --url http://127.0.0.1:<port> --script tests/qa/town/walk.shot.ts --size 1280x720
sh .scratch/qa-town/previews.sh                   # map previews --spots --warps --reach → .scratch/qa-town/maps/
```
