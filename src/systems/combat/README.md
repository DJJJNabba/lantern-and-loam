# systems/combat — light action combat for the Hollow Stair

System id `combat` (deps `players`). Owner: combat. Spec: docs/design/depths.md §4–6, §10; numbers from
`@/content/monsters/_combat` (`COMBAT`, `damageDealt`, `damageTaken`). Art: `src/art/combat` (fx + placeholder blobs);
monster sheets `monster.<id>` (anims `idle move windup attack hurt die` + boss attack/tell names) are used when baked.

## Public API (`game.systems.get('combat')`, guard with `game.systems.has('combat')`)
```ts
const combat = game.systems.get('combat');
combat.spawn('dev.arena', 'stone_crab', x, y);             // (authority) any MonsterDef on ANY map; bosses: { echo? }
combat.populate('depths:12', { floor: 12, points });       // (authority) fill a floor once (see "Depths seam")
combat.setAutoPopulate(false);                             // depths calls populate itself
const off = combat.onPlayerDown(({ player, mapId, by }) => { /* defeat → Lodge */ });   // (authority)
combat.hurtPlayer(p, 12, { x, y, kind: 'hazard' });       // defense, i-frames, dodge, thorns, last_ember, knockback
combat.applyStatus(p, 'burn' | 'slow' | 'blind' | 'drowsy', seconds, value?);
combat.monsters(mapId); combat.effects(p) /* Set of gear effect ids */; combat.combatLevel(p); combat.setGodmode(pid, on);
```
Events (declared in `types.ts`): `combat:bossDefeated {boss, mapId, x, y, echo, players}`, `combat:floorCleared
{mapId, x, y}` (last regular died: roll the 50 % stairs there), `combat:playerDown {player, mapId, by}`; standard
`monster:slain` and `skill:xp {skill:'combat'}` for EVERY player who hit the monster (shared kills).

## Depths seam (implemented)
- **Population**: `combat.populate(mapId, {floor?, biome?, points?, budget?, force?})`. Floor from `depths:<n>`. Points =
  `opts.points` → `depths.spawnPoints(mapId)` (if the `depths` system exposes it; `{x,y}` px or `{tx,ty}` tiles) →
  random free tiles ≥ 80 px from spots named from/entry/ladder/start/up and from stairs objects. Budget =
  `biome.gen.monsters` + 1 per 2 floors into the biome; weights from `MonsterDef.spawn`. Floors 5/15/25… (waypoints): no
  regulars. Floors 10/20/…/60: only the boss, at `depths.spawnPoints(mapId,'boss')[0]` → spot `boss`/`arena` → centre.
- **Auto**: every `depths:<n>` map is populated 0.3 s after `map:loaded` unless already populated (idempotent per map
  instance; session store `combat.session.floors`). `setAutoPopulate(false)` to drive it yourself.
- **Respawn**: a thinned floor (alive < ½ budget, players present) gets one new monster per 60 s, ≤ budget/2 times.
- **Boss**: `combat:bossDefeated` after the flag `BOSS_SCRIPTS[id].flag` is set (first win only). If object
  `depths.boss_chest` and behaviour `depths_chest` exist the chest is placed (state `{boss}`), else the boss drops are
  rolled on the floor. Later visits spawn an **echo** (60 % hp, 80 % damage, half xp, no unique drops, no chest).
- **Defeat**: health reaching 0 calls `onPlayerDown` handlers (else the player staggers back up at 50 %).

## Player side (local client + authority)
- The players controller owns the swing state machine; combat shapes its swing object for weapons (family timing,
  blade 3-hit combo 0.45/0.45/0.6 s, mallet hold-to-charge 0.8 s, hides the generic icon) and draws the weapon from
  the icon's `meta.grip` + an 8-way crescent (`fx.combat.arc.<family>.<r|d>`). At impact the client sends
  **`combat.swing {ang, combo, charge, x, y, item}`**; the authority validates (held stack, speed gate = 55 % of the
  previous period, position within 28 px, aim within 100° of facing), tests shapes (blade 120° ≤3 targets, staff 36°
  thrust + 12 px tip splash, sickle 200° all, mallet slam circle 16(+10 charge) px, tools/fists 100°/80° one target),
  line of sight (walls block), then `rollHit`: raw ∈ damage, ×(1+0.1·attack+0.03·combatLvl), crit (weapon +1 %/luck
  +1 %/crit stat, counter_step forces), −defense (mallets ignore half, also of `armorFront`), back ×`backVulnerable`.
- Knockback = weapon px × (1 − weight), blade finisher ×1.5, charge ×1.5; 0.25 s hit-stun (not bosses); hit-stop
  30–80 ms + screen kick on the swinger (predicted locally, confirmed by the `hitfx` signal); damage numbers (crit
  amber), mini health pips for 5 s, pitched `combat.hit`/`combat.crit`.
