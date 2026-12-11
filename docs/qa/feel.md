# Game feel — measured (owner: qa-feel)

How Lantern & Loam feels minute to minute, measured in the real browser game with a frame probe and screencast strips
(harness: `tests/qa/feel/README.md`, outputs `.scratch/qa-feel/`). Every claim below has a number or a picture.
Headless Chrome ran rAF at ~240 Hz; the controller is frame-rate independent after this pass, so 60 Hz matches.

## 1. Movement and camera (`movement.shot.ts`, `.scratch/qa-feel/movement-{before,after}.json`)

| Metric | Target | Before | After |
|---|---|---|---|
| Time to 50 % / 90 % of walk speed (84 px/s) | 90 % in 80–120 ms | 50 / **162 ms** | 34 / **104 ms** |
| Release → under 10 % speed | — | 113 ms | 79 ms |
| Release → at rest | 60–90 ms | **180 ms** (2 px/s creep tail) | **91 ms** |
| Stop glide | small | 3.8 px | 2.4 px |
| Diagonal speed (velocity magnitude) | = straight | 83.9 (normalised) | 84.0 |
| Integration | frame-rate independent | Euler `min(1, dt·k)` (faster at low fps) | `1 − e^(−k·dt)` |
| 90 ms tap: distance / facing | turns, barely moves | turns, ≤ 1 px | turns, ≤ 1.4 px |
| Player offset from view centre while running (480 px view, centre third = ±80) | stays in central third | −4..+5, peak 18.4 on reversal | −3..+5, peak 16.9 |
| Camera settle after stop (offset 10 → 2 px) | no swim | ~1.2 s (look-ahead τ 0.4 s) | ~0.6 s (τ 0.25 s) |
| Screen jitter of the player (frameState pixel lock) | 0 | ≤ 0.1 px | ≤ 0.1 px |
| Footstep interval / stride (grass) | feet planted-ish | 250 ms / 21 px per step | 208 ms / 17.5 px per step, cadence follows real speed |

Not measured by script (looked at in strips/shots): corner rounding round NPCs (`bumpAndSlide` squash + slide exists),
doors (fade 0.26/0.32 s), map-edge clamp (camera `clampAxis`; small maps centred).

## 2. Tools (`tools.shot.ts`, `.scratch/qa-feel/tools-{before,after}.json`, strips `.scratch/qa-feel/strips/`)

Latency = key-down to the impact (action sent + impact fx/sfx in the same frame).

| Tool | Impact before → after | Anticipation | Impact feedback (after) | Hit-stop / kick | Gaps closed |
|---|---|---|---|---|---|
| Hoe | 187 → **144** ms (128 from swing start) | 2 frames (`use` 0–1) | dirt clods + `tool.hoe` + soil pop | — (light tool) | swish on wind-up |
| Hoe on hard ground (miss) | silent → `tool.swing` swish | ✓ | none (no target) | — | **misses were silent** |
| Kettle-can | 126 → 127 ms | pour pose | droplets (angled), `tool.water`, crop pop | — | — |
| Sickle (weeds / air) | 174 → **138** ms | ✓ | leaves ×16 + `res.rustle` / swish only | — | swish |
| Axe, twig (final blow) | 176 → **135** ms | ✓ | woodchips+sawdust+dust, `res.crack`+`tool.axe` | none → **30 ms + 0.7 kick** | final-blow weight |
| Pickaxe, field stone (final) | 175 → **136** ms | ✓ | shards+dust, `tool.pick.break` | none → **30 ms + 0.7 kick** | final-blow weight |
| Axe, tree (each hit) | 177 → **135** ms | ✓ | chips (away from player) + canopy leaves, rising pitch per hit | 40 ms + 0.8 | — |
| Pickaxe, boulder | 249 → 209 ms (tap on a chargeable tool: hold time + 128) | ✓ | shards + grit, pop squash, pitch ladder | 35 ms + 1.0 | see debts |
| Charged hoe (iron, 2 levels) | release +173 → +128 ms | `hold` pose wobble | 5-tile area pops, dirt, `tool.hoe` | none → **56 ms + 1.4 kick** | charge cues were `ui.tab`; combat fired a bogus "full" chime at 0.8 s |
| Weapon (combat-shaped) | 103 / 104 ms | combat | combat juice on hit (predicted hit-stop) | combat | — |
| Rod | cast on release (+120 ms) | `hold` | `tool.rod.cast`, splash + ripple + plop at the bob | — (kept off on purpose) | charge cues |
| Hold-to-repeat (hoe, walking) | cadence 2.8/s → **3.05/s** (swing starts 7, 317, 645, 971, 1302 ms) | | 5 tiles in 1.5 s | | |

