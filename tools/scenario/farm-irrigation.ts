/** Farming: open the closed flume gate on dev.farm and watch the dry branch fill (and close it again). */
import { defineScenario } from './_lib';
import { interactAt, wait } from '@/systems/farming/scenario-kit';

export default defineScenario({
  id: 'farm-irrigation',
  description: 'dev.farm: dry the soil, open the gate at (30,23); downstream flumes start flowing and water their soil.',
  params: { map: 'dev.farm', spot: 'gate', season: 'spring', time: '1000', weather: 'clear', hud: '0' },
  async run(game, h) {
    if (game.world.current.id !== 'dev.farm') await h.travel('dev.farm', 'gate');
    game.debug.run('farm dry');
    await wait(0.2);
    await interactAt(game, 30, 23, 'left');
    await wait(0.6);
    const f = game.systems.get('farming');
    h.log('irrigation', 'gate flowing', f.isFlowing('dev.farm', 30, 26), 'soil wet', f.isWatered('dev.farm', 29, 26));
    game.world.teleport(game.player.entity, 'dev.farm', 33 * 16 + 8, 25 * 16 + 14, 'left');
  },
});
