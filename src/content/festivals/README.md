# content/festivals — FestivalDefs

Owner: `storydata`. `festivals.ts` defines the eight festivals of GDD §11 (ids `first_flush`, `mistblossom_viewing`,
`paddy_splash`, `firefly_vigil`, `harvest_table`, `lanternfall`, `steam_snow_fair`, `long_night_kindling`).

```ts
{ id: 'lanternfall', name: 'Lanternfall', season: 'autumn', day: 28, hours: [960, 1380],   // minutes since midnight
  map: 'kettlewick', description: '…', activities: ['lantern_making', 'ledger_reading', 'lantern_float', 'whose_lantern'],
  shop: 'festival_lanternfall' }                                                               // ShopDefs exist (shops/festivals.ts)
```

## For the festival system
- **Activity ids are the contract.** Rules, scoring, schedule of the day, who stands where (spot names), dialogue
  topics and rewards for each activity: docs/design/story.md §6.
- Venues: `kettlewick` (zones `festival.square`, `festival.first_flush.bushes`, `festival.harvest_table.tables`,
  `festival.mistblossom_viewing`, `festival.firefly_vigil`, `festival.lanternfall` with a `launch` tile,
  `festival.long_night_kindling.steps`), `paddies` (Paddy Splash), `steamrest` (Steam & Snow; ice fishing at
  `mirror_tarn` `ice.hole` if a second venue is possible).
- Please emit `festival:start` / `festival:end` (core events): quests `lanternfall_y1`, `long_night_y1`,
  `school_inspector` and `bell_casting` wait on `festival:start`, and the shops system opens `festival_<id>` on it.
- Year-1 invitations arrive two days ahead (src/content/mail/calendar.ts `invite_<id>`).

## Verify
```
npx vitest run tests/content/story.test.ts      # ids/days match the GDD table, shops exist, venues are built maps
```
