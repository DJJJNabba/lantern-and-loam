# engine/ui — immediate-mode UI toolkit

`game.ui` (`IUi`, `src/core/ui.ts`): screen stack, HUD registry, widgets, dialogue, toasts, world prompt, touch
overlay. Provider `ui` (order 60) snapshots + consumes input in `update` (before players/systems) and draws everything
in `drawUi`: HUD → prompt → screens (dim behind the top modal) → dialogue → toasts → touch overlay → tooltip → drag ghost.
Skin = the `ui.*` sprites of ARCHITECTURE §9 (nine-slices honour `meta.content`, `labelDy`, `center`, `tail`); any
missing sprite falls back to a flat paper/lacquer drawing from palette colours. Text goes through `@/engine/ui/font`.

## Write a screen
```ts
game.ui.register({
  id: 'shop', pause: true,                                 // modal (default), dim (default), pauses solo clock
  onOpen(args) { /* read args */ },
  draw(f) {                                                // called every frame; redeclare widgets
    const s = f.safe;                                      // >= 400x216, centred: lay out ONLY inside this
    const r = { x: s.x + 8, y: s.y + 8, w: s.w - 16, h: s.h - 16 };
    f.panel(r, 'panel');
    f.text('{b}Mira’s Stall{/b}', r.x + 10, r.y + 6, { font: 'title' });
    f.closeButton?.();                                     // top-right ui.close; closes the screen
    tab = f.tabs('t', { x: r.x + 100, y: r.y + 8, w: 200, h: 16 }, ['Buy', 'Sell'], tab);
    const off = f.scrollBegin('list', { x: r.x + 6, y: r.y + 30, w: 200, h: 150 }, items.length * 20);
    items.forEach((it, i) => {
      const y = r.y + 30 + off + i * 20;                    // off <= 0: add it to every child y
      if (f.button(`buy${i}`, { x: r.x + 8, y, w: 190, h: 18 }, it.name, { tip: it.desc })) buy(it.id); // call an ACTION
    });
    f.scrollEnd();
    if (f.button('done', { x: r.x + r.w - 60, y: r.y + r.h - 24, w: 52, h: 18 }, 'Done')) f.close('done');
  },
});
const result = await game.ui.open('shop', { npc: 'mira' });  // resolves with f.close(result) / undefined on Esc
```
Screens read stores and call `game.net.action` invokers — never mutate state. Widget ids must be unique per screen
and stable across frames. `cancel` (Esc / pad B) and `menu` close the top screen unless `onBack()` returns true.

## Write a HUD element
```ts
const off = game.ui.hud.add({ id: 'clock', order: 10, /* hideInMenus: true (default) */
  visible: () => game.player !== undefined,
  draw(f) {
    const x = f.w - 78, y = 4;                             // HUD may use the full screen edge, not just f.safe
    f.panel({ x, y, w: 74, h: 30 }, 'wood');
    f.text(game.clock.format(), x + 37, y + 15, { color: 'paper.4', align: 'center', shadow: true });
  } });
```
Avoid `game.ui.touchLayout?.reserved` (stick + buttons) on touch; the bottom-centre `touchLayout.hotbar` strip
(~250×26) is kept free for the hotbar. Pointer presses over any HUD widget/panel are consumed (gameplay ignores them).

## Widget reference (`UiFrame`)
| Call | Notes |
|---|---|
| `text(s, x, y, {font, color, align, wrap, shadow, outline, alpha, reveal, scale})` | markup `{c:amber.2}…{/c}` `{b}` `{i:sprite}` `{player}` `{farm}`; no `wrap`: `align:'center'` centres on x, `'right'` ends at x |
| `measure(s, opts)` / `panel(r, style)` | styles: `panel paper wood dark tooltip slot inset nameplate toast prompt input choice.selected …` (panels also block world clicks) |
| `sprite(id, x, y, {frame, scale, alpha, pal, center, flipX})` / `item(stack, x, y, {scale, alpha, qty})` | item = `item.<id>` (or `ItemDef.sprite`) + qty (`small`) + `ui.quality.n` pip; missing icon → lettered chip |
| `bar(r, frac, 'energy'|'health'|style)` | `ui.bar.frame` + `ui.bar.<style>` |
| `button(id, r, label, {icon, disabled, style, tip})` → clicked | dip on press, `ui.click`/`ui.hover` sfx, art buttons get light lettering |
| `slot(id, r, stack, {selected, disabled, ghost, tip})` → `{hovered, clicked, altClicked, dragStart, dropped, focused}` | right-click / long-press / hold confirm = alt; tooltip = item name + quality + description |
| `f.drag` → `{from, stack}` | the source slot id while dragging (also on the `dropped` frame). Drop on another slot of ANY screen |
| `checkbox(id, r, label, v)` / `slider(id, r, v, min, max, step)` / `tabs(id, r, labels, sel)` | sliders take ←/→ when focused; `tab_next/prev` (] [ / LT RT) cycle the first tabs of the top screen |
| `textInput(id, r, v, {placeholder, max})` | click/confirm to edit; desktop types via `input.text()`; touch: a finger on the field ARMS a native `<input>` that the same finger's `touchend` focuses (iOS keyboard needs the gesture); Enter/Esc/click-away ends |
| `scrollBegin(id, r, contentH)` → offset (≤ 0) … `scrollEnd()` | wheel, drag (finger or mouse), fling, scrollbar; focus scrolls into view |
| `hit(id, r, {focusable, tip})` | custom widgets: `{hovered, clicked, altClicked, down, focused}` |
| `tooltip(s)` / `anim(id, target, speed)` / `focus(id)` / `focused(id)` / `close(result)` / `closeButton(r?)` | anim = critically damped spring |

