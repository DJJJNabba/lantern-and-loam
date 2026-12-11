# systems/scenes-content — glue for content cutscenes (system id `scenes`, deps `cutscenes`)

The cutscenes system reads every `SceneDef` in the content registry `cutscenes` (src/content/cutscenes/**) itself;
this system only adds what scene writers need on top. Owner: fix-story (originally scenes-b).

## API
| what | use |
|---|---|
| condition `scenes.near {spot, r}` | the local player stands within `r` tiles (default 6) of a named spot on their map |
| condition `scenes.rest {id, days}` | scene `id` unseen, or last committed ≥ `days` (default 7) ago — weekly vignettes |
| committer `npc.talked {npc}` | `{ do: 'call', id: 'npc.talked', args: { npc } }` emits `npc:talked` for the committing player, so a scene that IS a conversation completes quest `talk` objectives. Village scenes declare `talks: ['oriel', …]` (the kit queues the calls first, so a skip still counts). |
| awakening override | at `game:ready`: `rites.overrideAwakening('moon', 'story.finale')` — the Moon's awakening is the finale |

```ts
scene({ id: 'village.story.ledger.budget', talks: ['oriel'], kind: 'story', title: 'The Budget', when: { … }, steps: [ … ] });
```

## Verify
```
npx vitest run tests/content/scene_triggers.test.ts   # every triggered scene fires once, ends, commits (~2 min)
npx vitest run tests/content/scenes_village.test.ts tests/content/scenes_romance.test.ts
```
