# Integration report — wave 4 (owner: glue)

How the wave-3 systems hold together as one game, measured by playing the first week: headlessly with the real
content and every system (`tests/integration/*.test.ts`, 32 tests, ~10 s) and in the browser with a scripted
playthrough and a screenshot storyboard (`tests/integration/playthrough.shot.ts` → `.scratch/glue/d-*.png` desktop,
`m-*.png` phone). Production: `npm run build` passes, `vite preview` boots to the title and into `farm` with
`window.__errors = []`, devtools inert, no dev-only module imported by shipped code (scenarios are lazy chunks that
only load with `?debug=1&scenario=`).

## Works end to end (asserted)
- **Day 1**: title → New Game → creator → letter → wake on `farm/start` with the starter kit → mailbox letter →
  quests `meet_posy` + `first_radishes` start side by side → weeds/twigs/pebbles with the right tools (wrong tool
  thunks; field stone 2–3 swings) → till 15, plant 15 radishes, water → Posy at her cottage (`meet_posy` done) →
  Kettlewick (reach) → Pantry: counter tap opens the shop, Odessa offers **Shop / Talk**, buy seeds (wallet down,
  bag up) → five villagers (`village_intro` done) → Lantern of Loam nook (`loam_lantern` done, `first_rite` starts)
  → chest + lantern placed at home → forage picked and shipped → bed → night sale, ledger, summary, morning banner,
  autosave → quit to title → **Continue** card shows the new date/chimes and resumes.
- **Days 2–7**: hand-crafted workbench, drying rack crafted at it, loaded, collected next morning; gift; notice-board
  request accepted and completed by *holding the item and interacting* with the giver (npc → `quests.tryDeliver`, no
  chat, no gift); rain day waters the plot; forge upgrade (2 days; closed Fridays, collected on day 6); sign + Archive
  bookshelf (`lore:found` once); bench; Cedarhush tree felled in 8 swings with the worn axe; village tree refused;
  radishes ripe on day 5 (kettle-can must be refilled at the well – 40 water < three days × 15 tiles); first offering
  at the Lantern of Loam completes `first_rite`; staying out past 02:00 → collapse, −10 % chimes charged once, half
  energy, Posy carries you home.
- **Doors**: 91 exit/door warps on every real map: target builds, arrival walkable, way back lands near the warp.
- **Keepers**: all ten shops staffed whenever open over a full week of real schedules.
- **§12 rules**: spirit-path veils (solid + uncuttable; walk-through wisps on mist days); village trees, lamps,
  benches, signs protected; player-placed lanterns pick back up; forage within budgets on all 12 budgeted maps.

## Fixed this wave
npc ↔ quests (delivery handled by the npc interact; the runtime wrap is gone) · npc ↔ shops (keeper at the counter
offers Shop first; prompt says "Shop"/"Hand over"; a substitute *away* from the counter no longer sells – Maribel at
her noodle cart used to open the Pantry) · `furn.shop_counter` / `furn.tasting_counter` → behaviour `shop_counter`
(prompt from the run or the zone in front) · shop screen closes when leaving the map; long keeper lines fit their tag
· honest "Back at H:MM" notes from keeper schedules + Sunday/lunch hours for forge, teahouse, lodge, Fen; Odessa's post
counter · hand recipes (65) restored (`HAND` sentinel in the recipe helper) · paddies only by a CHARGED hoe, with a
hint on plain swings · off-season seeds name the poetic seasons · tool power vs hp (×0.75 share) · protected objects
+ veils in resources · Loam fallback RiteDef (content `loam` now exists and wins) · `state.lantern` read as the rite of
offering stones · crate screen uses the menu ItemGrid, focuses the first shippable stack · debug sessions auto-dismiss
the summary (`?summary=hold` keeps it) · quest fanfare waits for the morning banner · double "letters waiting" toast
· tracker publishes its rect (touch feed stacks under it) · Settings "All keys…" → full rebinding page · sitting uses
`players.setPose` · poetic season on title cards · long book titles wrap · Continue focused only once saves are fresh
(Enter after quit-to-title started a NEW game) · solo Enter no longer opens the emote wheel · shorter arrival toast ·
starter quest chain parallelised so day-1 actions count.

