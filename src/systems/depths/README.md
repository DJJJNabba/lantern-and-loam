# systems/depths — the Hollow Stair at runtime

System id `depths` (API `game.systems.get('depths')`). Floors are the template map `depths` instanced as
`depths:<n>` (generator: `src/content/maps/_lib/depths`, README there). Spec: docs/design/depths.md (§8 rules, §10).

## What it runs
- **Descents**: the first player below starts one (shared store `depths.descent {id, seed, active}`); every floor is
  built with `params.descent = seed`, so it differs between visits but is identical for everyone inside. Empty floors
  unload after `UNLOAD_GRACE` (90 s) and rebuild exactly as left (store `floors[n]`: broken nodes, opened chests, lit
  lanterns, revealed stairs, boss done). When nobody is below for 3 s the descent ends: floors drop, a new seed rolls.
- **Travel**: `depths.stairs_down` → n+1 (`rite.stone` seals 31+: "The Stair sleeps below. Wake the Stone lantern.");
  `depths.ladder_up` → n−1 beside its stairs, floor 1 → `hollow_stair` (`from.depths` › `mine.mouth` › `stair_arch`),
  else the Lodge, else the farm. Interacting with a door warp into `depths:*` (the mine mouth) or the Lodge's
  `depths.lantern_rack` opens the **Descend to…** picker once a waypoint is lit (else straight to floor 1).
- **Stairs** (§8.1): each broken `depths.rock_*` rolls `stairRockChance + 0.012 × broken` (certain on the generator's
  stair rock, and once < 20 % of rocks remain); monster kills drop them with a chance rising as the floor empties
  (50 % on the last); floors ending 5/9 start with them in view; `stair_sense` chimes a direction every 5 rocks.
- **Bosses** (10…60): arena zone `arena`; the passage `arena.gate` turns to wall while a player is inside with the boss
  alive; victory (monster:slain of the boss, its BOSS_SCRIPTS flag, or `bossDefeated`) unseals, reveals the stairs,
  places `depths.boss_chest`, lights the floor's waypoint. Floor 60: `firstflame.gate` opens on `depths.dream_calmed`.
  **No combat system = peaceful Stair**: no spawns, boss floors open at once.
- **Fixtures**: `waypoint` (light = shared; +20 energy; rest once per descent +15), `waypoint_select`,
  `vault_lantern` (coal / tallow / embershard from hand or bag, free with `warden_favor` ×1.5 radius; 240 game min),
  `depths_chest` (`CHEST_TABLES`; boss = boss drops + 2 rolls; owned-by-all gear rerolled), `depths_hazard`
  (loose ceiling, steam vent / ember crack on a shared 4-beat, drip slick + dream pool slow via a `world.speedAt`
  wrapper, drowsy after 2 s in a dream pool, mist banks drift), `marker` (cave pools; fishing reads `cave_water`).
- **Defeat** (§8.3): 0 health or 0 energy on a Depths floor goes through the Depths, not the farm collapse (the players
  service's `collapse` is wrapped): lantern-glow fade → wake at `int.lodge` (`lodge_bed` › `entry`) with one of
  Garrick's tales, 50 % health/energy, up to 5 random stacks of items found THIS descent lost (`computeLoss`; never
  weapons/gear/charms/tools/relics/boss drops; no chimes), +60 min (solo only). Co-op: a partner on the floor can hold
  Interact 3 s within 24 px to revive (25 %); otherwise after 25 s, or when nobody is left standing.
- **Light & mood** (client): each player carries a light (44 px; hand lantern / `glow` gear up to its value), the
  biome's ambient + fog via `atmosphere.override` while below, biome music, floor card ("Root Cellars" / "Floor 3").
- **HUD**: plaque top-centre (biome icon `ui.icon.depths.<biome>` or a drawn diamond + floor). Health shows through
  the menu energy widget on `depths*` maps.

- **Wave 5**: carried light = 68 px bare (`CARRIED_BASE`), a lantern / `glow` gear value × 1.6 (hand lantern 128 px);
  biome ambient lifted to `0.18 + 0.85 × ambient` per channel so rooms read; vignette 0.3. Glow-moss gardens
  (`forage.glow` zones) get 2–3 glowing pickups (glimmerfern, dewcap) the first time a floor is built in a descent.
  Behaviour `depths_landmark` (ObjectDefs `depths.gate_dolm` / `depths.deep_door` = gates open by `props.flag`;
  `depths.firstflame` on floor 60 gives the `firstflame` key item once, after `depths.dream_calmed`). Defeat uses the
  players service's `onCollapse` hook when present. Skills: `stairs.reveal`, `stairs.guarantee_half`,
  `defeat.stacks_lost`. Wake spot `lodge_bed` exists in `int.lodge`.
