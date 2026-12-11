/** Summer night: deep indigo ambient, pools of lantern light, fireflies. */
import { SHOWCASE_MAPS, defineScenario } from './_lib';

export default defineScenario({
  id: 'showcase-night',
  description: 'Summer 22:30, clear, frozen, no HUD.',
  params: { season: 'summer', day: '14', time: '2230', weather: 'clear', freeze: '1', hud: '0' },
  async run(game, h) {
    if (!game.debug.params.map) { const map = h.pickMap(SHOWCASE_MAPS); if (map) await h.travel(map); }
    await h.wait(0.3);
  },
});
