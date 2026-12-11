# QA — UI across every screen (qa-ui)

Scope: every screen and HUD state together — consistency, clarity, keyboard/gamepad, text, feedback — on desktop
mouse+keyboard and gamepad actions at 1920×1080 (UI 480×270), 1366×768 and 2560×1440. Touch/phone is `qa-mobile`'s.
Style rules: `docs/design/ui_style.md`. Everything below was seen in a real browser (headless Edge, the real game).

## How to reproduce
```bash
bash tests/qa/ui/run.sh atlas                       # every screen -> .scratch/qa-ui/atlas/1920x1080/*.png (+ index-*.json)
SIZE=1366x768 TOP=1 bash tests/qa/ui/run.sh atlas   # top screens at another size (also 2560x1440)
ONLY=shop-buy,chest bash tests/qa/ui/run.sh atlas   # a subset (names or groups: title hud menu almanac quests craft shops talk day skills rites fishing depths festival build)
bash tests/qa/ui/run.sh keys                        # keyboard matrix -> .scratch/qa-ui/keys/*.png + matrix*.json
npx vitest run tests/qa/ui                          # text fit over all content -> .scratch/qa-ui/text-fit.md
npm run shot -- --params "scenario=qa-ui-atlas&seed=1&view=bag" --ready "window.__scenarioDone === true" --out x.png
```
`run.sh` starts a private no-HMR Vite server (other agents' edits no longer reload pages mid-run) and stops it after.
Scenario `tools/scenario/qa-ui-atlas.ts` = a lived-in session (full bag, gear, 12,480 chimes, quests, letters,
villagers met, recipes; `&lite=1` = empty states, `&xp=1` = level-ups) + `&view=` (HUD states, every menu tab,
stations, picker, dialogue/ask, sign, rod gear, settings, emotes). The other ~60 shots reuse the owners' scenarios.

## Atlas index
`.scratch/qa-ui/atlas/index.md` lists every PNG with what it shows (105 screens at 1920×1080; the top 21 also at
1366×768 and 2560×1440). Groups: title (11: main, creator, letter, load empty, play-together host/join, settings ×5),
HUD (16: day, night, rain, 00:40, low energy + hurt + buffs, every toast kind, arrival feed, prompt, area title,
tracker, quest fanfare, morning banner, season card, late vignette, level-up banner), menu tabs (16 incl. Map,
Guide, Together, empty bag/letters), almanac (11), quests (4), storage + crafting (8), shops (6), talk/reading (6),
day summary (2), perk chooser, rites + cutscenes (5), fishing (7), depths + boss (6), festivals (3), building/animals (2).
Not reachable by script (noted, not shot): load screen **with** several slots (needs real saves; the creator →
letter → game → save → quit flow lives in `.scratch/title/flow.ts`), shop-closed state, join errors.

## Findings
Severity: **blocker** (freezes/blocks play) · **major** (wrong, misleading or inaccessible) · **minor** (inconsistent,
clumsy) · **polish**. Images under `.scratch/qa-ui/atlas/1920x1080/` unless noted.

| id | sev | screen | finding | image | status | owner |
|---|---|---|---|---|---|---|
| F-01 | blocker | Settings (title + in-game book) | Any volume change froze the page: `audio.volume()` writes `settings`, `settings:change` → title `applySettings()` → `volume()` for every bus → unbounded recursion (each level swallowed the stack overflow). Repro: `__game.settings.set('audio.ambience', .95)` hung; ← on a volume slider hung. | keys/title-settings-sound.png | **fixed** (re-entrancy guard + skip-if-equal in `title/screens/settings.ts`); audio engine should also not write unchanged values | qa-ui / audio-wiring |
| F-02 | major | every screen (keys/pad) | Buttons showed **no focus** when navigated by keys/pad: `.hover` art ≈ idle art (title menu: nothing looked selected). | keys/title-main.png | **fixed**: amber focus ring on focused buttons (`engine/ui/widgets.ts`, draw-only, same glow as slots) | qa-ui (toolkit: glue3 please review) |
| F-03 | major | toasts over modals | Toasts draw over open modal screens and cover their content (shop title board, crate title, offering slots, day summary). | shop-buy (before), offering.png, day-summary-tally.png | open — toolkit: hold non-`bad` toasts while a modal is open, or draw them outside the panel | glue3 |
| F-04 | major | HUD tracker | Current goal was cut: "Look inside the stone toad by…" — 124 of 300 objectives did not fit 92 px. | hud-quest-tracker.png | **fixed**: objectives wrap to 2 lines, 3rd ellipsized (3 left: text-fit.md) | qa-ui |
| F-05 | major | hints everywhere | Hint lines said "Click…"/"right-click" to gamepad players and "Tap…" to mouse users (almanac, machine picker, rod gear, catalogue). | machine-picker.png, fish-rod-gear.png | **fixed**: `inputHint(game, f, {kbm, touch, pad})` (`menu/item-grid.ts`) in bag, chest, crate, letters, picker, rod, almanac, catalogue, placement | qa-ui |
| F-06 | major | dialogue + level-up banner | The level-up banner (HUD, `hideInMenus:false`) sat over the speech box and its choices. | dialogue-choices.png (before) | **fixed**: banner waits (paused, hidden) while a dialogue is open | qa-ui |
| F-07 | major | Settings | Same setting, two names: title "Effects" vs book "Sounds" for the sfx volume, while the book's "Effects" means particles. | title-settings-sound / menu-settings | **fixed**: "Sounds" in both | qa-ui |
| F-08 | minor | dialogue choices / `ui.ask` | No row is highlighted until a key is pressed; the `ui.choice` lantern-bullet art of the mock is not drawn. | dialogue-choices.png, ask-confirm.png | open | glue3 |
| F-09 | minor | small font | The `•` glyph of `font.small` is a 3×3 plus, so every hint line reads "a + b + c". | chest.png | **fixed** (the glyph is now a 2×2 dot; seen in `.scratch/fix-polish/se-bag.png`) | fonts |
| F-10 | minor | Almanac | Active sub-tab/filter chips: `paper.4` text on `amber.2` unreadable; Lore filter used plum (other filters amber). | almanac-*.png | **fixed** (`ink.0` on amber, one accent) | qa-ui |
| F-11 | minor | Lanterns page | Rows used raw RGB; "0/5 sets" `paper.2` on translucent slate unreadable. | menu-lanterns.png | **fixed** (palette slate rows, `paper.3` captions) | qa-ui |
| F-12 | minor | Shop stepper | "Max" clipped to "M.." (equal thirds). | shop-buy.png | **fixed** (label-sized quick buttons) | qa-ui |
| F-13 | minor | money formatting | "1,000c, 2d" (catalogue), "sells 60c" (crafting), "Sell (496)" (animal card) vs coin icon elsewhere. | shop-catalogue, craft-*, animal-card | **fixed**: "1,000 chimes, 2 days", "sells for 60 chimes", "Sell ⦿ 496" | qa-ui |
| F-14 | minor | item tooltip | Charms said "Charm" twice (category + gear slot line). | menu-bag-hover.png | **fixed** (`menu/describe.ts`) | qa-ui |
| F-15 | minor | Letters list | Unread wax seal overlapped the first letter of the subject. | menu-letters.png | **fixed** (seal on the envelope, text +2 px) | qa-ui |
| F-16 | minor | Almanac reading view | Opening an unfound text showed "0 / 37" with both buttons dead. | almanac-read.png | **fixed** (counter hidden when not in the found list) | qa-ui |
| F-17 | minor | menu book (keys) | First arrow press focuses the tab strip, not the page; on Bag the grid should get it. Animal card focuses "Rename" first; placement bar focuses "Cancel". | keys/menu-*.png | **fixed for Bag (grid slot), animal card (Done), placement bar (confirm)**; other tabs still start on the strip | menu, ranching, building |
| F-18 | minor | two settings UIs | The book's Settings tab and the title Settings screen are different implementations (segmented buttons vs ◀ ▶ cyclers, text speed only in the book, Test buttons only on title). | menu-settings vs title-settings-* | open (pick one; the title screen is the more complete) | title + menu |
| F-19 | minor | crafting screens | Header uses `body {b}` + per-station frame (wood / dark), every other screen uses the `title` font. Stepper differs from the shop's (no field, no ×5/×10). | craft-*.png | **header fixed** (`title` font; sub-caption only when it fits); stepper still differs | crafting |
| F-20 | minor | HUD | HUD energy bar peeks out beside the dialogue box; boss bar spans into the tracker/badges; HUD badge chips sit under top toasts. | dialogue-*.png, boss-bar.png, hud-toasts.png | energy bar **fixed** (hidden while a dialogue is up); boss bar = fix-depths; toasts over chips = toolkit | menu, combat |
| F-21 | minor | Archive donate | A villager dialogue opened over the modal and covered its Donate button (keys could not reach the screen). | keys/archive-donate.png | open (scenario-triggered; dialogues should wait for modals — behaviour, not screen code) | npc / almanac |
| F-22 | polish | toasts | Centre-stacked toasts of different widths = ragged left edge; morning toast leaves "pm." alone on line 2. | hud-toasts.png, hud-morning-banner.png | open | glue3 / day |
| F-23 | polish | text to the frame | Several wrapped texts run to the panel border (title Together host, Touch tab, settings About). | title-together-host, title-settings-touch | open | title |
| F-24 | polish | offering screen | Set status icons float at the far right, ~200 px from their set rows. | offering.png | open | rites |
| F-25 | polish | buttons | Only one button art exists, so Back/Cancel look exactly like the primary action. Request `ui.button.secondary` (paper plaque) from art-ui. | title-create.png | **fixed (art + my screens)**: `ui.button.secondary` (+hover/down/disabled), used for Cancel/Later/Close (sign, placement bar, perk chooser) and unselected settings choices; title/shops/day/rites screens: fix-coop to adopt `{ style: 'button.secondary' }` | fix-polish |
| F-26 | polish | archive case card | Card closes only on walk-away; no close affordance. | archive-case.png | **fixed**: close button on the card (tap-anywhere still works) | fix-polish |
| F-27 | polish | touch prompt glyph | The tap glyph in the world prompt is a 2 px dot. | keys/prompt-touch.png | **fixed (art)**: the prompt asked for `ui.icon.tap`, only `ui.tap` existed; alias added | fix-polish |
| F-29 | major | all screens at 1366×768 | Auto UI scale picks 2 (683×384 virtual: the mouse cap keeps height ≥ 270), so fixed-size screens (shop, crafting, offering, dialogue) fill about half the screen and `small` text is ~10 px tall. Scale 3 (455×256) still fits the 400×216 safe box. Players can set Interface size by hand. | 1366x768/*.png | open — scale policy (ARCHITECTURE §5) | orchestrator / renderer |
| F-30 | minor | sizing between screens | At the same resolution the menu book stretches to the full safe width while shop/crafting/offering keep ~400 px, so screens jump in size as you move between them (most visible at 1366×768). | 1366x768/menu-bag vs shop-buy | open | menu / owners |
| F-28 | polish | off-palette UI colours | Raw RGB in UI draw code: festivals ui, ranching ui-card, combat hud, depths hud. | — | open | owners |

Non-bugs checked: perk chooser re-opening ~1 s after Esc is the scenario's double level-up (the second banner offers
again), not the normal "Later" flow. Debug-session arrival toasts are an artifact of starting mid-story.

## Keyboard / gamepad matrix (real key presses; `.scratch/qa-ui/keys/`)
Method per screen: wait, mouse parked, ↓ then →×4 ↓×4 ←×4 ↑×4 (focus id after every press), `]`/`[`, Esc.
Gamepad uses the same logical actions (d-pad = arrows, A = confirm, B = cancel, LT/RT = tabs) — physical pad input
was not emulated; glyphs were checked by forcing `input.forceMode('gamepad')`.

| Screen | First arrow focuses | Stops | Tabs `]` | Esc | Result |
|---|---|---|---|---|---|
| title-main | `m.load` (initial `m.new`) | 4 | — | root (stays) | PASS |
| title-create / together-join / settings-sound / settings-controls | tab strip | 11–13 | yes | back to main | PASS |
| title-load (empty) | `l.import` | 2 | — | back | PASS |
| menu: bag, craft, skills, social, journal, letters, almanac, lanterns, settings | tab strip (F-17) | 8–16 | yes | closes | PASS |
| chest / crate / machine picker | first slot / bag slot / first option | 16 / 10 / 5 | — | closes | PASS |
| crafting (workbench) | "Can make" box | 10 | yes | closes | PASS |
| shop buy / sell / forge / catalogue / livestock | tab strip | 8–13 | yes | closes | PASS |
| notice board / letter / journal / offering | Accept / list / tab / first offering slot | 2–15 | — | closes | PASS |
| dialogue choices / ask | choice 0 (pre-selected, but not shown: F-08) | 2–3 | — | closes | PASS |
| sign / depths picker / rod gear / almanac read / emotes / placement | close / floor 1 / bait / Previous / emote / Cancel | 1–9 | — | closes | PASS |
| perk chooser | perk 0 | 4 | — | closes (reopens: scenario) | PASS* |
| animal card | Rename (F-17) | 5 | — | closes | PASS |
| day summary | Good night | 1 | — | closes | PASS |
| archive donate | — (dialogue on top, F-21) | 0 | — | — | FAIL (scenario overlap) |
| Settings ← on a volume slider | — | — | — | — | **was a freeze (F-01), now PASS** |
Extras: hotbar keys `3` → slot 2 ✓ · `I` opens the book ✓ · `J` opens the Journal ✓ · rebinding Journal → K in
title Settings, then reload: binding persisted ✓ (`keys/rebind.png`) · prompt glyph switches instantly E → Ⓐ → tap
(`keys/prompt-*.png`) ✓. Not covered: hold-to-repeat on steppers by key (works by pointer hold; code path for key
hold not present — `h.clicked` only), text-input editing by pad (no on-screen keyboard outside the join keypad).

## Text overflow (`npx vitest run tests/qa/ui` → `.scratch/qa-ui/text-fit.md`)
Real font layout over all 873 items, 95+ quests, 82 letters at their display widths. Hard checks (green): every item
name fits a shop row (150 px); every description fits a tooltip in ≤ 6 lines. Reported:
- tracker objectives: 124 → **3** after F-04 (3-line ones: `the_firstflame#0`, `wennas_lantern#0`, `loam_relit#0`).
- journal list titles ellipsized (10, e.g. "Every Field Drinks from the One Above"), journal header (1), tracker title (7).
- letter subjects in the list (6, e.g. "Noodles! And buns! And gossip (not included)"), journal task lines (4).
- toasts: none over 2 lines; item names in "+99 Name" toasts all fit.
Content wording was not changed (the long titles are deliberate voice; they read fine in the detail panes).

## Before / after
| Screen | Before | After |
|---|---|---|
| HUD tracker | `.scratch/qa-ui/before/hud-quest-tracker.png` ("…stone toad by…") | atlas `hud-quest-tracker.png` (wraps) |
| Lanterns page | `before/menu-lanterns.png` (unreadable sets) | atlas `menu-lanterns.png` |
| Almanac chips | `before/almanac-lore.png` (white on amber, purple) | atlas `almanac-lore.png` |
| Dialogue + banner | `before/dialogue-choices.png` (banner under choices) | atlas `dialogue-choices.png` |
| Title menu by keys | (no visible focus; shot not kept) | `keys/title-main.png` (amber ring on New Game) |
| Shop stepper | `before/shop-buy.png` ("M..") | atlas `shop-buy.png` |

## Clarity review (first-time player, 2-second test)
- **HUD**: time ✓ (red after midnight), weather ✓ (stamp in the dial, small), energy ✓ (no number; tooltip),
  money ✓, held tool ✓ (ring + name flash), current goal ✓ now readable (F-04). Buff icons are all the same leaf —
  you cannot tell speed from farming without hovering.
- **Bag**: what/do ✓; the right pane is mostly empty until you click; hint now names your input.
- **Shop**: price vs wallet ✓ (red when short, wallet bottom-right), have-count ✓ ("You own 20"), unexplained green
  diamond/star markers on rows (in season? new?) — needs a legend or `tip`.
- **Crafting**: have/need ✓ ("×5 have 30", red when short), disabled Craft ✓ — but no reason on the disabled button.
- **Offering**: have/need per slot ✓; the "1 of 4 offerings" count is on the far left, status icons far right (F-24).
- **Journal / tracker / board**: ✓ clear; requests show days left ("2d").
- **Day summary**: tallies line by line ✓, total + new wallet ✓, "Hurry" is clear enough.
- **Machines**: days/hours left are shown in the world only; the picker does not say how long a load takes.
- **Animal card**: ✓; "affection 64%" next to 3 of 5 cords double-encodes the same thing.

## Top ten remaining UX problems (priority order)
1. F-03 toasts cover modal content — needs a toolkit rule (hold or reposition while a modal is open).
2. F-29 at 1366×768 the auto UI scale makes every screen small (≈10 px captions); let auto pick 3 there.
3. F-08 dialogue/ask choices show no selection until a key is pressed; mock's lantern bullets missing.
4. F-18 two different Settings screens with different controls and options.
5. F-17 initial focus lands on tab strips/secondary buttons instead of the page's main list.
6. F-25 Back/Cancel look identical to the primary action (one button art).
7. F-09 small-font bullet renders as "+" in every hint line.
8. F-21 world dialogues can open over modal screens.
9. Shop row markers (green diamond, star) and buff icons have no visible meaning.
10. F-19 crafting header/stepper differ from the rest of the game.
Also: F-20 HUD collisions (energy bar beside dialogue, boss bar over tracker/badges, toasts over badge chips).

## Files
`tests/qa/ui/{atlas.ts,keys.ts,run.sh,serve.ts,text-fit.test.ts}`, `tools/scenario/qa-ui-atlas.ts`,
`docs/design/ui_style.md`, this file. Shots in `.scratch/qa-ui/` (git-ignored).

## Final wave (fix-polish)
Atlas re-run at 1920×1080 (`bash tests/qa/ui/run.sh atlas`) after the fixes; phone checks at 667×375 (`--mobile`,
`.scratch/fix-polish/se-*.png`). Also: buff icons now differ (speed boot, farming sprout, foraging mushroom, defense
shield — clarity review "buff icons all the same leaf"); touch targets ≥ 18 in crafting/almanac/lanterns/animal card/HUD
(M-12); `captionFont()` for captions on small phones (M-17); area title card sits below the HUD chips on phones and
publishes its rect (`wb.title`) so the where-next lantern keeps clear. Still open here: F-03, F-08, F-22 (toolkit),
F-18/F-23 (title), F-24 (rites offering), F-28 (stand-in colours in festivals/ranching, combat/depths HUD), F-29/F-30
(scale policy), shop row markers (shops), F-21 (behaviour).

