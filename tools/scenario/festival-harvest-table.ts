/**
 * Harvest Table screenshots (festivals-b). URL params: stage = square | potluck | table | roast (default square),
 * secs = seconds to wait, dlg=1 keeps dialogue boxes.
 *   npm run shot -- --params "scenario=festival-harvest-table&stage=roast&secs=12" --ready "window.__scenarioDone === true" --timeout 120000 --out .scratch/festivals-b/ht-roast.png
 */
import type { Game } from '@/core/game';
import { defineScenario } from './_lib';

async function settle(game: Game, h: { wait(s: number): Promise<void> }, secs: number, keep: boolean): Promise<void> {
  const end = performance.now() + secs * 1000;
  while (performance.now() < end) {
    if (!keep) { try { (game.ui as unknown as { dialogue?: { clear(): void } }).dialogue?.clear(); } catch { /* */ } }
    await h.wait(Math.min(0.25, Math.max(0.01, (end - performance.now()) / 1000)));
  }
}

export default defineScenario({
  id: 'festival-harvest-table',
  description: 'Harvest Table: the square, the dish picker, setting the table, the chestnut roast.',
  params: { map: 'kettlewick', spot: 'square.center', season: 'autumn', day: '14', time: '1200', weather: 'clear', give: 'obens_pot:1,chestnut_rice:1,ember_roast_sweet_potato:2' },
  async run(game: Game, h) {
    const p = game.debug.params;
    const stage = p.stage ?? 'square';
    const fest = game.systems.get('festivals');
    fest.open('harvest_table');
    h.cmd('speed 0');
    const s = game.world.map('kettlewick').spot('square.center');
    if (s) game.world.teleport(game.player.entity, 'kettlewick', (s.tx - 4) * 16 + 8, (s.ty - 3) * 16 + 12, 'down');
    if (stage === 'square') { h.hud(p.hud !== '0'); await settle(game, h, Number(p.secs ?? 6), p.dlg === '1'); return; }
    const act = stage === 'potluck' ? 'potluck' : stage === 'table' ? 'table_setting' : 'chestnut_roast';
    if (stage === 'roast') game.clock.set({ minutes: 15 * 60 + 5 });
    await settle(game, h, 1, p.dlg === '1');
    await fest.join(act).catch(() => {});
    await settle(game, h, Number(p.secs ?? 8), p.dlg === '1');
  },
});