Charge now reads as a rising build: `tool.charge` at level 1 (pitch 1.12), `tool.charge.full` + sparkle + pad rumble at
the top level, then a weighty release (hit-stop 40 + 8·lvl ms, kick 0.6 + 0.4·lvl). Rod and weapons excluded.

## 3. Harvest, pickup, reward (`day.shot.ts` timeline, `.scratch/qa-feel/day/harvest-strip.png`)

- Harvesting four radishes with E: `harvest.pop.0 → .1 → .2 → .3` (pitch ladder audible in the tap log), crop squash
  pop, leaves, item arc → homing into the player, sparkle on arrival, hotbar slot now **hops** when its count grows.
- **First harvest!** (new): 380 ms after the first-ever harvest: cheer pose (replicated), 6 stars, floating line,
  `toast.good`. Same beat for first sale / first catch / first forage. Driven by the replicated `almanac.rec` store
  of the local player (works for co-op guests; loaded saves never re-fire).
- Drops (twig/stone): pickup trigger 654 → **514 ms** after impact (scatter 0.45 → 0.36 s, spread kept); the
  pickup's item-fly was a second full 0.42 s pop from the player's feet → now a 0.2 s **catch hop** when the icon
  spawns at the player. Impact → in the bag ≈ 1.2 s → ≈ 0.75 s.
- Day summary: opens 750 ms after bed, coins tick with a rising pitch (`day.tick` 1.07 → 1.73, 62 ms apart), "Hurry"
  skips; one press from summary to morning. Empty shipment says so kindly.

## 4. World response (`world.shot.ts`)
Walking 2 s through grass: 9 footsteps (`step.grass`, 208 ms apart), 15 decor bends live at once, rustles on brushed
foliage only (2), no dust on grass (dust only on dirt/sand, splashes on water). Grass/flower bending is visible in
strips. Lanterns/windows warm at dusk (`day/21-dusk-1900.png`).

## 5. UI response
Menu (I): `ui.open` sfx 4 ms after key-down, screen eases in (toolkit envelope 0.24 s + springy landing). Hotbar
select: `ui.tab` same frame. Dialogue: first press reveals the page, next advances; input ignored on the frame a line
starts (`startFrame`). Summary skip and morning banner fine.

## 6. The first thirty minutes — beat sheet
Real time ≈ script time for menus/scenes; walking estimated at 84 px/s; one game day = 15 real minutes
(7.5 s per 10 game minutes). Shots: `.scratch/qa-feel/day/NN-*.png`.

