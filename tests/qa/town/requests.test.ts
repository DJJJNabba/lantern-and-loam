/**
 * Notice-board requests are delivered through people (qa-town): a note's giver must be somewhere in the valley today
 * or tomorrow (board requests are 2-day quests), or the request cannot be completed.
 * The giver pool is owned by the quests system (src/systems/quests/board.ts) — repro below is `it.fails` (QT-Q1).
 *
 * Run: npx vitest run tests/qa/town/requests.test.ts
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { Game } from '@/core/game';
import type { Weather } from '@/core/types';
import { generateRequests, seeded } from '@/systems/quests';
import { pickSchedule } from '@/systems/npc/schedule';
import { harness, writeOut } from './_town';

let g: Game;
beforeAll(async () => { g = (await harness(3)).g; }, 120_000);

/** Is a villager in the valley on (season, day, weather)? */
function present(npc: string, day: number, weather: Weather): boolean {
  g.clock.set({ year: 1, season: 'spring', day, minutes: 600 });
  g.clock.setWeather(weather, weather);
  const def = g.content.npcs.find(npc)!;
  const s = pickSchedule(def, (c) => g.conditions.test(c, g.player));
  return !!s && s.stops.some((st) => st.map !== 'offstage');
}

describe('notice board', () => {
  it.fails('QT-Q1 (owner quests): every request giver is in the valley today or tomorrow', () => {
    const bad: string[] = [];
    let notes = 0;
    for (let d = 1; d <= 26; d++) {
      const reqs = generateRequests(g.content, { season: 'spring', dayIndex: d - 1, deepest: 0, rand: seeded(1000 + d) });
      for (const n of reqs) {
        notes++;
        if (!present(n.giver, d, 'clear') && !present(n.giver, d + 1, 'clear')) bad.push(`spring ${d} (${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][(d - 1) % 7]}): ${n.giver} — "${n.title}"`);
      }
    }
    // static view: who can be a giver and on which weekdays they are absent two days running
    const absent: string[] = [];
    for (const npc of g.content.npcs.all().map((n) => n.id).filter((id) => id !== 'sable')) {
      const days = [1, 2, 3, 4, 5, 6, 7].filter((d) => !present(npc, d, 'clear') && !present(npc, d + 1, 'clear'));
      if (days.length) absent.push(`${npc}: undeliverable when posted on ${days.map((d) => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][d - 1]).join(', ')}`);
    }
    writeOut('requests.json', { notes, bad, absent });
    console.log(`notes ${notes}; undeliverable ${bad.length}\n${absent.join('\n')}\n${bad.join('\n')}`);
    expect(notes).toBeGreaterThan(20);
    expect(absent).toEqual([]);
  });
});
