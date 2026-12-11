# content/guide — hints, handbook pages, objective targets (registry `guide`)

Owner: onboarding. Read by `src/systems/guide`. Schema: `_types.ts`. Ids are prefixed by kind (one registry):

| kind | id | file |
|---|---|---|
| `hint` (~100) | `hint.<name>` | `hints-controls.ts`, `hints-farm.ts`, `hints-world.ts`, `hints-more.ts` |
| `page` (12) | `page.<topic>` | `pages.ts` — one per topic; `always` = readable from the start (controls) |
| `target` | `target.<name>` | `targets.ts` — where event/flag objectives live (marker + Map pin) |
`_places.ts` (not registry content): one-line notes per outdoor place for the Map tab.

## A hint
```ts
{
  kind: 'hint', id: 'hint.paddy', topic: 'water', title: 'Paddies', priority: 42, anchor: 'target',
  text: 'Charge the hoe on soil beside water to cut a paddy for rice.',     // or { any, kbm, gamepad, touch }
  when: { held: 'tool:hoe', heldTier: 1, near: 'water', radius: 2, soil: 'tilled' },
  done: { not: { held: 'tool:hoe' } },  // optional: closes early when this holds; doneEvent: '<event>' also works
}
```
- **Text**: warm, in the game's voice, at most two short lines (≤ 66 characters, glyph tokens count as 2 — tested).
  Glyph tokens: `[use] [interact] [menu] [move] [map] [journal] [cancel] [hotbar] [emote] [dodge] [tap] [hold]
  [drag] [pinch] [swipe]`. Give `touch` wording when the gesture differs.
- **when** (`HintCond`): fields AND, list values OR, `all/any/not`. Keys: `held heldTier use useOk prompt aim near
  radius map has energyBelow healthBelow after before weather season dayAtLeast flag noFlag quest event count seen coop
  mode fishing soil playedAtLeast custom`. Item selectors: id, `tool:<kind>`/`tool:any`, `tag:`, `category:`, `seed`,
  `edible`, `placeable`, `machine`. Text patterns: exact or `Prefix*`. Maps: id, `depths:*`, `kind:outdoor`.
- **anchor**: `player` (beside the head), `target` (over the prompt / the matched thing), `edge`, `hotbar`,
  `energy`, `clock`. **priority**: higher first; ≥ 80 skips the quiet spell (use sparingly).
- `custom` predicates live in `src/systems/guide/predicates.ts`; unknown ones fail the content test.

## Verify
`npx vitest run src/systems/guide` (the content test checks ids, topics, text length, item/object ids, predicates).
