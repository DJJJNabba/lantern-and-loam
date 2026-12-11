# tests/qa/coop — co-op QA (owner: qa-coop)

Host + 1–3 guests, each a FULL headless game (real content, world/players/atmosphere/fx providers, every system,
loaded like boot.ts) wired through the in-memory loopback relay (`createLoopback` + `installCoop`, every message
JSON round-tripped). Report: `docs/qa/coop.md`.

| File | What it proves |
|---|---|
| `_coop.ts` | harness: `createCoop({ guests, seed, prep, ui })` → `{ host, guest, guests, all, pump, act, place, hold, P, night, join, drop, settle, diff, check }` |
| `matrix.test.ts` | EVERY registered `net.action` called by a guest with empty / null / junk args: no crash, readable `ActionError`, host == guest after each (→ `.scratch/qa-coop/matrix.json`) |
| `farming.test.ts` | guest tills/plants/waters with its own kit + energy; same-tile plant and harvest races; overnight growth identical |
| `shared.test.ts` | one chest grabbed by two, one machine loaded/collected by two, shipping crate + take-back, mail/skills per player vs quests shared, 3 buyers vs the shared wallet |
| `maps.test.ts` | guest alone on `depths:1` (host simulates it, monsters move + despawn for the guest), guest indoors, late join mid-day / while the host is in the Depths / at 01:55 → 02:00 collapse, drop + rejoin + host save/reload, host quits |
| `social.test.ts` | villager talked to by two, disconnect mid-talk (fixed), talk reach (fixed), sleep gate with 3 players, Depths guest vs the night, summary gate with a disconnect, shared combat kill + credit |
| `story.test.ts` | lantern offerings by two players + relight seen and committed on both, coop ordered/finished + hen petted by both |
| `soak.test.ts` | random bots with hourly equality checkpoints (short by default; `QA_LONG=1` = 4 players × 3+ game days) |
| `findings.test.ts` | open bugs as `it.fails` (flip to `it` when fixed) |
| `browser/coop-session.shot.ts` | real browsers through the title UI (see header: `GUESTS=2`, `LAG=300`, `MOBILE=1`, `URL=` for `npm run host`) |

```ts
const c = await createCoop({ guests: 1 });
await c.hold(c.guest, 'hoe_worn'); await c.place(c.guest, 'farm', 40, 55, 'up');
const r = await c.act(c.guest, 'player.use', { tx: 40, ty: 54 });   // { ok, r } | { ok: false, err }
expect(await c.check({ maps: ['farm'] })).toEqual([]);              // stores + world snapshot, host vs each guest
```
Conventions: call `check()` (it flushes the host's queued patches first) — a bare `diff()` right after a frame sees the
last simulate's patches in flight. `night()` waits for the previous night pipeline before sleeping (see QA-COOP-02).
Module-level state is shared between games in one Vitest worker, so rule-1 bugs are found by the static audit, not here.

## Verify
```
npx vitest run tests/qa/coop                               # ~70 s, 27 tests
QA_LONG=1 npx vitest run tests/qa/coop/soak.test.ts         # ~200 s
npx tsx tests/integration/serve.ts 5733 &                   # private no-HMR server (relay mounted)
npx tsx tools/shot.ts --url http://127.0.0.1:5733 --timeout 120000 --script tests/qa/coop/browser/coop-session.shot.ts --size 1280x720
```
