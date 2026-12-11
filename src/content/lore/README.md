# src/content/lore — in-game lore texts

Owner: `lore`. Canon lives in `docs/design/lore.md` (the world bible). Read it before writing anything set on the
mountain; this directory holds the finished, readable texts the player collects.

## What is here

Each file default-exports a `LoreDef[]` (schema: `src/core/schema/story.ts`); the content loader registers them into
`content.lore` automatically.

| File | Contents |
|---|---|
| `books.ts` | Manuals, ledgers, surveys, herbals, guild rules, a school essay, Dorian's notes (12) |
| `inscriptions.ts` | Carved Hollen marks (translated, with a gloss) and painted signs (11) |
| `legends.ts` | One legend per Warden + Old Lantern-Eye, each in a villager's voice (10) |
| `songs.ts` | The Kindling Song, children's rhymes, a lullaby, work songs (7) |
| `letters.ts` | Ottilie Lark's letters and notes, a delver's log, letters from Ostry (10) |
| `almanac.ts` | Seasonal weather sayings and village proverbs (6) |

## Usage

```ts
import { content } from '@/core/content';
const letter = content.lore.get('letter_grandmother_first');
// letter.title, letter.text (paragraphs separated by "\n\n"; song lines by "\n"), letter.found
```

Map objects, quests and mail may reference these ids (e.g. a sign object that opens `inscription_footstone`, a quest
reward that unlocks `note_tea_chest`). **Ids are stable — never rename one.** The full id list is in the bible §15.

## Conventions

- Text is plain: no markup. `\n\n` separates paragraphs; `\n` separates verse lines; an empty line separates stanzas.
- 50–250 words per text. One clear voice per text; say whose in `author`.
- `found` is a short hint naming the map id (or `int.*` interior) and the moment it becomes available.
- Hollen carvings are written as `«translation»` with a one-line gloss by Dorian (D.A.) or Sister Yew (Y.).
- Never state the player's name, gender or their parent's name. Ottilie addresses the player as "my dear one".
- Original work only (AGENT_GUIDE rule 5). Songs and rhymes are original verses.

## Verify

`npm run typecheck` (files use `satisfies LoreDef[]`).