Dialogue: `await ui.say({ speaker, portrait: 'portrait.mira', emotion, text: [...pages], choices, voice })` → index or
-1; `{e:happy}` switches the portrait frame when revealed; long pages split into 4-line boxes. `ui.ask(text, choices)`;
calls queue. Typewriter: setting `ui.textSpeed` (chars/s, default 48). A press while typing only completes the text;
for `ADVANCE_GRACE` (0.25 s) after a box finishes, presses neither advance nor pick a choice. The row Enter/A would
pick is always highlighted (default the first); other rows use `ui.choice` art.
`ui.toast(text, {icon, kind: 'info'|'good'|'bad'|'item', ms})`: ≤ 2 on screen, the rest queue (repeats merge ×n);
HELD (not `bad`) while a modal screen is open, `day.presenting()`, a cutscene plays, or any `ui.holdToasts(() => bool)`
predicate is true; ≥ 3 within 2 s right after waking (`game:ready` / `day:start`) become one multi-line summary. One
equal-width column; the wider wrap (190) is used when it saves a line. `ui.toastState` = `{visible, queued}`.
`ui.prompt('Talk', worldX, worldY)` / `ui.prompt(null)`: bubble with the `interact` glyph for the current input mode.

## Input & touch rules
- Pointer = mouse AND touch. Touch has no hover: `hovered` is true only while a finger is on the widget, or after a
  long-press (which also shows its tooltip). Never put information only in hover — use `tip` / `tooltip`.
- Keyboard/pad: arrows / d-pad / stick move focus spatially; `use`/`interact`/Enter/Space activate (on release; hold
  ≥ 0.45 s = alt); `cancel` backs out. Focus highlight shows after a key press, hides when the mouse moves.
- Targets ≥ 18 px; when `f.touch`, use 20 px slot pitch and 20 px tall buttons. Key/pad focus on a button = amber
  ring (steady under `reduceMotion`, grey on a disabled button).
- While a modal screen or dialogue is open (`ui.blocking`), the UI consumes every action and the pointer.
- Touch overlay (input mode `touch`, no modal open): floating stick in the left 40 % → `input.setVirtualMove`;
  Use / Act / Menu buttons → `input.setVirtual`. Fingers on controls are claimed before the kernel sees them (no
  walk-to taps, no accidental pinch). Portrait orientation shows a "turn your device" notice.

## Do / don't
- DO lay out from `f.safe`, use `f.touch` for roomier sizes, give every icon-only control a `tip`.
- DO keep widget state you need in your screen/system (immediate mode: the toolkit only keeps focus, springs, scroll).
- DON'T mutate stores from `draw`; call actions. DON'T read `game.input` in screens — use widget results.
- DON'T allocate big arrays per frame in `draw`; cache labels when you can (layouts are cached by text).

## Wave-5 additions
- `ui.dismiss({ screens? })`: the current + queued dialogue resolve -1 (skip-hold), optionally closes every screen.
- `ui.hud.publish(id, rect | null)` / `ui.hud.rect(id)` (null once not refreshed for a frame or while `hud=0`).
- `ui.touchControls.addButton({ id, action?, onPress?, label?, icon?, visible?, cooldown? })` → remove fn: up to 3
  round buttons in fixed slots around the right cluster (mirrored by `touch.stickSide`), added to `touchLayout.reserved`.
- `hud = 0` hides toasts too. Tooltips never cover screen titles (text drawn with `font: 'title'` or `scale > 1`
  registers a keep-out rect; `ui.addAvoid(x,y,w,h)` for others) nor the focused widget (`placeAvoiding`).
- `ui.insets` = safe-area insets (CSS `env(safe-area-inset-*)`, UI px); `f.safe` is centred inside them (needs
  `viewport-fit=cover` in index.html). While a text field edits, `input.setTyping('ui')`: letters never fire actions.
- Text: `numStr` / `formatNumber` group thousands (1,250); button and tab labels ellipsize (`f.fit(text, w)`,
  `ellipsize`); typewriter text is laid out once and drawn with `reveal` (no per-frame layout); `drawText` reuses its
  option objects (UiDraw implementations must copy options, as the renderer does).

## Files
`ui.ts` runtime · `frame.ts` hit/focus/scroll core · `widgets.ts` widgets · `dialogue.ts` · `toasts.ts` · `prompt.ts` ·
`touch.ts` overlay · `skin.ts` art + fallbacks · `geom.ts` layout maths · `focus.ts` · `drag.ts` · `scroll.ts` · `anim.ts`.

## Verify
```
npx vitest run src/engine/ui/*.test.ts            # layout, focus nav, drag/drop, scroll, headless screen/dialogue flows
npm run shot -- --page dev/ui/index.html --out .scratch/ui/gallery.png            # params: tab=0..3 open=0 dlg=1 touch=1
npm run shot -- --page dev/ui/index.html --script dev/ui/shots.ts                 # scripted desktop + mobile walkthrough
```
Other agents' edits make the shared dev server reload pages mid-script; for long scripts run a no-HMR server
(see `.scratch/ui/serve.ts` pattern: `createServer({ server: { hmr: false, watch: { ignored: ['**/*'] } } })`) and
pass `--url`.
