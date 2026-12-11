# systems/devtools — in-game developer tools

Owner: devtools. Active only when `game.debug.enabled` **and** (a Vite dev build **or** `?debug=1`). In production
without `debug=1` the system registers nothing and returns an inert API. Plain DOM on purpose (dev only).

## Keys and touch
- **F3** — overlay: fps, frame ms, renderer cpu ms / draw calls / sprites / lights, clock + weather, net mode + peers,
  map, player px/tile/terrain/facing/target, the tile under the pointer (or the player's target on touch) with its
  terrain, object `#uid type state`, zones, nearby entities `kind sprite:anim data`, `soil` tile data, last errors.
- **` (Backquote)** — console over `game.debug` commands: ↑/↓ history (persisted in localStorage), **Tab**
  completes command names and arguments (maps, spots, items, objects, sprite ids, scenarios), Esc closes, `clear`.
- **Touch**: a small `dev` pill at the top centre: tap = overlay, long-press = console.
- URL: `overlay=1`, `perf=1` open those at boot; `scenario=<id>` runs a scenario.

## Commands added (kernel ones: `time day season year weather speed freeze endday give money flag warp save errors systems log help`)
| Command | Does |
|---|---|
| `spawn <kind> [n] [k=v…]` | spawn entities around the player (`spawn critter 5 type=moth`) |
| `place <objectId> [tx ty] [k=v…]` | place an object at the player target (or a tile) |
| `tp <map> [spot \| tx ty]` | travel the local player; lists spots if the spot is wrong |
| `maps` / `spots [map]` | list maps (`[L]` loaded, `[T]` template) / spots + warps of a map |
| `items [filter]` | list items by id, name or category |
| `sprite <id>` | floating panel with every frame of a sprite (live atlas) and its anims |
| `missing` | sprite + audio ids requested so far that do not exist |
| `perf` / `overlay` | toggle the frame-time graph / the F3 overlay |
| `shots [hhmm]` | freeze the clock and cycle 06:30 → 10:00 → 13:00 → 17:30 → 19:30 → 21:00 → 23:30 |
| `scenario [id]` | run a scenario now (no id: list) |

## Public API (`game.systems.get('devtools')`)
```ts
const dev = game.systems.has('devtools') ? game.systems.get('devtools') : null;
dev?.active; dev?.toggleOverlay(true); dev?.toggleConsole(); dev?.togglePerf(); await dev?.runScenario('showcase-night');
```
Other systems add console commands the normal way: `game.debug.command('crops', 'crops - list planted', () => …)`;
they show up in `help` and Tab completion automatically.

## Scenarios (tools/scenario/*.ts)
`?scenario=<id>` (plus a session param such as `seed=1`) loads `tools/scenario/<id>.ts` once the session is up and
the kernel has applied the URL params (`window.__ready`), applies the scenario's `params` that the URL did not set,
awaits `run(game, h)`, then sets `window.__scenarioDone = true` (`window.__scenarioError` on failure).
```ts
// tools/scenario/forge-glow.ts  (browser-safe: no node imports; '_' files are helpers, not scenarios)
import { defineScenario } from './_lib';
export default defineScenario({
  id: 'forge-glow', description: 'Forge interior at night',
  params: { map: 'int.smithy', time: '2200', freeze: '1', hud: '0' },
  async run(game, h) { h.cmd('weather rain'); await h.wait(0.5); },
});
```
Screenshot: `npm run shot -- --params "scenario=forge-glow&seed=1" --ready "window.__scenarioDone === true" --out …`.
Helpers `h`: `cmd(line)`, `wait(s)`, `pickMap([ids])`, `travel(map, spot?)`, `hud(visible)`, `log(...)`.
Shipped: `showcase-day`, `showcase-dusk`, `showcase-night`, `all-items-inventory` (`filter=`, `page=`),
`walk-loop` (`side=` seconds per leg; drives `input.setVirtualMove`).

## Files
`index.ts` system + gating · `overlay.ts` F3 · `console.ts` console · `commands.ts` commands + completers ·
`panels.ts` sprite panel + perf graph · `scenario.ts` runner · `blit.ts` indexed→RGBA (also used by
`dev/tools/sprites.html`) · `dom.ts` helpers.

## Multiplayer notes
Commands that mutate (`spawn`, `place`, kernel `give/time/…`) are authority-only and throw on guests (the console prints
the error). The overlay is read-only and works on every client. Nothing here is saved or replicated.

## Verify
```bash
npm run shot -- --params "scenario=showcase-dusk&seed=1&overlay=1" --ready "window.__scenarioDone === true" --out .scratch/devtools/dusk.png
npm run shot -- --params "seed=1" --script .scratch/devtools/console-shot.ts    # types commands into the console
npm run shot -- --page dev/tools/sprites.html --params "q=tree&bg=grass" --out .scratch/devtools/sprites.png
```
