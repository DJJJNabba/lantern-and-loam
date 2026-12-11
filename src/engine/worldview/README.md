# engine/worldview — drawing the world, the camera, map transitions

`provider.ts` (order 50) installs `game.camera` + `game.worldview` (`WorldView`), registers the camera with the kernel,
installs the fade runner (`world.setTransition`) and every frame submits the local player's map to `game.renderer`.
Public entry: `@/engine/worldview`. **The same drawing code renders `tools/map-preview.ts`** (software renderer), so
what the preview shows is what the game shows (minus the water shader, shadows, fog, bloom).

## Public API
```ts
game.worldview?.setHighlight({ object } | { entity } | { tx, ty } | null);  // null = use game.player.target
game.worldview?.isHighlighted(objOrEntity);   game.worldview?.brushLean(tx, ty);  // radians, crops may lean with it
game.worldview?.lightState;   // { darkness, lamps, windowGlow } used last frame
game.camera.follow(entity, { snap: true }); await game.camera.panTo(x, y, 1.5); game.camera.shake(3, 0.25);
game.worldview?.drawCharacter(e, { sprite, anim, flipX, dx, dy, rot, sortY, shadow, scaleX, scaleY }); // kind.draw bodies
entity.local.hidden = true;   // LOCAL: no body / light / bubble / name tag / target / collision on this client
game.worldview?.stats;        // { terrain, decor, objects, entities, lights, emitted, bends } submitted last frame
entity.local.emote = 'love';  // or { id: 'music', until: game.now + 3 } -> `ui.emote.<id>` bubble above the head
```
Free dev camera without a local player (`?cx=&cy=` in tiles). Transitions: `fade` 0.18/0.24 s, `door` 0.26/0.32 s.
**drawCharacter** (for kinds with their own `draw`, e.g. players): draws the body like default bodies - `anim` played
on `e.animTime` minus the hitstop freeze (`frame` instead = caller's clock), highlight outline while targeted,
`local.z`, blob shadow; returns false when hidden. The view adds bubble, name tag and the occlusion silhouette (from
the exact frame drawn) around every entity, so a kind never draws those itself.
**Pixel-stable follow** (`camera.pixelLock`, default on): sprites snap to world pixels while the camera scrolls in
device pixels, so the state handed to the renderer (`camera.frameState()`, the kernel's camera source) is centred on
the followed entity's ROUNDED position plus the smooth camera lag: the player keeps a constant screen pixel while
walking (only the look-ahead glides it, smoothly), and the world scrolls in whole world pixels in step with it.

## Terrain rules (`autotile.ts`, `terrain-art.ts`, `terrain-layer.ts`)
- **Dual sets** (`meta.autotile='dual'`): frame = variant·16 + corner mask (TL1 TR2 BL4 BR8), drawn per corner cell
  bottom-to-top by priority; variant = position hash.
- **Water** (`autotile:'water'`): full frame `variant·16 + 15` on layer `water` under every cell touching water.
  Mixed deep/shallow cells: the shallower set is the base; the deeper one fades in per 4×4 px block (corner mask
  bilinearly interpolated + smoothstep, `terrain.blendDiv`), so `water_lake`/`tarn_deep` edges have no squares.
  **Shores**: the set's edge frame `variant·16 + waterMask` (1..14) is drawn over the land (ground layer, before
  bridges/stairs): bank lip, dark waterline, foam. The view registers an edge-only copy `wv.edge.<set>` (open-water
  body colour cleared) through `sprites.add`, so the water shader still ripples up to the art's foam line.
- **Walls, outdoor** (`meta.wall = {rows, mids, cols}`): column left / mid(tx % mids) / right / single from the
  horizontal run (runs reaching the map edge continue past it); row cap / middle (repeats) / foot from the vertical
  band. terrace_wall + cliff = 3 rows (cap, face, foot), hedge = 2. Paint walls ≥ 2 tiles tall.
- **Walls, interior** (`meta.wall.cap` set, src/art/interiors): wall tile above floor (with wall above it) = face row 1,
  the one above = face row 0, everything else = cap `cap + mask` (bit set where the neighbour is NOT wall, N1 E2 S4 W8).
  Face columns end where the face run ends. Room = 1 cap row + 2 face rows north, 1-wide cap sides, cap row south, `void`
  around (drawn with `terrain.void`). A door opening = floor tiles through both face rows.
- **Crossings** (`single` with `meta.grid = {offset, rows, mids, cols}`): frame = offset + row·cols + col, same row and
  column rules as walls over the run of the same terrain (the map edge ends a run). Stairs cut through 2- or 3-row
  walls (2 wide); `bridge_wood` spans E–W, `bridge_wood_ns` (sprite `terrain.bridge_wood.ns`) spans N–S.
- Walls/singles get the lowest-priority neighbouring ground underneath; over water the *shallowest* water.
- Floors: `single`, variant = position hash. Missing art: stand-ins (`ref.*`), else flat colours (never magenta).

## Object frame rules (`object-frames.ts`, pure, unit-tested) — first match wins
1. Behaviour `view()`: `frame`, else `anim` (`<anim>_lit` when lit and present). `view.light` null = off.
2. **Connecting** (`def.connects`): frame = mask N1 E2 S4 W8 of same-group neighbours; gates (`meta.gate` / behaviour
   `gate`) `+16` (or `meta.gate.open`) while `state.open ?? props.open`; flume gates closed = `meta.closedBase + mask`;
   `state.flowing` plays `flow.<mask>`; lantern strings (`meta.connects`, ≥ 32 frames) `+16` when lit.
3. **Trees** (sheets with `meta.mature`/`stages`/`fruitFrames`): frame = `state.stage` (clamped, default mature);
   grown + `state.fruit` n → `meta.fruitFrames[min(n,3)-1]` (5..7). Generic `tree` objects draw `tree.<state.tree>`.
   Objects without own art + `state.tree` (no behaviour view: previews) draw `tree.<id>` (`state.stump` →
   `tree.<id>.stump` | `obj.node.stump`); `state.crop` → `crop.<id>`, `state.stage` else `meta.crop.ripe`.
4. **State anims**: `state.anim`; `done`|`ready` → `done`; `working`|`busy`|`input` → `working`; `open` → `opened`/
   `open` | `closed`; `full`/`filled` → `full`/`filled` | `empty`; machines otherwise `idle`.
5. Base: `variants` → hash % variants, else `meta.mature`, else 0.
6. **Lit** (below): anim `lit` → anim `idle_lit` → `props.litFrame` → frame 1 for lamps/buildings with ≥ 2 frames.
   Unlit sprites with an `idle` anim play it (bird bath glint, bamboo spout).
**Lit** = `view.light` → `state.lit` (boolean) → rite/vault lanterns off → machines only while working/done →
`light.on:'always'` → darkness > 0.5 for anything with a light look (`light`, `meta.light(s)`, `litFrame`, `lit` anim,
behaviours `light`/`building`). Lights: `view.light`/`def.light`/`meta.light` plus every `meta.lights[]` pool, a door-step
glow for lit buildings (`props.door`/`meta.door`), window pools from `meta.windows` by `windowGlow`.
**Seasons**: every sprite with an `<id>@<season>` variant uses it (objects, decor, trees, buildings); `def.seasonal`
without `meta.seasonal` also gets the season palette row.
**Emitters**: `meta.smoke` / `meta.steam` mouths ([[dx,dy]] px from the anchor) puff `fx` `smoke`/`steam` (local,
throttled, on screen only; skipped for `building` objects while world-basics does its own); hot springs steam.
**Placement**: anchor at the footprint's bottom-centre (`anchor:'tl'` art at its top-left), sortY = footprint bottom.
Layer `floor`→detail, `object`→sorted, `overhead`; `meta.layer` is the fallback. **Wall pieces** (tag `wall`) placed ON
the wall's lower face row draw there; old-style ones on the floor row under a wall are lifted one tile. Both are
targeted from the floor tile below (`map.targetObjectAt`; the highlight follows).

## Decor, entities, readability
- Decor: frame `d.frame ?? meta.mature ?? 0`; `meta.layer:'detail'` → detail; sway `d.sway ?? meta.sway`; `idle` anims
  play; puddles `ripple` only in rain; missing decor art is skipped. **Brush-past**: entities walking through swaying
  decor or leafy non-solid objects bend them (rot + squash, 0.7 s) and the local player rustles (`foliage.rustle` if
  defined, else a soft high `step.grass`). `brushLean(tx, ty)` exposes the per-tile bend for crops.
- Entities: kind `draw` replaces the body; default body = `e.local.sheet ?? e.sprite` if baked, else
  `char.player.<owner>` → `char.player` (players), `char.<data.npc>` (npcs), else `ref.char.player`; anim
  `<anim>.<facing>` / `<anim>_<facing>` / `<anim>` (left mirrors right), blob shadow, `local.z` lift. Emote bubbles
  over any entity; other players get a small name tag (UI space, from `game.players`).
- Tall sorted sprites (≥ 40 px) fade to 35 % while the local player is behind them (buildings only to 82 %); when
  something really hides the player (`hides()`), a tinted silhouette is drawn on top. The player is never invisible.
- Hitstop: object/decor anims run on `view.clock` = dt × `fxExt(game).timeScale` × `kernelOf(game).timeScale` (if any);
  default entity bodies subtract the frozen time. `fxExt(game).shakeOffset` is added to the camera offset.

## Map preview (`tools/map-preview.ts`)
```
npx vite-node tools/map-preview.ts -- <mapId> --out .scratch/<you>/m.png [--scale 2] [--season autumn]
    [--dusk | --night] [--spots] [--warps] [--zones] [--grid] [--rect x,y,w,h] [--window tx,ty] [--list]
    [--players] [--reach <spot>] [--live]
```
`--players` stands a player at every arrival spot (`from.*`, `door.*`, `entry`, `start`, `default`) with a green ring;
`--reach <spot>` tints walkable tiles unreachable on foot from that spot red and lists unreachable spots. Sprites:
prebaked atlas when current, else a per-art-module bake cache (`.scratch/.map-preview-cache`), so only edited art
modules re-bake: a 104×84 map renders in ~1.5 s after the first run (+ vite-node start-up).
`--spots` = spots + warps + zones. `--warps` marks building doors: green = a warp sits on the tile in front of
`props.door`, red = missing (also printed). `--window` prints the sprite commands of a 480×270 game view (budget).
Behaviours do not run in the preview: objects show their state via the rules above (put `{ open: true }`,
`{ flowing: true }`, `{ fruit: 3 }`, `{ stage: 2 }`, `{ input: {...} }`, `{ lit: true }` in builder state to check).
Showcase maps: `dev.view` (outdoor, every rule) and `dev.interior` (furnished room, door from dev.view's farmhouse).

## Performance
Terrain caches (under-grid, cell layers, water masks, wall/crossing frames, resolved art) rebuild only on terrain ops,
map or atlas changes; the tile loop reuses one SpriteCmd and allocates nothing. Per-entity sheet/anim resolution is
cached on `entity.local`. Measured 480×270 views: dev.view 970–1,270 commands, farm 1,330–1,400 (terrain ≈ 85 %),
mobile 506×234 ≈ 1,100; renderer CPU ≈ 1 ms.

## Verify
```
npx vitest run src/engine/worldview
npm run shot -- --params "map=dev.view&time=2230&spot=porch&hud=0" --out .scratch/<you>/night.png
npm run shot -- --params "map=dev.interior&time=1100&spot=default&hud=0" --out .scratch/<you>/room.png
npx vite-node tools/map-preview.ts -- dev.view --night --spots --out .scratch/<you>/preview.png
```
