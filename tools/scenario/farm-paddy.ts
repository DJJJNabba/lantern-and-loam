/** Farming: dig a new paddy beside the pond, plant rice in it, ripen and sickle-harvest the rice rows. */
import { defineScenario } from './_lib';
import { hold, useAt, wait } from '@/systems/farming/scenario-kit';

export default defineScenario({
  id: 'farm-paddy',
  description: 'dev.farm: till, then a CHARGED copper-hoe swing beside the pond = paddy (§12); plant rice; ripen; sickle the paddy row.',
  params: { map: 'dev.farm', spot: 'paddy', season: 'spring', time: '1000', weather: 'clear' },
  async run(game, h) {
    if (game.world.current.id !== 'dev.farm') await h.travel('dev.farm', 'paddy');
    await hold(game, 'hoe_copper');
    for (const y of [26, 27]) { await useAt(game, 10, y, 'right'); await useAt(game, 10, y, 'right', 1); }
    await hold(game, 'rice_seeds', 5);
    for (const y of [26, 27]) await useAt(game, 10, y, 'right');
    game.debug.run('farm ripe');
    await hold(game, 'sickle_worn');
    await useAt(game, 5, 26, 'up');
    await wait(0.3);
    h.log('paddy', JSON.stringify(game.systems.get('farming').soilInfo('dev.farm', 10, 26)));
    game.world.teleport(game.player.entity, 'dev.farm', 9 * 16 + 8, 31 * 16 + 14, 'up');
  },
});
