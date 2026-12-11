# systems/ranching — farm animals

System id `ranching` (deps building, farming, shops, world-basics, players — all optional except building for homes).
Owner: ranching agent. Data: `content/animals/livestock.ts`, products/feed `content/items/farm_animal.ts`, economy §6.

## Model (pure, `model.ts`)
- One shared store `ranching`: `animals {aid: AnimalRec}`, `troughs`, `water`, `floor` (laid products), `hatch`.
  `AnimalRec = { id, species, name, home (bid), bought, age, affection 0..1000, petted, handFed, outMin, out, since,
  ready, mood, last, produced }`. Daily care is **per animal**, shared by every co-op player.
- **Nightly** (authority, `day:end` priority −5, whether or not any map is loaded): grazed (≥120 min out) → no feed
  needed, else eat 1 `def.feed` from the home's troughs; affection: petted +15 / not petted −(10 − aff/200), fed +6 /
  hungry −20, grazed +8, water trough +3, night shut outside −25 (rain while out −3/h live); age +1; the night it is
  grown (`matureDays`) and every `productDays` after, if fed: a product. **Deluxe** = aff/1000 × 0.5 once aff ≥ 400;
  quality rolls rise with affection (radiant needs ≥ 900). Pail/shears animals hold `ready` until collected.
- Moods (`baby adoring happy content lonely hungry cold`) with warm one-liners; sale value 30–80 % of price.

## In the world
- **Buying**: `Animals` tab on Bram's `pasture` shop (or screen `ranch.market` at his counter without shops): species
  (bees excluded — hives are machines), name (or roll one), home with free capacity → `ranch.buy`.
- **Homes** come from the building system: coop/big coop (hens, ducks, rabbits), barn (goats, cows), koi pond (koi),
  silkhouse (moth trays). Capacity = BuildingDef.capacity.
- **Entities** (kind `animal`, `netMove: 'authority'`, not persistent): spawned from the store on loaded maps only —
  inside `int.<template>:<bid>` at `stall.N`, or outdoors at the door front when out. Wander with A* (fences and closed
  gates hold them), sleep in their stall from 20:00, hens peck, ducks waddle to water and paddle (ripples), goats hop,
  cows graze slowly, rabbits loaf. Sheets `animal.<sp>` / `animal.<sp>.baby` (anims idle/walk/eat/sleep/happy,
  `<anim>.<dir>`); a texel stand-in body draws while a sheet is missing. Koi swim in the pond object, moths flutter
  over silkhouse trays (cosmetic draw hook).
- **Hatch**: interact the coop/barn bottom-row tile two tiles from the door → open/close (drawn). Fair days (not
  winter/rain/storm/snow) 08:00–17:00 grazers trickle out; from 17:30 they walk home through the open hatch (forced at
  19:30); a hatch closed on them = a cold night.
- **Interact** an animal: pet once a day (hearts fx, voice, `ranch.pet`), again → the **card** (`ranch.card`: portrait,
  rename, age, five affection knots, mood line, care, product timer, sell with a second tap, ◀ ▶ through housemates).
  Holding its feed → hand-feed. **Use** `pail` / `shears` → milk / wool. Eggs, duck down, cocoons appear as
  `ranch.product` objects on the nests/trays (store-backed, re-placed whenever the template interior is rebuilt):
  interact to collect. Koi pond: interact = visit (pets all koi) / collect the basket / feed pellets.
- **Troughs**: behaviour `feed_trough` (fill with any `feed` item, 20 each; interior troughs keyed `<bid>#<n>` so
  upgrades keep the feed, yard troughs within 10 tiles of a door also feed that home), `water_trough` (kettle-can;
  rain refills yard troughs). Pond/silkhouse use a 40-unit store fed at the pond / trays.
- Products: `animal:product {player, animal: species, item}` + `skill:xp` farming 5.
- **Ducks** outside protect paddies within 14 tiles of their coop door (`farming.addPestProtector`).

- **Wave 5**: behaviour `nest_box` (holds up to 4 eggs; the coop lays into a nest box in its interior first; interact
  collects) and `incubator` (hen/duck egg in, a free hatchling joins a coop with room after `props.days` nights).
  A rod used on your own koi pond rolls one pond fish a day via `fishing.rollCatch` (no junk). Herder perk
  (`animal.affection`) scales positive nightly affection; the Herd boon (`ranch.deluxe`/`rite.herd`) ×1.5 deluxe.
  Farm-building interiors (`int.coop:<bid>` …) are saved by the world (int.* template instances persist).

## API (`game.systems.get('ranching')`)
```ts
const r = game.systems.get('ranching');
r.animals(); r.animal('a3'); r.animalsIn('b2'); r.feedIn('b2', 'hay'); r.hatchOpen('b2'); r.openCard('a3');
```
Actions: `ranch.buy {species, name?, home?}` · `ranch.sell {aid}` · `ranch.rename {aid, name}`. Signals `ranch.card`,
`ranch.market`. Debug: `ranch list|buy <sp> [n]|feed|pet|grow [n]|love [n]|ready|hatch [close]|out [in]|night`.

## Verify
```
npx vitest run src/systems/ranching     # affection curve, cadence for every species vs economy.md, hunger, capacity,
                                        # troughs + eggs on nests, pail + co-op petting, grazing day, sell/rename/save,
                                        # koi, duck pest protection
npm run shot -- --params "scenario=ranch-day&step=pasture|coop|barn|card|pet|koi" --ready "window.__scenarioDone===true"
npm run shot -- --params "scenario=ranch-buy" ...        # test yard: ?map=dev.ranch (src/content/maps/dev_ranch.ts)
```
Screens: `.scratch/ranching/{pasture,pasture-m,coop,card,card-m,buy,buy-m,pet,koi}.png`.
