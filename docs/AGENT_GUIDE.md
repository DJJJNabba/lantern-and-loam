# Agent Guide — read before doing anything

You are one of many agents building **Lantern & Loam** in parallel, in the same working tree, at the same time.
An orchestrator wrote the contracts and assigns the work. Your brief names what you own. This guide is the rulebook.

## Read first (in this order)
1. `docs/AGENT_GUIDE.md` (this file)
2. `docs/ARCHITECTURE.md` — especially §1 ownership and §3 the eight state/multiplayer rules
3. The parts of `docs/GDD.md` and `docs/ART_BIBLE.md` relevant to your brief
4. The contract files in `src/core/` your brief points at, and the `README.md` of any module you depend on

## Hard rules
1. **Stay in your lane.** Create and edit files only inside the paths your brief says you own (plus `.scratch/<you>/`).
   Never edit `package.json`, lockfiles, `vite.config.ts`, `tsconfig.json`, `index.html`, or `src/core/**` unless your
   brief explicitly hands you a file. Never reformat or "tidy" other people's files.
2. **No new dependencies.** Do not run `npm install`. If you truly need one, stop and say so in your report.
3. **No git writes.** Do not commit, stash, reset, checkout or clean. Other agents' uncommitted work is all around you.
4. **Other agents are mid-edit.** `npm run typecheck` checks the whole project: fix every error in files you own;
   list errors in other people's files in your report but do not touch them. If the game will not boot because of
   someone else's module, say so and verify what you can in isolation (unit tests, your own dev page).
5. **Original work only.** This is an original game. Do not copy names, characters, dialogue, maps, sprites, music or
   specific item designs from any existing game, show, book or other media. Genre conventions are fine; the
   expression must be new. No real-world brands or people.
6. **Follow the contracts.** If a contract in `src/core` seems wrong or insufficient, work within it, and describe the
   change you want in your report. Where your brief says you may extend a contract file, add optional members only.
7. **Multiplayer and mobile are not optional extras.** Follow ARCHITECTURE §3 (stores, actions, `ctx.player`, world
   mutators, authority-only mutation) and §6 (no hover-only or keyboard-only features; fit the 400×216 UI safe box).
8. **Do the work yourself.** Do not spawn sub-agents.

## Working well
- **Verify for real.** Run your unit tests. For anything visual, render it and *look at the PNG* — then improve it
  and look again. Two iterations minimum for art and UI. "It compiles" is not done.
- **Put previews in `.scratch/<your-agent-name>/`** (git-ignored). Use paths relative to the repo root.
- **Write the README** for each directory you own (≤ 120 lines): purpose, public API with a short usage example,
  conventions others must follow, how to verify. This is how later agents learn your module.
- **Be robust to missing neighbours.** Other modules may not exist yet. Unknown sprite/sfx ids must degrade to
  placeholders, never crash. Guard optional systems with `game.systems.has(id)`.
- **Content ids** are `snake_case` (items) or dotted lowercase (objects, sprites, sfx). Never rename an id that
  already exists in `src/content` — other agents reference it.
- **Keep scope.** Finish what the brief asks to a high standard before adding extras. If something is too big, deliver
  a complete, working core and list exactly what is left.
- Environment: Windows, Git Bash for shell commands (POSIX syntax, forward slashes), Node 22. Edge/Chrome is installed
  for `npm run shot`. Vite 8, TypeScript 7, Vitest 5.

## Report format (your final message, ≤ 250 words)
```
DONE: <one sentence>
FILES: <dirs/files created or changed>
API: <the 3–8 things other agents most need to know to use your work>
VERIFIED: <commands run + what you saw; name screenshot/preview paths>
GAPS: <what is missing, stubbed or risky; errors seen in others' files>
REQUESTS: <contract/config changes you need from the orchestrator, if any>
```
State plainly what does not work. A precise list of gaps is worth more than an optimistic summary.
