/**
 * The lamplighter's round (living system): Kettlewick at 18:40 with the clock running at `speed` (default 6) and the
 * camera on Lune once she steps out; screenshot after `settle` seconds to catch lamps lighting behind her.
 *   npm run shot -- --params "scenario=living-dusk&seed=1&settle=20" --ready "window.__scenarioDone === true" --timeout 120000 --out .scratch/living/dusk.png
 * `follow=0` keeps the camera on the player at `spot` instead.
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'living-dusk',
  description: 'Lune walks her round at dusk and the lanterns catch as she reaches them.',
  params: { map: 'kettlewick', spot: 'lantern.post.1', time: '1840', season: 'spring', day: '3', weather: 'clear', hud: '0' },
  async run(game, h) {
    h.cmd(`speed ${game.debug.params.speed ?? 6}`);
    const settle = Number(game.debug.params.settle ?? 20);
    const follow = game.debug.params.follow !== '0';
    for (let t = 0; t < settle; t += 0.5) {
      await h.wait(0.5);
      if (!follow || !game.systems.has('npc')) continue;
      const e = game.systems.get('npc').entity('lune');
      const me = game.player?.entity;
      if (e && me && e.mapId === me.mapId) { me.x = e.x + 24; me.y = e.y + 20; }
    }
    h.log(game.clock.format(), String(h.cmd('living')));
  },
});
