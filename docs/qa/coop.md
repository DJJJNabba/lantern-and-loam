# QA report — co-op (qa-coop)

Scope: 2–4 players doing everything; replication, authority, per-player vs shared state, the co-op experience.
Tests: `tests/qa/coop/**` (README there). Screens/data: `.scratch/qa-coop/` (`b-<tag>-*.png`, `matrix.json`,
`soak*.json`, `browser-*.json`). Date of run: 2026-12-10/11, tree in flux (≈20 agents editing).

## Verdict
**Shippable as "optional, LAN-friendly co-op" — with three small fixes first (QA-COOP-07, -08, -01).**
The netcode itself held up far better than its test history suggested: across 75 actions × 3 junk-argument variants,
~25 scenario tests, a 4-player × 4-game-day bot soak (64 hourly checkpoints) and five real-browser sessions (desktop,
3 players, 300 ms lag, phone guest, production `npm run host`) I found **zero state desyncs and zero crashes**. Every
system's authoritative state converges on every guest. What is weak is the *experience around* the netcode: no
message when the host leaves, a fiddly join path (look editor loses the Join tab), no prediction on slow links, and
a handful of authority handlers that trust the client's position (remote shopping/talking/descending).

Must fix before calling it shippable: QA-COOP-07 (guests get no visible reason when the host quits), QA-COOP-08
(Done in "Your Look" drops the joiner back on the Host tab), QA-COOP-01 (buy from any map with the shared wallet).
Should fix: QA-COOP-04, -02, -06, -09, -10.

## 1. Static audit against ARCHITECTURE §3 (grep-driven, all of `src/systems/**`)
| Where | Rule | Finding | Risk | Status |
|---|---|---|---|---|
| `*/index.ts` `new WeakMap<Game, Local>()` (almanac, building, day, depths, fishing, menu, npc, quests, ranching, resources, shops, skills, title) | 1 | per-game runtime objects keyed by Game — caches/UI only, except below | none | ok |
| `depths/state.ts` `Local.defeats/downed/burn/hz/dream` | 1 | authority-only runtime timers outside stores (downed is mirrored in the shared store) | save mid-defeat/burn loses the timer; no desync | open, low |
| `npc/agents.ts` runtime `talking` | 1 | who is talking lives outside stores; a leaver kept the villager busy 90 s | frozen villager | **fixed** (npc/index.ts, `player:leave`) |
| `menu/item-grid.ts` `kicks`, `lastHover`, `reduceMotion`, `colorOf`; `ranching/draw.ts animCache`; `title/ui-kit.ts cache/resolver` | 1 | module-level UI caches | cosmetic, one game per page | ok |
| `combat/monster.ts:75`, `ranching/entities.ts:29-193` | 8 | `Math.random()` in authority AI (monster cooldown, animal wander) | host-only, non-deterministic, no desync | open, low |
| `resources/nodes.ts`, `trees.ts`, `util.ts shake` | 6 | hitstop/shake gated on `world.current` inside `onStateChange` | runs on every client on that map: ok | ok |
| `game.player` (161 uses) | 4 | all in UI/HUD/draw/debug commands or client signals; none inside action handlers / onAuthority / simulate | — | ok |
| `shops/core.ts:203` `offers(def, player ?? game.player)` | 4 | default = local player, but every action passes `ctx.player` | none today | ok |
| `npc/talk.ts near()` | 3/7 | reach skipped when the villager is not materialised (nobody on its map) → talk/gift from any map | friendship farming | **fixed** (QA-COOP-03) |
| `shops/core.ts visit()` | 3 | no reach check when `at` is omitted (`at` is client-supplied too) | shop from anywhere | open QA-COOP-01 |
| `depths/index.ts depths.enter` | 3 | no location check | teleport into the Depths | open QA-COOP-06 |
| `rites.offer`, `ranch.buy`, `menu.chest {open}` | 3 | no reach/visit check (offer from any map; buy animals anywhere; mark any uid "viewed") | low | open QA-COOP-09 |
| `engine/players/player.ts` getters | 4 | `asleep/energy/health` of OTHER players on a guest read the private store (defaults) | wrong UI if used | open QA-COOP-04 (glue3) |
| UI store mutation | 2 | none found by grep; no guest-side "mutator on guest" error in any run | — | ok |

