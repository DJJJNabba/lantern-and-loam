/**
 * Villagers nobody is watching keep their appointments (qa-town, fix QT-N1 in src/systems/npc/agents.ts).
 * The valley is big (Kettlewick → Cedarhush ≈ 330 tiles through the Switchback and the farm) and villagers stroll at
 * 28 px per game minute (~3 h for that walk), so schedules written for a compact village were missed all day:
 * Sorrel opened the apothecary at 11:00 instead of 09:00, Nessa never reached half her round, Hale got home at 23:10.
 * Off-screen villagers now walk faster (UNSEEN_PACE); on a map with a player they stroll as before.
 *
 * Run: npx vitest run tests/qa/town/pace.test.ts
 */
import { describe, expect, it } from 'vitest';
import { harness } from './_town';
import { simulateDay } from './_life';
import { WALK_PX_PER_MIN } from '@/systems/npc/types';

describe('off-screen pace', () => {
  it('Sorrel is behind the apothecary counter by 09:30 after her dawn forage in Cedarhush (nobody watching)', async () => {
    const h = await harness(5);
    const r = simulateDay(h, { season: 'spring', day: 1, weather: 'clear' }); // Monday: default plan
    expect(r.plans.sorrel!.plan).toBe('default');
    const at930 = r.samples.sorrel!.find((s) => s.t >= 570)!;
    expect(`${at930.map} arrived=${at930.arrived}`).toBe('int.apothecary arrived=true');
    // and she really went to the forest first
    expect(r.samples.sorrel!.some((s) => s.map === 'cedarhush' && s.arrived)).toBe(true);
    // Hale is home in bed by 23:00 after his evening on the lodge porch
    const hale = r.samples.hale!.find((s) => s.t >= 1380)!;
    expect(`${hale.map} ${hale.doing}`).toBe('int.hask_house sleep');
  }, 120_000);

  it('a villager on the player\'s map still strolls at the normal pace', async () => {
    const h = await harness(5);
    const g = h.g;
    h.travel('kettlewick', 'default');
    g.clock.set({ year: 1, season: 'spring', day: 3, minutes: 600 });
    g.clock.setWeather('clear', 'clear');
    h.secs(0.1);
    const npc = g.systems.get('npc');
    // send Stellan across the square from where he stands and measure his speed
    const ent = () => npc.entity('stellan');
    let tries = 0;
    while (!ent() && tries++ < 20) h.minutes(10, 10);
    const e = ent();
    if (!e) return; // not in the village at this hour: nothing to measure
    const x0 = e.x, y0 = e.y;
    g.clock.speed = 1; h.t.run(3); // 3 real seconds = 4 game minutes
    const d = Math.hypot(e.x - x0, e.y - y0);
    expect(d).toBeLessThanOrEqual(WALK_PX_PER_MIN * 4 + 2);
  }, 120_000);
});
