/** Autumn golden hour into dusk: long shadows, windows and lanterns coming on. */
import { SHOWCASE_MAPS, defineScenario } from './_lib';

export default defineScenario({
  id: 'showcase-dusk',
  description: 'Autumn 19:30, clear, frozen, no HUD: lanterns and lit windows at dusk.',
  params: { season: 'autumn', day: '6', time: '1930', weather: 'clear', freeze: '1', hud: '0' },
  async run(game, h) {
    if (!game.debug.params.map) { const map = h.pickMap(SHOWCASE_MAPS); if (map) await h.travel(map); }
    await h.wait(0.3);
  },
});
