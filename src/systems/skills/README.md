# systems/skills — the six skills, perks, level/perk/buff effects

System id `skills` (implements `SkillsApi`, extended in `index.ts`). Owner: skills agent.
Files: `logic.ts` pure maths · `effects.ts` modifier keys, contributors, stat bonuses, sale perks ·
`perks-events.ts` effects applied from gameplay events · `ui-tab.ts` Skills tab · `ui-levelup.ts` banner + perk chooser ·
`ui-common.ts` leaf pips, icons.

## State
Per-player store `skills` (PUBLIC, saved): `{ xp: {skill: total}, perks: ['farming.5a'], pending: ['fishing:5'],
fan: {seq, skill, level, recipes} }`. Levels are derived from xp with the SkillDef curve (`content/skills`).

## Feeding xp
Emit `'skill:xp' { player, skill, amount, source }` (authority). Handled at priority 100 (before crafting's unlock
check). `mining` → `delving` (also `tea` → `teacraft`). Junk amounts (≤ 0, NaN) and unknown skills are ignored; xp is
multiplied by `modifier(p, 'xp.<skill>')`. On a level-up: recipes of the level → `crafting.learn`, a perk choice at
5/10 is queued (`pending`), sparkle burst + `level.up` on the player (mirrored), event `'skill:level'`, and the owner's
client shows the banner (rising chime, UI sparkles) then offers the perk chooser (`skills.perk` screen, "Later" ok;
the tab badge + "Choose your path" button stay until chosen). The day summary lists level-ups (`day` reads `level()`).
Action `skills.choosePerk {skill, perk}` (ctx.player; must be pending) → event `'skill:perk'`.

## API
```ts
const sk = game.systems.has('skills') ? game.systems.get('skills') : null;
sk?.level(p, 'farming'); sk?.xp(p, 'mining'); sk?.hasPerk(p, 'farming.5a'); sk?.progress(p, 'fishing'); // {level,into,need,frac,max}
sk?.effectiveLevel(p, 'farming');   // level + buff/gear stat (farming|foraging|fishing|teacraft|mining). Use for NUMBERS only.
sk?.modifier(p, 'energy.hoe');      // generic registry; neutral 1 (mul) or 0 (add/max) when nothing applies
sk?.addModifier('xp.fishing', (p) => festivalToday ? 1.5 : undefined);
sk?.statBonus(p, 'maxHealth');      // Combat 1/3/6/8: +5/+5/+10/+10; 'defense' +3 with Warden's Guard
sk?.grant(p, 'combat', 40, 'boss'); // authority, same as the event
sk?.saleMultiplier(p, itemDef);     // the seller's sale perks for one item (crate + shop counters)
sk?.pendingPerks(p); sk?.open();    // local: perk chooser if pending, else the tab
```
Condition resolver `skill` (real level, alias aware). Debug: `xp <skill> <n> [player]`, `skills`.

## Effects implemented HERE (owners must not duplicate)
- Sale perks via `day.addValueModifier` for the SHIPPER: Tiller crops/flowers ×1.1 · Herder animal products ×1.1 ·
  Crocksmith artisan ×1.25 · Angler fish ×1.15 · Tea Master finished teas ×1.2.
- From events (authority; chances × `modifier('chance')` = luck): Terrace Keeper 10 % second harvest
  (`crop:harvested`) · Gatherer 20 % double forage (`forage:picked`) · Woodsman +25 % wood/hardwood, Foraging 3
  extra tree seed 15 %, Foraging 7 +1 hardwood (`tree:felled`) · Delving 3 ore +1 10 %, Prospector ore +1 25 %,
  Delving 6 coal +1 20 % (`node:broken`).
- Buffs with no other owner: `regen` (+1 energy per point every 10 game min), `glow` (personal light drawn in
  `draw()` for players on the viewed map).

