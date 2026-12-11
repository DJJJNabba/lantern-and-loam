/**
 * Fireflies over the dev.woods pond at a summer dusk (catchable `ember_firefly` critters + the atmosphere's own).
 * `?scenario=woods-dusk&seed=1`
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'woods-dusk',
  description: 'Summer 21:15 at the dev.woods pond with catchable fireflies.',
  params: { map: 'dev.woods', spot: 'pond', season: 'summer', day: '12', time: '2115', freeze: '1', hud: '0', weather: 'clear' },
  async run(game, h) {
    await h.wait(0.5);
    if (game.systems.has('resources')) {
      const api = game.systems.get('resources');
      const e = game.player.entity;
      for (let i = 0; i < 7; i++) api.critter('dev.woods', 'ember_firefly', e.x - 60 + i * 20, e.y - 40 - (i % 3) * 14);
    }
    await h.wait(2.5);
  },
});
