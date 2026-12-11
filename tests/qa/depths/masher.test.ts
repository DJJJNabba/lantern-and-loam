/**
 * The button-masher on the same sampled floors as the descent (qa-depths): no dodging, walks into every monster,
 * swings on cooldown, eats at 25 %. Expectation (brief): survives the early biomes, struggles later.
 * Records only (no pass/fail on the numbers): → .scratch/qa-depths/masher-<policy>.json.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { runDescent } from './_descent';

const FLOORS = [2, 4, 7, 12, 14, 17, 22, 24, 27, 32, 34, 37, 42, 44, 47, 52, 54, 57];
describe('qa-depths: masher vs competent on the same floors', () => {
  for (const policy of ['masher', 'competent'] as const) {
    it.skipIf(process.env.QA_LONG !== '1')(`${policy}`, async () => {
      const r = await runDescent(77, { floors: FLOORS, policy, limit: 300 });
      mkdirSync('.scratch/qa-depths', { recursive: true });
      writeFileSync(`.scratch/qa-depths/masher-${policy}.json`, JSON.stringify(r.floors.map((f) => ({ floor: f.floor, hpLost: f.hpLost, hpStart: f.hpStart, defeated: f.defeated, kills: f.kills, t: f.left, eaten: f.eaten })), null, 1));
      expect(r.floors.length).toBe(FLOORS.length);
    }, 3_600_000);
  }
});
