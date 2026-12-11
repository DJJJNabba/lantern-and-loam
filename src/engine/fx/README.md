# engine/fx — juice: particles, floating text, item fly, shake, hitstop, flash/fade, tweens, pop

Provider `fx` (order 70) installs `game.fx` (`IFx`, `src/core/services.ts`). Pure logic (pool, presets, easing,
tweens, text stacking, pop) is DOM-free and unit-tested. Every neighbour (renderer, sprites, camera, world, players,
settings, net) is optional: calls never throw. Art: `src/art/fx/*.art.ts` (`fx.*`). Gallery: `dev/fx/index.html`.

## Gameplay moments (copy these)
```ts
const fx = game.fx;
// till: clods + dust, tiny kick on the impact frame
fx.emit('dirt', tx * 16 + 8, ty * 16 + 12); fx.pop?.(`soil:${tx},${ty}`, 0.6);
// water: droplets fall from the can, land as dark splashes
fx.emit('water', x, y, { angle: facingAngle });             // angle narrows the spray (radians, 0 = east)
// chop: chips + sawdust, squash the tree, hitstop + kick on heavy hits / the final blow
fx.emit('woodchips', x, y - 8, { z: 6 }); fx.pop?.(`obj:${obj.id}`); fx.hitstop(45); fx.shake(1.5, 0.15);
fx.emit('leaves', x, y, { z: 28 });                          // from the canopy (seasonal colours for free)
// mine: shards + grit; crit for the break
fx.emit('stone', x, y); fx.hitstop(40); if (broke) { fx.emit('crit', x, y); fx.shake(2.5, 0.2); }
// harvest: crop squashes, item arcs into the player, quality sparkles
fx.pop?.(`crop:${tx},${ty}`); fx.itemFly('turnip', x, y - 8, ctx.player.id); if (quality > 0) fx.emit('sparkle', x, y);
// pickup / money / feelings
fx.text('+120', x, y - 20, { color: [1, 0.86, 0.38, 1], icon: 'ui.icon.coin' }); fx.emit('coins', x, y);
fx.emit('hearts', npc.x, npc.y - 20); fx.emit('zzz', x, y - 24); fx.emit('notes', x, y - 20);
// level up: local, unmirrored celebration
fx.emit('stars', p.x, p.y - 16, { local: true }); fx.flash([1, 0.95, 0.8, 0.35], 0.25); fx.text('Level 3!', p.x, p.y - 30, { local: true });
// screen
await fx.fade('black', 0.6); /* swap map */ await fx.fade('clear', 0.6);
await fx.tween(panel, { y: 20, alpha: 1 }, 0.3, 'backOut');  // linear quadIn quadOut quadInOut cubicIn cubicOut cubicInOut sineInOut backIn backOut elasticOut bounceOut
```
View code reads squash with `const s = game.fx.popScale?.(key) ?? { sx: 1, sy: 1 }` and multiplies its sprite's
`scaleX/scaleY` (bottom-centre anchored sprites squash onto the ground). Keys are free-form strings; itemFly pops
`player:<id>` on arrival.

## Built-in presets
Tools: `dirt soil_dry water splash ripple leaves petals woodchips sawdust stone sparks` · World: `dust poof smoke
steam ember glow_motes snow_puff mist_puff bubble feathers seeds firefly_burst` · Feelings/rewards: `sparkle stars
hearts notes coins heal hit crit zzz spirit`. Helpers (composed via `with`/`land`): `dirt_dust dry_dust water_hit
wet_spot splash_drops grit snow_flecks hit_bits heal_glow spirit_glow firefly_glow trail`.

`EmitOpts`: `count` (absolute), `angle`/`spread` (ground-plane radians; angle alone narrows spread to ≤ 90°),
`speed` (**multiplier** on the preset speed), `color` (palette name; replaces the colour list / tints sprites),
`tint` (RGB multiply), `sprite` (override), `scale` (size multiplier), `z` (start height px), `mapId`, `local`.

