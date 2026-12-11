# QA — phones and tablets (qa-mobile)

Touch-only playtest of Lantern & Loam on emulated phones/tablets (headless Edge 158 via `tools/shot.ts`, real multi-touch
through CDP). Scripts: `tests/qa/mobile/` (README there). Screenshots: `.scratch/qa-mobile/` — prefixes `A-` title flow,
`B-` farm thumbs flow, `D-` screens by touch, `S-` screen atlas, `C-` close buttons, `L-` lifecycle/insets.
Date: 2026-12-10/11. Caveat: the machine was shared with ~20 agents (builds, tests, browsers) — frame times are noisy.

## Device matrix

| Profile | CSS px @ DPR | UI scale | UI virtual | CSS px per UI px | World scale | Body caps (7 UI px) | Small caps (5 UI px) | 18-UI-px target |
|---|---|---|---|---|---|---|---|---|
| iPhone SE landscape | 667×375 @2 | 3 | 444×250 | 1.50 | 3 | 10.5 CSS px | 7.5 CSS px (≈1.2 mm) | 27 CSS px ≈ 4.2 mm |
| iPhone 14 landscape | 844×390 @3 | 5 | 506×234 | 1.67 | 5 | 11.7 | 8.3 | 30 ≈ 4.7 mm |
| Android 6.7" | 915×412 @2.625 | 5 | 480×216 | 1.91 | 5 | 13.3 | 9.5 | 34 ≈ 5.4 mm |
| iPad landscape | 1180×820 @2 | 5 | 472×328 | 2.50 | 7 | 17.5 | 12.5 | 45 ≈ 8.6 mm |
| Small tablet portrait | 600×960 @2 | — | rotate notice | — | — | — | — | — |
| Touch laptop (`touch=1`) | 1366×768 @1 | 3 | 455×256 | 3.00 | 4 | 21 | 15 | 54 ≈ 12 mm |

- Every screen and HUD state of the `qa-ui-atlas` scenario (34 views) fits inside the viewport on all six profiles: 0
  widgets off-screen, 0 HUD widgets under the touch controls (`audit.ts`, logs `.scratch/qa-mobile/audit-a*.log`).
