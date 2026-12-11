/** Farming: a ripe radish row; harvest it quickly (pitch ladder) and freeze mid-burst for a screenshot. */
import { defineScenario } from './_lib';
import { hold, interactAt, useAt, wait } from '@/systems/farming/scenario-kit';

export default defineScenario({
  id: 'farm-harvest',
  description: 'dev.farm: plant + ripen a radish row, then harvest five in a row (~0.15 s apart).',
  params: { map: 'dev.farm', spot: 'till', season: 'spring', time: '1000', weather: 'clear', hud: '0' },
  async run(game, h) {
    if (game.world.current.id !== 'dev.farm') await h.travel('dev.farm', 'till');
    const X = 28, Y = 49;
    const farming = game.systems.get('farming');
    for (let x = X; x < X + 6; x++) farming.till('dev.farm', x, Y);
    await hold(game, 'radish_seeds', 10);
    for (let x = X; x < X + 6; x++) await useAt(game, x, Y);
    game.debug.run('farm ripe');
    await hold(game, 'hoe_worn');
    await wait(0.3);
    for (let x = X; x < X + 4; x++) { await interactAt(game, x, Y); await wait(0.14); }
    await wait(0.08);
  },
});
