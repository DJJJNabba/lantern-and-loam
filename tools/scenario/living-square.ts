/**
 * Kettlewick square for the living-world storyboard (living system): frozen clock at `time` (URL wins), no HUD,
 * waits `settle` seconds (default 4) so villagers stand at their stops, creatures land and props appear.
 *   npm run shot -- --params "scenario=living-square&seed=1&time=1000" --ready "window.__scenarioDone === true" --out .scratch/living/sq.png
 * Optional: `at=<spot>` (travel there first; dotted spot names), `speed=` (run the clock instead of freezing it).
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'living-square',
  description: 'Kettlewick square at a given hour for the living-world time-lapse.',
  params: { map: 'kettlewick', time: '1000', season: 'spring', day: '2', weather: 'clear', freeze: '1', hud: '0' },
  async run(game, h) {
    const at = game.debug.params.at;
    if (at) await h.travel(game.debug.params.map ?? 'kettlewick', at);
    const speed = game.debug.params.speed;
    if (speed) { h.cmd('freeze off'); h.cmd(`speed ${speed}`); }
    await h.wait(Number(game.debug.params.settle ?? 4));
    h.log(String(h.cmd('living')));
  },
});
