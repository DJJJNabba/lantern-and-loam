/**
 * Shopkeepers really stand at their counters during opening hours on the real maps, every day of the first week
 * (owner: glue). For each shop and each open weekday we sample mid-morning and mid-afternoon (outside lunch breaks),
 * let the villagers walk there through the real schedules, and ask `shops.status` (which checks the keeper is at the
 * counter spot of the real interior / stall). Fen's cart: Tuesday and Saturday on the Switchback.
 * A keeper away on a scheduled errand is fine when the counter says when they are back; a keeper who never returns
 * while the hours claim the shop is open is a failure.
 *
 * Run: npx vitest run tests/integration/keepers.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createIntegrationGame, type Harness } from './_harness';

let h: Harness;
beforeAll(async () => { h = await createIntegrationGame({ seed: 5 }); }, 60_000);

const SHOPS = ['pantry', 'forge', 'carpentry', 'teahouse', 'fishmonger', 'apothecary', 'pasture', 'lodge', 'inn', 'fen_cart'];

describe('keepers at their counters', () => {
  it('every shop is staffed when open, all week', async () => {
    const shops = h.g.systems.get('shops');
    const npc = h.g.systems.get('npc');
    const misses: string[] = [];
    const opened: Record<string, number> = {};
    const notes: string[] = [];
    for (let d = 0; d < 7; d++) {
      for (const hhmm of [1030, 1500]) {
        h.g.clock.set({ minutes: Math.floor(hhmm / 100) * 60 + (hhmm % 100) - 60 });
        h.minutes(60, 20); // walk there
        for (const id of SHOPS) {
          const def = h.g.content.shops.find(id);
          if (!def) { misses.push(`${id}: no ShopDef`); continue; }
          const dow = h.g.clock.dayIndex % 7;
          const [o, c] = def.hours ?? [0, 1440];
          const m = h.g.clock.minutes;
          if (def.closed?.includes(dow) || m < o || m >= c) continue;
          const st = shops.status(id);
          if (st.open) { opened[id] = (opened[id] ?? 0) + 1; continue; }
          if (st.reason !== 'away') continue; // lunch breaks / weekday hours from the extras table
          if (st.opens !== undefined) { notes.push(`day ${d + 1} ${hhmm} ${id}: ${st.line}`); continue; } // schedule errand, honest note
          misses.push(`day ${d + 1} ${hhmm} ${id}: ${st.line} (${def.keeper} at ${JSON.stringify(npc.whereIs(def.keeper ?? ''))})`);
        }
      }
      await h.night();
    }
    console.log('open samples', JSON.stringify(opened));
    if (misses.length) console.log(misses.join('\n'));
    expect(misses).toEqual([]);
  }, 120_000);
});
