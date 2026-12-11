# systems/farming — soil, crops, paddies, flume irrigation, scare-chimes

System id `farming` (deps: `players`). Implements `FarmingApi` (src/core/apis.ts, extended in `types.ts`).
Rules come from docs/design/economy.md; the pure model is `growth.ts` (unit-tested against the crop data).

## State (all world JSON - nothing module-level)
| Where | Shape | Notes |
|---|---|---|
| tile layer `soil` | `{ tilled: true, watered?, fert?, idle? }` | `fert` = fertilizer item id until harvest |
| object `crop` (src/content/objects/farming.ts) | `CropState { crop, days, need?, wd?, picked?, regrow?, dead?, n?, qs?, grace?, planted?, by? }` | one generic object, tag `anywhere` (paddies too) |
| object behaviour `crop_log` (`farm.mushroom_log`) | same CropState keys inside the log's own state | log crops are planted INTO the log |
| behaviour `flume` objects | `{ flowing, open? }` | `flowing` drives `flow.<mask>`; gates closed = frame `16+mask` |
| per-player store `farming.player` | `{ water: number \| null }` | kettle-can water left (null = full) |
`game.__farm` holds only local caches (revisions, flood cache, pitch ladder) - one per game.

## Rules in one screen
- **Hoe** (`onTool('hoe')`, area = `CHARGE_AREAS` of src/content/items/tools.ts: [across, along] from the target in the
  facing direction): tills `tillable` terrain; clears withered crops; digs up unsprouted seeds (seed returned);
  a CHARGED swing (charge ≥ 1, copper hoe+) on tilled empty soil next to open water / a paddy / a flume **cuts a
  paddy** (terrain `paddy`, ARCHITECTURE §12); a plain swing there only hints how (rate-limited toast).
  Rain waters fresh soil at once. Neglected soil (empty, dry, unfertilized) reverts after 3 nights (50 %/night).
- **Kettle-can**: 1 water per dry tile (wet soil costs none), capacity `tool.capacity`; refill on open water, paddies, `props.waterSource` objects.
- **Seeds** (`onItem(plants)`): field/trellis/bush in tilled soil, `paddy` crops on paddy terrain, `log` spawn into an
  empty mushroom log. Season checked (off-season toast names the poetic seasons: "won't take in Highsun. Sow it in
  Mistbloom.") (bushes any season, glasshouse any crop; `glasshouse_only` needs a glasshouse:
  map id containing `glasshouse` or a zone `glasshouse`). Emits `crop:planted`.
- **Fertilizer** (`category: 'fertilizer'`, `effect` quality/speed/retain/mist) goes on tilled soil until harvest.
- **Night** (`day:end`, priority -20, every loaded map): `growNight` - +1 day if in season (or glasshouse / lantern
  grace), water need met (`daily` = watered, `flooded` = paddy area fed or rain, `none`), `needs_light` lit; mist > 0:
  +1 extra day with p = mist×0.5 on mist days (mist weather, Mist Tonic, or a roll of zone `mist`×0.5); mist < 0: |mist|
  chance of no growth; speed tonic shortens the schedule. Day 28: annuals whose seasons exclude the next season die,
  unless lantern-lit (7 nights of grace). Bushes mature any season, ripen/regrow only in their seasons (dormant frame).
  Then soil dries (Dew Moss: `retain` chance to stay wet).
- **Morning** (`day:start`): rain/storm waters outdoor soil; flume networks recompute + irrigate; crows (30 %/map when
  ≥ 4 fresh seeds, take 1-3 not protected by a scare-chime / pest protector); rare dew luck (+1 day to one crop).
- **Flumes**: 4-connected `behavior: 'flume'` objects (segment/gate/drip/sluice). Sources: a segment orthogonally next
  to open water or a `props.waterSource` object (well, `farm.spring`). Closed gates stop the water. Recomputed by a
  flood fill when a flume/source/terrain/gate changes (next `simulate`), never per frame; flowing segments water the
  adjacent tilled soil immediately and every morning; drip heads water their (2·reach+1)² square. Paddy areas
  touching open water or a flowing flume/sluice are flooded.
- **Harvest**: interact (hand crops) or sickle (`harvest: 'sickle'`, sweeps 3 wide, charge = area). Yield min..max
  (+extra), quality = `rollQuality` (Farming level via `skills`, fertilizer steps, mist×0.5 on mist days, ducks on
  paddies ×0.5, +3 % fine for perfect watering). Regrowers show the `picked` frame. Gives items to `ctx.player`,
  `fx.itemFly`, pitch ladder `harvest.pop.0..7` (harvests ≤ 1.1 s apart), sparkle + quality text, `crop:harvested`,
  `skill:xp` (farming; tea leaves also teacraft).

## API (`game.systems.get('farming')`)
```ts
const f = game.systems.get('farming');
f.water(mapId, tx, ty); f.isTilled(...); f.isWatered(...);   // contract (isWatered also true on a flooded paddy)
f.till(mapId, tx, ty);                                        // authority
f.cropAt(mapId, tx, ty)   // { crop, name, kind, stage, ripe, dead, dormant, daysLeft, watered, flooded, ... } | null
f.soilInfo(mapId, tx, ty) // { tilled, watered, paddy, flooded, fert, crop } | null   (tooltips)
f.addPestProtector((mapId, tx, ty) => duckNear ? 1 : 0);      // ranching: ducks keep crows off + paddy quality bonus
f.pestProtection(mapId, tx, ty); f.isFlowing(...); f.isFlooded(...); f.recompute(mapId); f.growAll(mapId, n)
```
Pure helpers are re-exported from `index.ts` (`growNight`, `rollQuality`, `daysForStage`, `frameLayout` ...).

## Map authors
- Zone `farming.soil[.anything]` with props `{ watered?: true, fert?: '<item id>' }` pre-tills its tillable tiles the
  first time the map is built (not from a save). Builder-placed `crop` objects always get soil under them.
- Place sample crops with `m.object('crop', tx, ty, { crop: 'cabbage', days: daysForStage(def, k) })`; logs:
  `m.object('farm.mushroom_log', x, y, { crop: 'cedar_cap', days })`. `farm.spring` = a water source for flumes.
- Zone props `mist: 0..1` make upper terraces count as misty for mist-loving crops now and then.

## Drawing
Draw hook (order -50, layer `ground`): dual-grid `soil.tilled` with `soil.tilled.wet` over the watered corners,
`soil.paddy_bund` around paddy terrain, `soil.fert.*` speckles; tile flags cached per map revision. Crops draw
`crop.<id>` frames from `meta.crop` (row `wet` on watered soil, `crop._dead` when withered), squash via `fx.popScale`.
Hover card (HUD `farming.card`): crop name + days to ripe (Farming ≥ 1 or no skills system), soil/paddy state,
fertilizer, kettle-can water - follows the aim target, so it works on touch and pad.

## Verify
```
npx vitest run src/systems/farming          # growth timelines vs data, watering (rain/flume/drip/gate), paddies,
                                            # regrowth, seasons/dormancy/grace, quality, crows, 2 players, save/reload
npm run shot -- --params "map=dev.farm&spot=flumes&time=1000&freeze=1" --out .scratch/farming/flumes.png
?scenario=farm-plot | farm-harvest | farm-irrigation | farm-paddy      (tools/scenario/farm-*.ts)
```
Debug: `farm grow [n] | ripe | water | dry | till x y w h | net | info x y` (current map).
