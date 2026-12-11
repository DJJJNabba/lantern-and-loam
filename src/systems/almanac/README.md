# systems/almanac — the Almanac (shared collection log) and Dorian's Archive

System id `almanac` (API `AlmanacApi`, `types.ts`). Owner: skills agent. Files: `data.ts` pages + reward tables ·
`logic.ts` pure maths · `archive.ts` behaviour `display_case`, donation desk, `archive.donate` · `ui-tab.ts` menu tab ·
`ui-goods.ts` Goods page · `ui-pages.ts` Villagers/Bestiary/Lore/Calendar/Records/Archive pages · `ui-screens.ts`
screens `almanac` (standalone), `almanac.read`, `archive.donate`, `archive.case` · `ui-kit.ts` chips/bars/pagers.

## State (ARCHITECTURE §3)
| Store | Kind | Contents |
|---|---|---|
| `almanac` | shared | `goods{id:{n,d,by}}`, `fish{id:{n,max,map,season,t,d}}`, `cooked{id:n}`, `monsters{id:n}`, `lore{id:{by,d}}`, `milestones{'crops:25':day}` |
| `almanac.rec` | per player, public | `c{crops,fish,legendary,forage,cooked,crafted,slain,gifts,talks,lore,rocks,trees,sold,critters,days}`, `deepest` |
| `archive` | shared | `donated{id:{by,d}}`, `sets{id:day}`, `cabinet{count:day}`, `first` |

## What feeds it (authority, priority −50)
`item:gain` (any item on a goods page) · `fish:caught` (record size, first map/season/time) · `forage:picked` ·
`item:crafted` (cook/brew → dishes; craft → records) · `item:shipped` · `monster:slain` · `lore:found` ·
`critter:caught` · `crop:harvested` / `npc:gifted` / `npc:talked` / `node:broken` / `tree:felled` / `item:sold` /
`floor:reached` / `day:start` (records). Emits `almanac:new {player,item,page}`, `almanac:milestone {page,pct}`,
`archive:donated {player,item,set,setDone}`.

## API
```ts
const alm = game.systems.has('almanac') ? game.systems.get('almanac') : null;
alm?.discover(ctx.player, 'item' | 'fish' | 'monster' | 'lore' | 'dish' | 'critter', id, { qty?, size?, map? }); // authority
alm?.has('item', 'radish'); alm?.count('fish', 'pebble_loach'); alm?.completion('fish');   // {found,total,pct}
alm?.archiveProgress();   // {donated,total,relics,relicTotal,minerals,mineralTotal,sets:[{id,name,have,total,done,relics}]}
alm?.isDonated(id); alm?.wanted(id);        // wanted = donatable and not yet in the Archive
alm?.record(player, 'fish');                // lifetime counters ('deepest' too)
alm?.open('bestiary'); alm?.open('goods', { sel: 'pebble_loach' }); alm?.read('letter_grandmother_first'); alm?.openDonate();
```
Conditions: `{ custom: { id: 'archive.count_at_least', args: 10 } }`, `archive.donated` (item id), `archive.set_done`
(set id), `almanac.has` (`{kind,id}`), `almanac.pct_at_least` (`{page,pct}`).
Item tooltips (`menu.addItemInfo`): "Not yet in the Archive" (donatable, missing) / "New to the almanac".

## Goods pages and milestones
Pages (`GOODS_PAGES`): crops (crop, flower, tea leaves), forage, fish, artisan (artisan, tea, animal products),
dishes (cooked with `dish`/`brew`), minerals (`archive.minerals`, gem, mineral), relics (`relic`). Junk never counts.
Crossing 25/50/75/100 % of a page pays `MILESTONE_REWARDS[page][pct]` ONCE (latched in the shared store): a MailDef
`almanac.milestone.<page>.<pct>` from Dorian is defined at runtime and sent with `quests.sendMail` (every player gets
the letter + attachments next morning); without quests the rewards go straight to the finder.

## The Archive (int.archive)
- Behaviour `display_case` (30 cases, state `{set, relic, slot}`): filled when the relic is donated (`state.filled`
  patched, view also reads the store) → the relic's icon stands on the plinth with a warm light; sparkle + chime on
  fill (`onStateChange`, every client). Interact: holding a wanted item → donate it here; otherwise a name-plate card
  (`archive.case`) with the relic name, set, lore line and who gave it.
- Donation desk = Dorian's `furn.desk` (or the tile above spot `desk.front`): interact (or use a donatable item) →
  screen `archive.donate` listing what you carry that the Archive lacks → action `archive.donate {slot}`
  (ctx.player, must be on int.archive; one per item farm-wide — a second player's copy is refused).
- On donation: flag `archive.donated.<id>`, Dorian +40 friendship (npc), first donation ever 100 chimes, set
  completion → `archive.set.<id>` + `ARCHIVE_REWARDS[set]` (chimes, a recipe for every player, an item, lore marked
  found; candidates fall back to existing ids), mineral cabinet 4/8/16 rewards; Dorian thanks the donor (`ui.say`).
- Debug: `archive [give n]`, `archive fill <n>` (relics first, spread across sets), `almanac [fill <page> [n]|lore <id>]`.

## UI
Menu tab `almanac` (order 50) with sub-page chips: Goods (category column with %, 3 filter chips, paged grid of
silhouettes, detail card with records), Villagers (met faces + bonds, season birthdays, Social page button),
Bestiary (name at 1, lore at 10, drops at 50), Lore (by kind, reading view with prev/next), Calendar (season grid,
festivals, birthdays, today ring, tomorrow's weather, coming up), Records (player chips in co-op), Archive (sets +
cabinet). Everything fits 380×161, touch targets ≥ 18 px, no hover-only info.

## Verify
```
npx vitest run src/systems/almanac     # pages/completion, every event type, milestone mail once (+reload), archive 2 players, set reward, reward ids exist
npm run shot -- --params "scenario=almanac-pages&seed=1&page=goods&goods=fish" --ready "window.__scenarioDone === true" --out .scratch/skills/a.png
npm run shot -- --params "scenario=almanac-archive&seed=1[&view=donate|case]" --ready "window.__scenarioDone === true" --out .scratch/skills/hall.png
```
