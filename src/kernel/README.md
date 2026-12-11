# src/kernel — the core every module plugs into

Events, state stores, net (solo + transport seam), clock, rng, flags, conditions, settings, debug, input, inventory,
wallet, save, module loaders, the frame loop and boot. Pure logic is DOM-free and unit-tested; only `boot.ts`,
`overlay.ts` and `input/input-dom.ts` touch the DOM. Entry: `@/kernel` (index.ts); tests: `@/kernel/testing`.

## Writing a provider (`src/engine/<name>/provider.ts`)
```ts
export default defineProvider({ id: 'atmosphere', order: 80,
  create(game) { const dir = new Director(game); kernelOf(game)?.setAtmosphereSource(() => dir.state); },
  update(dt, game) {}, simulate(dt, game) {/* authority */}, draw(game) {/* world */}, drawUi(game) {/* screen */} });
```
Created in `order` (render 10 … players 90); install services onto `game`. `kernelOf(game)`: `setAtmosphereSource`,
`setCameraSource`, `save.registerSlice(id, {save, load})`, `net`/`hub` seams, `session`, `timeScale`, `hitstop`.

## Writing a system (`src/systems/<name>/index.ts`)
```ts
export default defineSystem({ id: 'orchard', deps: ['farming'],
  init(game) {                       // declare stores, actions, signals, handlers. Do not read/write state yet.
    const trees = game.state.shared('orchard', () => ({ planted: {} as Record<string, number> }));
    const plant = game.net.action('orchard.plant', (ctx, a: { tx: number; ty: number }) => {
      if (!ctx.player.take('apple_sapling')) throw new ActionError('You need a sapling');
      trees.update((d) => { d.planted[`${a.tx},${a.ty}`] = game.clock.dayIndex; });
    });
    game.events.onAuthority('day:end', () => { /* overnight growth */ });
    return { plant };                  // public API -> game.systems.get('orchard')
  },
  newGame(game) {}, start(game) {}, simulate(dt, game) {}, update(dt, game) {}, draw(game) {} });
```
Order: topological by `deps` (missing dep = warning, the system still loads). A system that throws in `init` is
reported and skipped. `update`/`draw` run every frame from boot (title screen included); `simulate` only runs on the
authority once a session started. A hook that throws 30 frames in a row (or 300 times) is disabled and reported once
(`kernelOf(game).loop.disabled()`, `.reenable()`, debug `hooks`); hook health resets at every session start.

## Stores, actions, signals
- `game.state.shared(id, initial, { version, migrate, persist })`, `game.state.perPlayer(id, initial, { public })`.
  `store.update(d => …)` records EVERY plain-JS mutation as patches — sets/deletes at any depth, `push/pop/length`,
  `splice/sort/…` (one whole-array patch), `(d.l ??= []).push(x)` / mutating a just-assigned object through YOUR
  reference (diffed when the mutator returns), drafts held across moves (paths re-resolved by identity). Holes → null;
  Map/Set/class values warn. Patches are checked against the result (mismatch → whole-store replace + error), and
  `draft.test.ts` property-tests host ≡ guest. Drafts are revoked after `update` returns. `patch(path, v)` (undefined deletes),
  `reset(v)`, `onChange((value, paths) => …)`. Values are deep-frozen in dev. Mutators throw on guests.
  Stores with `persist !== false` are saved; unknown store ids found in a save are kept and written back (a missing
  system never erases data) and adopted when declared later.
- `game.net.action(id, handler)` → invoker returning a Promise; always async; `ActionError` rejects with a reason;
  args/results are JSON-cloned. Without a players provider, `ctx.player` is a `FallbackPlayer`.
- `game.net.signal(id, onReceive)` → sender (authority only), delivered locally, filtered by `{ map, player, except }`.

## Transport seam (multiplayer agent)
`kernelOf(game).net` (`Net`/`NetControl`): `setTransport({id, attach?, host, join, leave, request, broadcast})`; the
transport calls `setMode`, `setPeers`, `emitStatus`, `invokeAsPlayer(id, args, pid)`, `deliverSignal`. `kernel.hub`:
`onPatch`, `applyRemote`, `snapshot(forPlayer?, {persistOnly?})`, `hydrate`, `addPlayer` / `removePlayer(id, forget?)`
(keeps data by default), `onPlayer`, `isPublic`. `save.beforeStart(fn)` runs before any `start()`. Guest join:
`setMode('guest', id)` → `save.startFromSnapshot(snap, slices)`; clock/flag events are derived from replicated stores.

## Clock and the night
10 game minutes / 7.5 s (authority fixed step). `pause(reason)` ref-counted, solo only; `clock.speed` 0 freezes.
Times 00:00–05:59 passed to `clock.set` / debug `time` mean after midnight (01:50 = 25:50); `time 0200` collapses now.
02:00: `'day:collapse'` → `endDay()`: fade → `emitAsync('day:end')` → `emitAsync('day:summary')` (UI gate) → date advance
(+`season:change`, `weather:change`: today = yesterday's `tomorrow`) → `'day:start'` (rng reseeded) → autosave (slot
exists, setting `autosave` ≠ false) → fade in.

## Session lifecycle (`kernelOf(game).session`, for the title screen)
`state`: `'title' | 'starting' | 'playing' | 'ending'` (event `'session:state'`). `startNew({name, farm, look?, seed?,
throwaway?})`, `continue(slot)`, `join(room, {name?})`, `host({room?})` → `{room, url}`, `quitToTitle({save?, reason?})`.
Failures reject and return to `'title'`. `'session:start' {mode, isNew, slot, kind}` follows `'game:ready'`;
`'session:end' {reason}` is awaited BEFORE teardown (close screens, despawn, drop per-session listeners, or register
them with `session.track(unsub)` / `session.onEnd(fn)`). Teardown: net.leave → close UI screens → audio `stopAll` →
clock pauses/speed/night pipeline reset → timeScale 1 → input released → every store `initial()` + every slice
`load(undefined)` (world emptied). A guest whose host leaves returns to the title (`reason: 'disconnected'`).

