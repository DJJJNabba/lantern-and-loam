# content/skills — the six skills

Owner: craftdata. Curves, perks and the **xp-per-action table every system should use**: `docs/design/crafting.md` §9.

- `skills.ts` — `farming`, `foraging`, `fishing`, `delving`, `combat`, `teacraft`; `XP_CURVE` (named export).
- `xp[i]` = total xp to reach level i+1. Levels 1–10 each have `text`; levels 5 and 10 appear twice — a perk choice
  `<skill>.<lvl>a` / `<skill>.<lvl>b` (store the pick; `SkillsApi.hasPerk`).
- `levels[].recipes` are derived from recipe unlocks, so they always match; learn them on level-up.
- `mining` is an alias of `delving` (older wild nodes and gear stat keys use `mining`).
- Award xp with `game.events.emit('skill:xp', { player, skill, amount, source })`.

```ts
const s = game.content.skills.get('teacraft');
s.levels.filter((l) => l.level === 5); // two entries: teacraft.5a (Tea Master), teacraft.5b (Steeper)
```

Verify: `npx vitest run tests/content/craft.test.ts`
