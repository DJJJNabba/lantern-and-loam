/**
 * Forge counter, Tools tab: a worn hoe, a copper axe and enough bars for the hoe.  &step=start hands the hoe over,
 * &step=ready also skips two mornings so it can be collected; &tab=Eggs shows the stone-egg anvil.
 *   ?scenario=shop-upgrade   ?scenario=shop-upgrade&step=start   ?scenario=shop-upgrade&tab=Eggs
 */
import type { Game } from '@/core/game';
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'shop-upgrade',
  description: 'dev.shop: tool upgrades and stone eggs at the Test Forge.',
  params: { map: 'dev.shop', spot: 'forge', time: '1000', season: 'spring', money: '4200', freeze: '1', hud: '0' },
  async run(game: Game, h) {
    if (!game.systems.has('shops')) { h.log('no shops system'); return; }
    const p = game.player;
    const shops = game.systems.get('shops');
    for (let i = 0; i < p.inventory.size; i++) { const s = p.inventory.get(i); if (s && /^(hoe|axe)_/.test(s.id)) p.inventory.set(i, null); }
    p.give('hoe_worn', 1, { silent: true }); p.give('axe_copper', 1, { silent: true });
    p.give('copper_bar', 6, { silent: true }); p.give('iron_bar', 2, { silent: true }); p.give('stone_egg', 3, { silent: true }); p.give('mist_egg', 1, { silent: true });
    if (!game.world.current || game.world.current.id !== 'dev.shop') await h.travel('dev.shop', 'forge');
    const step = game.debug.params.step ?? '';
    const at = { map: 'dev.shop', spot: 'counter.forge' };
    const tab = game.debug.params.tab ?? 'Tools';
    if (step) {
      await shops.openAt('dev_forge', at);
      const slot = p.inventory.slots.findIndex((s) => s?.id === 'hoe_worn');
      try { await game.net.call('shops.upgrade', { shop: 'dev_forge', slot }); } catch (e) { h.log(String(e)); }
      game.ui.close('shop');
      // jump two days ahead (debug `day`; the real night pipeline also toasts "ready" - see shops.test.ts)
      if (step === 'ready') { h.cmd(`day ${game.clock.day + 2}`); h.cmd('time 1000'); await h.wait(0.3); }
    }
    await shops.openAt('dev_forge', at, { tab });
    await h.wait(0.5);
  },
});
