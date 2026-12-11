/**
 * Building: Ilka's catalogue, the placement ghost and a construction site on `dev.ranch` (or the real farm).
 *   ?scenario=ranch-build&step=catalogue     the carpentry Build tab (or the Carpenter's ledger without shops)
 *   ?scenario=ranch-build&step=place         placement mode: ghost on the east plot          (&map=farm for the farm)
 *   ?scenario=ranch-build&step=site          a coop ordered on the plot, one morning later: scaffolding + Ilka
 *   ?scenario=ranch-build&step=done          ... and three mornings later: the finished coop
 *   ?scenario=ranch-build&step=terrace&n=2   Ilka's terrace wall finished on the real farm (rubble gone, camera beat)
 */
import type { Game } from '@/core/game';
import { defineScenario } from './_lib';

const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));

export default defineScenario({
  id: 'ranch-build',
  description: 'Carpenter catalogue, placement ghost, construction site and the finished building.',
  params: { map: 'dev.ranch', spot: 'plot', time: '1000', season: 'spring', day: '3', weather: 'clear', money: '25000', freeze: '1', hud: '0' },
  async run(game: Game, h) {
    if (!game.systems.has('building')) { h.log('no building system'); return; }
    const b = game.systems.get('building');
    const p = game.player;
    p.give('wood', 400, { silent: true }); p.give('stone', 200, { silent: true }); p.give('clay', 60, { silent: true });
    const step = game.debug.params.step ?? 'catalogue';
    const mapId = game.debug.params.map ?? 'dev.ranch';
    if (game.world.current.id !== mapId) await h.travel(mapId, mapId === 'farm' ? 'start' : 'plot');
    if (step === 'terrace') {
      h.cmd(`build terrace ${game.debug.params.n ?? '2'}`);
      await h.travel('farm', `stairs.terrace.${game.debug.params.n ?? '2'}`);
      await wait(Number(game.debug.params.settle ?? 2.2));
      return;
    }
    if (step === 'catalogue') {
      if (game.systems.has('shops')) game.systems.get('shops').registerOverride((d) => (d.id === 'carpentry' ? { open: true } : null));
      b.openCatalogue();
      await wait(0.6);
      return;
    }
    if (step === 'place' || step === 'site' || step === 'done') {
      // a fresh plot (forage may have sprouted on it overnight)
      await wait(1);
      const m = game.world.current;
      const z = m.zones.find((x) => x.id.startsWith('plot.'));
      if (z && game.debug.params.clear !== '0') for (const o of m.objectsIn(z.area)) if (['forage', 'node'].includes(game.world.objectDef(o.type).behavior ?? '')) m.removeObject(o);
    }
    if (step === 'place') {
      await b.place(game.debug.params.key ?? 'coop');
      await wait(0.8);
      return;
    }
    // order a coop on the plot and skip mornings
    const tx = mapId === 'farm' ? 66 : 34, ty = mapId === 'farm' ? 52 : 13;
    try { await game.net.call('building.order', { key: game.debug.params.key ?? 'coop', map: mapId, tx, ty }); } catch (e) { h.log(String(e)); }
    const mornings = step === 'done' ? 3 : 1;
    for (let i = 0; i < mornings; i++) {
      const d = game.clock.dayIndex;
      h.cmd('endday');
      for (let k = 0; k < 120 && game.clock.dayIndex === d; k++) await wait(0.1);
      await wait(1.2);
      game.ui.close();
    }
    h.cmd('time 1100'); h.cmd('freeze');
    if (game.world.current.id !== mapId) await h.travel(mapId, mapId === 'farm' ? 'start' : 'plot');
    game.world.teleport(p.entity, mapId, (tx + 3) * 16 + 8, (ty + 6) * 16, 'up');
    game.ui.close();
    await wait(1.2);
  },
});