## 2. Action matrix (guest invokes, junk args) — `matrix.test.ts`
75 registered actions (incl. festivals, guide) × {`{}`, `null`, junk object} = 225 calls: **159 refused with a
readable `ActionError` (code + sentence), 66 ok (idempotent/no-op), 0 crashes, 0 timeouts, 0 desyncs** after any call.
Accepted-with-empty-args worth a look: `depths.enter` (teleports, QA-COOP-06), `title.profile` (can blank the
caller's own profile), `player.sleep` (sleep anywhere — by design?), `menu.chest`.
Positive semantics (guest's own inventory/energy/skills/friendship, host state identical): covered per scenario below.

## 3. Scenarios (loopback, real content) — all green unless noted
| Scenario | Result |
|---|---|
| Farming together: guest tills/plants/waters with its OWN seeds + energy; host energy untouched | pass |
| Same tile: plant race → exactly one seed spent; harvest race → one harvest; overnight growth identical | pass |
| One chest, both take slot 0 at once → items conserved; viewers list shows both | pass |
| One machine loaded by both at once → one input consumed; collected once after 3 nights | pass |
| Shipping crate: both ship, sale once into the shared wallet | pass — note: **take-back returns ANY player's last drop into the caller's bag** (design question, QA-COOP-11) |
| Shared wallet, 3 buyers, money for 2 → exactly 2 succeed, never negative | pass (but bought from the farm: QA-COOP-01) |
| Mail per player (guest has its own letters), skills per player, quests shared | pass |
| NPC talk by two (busy bark), friendship per player | pass |
| Guest disconnects mid-conversation → villager free again | **was failing (busy 90 s) — fixed** |
| Talk to a villager on another map | **was accepted — fixed** |
| Lantern offerings by both players into one set; relight scene plays on both, commits once, lit + flags on both | pass (scene ≈ 55 s) |
| Coop placed (refused while a player stands in the footprint), finished, hen bought, petted by both at once → one pet | pass |
| Combat on `depths:1`: both hit one monster, kill replicates, `skill:xp` combat to both | pass |
| Guest ALONE on `depths:1`, host on the farm: host simulates it, 3 monsters move, positions within 40 px on the guest, despawn replicates | pass |
| Guest indoors / host farm: per-map routing; changes made while away arrive with the map snapshot | pass |
| Sleep gate, 3 players: two asleep → no night; get up again; all asleep → night | pass |
| Guest in the Depths while the host sleeps → day waits; 02:00 collapse ends it, guest wakes on the farm | pass |
| Guest disconnects during the summary → gate releases | pass |
| 02:00 collapse with 2 players | pass — each collapse charges the SHARED wallet (−50 then −45): 4 players can lose ~4× (QA-COOP-12) |
| Late join: mid-day (crops, running machine, construction site, villagers walking), host in the Depths (guest spawns on the farm), 01:55 | pass, world + npc store identical |
| Drop (no bye) → host save + reload keeps the guest's bag → rejoin as the same id, bag intact | pass |
| Host quits → every guest back to solo with an error string | pass (state) — but nothing is SHOWN (QA-COOP-07) |
| Going to bed during the morning fade-in | **fails: day never ends until 02:00** (QA-COOP-02) |
| Festivals with guests | not covered (festivals had no index.ts during most of the run) |
| Fishing by two in one pond | not covered beyond the matrix (minigame replay needs a scripted fight) |

## 4. Soak — `soak.test.ts`
| Run | Players | Game time | Checkpoints | Desyncs | Crashes | Errors | Wire |
|---|---|---|---|---|---|---|---|
| default | 3 | day 0 06:00→12:00 (speed 20) | 6 | 0 | 0 | 0 | host out 535 KB, guests in ~265 KB each |
| `QA_LONG=1` (201 s) | 4 | 4 game days (speed 20) | 64 | 0 | 0 | 0 | host out 5.9 MB, guests in ~1.95 MB each, out ~70 KB |
Real browser, normal speed (desktop run): host out ≈ 1.6 KB/s per guest (14 msg/s), guest in ≈ 2.7 KB/s
(18 msg/s), guest out ≈ 0.9 KB/s; join snapshot ≈ 140 KB. Comfortable for LAN and home internet.

## 5. Real browsers (`browser/coop-session.shot.ts`, separate browser contexts, real title UI)
Runs: desk (1+1), `GUESTS=2 LAG=300` (guest 1 +300 ms each way, 2 % +400 ms retransmit spikes), `MOBILE=1`
(phone guest, taps), production (`npm run build` + `npm run host`, phone guest). Checkpoint images:
`.scratch/qa-coop/b-desk-{0..10}-*.png`, `b-lag300-*`, `b-mobile-*`, `b-prod-*`.
- Join through Play Together: works on desktop and phone (keypad taps); join takes 0.4–1.5 s.
- Both clients play their own first-day arrival scene at once (local theatre) — fine, but each is told
  "WASD to walk about" (also on the phone, QA-COOP-13).
- Avatars: distinct looks, names over heads, the players chip shows the other's map ("Bo — Kettlewick"). Walking,
  tool swings, tilled soil, emote bubbles and quick chat appear on the other screen.
- Shared chest open on both screens; a take on one updates the other live (b-desk-6).
- Bed: guest asleep gets "Waiting for Ana… / Get up"; the HOST gets **no hint** that someone is waiting (QA-COOP-14).
  Summary shows co-op chips on both; next morning identical; shared stores equal at the end on every run.
- Remote motion: 0–2 backwards steps, 0–1 jumps in 64 samples; smooth.
- Lag 300 ms: every action round-trips in ~620 ms (no prediction) — tools feel sluggish but nothing rubber-bands or
  desyncs; the lagged guest still showed `playing` 3.5 s after the host quit (others returned at once).
- Host quit: guests return to the title **without any visible message** (QA-COOP-07).
- Phone guest: no touch overlay (stick/buttons) visible in game in the emulated phone (QA-COOP-15, verify with qa-mobile).
- No page errors in any run (`browser-*.json`).

## 6. Findings
| Id | Sev | Area | Repro / test | Status | Owner |
|---|---|---|---|---|---|
| QA-COOP-07 | major | title/net UX | host quits → guest lands on title with no message visible 3.5 s later (b-desk-10; a short toast may have expired — needs a persistent notice) | open | title |
| QA-COOP-08 | major | title | Join → "Change look" → Done returns to the HOST tab, typed code lost (desk-join-1.png) | open | title |
| QA-COOP-01 | major | shops | `findings.test.ts` QA-COOP-01: `shops.visit` w/o `at` has no reach check → buy from the farm with the shared wallet | open | shops |
| QA-COOP-03 | minor | npc | talk/gift a villager on another map — `social.test.ts` | **fixed** (`npc/talk.ts near()`) | qa-coop |
| QA-COOP-05 | minor | npc | guest drops mid-talk → villager busy/frozen 90 s — `social.test.ts` | **fixed** (`npc/index.ts`) | qa-coop |
| QA-COOP-02 | minor | players | `findings.test.ts`: sleep during the morning fade (endingDay) → `checkAllAsleep` returns early, never re-checked | open | glue3 |
| QA-COOP-04 | minor | players | `social.test.ts` it.fails: `IPlayer.asleep/energy/health` of others on a guest = defaults (private store) | open | glue3 |
| QA-COOP-06 | minor | depths | `findings.test.ts`: `depths.enter` from anywhere | open | depths |
| QA-COOP-09 | minor | rites/ranching/menu | `rites.offer`, `ranch.buy`, `menu.chest` without reach/visit checks | open | owners |
| QA-COOP-10 | minor | title | mouse click on a look preset (`pre.N`) does not apply it; Randomise works (probe-preset.png) | open | title |
| QA-COOP-11 | design | day | "Take back" returns another player's drop into the caller's bag | question | day |
| QA-COOP-12 | design | players | 02:00 collapse fee per player from the shared wallet (×4 in a full room) | question | players |
| QA-COOP-13 | minor | tutorial | "WASD to walk about" shown to a touch guest | open | guide owner |
| QA-COOP-14 | minor | day | host gets no "Bo is waiting for you" hint | open | day |
| QA-COOP-15 | verify | mobile | no touch overlay visible for the emulated phone guest | verify | qa-mobile |
| QA-COOP-16 | minor | title | Enter (chat key) after the summary opens the emote wheel on guests | open | title |

## 7. What co-op needs to be FUN (not just correct)
Missing, cheap and high value: a "waiting for you" nudge for players still up; a visible goodbye when the host
leaves and a one-tap "rejoin" if the guest dropped; the players chip as a button that pings the other's position
(world marker + edge arrow) — players on different maps currently cannot find each other; a "go to" for the farm
(guests spawn on the farm even when the host is in the Depths). Already present and good: direct item giving
(interact another avatar → Give), emotes + quick chat, shared chests with live views, the summary chips.
Bigger: client-side prediction of tool swings (300 ms links feel slow); festival minigames and combat scaling with
player count (monster budget does not scale, festivals not yet testable); guest progress when the host is absent
(no host migration — the farm exists only while the host plays; say so on the Join screen); a "How to play
together" card on the title (same Wi-Fi → code; over the internet → `npm run host` behind a tunnel) for non-technical
players; per-player mailboxes are right, but the morning "letters waiting" should not repeat for late joiners.
Not implemented by me: the give-item interaction already exists in the players provider; the rest is outside my lane.