## Saves
`save.list()` never throws: unreadable slots come back `{damaged: true, error}` (show them greyed out); a missing
summary is rebuilt from the file. `load` of a damaged main copy falls back to `bak:<slot>` (IndexedDB keeps the
previous save); otherwise rejects with `SaveError` (`code`: damaged | missing | version | format | quota | authority).
Writes are serialised; a full disk drops backups and retries, then rejects `SaveError('quota')` + event
`'save:failed' {slot, auto, reason, message}` (toast it). File format v2 (`SAVE_VERSION`); v1 files migrate.
`SaveMeta.playtime` (seconds) is in `list()`; `kernel.save.playtime` is the live total. Slice `kernel.time` saves the
clock's sub-tick (`clock.subTick`) and resets the loop phase on load: a Continue replays bit-exact (Y-03).
Page hidden / `pagehide` → autosave (solo + host, real slot, `autosave` on, not mid-night; ≤ 1 per 3 s:
`installHideAutosave` in `lifecycle.ts`). Wake lock held while `session.state === 'playing'`.

## Time scale, hitstop, perf, platform, input extras
`kernelOf(game).timeScale` scales the `update` dt (ui/fx/audio get real dt); `hitstop(ms)` (≤ 500) freezes it —
`game.fx.hitstop` forwards here. Fixed step stays on real time (solo `timeScale 0` = pause). Hidden tab: solo clock
pauses; co-op keeps ticking render-less (`loop.background(s)`, ≤ 2 s per timer tick). Battery: `loop.idleWhen`
(boot: title, or a modal screen in solo) + no input for 2 s (`input.activity`, `input.engaged`) → `loop.idleFps` (15). `getAtmosphereSource()` /
`getCameraSource()` return the installed sources (save → override → restore).
`kernelOf(game).perf.report()` → `{frames, fps, frameMs{avg,p50,p95,p99,max}, intervalMs, steps, hooks[]}`;
`perf.detail = true` adds per-hook `update/simulate/draw/drawUi` ms. Browser: `window.__perf(detail?)`.
`kernelOf(game).platform`: `download(name, text)`, `await upload(accept)`, `copy(text)`, `share({title,url})`,
`setFullscreen(on)`, `keepAwake(on)` (wake lock), `standalone`, `ios`, `pageBase()` — all guarded.
Input (`kernelOf(game).input`, type `KernelAction`): action `dodge` (Space / pad B; B is also `cancel`), extras
`captureNextKey({cancel, mouse, pads})` → code|null (rebinding; swallows that press), `heldRaw(code?)` (seconds any /
one raw input is held, ignores consume — skip-hold), `setTyping(owner, on)` (letters type, never act; the UI sets it
while a text field edits). `save:failed` is toasted by the kernel. Debug: `timescale`, `hitstop`, `session [quit]`.

**Loop order** (ARCHITECTURE §2): `input.poll` → `providers.update` → `systems.update` → [authority, session: fixed 60 Hz × ≤5: `clock.step` →
`providers.simulate` → `systems.simulate`] → `renderer.begin` → `providers.draw` → `systems.draw` → `renderer.end()` →
`providers.drawUi` → `renderer.present?.()`. No renderer: pulsing frame + badge. Errors → `window.__errors` + dev
overlay (prod: a small toast). No per-frame allocation. Production boot skips `systems/devtools` unless `?debug=1`.

## Session start
`newGame`: reset stores → slices `load(undefined)` → `newGame` → beforeStart → `start` → `'game:ready'` → initial save.
`load(slot)`: hydrate → slices → beforeStart → `start` → `'game:ready'`. Boot: a `title` system drives this unless a §7 debug param (incl. `scenario`, `debug`) is present → throwaway solo session, params applied, then
`window.__ready`. Commands: `time day season year weather speed freeze endday give money flag warp save errors systems
log timescale hitstop hooks session help`.

## Inventory, wallet, conditions, input
- `new Inventory(accessor, size, game.content.items, sortFrom?)`, accessor `{ read(), write(slots), subscribe? }`;
  `storeSlots(store, ['slots'])` for store-backed slots (writes only changed slots). Selectors `'tag:x'`,
  `'category:x'`; stack limit from `ItemDef.stack` (default 999; tool/weapon/gear 1); merging needs equal quality+meta.
- `game.wallet` = shared store `wallet` (`money:change` on the authority, derived on guests); `conditions.resolver(id, fn)`.
- Input: default bindings in `input/bindings.ts` (codes: `KeyE`, `Mouse0`, `WheelUp`, `Pad0`, `StickUp`…);
  `rebind` persists (settings `input.bindings`); touch taps = pointer (not `use`); long-press = alt; `text()` includes `\b` (backspace) and `\n` (enter).
- Multi-touch: `input.touches` (reused `{id, ui, world, client, startUi, phase, claimed, primary, age}`); `pointer` =
  primary FREE finger; `claimTouch(id)` takes a finger off pointer + pinch; two free fingers = `input.pinch`.

Testing (`@/kernel/testing`): `createTestGame({ systems, items, providers, seed })` → `t.run(30)`, `t.endDay()`, `t.tap`,
`t.addPlayer`, `t.actAs`, `t.record`, `t.saveAndReload()`, `t.errors`. Verify: `npx vitest run src/kernel`.
