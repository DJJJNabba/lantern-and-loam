# content/rites — the Nine Lanterns (RiteDefs)

Owner: `storydata`. One file per lantern, each default-exporting `[RiteDef]`: `loam.ts leaf.ts stream.ts grove.ts
hearth.ts stone.ts herd.ts craft.ts moon.ts`. `_sample.ts` (`dev_furrow`) belongs to the rites system and is not
loaded as content. The system (src/systems/rites/README.md) owns state, the offering screen, awakenings and the
boon-flag contract; these files own *what is asked for*.

## Shape
```ts
{ id: 'loam', name: 'Lantern of Loam', warden: 'Brumble, the Loam Toad',
  location: { map: 'farm', spot: 'lantern_loam' },          // lore.md §4.3 spots; tested against the built maps
  offerings: [{ id: 'first_furrow', name: 'The First Furrow',
                items: [{ id: 'radish', qty: 5 }, { tag: 'vegetable', qty: 1, quality: 2 }],
                need: 3,                                       // optional N-of-M
                reward: { type: 'item', id: 'cabbage_seeds', qty: 5 } }],
  rewards: [...], boon: 'player-facing text', flag: 'rite.loam', requires: [...] /* moon only */ }
```

## Conventions
- 4–6 sets per lantern, 3–5 slots per set; slot tags must match at least one obtainable item.
- Every lantern **forces at least three seasons** (a set forces season S when more of its slots are S-only than its
  `need` lets you skip). Loam's first set is spring-only produce completable by day ~10.
- The Moon needs the other eight (`requires`) and the key item `firstflame` (granted by quest `the_firstflame`).
- Reward values follow docs/design/economy.md; relight rewards add one thing tied to the boon.
- Pacing table (when each set becomes completable): docs/design/story.md §3.
- Village reaction letters `rite.<id>.reaction` live in src/content/mail/lanterns.ts.

## Verify
```
npx vitest run tests/content/story.test.ts        # ids, satisfiable slots, 3-season rule, spots on built maps
npx vite-node tools/validate.ts -- --only refs --no-bake --no-maps
```
