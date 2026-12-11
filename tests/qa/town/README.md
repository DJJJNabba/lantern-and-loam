# tests/qa/town — the world and its people (owner: qa-town)

Headless audits over the REAL content and systems (reusing `tests/integration/_harness.ts`), plus a browser walk.
Findings and coverage: `docs/qa/town.md`. Raw reports land in `.scratch/qa-town/`.

| File | What it proves | Reports |
|---|---|---|
| `maps.test.ts` | every real map builds; warps → existing map+spot, arrival free, return ≤ 2 tiles; building doors ↔ interiors (entry + exit onto `door.<id>`); cast.md REQUIRED spots exist + reachable from every arrival (pocket flags named); pockets, spots on solids, overlaps, blocked exits | `maps-*.json` |
| `routes.test.ts` | every schedule leg (home → stop → stop) walked like the agents; travel time vs stop gap at the stroll and at the unseen pace | `routes.md/json` |
| `village-life.test.ts` | real npc system over whole days: arrivals, stuck, beds, shared tiles, warps, shop staffing, school, Lune, Fen/Sable presence, the square vs cast.md, heat maps, timelines | `life/*.md`, `heat/*.png` |
| `pace.test.ts` | off-screen villagers keep appointments; visible ones stroll | |
| `dialogue.test.ts` | structure, markup, real text layout at the box wrap, condition references, weather words, coverage sweep (fallback voice), 20 real chats per villager (screenplays), once/choices, gift tastes × every item, limits/birthday/caps | `talk/*` |
| `shops.test.ts` | counters ↔ ShopDefs, stock sanity, buy at every real counter, forge/eggs/meal, stock reset, Fen rotation, festival/night market, honest notes | `shops-*.json` |
| `requests.test.ts` | notice-board givers are around to receive (`it.fails` QT-Q1, quests) | `requests.json` |
| `engine-repro.test.ts` | minimal repros outside our fix rights (`it.fails` QT-E1, glue3) | |
| `walk.shot.ts` | browser walkthrough (not Vitest): maps day/dusk, talks, counters, Social | `walk/index.md` |
| `_town.ts` `_life.ts` `_talk.ts` | helpers: flood fill with pocket flags, cast.md parsing, day simulator, condition sweep evaluator | |

```
npx vitest run tests/qa/town                                     # ~70 s
QA_LONG=1 npx vitest run tests/qa/town/village-life.test.ts      # 91 days (1–3 min); QA_DOCS=1 rewrites docs/qa/town-schedules.md
npx tsx tests/integration/serve.ts <port> & npx tsx tools/shot.ts --url http://127.0.0.1:<port> --script tests/qa/town/walk.shot.ts --size 1280x720
```
Conventions: a test fails only on problems not in its `KNOWN` list (each known item has an id in docs/qa/town.md);
`it.fails` marks a reproduced bug someone else owns — flip it to `it` when fixed.