| Time | Sees / hears / does | Verdict |
|---|---|---|
| 0:00 | Title at golden hour, music | delight: the diorama |
| 0:04 | Creator → letter: **8 Enter presses** for the letter | ok, slightly long |
| 0:13 | Wake on the farm: **3 toasts in 2 s** ("New: Grandmother's Letter", "2 letters are waiting", "Welcome to Ninth Step Farm") under an opening scene | friction: noise at the most precious moment |
| 0:14–1:01 | Opening scene with Posy at the bridge (letterboxed, "hold E to skip"), 22 presses, **47 s**; the clock runs 6:00 → 7:10 meanwhile | delight (Posy, the key line) but long, and it eats 70 game minutes |
| 1:05 | Free at the door; mailbox 4 tiles away, bobbing marker, tracker "Read the letter" | clear goal |
| 1:10–2:30 | Read letters, hint bubble "Weeds want the sickle, twigs the axe, stones the pickaxe"; clear debris: swish → crack/break, chips, final-blow freeze, drops hop and snap into the bag | delight: tool weight (after this pass) |
| 2:30–4:00 | Hold C + walk: a row tills itself at 3/s; plant, water (~0.5 s per tile) | flow |
| 4:00–14:00 | (real game) walk to Posy's cottage, the village, the Pantry; 5 villagers; Lantern nook — covered by `tests/integration/playthrough.shot.ts` | long walks: dead air risk between places |
| ~12:00 | Dusk 18:20–19:00: windows warm, music → `dusk`, lanterns on | good; no camera beat for the first dusk |
| ~15:00 | Bed → summary 0.75 s later, tally ticks, "Hurry" | good |
| 15:05 | Morning banner "Tuesday · Mistbloom 2" **overlapped by the "A letter is waiting" toast**; music cue `dusk` then `dawn` 0.5 s apart | friction |
| ~19:00 (day 5 in a real run, forced here) | First harvest: pop ladder + **First harvest!** cheer | delight (new) |
| 15–30:00 | Day 2: mail, forage, first sale at the Pantry → **First sale!** coins + cheer (new; wired to `almanac.rec.c.sold`, not yet seen in the browser) | delight (new) |

## 7. GDD §14 checklist

| Item | Pass | Evidence |
|---|---|---|
| 2-frame wind-up → impact → follow-through | ✓ | `use` 4 frames, impact on frame 2, played at 1.3× (impact ~128 ms) |
| Impact particles of the right material | ✓ | taps: dirt / water / leaves / woodchips+sawdust / stone+grit |
| Punchy sound with random pitch | ✓ | every impact sfx has `vary`; pitch ladders on trees/boulders/harvest |
| 30–60 ms hit-stop + tiny kick on heavy hits / final blows | ✓ (after) | trees 40, boulders 35/55, small final blows 30 (new), charged release 48–56 (new) |
| Harvest squash, arc, magnet, pitch ladder, quality sparkle | ✓ | harvest taps + strip; quality text + sparkle in `crops.ts` |
| Grass/flowers bend, bushes shake, dust/splash steps | ✓ | world probe: 15 bends, step ids per terrain |
| Birds scatter, butterflies, chimney smoke, chimes | partial | chimney smoke in every tap log; birds/critters exist in resources (`birds.ts`, `critters.ts`) but were not measured |
| Panels ease in, slots bounce, counters tick, summary tallies | ✓ | menu envelope, hotbar press bump + gain hop (new), `day.tick` ladder |
| Dusk is an event | partial | windows/lanterns/music; no first-dusk camera moment |
| Reduce motion (no shake/flash) | ✓ | all new shakes go through `fx.shake` (camera honours it); gain hop off when `reduceMotion` |

## 8. Changes made (feel only — no rules, state or balance)
| File | What | Why |
|---|---|---|
| `src/engine/players/controller.ts` | ACCEL 14→23, DECEL 20→30 as `1−e^(−k·dt)`, STOP_EPS 6 px/s; SWING_TOTAL 0.35→0.30; swing impact/dur ÷ `swingRate`; `tool.swing` swish on swung tools; charge cues `tool.charge` / `tool.charge.full` + sparkle + rumble; charged-release hit-stop + kick | §1, §2 targets |
| `src/engine/players/kinds.ts` | `swingRate()` (1.3 for hoe/axe/pickaxe/sickle); body anim plays at it (local + remote); walk cadence 1.2× scaled by real speed; drop scatter/hop 0.45→0.36 s (spread kept) | latency, feet, pickup pace |
| `src/engine/players/motion.ts` | footsteps read the walk anim's own clock (`stepAt`) | steps stay on the beat at any cadence |
| `src/engine/worldview/camera.ts` | LOOK_AHEAD 18→16, look-ahead rate 2.5→4 | camera swim |
| `src/engine/fx/fly.ts` | catch hop (0.2 s) for icons spawned at the player | pickups felt twice as slow |
| `src/systems/resources/nodes.ts` | small rock/branch break: 30 ms hit-stop + 0.7 kick | final blows had no weight |
| `src/systems/combat/local.ts` | mallet "fully wound" cue only for weapons, `tool.charge.full` instead of `ui.tab` | tools got a false "full" at 0.8 s |
| `src/systems/menu/hud-bottom.ts` | hotbar slot hops when its stack grows | "the hotbar count ticks" |
| `src/systems/farming/first-juice.ts` (+1 line in `index.ts`) | First harvest / sale / catch / forage celebration from replicated state | missing reward beats |

