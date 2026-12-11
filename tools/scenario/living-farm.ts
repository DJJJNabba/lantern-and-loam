/**
 * The farm at dawn for the living-world storyboard (living system): frozen clock at `time` (URL wins, default 06:00),
 * a few freshly sown seeds by the house (so the crow and bees have something to visit), no HUD, `settle` seconds.
 *   npm run shot -- --params "scenario=living-farm&seed=1&time=0600" --ready "window.__scenarioDone === true" --out .scratch/living/farm.png
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'living-farm',
  description: 'The farm at dawn: dew, birds on fences, the stray dog, a crow at the seeds, a fox at the edge.',
  params: { map: 'farm', spot: 'start', time: '0600', season: 'spring', day: '6', weather: 'clear', freeze: '1', hud: '0' },
  async run(game, h) {
    await h.wait(Number(game.debug.params.settle ?? 5));
    h.log(String(h.cmd('living')), String(h.cmd('living critters')), String(h.cmd('living pets')));
  },
});
