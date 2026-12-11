# systems/fishing — the tension line, fish traps, almanac feed

System id `fishing` (deps `players`). GDD §8, data spec `docs/design/wilds.md` §2, xp `docs/design/crafting.md` §9.

## How a cast plays
1. **Cast** — hold USE with a rod: the players controller charges (0.5 s/level, rod `tool.charge` levels), a power
   meter shows beside the angler and a ring marks where the float will land. Release → `player.use` →
   `world.onTool('fishing_rod')` (authority, `session.ts#cast`): lands on the farthest water tile in range
   (`castTiles(charge, tier)`), takes one bait from the rod, **rolls the catch now** (`tables.ts#rollCatch`) and a
   bite delay. The angler is posed `hold` (`players.setPose`) and locked (`lock('fishing')`) on their own client.
2. **Wait** — float bobs, ripples, a fish shadow circles (bigger/darker = rarer); **nibbles** are fake dips. USE /
   cancel / moving reels in (`fishing.reel`). Hooking early spooks it (bait lost).
3. **Bite** — sharp dip, splash, rumble, "!" over the head. USE within the window (`hookWindow`, +1 s with a Bell
   Float) → `fishing.hook`. Junk lands at once; a fish starts the fight. Too slow → bait gone.
4. **The tension line** (`tension.ts`, deterministic 60 Hz, run on the angler's client, `local.ts`). One button:
   HOLD reels. The fish alternates RESTS and SURGES, each surge TELEGRAPHED (`tell` phase: glyph turns amber + "!",
   float twitches). The arc around the angler: slack zone · safe band · strain zone, tension bead, the amber reel
   (progress) arc, the fish glyph (blue rest / amber tell / red surge) and its stamina bar.
   - hold during rests → progress; hold into a surge → strain → **snap**; never hold → slack → **slip**;
   - ease off during surges (the fish takes line) or feather; every press jolts the line (mashing is punished);
   - working the fish in the band tires it: weaker surges, faster reel. Never leaving the band = **Perfect**.
   - patterns: steady · darter (sudden short spikes) · diver (holding during rests creeps tension up) · leaper (surge
     ends in a LEAP: tap to "bow" or lose line) · bulldog (long heavy surges, slow tension) · phantom (faint tells).
   On touch: hold anywhere on the right half (or the Use button). Esc / B gives up.
5. **Catch** — the client sends `fishing.finish { seq, toggles, steps }` (hold-toggle step indices). The authority
   **replays** the fight with its own seed and trusts only its result (+ a timing sanity check), then gives the fish
   to `ctx.player` with size (cm, skill-weighted) and quality, emits `fish:caught` + `skill:xp` (`catch`, ×1.25 if
   perfect), updates records, wears tackle, maybe snags treasure. The fish arcs into the angler's hands, is held
   overhead, and a card shows name · size · quality · New!/Record!/Perfect. Legendaries: once per save, title card.

## Stores (all replicated; mutate on the authority only)
| id | kind | shape |
|---|---|---|
| `fishing.line` | per-player, public, not saved | `LineState` (phase, seq, bobber, rolled catch, fight spec, result) |
| `fishing.records` | per-player, public, saved | `{ caught, best (cm), first (dayIndex), perfect, junk, traps }` |
| `fishing.world` | shared, saved | `{ legends: {id: {by, day}}, contest }` |

## API (`game.systems.get('fishing')`)
```ts
const f = game.systems.get('fishing');
f.rollCatch(player, mapId, tx, ty, { noJunk: true });      // koi ponds: { kind:'fish'|'junk'|'none', id }
const c = f.startContest({ minutes: 120, scoring: 'size', maps: ['mirror_tarn'] }); c.scores(); c.end();
f.records(player)?.best.tarn_perch;  f.legends();  f.whereWhen('veilfin');  f.isFishing(p);  f.waterAt(map, tx, ty);
```
Actions: `fishing.hook {seq}`, `fishing.reel {seq}`, `fishing.finish {seq, toggles, steps}`, `fishing.attach {from}`,
`fishing.detach {what:'bait'|'tackle', index?}`. Signal `fishing.rodScreen` opens the gear screen `fishing.rod`.

## Gear
Rod stack `meta.bait = {id, qty}` (one per cast), `meta.tackle = [{id, uses}]` (20 catches; Fishing 8 halves wear).
Tackle slots = max(`tool.capacity`, 1 from copper up). Using bait/tackle anywhere ties it on (bait on a trap baits
the trap). Interact with a rod in hand on empty ground → gear screen. Effects (wilds.md §2.4): `bait.*` weights and
waits in `tables.ts`; `tackle.*` → `quality.ts#fightMods` (band, slack grace, strain tolerance, telegraph time,
surge strength, rest length, quality bump). Skill/rod/`calm` buff/Line Singer widen the band and slow tension.

## Tuning (fix-depths, QF-02/03)
One table, `tension.ts#TUNING`: difficulty scaling (band, snap, slack, telegraph, strain, reel, per-pattern weight)
and **skill scaling** `TUNING.skill` (read by `quality.ts#fightMods`, balance.md §7.2.1): band × (1 + 0.045·lv +
0.04·tier), tension rise × max(0.5, 1 − 0.03·lv), surge telegraph lead + 0.012·lv s (+0.06 at 9), reel × (1 + 0.07·tier
+ 0.01·lv). Bands held by tests/qa/depths/fishing.test.ts: easy ≥ 90 % novice, hard (55–75) 30–60 % mid angler,
legends 10–30 % expert + tackle. Xp = `FishDef.xp` × 2 fine+ × 5 legendary (`catchXp`). Gentle on-ramp: a player with
fewer than `GENTLE_CATCHES` (3) fish landed only gets easy bites (`CatchContext.gentle`, ≤ `EASY_FISH` 25) and the
fight itself is capped at 25. Iterate with `.scratch`-style scripts mutating `TUNING`; never mutate it at runtime.

## Fish traps (behaviour `fish_trap`, object `craft.fish_trap`)
Placed on water with walkable land beside it (`trapSpotOk`). Bait it with any bait. Each 'day:end' an empty trap rolls
`TRAP_TABLE` for its water (baited or Trapper perk = always a catch, else 50 % junk). Interact: collect (+3 xp).
Frames: 0 empty · 1 baited · 2 catch. The ObjectDef carries the world's `on_water` tag (water beside land); the old
`water` shim only runs for defs without either tag. Perks/levels come through `skills.modifier` (Helpers.mod).

## Conventions
- Water kind = `TerrainDef.water` (paddy is ground with `water:'paddy'`); `depths.cave_pool` markers make nearby
  water `cave`. Maps match `FishDef.maps` by id prefix (`depths:14` → `depths`) or by `MapDef.region`.
- Cosmetics react to `fishing.line` changes on every client (`local: true` fx/sfx).

## Verify
```
npx vitest run src/systems/fishing        # tension sim (determinism, winnable/never trivial per pattern), tables with
                                          # real FishDefs, bait/junk/traps, size/quality/xp, cast→catch, replay checks,
                                          # two anglers, gear, traps overnight, contest, legends
npm run shot -- --params "scenario=fish-phase&seed=1&at=fight" --ready "window.__scenarioDone === true"
   # at = charge|wait|bite|tell|surge|fight|leap|catch|snap|junk, pool = river|lake|deep|pond|spring|cave|paddy|pond_n|pond_w
npm run shot -- --params "scenario=fish-trap&seed=1" --ready "window.__scenarioDone === true"
```
Debug: `fish bot on|off`, `fish bite`, `fish force <id>`, `fish freeze on|off`, `fish roll`, `fish cast [charge]`,
`fish state`, `fish legends [reset]`. Test map: `?map=dev.pond&spot=pond`.

## Not done
Ice fishing through a cut hole (winter water is not drawn frozen; nothing to cut). Remote anglers see a generic
fight rhythm, not the owner's live tension.