## 9. Remaining feel debts (priority order, owner)
1. **Wake-up noise** (quests/mail, day, engine/ui): 3 toasts in 2 s at the first wake, and next morning a toast lands
   on top of the morning banner. Queue toasts behind banners/cutscenes; merge "New: Grandmother's Letter" + "2 letters".
2. **Opening scene length + clock** (cutscenes/kernel): 47 s / 22 presses while the clock runs 70 game minutes. Pause
   the clock during local theatre or start the day after it; trim a few lines.
3. **Tap on a chargeable tool** (players): a quick tap waits for release, then plays the full wind-up (209 ms vs 136).
   Fix idea: start the `use` wind-up immediately and only switch to `hold` after ~120 ms held.
4. **Tree canopy ghosting while chopping** (resources `fall.ts` `drawTreeFx` uses its own "behind" test, not
   worldview's `isBehind`): `.scratch/qa-feel/strips/after-axe-tree.png` rows 2–3. Not reproduced by a per-frame fade
   probe with one hit; needs a look by resources.
5. **Morning music** (soundscape): `music:dusk` then `music:dawn` 0.5 s apart at the summary → morning hand-off.
6. **Dialogue mis-skip guard** (engine/ui): a reveal press landing just as a box completes advances it unread; add a
   ~120 ms grace after a box finishes typing.
7. **First dusk as an event** (atmosphere/day): a one-time camera linger + lamplighter beat on day 1 at 18:30.
8. **Facing up hides the swing** (art/players): the tool and the target tile sit behind the head (strips `*-rock`).
9. **Summary "Tomorrow" panel empty** on day 1 (day) — probably the festivals module that failed to load in this run.

## 10. Final wave (fix-polish) — debts closed / handed over
| Debt | Status | Evidence |
|---|---|---|
| 3. Quick tap on a chargeable tool (209 ms) | **handed to fix-engine** (players controller): start the `use` wind-up on press with the swing "armed"; hold the impact while `armed && held && t < 0.18 s`; past 0.18 s switch to `charging` (hold pose, `t = 0`); released earlier → `armed = false`, impact at the normal ~128 ms with charge 0. No hook exists to do it from a system. | — |
| 4. Tree turning see-through while chopping | **fixed** (`resources/fall.ts`): the "ghost" was the 0.35 white hit flash over the whole crown plus the shake draw using the base sprite (`tree.maple`) instead of the seasonal one the world draws (`tree.maple@spring`) — an art swap on every hit. Now: seasonal id, flash 0.12 for 45 ms, the tree stays drawn (opaque, still) for 1.4 s after each hit so it never flickers into the world view's behind-fade between swings; it fades only when the player stands north of the trunk under the crown. | `.scratch/fix-polish/chop-strip.png` (before) → `chop-strip-after.png` |
| 5. Morning music `dusk` then `dawn` | **fixed** (`engine/atmosphere/sound.ts`): reproduced (`music "dusk" h=6.00`, the director's input hour was last night's: the draw pass that refreshes it is skipped under the summary). The director now reads the clock live and applies a change only after it holds for two ticks. Unit test in `sound.test.ts`. | `.scratch/fix-polish/morning.ts` |
| First sale celebration | **verified in the browser**: selling one radish at the Pantry → `almanac.rec.c.sold` 0 → 1, "First sale!" + coins + cheer after the shop closes (the moment now waits until no screen/dialogue/cutscene covers the world, so an overnight sale is not lost under the summary). | `.scratch/fix-polish/firstsale-1.png` |
| Item feed / hotbar hop vs touch controls | **fixed**: the touch feed stops above the first touch control under its column; hotbar page arrows 18×20 on touch. | `.scratch/fix-polish/se-feed.png` |
| Outdoor music gaps | ambience lifts ×1.18 while the track rests between passes (the gap reads as the world breathing). | — |

