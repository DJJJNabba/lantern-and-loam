/**
 * Machines in every state on `dev.workshop`: the state row holds withering racks idle / working (1 h in) / done and
 * oxidation baskets at 1 h (rolled), 5 h (oolong stage) and 16 h (black, done); artisan rows get a done crock,
 * a working cask and furnace, a done bee hive (Lantern Poppy honey) and a done compost bin. Morning light, no HUD.
 *   npm run shot -- --params "scenario=craft-machine-states&seed=1" --ready "window.__scenarioDone === true" --out .scratch/crafting/states.png
 */
import { TILE } from '@/core/types';
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'craft-machine-states',
  description: 'Machine rows in idle / working / done states (oxidation basket at three stages).',
  params: { map: 'dev.workshop', spot: 'states', time: '1800', season: 'spring', day: '3', weather: 'clear', freeze: '1', hud: '0' },
  async run(game, h) {
    const map = () => game.world.map('dev.workshop');
    const me = game.player;
    const find = (type: string, n = 0) => map().objectsOf(type).sort((a, b) => a.ty - b.ty || a.tx - b.tx)[n];
    const stand = (o: { tx: number; ty: number }) => game.world.teleport(me.entity, 'dev.workshop', o.tx * TILE + 8, (o.ty + 2) * TILE - 2, 'up');
    const advance = (min: number) => {
      const target = game.clock.dayIndex * 1440 + game.clock.minutes + min;
      let day = Math.floor(target / 1440), m = target - day * 1440;
      if (m < 360) { if (m + 1440 <= 1500) { day -= 1; m += 1440; } else m = 360; }
      if (m > 1500) { day += 1; m = 360; }
      game.clock.set({ day: game.clock.day + (day - game.clock.dayIndex), minutes: m - 10 });
      game.clock.advance(10);
    };
    /** Load a machine with an item through the real action (from a fresh bag slot). */
    const load = async (o: { uid: number; tx: number; ty: number } | undefined, id: string, qty: number, extra?: [string, number][]) => {
      if (!o) return;
      me.give(id, qty);
      for (const [x, n] of extra ?? []) me.give(x, n);
      stand(o);
      const slot = me.inventory.slots.findIndex((s) => s?.id === id);
      try { await game.net.call('crafting.load', { map: 'dev.workshop', uid: o.uid, slot }); } catch (e) { h.log('load failed', id, (e as Error).message); }
    };
    const rack = (i: number) => find('machine.withering_rack', i + 1);
    const basket = (i: number) => find('machine.oxidation_basket', i + 1);

    await load(rack(2), 'tea_leaf', 3);
    await load(basket(2), 'rolled_leaf', 1);
    await load(find('machine.pickling_crock'), 'cabbage', 1);
    await load(find('yard.compost_bin'), 'radish', 5);
    advance(11 * 60);
    await load(basket(1), 'rolled_leaf', 1);
    advance(4 * 60);
    await load(basket(0), 'rolled_leaf', 1);
    await load(rack(1), 'tea_leaf_first_flush', 1);
    await load(find('machine.fermenting_cask'), 'plum', 1);
    await load(find('machine.furnace'), 'copper_ore', 5, [['coal', 1]]);
    advance(60);
    // Bee hive: run its first cycle to completion (4 days) by back-dating it, then let the tick finish it.
    const hive = find('machine.bee_hive');
    if (hive) {
      const t = game.clock.dayIndex * 1440 + game.clock.minutes;
      map().patchObject(hive, { process: -1, startedAt: t - 5800, doneAt: t - 10, ready: undefined, output: undefined });
      game.clock.advance(10);
    }
    stand({ tx: 15, ty: 17 });
    await h.wait(1.2);
  },
});
