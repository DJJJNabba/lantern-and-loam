/**
 * Dorian's Archive (int.archive) with some cases filled. Params: `n=<cases to fill>` (default 14),
 * `view=hall|donate|case` (default hall).
 *   npm run shot -- --params "scenario=almanac-archive&seed=1" --ready "window.__scenarioDone === true" --out .scratch/skills/archive.png
 */
import { defineScenario } from './_lib';

export default defineScenario({
  id: 'almanac-archive',
  description: 'The Archive hall with filled display cases; the donation desk.',
  params: { map: 'int.archive', spot: 'display.hall', time: '1400', freeze: '1', hud: '0' },
  async run(game, h) {
    if (!game.systems.has('almanac')) { h.log('almanac system missing'); return; }
    const alm = game.systems.get('almanac');
    const p = game.debug.params;
    h.cmd(`archive fill ${p.n ?? 14}`);
    await h.wait(0.6);
    await h.wait(0.8);
    const view = p.view ?? 'hall';
    if (view === 'donate') {
      for (const d of game.content.items.all().filter((x) => alm.wanted(x.id)).slice(0, 7)) game.player.give(d.id, 1, { silent: true });
      alm.openDonate();
    } else if (view === 'case') {
      const map = game.world.current;
      const c = map.objectsOf('display_case').find((o) => alm.isDonated(String(o.state.relic)));
      if (c) void game.ui.open('archive.case', { relic: c.state.relic, set: c.state.set });
    }
    await h.wait(Number(p.after ?? 1.5));
  },
});
