# content/quests — QuestDefs

| File | Owner | What |
|---|---|---|
| `starter.ts` | quests agent | the opening chain (`grandmother_letter` … `first_rite`), `posy_first_tea`, three early favours |
| `main.ts` | storydata | the main line after `first_rite`: 23 quests in six acts, through all nine lanterns to `light_kept` |
| `storylines.ts` | storydata | the five village storylines from cast.md Part II as chains (School, Bell, Ledger, Ferry, Mist Sister) |
| `villagers.ts` | storydata | per-villager quests: Ottilie's keepsakes, Wenna's lantern, the ropeway sack, relic hunts … |
| `favours.ts` | storydata | tutorials as favours, fishing dares, delving errands, year-1 festival preparations |

Engine, objective types and lifecycle: src/systems/quests/README.md. Act table, quest graph, flags: docs/design/story.md.

## Conventions
- Chain with `next` for immediate follow-ups; use `start` (`{ quest: { id, state: 'done' } }` + season/hearts/flag)
  when a step should wait for a season or a friendship. Every quest must be reachable from the starter chain.
- Only objective mechanics that exist: `talk`, `reach` (map + spot from the built maps), `deliver`, `collect`, `craft`,
  `catch`, `flag`, and `event` on standard events (`rite:relit`, `festival:start`, `floor:reached`, `crop:planted`,
  `forage:picked`, `node:broken`, `critter:caught` …).
- Story tokens come from rewards of the quest before the one that consumes them (a quest cannot hand out an item
  mid-way). Tokens live in src/content/items/story_keys.ts.
- Flags set here are `story.*` and must be listed in docs/design/story.md §8 (tested).
- Descriptions are in the giver's voice: short lines, concrete nouns (GDD §16).

## Verify
```
npx vitest run tests/content/story.test.ts       # refs, acyclic `next`, reachability, flags declared, spots exist
```
