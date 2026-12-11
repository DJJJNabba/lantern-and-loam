# content/mail — MailDefs

| File | Owner | What |
|---|---|---|
| `starter.ts` | quests agent | grandmother's letter, Nessa, Posy's welcome, early shop notes |
| `ottilie.ts` | storydata | Ottilie's five letters (canon text: src/content/lore/letters.ts) + letters about her (ropeway, Amberside, parent) |
| `lanterns.ts` | storydata | `rite.<id>.reaction` for all nine (overrides the rites system's generated fallback), boon announcements, finale |
| `calendar.ts` | storydata | Oriel's seasonal almanac leaflets, festival invitations two days ahead, shop notices, courtship bouquet, Pim |
| `friends.ts` | storydata | one note per villager at a friendship milestone (recipes = their friendship unlocks), side-quest letters |

Mechanics (src/systems/quests/README.md): a `when` delivers the first morning it holds, **once per player**; mail
without `when` is sent by a quest/rite `{ type: 'mail' }` reward or `quests.sendMail`. `{player}` = reader's name.
Calendar of every letter: docs/design/story.md §5.

## Conventions
- Never give a reward-sent letter a `when` (it would arrive twice); tested.
- `rite.<id>.reaction` ids are fixed by the rites system (the validator's snake_case warning on them is expected).
- Recipe attachments must be real `RecipeDef` ids; item attachments real items (tested).
- Voice: the sender's (cast.md *Voice*); Pim writes in capitals; Hale signs "Hrm."; Wardens never write letters.

## Verify
```
npx vitest run tests/content/story.test.ts
```
