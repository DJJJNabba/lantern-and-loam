/**
 * The dev.woods forest clearing with today's forage on the ground (forage respawned for the current season).
 * `?scenario=woods-clearing&seed=1&season=autumn` (any season / weather; default spring 11:00, clear).
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'woods-clearing',
  description: 'dev.woods clearing, forage spawned for the season (URL season=/weather= win).',
  params: { map: 'dev.woods', spot: 'clearing', time: '1100', freeze: '1', hud: '0', day: '9' },
  async run(game, h) {
    await h.wait(0.5);
    if (game.systems.has('resources')) {
      const api = game.systems.get('resources');
      api.spawnForage('dev.woods', { clear: true });
      api.spawnForage('dev.woods');
      api.spawnForage('dev.woods');
    }
    await h.wait(1.2);
  },
});
