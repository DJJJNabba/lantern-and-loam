# systems/festivals/autumn — Harvest Table and Lanternfall (owner: festivals-b)

Festival modules for the framework in `../README.md` (discovered from `<festivalId>/index.ts`). Design canon:
docs/design/story.md §6/§8/§9, lore.md §8.2. Pure rules live beside each module and are unit-tested; the client
minigames only render that same logic from the run's seed; the authority replays inputs to score.

## harvest_table (Autumn 14, 11:00–17:00, the square)
| activity | host | window | rules / scoring | prizes |
|---|---|---|---|---|
| `potluck` | maribel | 11–13 | set one cooked dish (`category cooked` + tag `dish`) from the bag on the long table. Judged at 13:00 by Berto, Posy, Oriel: one in-voice line each keyed to the dish's main tag + their gift tastes (`potluck.ts#judgeDish`), then Oben's bowl. Hidden warmth = price band + quality + autumn crop (`autumnFit`: recipe inputs from autumn-only crops / fruit / forage, or the festival dish) + tastes. Never shown. | +60 Berto/Posy/Oriel, +40 Maribel |
| (14:00) Village Book | — | — | highest `price × quality mult × 1.5 if autumn` beats Posy's pickles (500) or Posy wins (Oben's pot = 510) | `village_book_page`, +200 Berto/Oriel/Maribel, flag `festival.harvest_table.book` |
| (14:00) the feast | — | — | everyone eats: `maxEnergy +20×tier` (10 h), luck +1 at tier ≥ 2, energy +40×tier; tier from the table's average warmth | |
| `table_setting` | maribel | 11–16:30 | Maribel calls 2,3,4,5 orders; tap a dish on the pass, then the guest (14 orders, `table-setting.ts`) | ≥10: +60 Maribel; winner (≥10): `maple_ribbon` |
| `chestnut_roast` | berto | 15–16:30, 40 s | chestnuts shiver, POP; pull ≤0.7 s after = perfect 3, ≤1.6 s = good 2, early = raw, late = burnt (`chestnut-roast.ts`) | `hot_toasted_nuts` per 10 pts (≤3); winner 3 `candied_chestnuts` |

## lanternfall (Autumn 28, 16:00–23:00, Lantern Bridge)
| activity | host | window | |
|---|---|---|---|
| `lantern_making` | lune | 16–20 | paper colour (amber/white always; others when the bag holds `lantern_paper_<c>` or Lune ≥ 4 bonds), frame (round/square/tall), ink, a 10×8 pixel motif (tap/drag or stamps), "let go of" / "hope for" lines. `design.ts` (hex bit string, `sanitizeDesign` on the authority). Saved in `data.designs[pid]`. |
| `ledger_reading` | oriel | 19:00 beat (re-hear 19–22:30) | `ledger.ts#ledgerLines`: the lanterns lit in verse order, a line by count (0/1–3/4–7/8/9), the Year-1 confession while quest `lanternfall_y1` is active, the play, the school. Played as dialogue to everyone on the venue. |
| `lantern_float` | kesh | 20:00 bell (late release ≤ 22:30) | every player on the venue is released at the bell (default amber lantern if none made). |
| `whose_lantern` | lune | 20:30–22:30 | three lanterns in Lune / Juno / Wren's styles; 1 pt per right painter (+50 with them); 3/3 winner: `painted_lantern_charm` |

**The river of light** (`river.ts` pure + `river-view.ts` client): a BFS flow field over the venue's water (bridges
count as water; lanterns under a bridge are hidden), mouth = the border water tile furthest downstream (SW); ~150
village lanterns over 75 s + a trickle all night, one great lantern per great lantern lit, each player's own painted
lantern (motif drawn pixel by pixel with `fx.px`). Per lantern: body on `detail` (unlit, tinted by paper), a flipped
reflection, a long glow streak and a halo on `glow`; ≤ 24 light pools (own/great first, then nearest the view centre)
of the renderer's 64. The camera follows the local player's lantern for 9 s (player locked `festb.float`). The
Ninefold Ring's lit witness lanterns flare at the bell. Music: `festival` → `festival.night` from 18:30.

## Shared helpers
`kit.ts` (hash, seeded prng, shuffle — pure) · `stage.ts`: `placeNear`, `stand(ctx, npc, tx, ty, facing, doing)` (a
festival-only spot on a free tile + crowd override), `standAt`, `activeData(game, id)` (any client),
`local(game, key, init)` (client-only cosmetic scratch, never gameplay), **`updateSoon(ctx, fn)`** — use instead of
`ctx.update` inside an activity `input` (the core is already updating the store there and a nested write is lost).

## Verify
```
npx vitest run src/systems/festivals/autumn        # pure rules (16) + full day flow, two players, clean venue (2)
npm run shot -- --params "scenario=festival-lanternfall&stage=float&secs=30" --ready "window.__scenarioDone === true" --timeout 200000 --out .scratch/festivals-b/lf.png
#   stage=making|whose|float, lit=<n great lanterns>, secs, dlg=1 keeps dialogue; add --mobile
npm run shot -- --params "scenario=festival-harvest-table&stage=roast&secs=10" --ready "window.__scenarioDone === true" --timeout 120000 --out .scratch/festivals-b/ht.png
#   stage=square|potluck|table|roast
```
Debug: `festival harvest_table activity chestnut_roast`, `festival lanternfall start`.
