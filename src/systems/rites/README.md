# systems/rites — the Nine Lanterns (system id `rites`, deps `cutscenes`)

Offerings at each great lantern, shared progress, relighting with the Warden's awakening, the Ninefold Ring, the
Lanterns page, night apparitions, and the boon-flag contract. Data: `RiteDef` in `src/content/rites/*.ts` (ids
`loam leaf stream grove hearth stone herd craft moon`; the canon presentation per Warden is in `wardens.ts`).
`src/content/rites/_sample.ts` (`dev_furrow`, debug builds only, never counted) drives the `dev.rite` map.
`fallback.ts` defines a provisional `loam` RiteDef at init ONLY when content has none (content always wins).
Rite id of an object: `state.rite` > `state.lantern` (map makers' offering stones) > `props.lantern` > `props.rite`.


Co-op reach (fix-coop, QA-COOP-09): `rites.offer` is accepted only within 4 tiles of that lantern's offering stone,
its great lantern or its `location` spot (`@/net/reach`; enforced in co-op sessions, skipped in solo).
## Awakening overrides (fix-story)
`rites.overrideAwakening(rite, sceneIdOrDef | (ctx: AwakenCtx) => def | null)` (local, call at init or `game:ready`)
plays that scene instead of the generic awakening; it must commit `{ do: 'call', id: 'rite.relight', args: { rite } }`
itself (the 150 s authority fallback still lights it). The `scenes` system registers `moon` → `story.finale`.

## State (shared store `rites`, saved + replicated)
`{ rites: { [riteId]: { sets: { [offeringId]: { slots: { [i]: { id, qty, quality, by } }, done? } }, lit?, litDay?, litBy? } } }`
Session store `rites.session` (not saved): awakenings in flight.

## Actions (handlers use `ctx.player`)
| action | args | does |
|---|---|---|
| `rites.offer` | `{ rite, slot, offering?, index? }` | takes the stack in backpack `slot` into the given (or first fitting) open slot: id or tag match, quality ≥ required, only what the slot still needs; latches a set when `need` (N of M, default all) slots are full and grants its `reward`; emits `rite:offered`. Errors: `lit`, `full`, `mismatch`, `bad_args`. |
| `rites.light` | `{ rite, uid? }` | refuses until every set is done and every `requires` rite is lit; then signals the awakening to every player on that map. |
| (committer) `rite.relight` | `{ rite }` | committed by the awakening scene (`cutscenes.commit`); idempotent. Without the cutscenes system / world, or if the watcher leaves, or after 150 s, the authority relights by itself. |

Relighting: `lit`, flags `RiteDef.flag ?? rite.<id>` AND `lantern.<id>` AND the boon flags below, `RiteDef.rewards`
(items to the lighter, money shared), `rite:relit`, mail `rite.<id>.reaction` next morning (generated unless content
defines it; via `quests.sendMail`), a toast for players elsewhere, `cloudgate.open` when 8 real lanterns burn.

## API (`game.systems.get('rites')`)
```ts
rites.lit('loam'); rites.litCount(); rites.progress('loam');  // { done, total } sets
rites.def(id); rites.list(); rites.state(id); rites.complete(id); rites.warden(id);   // WardenInfo (wardens.ts)
await rites.offer({ rite: 'loam', slot: 14 }); await rites.light('loam');
rites.openOffering('loam'); rites.openLanterns(); rites.theatre('loam');               // local UI / cosmetic
```
Console: `rite` (list) · `rite <id> fill | light | reset | status | play` (`play` stages the awakening at the first
great lantern on the map; works for the nine without a RiteDef).

## Objects (behaviours registered here; defs in `src/content/objects/struct_lanterns.ts`)
- `rite_lantern` — rite id = `state.rite` > `props.lantern` > `props.rite`. Dark/lit frame (`props.litFrame`) and
  `ObjectDef.light` only while lit (or as the awakening's theatre shows it). Prompt Offer / Light / Read; interact
  opens the offering screen, lights a complete lantern, or reads its Kindling Song verse once lit.
- `rite_offering` — its own rite id or the nearest great lantern (≤ 6 tiles). Shows `props.dotsSprite` frame = sets done,
  lit frame when complete. Interact opens the offering screen.
- `rite_witness` — Ninefold Ring lantern, lit when its rite is lit; interact opens the Lanterns page.
Map makers: place `struct.lantern_<id>` at the lore spot and a `struct.offering_stone` beside it; add a spot
`boon.<id>` on the same map where the boon is visible (the awakening pans there; otherwise a vignette card).

## Boon flags (the contract — set on relighting; owning systems read them)
| lantern | flags | what the owner should unlock (GDD §4) |
|---|---|---|
| loam | `rite.loam`, `farm.glasshouse` | farm glasshouse restored (year-round growing) |
| leaf | `rite.leaf`, `recipe.tea_shed`, `farm.mist_gentle`, `tea.rare_cultivars` | tea shed blueprint; gentler upper-terrace mist; rare cultivars |
| stream | `rite.stream`, `tarn.ferry` | ferry repaired: Mirror Tarn far shore + island |
| grove | `rite.grove`, `cedarhush.spirit_paths`, `spirit_glade.open` | spirit paths walkable in mist; Spirit Glade |
| hearth | `rite.hearth`, `steamrest.hot`, `steamrest.bathhouse` | hot springs + inn bathhouse |
| stone | `rite.stone`, `depths.lower` | lower Hollow Stair (floors 31–60) unsealed |
| herd | `rite.herd`, `pasture.upper_meadow`, `ranch.silk`, `ranch.deluxe` | upper meadow; silk moths, deluxe breeds |
| craft | `rite.craft`, `kettlewick.night_market` | weekly Night Market |
| moon | `rite.moon`, `mist.silver`, `finale.done` | the finale (needs the 8 others via `requires`) |
| (8 lit) | `cloudgate.open` | Cloudgate Pass warp |
Every lantern also sets `lantern.<id>`. Prefer `rite.<id>`; the extra flags are aliases for readability.

## UI
- Offering screen `rites.offer` (`{ rite }`): Warden silhouette (glows when complete/lit), sets as slot rows (ghost
  icons, `×qty`, `any` for tags, quality pips, partial `2/5`, reward icon with tip), the bag (unwanted items dimmed).
  Tap a bag item = offer where it fits; drag onto a slot = that slot; tap an empty slot = offer a matching bag item.
  Fills glow and chime up a ladder (`rite.offer` → `ui.confirm`), sets ring `rite.set` → `quest.done`.
- Lanterns page: menu tab `lanterns` (when `menu` exists; badge = lanterns ready to light) and screen `rites.lanterns`.
- Item info line "Wanted for the Lantern of …" through `menu.addItemInfo`.

## Verify
```
npx vitest run src/systems/rites
npm run shot -- --params "scenario=rite-offer&seed=1&after=5" --ready "window.__scenarioDone === true" --out .scratch/rites/offer.png [--mobile ... &touch=1]
npm run shot -- --params "scenario=rite-awaken&seed=1&at=19" --ready "window.__scenarioDone === true" --timeout 120000 --out .scratch/rites/awaken.png
npm run shot -- --params "scenario=rite-awaken&seed=1&warden=moon&at=17" ...     # any Warden's scene
npm run shot -- --params "scenario=rite-ring&seed=1&n=5&page=1" --ready "window.__scenarioDone === true" --out .scratch/rites/page.png
```
Sound ids used when they exist (else fallbacks): `rite.open rite.offer rite.set rite.kindle rite.bloom rite.boon
rite.fox rite.bell rite.thump`.
