# systems/festivals/winter — Steam & Snow Fair and Long Night Kindling (owner: festivals-b)

Festival modules for the framework in `../README.md`. Canon: docs/design/story.md §6/§8/§9, lore.md §8.2 (and the
Kindling Song in `src/content/lore/songs.ts`). Shared helpers come from `../autumn/{kit,stage}.ts`.

## steam_snow_fair (Winter 12, 10:00–16:00, `steamrest`)
Cold and brave while the springs are cold; joyful after `rite.hearth` / `steamrest.hot` (`data.hot`, read at opening).
| activity | host | window | rules / scoring | prizes |
|---|---|---|---|---|
| `snow_sculpture` | berto | 10–15:30, 75 s | a Warden silhouette card (7×5); tap cells to cycle empty → block → round → ◢ → ◣. Score = likeness × 80 + soundness × 20 (`sculpture.ts`; Ilka: nothing floats, Stellan: likeness, both bark a verdict) | ≥60: +40 Ilka/Stellan; winner `snow_warden_figure` |
| `ice_fishing` | thessaly | weigh-ins 11–15:30 | catches 11:00–13:00 on `steamrest` (holes drawn on the cold pools) or `mirror_tarn` count; `fishing.startContest({ scoring: 'size' })` is started at 11:00 and the module also records each player's heaviest fish from `fish:caught` (`data.fish`). Joining = putting your best fish on the scales; score = cm. A Frostcrown on a snow day wins outright. | winner `red_cord_knot`, +100 Thessaly, +60 Kesh |
| `spring_soak` | berto | all day, repeatable | foot bath: energy +90 hot / +45 (Berto's kettles) cold, `warmth` 2/1 for 6 h, a short chat with a villager (+30) | |
| `sweet_potato` | hale | all day, once | Hale's hot-iron stall: one `ember_roast_sweet_potato` | +20 Hale |
| `egg_race` | berto | 13–15:30, 30 s | the roast engine with three eggs, no refills | 3 perfect = 3 `steamrest_eggs` |
| `snowball_war` | pim | 14–15:30 | the children always win | +50 Pim/Juno, +20 Linnet |

## long_night_kindling (Winter 28, 17:00–24:00, `kettlewick`)
- **Setup**: every outdoor lantern post (`light` objects matching lantern/lamp/post; ≤ 30) is put in lamplighter's
  round order (`roundPosts`: from the shrine gate, nearest neighbour, ending at the Switchback head) and patched
  `state.on = false` (dark). Teardown patches `on: undefined` → the shared dusk schedule again (map identical).
- **17:00 `brazier`**: Yew lights the Kindling Brazier (drawn at the top of the Hundred Steps).
- **`kindling_round`** (host lune, 17:20–23:30): you carry a taper (`kindle.ts`): burns down in ~34 s walking, any
  lit lantern or the brazier tops it up; seeded gusts, telegraphed by chimes + "Wind!": standing still shelters it
  (×0.6), walking through a gust drains ×5; a guttered flame is relit at any lit lantern (no fail state). Walking up to
  a dark post lights it (action validated within 52 px). Lune lights the next dark post every 10 game minutes, so the
  village always finishes. Each ninth of the round sings the next **Kindling Song** verse (lore text, HUD strip); the
  last post → chorus + "Light kept." for everyone (+60 Lune, +40 Yew, flag `festival.long_night.kept`).
  ≥ 5 posts lit by you: `kindling_taper` (first year, or if you have none).
- **21:00 `names`**: Oriel's lines (Year 1: Ottilie Lark first; Posy answers). Activity: say a name (+40 Oriel/Posy).
- **22:00 `reflections`** (host posy): a paper scroll of the player's year (`reflections.ts`: crate chimes, crops,
  fish, friends, lanterns, deepest floor — gathered on the authority from day/fishing/npc/rites), then sit beside one
  of your four closest villagers: their flag-aware "glad of" line; pick one of three answers (+80 with them).
- Fire-side stories 22:30–23:30 (Garrick's toast, Linnet's constellation, Oriel and Posy dance, Berto's short
  speech), 23:50 "the year turns". The calendar turns to Spring 1 by the normal night.

## Verify
```
npx vitest run src/systems/festivals/winter        # pure rules (8) + full day flow, two players, clean venue (2)
npm run shot -- --params "scenario=festival-steam-snow&stage=sculpture" --ready "window.__scenarioDone === true" --timeout 120000 --out .scratch/festivals-b/ss.png
npm run shot -- --params "scenario=festival-long-night&stage=round&n=4" --ready "window.__scenarioDone === true" --timeout 120000 --out .scratch/festivals-b/ln.png
#   steam-snow: stage=fair|sculpture|eggs, hot=1 · long-night: stage=brazier|round|lit|reflections ; add --mobile
```