- **Dodge-step**: double-tap a direction (kbm/pad) or the touch button left of Use. 48 px / 0.18 s (dodge_light ×1.25,
  free), 0.5 s cooldown, 1 energy; `combat.dodge` gives 0.14 s (+60 ms latency grace) of authority i-frames.
- **Hurt**: `max(ceil(0.2·dmg), dmg − defense)`, 0.8 s i-frames (blinking), 24 px knockback applied by the owning client,
  red edge flash, heartbeat vignette at ≤ 25 % health. Gear effects done here: glow (as a light for AI), mistsight
  (lurchers), vent_ward (boss vents), last_ember, thorns, sure_foot, dodge_light, quiet_step, regen, counter_step,
  jar_sense. Node/delving effects (stair_sense, ore_luck, gem_finder, relic_nose, warden_favor) are NOT combat's.
- Statuses: `slow` (speed buff source `combat.slow`), `burn` 2 HP/s, `blind` (tunnel overlay), `drowsy` (no dodge,
  ×0.7). Mirrored in the public per-player store `combat.status`.

## Monsters (`entity kind 'monster'`, authority simulate, 10 Hz motion, data patches)
`data`: `m` def id, `hp/mhp`, `st` state, `sq` state seq, `hs/ld/lc` hit seq/last damage/crit, telegraph `mk`
(circle|ring|ripple|line|cone|arc|fan) `tx ty ang mr arc wu mq`, bosses `boss ph atk echo dm`. Guests animate purely
from these. Archetypes (`ai-basic.ts`, `ai-special.ts`): wander, chase, hop, ranged, burrow, swoop, charge, haunt —
every damaging step is `windup` (≥ telegraph, ≥ 0.35 s, marker + "!" tell + pulse) → `attack` → `recover`.
Targeting: last hitter for 4 s (threat), else nearest within aggro (quiet_step ×0.6) with line of sight; leash
max(180, aggro × 2.5) from home. Steering: separation + A* path-following when the straight line is blocked; fliers
ignore water/rocks, haunts drift through walls. Projectiles `combat.proj` and hazard zones `combat.zone` are entities.
Bosses (`boss.ts`): dormant → intro (letterbox, pan, banner) → three `BOSS_SCRIPTS` attacks with their windup/active/
recover/cooldown → phase 2 at `phaseAt` → victory (slow-mo, bloom, banner) or the Dream's calm.

**Biome pressure** (fix-depths, QD-09; `monster.ts#pressureOf`, data in `BiomeDef.gen`, neutral elsewhere and on
boss floors — bosses and their adds are tuned set pieces): `aggroMult` × aggro radius · `pack` px: a monster that
spots you rallies idle neighbours it can see (`rally`) · `noise` px: a rock breaking (`node:broken`) is heard through
walls and idle monsters come to look (`hear`) · `tempo`: cooldowns between attacks drain faster · `stun` (poise):
× the 0.25 s hit-stun and knockback × (0.5 + 0.5·stun) · `bite` × damage. Telegraphs are never shortened.
QD-18: a ground monster never spawns on a blocked tile and never ends a step inside a wall (`keepOutOfWalls`).
Readability: in dark biomes (`gen.darkness ≥ 0.45`) monsters get a faint unlit rim (`rimOf`; `rt.client.rim = false`
turns it off); damage numbers lift above a live telegraph. Guide hints already hide while hostiles are near (guide).

## Debug + dev
Commands: `monster <id> [n] [awake]` (also `spawn <monsterId> [n]`, wrapping devtools' spawn), `boss <id> [echo|fresh]`,
`godmode [on|off]`, `foes`, `killall`. Map `dev.arena` (spots `centre boss west jars east`). Scenarios:
`combat-swing` (w, foe, n, face, dist, at, charge, combo), `combat-telegraph` (foe, k), `combat-boss` (boss, phase, atk,
k, intro=1, win=1). `dev.ts` exposes `window.__combatDev.{freeze, step, until}` for frame sequences.

## Verify
```
npx vitest run src/systems/combat        # 33 tests: pressure + walls, TTK bands per biome, formulas, swings/walls/speed gate, i-frames,
                                         # dodge, gear, 8 archetypes telegraph-before-damage, 6 bosses + phases, drops,
                                         # two-player threat + shared credit, population
npm run shot -- --params "scenario=combat-swing&seed=1&w=cooper_mallet&charge=0.9&face=right" --ready "window.__scenarioDone === true" --wait 0 --out .scratch/combat/x.png
npm run shot -- --params "scenario=combat-boss&seed=1&boss=old_kilnback&atk=stomp_quake" --ready "window.__scenarioDone === true" --wait 0 --out .scratch/combat/b.png
```