## Flaky / unverified
- Browser only, once: the bed prompt said "Tomorrow: Rain" and the summary/morning said Mist. Not reproduced
  headless (10 nights consistent). Watch it.
- The playthrough teleports between places (no walking/pathing) and approaches villagers by holding them (`npc.hold`)
  – real pathing to a moving NPC is covered by the npc tests, not here.
- Touch overlay was not exercised (the phone run is kbm-in-a-phone-viewport until a real touch arrives).

## Remaining issues (priority, owner)
1. **players (engine/players)** – *Use* with an edible held on a machine asks "Eat the X?" instead of loading it
   (`controller.ts` `confirmEat` before dispatch). Skip the eat prompt when the aimed object/entity has a behaviour
   with `onUse`/prompt. Interact works meanwhile.
2. **kernel** – `time 0150` (debug) sets 01:50 *before* the day; the clock then runs past 02:00 with no collapse.
   Map 00:00–05:59 to +1440 in `clock.set`/`parseTime`. Also wanted: a public raw-key capture for rebinding.
3. **ranching / content** – `tests/content/craft.test.ts` fails: 12 `yard_*` animal props (`items/yard_animals.ts`)
   have no recipe or shop source.
4. **map-farm** – farmhouse tiers 2–4 have no warp back from `farm` (needs the building redirect, already
   requested); no `farming.soil` pre-tilled zone on `farm` (fine by design, decide).
5. **map-wilds-a / new maps** – Spirit Glade's exit lands at cedarhush 14,45, far from the mist path (intended?);
   `hollow_stair`'s south exit lands 7 tiles from Cedarhush's stairs.
6. **engine/ui** – tooltips of a keyboard-focused slot draw over screen titles (crate, offering screen); toasts ignore
   `hud=0` (only HUD elements hide). Devtools' "dev" pill covers the last menu tab on phones (devtools).
7. **art** – `yard.bench` sprite is narrower than its 2-tile footprint (sitters look beside it); the `sit` pose falls
   back to idle on `char.player`.
8. **rites** (mine, next) – offering-slot quantity badges are hard to read on ghost icons.
9. **story** – `posy_first_tea` (deliver tea leaves → tea-machine recipes) is left to the story agent; the
   `stray "[relay] co-op relay mounted" line` in docs/design/crafting.md §4 is someone's console output.

---

# Wave 5 (owner: glue2 — systems integration)

Headless suites added: `second-week.test.ts` (11), `perks.test.ts` (28), `rites.test.ts` (10), `obtainable.test.ts`
(5), `glue.test.ts` (7). Everything below is asserted there unless marked.

## Works end to end (asserted)
- **Week two**: Lantern of Loam relit through the real offer → light → awakening path; the boon swaps the ruined
  glasshouse · forge upgrade handed in and collected · coop ordered at Ilka's, built after its days, interior opens ·
  hen bought, fed at the interior trough, lays · first fish through cast → bite → fight → authority replay · Depths
  floors 1→5 by the stairs, a monster slain with a blade, the floor-5 waypoint lit · Farming 5 + perk chosen · Archive
  donation · a dish cooked at a placed stove and a cup brewed at a placed tea table · save + reload keeps the coop
  interior's player-placed chest (int.* template instances persist), the hen, the lantern and the waypoint.
- **Every perk** (24) changes a number through its consumer (sale prices, swings, furnace minutes, buff minutes,
  stair chance, modifier keys); calm → friendship ×1.3 at 3 calm; quality uses the effective level.
- **Nine great lanterns** + offering stones stand at their lore spots and open their rite.