- **9 mm is not met by the toolkit rule.** "≥ 18 UI px" is 4.2–5.4 mm on phones (Apple's 44 pt ≈ 7 mm). Only the stick
  (48 UI px), Use (38 + 7 px slop each side = 52 → 78 CSS px on SE ≈ 12 mm), Interact (44) and Menu (36 → 8.4 mm on SE)
  reach it. Slots/buttons (20 UI px) are 30–38 CSS px on phones: usable with care, cramped on the SE.
- Rotate notice: portrait (600×960 tablet, rotated phones) shows "Turn your device sideways"; resuming is clean.

## Thumbs test (touch only) — iPhone 14 and SE

| Step | Result | Evidence |
|---|---|---|
| Title → New Game → creator → type a name in the native `<input>` → presets (tap, long-press) → tabs → Begin | pass (Chromium) | `A-*-01..06` |
| Letter: tap Next through pages → farm | pass | `A-*-06-letter`, `A-*-07-farm` |
| Walk with the stick (1 s ≈ 110–130 px) | pass | `B-*-01-stick` |
| Quick tap inside the stick zone = tap-to-walk (not the stick); tap far ground/house = walk / walk to the door | pass | `B-*-02-tapwalk` |
| Use button (hoe) tills the tile in front; tap an adjacent tile with the hoe = till there | pass | `B-*-03`, `04` |
| Hold Use 1.6 s (charge) | swing happens; charge level not verified (energy −2 only) | `B-*-05-charge` |
| Tap hotbar slots (20×20 UI = 30–33 CSS px) | pass | log |
| Drag the HELD item from the hotbar onto tilled soil | **was broken, fixed (M-02)**: seeds 25→25 before, 25→24 after | `B-ip14-07-drag-ghost-BEFORE.png` / `B-ip14-07-drag-ghost.png` |
| Drag released back over the hotbar (cancel) | pass, nothing used, no errors | log |
| Hotbar swipe paging (SE shows 6+6) | swipe only counts if it starts inside the 6-slot box; arrow 12×18 (M-15) | `B-se-06` |
| Pinch zoom | **never zooms** in emulation (M-01) | `B-*-08-pinch-*` |
| Two thumbs: stick + hold Use (repeat while walking) | pass, tills along the row | `B-*-09-two-thumbs` |
| Tap the mailbox: walks adjacent, opens the letter | pass | `B-*-10-mailbox` |
| Menu button → bag; long-press slot (tooltip); drag slot 0 → 20 and back; every tab; close button | pass | `B-*-11*`, `B-*-12-tab*` |
| Left-handed (`touch.stickSide=right`): controls mirror, right thumb drives the stick | pass | `L-ip14-lefthanded.png` |
| Shop: Buy by tap (146×18 UI; chimes 1140 → 1120) | pass; the shop's quantity control has no `plus` widget id — stepper not exercised | `D-*-shop-stepper` |
| Workbench: stepper to 2, Craft | stepper pass; craft refused "be at the station" (scenario opens it away from a bench — not a touch bug) | `D-se-craft.png` |
| Dialogue: tap finishes the line, tap a choice (106×18 UI) | pass | `D-*-dialogue-choices` |
| Day summary: 3 taps on the sky, then the Next/“Hurry” button (96×20 UI) | Next dismisses it (iPhone 14: `day.summary` → closed); sky taps alone did not close it within 3 taps | `D-*-day-summary` |
| Fishing fight: hold right half 1.5 s | input accepted, no errors (fight state not exposed to measure) | `D-*-fish-*` |
| Depths floor 3 (no monsters near): HUD, health bar, stick/Use | pass; Dodge button not shown without monsters — not verified with monsters | `D-se-depths.png` |
| App switch (hidden 5 s) | clock frozen (9:40 → 9:40), AudioContext `suspended`, a stick held during the switch is released | log |
| Not driven by touch this wave (no time): placing a building ghost, offering, animal petting, load machine, ship in crate, sleep in bed, save & quit → Continue | screens audited (`S-*`) only | |

## Findings

| Id | Sev | Screen | Device | Screenshot | Status | Owner |
|---|---|---|---|---|---|---|
| M-01 | major | Pinch zoom: `Controller.handlePinch` resets `zoomAcc` on every frame where the fingers did not move (`pinch === 1`), so only a pinch that changes ≥ 25 % within consecutive moving frames zooms; in emulation it never did (slow/normal/fast). Reset only when fewer than two free fingers are down. Also `setScale(next, uiView.scale)` pins the UI scale to a number (should pass the `ui.scale` setting / `'auto'`), and there is no way to reset zoom except the settings UI size. | all | `B-*-08-pinch-in.png` | open | players (`src/engine/players/controller.ts`) |
| M-02 | major | Hotbar: the selection ring `f.panel(...)` registers a blocking hit over the SELECTED slot, so a finger on the held item never activates `hb<n>`: drag-to-world and long-press details did nothing for the held item | all touch | `B-ip14-07-drag-ghost-BEFORE.png` → `B-ip14-07-drag-ghost.png` | **fixed** (`src/systems/menu/hud-bottom.ts`: re-register `hb<sel>` above the ring) | menu |
| M-03 | major | Touch stick/Use/Interact/Menu/extras and the hotbar strip ignored safe-area insets: on a notched iPhone the Use/Menu buttons sat 19 UI px inside the notch band and the hotbar in the home-indicator band | iPhone 14 (47/47/0/21) | `L-ip14-insets-BEFORE.png` → `L-ip14-insets.png` | **fixed** (`computeTouchLayout(..., ins)` in `src/engine/ui/touch.ts`, `ui.ts` passes `insets`; unit test `tests/qa/mobile/touch-layout.test.ts`). Side effect: the hotbar pages 6+6 on notched iPhones (less width between the clusters). | ui |
| M-04 | minor | Right HUD column (clock, chimes, energy/health, co-op chips) and the touch item feed sat under the notch | iPhone 14 | `L-ip14-insets.png` | **fixed** (`hudInsets(game)` in `src/systems/menu/hud-slots.ts`, used by hud-top/bottom/feed) | menu |
| M-05 | major | Close buttons on touch: shop 11×11 UI px (17 CSS on SE ≈ 2.6 mm), mail/board 12×12, crafting/rod/picker 16×16 | all phones | `S-se-catalogue.png`, `C-se-*-after.png` | **fixed**: on touch `closeButton` grows its HIT area to ≥ 22 UI px around the same centre (art unchanged) — `touchTarget()` in `src/engine/ui/geom.ts`, unit test `touch-target.test.ts` | ui |
| M-06 | major | No save on leave: no `pagehide`/`beforeunload`/`visibilitychange` autosave; Android back gesture, iOS swipe-away or a tab kill lose everything since the last night | all | — | open | kernel / glue3 |
| M-07 | major (iOS) | Name/farm/join-code fields: `NativeTextInput.open` calls `el.focus()` from the frame loop (after the tap), outside a user gesture — iOS Safari does not raise the keyboard then; the player must tap the field a second time (the input is then under the finger). Chromium cannot reproduce. Fix: pre-arm the `<input>` over a text field while a finger is down on it so the native tap focuses it, or focus inside a `touchend` listener. | iOS | `A-*-03-typing.png` (Chromium OK) | open (unverifiable here) | ui (`text-native.ts`) |
| M-08 | major | Slow phones: 4× CPU throttle → 20–40 fps in the world (budget 60); cold load 8.5 s to the first title frame (budget ≤ 4 s); Fast 3G 48–50 s. Tables below. | iPhone 14 / SE | — | open | glue3 |
| M-09 | major | Production bundle: 591 JS chunks, **380 requests** before the first frame (one chunk per content file via globs); `*.test.ts` files under `src/content/maps/_lib/**` are bundled (vite warns `node:fs` externalized for `kettlewick.test.ts`, `rooms.test.ts`); atlas `manifest.json` is 588 KB of JSON; `bake.worker` 1.2 MB (only needed for live bakes). | all | `.scratch/qa-mobile/build.log` | open | glue3 / orchestrator (vite config, globs) |
| M-10 | minor | Wake lock: `kernel.platform.keepAwake()` exists but nothing calls it — the screen dims during long fishing/reading | phones | — | open | glue3 |
| M-11 | minor | Battery: the loop renders the full world at display rate on the title and under modal menus (80–86 % main-thread busy at 1× with the bag open); audio `tick` interval runs while hidden | all | — | open | glue3 / audio |
| M-12 | minor | **fixed (fix-polish) except shops (fix-coop) and title settings (fix-coop)**: crafting "Can make" 84×18, chips 18 tall, chip arrows 19×18; almanac filters/sub-chips/player chips 18; lanterns rows 19 + scroll; animal card Rename/Save 18; hotbar page arrows 18×20; HUD season 19×18, chimes 18 on touch. Was: Small touch targets (< 18 UI px) left: crafting "Can make" 74×14, category chips 16 tall, chip arrows 11×16; shop tabs 33×16, catalogue mode 14 tall; title settings tabs 16; almanac filters 16; lanterns rows 15–17 (Android 15); rite reward icons 16×16; hotbar page arrow 12×18; HUD season stamp 15×14, chimes 16, energy bar 10 tall | phones | `S-se-craft-workbench.png`, `S-se-catalogue.png`, `S-*-settings-full.png` | open | crafting, shops, title, almanac, rites, menu |
| M-13 | minor | With insets, `f.safe` can drop below 216 px tall: iPhone X/11 Pro/13 mini (812×375 @3 → UI 487×225, −13 home bar) gives 212 | notched 5.4–5.8" | — | open | ui (insets change) |
| M-14 | minor | A pinch whose first finger lands in the stick zone walks the player (that finger becomes the stick before the second lands) | all | log | open | ui touch / players |
| M-15 | minor | (arrow part **fixed**: 18×20 on touch, fix-polish) Hotbar swipe paging needs the swipe to START inside the drawn 6-slot box; the page arrow is 12×18 | SE (6+6) | `B-se-06-hotbar-swipe.png` | open | menu |
| M-16 | polish | Onboarding hint "Drag the left side to walk" also shows in the left-handed layout | all | `L-ip14-insets.png` | open | onboarding |
| M-17 | minor | **partly fixed (fix-polish)**: `captionFont()` (menu/item-grid) switches hints/captions to `body` where `small` < ~9 CSS px (UI scale / DPR < 1.8): bag hint, settings notes/footer, crafting chips/headers/have-need/status, almanac chip strips (one size per strip), archive card. Stack counts (toolkit), creator (title), shop catalogue (shops) remain. Was: Legibility: the `small` font (5 px caps) is 7.5 CSS px on the SE (stack counts, buff timers, "Tap twice to pick up…", the creator's pronoun line, shop catalogue prices); body text 10.5–13 CSS px is fine | SE, iPhone | `S-se-hud-low.png`, `S-se-bag.png` | open | ui / fonts |
| M-18 | minor | DPR change / narrower window: UI scale recomputes (844×390 DPR 3→2: UI 506×234 → 562×260); SE at 80 % width drops to UI scale 2 (smaller text) — per policy, noted | — | `L-ip14-dpr2.png` | info | — |

Fixes are surgical and covered by `npx vitest run tests/qa/mobile src/engine/ui src/systems/menu` (green).

## Hover-only / keyboard-only list
- Keyboard-only actions with **no touch route**: `journal` (J) and `map` (M) shortcuts → reachable through menu tabs ✔;
  `tab_next/prev` ([ ]) → tabs are tappable ✔; `hotbar_next/prev` (wheel) → tap/swipe ✔; `pause` (Esc) → Menu button →
  Settings ✔; `emote` (Y) in **solo** → no touch button (the touch emote button exists only while connected); `chat`
  (T/Enter) → co-op only, quick-chat phrases are tappable ✔; `debug` (\`) → dev only; `dodge` (Space) → touch Dodge
  button in combat (not verified with monsters).
- Desktop-only by nature: key rebinding page ("All keys…"), hotbar key hints, mouse parallax on the title.
- Hover-only information: none found in code — the toolkit shows every `tip` on long-press (exercised on bag slots and
  creator presets); HUD clock/season/chimes are tappable for details. Slider finger-drag not exercised this wave.

## Orientation and lifecycle (iPhone 14)
| Case | Result |
|---|---|
| Rotate to portrait and back mid-menu, mid-dialogue, mid-fishing fight, mid-cutscene (`dev.walk`), mid-day-summary | pass: screen/dialogue/cutscene stay, rotate notice in portrait, scales restored, 0 errors (`L-ip14-*-portrait/back.png`) |
| DPR 3 → 2 mid-game | pass: targets/scales rebuilt |
| Page hidden 5 s (app switch) | pass: solo clock paused, AudioContext suspended, held stick released, resumes without a time jump |
| Audio unlock | code review: unlock on `pointerdown/touchend/keydown/mousedown` (capture); the boot screen's "Tap to begin" gate is skipped under webdriver, so the first-tap music start is not testable headless |
| Wake lock | not wired (M-10) |
| Back gesture / close | progress since the last night is lost (M-06) |
| Safe-area insets (CDP override 47/47/0/21) | `f.safe` = 448×221 inside the insets (another agent's fix); controls/hotbar/HUD now inside too (M-03/M-04) |
| `display-mode: standalone` | Chrome 158's `Emulation.setEmulatedMedia` does not emulate `display-mode`; launching `start_url` (`./`) shows the title (`L-ip14-standalone-title.png`) |

## PWA checklist
| Item | State |
|---|---|
| `manifest.webmanifest` linked, served as `application/manifest+json` | ✔ |
| name / short_name / description / categories | ✔ "Lantern & Loam" |
| icons 192 + 512 (`any`) and 192 + 512 (`maskable`), PNG sizes match | ✔ |
| `display: fullscreen`, `display_override: [fullscreen, standalone]`, `orientation: landscape`, theme/background `#1a1423` | ✔ |
| `start_url`/`scope` `./` | ✔ |
| iOS: `apple-touch-icon` 180×180, `apple-mobile-web-app-capable`, `viewport-fit=cover` | ✔ (no `apple-mobile-web-app-status-bar-style`; iOS ignores `orientation` → rotate notice covers it) |
| Service worker / offline | ✘ none: no offline play, no install-time caching; older Chrome versions require a SW with a fetch handler for the install prompt — verify on a device |
| Screenshots / `id` in manifest (richer install UI) | ✘ optional |
| HTTPS | deployment concern (localhost here) |

## Performance (emulated CPU throttle; GPU not throttled; dev build for scenes, production build for loads)

Cold load, production build (`vite preview` of a 23:01 build), cache disabled, title first frame (`window.__ready`):

| Profile | CPU | Network | Boot screen | Atlas ready (prebaked) | First frame | Bytes / requests | Budget ≤ 4 s @4× |
|---|---|---|---|---|---|---|---|
| iPhone 14 | 1× | local | 0.17 s | 3.4 s | 3.9 s | 2.5 MB / 380 | — |
| iPhone 14 | 4× | local | 0.58 s | 6.2 s | **8.5 s** | 2.5 MB / 380 | ✘ |
| iPhone 14 | 6× | local | 1.6 s | 4.2 s | 6.2 s | 2.5 MB / 380 | ✘ |
| iPhone 14 | 1–6× | Fast 3G | 1.5–2.8 s | 43–45 s | **48–51 s** | 2.5 MB / 379 | ✘ |
Boot screen appears quickly and shows progress + tips, so the long wait is at least informative. The atlas fetch alone
is 7.4 s on Fast 3G; most of the rest is the module waterfall (380 round trips × 562 ms RTT). No compression in
`vite preview` (gzip of all JS ≈ 2.0 MB of 6.1 MB).

Frame time over 5 s (rAF intervals; headless caps at 240 Hz so 1× = 4.2 ms):

| Scene | iPhone 14 1× | iPhone 14 4× p50/p95 (fps) | iPhone 14 6× | SE 4× | SE 6× | Pass (60 fps @4×) |
|---|---|---|---|---|---|---|
| Title diorama (148 sprites, 29 lights) | 4.2 ms | 8.4 / 38 (77) | 50 / 129 (18) | 38 / 87 (24) | 17 / 50 (48) | ✘ |
| Farm noon (1 011 sprites) | 4.2 | 17 / 96 (32) | 50 / 117 (19) | 42 / 125 (19) | 38 / 121 (22) | ✘ |
| Kettlewick dusk (1 127 sprites, 29 lights) | 4.2 | 25 / 92 (29) | 33 / 79 (27) | 92 / 167 (11) | 129 / 458 (8) | ✘ |
| Farm rainy night | 4.2 | 13 / 92 (39) | 8 / 108 (38) | 75 / 254 (11) | 63 / 196 (13) | ✘ |
| Depths floor 5 + `monster stone_crab 10` | 4.2 | 42 / 117 (21) | 29 / 104 (27) | 17 / 88 (38) | 79 / 217 (11) | ✘ |
| Day summary | 4.2 | 38 / 133 (22) | 29 / 92 (31) | 67 / 192 (13) | 79 / 296 (10) | ✘ |
| Bag open over the farm | 4.2 | 46 / 150 (18) | 33 / 46 (32) | 29 / 88 (29) | 54 / 154 (15) | ✘ |
Run-to-run noise is large (4× is sometimes slower than 6×) because of the shared machine; the trend is robust:
renderer CPU per frame 1.4–2.0 ms at 1× → 10–30 ms at 4–6×, i.e. the JS frame alone exceeds 16.7 ms on a 4× device.
Memory: JS heap 92–276 MB (dev build), GPU 36 MB (`renderer.memory()`: atlas + targets).
Auto quality (kettlewick, mist, 6× then 1×, per second): `L0 L0 L0 L1 … L2` (low path after 3 s, shadows off after
≈ 9 s) and back `L2 ×5 → L1 ×5 → L0` — pass, no flapping.
Idle: title, bag-open and a still farm all render every frame (80–86 % main-thread busy at 1×) — see M-11.

Hot spots (main-thread self time, kettlewick dusk 1×, `profile.ts`): renderer `sprite()` 8.8 %, `terrain-layer.draw`
5.6 % (terrain re-submitted every frame), `writeInstance` 3.3 %, worldview `drawObject` 3.1 % + `drawObjects` 1.7 % +
`drawDecor` 1.4 %, world-basics `ambient.updateLights` 1.9 % + `light.view/isLit` 1.6 %, rites `logic.findSlot` 1.1 %
(per frame?), atmosphere particles 0.7 %, menu `describeItem` 0.5 % (HUD tooltips rebuilt per frame); by area:
render 16 %, worldview 15 %, ui 6 %, world-basics 6 %. Suggestions: cache static terrain into chunks, skip per-frame
`describeItem`/`findSlot`, throttle ambient light updates, cap the loop at 30 fps under modal screens/title.

## Could someone happily play this for an hour on a phone today?
On an iPhone 14 or a big Android phone, almost: the touch scheme is genuinely thought through — a floating stick that
never steals taps, tap-to-walk, tap-to-use, labelled Use/Interact buttons, a left-handed mirror, drag-and-drop in menus,
long-press tooltips, a rotate notice, and screens that keep their state through rotation and app switches. Every screen
fits the smallest phone. What would spoil the hour: frame rate on anything below a flagship (20–40 fps at 4× throttle),
a slow first load (8 s on a mid phone, ~50 s on 3G), cramped 4–5 mm targets and 7 px small text on the SE, pinch zoom
that does not work, and losing a morning's progress to a back-swipe. On the SE it is playable but fiddly.

**Top five to fix first:** (1) save on `pagehide`/`visibilitychange` + intercept Android back (M-06); (2) frame time on
mid phones — terrain caching, per-frame work under menus, 30 fps cap when idle (M-08/M-11); (3) boot: bundle content
into a few chunks, drop test files from the bundle, binary/gzip atlas manifest (M-09); (4) pinch zoom accumulation +
reset (M-01); (5) touch target sizes on crafting/shop/settings tabs and the `small` font on phones (M-12/M-17), plus
the iOS keyboard focus (M-07) — verify on a real iPhone.
