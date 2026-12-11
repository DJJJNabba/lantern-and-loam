/**
 * Shop screen, Buy tab, at the dev.shop general counter (after one purchase so the wallet/greeting/flight show).
 *   ?scenario=shop-buy            (add &touch=1 for the phone layout)
 */
import type { Game } from '@/core/game';
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'shop-buy',
  description: 'dev.shop: open the Test Pantry and buy 5 radish seeds.',
  params: { map: 'dev.shop', spot: 'general', time: '1000', season: 'spring', money: '1240', freeze: '1', hud: '0' },
  async run(game: Game, h) {
    if (!game.systems.has('shops')) { h.log('no shops system'); return; }
    const shops = game.systems.get('shops');
    if (!game.world.current || game.world.current.id !== 'dev.shop') await h.travel('dev.shop', 'general');
    await shops.openAt('dev_general', { map: 'dev.shop', spot: 'counter.general' });
    await h.wait(0.4);
    try { await game.net.call('shops.buy', { shop: 'dev_general', item: 'radish_seeds', qty: 5 }); } catch (e) { h.log(String(e)); }
    await h.wait(0.3);
  },
});