- **Final wave (fix-depths)**: the generator now places the real landmark objects (Dolm's Gates over the stairs on 30 and
  behind you on 31, the Deep Door on 50/51, the Firstflame on its plinth on 60), so they open by their flags.
  The way down (QD-10, `light.ts`): revealed stairs stand in a soft breathing column of pale light, sparkle now and
  then, and the first time you come near them on a floor a "The way down!" toast shows (once per floor per descent).
  Belt lantern (QD-13, `util.ts#carriedLight`): holding the hand lantern = 128 px; holding a weapon with the lantern in
  the bag = the lantern on the belt, half its extra light (98 px); a `glow` item in a gear slot (charm) = the full
  radius. The hand lantern has no `gear` slot in its ItemDef, so the "equip it as a charm" route needs data.

## API (`DepthsApi`)
```ts
const d = game.systems.has('depths') ? game.systems.get('depths') : null;
d?.floorOf(player)               // 0 outside        d?.floorOfMap('depths:12') -> 12
d?.spawnPoints(mapId)            // [{ tx, ty, monster, boss? }] still alive this descent
d?.isSafe(mapId, x, y)           // inside a relit vault lantern circle (haunt / meltsNearLight / Unlit Keeper)
d?.noteDeath(mapId, x, y)        // (authority) call right before emitting 'monster:slain' -> stairs drop there
d?.revealStairs(mapId, tx?, ty?) d?.bossDefeated(mapId)   d?.defeat(player)   d?.enter(player, floor)
d?.litWaypoints()  d?.deepest()  d?.mistBanks(mapId)       // [{x, y, r}] for fog-swimming monsters
```
Events (authority): `'depths:floor' {mapId, floor, biome, spawns, boss}` (floor built or rebuilt — spawn here),
`'depths:stairs'`, `'depths:waypoint'`, `'depths:defeat' {player, floor, lost}`, `'depths:descent'`, plus the standard
`'floor:reached' {player, floor}` on every arrival. Conditions: `depths.floor_at_least` (player's current floor),
`depths.deepest_at_least` (shared). Actions: `depths.enter {floor}`, `depths.revive {target}`.
Stores: shared `depths` (waypoints, deepest, descent, floors, passed, downed); per-player private `depths.run`
(descent, found, rested, deepest).

## Seam with `combat` (wired, both directions)
- **We expose**: `spawnPoints(mapId)` (regular points, minus kills this descent) and `spawnPoints(mapId, 'boss')`
  (the `boss` spot) - combat's auto-populate reads them on every floor build; `isSafe` (lit vault circles),
  `mistBanks`, `'depths:floor'` after each build, `revealStairs`, `bossDefeated`, `noteDeath`, `defeat`.
- **We use**: `combat.onPlayerDown` (registered in `start`; Depths maps → our defeat, elsewhere a 50 % stagger like
  combat's default), `combat.hurtPlayer` for hazard damage (defense, i-frames, knockback), `combat.applyStatus`
  (burn from ember cracks, drowsy from dream pools); events `combat:bossDefeated` (unseal, stairs, waypoint; combat
  places the Warden-sealed chest where the boss fell) and `combat:floorCleared` (50 % stairs where the last fell).
  Without combat: `player.damage` + our own burn/push/drowsy, the collapse wrap, no spawns, boss floors open at once.
- Arena seal: a boss is alive while an entity has `data.m === <bossId>` (or `data.boss`) and `data.hp > 0`. The
  floor plaque hides meanwhile (combat's boss bar owns the top centre).

## Verify
```
npx vitest run src/systems/depths src/content/maps/_lib/depths
npm run shot -- --params "scenario=depths-floor&floor=23" --ready "window.__scenarioDone === true" --out .scratch/depths/g-23.png
npm run shot -- --params "scenario=depths-picker&lit=5,10,15,20" --ready "window.__scenarioDone === true" --out .scratch/depths/picker.png
npm run shot -- --params "scenario=depths-defeat&at=fade" --ready "window.__scenarioDone === true" --out .scratch/depths/defeat.png
```
Debug: `depths <floor> | reveal | light | end | info`.
