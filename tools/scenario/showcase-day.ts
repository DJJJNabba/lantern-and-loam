/** Bright spring morning on the most finished outdoor map, clock frozen, HUD hidden. */
import { SHOWCASE_MAPS, defineScenario } from './_lib';

export default defineScenario({
  id: 'showcase-day',
  description: 'Spring 10:00, clear, frozen, no HUD, on the best available outdoor map.',
  params: { season: 'spring', day: '9', time: '1000', weather: 'clear', freeze: '1', hud: '0' },
  async run(game, h) {
    if (!game.debug.params.map) { const map = h.pickMap(SHOWCASE_MAPS); if (map) await h.travel(map); }
    await h.wait(0.3);
  },
});
