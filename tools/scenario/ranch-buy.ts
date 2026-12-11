/**
 * Bram's livestock tab (pasture shop `Animals`), or the standalone `ranch.market` screen without shops.
 *   ?scenario=ranch-buy            the Animals tab with a hen selected
 *   ?scenario=ranch-buy&pick=goat  another species selected (and bought when &buy=1)
 */
import type { Game } from '@/core/game';
import { defineScenario } from './_lib';

const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));

export default defineScenario({
  id: 'ranch-buy',
  description: 'Buying animals from Bram.',
  params: { map: 'dev.ranch', spot: 'pasture', time: '1000', season: 'spring', day: '2', weather: 'clear', money: '12000', freeze: '1', hud: '0' },
  async run(game: Game, h) {
    if (!game.systems.has('ranching')) { h.log('no ranching system'); return; }
    if (game.world.current.id !== 'dev.ranch') await h.travel('dev.ranch', 'pasture');
    if (game.debug.params.buy === '1') { try { await game.net.call('ranch.buy', { species: game.debug.params.pick ?? 'hen' }); } catch (e) { h.log(String(e)); } }
    if (game.systems.has('shops')) {
      const shops = game.systems.get('shops');
      shops.registerOverride((d) => (d.id === 'pasture' ? { open: true } : null));
      const ok = await shops.openAt('pasture', undefined, { tab: 'Animals' });
      if (!ok) await game.ui.open('ranch.market');
    } else void game.ui.open('ranch.market');
    await wait(0.6);
  },
});
