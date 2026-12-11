# Lantern & Loam — UI style guide ("paper, ink and lacquer")

Owner: qa-ui. Extracted from the art lead's mock-ups (`.scratch/art-ui/proof-*.png`, `src/art/ui/README.md`), ART_BIBLE §6
and the best existing screens (title settings, journal, notice board, shop, day summary). Every new or changed screen
follows these rules; `docs/qa/ui.md` lists where screens still deviate. Numbers are UI virtual px (desktop 1080p =
480×270, the safe box is ≥ 400×216 — ARCHITECTURE §5).

## 1. Grid and spacing
| Token | Value | Use |
|---|---|---|
| unit | 2 px | every gap/padding is a multiple of 2 |
| inner pad | 8 px (6 on dense pages) | panel edge → content (`ui.panel` already has a 7 px frame: content starts at +10) |
| gap S / M / L | 2 / 4 / 8 px | inside a row / between rows / between groups |
| row height | 16 (list rows, compact buttons), 18 (primary buttons), 20 on touch | |
| slot pitch | 19 desktop (18 slot + 1), 21 touch — `slotPitch(f)` | **all** item grids, any screen |
| column split | list ≈ 45–55 %, detail pane the rest, 8 px gutter | bag, craft, shop, journal, almanac |
Lay out from `f.safe` (or the menu tab `area`), never from `f.w/f.h` — except HUD elements, which hug the screen edge
with a 4 px margin. Text never touches a frame: wrap width = box width − 2 × inner pad (several settings/together
texts still wrap to the border — see qa doc).

## 2. Panels — which style when
| Style | Looks | Use for |
|---|---|---|
| `panel` | cream paper in a lacquer frame, brass corners | the main body of every modal screen (menu book, chest, settings, title screens, crafting) |
| `paper` | loose sheet with folded corner | cards and panes **inside** a panel (detail pane, letter body, shop rows, notice cards), and small standalone readers (sign, almanac reading view) |
| `inset` | flat paper well | list wells, quantity fields, non-interactive boxes inside paper |
| `wood` | plank board | merchant/storage furniture: shop counter, shipping crate, notice board, level-up banner, placement bar |
| `dark` | translucent indigo | anything drawn **over the world** (quest tracker, area title card, hints over the map, waypoint picker, lantern list) — text `paper.4` |
| `tooltip` / `toast` / `prompt` | paper tag / slip / bubble | only through `f.tooltip`, `ui.toast`, `ui.prompt` |
Never stack two lacquer frames (`panel` in `panel`); nest `paper`/`inset` instead. One frame style per screen body.

## 3. Screen anatomy
1. **Title**, top-left inside the body: `title` font, `ink.0`, followed by the brush divider (`panel 'divider'`, 5 px).
   Merchant boards use the hanging `ui.summary.header` (title font, `paper.4` + ink outline).
2. **Close**: `f.closeButton()` top-right (13 px, 18 on touch) on every modal that can be dismissed. Cards that close
   on walk-away (archive case) still show it.
3. **Tabs**: `f.tabs` directly under/over the title row; icon tabs only on the menu book (with `tip`), text tabs
   elsewhere. `]` / `[` (LT/RT) must cycle the first tab strip of the top screen.
4. **Body**: list/grid left, detail right.
5. **Footer row** (bottom, 18 px): **back/cancel on the LEFT, the confirming action on the RIGHT** (title screens,
   placement bar and animal card already do this). Secondary actions sit between them. The confirming button names
   the verb and the cost: `Buy {i:ui.icon.coin} 20`, `Craft`, `Hand it over`, `Donate the Lantern Hook`.
6. **Hint line** (optional): one `small` `ink.1` line above the footer, written with `inputHint()` (§8).

## 4. Type
| Font | Size | Use | Colour on paper | on dark / wood |
|---|---|---|---|---|
| `title` | 16 px line | screen titles, big names (NPC, quest, item in detail), banners | `ink.0`; story quests `vermilion.1` | `paper.4` + `shadow: 'ink.0'` |
| `body` | 10 px line | everything readable: labels, rows, buttons, dialogue | `ink.0`; secondary `ink.1` | `paper.4` (`paper.3` secondary) |
| `small` | 7 px line | captions, counts, hints, section labels (UPPERCASE for section labels) | `ink.1`; emphasis `vermilion.1` | `paper.3` |
Emphasis inside text: `{b}` for names, `{c:vermilion.1}` for warnings/time, `straw.0` money on paper, `leaf.1` good,
`vermilion.1` bad/not enough. Over the world: `outline: 'ink.0'` (HUD numbers) **or** `shadow: 'ink.0'` (headings) —
not both, and never a shadow on paper. Palette names only (`col(game, 'x.n')` / `color: 'x.n'`), never RGB.

