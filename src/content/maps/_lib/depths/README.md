# maps/_lib/depths — the Hollow Stair floor generator

Pure, deterministic floor generation for the template map `depths` (`src/content/maps/depths.ts`, instanced as
`depths:<n>`). Owner: `depths`. Spec: docs/design/depths.md §1, §8–§10; data: `content/biomes/depths.ts` (`gen`),
`content/nodes/depths.ts`, `content/monsters/*`, `content/objects/depths_*.ts`.

## Entry points (`@/content/maps/_lib/depths`)
```ts
planFloor(floor, seed): FloorPlan      // the whole generator: terrain[], objects, spots, zones, lights, decor, meta
buildFloor(m, ctx)                     // MapDef.build: seed = hash(m.rng.next(), floor, ctx.params.descent)
floorOf('depths:12') -> 12; floorMapId(12); biomeOf(n); isBossFloor / isHallFloor / isWaypointFloor / opensVisible
monsterBudget(n), hazardBudget(n), lanternBudget(n), startFloors(lit), floorTitle(n), BOSSES, MAP_W/MAP_H (56×42)
```
`params.descent` missing (previews, a walk-in warp) → the replicated `depths` store's descent seed → 0.

## Pipeline (plan.ts)
1. Region = biome `gen.width × gen.height`, centred in the 56×42 template; outside is solid biome wall.
2. Style (`styles.ts`): `warren` round store-rooms + short tunnels · `gallery` three long east–west galleries with
   wide connectors · `halls` a grid of carved halls, straight 2-wide passages, pillars · `caverns` big rounded caverns
   + narrow glittering veins · `rifts` diagonal rifts with branches and chokepoints · `hollow` round chambers + throats.
3. Special floors (`special.ts`): lantern hall on 5/15/…/55 (ladder + waypoint on its north wall, braziers, no
   monsters, stairs in view); gate halls on 31 (Dolm's Gates) and 51 (the Deep Door); boss floors 10–60 =
   antechamber (ladder, waypoint) → sealable passage `arena.gate` → arena (10 jar ring, 20 black pool + islands,
   30 pillared hall + 6 niches → Dolm's Gates hall, 40 crystal dome + pillar, 50 basalt chamber + corner vents →
   Deep Door hall, 60 round hollow + 9 votives → the Wardens' Bed with the Firstflame plinth).
4. Set pieces (`setpieces.ts`, one every few floors): treasure room, shrine nook (biome inscription), underground
   stream (plank bridges where routes cross, cave fishing markers), collapsed bridge, glow-moss garden (`forage.glow`).
5. Pools (`gen.water`) with a dry rim; open share pushed into `OPEN_BANDS` (40–75 %).
6. `settle`: connect every component (tunnels; planks over water) → wall thickness (vertical wall runs between open
   cells ≥ 3 for cap + 2 face rows, horizontal ≥ 2) → `fatJoin`/`fatConnect` so a 2×2 body passes every junction.
7. Arrival: ladder on a floor cell under a north wall with a free landing; spots `arrive`/`default`/`ladder`.
8. Routes: 2×2-wide lanes from the arrival to every room (`T_ROUTE`): solid objects never sit on them.
9. Dressing + population (`dress.ts`, `populate.ts`): vault lanterns in carved niches (exact `lanternNiches`), chests
   (`chestChance`), nodes by `NodeDef.spawn` weights (veins clustered in wall-side pockets, rare gems in corners,
   jars lining store-rooms, glow-moss, crates, rubble clumps), the hidden stair rock (`state.stairs`), hazards by rule
   (`hazardCount` + 1 per 3 floors), spawn points (`monsters` + 1 per 2 floors) away from the ladder, in packs of up
   to `gen.packSize` (leader + followers 1–2 tiles away); the first pack waits 6–16 steps from the ladder.
10. Landmarks are real objects: `depths.gate_dolm` / `depths.deep_door` (3×1) in a niche cut into the north wall above
   the stairs (30/50) or behind the arrival (31/51) — only where ≥ 3 wall rows stay above it; `depths.firstflame` on
   the plinth on 60. Root Cellars scatter `decor.depths.stalagmite_earth.s/.m` along walls.

## Spots & zones a floor writes
`arrive`, `default`, `ladder`, `stairs` (visible stairs, the hidden rock, or the boss-floor stairs), `waypoint`,
`chest`, `shrine`, `spawn.<i>.<monsterId>`, `boss`, `votive.0..8`, `firstflame`, `hollow.<warden>`, `gates`/`door`.
Zones: `arena`, `arena.gate` / `firstflame.gate` (`{seal: true}`), `lantern_hall`, `forage.glow`, `mist.<i>` (`{mist}`).

## Verify
`npx vitest run src/content/maps/_lib/depths` (200 floors per biome: connectivity with every fixture placed, ladder +
stairs reachable, 2-wide lane, wall thickness, open share, exact budgets, determinism; `DEPTHS_GEN_N=40` for speed).
`npx vite-node tools/map-preview.ts -- depths:23 --spots --out .scratch/depths/p-23.png`.