## Fixed this wave
skills hooks in farming (effective level, flume soil, bush flush/extra leaf, tea mist floor + Lantern Grade),
resources (forage quality + mist floor, Mist-Reader spawn, Stonebreaker, tapper speed/store, geode chance), crafting
(furnace speed + every 5th bar coal-free, wither speed, tea quality bump; level-up recipes learnt QUIETLY with one
summary toast; unlock checks batch their toasts), npc (friendship × calm), fishing (arc/rise/legend/junk/float/wear/
trap through `modifier`), combat (damage/crit/knockback/Lantern-Heart/dodge energy), depths (stairs reveal/half,
defeat stacks), ranching (Herder affection), shops (sale perks at counters, Tea Master at the teahouse; crate verified
single) · Steeper stretches fresh brew buffs · §12: crafting machines refuse tool pick-up of map-built fixtures,
world-basics tool pick-up → `players.pickUpObject`, cutscenes hide → `entity.local.hidden`, title look baking defers
to the players service, shops "Shop" prompt via `players.registerPrompt` · Use with food: npc entity `onUse` offers the
item; players use-checks for machines (accepting) and villagers · `craft.fish_trap` tag `on_water`; paddies have a
daytime fish all year (ricestraw loach all seasons, duckweed loach + autumn); koi pond angling via `fishing.rollCatch`
· Depths: `lodge_bed` spot in `int.lodge`; ObjectDefs + behaviour `depths_landmark` (gates by flag, Firstflame gives
the key item once); damaged nodes show their CRACKED frames; ambient lifted (0.18 + 0.85×) and carried light 68 px /
lantern ×1.6 (`.scratch/glue2/depths-3.png`, `depths-23.png`); glow-moss gardens get glowing pickups; defeat via
`players.onCollapse`; a bound `dodge` input action dodges · ranching `nest_box` + `incubator`, Herd boon deluxe ×1.5 ·
the 12 `yard_*` props sold at High Pasture (`tests/content/craft.test.ts` green) · building doors via the new
world-basics door hook `addBuildingHook`; carpentry ORDER BOOK while Ilka builds · hot springs soak (Hearth boon) ·
Night Market stalls on the pitches on market days · recipe cards auto-listed from `unlock.shop` · bouquet/keepsake
fallback stock · `npc say <id> <index|intro|again|text>`, `DialogueDef.again`, `npc.voiceOf(id)` · almanac
`ui-kit.ts` parse error (a stray `//` swallowed `);`) · economy.md §14 written (terraces, yard props, sale perks,
bees, cards, boons).

## Still broken / open (owner)
1. **engine/players (glue3)** – the controller still asks "Eat the X?" BEFORE dispatch for any edible
   (`controller.ts` `confirmEat`). The authority side is right (machines load, villagers get the offer; asserted),
   and use-checks are registered, so: skip `confirmEat` when `prompts.useVerb` got a definite `true` from a registered
   check (or the aim tile has an entity / an object with `onUse`).
2. **rules decision (orchestrator)** – ARCHITECTURE §12 says spirit-path veils open on ANY mist day; GDD §4 makes that
   the Grove boon (`cedarhush.spirit_paths`), and the cedarhush → spirit_glade warp has no `requires:
   'spirit_glade.open'`. Code follows §12; decide and tell map-wilds-a / resources.
3. **depths map generator (depthsdata)** – Dolm's Gates / Deep Door / Firstflame are stamped as DECOR; switch them to
   the new ObjectDefs (`depths.gate_dolm` flag `rite.stone`, `depths.deep_door` flag `depths.deep_door`,
   `depths.firstflame`) – the Firstflame stand-in is placed at runtime on floor 60 meanwhile.
4. **content/forage (wilds data)** – no ForageDef for Depths glow gardens; the depths system spawns glimmerfern/dewcap
   directly. `gem.sense` (Delving 8 gem sparkle) has no consumer yet (cosmetic, depths view).
5. **ranching/economy** – the Bee Colony animal + Hive Stand building are not implemented (bees come with a crafted
   hive). Leaf boon `farm.mist_gentle` has no consumer.
6. **content (others, failing at the time of writing)** – `src/content/cutscenes/romance/ilka.ts` TDZ (`T_`),
   scenes_romance/village tests (scenes-*); `src/systems/guide` tests (onboarding); `living/activity` test; a QA probe
   `zzdemo_release` map links one way (listed in doors KNOWN); typecheck errors in festivals/soundscape files.