## Hook call sites (wave 5: WIRED unless marked OPEN; `tests/integration/perks.test.ts` probes every perk)
Wired: farming quality (effectiveLevel), flume soil, bush flush/extra leaf, tea mist floor/radiant · resources forage
quality + mist floor, Mist-Reader spawn, Stonebreaker, tapper speed/store, geode chance · crafting furnace speed /
coal-free, wither speed, tea quality bump, quiet level-up recipes (`crafting.learnQuiet`, ONE summary toast) · npc
friendship (calm) · fishing arc/rise/legend/junk/float/wear/trap · combat damage/crit/knockback/last_ember/dodge
energy · depths stairs reveal/half, defeat stacks · ranching affection (Herder) · shops sale perks at counters
(`saleMultiplier`) · Steeper (here, by stretching fresh `food:<brew>` buffs) · engine/players (glue3): tool energy
`energy.<kind>` in `player.use`, `statBonus` in `player.stat` (max health, Warden's Guard defense).

| Owner | Where | Line |
|---|---|---|
| players | `engine/players/actions.ts` `player.use` cost | `const cost = Math.max(0, spec.energy * (1 + u.charge) * skillMod(p, \`energy.${spec.kind}\`) - reduce);` with `skillMod = (p, k) => game.systems.has('skills') ? game.systems.get('skills').modifier(p, k) : 1` |
| players | `engine/players/player.ts` `stat(key)` before `return n` | `if (this.svc.game.systems.has('skills')) n += this.svc.game.systems.get('skills').statBonus(this, key);` |
| farming | `crops.ts` `farmingLevel()` | return `skills.effectiveLevel(p, 'farming')` instead of `level()` (buffs count for quality) |
| farming | soil drying (overnight) | skip drying when `skills.modifier(owner, 'soil.flume_never_dries') > 0` and a flowing flume is adjacent |
| resources | `forage.ts` `pickQuality` | `skillLevel(...)` → `skills.effectiveLevel(player, 'foraging')`; min quality `modifier(p, 'forage.mist_min_quality')` on mist days |
| resources | node swing damage | `hp -= power`; if `skills.modifier(p, 'node.swings') < 0` and node is a rock: break one swing earlier |
| resources/crafting | tappers | days × `modifier(p, 'tapper.speed')`, capacity `modifier(p, 'tapper.store')` |
| crafting | furnace / tea machines | minutes × `modifier(p, 'furnace.speed')` / `modifier(p, 'wither.speed')`; `modifier(p, 'tea.quality_bump')` roll |
| npc | `bonds.ts` add points | `points *= skills.modifier(player, 'friendship')` (calm buff) |
| fishing | minigame | `fish.tension_arc`, `fish.tension_rise`, `fish.slack_grace`, `fish.float_settle`, `fish.junk`, `fish.legendary_bite`, `fish.quality_bump`, `trap.no_junk`, `tackle.wear` |
| combat/delving | damage + rules | `damage.<weapon type>`, `crit.damage`, `knockback.taken`, `last_ember`, `energy.dodge`, `stairs.reveal`, `stairs.guarantee_half`, `furnace.coal_free_every`, `geode.chance`, `gem.sense`, `defeat.stacks_lost` |
| players (buffs) | eating a brewed cup | buff minutes × `modifier(p, 'buff.duration.brew')` (Steeper) |
| farming/tea | bushes | `bush.flush_days`, `bush.extra_leaf`, `tea.radiant_any_mist`, `tea.mist_min_quality`, `energy.pick_tea` (0 at Teacraft 1) |
Full key list with neutral values + meaning: `MODIFIER_KEYS` in `effects.ts`.

## UI
Menu tab `skills` (order 20, badge = pending choices): six rows with icon, level (+buff in green), ten tea-leaf pips
(the next one filling), xp to next, perk knots under leaves 5/10 (I / II chosen, blinking ! pending); detail page with
description, next level (text + faded recipe icons), paths taken, "Choose your path". Fits 380×161; 20 px rows on touch.

## Verify
```
npx vitest run src/systems/skills      # curve thresholds, alias, junk xp, perk gating + save, 2 players, modifiers, sale, Gatherer, regen
npm run shot -- --params "scenario=skills-tab&seed=1" --ready "window.__scenarioDone === true" --out .scratch/skills/tab.png
npm run shot -- --params "scenario=skills-levelup&seed=1[&stage=perk]" --ready "window.__scenarioDone === true" --timeout 60000 --out .scratch/skills/lv.png
```
(add `--mobile` and `touch=1`; use a no-HMR server when other agents are editing, see src/engine/ui/README.md).
