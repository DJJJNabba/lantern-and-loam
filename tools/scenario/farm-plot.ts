/** Farming: till a plot on open ground, plant radishes, water them, sleep through the days, harvest a row. */
import { defineScenario } from './_lib';
import { hold, interactAt, nextDay, useAt, wait } from '@/systems/farming/scenario-kit';

export default defineScenario({
  id: 'farm-plot',
  description: 'dev.farm: till 6x3, plant radish, refill at the well + water daily, 4 nights, harvest the first row.',
  params: { map: 'dev.farm', spot: 'till', season: 'spring', time: '0900', weather: 'clear' },
  async run(game, h) {
    if (game.world.current.id !== 'dev.farm') await h.travel('dev.farm', 'till');
    const X = 27, Y = 48, W = 6, H = 3;
    await hold(game, 'hoe_worn');
    for (let y = Y; y < Y + H; y++) for (let x = X; x < X + W; x++) await useAt(game, x, y);
    await hold(game, 'radish_seeds', 30);
    for (let y = Y; y < Y + H; y++) for (let x = X; x < X + W; x++) await useAt(game, x, y);
    for (let d = 0; d < 4; d++) {
      await hold(game, 'watering_can_worn');
      await useAt(game, 38, 42, 'up'); // refill at the well
      for (let y = Y; y < Y + H; y++) for (let x = X; x < X + W; x++) await useAt(game, x, y);
      await nextDay(game);
    }
    await hold(game, 'watering_can_worn');
    for (let x = X; x < X + W; x++) await useAt(game, x, Y + 1);
    for (let x = X; x < X + W; x++) { await interactAt(game, x, Y); await wait(0.12); }
    const info = game.systems.get('farming').soilInfo('dev.farm', X, Y + 2);
    h.log('farm-plot', JSON.stringify(info));
    game.world.teleport(game.player.entity, 'dev.farm', (X + 3) * 16 + 8, (Y + 4) * 16 + 14, 'up');
    await wait(0.4);
  },
});