## Preset schema (`definePreset(id, def)`, see `preset.ts` `PresetDef`)
Model: particles move on the ground plane (x, y like entity feet) with a height `z`; drawn at `y - z`. Ranges are
`n` or `[min, max]`. Curves are key arrays spread evenly over the lifetime.
| Field | Meaning (default) |
|---|---|
| `count` `life` `delay` | particles (8), seconds ([.5,.9]), staggered start (0) |
| `sprite` / `shape` | sprite id(s) picked at random / white shape `px px2 dot disc ball streak ring` tinted by `colors` |
| `frames` | `'random'` fixed frame · `'life'` play across lifetime · `'first'` · number = loop fps |
| `colors` `seasonColors` `tintSprites` | palette names; per-season lists; also tint sprites (false) |
| `layer` `lit` | `fx` (default) `sorted` `overhead` `ground` `detail` `glow` (additive, unlit); `lit:false` ignores night |
| `radius` `height` `speed` `angle` `spread` `up` | spawn disc, start z, ground speed, direction, spread (2π), initial vz |
| `gravity` `drag` `floor` `bounce` `friction` | z accel (+ pulls down), exp drag/s, ground z (0 if gravity>0 else none; `null` = none), restitution (.3), planar keep (.5) |
| `dieOnLand` `land` `landCount` | die at first touch; preset spawned where it touches |
| `wobble` `wobbleFreq` | airborne flutter px / Hz (leaves, petals, snow) |
| `alpha` `scale` `size` `rot` `spin` `flip` `align` `restStill` | curves ([1,1,0], [1]), base size, rotation, rad/s, random flip, face velocity, stop spinning at rest |
| `light` | `{ radius, color, intensity?, seconds? }` one short light flash at the emit point |
| `thin` `with` | count factor at low quality (.6; 1 = never thin) · other presets emitted with this one |
Invalid fields are reported through `game.debug.log('fx', …)` and fall back to defaults (`validatePreset` for tests).
Ids of sprites a preset needs should exist in the atlas; missing ones draw the renderer's placeholder.

## Rules and performance
- Pool: struct-of-arrays typed buffers, capacity 2048, **budget 1500** live (900 on touch / when the renderer's auto
  quality has dropped bloom / settings `fx.quality = 'low'`). Full pool recycles slots round-robin (newest action
  always shows). No allocation per particle or per frame (one reused `SpriteCmd`). Culled to the camera rect.
- Cosmetic randomness only (`ParticleSystem.rand`, seedable). Never use fx state for gameplay.
- **Reduce motion**: settings key `reduceMotion` (boolean) disables `shake` and `flash`.
- **Hitstop**: the kernel loop has no time-scale hook, so `hitstop(ms ≤ 250)` freezes fx's own particles, text, item
  flies and pops; tweens/fades keep running. `fxExt(game).timeScale` is 0 during a hitstop: worldview/entity
  animation may multiply its *visual* dt by it to join the freeze (never the simulation).
- `shake` calls `game.camera.shake` when present; otherwise `fxExt(game).shakeOffset` holds a fallback offset.
- `flash`/`fade` draw `fx.px` through `renderer.overlay` (world view, before UI). `fade` resolves after `seconds`
  (with a timer fallback so a hidden tab never hangs `endDay`).
- Particles/text/flies are per map: emits for a map other than `world.current` are dropped locally.

Hitstop is unified with the kernel: `fx.hitstop(ms)` also calls `kernelOf(game).hitstop(ms)`, and a kernel hitstop
freezes fx sims (`fxExt(game).timeScale` = 0 during either).

## Multiplayer seam (`import { fxExt } from '@/engine/fx'`)
World-positioned `emit` / `text` / `itemFly` made on the **authority** (and not flagged `local: true`) are passed to
`fxExt(game).onEmit(fn)` as JSON `FxMirrorMsg` (`{ k: 'emit'|'text'|'fly', …, mapId }`). The net agent sends them
to clients on that map, which call `fxExt(game).applyRemote(msg)` (replayed locally, never re-mirrored, dropped if
the client is on another map). Guests' own calls are local only. Prefer reacting to replicated state where you can.
Also: `fxExt(game).onFlyArrive((playerId, sprite) => …)` (HUD bump), `.stats`, `.setQuality('auto'|'low'|'high')`.
Debug command: `fx <preset> [count]` / `fx text <words>` at the local player.

## Verify
```
npx vitest run src/engine/fx
npx vite-node tools/art-preview.ts -- fx. --out .scratch/fx/sheet.png --scale 8 --bg grass --anim
npm run shot -- --page dev/fx/index.html --params "preset=all&t=0.25" --out .scratch/fx/gallery.png
```
Gallery params: `preset=all|a,b`, `t=<s>` (freeze after one emit, deterministic), `night=1`, `season=autumn`,
`scale=<n>`, `cols=<n>`, `low=1`, `labels=0`, `seed=<n>`. Open the PNGs and look.
