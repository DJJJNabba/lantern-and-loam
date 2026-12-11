# src/content/npcs — the 28 villagers

Owner: `cast` (character designer). Bible: `docs/design/cast.md` (personality, voice, arcs, gift tastes, REQUIRED SPOTS).

## What's here
- `<id>.ts` — one file per villager, default-exporting an `NpcDef` (`satisfies NpcDef`). The content loader registers
  them into `content.npcs`. Ids are fixed canon (GDD §11).
- `_util.ts` — helpers (ignored by the loader because of the underscore): `at('H:MM')`, `s(time, map, spot, facing, doing)`,
  `plan(id, when, priority, stops)`, weekday constants, `except(...days)`, weather groups `WET`/`MIST`/`SNOW`, the
  priority ladder `P`, and `OFFSTAGE`.

```ts
import { plan, s, P, WED, WET } from './_util';
plan('rain', WET, P.weather, [
  s('6:00', 'int.teahouse', 'drying.room', 'up', 'tend'),
  s('25:30', 'int.teahouse', 'wren.bed', 'down', 'sleep'), // 01:30 next morning = 1530
]);
```

## Conventions other systems must follow
- **Times** are minutes since midnight, 360..1559 (after midnight = 1440+), per `DAY_END_MIN`. A stop's `time` is when
  the villager *leaves for* that spot.
- **Selection:** highest `priority` whose `when` holds. Ladder: 0 default · 10 season · 20 weekday · 25 season+weekday ·
  30 weather · 35 weather+weekday · 40 special. No two schedules of one villager tie on any day (checked).
- **Festival days are not covered** — the festival system places villagers.
- **`offstage` map** (spot `away`): the villager is absent from the valley — do not spawn/simulate them. Used by `fen`
  (present Tue + Sat only) and `sable` (present on `mist` days only). Their offstage plan has a single stop.
- **`doing`** strings are activity hints (`sleep`, `sit`, `cook`, `light_lanterns`, …; full list in cast.md Appendix A).
  Unknown values should fall back to an idle animation.
- **Spots** are lowercase dotted names; every one used is listed per map in cast.md Appendix B (310 spots). Paired
  seats (`x` / `x.2`) are adjacent places — place them 1 tile apart.
- **`look`** fields are descriptive strings (body uses the schema enum; skin uses `skin1..5`; colours use ART_BIBLE ramp
  names). The rig agent maps them to its vocabulary; `notes` carries silhouette and portrait direction.
- **Gifts** are not filled in (`gifts` omitted) because item ids don't exist yet; each file has a comment block with the
  love/like/dislike/hate tastes in words. Fill `gifts` once items exist.

## Verify
```
npm run typecheck                      # no errors in src/content/npcs
npx tsx .scratch/cast/check.ts         # validates all 28: ids, birthdays, stop counts, time order, maps, spot names,
                                       # simulates every non-festival day × weather: 0 spot collisions, 0 ties, 0 gaps
npx tsx .scratch/cast/check.ts --spots # dump every spot per map (source of cast.md Appendix B)
npx tsx .scratch/cast/check.ts --square # who is in Kettlewick square, hour by hour
```
(`.scratch/` is git-ignored; if it is gone, the checker is easy to rebuild from this description.)