## 5. Numbers and units
- Thousands separators always: `12,480` (`formatNumber` / `fmt`).
- Money is **chimes**: `{i:ui.icon.coin} 1,200` in body text and on buttons; spelled `1,200 chimes` in `small` text
  where an icon would be illegible. Never `1,200c`. Not enough money: price in `vermilion.1`.
- Have/need: `have 3` under `×5`, red when short (crafting does this; offerings, shops follow).
- Time: `9:00 am` / `12:40 am` (clock format, lower-case am/pm); durations `2 days`, `45m`, `2h`; dates
  `Mistbloom 13` (season month names from the calendar), weekday `Sat 13` on the HUD.
- Percent with `%` and no space; ratios `3/5` (no spaces) in `small`, `3 / 5` in body.

## 6. Widgets
| Widget | Rule |
|---|---|
| Button | one art (`ui.button`, vermilion lacquer, `paper.4` label). Disabled = grey art, still shows *why* via `tip`. Label = verb (`Sort`, `Take all`, `Crack one`), sentence case. Icon left of label only when it adds meaning. |
| Stepper | `[-] qty [+] (×5 ×10) Max` — shop is the reference; hold repeats (toolkit) |
| Item slot | `ui.slot` 18 px (20 touch), selected = `slot.selected` amber ring, focus/hover = amber glow + 1 px hop, disabled = 45 % stone wash, ghosts at 28 %. Stack count `small` `paper.4` outlined bottom-right. Use **ItemGrid** for every grid of items. |
| List row | `paper` sheet or flat row, 16 px (18–20 with a subtitle), icon 16 px at +4, name body, subtitle `small ink.1`, value right-aligned at −6. Selected row = amber outline (`slot.selected` colours). |
| Tabs | text tabs `ui.tab` with the active one 2 px taller; sub-tabs (almanac, crafting filters) use the amber-filled chip — the **same amber** everywhere (Lore filter still purple). |
| Progress bar | `ui.bar.frame` + fill (`energy` tea, `health` vermilion, `fill` amber); count text right of the bar in `small`. |
| Tooltip | `f.tooltip()` paper tag, wrap 150; name `{b}`, category `small ink.1`, description, stats, price. Never the only way to get information (touch). |
| Detail pane | `paper`: icon 32 (2×) top-left, name in `body {b}` or `title`, subtitle `small`, description wrap, facts, then the action button pinned to the pane bottom. Empty selection shows an instruction (`inputHint`). |
| Empty state | one sentence in `ink.1` at the top-left of the empty area + the action that fills it ("No farms yet. Start a New Game, or import a save file."). Never a blank panel. |

## 7. Feedback, motion, sound
- Open: toolkit slide+fade (0.18 s ease-out-back, ≤ 3 px overshoot); menu book adds a 3 px bounce; close 0.12 s.
  Respect `reduceMotion` (no overshoot, no shake, no bounce).
- Hover/focus: buttons lighten (`.hover`), slots glow + hop 1 px, rows tint `paper.2`. Press: 1 px dip (`labelDy`).
- Counters tick (`f.anim`) with `ui.coin` ticks; errors shake 2 px + `ui.error` + a `bad` toast that says what to do.
- Sounds: `ui.click` (activate), `ui.hover` (toolkit), `ui.page` (tab/page turn), `ui.open`/`ui.close`, `ui.error`,
  `ui.coin`. UI sounds are local.
- Notification hierarchy (top wins, lower ones wait): **cutscene/dialogue** > **modal screen** > level-up / quest
  fanfare **banners** (centre, wait for dialogue) > **toasts** (top centre, ≤ 5, 2.6 s, `bad` 3.2 s) > **item feed**
  (bottom-left slips) > tracker/badges. Banners and toasts must not cover an open modal's content.

## 8. Input, focus and wording
- Every screen is fully usable with keys/pad: first arrow press focuses the first meaningful widget (the grid or list,
  not the close button); arrows move spatially; `use`/`interact`/Enter confirm; hold = alt; `cancel` (Esc/B) backs out
  one level then closes; `]`/`[` cycle tabs; scroll follows focus.
- Focus ring = the same amber glow as hover (toolkit); it appears on the first key press and hides on mouse move.
- **Hints follow the input mode** — `inputHint(game, f, { kbm, touch, pad })` from `@/systems/menu/item-grid`:
  kbm "Click… / right-click…", touch "Tap… / hold…", pad "A… / hold A…". Never "click" on a phone or a pad.
- Prompt glyphs come from `ui.prompt` (E / Ⓐ / tap) and switch the moment the mode changes.
- Wording: sentence case for buttons and labels ("Take all", "Save & quit to title"); Title Case only for proper names
  (items, quests, places, screens' titles). Verbs on buttons, never "OK"; "Done" closes a settings-like page; "Back"
  returns one level. Seasons/months are the in-world names (Mistbloom, Highsun…). Volumes: Master, Music, Sounds,
  Ambience (the word "Effects" means particles). Separator in hint lines: ` • ` (small-font bullet; see qa doc).
