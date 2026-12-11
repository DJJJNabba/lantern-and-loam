/**
 * Shop screen, Sell tab: a bag of produce, fish and junk (bright = the shop buys it), one item already sold so the
 * buy-back shelf shows.   ?scenario=shop-sell
 */
import type { Game } from '@/core/game';
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'shop-sell',
  description: 'dev.shop: sell produce at the Test Pantry; buy-back shelf.',
  params: { map: 'dev.shop', spot: 'general', time: '1100', season: 'spring', money: '300', freeze: '1', hud: '0' },
  async run(game: Game, h) {
    if (!game.systems.has('shops')) { h.log('no shops system'); return; }
    const p = game.player;
    const items = game.content.items;
    const give = (id: string, n: number, q?: 0 | 1 | 2 | 3) => { if (items.has(id)) p.give(id, n, { quality: q, silent: true }); };
    give('radish', 12); give('cabbage', 3, 2); give('snow_pea', 20, 1); give('copper_ore', 14); give('fiddlehead', 6);
    give('bamboo_shoot', 4); give('loam_worms', 30); give('stone_egg', 2);
    if (!game.world.current || game.world.current.id !== 'dev.shop') await h.travel('dev.shop', 'general');
    await game.systems.get('shops').openAt('dev_general', { map: 'dev.shop', spot: 'counter.general' }, { tab: 'Sell', select: game.debug.params.select ?? 'cabbage' });
    await h.wait(0.3);
    const slot = p.inventory.slots.findIndex((s) => s?.id === 'radish');
    if (slot >= 0) { try { await game.net.call('shops.sell', { shop: 'dev_general', slot, qty: 4 }); } catch (e) { h.log(String(e)); } }
    await h.wait(0.4);
  },
});
