# systems/menu — HUD, menu book, chests, tooltips, ItemGrid

System id `menu` (deps: `players`). Implements `MenuApi` (`src/core/apis.ts`) plus extras merged into it.

## HUD (HudElements, hidden by `hud=0`, before a session starts and under modal screens)
| id | where | what |
|---|---|---|
| `menu.clock` (10) | top-right | `ui.clock.dial` face by hour, sun/moon on `meta.track`, weather stamp, plaque "Tue 12" + time, season stamp; tap/hover = poetic season, date, weather; pulse + red time after 00:00 |
| `menu.coins` (11) | under the dial | `ui.coin.plaque`, count-up with `ui.coin` ticks, red flash + shake when spending, floating ±delta |
| `menu.energy` (12) | desktop bottom-right / touch right column | tea-leaf bar (+ health when hurt or on `depths*` maps), wobble + red pulse ≤ 20 %, buffs with time left |
| `menu.players` (13) | right column | co-op chips (head, name, map) when `net.peers` exist |
| `menu.hotbar` (30) | bottom centre (`touchLayout.hotbar` on touch) | 12 slots, sliding selection ring, key hints (kbm), tap = `player.hotbar`, 6+6 swipe paging when narrower than 246 px, held-item name flash |
| `menu.feed` (40) | desktop bottom-left (upwards) / touch top-left | "+3 Turnip" slips from `item:gain` (authority → `menu.gain` signal → that player), merge repeats; tab badge chips left of the clock (tap opens the tab) |

## Menu book (screen `menu`, `pause: true`)
Opened by the `menu` action / touch Menu button, `journal` / `map` actions (if those tabs exist), `pause` (Esc) → Settings.
Remembers the last tab (`settings 'menu.lastTab'`). Built-in tabs: `bag` (order 0), `settings` (order 1000).
```ts
const menu = game.systems.has('menu') ? game.systems.get('menu') : null;
menu?.registerTab({ id: 'skills', title: 'Skills', icon: 'ui.icon.skills', order: 10, draw(f, area) { /* lay out in area */ }, badge: () => n });
menu?.addItemInfo((stack, def, player) => def.tags?.includes('tea_leaf') ? '{c:moss.1}Brew at the tea table{/c}' : null);
menu?.open('skills');
menu?.describeItem(stack);         // rich text: name+quality, category, description, food, buffs, gear/tool stats, price, extras
menu?.itemName(stack);             // flavoured names resolved
menu?.openContainer(uid, { title }); // any object with state.items (+ props.slots) on the local map
menu?.addSettings((f, x, y, w) => heightUsed);
```
Tab `area` is ~380×163 (desktop) inside the safe box; draw only there. Use `f.touch` for 20 px targets.

## Actions (authority; `ctx.player`; inventories resolve through the players system, reach-checked)
`menu.move {from,to,source?,target?,qty?}` · `menu.transfer {from,slot,to,qty?}` (merge then empty slots) ·
`menu.split {slot,source?}` · `menu.sort {source?}` (backpack: unlocked slots 12+) · `menu.lock {slot}` ·
`menu.quickStack {chest}` · `menu.moveAll {from,to}` (backpack side skips hotbar + locked) · `menu.equip {slot,gear?}` ·
`menu.unequip {gear,to?}` · `menu.eat {slot}` · `menu.chest {uid,open}`. Invokers: `menu.actions.*`.
Inventory refs: `'self'` | object uid | `{kind,...}` (same as `player.moveItem`).

## Stores
- `menu` (per-player, private, saved): `locked: number[]` favourite slots; `gear` fallback only without the players provider.
- `menu.viewers` (shared, session-only): `"<map>:<uid>" -> playerIds` looking into a container (lid frame 1, chest sfx).
- Equipment lives in the players' `player.gear` (`hat`, `boots`, `charm`, `charm2`) — `IPlayer.stat()` already sums it.

## Chests
Behaviour `chest` (interact → signal → that player's client opens screen `chest`; lid open while viewed; items drop if
removed) + `registerInventory('chest', …)`. Size = `props.slots` (default 36). Two players can use one chest: the screen
reads replicated `state.items` every frame. Tap = move stack across, long-press/right-click = one, drag = place.

## ItemGrid (`@/systems/menu/item-grid`, also re-exported from `@/systems/menu`)
```ts
const g = itemGrid(f, { id: 'sell', items: game.player.inventory /* or (ItemStack|null)[] */, x, y, cols: 12, rows: 3,
  start: 12, count: 24, selected, marked, filter: (s, i) => ok, tip: (s) => menu.describeItem(s), ghost: (i) => icon,
  decorate: (f, r, i, s) => {} });
g.clicked / g.altClicked / g.hovered / g.focused / g.dragStart   // absolute indices or -1
g.drop  // { index, fromId, from: { grid, index } | null, stack } when ANY slot's drag was released here
g.rect, g.slotRect(i)
```
Exports: `itemGrid`, `slotPitch(f)` (19/21), `gridSize(cols, rows, pitch, gap?)`, `slotId(grid, i)`, `parseSlotId(id)`,
`captionFont(game, f)` → `'small' | 'body'` (body on phones where `small` would be under ~9 CSS px; use it for hints and
captions, with `captionLine(font)` for the line height), `bounceSlot(grid, i, amp?)`, `setGridColors(fn)`, `setGridReduceMotion(v)`, types `ItemGridOpts`, `ItemGridResult`,
`GridDrop`, `GridItems`, `GridSource`. Slot ids are `<grid>:<index>`; more rows than `rows` scroll (wheel/finger/bar).

## HUD slots
`@/systems/menu/hud-slots`: `publishHudRect(game, id, rect)` / `hudRect(game, id)` - cosmetic per-client layout
exchange (the quest tracker publishes `quests.tracker`; the touch item feed stacks under it). Settings → Controls has
"All keys…" → the title system's full rebinding page (raw-key capture lives there until the kernel exposes one).

## Debug
Commands `menu [tab]`, `chest [id:qty,...]` (places a filled chest in front of you and opens it).

## Verify
```
npx vitest run src/systems/menu        # describeItem, tab order, equip/unequip/split/sort/locks/eat, chest with 2 players
.scratch/menu/run.sh '--script .scratch/menu/flow.ts'            # desktop: HUD day/night, bag, drag, tabs, settings, chest
.scratch/menu/run.sh '--mobile --script .scratch/menu/flow.ts'   # touch
```
(`run.sh` starts a no-HMR Vite server so other agents' edits don't reload the page mid-script.)
