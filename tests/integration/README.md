# tests/integration — the game as one piece (owner: glue, wave 5: glue2)

Headless tests that load the REAL content, the world + players + atmosphere providers and every gameplay system,
exactly like `boot.ts` (same globs, same discovery rules), then play the game at the state level.

| File | What it proves |
|---|---|
| `_harness.ts` | `createIntegrationGame({ seed })` → `{ t, g, me, travel, stand, hold, use, interact, call, minutes, secs, night, count, map, need, errors }` |
| `first-week.test.ts` | the whole first week: letter → field (tools, till 15, plant, water) → Posy → Kettlewick → Pantry (counter behaviour, Shop-first offer, buy) → five villagers → Lantern of Loam → chest + lantern → ship → sleep/summary/morning/autosave → reload; days 2–7: hand craft + workbench + drying rack, gift, notice-board request delivered by holding the item and interacting (npc → `quests.tryDeliver`), rain day, forge upgrade (2 days, closed Fridays), sign + bookshelf lore, bench, Cedarhush tree (6–11 swings) vs protected village tree, harvest (kettle-can refills at the well), first rite offering, 02:00 collapse charged once |
| `doors.test.ts` | every exit/door warp on every real map: target builds, arrival spot is walkable, the way back lands near the warp; known, owned exceptions are listed in `KNOWN` |
| `keepers.test.ts` | every shop is staffed when its hours say open, all week, through the real schedules; errands show an honest "Back at" note |
| `world-rules.test.ts` | §12 on real maps: veils (solid/uncuttable, open on mist days), protected village trees/lamps/benches/signs vs player-placed lanterns, forage budgets, sign reading order + `lore:found` once, Lantern of Loam objects, Ninefold Ring witnesses |
| `second-week.test.ts` | week two (glue2): Lantern of Loam relit for real (every set, light, boon: glasshouse), forge upgrade collected, coop ordered + built, hen bought/fed/laying, first fish through cast → bite → fight → replay, Depths to floor 5 (monster slain, waypoint lit), Farming 5 + perk, Archive donation, a cooked dish + a brewed cup, save/reload keeps the coop interior |
| `perks.test.ts` | table-driven: every perk in content/skills changes a measurable number through its consumer; calm → friendship, effective level, sale perks once |
| `rites.test.ts` | the nine great lanterns + offering stones on the real maps open their rite; Warden boon tables |
| `obtainable.test.ts` | furniture all sold/crafted, carpenter rotation, recipe cards listed, courtship fallbacks, Night Market stalls |
| `glue.test.ts` | Use-with-food on a machine loads / on a villager offers; hot springs soak; Firstflame → Moon offering; nest box + incubator; Depths light; door hook |
| `playthrough.shot.ts` | NOT a Vitest file: the same week in the browser with a screenshot storyboard (see below) |

```ts
const h = await createIntegrationGame({ seed: 11 });
h.need('farming', 'quests');           // readable failure when a system did not load
h.travel('farm', 'start'); h.hold('hoe_worn'); h.stand(30, 51, 'up'); await h.use(30, 50);
h.minutes(30);                          // game minutes at clock speed 10 (villagers walk)
h.secs(1);                              // real seconds (0.5 s polls: reach objectives, sightings)
await h.night();                        // full night pipeline
```
Systems that fail to import (other agents mid-edit) are skipped and listed by `h.errors()`.

## Verify
```
npx vitest run tests/integration                     # ~10 s
npx tsx tests/integration/serve.ts 5391 &           # private no-HMR server (restart it after source edits)
npx tsx tools/shot.ts --url http://127.0.0.1:5391 --script tests/integration/playthrough.shot.ts           # .scratch/glue/d-*.png
TAG=m npx tsx tools/shot.ts --url http://127.0.0.1:5391 --script tests/integration/playthrough.shot.ts --mobile
```
The playthrough presses real keys (E interact, C use, Enter, Escape only when a screen is open) and teleports between
places; it parks the mouse at the right edge (a pointer near the player steers the aim). It prints NOTES (quest
states, money, errors) at the end - read them and look at every PNG.
